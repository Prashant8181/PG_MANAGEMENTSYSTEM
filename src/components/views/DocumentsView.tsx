import { useState } from 'react';
import { FolderOpen, Lock, Plus, Trash2 } from 'lucide-react';
import {
  DOCUMENT_CATEGORIES,
  type AppDataState,
  type DocumentLinkedType,
  type DocumentRecord,
} from '../../types';
import { formatDateIN, generateId, getTodayISO } from '../../utils/format';
import { btnPrimaryCls, btnSecondaryCls, ConfirmDialog, EmptyState, Field, inputCls, Modal } from '../ui';

interface DocumentsViewProps {
  state: AppDataState;
  globalSearch: string;
  onAddDocument: (doc: DocumentRecord) => void;
  onDeleteDocument: (docId: string) => void;
}

export function DocumentsView({ state, globalSearch, onAddDocument, onDeleteDocument }: DocumentsViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmDel, setConfirmDel] = useState<DocumentRecord | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Tenant agreement');
  const [linkedType, setLinkedType] = useState<DocumentLinkedType>('Tenant');
  const [linkedId, setLinkedId] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileSizeBytes, setFileSizeBytes] = useState(0);
  const [mimeType, setMimeType] = useState('application/pdf');
  const [notes, setNotes] = useState('');

  const docs = state.documents.filter((d) => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return true;
    return `${d.title} ${d.category} ${d.linkedLabel || ''} ${d.fileName}`.toLowerCase().includes(q);
  });

  const linkOptions = () => {
    if (linkedType === 'Tenant') return state.tenants.map((t) => ({ id: t.id, label: t.fullName }));
    if (linkedType === 'Building') return state.buildings.map((b) => ({ id: b.id, label: b.name }));
    if (linkedType === 'Expense') return state.expenses.map((e) => ({ id: e.id, label: e.title }));
    if (linkedType === 'Staff') return state.staff.map((s) => ({ id: s.id, label: s.name }));
    return [];
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setFileSizeBytes(file.size);
    setMimeType(file.type || 'application/octet-stream');
    if (!title) setTitle(file.name.replace(/\.[^.]+$/, ''));
  };

  const submitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const opts = linkOptions();
    const matched = opts.find((o) => o.id === linkedId);
    onAddDocument({
      id: generateId('doc'),
      ownerId: state.workspace.ownerId,
      title: title.trim(),
      category,
      linkedType,
      linkedId: matched?.id || '',
      linkedLabel: matched?.label || 'General',
      fileName: fileName.trim() || `${title.trim().replace(/\s+/g, '_')}.pdf`,
      fileSizeBytes,
      mimeType,
      uploadedDate: getTodayISO(),
      notes: notes.trim(),
    });
    setModalOpen(false);
    setTitle('');
    setFileName('');
    setFileSizeBytes(0);
    setNotes('');
  };

  const formatBytes = (bytes: number) => {
    if (!bytes) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-white">Document Registry</h2>
          <p className="text-xs text-slate-400 inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            Private owner-only metadata registry · Documents are never exposed publicly
          </p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}>
          <Plus className="w-4 h-4" />
          Add Document
        </button>
      </div>

      {docs.length === 0 ? (
        <EmptyState
          title="No documents recorded"
          description="Catalog tenant agreements, lease copies, maintenance bills, vendor invoices, and staff documents securely linked to records."
          actionLabel="Register First Document"
          onAction={() => setModalOpen(true)}
          icon={<FolderOpen className="w-5 h-5" />}
        />
      ) : (
        <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-white/[0.04] border-b border-white/[0.09] text-xs text-slate-300">
                <tr>
                  <th className="text-left font-medium px-4 py-3">Document Title</th>
                  <th className="text-left font-medium px-4 py-3">Category</th>
                  <th className="text-left font-medium px-4 py-3">Linked Record</th>
                  <th className="text-left font-medium px-4 py-3">File Reference</th>
                  <th className="text-left font-medium px-4 py-3">Added</th>
                  <th className="text-right font-medium px-4 py-3">Size</th>
                  <th className="text-right font-medium px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {docs.map((d) => (
                  <tr key={d.id} className="hover:bg-white/[0.03]">
                    <td className="px-4 py-3 font-medium text-white">{d.title}</td>
                    <td className="px-4 py-3 text-xs text-slate-200">{d.category}</td>
                    <td className="px-4 py-3 text-xs text-slate-300">
                      {d.linkedType} · {d.linkedLabel || 'General'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-300">{d.fileName}</td>
                    <td className="px-4 py-3 text-xs font-mono text-slate-400">{formatDateIN(d.uploadedDate)}</td>
                    <td className="px-4 py-3 text-right text-xs font-mono text-slate-400">{formatBytes(d.fileSizeBytes)}</td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" onClick={() => setConfirmDel(d)} aria-label={`Delete ${d.title}`} className="p-1.5 text-rose-400 hover:bg-rose-500/12 rounded cursor-pointer">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={modalOpen} title="Register Private Document" onClose={() => setModalOpen(false)}>
        <form onSubmit={submitForm} className="space-y-4">
          <Field label="Select Local File (captures file metadata securely without public upload)">
            <input type="file" onChange={handleFilePick} className="block w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-white/[0.06] file:text-white hover:file:bg-white/[0.1] cursor-pointer" />
          </Field>
          <Field label="Document Title" required>
            <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Rohan Deshmukh Leave & License" />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Category">
              <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)}>
                {DOCUMENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Link To">
              <select className={inputCls} value={linkedType} onChange={(e) => { setLinkedType(e.target.value as DocumentLinkedType); setLinkedId(''); }}>
                <option value="Tenant">Tenant</option>
                <option value="Building">Building</option>
                <option value="Expense">Expense</option>
                <option value="Staff">Staff</option>
                <option value="General">General</option>
              </select>
            </Field>
          </div>
          {linkedType !== 'General' && (
            <Field label={`Select ${linkedType}`}>
              <select className={inputCls} value={linkedId} onChange={(e) => setLinkedId(e.target.value)}>
                <option value="">None</option>
                {linkOptions().map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
              </select>
            </Field>
          )}
          <Field label="Notes"><textarea className={inputCls} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Record</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDel)}
        title={`Remove "${confirmDel?.title}"?`}
        message="This removes the document metadata entry from your registry."
        confirmLabel="Remove"
        destructive
        onCancel={() => setConfirmDel(null)}
        onConfirm={() => {
          if (confirmDel) onDeleteDocument(confirmDel.id);
          setConfirmDel(null);
        }}
      />
    </div>
  );
}
