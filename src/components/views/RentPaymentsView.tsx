import { useMemo, useState } from 'react';
import { AlertOctagon, BadgeIndianRupee, ClockAlert, Plus, Printer, ReceiptIndianRupee, Trash2, Wallet } from 'lucide-react';
import type { AppDataState, InvoiceStatus, Payment, PaymentMode, RentInvoice } from '../../types';
import { computeInvoiceStatus, computeMonthlyFinancials, isDuplicatePayment } from '../../utils/analytics';
import { formatDateIN, formatINR, formatMonthLabel, generateId, getTodayISO } from '../../utils/format';
import { AnimatedNumber, CHART_COLORS, KpiIconBox, MiniRingProgress, Tilt3DCard } from '../MotionPrimitives';
import { btnPrimaryCls, btnSecondaryCls, ConfirmDialog, EmptyState, Field, inputCls, Modal, StatusText } from '../ui';

interface RentPaymentsViewProps {
  state: AppDataState;
  selectedMonth: string;
  globalSearch: string;
  onGenerateMonthlyDues: (monthKey: string) => number;
  onRecordPayment: (payment: Payment, invoiceId?: string) => void;
  onDeletePayment: (paymentId: string) => void;
}

export function RentPaymentsView({
  state,
  selectedMonth,
  globalSearch,
  onGenerateMonthlyDues,
  onRecordPayment,
  onDeletePayment,
}: RentPaymentsViewProps) {
  const todayISO = getTodayISO();
  const [subTab, setSubTab] = useState<'ledger' | 'payments' | 'deposits'>('ledger');
  const [buildingFilter, setBuildingFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | InvoiceStatus>('all');
  const [modeFilter, setModeFilter] = useState<'all' | PaymentMode>('all');
  const [notice, setNotice] = useState('');

  // Record payment modal
  const [payOpen, setPayOpen] = useState(false);
  const [targetInvoice, setTargetInvoice] = useState<RentInvoice | null>(null);
  const [payTenantId, setPayTenantId] = useState('');
  const [payAmount, setPayAmount] = useState(0);
  const [payDate, setPayDate] = useState(todayISO);
  const [payMode, setPayMode] = useState<PaymentMode>('UPI');
  const [payRef, setPayRef] = useState('');
  const [payIsAdvance, setPayIsAdvance] = useState(false);
  const [payNotes, setPayNotes] = useState('');
  const [payError, setPayError] = useState('');

  // Receipt modal
  const [receiptPayment, setReceiptPayment] = useState<Payment | null>(null);
  const [voidId, setVoidId] = useState<string | null>(null);

  const fin = useMemo(() => computeMonthlyFinancials(state, selectedMonth, todayISO), [state, selectedMonth, todayISO]);

  const invoices = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return state.rentInvoices
      .filter((inv) => {
        if (inv.monthKey !== selectedMonth) return false;
        if (buildingFilter !== 'all' && inv.buildingId !== buildingFilter) return false;
        const computed = computeInvoiceStatus(inv.totalDue, inv.amountPaid, inv.dueDate, todayISO);
        if (statusFilter !== 'all' && computed !== statusFilter) return false;
        if (q && !`${inv.tenantName} ${inv.roomNumber}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .map((inv) => ({
        ...inv,
        computedStatus: computeInvoiceStatus(inv.totalDue, inv.amountPaid, inv.dueDate, todayISO),
        balance: Math.max(0, inv.totalDue - inv.amountPaid),
      }));
  }, [state.rentInvoices, selectedMonth, buildingFilter, statusFilter, globalSearch, todayISO]);

  const payments = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return state.payments
      .filter((p) => {
        if (p.monthKey !== selectedMonth) return false;
        if (buildingFilter !== 'all' && p.buildingId !== buildingFilter) return false;
        if (modeFilter !== 'all' && p.mode !== modeFilter) return false;
        if (q && !`${p.tenantName} ${p.receiptNumber} ${p.reference}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));
  }, [state.payments, selectedMonth, buildingFilter, modeFilter, globalSearch]);

  const openPayForInvoice = (inv: RentInvoice) => {
    setTargetInvoice(inv);
    setPayTenantId(inv.tenantId);
    setPayAmount(Math.max(0, inv.totalDue - inv.amountPaid));
    setPayDate(todayISO);
    setPayMode('UPI');
    setPayRef('');
    setPayIsAdvance(false);
    setPayNotes('');
    setPayError('');
    setPayOpen(true);
  };

  const openStandalonePayment = () => {
    const active = state.tenants.filter((t) => t.status !== 'Checked Out')[0];
    setTargetInvoice(null);
    setPayTenantId(active?.id || '');
    setPayAmount(active ? active.monthlyRent + active.foodCharges + active.additionalCharges : 0);
    setPayDate(todayISO);
    setPayMode('UPI');
    setPayRef('');
    setPayIsAdvance(false);
    setPayNotes('');
    setPayError('');
    setPayOpen(true);
  };

  const submitPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const tenant = state.tenants.find((t) => t.id === payTenantId);
    if (!tenant) {
      setPayError('Select a tenant.');
      return;
    }
    const amt = Number(payAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setPayError('Payment amount must be greater than ₹0.');
      return;
    }
    if (isDuplicatePayment(state.payments, {
      tenantId: tenant.id,
      monthKey: selectedMonth,
      amount: amt,
      paymentDate: payDate,
      reference: payRef,
    })) {
      setPayError('Duplicate payment detected with the same tenant, amount, date, or transaction reference.');
      return;
    }

    const rcpNumber = `ADV-${String(state.payments.length + 1001).padStart(4, '0')}`;
    const payment: Payment = {
      id: generateId('pay'),
      ownerId: state.workspace.ownerId,
      invoiceId: targetInvoice?.id,
      tenantId: tenant.id,
      tenantName: tenant.fullName,
      buildingId: tenant.buildingId,
      monthKey: selectedMonth,
      amount: amt,
      paymentDate: payDate,
      mode: payMode,
      reference: payRef.trim(),
      isAdvance: payIsAdvance,
      receiptNumber: rcpNumber,
      notes: payNotes.trim(),
    };
    onRecordPayment(payment, targetInvoice?.id);
    setPayOpen(false);
    setReceiptPayment(payment);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            Rent & Payments · <span className="text-cyan-300">{formatMonthLabel(selectedMonth)}</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">Track dues, partial payments, advances, receipts & security deposit liabilities</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const created = onGenerateMonthlyDues(selectedMonth);
              setNotice(created > 0 ? `Generated ${created} monthly rent due(s) for ${formatMonthLabel(selectedMonth)}.` : `All active tenants already have dues for ${formatMonthLabel(selectedMonth)}.`);
              setTimeout(() => setNotice(''), 4000);
            }}
            className={btnSecondaryCls}
          >
            Generate Monthly Dues
          </button>
          <button type="button" onClick={openStandalonePayment} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" />
            Record Payment
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-cyan-400/30 bg-cyan-500/12 px-4 py-2.5 text-xs font-medium text-cyan-100">
          {notice}
        </div>
      )}

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <Tilt3DCard maxTilt={6} glowColor="rgba(56,189,248,0.18)" className="p-4 flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium text-slate-400">Expected This Month</p>
            <p className="text-lg font-bold font-mono text-white mt-1">
              <AnimatedNumber value={fin.rentBilled} format="inr" />
            </p>
          </div>
          <KpiIconBox tone="blue" size="sm"><Wallet className="w-4 h-4" /></KpiIconBox>
        </Tilt3DCard>
        <Tilt3DCard maxTilt={6} glowColor="rgba(52,211,153,0.22)" className="p-4 flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium text-slate-400">Total Received</p>
            <p className="text-lg font-bold font-mono text-emerald-300 mt-1">
              <AnimatedNumber value={fin.rentCollected} format="inr" />
            </p>
          </div>
          <KpiIconBox tone="emerald" size="sm"><BadgeIndianRupee className="w-4 h-4" /></KpiIconBox>
        </Tilt3DCard>
        <Tilt3DCard maxTilt={6} glowColor="rgba(251,191,36,0.2)" className="p-4 flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium text-slate-400">Outstanding</p>
            <p className="text-lg font-bold font-mono text-amber-300 mt-1">
              <AnimatedNumber value={fin.pendingRent} format="inr" />
            </p>
          </div>
          <KpiIconBox tone="amber" variant="soft" size="sm"><ClockAlert className="w-4 h-4" /></KpiIconBox>
        </Tilt3DCard>
        <Tilt3DCard maxTilt={6} glowColor="rgba(251,113,133,0.2)" className="p-4 flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium text-slate-400">Overdue Amount</p>
            <p className="text-lg font-bold font-mono text-rose-400 mt-1">
              <AnimatedNumber value={fin.overdueRent} format="inr" />
            </p>
          </div>
          <KpiIconBox tone="rose" size="sm"><AlertOctagon className="w-4 h-4" /></KpiIconBox>
        </Tilt3DCard>
        <Tilt3DCard maxTilt={6} glowColor="rgba(167,139,250,0.2)" className="p-4 flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium text-slate-400">Collection %</p>
            <p className="text-lg font-bold font-mono text-cyan-300 mt-1">
              <AnimatedNumber value={fin.collectionPct} format="percent" decimals={1} />
            </p>
          </div>
          <MiniRingProgress
            percent={fin.collectionPct}
            size={44}
            stroke={5}
            color={fin.collectionPct >= 85 ? CHART_COLORS.emerald : fin.collectionPct >= 50 ? CHART_COLORS.cyan : CHART_COLORS.amber}
          />
        </Tilt3DCard>
      </div>

      {/* Sub Tabs & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#0E172A]/85 border border-white/[0.1] rounded-lg">
          {[
            { id: 'ledger', label: 'Monthly Dues Ledger' },
            { id: 'payments', label: 'Payment Receipts' },
            { id: 'deposits', label: 'Security Deposits (Liabilities)' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                subTab === t.id
                  ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-[#04101F] font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Filter by building"
            value={buildingFilter}
            onChange={(e) => setBuildingFilter(e.target.value)}
            className="rounded-lg border border-white/[0.12] bg-[#0E172A] px-3 py-1.5 text-xs font-medium text-slate-200 cursor-pointer"
          >
            <option value="all">All Buildings</option>
            {state.buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>

          {subTab === 'ledger' && (
            <select
              aria-label="Filter by payment status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | InvoiceStatus)}
              className="rounded-lg border border-white/[0.12] bg-[#0E172A] px-3 py-1.5 text-xs font-medium text-slate-200 cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Partial">Partial</option>
              <option value="Paid">Paid</option>
              <option value="Overdue">Overdue</option>
            </select>
          )}

          {subTab === 'payments' && (
            <select
              aria-label="Filter by payment mode"
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value as 'all' | PaymentMode)}
              className="rounded-lg border border-white/[0.12] bg-[#0E172A] px-3 py-1.5 text-xs font-medium text-slate-200 cursor-pointer"
            >
              <option value="all">All Modes</option>
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Bank transfer">Bank transfer</option>
              <option value="Other">Other</option>
            </select>
          )}
        </div>
      </div>

      {/* Dues Ledger */}
      {subTab === 'ledger' && (
        invoices.length === 0 ? (
          <EmptyState
            title={`No rent dues generated for ${formatMonthLabel(selectedMonth)}`}
            description="Click 'Generate Monthly Dues' to create rent bills for all active and notice-period tenants."
            actionLabel="Generate Monthly Dues"
            onAction={() => onGenerateMonthlyDues(selectedMonth)}
            icon={<ReceiptIndianRupee className="w-5 h-5" />}
          />
        ) : (
          <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-2xl overflow-hidden backdrop-blur-md">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-white/[0.03] border-b border-white/[0.08] text-xs text-slate-400">
                  <tr>
                    <th className="text-left font-medium px-4 py-3">Tenant</th>
                    <th className="text-left font-medium px-4 py-3">Room / Bed</th>
                    <th className="text-left font-medium px-4 py-3">Due Date</th>
                    <th className="text-right font-medium px-4 py-3">Total Due</th>
                    <th className="text-right font-medium px-4 py-3">Paid</th>
                    <th className="text-right font-medium px-4 py-3">Balance</th>
                    <th className="text-left font-medium px-4 py-3">Status</th>
                    <th className="text-right font-medium px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-white/[0.03] transition-colors">
                      <td className="px-4 py-3 font-medium text-white">{inv.tenantName}</td>
                      <td className="px-4 py-3 text-xs text-slate-300">Room {inv.roomNumber} · {inv.bedLabel}</td>
                      <td className="px-4 py-3 text-xs font-mono text-slate-400">{formatDateIN(inv.dueDate)}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-100">{formatINR(inv.totalDue)}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-emerald-300">{formatINR(inv.amountPaid)}</td>
                      <td className={`px-4 py-3 text-right font-mono tabular-nums ${inv.balance > 0 ? 'text-rose-400 font-semibold' : 'text-slate-500'}`}>
                        {formatINR(inv.balance)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusText tone={inv.computedStatus === 'Paid' ? 'green' : inv.computedStatus === 'Overdue' ? 'red' : inv.computedStatus === 'Partial' ? 'amber' : 'slate'}>
                          {inv.computedStatus}
                        </StatusText>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {inv.balance > 0 ? (
                          <button
                            type="button"
                            onClick={() => openPayForInvoice(inv)}
                            className="text-xs font-medium text-cyan-300 hover:text-cyan-200 hover:underline cursor-pointer"
                          >
                            Collect
                          </button>
                        ) : (
                          <span className="text-xs text-slate-500">Settled</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      {/* Payment Receipts */}
      {subTab === 'payments' && (
        payments.length === 0 ? (
          <EmptyState
            title="No payments recorded for this month"
            description="Record full, partial, or advance payments to generate numbered receipts."
            actionLabel="Record Payment"
            onAction={openStandalonePayment}
          />
        ) : (
          <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-2xl overflow-hidden backdrop-blur-md">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-white/[0.03] border-b border-white/[0.08] text-xs text-slate-400">
                  <tr>
                    <th className="text-left font-medium px-4 py-3">Receipt</th>
                    <th className="text-left font-medium px-4 py-3">Tenant</th>
                    <th className="text-left font-medium px-4 py-3">Date</th>
                    <th className="text-left font-medium px-4 py-3">Mode</th>
                    <th className="text-left font-medium px-4 py-3">Reference</th>
                    <th className="text-right font-medium px-4 py-3">Amount</th>
                    <th className="text-right font-medium px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {payments.map((p) => (
                    <tr key={p.id} className="hover:bg-white/[0.03] transition-colors">
                      <td className="px-4 py-3 font-mono text-xs font-medium text-cyan-300">
                        {p.receiptNumber} {p.isAdvance && <span className="text-amber-300 ml-1">(Advance)</span>}
                      </td>
                      <td className="px-4 py-3 font-medium text-white">{p.tenantName}</td>
                      <td className="px-4 py-3 text-xs font-mono text-slate-400">{formatDateIN(p.paymentDate)}</td>
                      <td className="px-4 py-3 text-xs text-slate-300">{p.mode}</td>
                      <td className="px-4 py-3 text-xs font-mono text-slate-400">{p.reference || '—'}</td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-emerald-300 tabular-nums">
                        {formatINR(p.amount)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setReceiptPayment(p)}
                            className="text-xs font-medium text-cyan-300 hover:underline cursor-pointer"
                          >
                            Receipt
                          </button>
                          <button
                            type="button"
                            onClick={() => setVoidId(p.id)}
                            aria-label={`Delete receipt ${p.receiptNumber}`}
                            className="p-1 text-rose-400 hover:bg-rose-500/15 rounded cursor-pointer"
                          >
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
        )
      )}

      {/* Security Deposits Liability Table */}
      {subTab === 'deposits' && (
        <div className="space-y-4">
          <div className="bg-[#0E172A]/85 border border-violet-400/25 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 backdrop-blur-md">
            <div>
              <h3 className="text-sm font-semibold text-white">Security Deposits are Tracked as Liabilities</h3>
              <p className="text-xs text-slate-400">Deposits are refundable tenant funds and are never counted as rent revenue or operating profit.</p>
            </div>
            <div className="flex items-center gap-6 text-right font-mono tabular-nums">
              <div>
                <p className="text-[11px] text-slate-400 font-sans">Held</p>
                <p className="text-base font-bold text-violet-300">{formatINR(fin.depositsHeldLiability)}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400 font-sans">Pending Refund</p>
                <p className="text-base font-bold text-amber-300">{formatINR(fin.pendingRefundLiability)}</p>
              </div>
            </div>
          </div>
          <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-2xl overflow-hidden backdrop-blur-md">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-white/[0.03] border-b border-white/[0.08] text-xs text-slate-400">
                  <tr>
                    <th className="text-left font-medium px-4 py-3">Tenant</th>
                    <th className="text-left font-medium px-4 py-3">Room / Bed</th>
                    <th className="text-left font-medium px-4 py-3">Tenant Status</th>
                    <th className="text-right font-medium px-4 py-3">Deposit Amount</th>
                    <th className="text-left font-medium px-4 py-3">Received</th>
                    <th className="text-left font-medium px-4 py-3">Refund Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {state.tenants.map((t) => (
                    <tr key={t.id} className="hover:bg-white/[0.03]">
                      <td className="px-4 py-2.5 font-medium text-white">{t.fullName}</td>
                      <td className="px-4 py-2.5 text-xs text-slate-300">Room {t.roomNumber} · {t.bedLabel}</td>
                      <td className="px-4 py-2.5 text-xs text-slate-300">{t.status}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-100">{formatINR(t.securityDeposit)}</td>
                      <td className="px-4 py-2.5 text-xs text-slate-300">{t.depositReceived ? 'Yes' : 'No'}</td>
                      <td className="px-4 py-2.5">
                        <StatusText tone={t.depositRefundStatus === 'Refunded' ? 'green' : t.depositRefundStatus === 'Pending Refund' ? 'amber' : 'slate'}>
                          {t.depositRefundStatus}
                        </StatusText>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      <Modal
        open={payOpen}
        title={targetInvoice ? `Collect Rent · ${targetInvoice.tenantName}` : 'Record Rent Payment'}
        subtitle={targetInvoice ? `Balance due: ${formatINR(Math.max(0, targetInvoice.totalDue - targetInvoice.amountPaid))}` : `Month: ${formatMonthLabel(selectedMonth)}`}
        onClose={() => setPayOpen(false)}
      >
        <form onSubmit={submitPayment} className="space-y-4">
          {payError && <p className="text-xs text-rose-300 bg-rose-500/15 border border-rose-400/30 rounded-lg px-3 py-2">{payError}</p>}
          {!targetInvoice && (
            <Field label="Tenant" required>
              <select
                className={inputCls}
                value={payTenantId}
                onChange={(e) => {
                  setPayTenantId(e.target.value);
                  const t = state.tenants.find((x) => x.id === e.target.value);
                  if (t) setPayAmount(t.monthlyRent + t.foodCharges + t.additionalCharges);
                }}
              >
                <option value="">Select tenant...</option>
                {state.tenants.filter((t) => t.status !== 'Checked Out').map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName} (Room {t.roomNumber} · {formatINR(t.monthlyRent + t.foodCharges + t.additionalCharges)})
                  </option>
                ))}
              </select>
            </Field>
          )}
          <div className="grid grid-cols-2 gap-4">
            <Field label="Amount Received (₹)" required>
              <input type="number" min={1} className={`${inputCls} font-mono`} value={payAmount} onChange={(e) => setPayAmount(Number(e.target.value))} />
            </Field>
            <Field label="Payment Date" required>
              <input type="date" className={inputCls} value={payDate} onChange={(e) => setPayDate(e.target.value)} />
            </Field>
            <Field label="Payment Mode">
              <select className={inputCls} value={payMode} onChange={(e) => setPayMode(e.target.value as PaymentMode)}>
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Bank transfer">Bank transfer</option>
                <option value="Other">Other</option>
              </select>
            </Field>
            <Field label="Transaction Reference">
              <input className={inputCls} value={payRef} onChange={(e) => setPayRef(e.target.value)} placeholder="UTR / UPI Ref" />
            </Field>
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-slate-300">
            <input type="checkbox" checked={payIsAdvance} onChange={(e) => setPayIsAdvance(e.target.checked)} className="rounded border-white/25 bg-[#091122]" />
            Mark as advance payment (excluded from current month billed collection)
          </label>
          <Field label="Notes">
            <input className={inputCls} value={payNotes} onChange={(e) => setPayNotes(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPayOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save & Generate Receipt</button>
          </div>
        </form>
      </Modal>

      {/* Receipt Preview Modal */}
      <Modal
        open={Boolean(receiptPayment)}
        title="Payment Receipt"
        onClose={() => setReceiptPayment(null)}
      >
        {receiptPayment && (
          <div className="space-y-5">
            <div className="bg-white text-slate-900 border border-slate-200 rounded-xl p-6 space-y-4 shadow-md">
              <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                <div>
                  <p className="font-display text-lg font-bold text-[#0F2544]">
                    {state.workspace.pgName.toUpperCase()}
                  </p>
                  <p className="text-xs text-slate-500">{state.workspace.address}{state.workspace.city ? `, ${state.workspace.city}` : ''}</p>
                  <p className="text-xs text-slate-500">{state.workspace.phone}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">Receipt No.</p>
                  <p className="font-mono text-sm font-bold text-[#0F2544]">{receiptPayment.receiptNumber}</p>
                  <p className="text-xs text-slate-500 mt-1">{formatDateIN(receiptPayment.paymentDate)}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-slate-500">Received From</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{receiptPayment.tenantName}</p>
                </div>
                <div>
                  <p className="text-slate-500">Rent Period</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{formatMonthLabel(receiptPayment.monthKey)}</p>
                </div>
                <div>
                  <p className="text-slate-500">Payment Mode</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{receiptPayment.mode}</p>
                </div>
                <div>
                  <p className="text-slate-500">Transaction Ref</p>
                  <p className="font-mono font-medium text-slate-900 mt-0.5">{receiptPayment.reference || '—'}</p>
                </div>
              </div>
              <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
                <span className="text-sm font-medium text-slate-700">
                  {receiptPayment.isAdvance ? 'Advance Amount Received' : 'Rent Amount Received'}
                </span>
                <span className="font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                  {formatINR(receiptPayment.amount)}
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-2 no-print">
              <button type="button" onClick={() => setReceiptPayment(null)} className={btnSecondaryCls}>Close</button>
              <button type="button" onClick={() => window.print()} className={btnPrimaryCls}>
                <Printer className="w-4 h-4" />
                Print Receipt
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(voidId)}
        title="Void this payment receipt?"
        message="Deleting this payment will increase the linked invoice balance accordingly. Confirm only if recorded in error."
        confirmLabel="Void Payment"
        destructive
        onCancel={() => setVoidId(null)}
        onConfirm={() => {
          if (voidId) onDeletePayment(voidId);
          setVoidId(null);
        }}
      />
    </div>
  );
}
