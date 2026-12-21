import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CalendarRange, Edit2, FileText, Landmark, Plus, Receipt, Trash2, Upload, Zap } from 'lucide-react';
import {
  FIXED_EXPENSE_CATEGORIES,
  VARIABLE_EXPENSE_CATEGORIES,
  type AppDataState,
  type Expense,
  type ExpenseType,
  type PaymentMode,
} from '../../types';
import { formatAxisINR, formatDateIN, formatINR, formatMonthLabel, generateId, getTodayISO } from '../../utils/format';
import {
  AnimatedNumber,
  CHART_COLORS,
  DARK_TOOLTIP_STYLE,
  InteractiveCard,
  KpiIconBox,
  ScrollReactiveChart,
  Tilt3DCard,
} from '../MotionPrimitives';
import { btnPrimaryCls, btnSecondaryCls, ConfirmDialog, EmptyState, Field, inputCls, Modal, StatusText } from '../ui';

interface ExpensesViewProps {
  state: AppDataState;
  selectedMonth: string;
  globalSearch: string;
  onSaveExpense: (expense: Expense, isCreate: boolean) => void;
  onDeleteExpense: (expenseId: string) => void;
  onOpenImport: () => void;
}

const EXPENSE_BAR_PALETTE = [
  CHART_COLORS.rose,
  CHART_COLORS.amber,
  CHART_COLORS.violet,
  CHART_COLORS.cyan,
  CHART_COLORS.emerald,
  CHART_COLORS.sky,
  CHART_COLORS.indigo,
];

export function ExpensesView({
  state,
  selectedMonth,
  globalSearch,
  onSaveExpense,
  onDeleteExpense,
  onOpenImport,
}: ExpensesViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | ExpenseType>('all');
  const [catFilter, setCatFilter] = useState('all');
  const [buildingFilter, setBuildingFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [confirmDel, setConfirmDel] = useState<Expense | null>(null);

  const [title, setTitle] = useState('');
  const [expenseType, setExpenseType] = useState<ExpenseType>('Variable');
  const [category, setCategory] = useState('Electricity');
  const [amount, setAmount] = useState(0);
  const [date, setDate] = useState(getTodayISO());
  const [buildingId, setBuildingId] = useState(state.buildings[0]?.id || '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMode>('UPI');
  const [vendor, setVendor] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const allCategories = useMemo(() => {
    const custom = state.workspace.customExpenseCategories || [];
    return Array.from(new Set([...FIXED_EXPENSE_CATEGORIES, ...VARIABLE_EXPENSE_CATEGORIES, ...custom]));
  }, [state.workspace.customExpenseCategories]);

  const monthExpenses = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return state.expenses
      .filter((e) => {
        if (e.monthKey !== selectedMonth) return false;
        if (typeFilter !== 'all' && e.expenseType !== typeFilter) return false;
        if (catFilter !== 'all' && e.category !== catFilter) return false;
        if (buildingFilter !== 'all' && e.buildingId !== buildingFilter) return false;
        if (q && !`${e.title} ${e.category} ${e.vendor}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.expenses, selectedMonth, typeFilter, catFilter, buildingFilter, globalSearch]);

  const totals = useMemo(() => {
    const fixed = monthExpenses.filter((e) => e.expenseType === 'Fixed').reduce((s, e) => s + e.amount, 0);
    const variable = monthExpenses.filter((e) => e.expenseType === 'Variable').reduce((s, e) => s + e.amount, 0);
    const annual = state.expenses
      .filter((e) => e.monthKey.startsWith(selectedMonth.slice(0, 4)))
      .reduce((s, e) => s + e.amount, 0);
    return { fixed, variable, total: fixed + variable, annual };
  }, [monthExpenses, state.expenses, selectedMonth]);

  const categoryChart = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of monthExpenses) {
      map.set(e.category, (map.get(e.category) || 0) + e.amount);
    }
    return Array.from(map.entries())
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 7);
  }, [monthExpenses]);

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setExpenseType('Variable');
    setCategory('Electricity');
    setAmount(0);
    setDate(getTodayISO());
    setBuildingId(state.buildings[0]?.id || '');
    setPaymentMethod('UPI');
    setVendor('');
    setAttachmentName('');
    setNotes('');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (e: Expense) => {
    setEditing(e);
    setTitle(e.title);
    setExpenseType(e.expenseType);
    setCategory(e.category);
    setAmount(e.amount);
    setDate(e.date);
    setBuildingId(e.buildingId);
    setPaymentMethod(e.paymentMethod);
    setVendor(e.vendor);
    setAttachmentName(e.attachmentName || '');
    setNotes(e.notes);
    setFormError('');
    setModalOpen(true);
  };

  const submitForm = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!title.trim()) {
      setFormError('Expense title is required.');
      return;
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setFormError('Amount must be greater than ₹0.');
      return;
    }
    const mk = date.slice(0, 7);
    onSaveExpense(
      {
        id: editing?.id || generateId('exp'),
        ownerId: state.workspace.ownerId,
        title: title.trim(),
        category,
        expenseType,
        amount: amt,
        date,
        monthKey: /^\d{4}-\d{2}$/.test(mk) ? mk : selectedMonth,
        buildingId,
        paymentMethod,
        vendor: vendor.trim(),
        linkedMaintenanceId: editing?.linkedMaintenanceId,
        attachmentName: attachmentName.trim() || undefined,
        notes: notes.trim(),
      },
      !editing
    );
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            Expenses · <span className="text-rose-400">{formatMonthLabel(selectedMonth)}</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">Track fixed & variable operating expenses across all buildings</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onOpenImport} className={btnSecondaryCls}>
            <Upload className="w-4 h-4" />
            Import CSV
          </button>
          <button type="button" onClick={openAdd} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" />
            Add Expense
          </button>
        </div>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Tilt3DCard maxTilt={6} glowColor="rgba(251,113,133,0.2)" className="p-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-slate-400">Total This Month</p>
            <p className="text-lg font-bold font-mono text-rose-400 mt-1">
              <AnimatedNumber value={totals.total} format="inr" />
            </p>
          </div>
          <KpiIconBox tone="rose" size="sm"><Receipt className="w-4 h-4" /></KpiIconBox>
        </Tilt3DCard>
        <Tilt3DCard maxTilt={6} glowColor="rgba(167,139,250,0.2)" className="p-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-slate-400">Fixed Expenses</p>
            <p className="text-lg font-bold font-mono text-violet-200 mt-1">
              <AnimatedNumber value={totals.fixed} format="inr" />
            </p>
          </div>
          <KpiIconBox tone="violet" variant="soft" size="sm"><Landmark className="w-4 h-4" /></KpiIconBox>
        </Tilt3DCard>
        <Tilt3DCard maxTilt={6} glowColor="rgba(251,191,36,0.2)" className="p-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-slate-400">Variable Expenses</p>
            <p className="text-lg font-bold font-mono text-amber-300 mt-1">
              <AnimatedNumber value={totals.variable} format="inr" />
            </p>
          </div>
          <KpiIconBox tone="amber" size="sm"><Zap className="w-4 h-4" /></KpiIconBox>
        </Tilt3DCard>
        <Tilt3DCard maxTilt={6} glowColor="rgba(34,211,238,0.2)" className="p-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-slate-400">Annual Total ({selectedMonth.slice(0, 4)})</p>
            <p className="text-lg font-bold font-mono text-cyan-300 mt-1">
              <AnimatedNumber value={totals.annual} format="inr" />
            </p>
          </div>
          <KpiIconBox tone="blue" variant="soft" size="sm"><CalendarRange className="w-4 h-4" /></KpiIconBox>
        </Tilt3DCard>
      </div>

      {/* Category breakdown chart — Scroll Reactive 3D */}
      {categoryChart.length > 0 && (
        <ScrollReactiveChart parallax={22} tilt={5.5}>
          <InteractiveCard className="p-5">
            <h3 className="text-sm font-semibold text-white mb-3">Expense Breakdown by Category</h3>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChart} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 4" stroke={CHART_COLORS.grid} vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: CHART_COLORS.tick }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 11, fill: CHART_COLORS.tick }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => formatAxisINR(Number(v))}
                  />
                  <Tooltip
                    formatter={(v) => formatINR(Number(v))}
                    cursor={{ fill: 'rgba(251,113,133,0.06)' }}
                    contentStyle={DARK_TOOLTIP_STYLE}
                    itemStyle={{ color: '#F1F5F9' }}
                  />
                  <Bar dataKey="total" name="Amount" radius={[8, 8, 0, 0]} animationDuration={800}>
                    {categoryChart.map((_, i) => (
                      <Cell key={i} fill={EXPENSE_BAR_PALETTE[i % EXPENSE_BAR_PALETTE.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </InteractiveCard>
        </ScrollReactiveChart>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-1 p-1 bg-[#0E172A]/85 border border-white/[0.1] rounded-lg">
          {(['all', 'Fixed', 'Variable'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                typeFilter === t
                  ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-[#04101F] font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {t === 'all' ? 'All Types' : t}
            </button>
          ))}
        </div>
        <select
          aria-label="Filter by category"
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="rounded-lg border border-white/[0.12] bg-[#0E172A] px-3 py-2 text-xs font-medium text-slate-200 cursor-pointer"
        >
          <option value="all">All Categories</option>
          {allCategories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select
          aria-label="Filter by building"
          value={buildingFilter}
          onChange={(e) => setBuildingFilter(e.target.value)}
          className="rounded-lg border border-white/[0.12] bg-[#0E172A] px-3 py-2 text-xs font-medium text-slate-200 cursor-pointer"
        >
          <option value="all">All Buildings</option>
          {state.buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </div>

      {/* Table */}
      {monthExpenses.length === 0 ? (
        <EmptyState
          title="No expenses recorded for this month"
          description="Log fixed costs (lease, salaries, internet) and variable costs (electricity, groceries, repairs) for accurate profit reporting."
          actionLabel="Record First Expense"
          onAction={openAdd}
          icon={<FileText className="w-5 h-5" />}
        />
      ) : (
        <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-2xl overflow-hidden backdrop-blur-md">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-white/[0.03] border-b border-white/[0.08] text-xs text-slate-400">
                <tr>
                  <th className="text-left font-medium px-4 py-3">Date</th>
                  <th className="text-left font-medium px-4 py-3">Expense Title</th>
                  <th className="text-left font-medium px-4 py-3">Category</th>
                  <th className="text-left font-medium px-4 py-3">Type</th>
                  <th className="text-left font-medium px-4 py-3">Building</th>
                  <th className="text-left font-medium px-4 py-3">Vendor / Mode</th>
                  <th className="text-right font-medium px-4 py-3">Amount</th>
                  <th className="text-right font-medium px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {monthExpenses.map((e) => (
                  <tr key={e.id} className="hover:bg-white/[0.03] transition-colors">
                    <td className="px-4 py-2.5 text-xs font-mono text-slate-400">{formatDateIN(e.date)}</td>
                    <td className="px-4 py-2.5 font-medium text-white">
                      {e.title}
                      {e.linkedMaintenanceId && (
                        <span className="text-[11px] font-normal text-slate-400 ml-1.5">· Linked ticket</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-300">{e.category}</td>
                    <td className="px-4 py-2.5">
                      <StatusText tone={e.expenseType === 'Fixed' ? 'blue' : 'amber'}>{e.expenseType}</StatusText>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-300">
                      {state.buildings.find((b) => b.id === e.buildingId)?.name || 'General'}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-400">
                      {e.vendor || '—'} · {e.paymentMethod}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold text-rose-400 tabular-nums">
                      {formatINR(e.amount)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => openEdit(e)} aria-label={`Edit ${e.title}`} className="p-1.5 text-slate-400 hover:text-cyan-300 hover:bg-white/[0.06] rounded cursor-pointer">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => setConfirmDel(e)} aria-label={`Delete ${e.title}`} className="p-1.5 text-rose-400 hover:bg-rose-500/15 rounded cursor-pointer">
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

      <Modal open={modalOpen} title={editing ? 'Edit Expense' : 'Record Expense'} onClose={() => setModalOpen(false)}>
        <form onSubmit={submitForm} className="space-y-4">
          {formError && <p className="text-xs text-rose-300 bg-rose-500/15 border border-rose-400/30 rounded-lg px-3 py-2">{formError}</p>}
          <Field label="Expense Title" required>
            <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. MSEDCL electricity bill" />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Expense Type">
              <select
                className={inputCls}
                value={expenseType}
                onChange={(e) => {
                  const t = e.target.value as ExpenseType;
                  setExpenseType(t);
                  setCategory(t === 'Fixed' ? FIXED_EXPENSE_CATEGORIES[0] : VARIABLE_EXPENSE_CATEGORIES[0]);
                }}
              >
                <option value="Fixed">Fixed</option>
                <option value="Variable">Variable</option>
              </select>
            </Field>
            <Field label="Category">
              <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)}>
                {allCategories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Amount (₹)" required>
              <input type="number" min={1} className={`${inputCls} font-mono`} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
            </Field>
            <Field label="Date" required>
              <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Field label="Associated Building">
              <select className={inputCls} value={buildingId} onChange={(e) => setBuildingId(e.target.value)}>
                <option value="">General / All buildings</option>
                {state.buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>
            <Field label="Payment Method">
              <select className={inputCls} value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMode)}>
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Bank transfer">Bank transfer</option>
                <option value="Other">Other</option>
              </select>
            </Field>
          </div>
          <Field label="Vendor / Service Provider">
            <input className={inputCls} value={vendor} onChange={(e) => setVendor(e.target.value)} placeholder="Vendor name" />
          </Field>
          <Field label="Invoice / Receipt Reference (optional)">
            <input className={inputCls} value={attachmentName} onChange={(e) => setAttachmentName(e.target.value)} placeholder="e.g. INV-2026-081.pdf" />
          </Field>
          <Field label="Notes">
            <textarea className={inputCls} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>{editing ? 'Save Changes' : 'Add Expense'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDel)}
        title={`Delete "${confirmDel?.title}"?`}
        message="This removes the expense from your ledger and recalculates monthly profit automatically."
        confirmLabel="Delete Expense"
        destructive
        onCancel={() => setConfirmDel(null)}
        onConfirm={() => {
          if (confirmDel) onDeleteExpense(confirmDel.id);
          setConfirmDel(null);
        }}
      />
    </div>
  );
}
