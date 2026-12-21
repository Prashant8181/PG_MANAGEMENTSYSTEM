import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertOctagon,
  ArrowRight,
  BadgeIndianRupee,
  Bed,
  BedDouble,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  ClockAlert,
  DoorOpen,
  FileWarning,
  Layers,
  Plus,
  Receipt,
  TrendingUp,
  Upload,
  UserCheck,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import type { AppDataState, NavTab } from '../../types';
import type { ImportEntityType } from '../../utils/bulkImport';
import {
  computeAlerts,
  computeBuildingSummaries,
  computeMonthlyFinancials,
  computeMonthlyTrends,
  computeOccupancy,
  computeSharingBreakdown,
  type DashboardAlert,
} from '../../utils/analytics';
import { formatAxisINR, formatINR, formatMonthLabel, getTodayISO } from '../../utils/format';
import { Building3DPreview } from '../Building3DPreview';
import { BuildingImage } from '../BuildingImage';
import {
  AnimatedNumber,
  CHART_COLORS,
  containerStagger,
  DARK_TOOLTIP_STYLE,
  EASE_OUT_EXPO,
  InteractiveCard,
  itemReveal,
  KpiIconBox,
  MiniRingProgress,
  OccupancyGauge,
  ScrollReactiveChart,
  Tilt3DCard,
  type IconTone,
} from '../MotionPrimitives';
import { StatusText } from '../ui';

interface OverviewViewProps {
  state: AppDataState;
  selectedMonth: string;
  onNavigate: (tab: NavTab) => void;
  onQuickAddTenant: () => void;
  onLoadDemo: () => void;
  onOpenImport: (type?: ImportEntityType) => void;
}

const PIE_COLORS = [CHART_COLORS.cyan, CHART_COLORS.violet, CHART_COLORS.amber, CHART_COLORS.rose];

function getAlertIcon(category: DashboardAlert['type']) {
  switch (category) {
    case 'overdue':
      return { Icon: AlertOctagon, tone: 'rose' as IconTone };
    case 'due_today':
      return { Icon: ClockAlert, tone: 'amber' as IconTone };
    case 'checkout':
      return { Icon: CalendarClock, tone: 'blue' as IconTone };
    case 'agreement':
      return { Icon: FileWarning, tone: 'indigo' as IconTone };
    case 'maintenance':
      return { Icon: Wrench, tone: 'amber' as IconTone };
    default:
      return { Icon: BedDouble, tone: 'slate' as IconTone };
  }
}

type TrendSeriesMode = 'all' | 'collected' | 'expenses' | 'profit';

export function OverviewView({
  state,
  selectedMonth,
  onNavigate,
  onQuickAddTenant,
  onLoadDemo,
  onOpenImport,
}: OverviewViewProps) {
  const [trendMode, setTrendMode] = useState<TrendSeriesMode>('all');
  const [hoveredSliceIdx, setHoveredSliceIdx] = useState<number | null>(null);

  const todayISO = getTodayISO();
  const occ = computeOccupancy(state.buildings, state.rooms, state.beds);
  const fin = computeMonthlyFinancials(state, selectedMonth, todayISO);
  const buildingSummaries = computeBuildingSummaries(state, selectedMonth);
  const trends = computeMonthlyTrends(state, selectedMonth, 5);
  const sharing = computeSharingBreakdown(state.rooms, state.beds);
  const alerts = computeAlerts(state, todayISO);

  const occupancyPieData = [
    { name: 'Occupied', value: occ.occupiedBeds },
    { name: 'Vacant', value: occ.vacantBeds },
    { name: 'Reserved', value: occ.reservedBeds },
    ...(occ.maintenanceBeds > 0 ? [{ name: 'Maintenance', value: occ.maintenanceBeds }] : []),
  ].filter((d) => d.value > 0);

  const totalPieBeds = occupancyPieData.reduce((s, d) => s + d.value, 0);
  const activePieSlice =
    hoveredSliceIdx !== null && occupancyPieData[hoveredSliceIdx]
      ? occupancyPieData[hoveredSliceIdx]
      : null;

  const buildingChartData = buildingSummaries.map((b) => ({
    name: b.building.name.split('—')[0].trim(),
    Occupied: b.occupiedBeds,
    Vacant: b.vacantBeds,
    Reserved: b.reservedBeds,
  }));

  const isFreshEmpty = state.buildings.length === 0 && state.rooms.length === 0;

  const propertyKpis: {
    label: string;
    value: number;
    format: 'int' | 'percent';
    tone: IconTone;
    valColor: string;
    glow: string;
    Icon: typeof Building2;
    target: NavTab;
  }[] = [
    { label: 'Buildings', value: occ.totalBuildings, format: 'int', tone: 'navy', valColor: 'text-white', glow: 'rgba(34,211,238,0.18)', Icon: Building2, target: 'properties' },
    { label: 'Floors', value: occ.totalFloors, format: 'int', tone: 'indigo', valColor: 'text-indigo-200', glow: 'rgba(129,140,248,0.2)', Icon: Layers, target: 'properties' },
    { label: 'Rooms', value: occ.totalRooms, format: 'int', tone: 'blue', valColor: 'text-sky-200', glow: 'rgba(56,189,248,0.2)', Icon: DoorOpen, target: 'rooms' },
    { label: 'Total Beds', value: occ.totalBeds, format: 'int', tone: 'teal', valColor: 'text-cyan-200', glow: 'rgba(45,212,191,0.2)', Icon: BedDouble, target: 'rooms' },
    { label: 'Occupied', value: occ.occupiedBeds, format: 'int', tone: 'emerald', valColor: 'text-emerald-300', glow: 'rgba(52,211,153,0.22)', Icon: UserCheck, target: 'tenants' },
    { label: 'Vacant', value: occ.vacantBeds, format: 'int', tone: 'violet', valColor: 'text-violet-300', glow: 'rgba(167,139,250,0.2)', Icon: Bed, target: 'rooms' },
    { label: 'Reserved', value: occ.reservedBeds, format: 'int', tone: 'amber', valColor: 'text-amber-300', glow: 'rgba(251,191,36,0.2)', Icon: CalendarClock, target: 'rooms' },
    { label: 'Occupancy', value: occ.occupancyPct, format: 'percent', tone: 'blue', valColor: 'text-cyan-300', glow: 'rgba(34,211,238,0.24)', Icon: Activity, target: 'properties' },
  ];

  const profitMarginPct =
    fin.rentCollected + fin.otherIncome > 0
      ? (fin.netCashProfit / (fin.rentCollected + fin.otherIncome)) * 100
      : 0;

  return (
    <motion.div
      variants={containerStagger}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* Architectural Obsidian Hero Banner with Interactive 3D Building & Occupancy Gauge */}
      <motion.section
        variants={itemReveal}
        className="group relative rounded-2xl overflow-hidden bg-gradient-to-br from-[#0A1326] via-[#0F1D38] to-[#0A162D] border border-cyan-400/20 text-white shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85),inset_0_1px_0_0_rgba(255,255,255,0.08)] flex flex-col lg:flex-row items-stretch"
      >
        {/* Ambient architectural glow & grid */}
        <div className="pointer-events-none absolute inset-0 bg-arch-grid opacity-55" />
        <div className="pointer-events-none absolute -top-24 right-24 w-80 h-80 rounded-full bg-cyan-500/18 blur-3xl animate-ambient-drift" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 w-72 h-72 rounded-full bg-indigo-500/16 blur-3xl animate-ambient-drift" />

        {/* Enhanced Building Photo with dark fade */}
        <div className="relative lg:w-64 xl:w-72 h-44 lg:h-auto shrink-0 overflow-hidden">
          <BuildingImage
            absoluteFill
            className="transition-transform duration-700 ease-out group-hover:scale-105 opacity-85"
            cropClass="scale-[1.24] object-[50%_20%]"
          />
          <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#0A1326] via-[#0A1326]/45 to-transparent" />
        </div>

        {/* Hero Copy, Interactive 3D Isometric Model, Radial Gauge & Actions */}
        <div className="relative z-10 flex-1 p-6 lg:p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-4 flex-1 min-w-0">
            <div>
              <p className="text-xs font-mono font-medium text-cyan-300/90 tracking-wide">
                {formatMonthLabel(selectedMonth)}
                <span className="mx-1.5 text-slate-500" aria-hidden="true">/</span>
                {state.workspace.city || 'Property Operations'}
                {state.workspace.isDemoData && (
                  <>
                    <span className="mx-1.5 text-slate-500" aria-hidden="true">/</span>
                    <span className="text-amber-300 font-semibold">Sample Demo Data</span>
                  </>
                )}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white mt-1.5">
                {state.workspace.pgName || 'Advika Boys PG'}
              </h2>
              <p className="text-sm text-slate-300/90 mt-1">
                {state.workspace.ownerName
                  ? `Managed by ${state.workspace.ownerName}`
                  : 'Live property, tenant & cashflow command view'}
              </p>
            </div>

            {/* Occupancy horizontal breakdown */}
            <div className="space-y-2 max-w-md">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>
                  <strong className="font-mono text-cyan-300 tabular-nums">{occ.occupiedBeds}</strong> occupied
                  <span className="mx-1.5 text-slate-600">·</span>
                  <strong className="font-mono text-amber-300 tabular-nums">{occ.reservedBeds}</strong> reserved
                  <span className="mx-1.5 text-slate-600">·</span>
                  <strong className="font-mono text-violet-300 tabular-nums">{occ.vacantBeds}</strong> vacant
                </span>
                <span className="font-mono text-slate-300 tabular-nums">{occ.availableBeds} beds</span>
              </div>
              <div className="relative h-2.5 w-full bg-white/[0.08] rounded-full overflow-hidden border border-white/[0.06]">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.85, ease: EASE_OUT_EXPO }}
                  style={{
                    transformOrigin: 'left',
                    width: `${occ.availableBeds > 0 ? Math.min(100, (occ.occupiedBeds / occ.availableBeds) * 100) : 0}%`,
                  }}
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-emerald-400 via-cyan-400 to-sky-400 shadow-[0_0_12px_rgba(34,211,238,0.5)]"
                />
                {occ.reservedBeds > 0 && occ.availableBeds > 0 && (
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.75, delay: 0.18, ease: EASE_OUT_EXPO }}
                    style={{
                      transformOrigin: 'left',
                      left: `${Math.min(100, (occ.occupiedBeds / occ.availableBeds) * 100)}%`,
                      width: `${Math.min(
                        100 - Math.min(100, (occ.occupiedBeds / occ.availableBeds) * 100),
                        (occ.reservedBeds / occ.availableBeds) * 100
                      )}%`,
                    }}
                    className="absolute inset-y-0 bg-amber-400"
                  />
                )}
              </div>
            </div>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {isFreshEmpty ? (
                <>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => onNavigate('properties')}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 text-[#04101F] px-4 py-2 text-sm font-semibold shadow-lg shadow-cyan-500/25 hover:from-cyan-300 hover:to-sky-300 cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    Add Building
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => onOpenImport('rooms')}
                    className="inline-flex items-center gap-2 rounded-xl bg-white/[0.08] border border-white/20 text-white px-4 py-2 text-sm font-medium hover:bg-white/[0.14] cursor-pointer whitespace-nowrap backdrop-blur-sm"
                  >
                    <Upload className="w-4 h-4" />
                    Upload Template (CSV)
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={onLoadDemo}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-500/15 border border-indigo-400/30 text-indigo-200 px-3.5 py-2 text-sm font-medium hover:bg-indigo-500/25 cursor-pointer whitespace-nowrap"
                  >
                    Load Demo Data
                  </motion.button>
                </>
              ) : (
                <>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={onQuickAddTenant}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 text-[#04101F] px-4 py-2 text-sm font-semibold shadow-lg shadow-cyan-500/25 hover:from-cyan-300 hover:to-sky-300 cursor-pointer whitespace-nowrap"
                  >
                    <Users className="w-4 h-4" />
                    Add Tenant
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => onNavigate('rent')}
                    className="inline-flex items-center gap-2 rounded-xl bg-white/[0.08] border border-white/20 text-white px-4 py-2 text-sm font-medium hover:bg-white/[0.14] cursor-pointer whitespace-nowrap backdrop-blur-sm"
                  >
                    <BadgeIndianRupee className="w-4 h-4" />
                    Record Payment
                  </motion.button>
                </>
              )}
            </div>
          </div>

          {/* 3D Interactive Isometric Model + Radial Gauge */}
          <div className="hidden sm:flex items-center gap-4 shrink-0">
            <div className="hidden xl:flex items-center justify-center rounded-2xl bg-[#070E1E]/65 border border-cyan-400/15 px-2 py-1 backdrop-blur-md">
              <Building3DPreview
                buildingCount={occ.totalBuildings || 1}
                floorCount={occ.totalFloors || 4}
                occupiedBeds={occ.occupiedBeds}
                reservedBeds={occ.reservedBeds}
                totalBeds={occ.totalBeds}
              />
            </div>

            <div className="flex flex-col items-center gap-2 bg-[#070E1E]/65 border border-white/[0.12] rounded-2xl p-4 backdrop-blur-md">
              <OccupancyGauge
                occupied={occ.occupiedBeds}
                reserved={occ.reservedBeds}
                totalAvailable={occ.availableBeds}
                size={128}
                dark
              />
              <p className="text-[11px] font-mono text-cyan-200/80 tabular-nums">
                {occ.totalRooms} rooms · {occ.totalBuildings} bldg{occ.totalBuildings === 1 ? '' : 's'}
              </p>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Top-Level Property KPI Grid (8 3D Tilt Cards) */}
      <section aria-label="Property occupancy summary">
        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
          {propertyKpis.map(({ label, value, format, tone, valColor, glow, Icon, target }) => (
            <Tilt3DCard
              key={label}
              onClick={() => onNavigate(target)}
              maxTilt={9}
              glowColor={glow}
              className="p-3.5 h-full flex flex-col justify-between gap-2.5 group"
            >
              <div className="flex items-center justify-between gap-1">
                <KpiIconBox tone={tone} variant="soft" size="sm">
                  <Icon className="w-4 h-4" />
                </KpiIconBox>
                <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-cyan-300 group-hover:translate-x-0.5 transition-all" />
              </div>
              <div>
                <p className={`text-xl font-bold font-mono tracking-tight ${valColor}`}>
                  <AnimatedNumber
                    value={value}
                    format={format}
                    decimals={format === 'percent' ? 1 : 0}
                  />
                </p>
                <p className="text-[11px] font-medium text-slate-400 mt-0.5 truncate">{label}</p>
              </div>
            </Tilt3DCard>
          ))}
        </div>
      </section>

      {/* Financial Overview Strip (6 3D Tilt Cards) */}
      <section aria-label="Monthly financial overview">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-white">
            Financial Overview · <span className="text-cyan-300 font-mono font-medium">{formatMonthLabel(selectedMonth)}</span>
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('pnl')}
            className="text-xs font-medium text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1 cursor-pointer group"
          >
            View Profit & Loss
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
          <Tilt3DCard onClick={() => onNavigate('rent')} glowColor="rgba(56,189,248,0.18)" className="p-4 h-full flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-400">Expected Rent</p>
              <KpiIconBox tone="blue" size="sm">
                <Wallet className="w-4 h-4" />
              </KpiIconBox>
            </div>
            <div>
              <p className="text-lg font-bold font-mono text-white">
                <AnimatedNumber value={fin.rentBilled} format="inr" />
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">Billed for month</p>
            </div>
          </Tilt3DCard>

          <Tilt3DCard onClick={() => onNavigate('rent')} glowColor="rgba(52,211,153,0.22)" className="p-4 h-full flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-400">Rent Collected</p>
              <KpiIconBox tone="emerald" size="sm">
                <BadgeIndianRupee className="w-4 h-4" />
              </KpiIconBox>
            </div>
            <div>
              <p className="text-lg font-bold font-mono text-emerald-300">
                <AnimatedNumber value={fin.rentCollected} format="inr" />
              </p>
              <p className="text-[11px] text-emerald-400/80 mt-0.5">Actual cash received</p>
            </div>
          </Tilt3DCard>

          <Tilt3DCard onClick={() => onNavigate('rent')} glowColor="rgba(251,113,133,0.22)" className="p-4 h-full flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-400">Pending Rent</p>
              <KpiIconBox tone={fin.overdueRent > 0 ? 'rose' : 'amber'} size="sm">
                <ClockAlert className="w-4 h-4" />
              </KpiIconBox>
            </div>
            <div>
              <p className="text-lg font-bold font-mono text-rose-400">
                <AnimatedNumber value={fin.pendingRent} format="inr" />
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                {fin.overdueRent > 0 ? `${formatINR(fin.overdueRent)} overdue` : 'No overdue dues'}
              </p>
            </div>
          </Tilt3DCard>

          <Tilt3DCard onClick={() => onNavigate('expenses')} glowColor="rgba(251,191,36,0.2)" className="p-4 h-full flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-400">Expenses</p>
              <KpiIconBox tone="amber" size="sm">
                <Receipt className="w-4 h-4" />
              </KpiIconBox>
            </div>
            <div>
              <p className="text-lg font-bold font-mono text-amber-200">
                <AnimatedNumber value={fin.totalExpenses} format="inr" />
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                Fixed {formatINR(fin.fixedExpenses)}
              </p>
            </div>
          </Tilt3DCard>

          <Tilt3DCard onClick={() => onNavigate('pnl')} glowColor={fin.netCashProfit >= 0 ? 'rgba(34,211,238,0.22)' : 'rgba(251,113,133,0.22)'} className="p-4 h-full flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-400">Net Cash Profit</p>
              <KpiIconBox tone={fin.netCashProfit >= 0 ? 'teal' : 'rose'} size="sm">
                <TrendingUp className="w-4 h-4" />
              </KpiIconBox>
            </div>
            <div>
              <p
                className={`text-lg font-bold font-mono ${
                  fin.netCashProfit >= 0 ? 'text-emerald-300' : 'text-rose-400'
                }`}
              >
                <AnimatedNumber value={fin.netCashProfit} format="inr" />
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                {fin.rentCollected + fin.otherIncome > 0
                  ? `${profitMarginPct.toFixed(1)}% margin`
                  : 'Collected + other − exp.'}
              </p>
            </div>
          </Tilt3DCard>

          <Tilt3DCard onClick={() => onNavigate('rent')} glowColor="rgba(167,139,250,0.22)" className="p-4 h-full flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-400 whitespace-nowrap">Collection</p>
              <p className="text-lg font-bold font-mono text-cyan-300 mt-1">
                <AnimatedNumber value={fin.collectionPct} format="percent" decimals={1} />
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5 whitespace-nowrap">On billed rent</p>
            </div>
            <MiniRingProgress
              percent={fin.collectionPct}
              size={46}
              stroke={5}
              color={fin.collectionPct >= 85 ? CHART_COLORS.emerald : fin.collectionPct >= 50 ? CHART_COLORS.cyan : CHART_COLORS.amber}
            />
          </Tilt3DCard>
        </div>
      </section>

      {/* Primary Charts Row — Scroll-Reactive 3D Motion & Jewel Dark Palette */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <ScrollReactiveChart className="xl:col-span-2" parallax={24} tilt={6}>
          <InteractiveCard className="p-5 h-full">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-white">Revenue, Expenses & Profit Trend</h3>
                <p className="text-xs text-slate-400">6-month cash basis performance (scroll to tilt in 3D)</p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-white/[0.05] border border-white/[0.08] rounded-xl">
                {([
                  { id: 'all', label: 'All' },
                  { id: 'collected', label: 'Collected' },
                  { id: 'expenses', label: 'Expenses' },
                  { id: 'profit', label: 'Profit' },
                ] as const).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTrendMode(opt.id)}
                    className={`relative px-2.5 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      trendMode === opt.id ? 'text-[#04101F]' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {trendMode === opt.id && (
                      <motion.span
                        layoutId="trendToggleBg"
                        transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                        className="absolute inset-0 bg-gradient-to-r from-cyan-300 to-sky-400 rounded-lg shadow-sm"
                      />
                    )}
                    <span className="relative z-10">{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="h-[275px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gradCollectedDark" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CHART_COLORS.cyan} stopOpacity={0.42} />
                      <stop offset="95%" stopColor={CHART_COLORS.cyan} stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="gradProfitDark" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CHART_COLORS.emerald} stopOpacity={0.4} />
                      <stop offset="95%" stopColor={CHART_COLORS.emerald} stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="gradExpensesDark" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CHART_COLORS.rose} stopOpacity={0.34} />
                      <stop offset="95%" stopColor={CHART_COLORS.rose} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 4" stroke={CHART_COLORS.grid} vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: CHART_COLORS.tick }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 11, fill: CHART_COLORS.tick }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => formatAxisINR(Number(v))}
                  />
                  <Tooltip
                    formatter={(value, name) => [formatINR(Number(value)), String(name)]}
                    contentStyle={DARK_TOOLTIP_STYLE}
                    itemStyle={{ color: '#F1F5F9' }}
                    labelStyle={{ color: '#94A3B8', marginBottom: 4 }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: 12, paddingTop: 6 }}
                    formatter={(value) => <span className="text-slate-300">{value}</span>}
                  />
                  {(trendMode === 'all' || trendMode === 'collected') && (
                    <Area
                      type="monotone"
                      dataKey="collected"
                      name="Collected Rent"
                      stroke={CHART_COLORS.cyan}
                      strokeWidth={2.5}
                      fill="url(#gradCollectedDark)"
                      dot={{ r: 3.5, fill: '#060B17', stroke: CHART_COLORS.cyan, strokeWidth: 2 }}
                      activeDot={{ r: 6, fill: CHART_COLORS.cyan, stroke: '#fff', strokeWidth: 2 }}
                      animationDuration={800}
                    />
                  )}
                  {(trendMode === 'all' || trendMode === 'expenses') && (
                    <Area
                      type="monotone"
                      dataKey="expenses"
                      name="Expenses"
                      stroke={CHART_COLORS.rose}
                      strokeWidth={2.2}
                      strokeDasharray={trendMode === 'all' ? '5 4' : undefined}
                      fill="url(#gradExpensesDark)"
                      dot={{ r: 3, fill: '#060B17', stroke: CHART_COLORS.rose, strokeWidth: 2 }}
                      activeDot={{ r: 5.5, fill: CHART_COLORS.rose, stroke: '#fff', strokeWidth: 2 }}
                      animationDuration={800}
                    />
                  )}
                  {(trendMode === 'all' || trendMode === 'profit') && (
                    <Area
                      type="monotone"
                      dataKey="profit"
                      name="Net Cash Profit"
                      stroke={CHART_COLORS.emerald}
                      strokeWidth={2.5}
                      fill="url(#gradProfitDark)"
                      dot={{ r: 3.5, fill: '#060B17', stroke: CHART_COLORS.emerald, strokeWidth: 2 }}
                      activeDot={{ r: 6, fill: CHART_COLORS.emerald, stroke: '#fff', strokeWidth: 2 }}
                      animationDuration={800}
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </InteractiveCard>
        </ScrollReactiveChart>

        {/* Scroll-Reactive Occupancy Donut */}
        <ScrollReactiveChart parallax={32} tilt={7}>
          <InteractiveCard className="p-5 h-full flex flex-col">
            <div className="mb-1">
              <h3 className="text-sm font-semibold text-white">Occupancy Distribution</h3>
              <p className="text-xs text-slate-400">Hover any slice to inspect bed count & share</p>
            </div>
            {occupancyPieData.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-2 py-12 text-center">
                <KpiIconBox tone="violet" variant="soft" size="lg">
                  <BedDouble className="w-5 h-5" />
                </KpiIconBox>
                <p className="text-xs text-slate-400">Add rooms and beds to view distribution</p>
              </div>
            ) : (
              <div className="relative h-[255px] w-full flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={occupancyPieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={62}
                      outerRadius={92}
                      paddingAngle={4}
                      cornerRadius={6}
                      onMouseEnter={(_, idx) => setHoveredSliceIdx(idx)}
                      onMouseLeave={() => setHoveredSliceIdx(null)}
                      animationDuration={850}
                    >
                      {occupancyPieData.map((_, i) => (
                        <Cell
                          key={i}
                          fill={PIE_COLORS[i % PIE_COLORS.length]}
                          stroke="#0E172A"
                          strokeWidth={2}
                          style={{
                            transform: hoveredSliceIdx === i ? 'scale(1.05)' : 'scale(1)',
                            transformOrigin: 'center',
                            transition: 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1), opacity 200ms ease',
                            opacity: hoveredSliceIdx !== null && hoveredSliceIdx !== i ? 0.45 : 1,
                            cursor: 'pointer',
                          }}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val, name) => [`${val} bed${Number(val) === 1 ? '' : 's'}`, String(name)]}
                      contentStyle={DARK_TOOLTIP_STYLE}
                      itemStyle={{ color: '#F1F5F9' }}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: 12 }}
                      formatter={(value) => <span className="text-slate-200 font-medium">{value}</span>}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-7">
                  <span className="font-mono text-2xl font-bold text-white tabular-nums">
                    {activePieSlice ? activePieSlice.value : totalPieBeds}
                  </span>
                  <span className="text-[11px] font-medium text-cyan-200/80">
                    {activePieSlice
                      ? `${activePieSlice.name} (${((activePieSlice.value / Math.max(1, totalPieBeds)) * 100).toFixed(0)}%)`
                      : 'Total Beds'}
                  </span>
                </div>
              </div>
            )}
          </InteractiveCard>
        </ScrollReactiveChart>
      </div>

      {/* Secondary Scroll-Reactive Charts + Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <ScrollReactiveChart parallax={22} tilt={6}>
          <InteractiveCard className="p-5 h-full">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold text-white">Building-wise Occupancy</h3>
                <p className="text-xs text-slate-400">Bed status comparison across buildings</p>
              </div>
              <KpiIconBox tone="blue" variant="soft" size="sm">
                <Building2 className="w-4 h-4" />
              </KpiIconBox>
            </div>
            {buildingChartData.length === 0 ? (
              <p className="text-xs text-slate-400 py-14 text-center">No buildings configured yet</p>
            ) : (
              <div className="h-[235px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={buildingChartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="bldOccDark" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={CHART_COLORS.cyan} />
                        <stop offset="100%" stopColor="#0284C7" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 4" stroke={CHART_COLORS.grid} vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: CHART_COLORS.tick }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: CHART_COLORS.tick }} axisLine={false} tickLine={false} />
                    <Tooltip
                      cursor={{ fill: 'rgba(34,211,238,0.06)' }}
                      contentStyle={DARK_TOOLTIP_STYLE}
                      itemStyle={{ color: '#F1F5F9' }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} formatter={(value) => <span className="text-slate-300">{value}</span>} />
                    <Bar dataKey="Occupied" stackId="a" fill="url(#bldOccDark)" animationDuration={800} />
                    <Bar dataKey="Reserved" stackId="a" fill={CHART_COLORS.amber} animationDuration={800} />
                    <Bar dataKey="Vacant" stackId="a" fill={CHART_COLORS.violet} radius={[6, 6, 0, 0]} animationDuration={800} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </InteractiveCard>
        </ScrollReactiveChart>

        <ScrollReactiveChart parallax={30} tilt={6.5}>
          <InteractiveCard className="p-5 h-full">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold text-white">Sharing-type Distribution</h3>
                <p className="text-xs text-slate-400">Beds calculated from room configurations</p>
              </div>
              <KpiIconBox tone="emerald" variant="soft" size="sm">
                <BedDouble className="w-4 h-4" />
              </KpiIconBox>
            </div>
            {sharing.length === 0 ? (
              <p className="text-xs text-slate-400 py-14 text-center">No rooms configured yet</p>
            ) : (
              <div className="h-[235px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sharing} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
                    <defs>
                      <linearGradient id="shareOccDark" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor={CHART_COLORS.emerald} />
                        <stop offset="100%" stopColor={CHART_COLORS.cyan} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 4" stroke={CHART_COLORS.grid} horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: CHART_COLORS.tick }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="sharingType" tick={{ fontSize: 12, fill: '#CBD5E1', fontWeight: 500 }} axisLine={false} tickLine={false} width={58} />
                    <Tooltip
                      cursor={{ fill: 'rgba(52,211,153,0.06)' }}
                      contentStyle={DARK_TOOLTIP_STYLE}
                      itemStyle={{ color: '#F1F5F9' }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} formatter={(value) => <span className="text-slate-300">{value}</span>} />
                    <Bar dataKey="occupiedBeds" name="Occupied" fill="url(#shareOccDark)" radius={[0, 6, 6, 0]} animationDuration={850} />
                    <Bar dataKey="bedCount" name="Total Beds" fill="rgba(129, 140, 248, 0.55)" radius={[0, 6, 6, 0]} animationDuration={850} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </InteractiveCard>
        </ScrollReactiveChart>

        <ScrollReactiveChart parallax={18} tilt={5}>
          <InteractiveCard className="p-5 h-full flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-semibold text-white">Alerts & Pending Actions</h3>
                <p className="text-xs text-slate-400">Overdue dues, checkouts & maintenance</p>
              </div>
              <span className="text-xs font-mono font-semibold text-cyan-300 tabular-nums">
                {alerts.length}
              </span>
            </div>
            <div className="divide-y divide-white/[0.06] max-h-[240px] overflow-y-auto flex-1 -mx-2 px-2">
              {alerts.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
                  <KpiIconBox tone="emerald" variant="soft" size="md">
                    <CheckCircle2 className="w-4 h-4" />
                  </KpiIconBox>
                  <p className="text-xs text-slate-400">All clear. No pending actions found.</p>
                </div>
              ) : (
                alerts.slice(0, 7).map((a) => {
                  const { Icon, tone } = getAlertIcon(a.type);
                  return (
                    <motion.button
                      key={a.id}
                      type="button"
                      whileHover={{ x: 3 }}
                      transition={{ type: 'spring', stiffness: 450, damping: 28 }}
                      onClick={() => onNavigate(a.targetTab)}
                      className="w-full text-left py-2.5 flex items-center justify-between gap-3 hover:bg-white/[0.05] rounded-xl px-2 transition-colors cursor-pointer group"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <KpiIconBox tone={tone} variant="soft" size="sm">
                          <Icon className="w-3.5 h-3.5" />
                        </KpiIconBox>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <StatusText tone={a.severity === 'high' ? 'red' : a.severity === 'medium' ? 'amber' : 'slate'}>
                              {a.severity === 'high' ? 'Urgent' : a.severity === 'medium' ? 'Pending' : 'Info'}
                            </StatusText>
                            <span className="text-xs font-medium text-slate-100 truncate">{a.title}</span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5 truncate">{a.subtitle}</p>
                        </div>
                      </div>
                      {a.amount !== undefined ? (
                        <span className="text-xs font-mono font-semibold text-rose-400 whitespace-nowrap tabular-nums">
                          {formatINR(a.amount)}
                        </span>
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-cyan-300 shrink-0" />
                      )}
                    </motion.button>
                  );
                })
              )}
            </div>
          </InteractiveCard>
        </ScrollReactiveChart>
      </div>
    </motion.div>
  );
}
