import { useMemo, useState } from 'react';
import { Edit2, Link2, Plus, Trash2, Wrench } from 'lucide-react';
import type { AppDataState, MaintenancePriority, MaintenanceRequest, MaintenanceStatus } from '../../types';
import { formatDateIN, formatINR, generateId, getTodayISO } from '../../utils/format';
import { btnPrimaryCls, btnSecondaryCls, ConfirmDialog, EmptyState, Field, inputCls, Modal, StatusText } from '../ui';

interface MaintenanceViewProps {
  state: AppDataState;
  globalSearch: string;
  onSaveTicket: (ticket: MaintenanceRequest, isCreate: boolean) => void;
  onDeleteTicket: (ticketId: string) => void;
  onLinkToExpense: (ticketId: string) => void;
}

export function MaintenanceView({
  state,
  globalSearch,
  onSaveTicket,
  onDeleteTicket,
  onLinkToExpense,
}: MaintenanceViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | MaintenanceStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MaintenanceRequest | null>(null);
  const [confirmDel, setConfirmDel] = useState<MaintenanceRequest | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [buildingId, setBuildingId] = useState(state.buildings[0]?.id || '');
  const [floorNumber, setFloorNumber] = useState(1);
  const [roomNumber, setRoomNumber] = useState('');
  const [priority, setPriority] = useState<MaintenancePriority>('Medium');
  const [status, setStatus] = useState<MaintenanceStatus>('Open');
  const [dateReported, setDateReported] = useState(getTodayISO());
  const [assignedTo, setAssignedTo] = useState('');
  const [estimatedCost, setEstimatedCost] = useState(0);
  const [actualCost, setActualCost] = useState(0);

  const tickets = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return state.maintenance
      .filter((m) => {
        if (statusFilter !== 'all' && m.status !== statusFilter) return false;
        if (q && !`${m.title} ${m.roomNumber || ''} ${m.assignedTo}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.dateReported.localeCompare(a.dateReported));
  }, [state.maintenance, statusFilter, globalSearch]);

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setBuildingId(state.buildings[0]?.id || '');
    setFloorNumber(1);
    setRoomNumber('');
    setPriority('Medium');
    setStatus('Open');
    setDateReported(getTodayISO());
    setAssignedTo('');
    setEstimatedCost(0);
    setActualCost(0);
    setModalOpen(true);
  };

  const openEdit = (m: MaintenanceRequest) => {
    setEditing(m);
    setTitle(m.title);
    setDescription(m.description);
    setBuildingId(m.buildingId);
    setFloorNumber(m.floorNumber);
    setRoomNumber(m.roomNumber || '');
    setPriority(m.priority);
    setStatus(m.status);
    setDateReported(m.dateReported);
    setAssignedTo(m.assignedTo);
    setEstimatedCost(m.estimatedCost);
    setActualCost(m.actualCost);
    setModalOpen(true);
  };

  const submitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !buildingId) return;
    onSaveTicket(
      {
        id: editing?.id || generateId('mnt'),
        ownerId: state.workspace.ownerId,
        title: title.trim(),
        description: description.trim(),
        buildingId,
        floorNumber: Math.max(0, Number(floorNumber) || 0),
        roomNumber: roomNumber.trim(),
        priority,
        status,
        dateReported,
        assignedTo: assignedTo.trim(),
        estimatedCost: Math.max(0, Number(estimatedCost) || 0),
        actualCost: Math.max(0, Number(actualCost) || 0),
        linkedExpenseId: editing?.linkedExpenseId,
      },
      !editing
    );
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-white">Maintenance & Complaints</h2>
          <p className="text-xs text-slate-400">Resolved ticket costs can be linked once to the Expense ledger to prevent double counting</p>
        </div>
        <button type="button" disabled={state.buildings.length === 0} onClick={openAdd} className={btnPrimaryCls}>
          <Plus className="w-4 h-4" />
          New Request
        </button>
      </div>

      <div className="flex items-center gap-1 p-1 bg-[#0E172A]/85 border border-white/[0.09] rounded-lg w-fit">
        {(['all', 'Open', 'In Progress', 'Resolved'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              statusFilter === s ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-[#04101F] font-semibold' : 'text-slate-300 hover:bg-white/[0.06]'
            }`}
          >
            {s === 'all' ? 'All' : s}
          </button>
        ))}
      </div>

      {tickets.length === 0 ? (
        <EmptyState
          title="No maintenance tickets"
          description="Log plumbing, electrical, Wi-Fi, or appliance repairs to track status, vendor, and cost."
          actionLabel={state.buildings.length > 0 ? 'Create Ticket' : undefined}
          onAction={state.buildings.length > 0 ? openAdd : undefined}
          icon={<Wrench className="w-5 h-5" />}
        />
      ) : (
        <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-white/[0.04] border-b border-white/[0.09] text-xs text-slate-300">
                <tr>
                  <th className="text-left font-medium px-4 py-3">Issue</th>
                  <th className="text-left font-medium px-4 py-3">Location</th>
                  <th className="text-left font-medium px-4 py-3">Priority</th>
                  <th className="text-left font-medium px-4 py-3">Status</th>
                  <th className="text-left font-medium px-4 py-3">Assigned</th>
                  <th className="text-right font-medium px-4 py-3">Est / Actual</th>
                  <th className="text-right font-medium px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {tickets.map((m) => (
                  <tr key={m.id} className="hover:bg-white/[0.03]">
                    <td className="px-4 py-3">
                      <p className="font-medium text-white">{m.title}</p>
                      <p className="text-xs text-slate-400">{formatDateIN(m.dateReported)}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300">
                      {state.buildings.find((b) => b.id === m.buildingId)?.name}
                      {m.roomNumber ? ` · Room ${m.roomNumber}` : ` · Floor ${m.floorNumber}`}
                    </td>
                    <td className="px-4 py-3">
                      <StatusText tone={m.priority === 'Urgent' || m.priority === 'High' ? 'red' : m.priority === 'Medium' ? 'amber' : 'slate'}>
                        {m.priority}
                      </StatusText>
                    </td>
                    <td className="px-4 py-3">
                      <StatusText tone={m.status === 'Resolved' ? 'green' : m.status === 'In Progress' ? 'blue' : 'amber'}>
                        {m.status}
                      </StatusText>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300">{m.assignedTo || 'Unassigned'}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                      {formatINR(m.estimatedCost)} / <strong className="text-white">{formatINR(m.actualCost)}</strong>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {m.status === 'Resolved' && m.actualCost > 0 && !m.linkedExpenseId && (
                          <button
                            type="button"
                            onClick={() => onLinkToExpense(m.id)}
                            title="Post cost to Expenses ledger"
                            className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:underline cursor-pointer"
                          >
                            <Link2 className="w-3.5 h-3.5" />
                            Post Expense
                          </button>
                        )}
                        {m.linkedExpenseId && (
                          <span className="text-[11px] text-emerald-300 font-medium">Posted</span>
                        )}
                        <button type="button" onClick={() => openEdit(m)} aria-label={`Edit ${m.title}`} className="p-1.5 text-slate-400 hover:bg-white/[0.06] rounded cursor-pointer">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => setConfirmDel(m)} aria-label={`Delete ${m.title}`} className="p-1.5 text-rose-400 hover:bg-rose-500/12 rounded cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={modalOpen} title={editing ? 'Update Maintenance Request' : 'New Maintenance Request'} onClose={() => setModalOpen(false)}>
        <form onSubmit={submitForm} className="space-y-4">
          <Field label="Issue Title" required><input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Plumbing leak in bathroom" /></Field>
          <Field label="Description"><textarea className={inputCls} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Building" required>
              <select className={inputCls} value={buildingId} onChange={(e) => setBuildingId(e.target.value)}>
                {state.buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>
            <Field label="Floor / Room">
              <div className="flex gap-2">
                <input type="number" min={0} className={`${inputCls} w-20`} value={floorNumber} onChange={(e) => setFloorNumber(Number(e.target.value))} placeholder="F" />
                <input className={inputCls} value={roomNumber} onChange={(e) => setRoomNumber(e.target.value)} placeholder="Room no." />
              </div>
            </Field>
            <Field label="Priority">
              <select className={inputCls} value={priority} onChange={(e) => setPriority(e.target.value as MaintenancePriority)}>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </Field>
            <Field label="Status">
              <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as MaintenanceStatus)}>
                <option value="Open">Open</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>
            </Field>
            <Field label="Date Reported"><input type="date" className={inputCls} value={dateReported} onChange={(e) => setDateReported(e.target.value)} /></Field>
            <Field label="Assigned Person / Vendor"><input className={inputCls} value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} /></Field>
            <Field label="Estimated Cost (₹)"><input type="number" min={0} className={`${inputCls} font-mono`} value={estimatedCost} onChange={(e) => setEstimatedCost(Number(e.target.value))} /></Field>
            <Field label="Actual Cost (₹)"><input type="number" min={0} className={`${inputCls} font-mono`} value={actualCost} onChange={(e) => setActualCost(Number(e.target.value))} /></Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>{editing ? 'Save Ticket' : 'Create Ticket'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDel)}
        title={`Delete "${confirmDel?.title}"?`}
        message="This permanently removes the maintenance request record."
        confirmLabel="Delete"
        destructive
        onCancel={() => setConfirmDel(null)}
        onConfirm={() => {
          if (confirmDel) onDeleteTicket(confirmDel.id);
          setConfirmDel(null);
        }}
      />
    </div>
  );
}
