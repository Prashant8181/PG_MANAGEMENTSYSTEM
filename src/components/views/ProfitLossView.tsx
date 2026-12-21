import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BadgeIndianRupee, Download, Landmark, Plus, Receipt, ShieldCheck, Trash2, TrendingUp } from 'lucide-react';
import type { AppDataState, OtherIncome, PaymentMode } from '../../types';
import { computeBuildingSummaries, computeMonthlyFinancials, computeMonthlyTrends } from '../../utils/analytics';
import { downloadCSV, formatAxisINR, formatDateIN, formatINR, formatMonthLabel, generateId, getTodayISO } from '../../utils/format';
import {
  AnimatedNumber,
  CHART_COLORS,
  DARK_TOOLTIP_STYLE,
  InteractiveCard,
  KpiIconBox,
  ScrollReactiveChart,
  Tilt3DCard,
} from '../MotionPrimitives';
import { btnPrimaryCls, btnSecondaryCls, Field, inputCls, Modal } from '../ui';

interface ProfitLossViewProps {
  state: AppDataState;
  selectedMonth: string;
  onAddOtherIncome: (item: OtherIncome) => void;
  onDeleteOtherIncome: (id: string) => void;
}

export function ProfitLossView({
  state,
  selectedMonth,
  onAddOtherIncome,
  onDeleteOtherIncome,
}: ProfitLossViewProps) {
  const todayISO = getTodayISO();
  const [incomeModal, setIncomeModal] = useState(false);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState(0);
  const [date, setDate] = useState(todayISO);
  const [buildingId, setBuildingId] = useState(state.buildings[0]?.id || '');
  const [mode, setMode] = useState<PaymentMode>('UPI');
  const [notes, setNotes] = useState('');
  const [chartType, setChartType] = useState<'bar' | 'area'>('bar');

  const fin = useMemo(() => computeMonthlyFinancials(state, selectedMonth, todayISO), [state, selectedMonth, todayISO]);
  const trends = useMemo(() => computeMonthlyTrends(state, selectedMonth, 5), [state, selectedMonth]);
  const buildingSummaries = useMemo(() => computeBuildingSummaries(state, selectedMonth), [state, selectedMonth]);

  const ytdYear = selectedMonth.slice(0, 4);
  const ytd = useMemo(() => {
    const billed = state.rentInvoices.filter((i) => i.monthKey.startsWith(ytdYear)).reduce((s, i) => s + i.totalDue, 0);
    const collected = state.payments.filter((p) => p.monthKey.startsWith(ytdYear) && !p.isAdvance).reduce((s, p) => s + p.amount, 0);
    const other = state.otherIncome.filter((o) => o.monthKey.startsWith(ytdYear)).reduce((s, o) => s + o.amount, 0);
    const exp = state.expenses.filter((e) => e.monthKey.startsWith(ytdYear)).reduce((s, e) => s + e.amount, 0);
    return {
      billed,
      collected,
      other,
      exp,
      cashProfit: collected + other - exp,
      accrualProfit: billed + other - exp,
    };
  }, [state, ytdYear]);

  const monthOtherIncome = state.otherIncome.filter((o) => o.monthKey === selectedMonth);

  const exportPnLCSV = () => {
    downloadCSV(
      `Advika_Boys_PG_PnL_${selectedMonth}.csv`,
      ['Metric', 'Cash Basis (INR)', 'Accrual Basis (INR)'],
      [
        ['Rent Billed / Earned', '', fin.rentBilled],
        ['Rent Collected (Actual Received)', fin.rentCollected, ''],
        ['Outstanding Rent', fin.pendingRent, fin.pendingRent],
        ['Other Operating Income', fin.otherIncome, fin.otherIncome],
        ['Fixed Expenses', fin.fixedExpenses, fin.fixedExpenses],
        ['Variable Expenses', fin.variableExpenses, fin.variableExpenses],
        ['Total Operating Expenses', fin.totalExpenses, fin.totalExpenses],
        ['Net Operating Profit', fin.netCashProfit, fin.netAccrualProfit],
        ['Security Deposits Held (Liability - Excluded from Profit)', fin.depositsHeldLiability, fin.depositsHeldLiability],
      ]
    );
  };

  const submitIncome = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || amount <= 0) return;
    onAddOtherIncome({
      id: generateId('oi'),
      ownerId: state.workspace.ownerId,
      title: title.trim(),
      amount: Number(amount),
      date,
      monthKey: date.slice(0, 7) || selectedMonth,
      buildingId,
      mode,
      notes: notes.trim(),
    });
    setIncomeModal(false);
    setTitle('');
    setAmount(0);
    setNotes('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            Profit & Loss · <span className="text-cyan-300">{formatMonthLabel(selectedMonth)}</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">Cash basis vs accrual basis accounting · Security deposits separated as liabilities</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setIncomeModal(true)} className={btnSecondaryCls}>
            <Plus className="w-4 h-4" />
            Add Other Income
          </button>
          <button type="button" onClick={exportPnLCSV} className={btnPrimaryCls}>
            <Download className="w-4 h-4" />
            Export P&L CSV
          </button>
        </div>
      </div>

      {/* Cash vs Accrual Side-by-Side Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Tilt3DCard maxTilt={4} glowColor="rgba(34,211,238,0.16)" className="p-6 space-y-3">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <div>
              <h3 className="text-base font-semibold text-white">Cash Operating Statement</h3>
              <p className="text-xs text-slate-400">Collected Income + Other Income − Actual Expenses</p>
            </div>
            <span className="text-xs font-mono font-semibold text-cyan-300">Cash Basis</span>
          </div>
          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between"><dt className="text-slate-300">Rent Collected</dt><dd className="font-mono tabular-nums text-emerald-300 font-medium">{formatINR(fin.rentCollected)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-300">Other Operating Income</dt><dd className="font-mono tabular-nums text-emerald-300">{formatINR(fin.otherIncome)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-300">Total Operating Expenses</dt><dd className="font-mono tabular-nums text-rose-400">− {formatINR(fin.totalExpenses)}</dd></div>
            <div className="flex justify-between pt-3 border-t border-white/[0.08] font-semibold text-base">
              <dt className="text-white">Net Cash Operating Profit</dt>
              <dd className={`font-mono tabular-nums ${fin.netCashProfit >= 0 ? 'text-emerald-300' : 'text-rose-400'}`}>{formatINR(fin.netCashProfit)}</dd>
            </div>
          </dl>
        </Tilt3DCard>

        <Tilt3DCard maxTilt={4} glowColor="rgba(167,139,250,0.16)" className="p-6 space-y-3">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <div>
              <h3 className="text-base font-semibold text-white">Accrual Operating Statement</h3>
              <p className="text-xs text-slate-400">Earned/Billed Rent + Other Income − Actual Expenses</p>
            </div>
            <span className="text-xs font-mono font-semibold text-violet-300">Accrual Basis</span>
          </div>
          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between"><dt className="text-slate-300">Rent Billed / Earned</dt><dd className="font-mono tabular-nums text-white font-medium">{formatINR(fin.rentBilled)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-300">Other Operating Income</dt><dd className="font-mono tabular-nums text-white">{formatINR(fin.otherIncome)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-300">Total Operating Expenses</dt><dd className="font-mono tabular-nums text-rose-400">− {formatINR(fin.totalExpenses)}</dd></div>
            <div className="flex justify-between pt-3 border-t border-white/[0.08] font-semibold text-base">
              <dt className="text-white">Net Accrual Operating Result</dt>
              <dd className={`font-mono tabular-nums ${fin.netAccrualProfit >= 0 ? 'text-emerald-300' : 'text-rose-400'}`}>{formatINR(fin.netAccrualProfit)}</dd>
            </div>
          </dl>
        </Tilt3DCard>
      </div>

      {/* Liability Callout + YTD Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Tilt3DCard maxTilt={6} glowColor="rgba(167,139,250,0.2)" className="p-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-slate-400">Deposits Held (Liability)</p>
            <p className="text-lg font-bold font-mono text-violet-200 mt-1">
              <AnimatedNumber value={fin.depositsHeldLiability} format="inr" />
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Excluded from profit</p>
          </div>
          <KpiIconBox tone="violet" variant="soft" size="sm"><ShieldCheck className="w-4 h-4" /></KpiIconBox>
        </Tilt3DCard>
        <Tilt3DCard maxTilt={6} glowColor="rgba(52,211,153,0.2)" className="p-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-slate-400">YTD Collected ({ytdYear})</p>
            <p className="text-lg font-bold font-mono text-emerald-300 mt-1">
              <AnimatedNumber value={ytd.collected} format="inr" />
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Actual cash inflows</p>
          </div>
          <KpiIconBox tone="emerald" size="sm"><BadgeIndianRupee className="w-4 h-4" /></KpiIconBox>
        </Tilt3DCard>
        <Tilt3DCard maxTilt={6} glowColor="rgba(251,113,133,0.2)" className="p-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-slate-400">YTD Expenses ({ytdYear})</p>
            <p className="text-lg font-bold font-mono text-rose-400 mt-1">
              <AnimatedNumber value={ytd.exp} format="inr" />
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Fixed & variable costs</p>
          </div>
          <KpiIconBox tone="rose" variant="soft" size="sm"><Receipt className="w-4 h-4" /></KpiIconBox>
        </Tilt3DCard>
        <Tilt3DCard maxTilt={6} glowColor="rgba(34,211,238,0.2)" className="p-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-slate-400">YTD Cash Profit ({ytdYear})</p>
            <p className={`text-lg font-bold font-mono mt-1 ${ytd.cashProfit >= 0 ? 'text-cyan-300' : 'text-rose-400'}`}>
              <AnimatedNumber value={ytd.cashProfit} format="inr" />
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Net operating result</p>
          </div>
          <KpiIconBox tone={ytd.cashProfit >= 0 ? 'teal' : 'rose'} size="sm">
            {ytd.cashProfit >= 0 ? <TrendingUp className="w-4 h-4" /> : <Landmark className="w-4 h-4" />}
          </KpiIconBox>
        </Tilt3DCard>
      </div>

      {/* Scroll-Reactive Month-on-Month Comparison Chart */}
      <ScrollReactiveChart parallax={26} tilt={6}>
        <InteractiveCard className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="text-sm font-semibold text-white">Month-on-Month Profit Comparison</h3>
            <div className="flex items-center gap-1 p-1 bg-white/[0.05] border border-white/[0.08] rounded-xl">
              {(['bar', 'area'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setChartType(m)}
                  className={`relative px-3 py-1 text-xs font-medium rounded-lg cursor-pointer ${
                    chartType === m ? 'text-[#04101F]' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {chartType === m && (
                    <motion.span
                      layoutId="pnlChartMode"
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      className="absolute inset-0 bg-gradient-to-r from-cyan-300 to-sky-400 rounded-lg shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{m === 'bar' ? 'Bars' : 'Trend'}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {chartType === 'bar' ? (
                <BarChart data={trends}>
                  <defs>
                    <linearGradient id="pnlCyanBar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={CHART_COLORS.cyan} />
                      <stop offset="100%" stopColor="#0284C7" />
                    </linearGradient>
                    <linearGradient id="pnlGreenBarDark" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={CHART_COLORS.emerald} />
                      <stop offset="100%" stopColor="#059669" />
                    </linearGradient>
                    <linearGradient id="pnlRoseBar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={CHART_COLORS.rose} />
                      <stop offset="100%" stopColor="#E11D48" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 4" stroke={CHART_COLORS.grid} vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: CHART_COLORS.tick }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: CHART_COLORS.tick }} axisLine={false} tickLine={false} tickFormatter={(v) => formatAxisINR(Number(v))} />
                  <Tooltip
                    formatter={(v) => formatINR(Number(v))}
                    cursor={{ fill: 'rgba(34,211,238,0.06)' }}
                    contentStyle={DARK_TOOLTIP_STYLE}
                    itemStyle={{ color: '#F1F5F9' }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} formatter={(v) => <span className="text-slate-300">{v}</span>} />
                  <Bar dataKey="collected" name="Collected Rent" fill="url(#pnlCyanBar)" radius={[6, 6, 0, 0]} animationDuration={800} />
                  <Bar dataKey="expenses" name="Expenses" fill="url(#pnlRoseBar)" radius={[6, 6, 0, 0]} animationDuration={800} />
                  <Bar dataKey="profit" name="Net Cash Profit" fill="url(#pnlGreenBarDark)" radius={[6, 6, 0, 0]} animationDuration={800} />
                </BarChart>
              ) : (
                <AreaChart data={trends}>
                  <defs>
                    <linearGradient id="pnlAreaColDark" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CHART_COLORS.cyan} stopOpacity={0.38} />
                      <stop offset="95%" stopColor={CHART_COLORS.cyan} stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="pnlAreaProfDark" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CHART_COLORS.emerald} stopOpacity={0.38} />
                      <stop offset="95%" stopColor={CHART_COLORS.emerald} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 4" stroke={CHART_COLORS.grid} vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: CHART_COLORS.tick }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: CHART_COLORS.tick }} axisLine={false} tickLine={false} tickFormatter={(v) => formatAxisINR(Number(v))} />
                  <Tooltip formatter={(v) => formatINR(Number(v))} contentStyle={DARK_TOOLTIP_STYLE} itemStyle={{ color: '#F1F5F9' }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} formatter={(v) => <span className="text-slate-300">{v}</span>} />
                  <Area type="monotone" dataKey="collected" name="Collected Rent" stroke={CHART_COLORS.cyan} strokeWidth={2.5} fill="url(#pnlAreaColDark)" animationDuration={800} />
                  <Area type="monotone" dataKey="expenses" name="Expenses" stroke={CHART_COLORS.rose} strokeWidth={2.2} fillOpacity={0} strokeDasharray="5 4" animationDuration={800} />
                  <Area type="monotone" dataKey="profit" name="Net Cash Profit" stroke={CHART_COLORS.emerald} strokeWidth={2.5} fill="url(#pnlAreaProfDark)" animationDuration={800} />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </InteractiveCard>
      </ScrollReactiveChart>

      {/* Building-wise Profitability */}
      <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-2xl overflow-hidden backdrop-blur-md">
        <div className="px-5 py-3.5 border-b border-white/[0.08]">
          <h3 className="text-sm font-semibold text-white">Building-wise Profitability · {formatMonthLabel(selectedMonth)}</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-white/[0.03] border-b border-white/[0.08] text-xs text-slate-400">
              <tr>
                <th className="text-left font-medium px-4 py-3">Building</th>
                <th className="text-right font-medium px-4 py-3">Occupancy</th>
                <th className="text-right font-medium px-4 py-3">Rent Collected</th>
                <th className="text-right font-medium px-4 py-3">Other Income</th>
                <th className="text-right font-medium px-4 py-3">Expenses</th>
                <th className="text-right font-medium px-4 py-3">Net Cash Profit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {buildingSummaries.length === 0 ? (
                <tr><td colSpan={6} className="text-center text-xs text-slate-400 py-8">No buildings added yet</td></tr>
              ) : (
                buildingSummaries.map((b) => (
                  <tr key={b.building.id} className="hover:bg-white/[0.03] transition-colors">
                    <td className="px-4 py-3 font-medium text-white">{b.building.name}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-cyan-300">{b.occupancyPct.toFixed(1)}%</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-emerald-300">{formatINR(b.rentCollected)}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-300">{formatINR(b.otherIncome)}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-rose-400">{formatINR(b.expenses)}</td>
                    <td className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${b.netCashProfit >= 0 ? 'text-emerald-300' : 'text-rose-400'}`}>
                      {formatINR(b.netCashProfit)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Other Income Table */}
      <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-2xl overflow-hidden backdrop-blur-md">
        <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">Other Operating Income · {formatMonthLabel(selectedMonth)}</h3>
          <button type="button" onClick={() => setIncomeModal(true)} className="text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer">
            + Add Income
          </button>
        </div>
        {monthOtherIncome.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-8">No other income recorded (e.g. parking fees, laundry tokens).</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-white/[0.06]">
                {monthOtherIncome.map((o) => (
                  <tr key={o.id} className="hover:bg-white/[0.03]">
                    <td className="px-4 py-2.5 text-xs font-mono text-slate-400">{formatDateIN(o.date)}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-100">{o.title}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-400">{o.mode}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold text-emerald-300 tabular-nums">{formatINR(o.amount)}</td>
                    <td className="px-4 py-2.5 text-right">
                      <button type="button" onClick={() => onDeleteOtherIncome(o.id)} aria-label={`Delete ${o.title}`} className="p-1 text-rose-400 hover:bg-rose-500/15 rounded cursor-pointer">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={incomeModal} title="Add Other Operating Income" onClose={() => setIncomeModal(false)}>
        <form onSubmit={submitIncome} className="space-y-4">
          <Field label="Title" required>
            <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Two-wheeler parking fees" />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Amount (₹)" required>
              <input type="number" min={1} className={`${inputCls} font-mono`} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
            </Field>
            <Field label="Date" required>
              <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Field label="Building">
              <select className={inputCls} value={buildingId} onChange={(e) => setBuildingId(e.target.value)}>
                <option value="">General</option>
                {state.buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>
            <Field label="Mode">
              <select className={inputCls} value={mode} onChange={(e) => setMode(e.target.value as PaymentMode)}>
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Bank transfer">Bank transfer</option>
                <option value="Other">Other</option>
              </select>
            </Field>
          </div>
          <Field label="Notes">
            <input className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setIncomeModal(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Income</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
