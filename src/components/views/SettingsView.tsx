import { useState } from 'react';
import { Check, CloudUpload, Database, Download, FileSpreadsheet, RotateCcw, Upload } from 'lucide-react';
import {
  DEFAULT_FACILITIES,
  type AppDataState,
  type OwnerWorkspace,
  type SharingType,
} from '../../types';
import { downloadTemplate, IMPORT_TEMPLATES, type ImportEntityType } from '../../utils/bulkImport';
import { btnPrimaryCls, btnSecondaryCls, ConfirmDialog, Field, inputCls } from '../ui';

interface SettingsViewProps {
  state: AppDataState;
  isSignedIn: boolean;
  onSaveWorkspace: (ws: OwnerWorkspace) => void;
  onReopenOnboarding: () => void;
  onLoadDemo: () => void;
  onResetWorkspace: () => void;
  onSyncLocalToCloud: () => void;
  onOpenImport: (type: ImportEntityType) => void;
}

export function SettingsView({
  state,
  isSignedIn,
  onSaveWorkspace,
  onReopenOnboarding,
  onLoadDemo,
  onResetWorkspace,
  onSyncLocalToCloud,
  onOpenImport,
}: SettingsViewProps) {
  const [ws, setWs] = useState<OwnerWorkspace>({ ...state.workspace });
  const [newFacility, setNewFacility] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const toggleFacility = (f: string) => {
    setWs((prev) => ({
      ...prev,
      facilities: prev.facilities.includes(f)
        ? prev.facilities.filter((x) => x !== f)
        : [...prev.facilities, f],
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveWorkspace(ws);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-white">Business Settings & Preferences</h2>
          <p className="text-xs text-slate-400">Edit every detail from onboarding, rent defaults, facilities & alert preferences</p>
        </div>
        <button type="submit" className={btnPrimaryCls}>
          <Check className="w-4 h-4" />
          Save All Settings
        </button>
      </div>

      {savedNotice && (
        <div className="rounded-lg border border-emerald-400/30 bg-emerald-500/12 px-4 py-2.5 text-xs font-medium text-emerald-200">
          Settings saved successfully.
        </div>
      )}

      {/* Business Information */}
      <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-semibold text-white">Business Profile</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="PG Name" required>
            <input className={inputCls} value={ws.pgName} onChange={(e) => setWs({ ...ws, pgName: e.target.value })} />
          </Field>
          <Field label="Owner Name">
            <input className={inputCls} value={ws.ownerName} onChange={(e) => setWs({ ...ws, ownerName: e.target.value })} />
          </Field>
          <Field label="Contact Number">
            <input className={inputCls} value={ws.phone} onChange={(e) => setWs({ ...ws, phone: e.target.value })} />
          </Field>
          <Field label="Email">
            <input type="email" className={inputCls} value={ws.email} onChange={(e) => setWs({ ...ws, email: e.target.value })} />
          </Field>
          <div className="md:col-span-2">
            <Field label="Address">
              <input className={inputCls} value={ws.address} onChange={(e) => setWs({ ...ws, address: e.target.value })} />
            </Field>
          </div>
          <Field label="City">
            <input className={inputCls} value={ws.city} onChange={(e) => setWs({ ...ws, city: e.target.value })} />
          </Field>
          <Field label="Business Start Date">
            <input type="date" className={inputCls} value={ws.startDate} onChange={(e) => setWs({ ...ws, startDate: e.target.value })} />
          </Field>
          <Field label="Default Rent Due Day (1–28)">
            <input
              type="number"
              min={1}
              max={28}
              className={inputCls}
              value={ws.rentDueDay}
              onChange={(e) => setWs({ ...ws, rentDueDay: Math.max(1, Math.min(28, Number(e.target.value) || 5)) })}
            />
          </Field>
        </div>
      </div>

      {/* Default Sharing Rent */}
      <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-semibold text-white">Default Rent by Sharing Category (₹/bed/month)</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {(['Single', 'Double', 'Triple', 'Four', 'Custom'] as SharingType[]).map((s) => (
            <Field key={s} label={s}>
              <input
                type="number"
                min={0}
                className={`${inputCls} font-mono`}
                value={ws.sharingDefaults[s]}
                onChange={(e) =>
                  setWs({
                    ...ws,
                    sharingDefaults: {
                      ...ws.sharingDefaults,
                      [s]: Math.max(0, Number(e.target.value) || 0),
                    },
                  })
                }
              />
            </Field>
          ))}
        </div>
      </div>

      {/* Facilities */}
      <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-semibold text-white">Property Facilities</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
          {DEFAULT_FACILITIES.map((f) => {
            const active = ws.facilities.includes(f);
            return (
              <button
                key={f}
                type="button"
                onClick={() => toggleFacility(f)}
                className={`px-3 py-2 rounded-lg border text-xs text-left flex items-center gap-2 cursor-pointer ${
                  active ? 'bg-cyan-500 border-cyan-400/60 text-white' : 'bg-[#0E172A]/85 border-white/[0.09] text-slate-200'
                }`}
              >
                <Check className={`w-3.5 h-3.5 ${active ? 'opacity-100' : 'opacity-20'}`} />
                {f}
              </button>
            );
          })}
        </div>
        <div className="flex gap-2">
          <input
            className={inputCls}
            value={newFacility}
            onChange={(e) => setNewFacility(e.target.value)}
            placeholder="Add custom facility"
          />
          <button
            type="button"
            onClick={() => {
              const v = newFacility.trim();
              if (v && !ws.customFacilities.includes(v)) {
                setWs({ ...ws, customFacilities: [...ws.customFacilities, v] });
              }
              setNewFacility('');
            }}
            className={btnSecondaryCls}
          >
            Add
          </button>
        </div>
        {ws.customFacilities.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {ws.customFacilities.map((cf) => (
              <span key={cf} className="inline-flex items-center gap-1.5 text-xs bg-white/[0.06] rounded-lg px-2.5 py-1 text-slate-200">
                {cf}
                <button type="button" onClick={() => setWs({ ...ws, customFacilities: ws.customFacilities.filter((x) => x !== cf) })} className="text-slate-400 hover:text-rose-400 cursor-pointer">×</button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Custom Expense Categories */}
      <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl p-6 space-y-3">
        <h3 className="text-sm font-semibold text-white">Custom Expense Categories</h3>
        <div className="flex gap-2">
          <input
            className={inputCls}
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="e.g. Pest control, Generator diesel"
          />
          <button
            type="button"
            onClick={() => {
              const v = newCategory.trim();
              if (v && !ws.customExpenseCategories.includes(v)) {
                setWs({ ...ws, customExpenseCategories: [...ws.customExpenseCategories, v] });
              }
              setNewCategory('');
            }}
            className={btnSecondaryCls}
          >
            Add Category
          </button>
        </div>
        {ws.customExpenseCategories.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {ws.customExpenseCategories.map((c) => (
              <span key={c} className="inline-flex items-center gap-1.5 text-xs bg-white/[0.06] rounded-lg px-2.5 py-1 text-slate-200">
                {c}
                <button type="button" onClick={() => setWs({ ...ws, customExpenseCategories: ws.customExpenseCategories.filter((x) => x !== c) })} className="text-slate-400 hover:text-rose-400 cursor-pointer">×</button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Notification Preferences */}
      <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl p-6 space-y-3">
        <h3 className="text-sm font-semibold text-white">Dashboard Alert Preferences</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-200">
          {[
            { key: 'dueToday' as const, label: 'Rent payments due today' },
            { key: 'overdueRent' as const, label: 'Overdue rent alerts' },
            { key: 'upcomingCheckouts' as const, label: 'Upcoming tenant checkouts (30 days)' },
            { key: 'agreementExpiry' as const, label: 'Expiring tenant agreements' },
            { key: 'maintenanceAlerts' as const, label: 'Open maintenance requests' },
            { key: 'vacantBeds' as const, label: 'Vacant beds availability notice' },
          ].map((item) => (
            <label key={item.key} className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={ws.notificationPrefs[item.key]}
                onChange={(e) =>
                  setWs({
                    ...ws,
                    notificationPrefs: {
                      ...ws.notificationPrefs,
                      [item.key]: e.target.checked,
                    },
                  })
                }
                className="rounded border-white/[0.14]"
              />
              {item.label}
            </label>
          ))}
        </div>
      </div>

      {/* Bulk Import & Spreadsheet Templates */}
      <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <FileSpreadsheet className="w-5 h-5 text-white shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-white">Bulk Import & Spreadsheet Templates</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Download any template below, enter your real PG data in Excel or Google Sheets, save as CSV (.csv), and upload it back to populate your dashboard.
            </p>
          </div>
        </div>
        <div className="divide-y divide-white/[0.06] border border-white/[0.09] rounded-lg">
          {IMPORT_TEMPLATES.map((tpl) => (
            <div key={tpl.type} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-white">{tpl.label}</p>
                <p className="text-xs text-slate-400 mt-0.5">{tpl.description}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => downloadTemplate(tpl.type)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.14] bg-[#0E172A]/85 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/[0.04] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Template
                </button>
                <button
                  type="button"
                  onClick={() => onOpenImport(tpl.type)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-[#173663] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload CSV
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Data & Workspace Actions */}
      <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-semibold text-white">Setup, Demo Data & Cloud Sync</h3>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={onReopenOnboarding} className={btnSecondaryCls}>
            Re-run Onboarding Wizard
          </button>
          <button type="button" onClick={onLoadDemo} className={btnSecondaryCls}>
            <Database className="w-4 h-4" />
            Load Sample Demo Data
          </button>
          {isSignedIn && (
            <button type="button" onClick={onSyncLocalToCloud} className={btnSecondaryCls}>
              <CloudUpload className="w-4 h-4" />
              Push Current Data to Cloud
            </button>
          )}
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-rose-400/40 bg-[#0E172A]/85 px-4 py-2 text-sm font-medium text-rose-400 hover:bg-rose-500/12 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset All Data
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset all workspace data?"
        message="This clears all buildings, rooms, tenants, invoices, payments, and expenses stored locally and returns you to onboarding."
        confirmLabel="Reset Everything"
        destructive
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          onResetWorkspace();
          setConfirmReset(false);
        }}
      />
    </form>
  );
}
