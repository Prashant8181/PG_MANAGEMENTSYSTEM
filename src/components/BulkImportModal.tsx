import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, Upload } from 'lucide-react';
import type { AppDataState } from '../types';
import {
  downloadTemplate,
  IMPORT_TEMPLATES,
  parseImportCSV,
  type ImportEntityType,
  type ParsedImportResult,
} from '../utils/bulkImport';
import { btnPrimaryCls, btnSecondaryCls, Modal } from './ui';

interface BulkImportModalProps {
  open: boolean;
  defaultType?: ImportEntityType;
  state: AppDataState;
  onClose: () => void;
  onConfirmImport: (result: ParsedImportResult) => void;
}

export function BulkImportModal({
  open,
  defaultType = 'rooms',
  state,
  onClose,
  onConfirmImport,
}: BulkImportModalProps) {
  const [selectedType, setSelectedType] = useState<ImportEntityType>(defaultType);
  const [fileName, setFileName] = useState('');
  const [parsed, setParsed] = useState<ParsedImportResult | null>(null);

  useEffect(() => {
    if (open) {
      setSelectedType(defaultType);
      setParsed(null);
      setFileName('');
    }
  }, [open, defaultType]);

  const meta = IMPORT_TEMPLATES.find((t) => t.type === selectedType) || IMPORT_TEMPLATES[0];

  const handleTypeChange = (next: ImportEntityType) => {
    setSelectedType(next);
    setParsed(null);
    setFileName('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const result = parseImportCSV(selectedType, text, state);
      setParsed(result);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleClose = () => {
    setParsed(null);
    setFileName('');
    onClose();
  };

  const handleCommit = () => {
    if (!parsed || parsed.validCount === 0) return;
    onConfirmImport(parsed);
    handleClose();
  };

  return (
    <Modal
      open={open}
      title="Upload Document / Import Spreadsheet (CSV)"
      subtitle="Download a ready-to-fill template, fill it in Excel or Google Sheets, save as CSV, and upload it here."
      onClose={handleClose}
      wide
    >
      <div className="space-y-5">
        {/* Step 1: Choose Data Type */}
        <div>
          <p className="text-xs font-semibold text-slate-200 mb-2">1. Choose what you want to import</p>
          <div className="flex flex-wrap gap-1.5 p-1 bg-white/[0.06] rounded-lg">
            {IMPORT_TEMPLATES.map((t) => (
              <button
                key={t.type}
                type="button"
                onClick={() => handleTypeChange(t.type)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  selectedType === t.type
                    ? 'bg-[#0E172A]/85 text-white shadow-sm'
                    : 'text-slate-300 hover:text-slate-100'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-2">{meta.description}</p>
        </div>

        {/* Step 2: Download Template */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white/[0.04] border border-white/[0.09] rounded-xl p-4">
          <div className="flex items-start gap-3">
            <FileSpreadsheet className="w-5 h-5 text-white shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-white">2. Download {meta.label} template</p>
              <p className="text-xs text-slate-400 mt-0.5">
                Includes column headings and one editable example row. Delete or replace the example row with your real entries.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => downloadTemplate(selectedType)}
            className={btnSecondaryCls}
          >
            <Download className="w-4 h-4" />
            Download CSV Template
          </button>
        </div>

        {/* Step 3: Upload File */}
        <div>
          <p className="text-xs font-semibold text-slate-200 mb-2">3. Upload your filled CSV file</p>
          <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-white/[0.14] hover:border-cyan-400/60 bg-[#0E172A]/85 rounded-xl px-6 py-7 cursor-pointer transition-colors">
            <Upload className="w-6 h-6 text-slate-400" />
            <span className="text-sm font-medium text-white">
              {fileName ? `Selected: ${fileName}` : `Click to choose your ${meta.label} .csv file`}
            </span>
            <span className="text-xs text-slate-400">
              In Excel or Google Sheets, use File → Download / Save As → CSV (.csv)
            </span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
        </div>

        {/* Preview & Validation Summary */}
        {parsed && (
          <div className="space-y-3 border-t border-white/[0.09] pt-4">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 text-emerald-300 font-medium">
                <CheckCircle2 className="w-4 h-4" />
                {parsed.validCount} ready to import
              </span>
              {parsed.errors.length > 0 && (
                <span className="inline-flex items-center gap-1.5 text-rose-400 font-medium">
                  <AlertCircle className="w-4 h-4" />
                  {parsed.errors.length} row(s) skipped
                </span>
              )}
              {parsed.buildingsToAdd.length > 0 && selectedType !== 'buildings' && (
                <span className="text-slate-300">
                  Also creates {parsed.buildingsToAdd.length} new building(s)
                </span>
              )}
            </div>

            {parsed.errors.length > 0 && (
              <div className="rounded-lg border border-rose-400/30 bg-rose-500/12 p-3 max-h-32 overflow-y-auto space-y-1">
                {parsed.errors.map((err, idx) => (
                  <p key={idx} className="text-xs text-rose-400">
                    <strong>Row {err.rowNumber}:</strong> {err.message}
                  </p>
                ))}
              </div>
            )}

            {parsed.previewRows.length > 0 && (
              <div className="border border-white/[0.09] rounded-lg divide-y divide-white/[0.06] max-h-48 overflow-y-auto">
                {parsed.previewRows.slice(0, 20).map((row, idx) => (
                  <div key={idx} className="px-3.5 py-2 flex items-center justify-between gap-4 text-xs">
                    <span className="font-medium text-white truncate">{row.label}</span>
                    <span className="text-slate-400 whitespace-nowrap">{row.detail}</span>
                  </div>
                ))}
                {parsed.previewRows.length > 20 && (
                  <p className="px-3.5 py-2 text-[11px] text-slate-400 text-center">
                    Showing first 20 of {parsed.previewRows.length} rows
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button type="button" onClick={handleClose} className={btnSecondaryCls}>
            Cancel
          </button>
          <button
            type="button"
            disabled={!parsed || parsed.validCount === 0}
            onClick={handleCommit}
            className={btnPrimaryCls}
          >
            Import {parsed?.validCount || 0} Record{parsed?.validCount === 1 ? '' : 's'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
