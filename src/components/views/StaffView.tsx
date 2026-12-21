import { useState } from 'react';
import { Edit2, Plus, Trash2, Upload, UserCog } from 'lucide-react';
import {
  STAFF_DESIGNATIONS,
  type AppDataState,
  type PaymentMode,
  type SalaryPayment,
  type Staff,
  type StaffStatus,
} from '../../types';
import { formatDateIN, formatINR, formatMonthLabel, generateId, getTodayISO } from '../../utils/format';
import { btnPrimaryCls, btnSecondaryCls, ConfirmDialog, EmptyState, Field, inputCls, Modal, StatusText } from '../ui';

interface StaffViewProps {
  state: AppDataState;
  selectedMonth: string;
  onSaveStaff: (staff: Staff, isCreate: boolean) => void;
  onDeleteStaff: (staffId: string) => void;
  onPaySalary: (payment: SalaryPayment) => void;
  onOpenImport: () => void;
}

export function StaffView({ state, selectedMonth, onSaveStaff, onDeleteStaff, onPaySalary, onOpenImport }: StaffViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Staff | null>(null);
  const [confirmDel, setConfirmDel] = useState<Staff | null>(null);
  const [payTarget, setPayTarget] = useState<Staff | null>(null);
  const [payMode, setPayMode] = useState<PaymentMode>('Bank transfer');
  const [payDate, setPayDate] = useState(getTodayISO());

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [designation, setDesignation] = useState('Caretaker');
  const [buildingId, setBuildingId] = useState(state.buildings[0]?.id || '');
  const [joiningDate, setJoiningDate] = useState(getTodayISO());
  const [monthlySalary, setMonthlySalary] = useState(12000);
  const [status, setStatus] = useState<StaffStatus>('Active');
  const [notes, setNotes] = useState('');

  const openAdd = () => {
    setEditing(null);
    setName('');
    setPhone('');
    setDesignation('Caretaker');
    setBuildingId(state.buildings[0]?.id || '');
    setJoiningDate(getTodayISO());
    setMonthlySalary(12000);
    setStatus('Active');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (s: Staff) => {
    setEditing(s);
    setName(s.name);
    setPhone(s.phone);
    setDesignation(s.designation);
    setBuildingId(s.buildingId);
    setJoiningDate(s.joiningDate);
    setMonthlySalary(s.monthlySalary);
    setStatus(s.status);
    setNotes(s.notes);
    setModalOpen(true);
  };

  const submitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSaveStaff(
      {
        id: editing?.id || generateId('stf'),
        ownerId: state.workspace.ownerId,
        name: name.trim(),
        phone: phone.trim(),
        designation,
        buildingId,
        joiningDate,
        monthlySalary: Math.max(0, Number(monthlySalary) || 0),
        status,
        notes: notes.trim(),
      },
      !editing
    );
    setModalOpen(false);
  };

  const activeStaff = state.staff.filter((s) => s.status === 'Active');
  const totalMonthlyPayroll = activeStaff.reduce((s, st) => s + st.monthlySalary, 0);
  const paidThisMonth = state.salaryPayments
    .filter((p) => p.monthKey === selectedMonth)
    .reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-white">Staff & Salary Management</h2>
          <p className="text-xs text-slate-400">Payroll tracking for {formatMonthLabel(selectedMonth)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onOpenImport} className={btnSecondaryCls}>
            <Upload className="w-4 h-4" />
            Import CSV
          </button>
          <button type="button" onClick={openAdd} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" />
            Add Staff Member
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl p-4">
          <p className="text-[11px] text-slate-400">Active Staff</p>
          <p className="text-xl font-bold font-mono text-white mt-0.5">{activeStaff.length}</p>
        </div>
        <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl p-4">
          <p className="text-[11px] text-slate-400">Paid Salaries ({formatMonthLabel(selectedMonth)})</p>
          <p className="text-xl font-bold font-mono text-emerald-300 mt-0.5">{formatINR(paidThisMonth)}</p>
        </div>
        <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl p-4">
          <p className="text-[11px] text-slate-400">Pending Payroll</p>
          <p className="text-xl font-bold font-mono text-amber-300 mt-0.5">
            {formatINR(Math.max(0, totalMonthlyPayroll - paidThisMonth))}
          </p>
        </div>
      </div>

      {state.staff.length === 0 ? (
        <EmptyState
          title="No staff members added yet"
          description="Add caretakers, cooks, housekeeping, and security staff to track monthly salary payouts."
          actionLabel="Add First Staff Member"
          onAction={openAdd}
          icon={<UserCog className="w-5 h-5" />}
        />
      ) : (
        <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-white/[0.04] border-b border-white/[0.09] text-xs text-slate-300">
                <tr>
                  <th className="text-left font-medium px-4 py-3">Name</th>
                  <th className="text-left font-medium px-4 py-3">Designation</th>
                  <th className="text-left font-medium px-4 py-3">Building</th>
                  <th className="text-left font-medium px-4 py-3">Joined</th>
                  <th className="text-right font-medium px-4 py-3">Monthly Salary</th>
                  <th className="text-left font-medium px-4 py-3">{formatMonthLabel(selectedMonth)}</th>
                  <th className="text-right font-medium px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {state.staff.map((st) => {
                  const salRec = state.salaryPayments.find((p) => p.staffId === st.id && p.monthKey === selectedMonth);
                  return (
                    <tr key={st.id} className="hover:bg-white/[0.03]">
                      <td className="px-4 py-3">
                        <p className="font-medium text-white">{st.name}</p>
                        <p className="text-xs font-mono text-slate-400">{st.phone || '—'}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-200">{st.designation}</td>
                      <td className="px-4 py-3 text-xs text-slate-300">
                        {state.buildings.find((b) => b.id === st.buildingId)?.name || 'All buildings'}
                      </td>
                      <td className="px-4 py-3 text-xs font-mono text-slate-300">{formatDateIN(st.joiningDate)}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-white">{formatINR(st.monthlySalary)}</td>
                      <td className="px-4 py-3">
                        {salRec ? (
                          <StatusText tone="green">Paid ({formatDateIN(salRec.paymentDate)})</StatusText>
                        ) : st.status === 'Active' ? (
                          <StatusText tone="amber">Pending</StatusText>
                        ) : (
                          <StatusText tone="slate">Inactive</StatusText>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          {!salRec && st.status === 'Active' && (
                            <button
                              type="button"
                              onClick={() => {
                                setPayTarget(st);
                                setPayDate(getTodayISO());
                                setPayMode('Bank transfer');
                              }}
                              className="text-xs font-medium text-cyan-300 hover:underline cursor-pointer"
                            >
                              Mark Paid
                            </button>
                          )}
                          <button type="button" onClick={() => openEdit(st)} aria-label={`Edit ${st.name}`} className="p-1.5 text-slate-400 hover:bg-white/[0.06] rounded cursor-pointer">
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => setConfirmDel(st)} aria-label={`Delete ${st.name}`} className="p-1.5 text-rose-400 hover:bg-rose-500/12 rounded cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={modalOpen} title={editing ? `Edit ${editing.name}` : 'Add Staff Member'} onClose={() => setModalOpen(false)}>
        <form onSubmit={submitForm} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Full Name" required><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label="Phone"><input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
            <Field label="Designation">
              <select className={inputCls} value={designation} onChange={(e) => setDesignation(e.target.value)}>
                {STAFF_DESIGNATIONS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </Field>
            <Field label="Assigned Building">
              <select className={inputCls} value={buildingId} onChange={(e) => setBuildingId(e.target.value)}>
                <option value="">All buildings</option>
                {state.buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>
            <Field label="Joining Date"><input type="date" className={inputCls} value={joiningDate} onChange={(e) => setJoiningDate(e.target.value)} /></Field>
            <Field label="Monthly Salary (₹)" required><input type="number" min={0} className={`${inputCls} font-mono`} value={monthlySalary} onChange={(e) => setMonthlySalary(Number(e.target.value))} /></Field>
            <Field label="Status">
              <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as StaffStatus)}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </Field>
          </div>
          <Field label="Notes"><textarea className={inputCls} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>{editing ? 'Save Changes' : 'Add Staff'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(payTarget)} title={`Record Salary · ${payTarget?.name || ''}`} onClose={() => setPayTarget(null)}>
        <div className="space-y-4">
          <p className="text-sm text-slate-300">
            Recording salary payout of <strong className="font-mono">{formatINR(payTarget?.monthlySalary || 0)}</strong> for {formatMonthLabel(selectedMonth)}.
          </p>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Payment Date"><input type="date" className={inputCls} value={payDate} onChange={(e) => setPayDate(e.target.value)} /></Field>
            <Field label="Mode">
              <select className={inputCls} value={payMode} onChange={(e) => setPayMode(e.target.value as PaymentMode)}>
                <option value="Bank transfer">Bank transfer</option>
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Other">Other</option>
              </select>
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPayTarget(null)} className={btnSecondaryCls}>Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (payTarget) {
                  onPaySalary({
                    id: generateId('sal'),
                    ownerId: state.workspace.ownerId,
                    staffId: payTarget.id,
                    staffName: payTarget.name,
                    buildingId: payTarget.buildingId,
                    monthKey: selectedMonth,
                    amount: payTarget.monthlySalary,
                    paymentDate: payDate,
                    mode: payMode,
                    notes: '',
                  });
                }
                setPayTarget(null);
              }}
              className={btnPrimaryCls}
            >
              Confirm Payout
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDel)}
        title={`Remove ${confirmDel?.name}?`}
        message="This removes the staff profile. Historical salary payment records remain preserved."
        confirmLabel="Remove"
        destructive
        onCancel={() => setConfirmDel(null)}
        onConfirm={() => {
          if (confirmDel) onDeleteStaff(confirmDel.id);
          setConfirmDel(null);
        }}
      />
    </div>
  );
}
