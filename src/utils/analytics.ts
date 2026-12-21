import type {
  AppDataState,
  Bed,
  Building,
  InvoiceStatus,
  Room,
  SharingType,
} from '../types';
import { formatDateIN, formatMonthLabel, shiftMonthKey } from './format';

export interface OccupancyMetrics {
  totalBuildings: number;
  totalFloors: number;
  totalRooms: number;
  totalBeds: number;
  availableBeds: number; // excludes maintenance beds
  occupiedBeds: number;
  vacantBeds: number;
  reservedBeds: number;
  maintenanceBeds: number;
  occupancyPct: number;
}

export interface MonthlyFinancials {
  monthKey: string;
  expectedRentFromTenants: number;
  rentBilled: number;
  rentCollected: number;
  advanceCollected: number;
  pendingRent: number;
  overdueRent: number;
  otherIncome: number;
  totalExpenses: number;
  fixedExpenses: number;
  variableExpenses: number;
  netCashProfit: number;
  netAccrualProfit: number;
  collectionPct: number;
  depositsHeldLiability: number;
  pendingRefundLiability: number;
}

export interface SharingBreakdownItem {
  sharingType: SharingType;
  roomCount: number;
  bedCount: number;
  occupiedBeds: number;
}

export interface BuildingSummary {
  building: Building;
  floorCount: number;
  roomCount: number;
  totalBeds: number;
  availableBeds: number;
  occupiedBeds: number;
  vacantBeds: number;
  reservedBeds: number;
  maintenanceBeds: number;
  occupancyPct: number;
  expectedMonthlyRent: number;
  rentCollected: number;
  expenses: number;
  otherIncome: number;
  netCashProfit: number;
}

export interface DashboardAlert {
  id: string;
  type: 'due_today' | 'overdue' | 'checkout' | 'agreement' | 'maintenance' | 'vacant';
  severity: 'high' | 'medium' | 'low';
  title: string;
  subtitle: string;
  targetTab: 'rent' | 'tenants' | 'maintenance' | 'rooms';
  amount?: number;
}

export interface MonthlyTrendPoint {
  monthKey: string;
  label: string;
  rentBilled: number;
  collected: number;
  expenses: number;
  profit: number;
}

export function roundCurrency(value: number): number {
  return Math.round((Number.isFinite(value) ? value : 0) * 100) / 100;
}

export function computeInvoiceStatus(
  totalDue: number,
  amountPaid: number,
  dueDate: string,
  todayISO: string
): InvoiceStatus {
  if (amountPaid >= totalDue && totalDue >= 0) return 'Paid';
  if (amountPaid > 0 && amountPaid < totalDue) {
    return dueDate && dueDate < todayISO ? 'Overdue' : 'Partial';
  }
  if (dueDate && dueDate < todayISO) return 'Overdue';
  return 'Pending';
}

export function computeOccupancy(
  buildings: Building[],
  rooms: Room[],
  beds: Bed[]
): OccupancyMetrics {
  const totalBuildings = buildings.length;
  const totalFloors = buildings.reduce((sum, b) => sum + Math.max(0, b.floorCount || 0), 0);
  const totalRooms = rooms.length;
  const totalBeds = beds.length;
  let occupiedBeds = 0;
  let vacantBeds = 0;
  let reservedBeds = 0;
  let maintenanceBeds = 0;

  for (const bed of beds) {
    if (bed.status === 'occupied') occupiedBeds++;
    else if (bed.status === 'vacant') vacantBeds++;
    else if (bed.status === 'reserved') reservedBeds++;
    else if (bed.status === 'maintenance') maintenanceBeds++;
  }

  const availableBeds = totalBeds - maintenanceBeds;
  const occupancyPct = availableBeds > 0 ? roundCurrency((occupiedBeds / availableBeds) * 100) : 0;

  return {
    totalBuildings,
    totalFloors,
    totalRooms,
    totalBeds,
    availableBeds,
    occupiedBeds,
    vacantBeds,
    reservedBeds,
    maintenanceBeds,
    occupancyPct,
  };
}

export function computeSharingBreakdown(rooms: Room[], beds: Bed[]): SharingBreakdownItem[] {
  const types: SharingType[] = ['Single', 'Double', 'Triple', 'Four', 'Custom'];
  const roomMap = new Map<string, Room>();
  for (const r of rooms) roomMap.set(r.id, r);

  const buckets = new Map<SharingType, SharingBreakdownItem>();
  for (const t of types) {
    buckets.set(t, { sharingType: t, roomCount: 0, bedCount: 0, occupiedBeds: 0 });
  }

  for (const r of rooms) {
    const b = buckets.get(r.sharingType) ?? buckets.get('Custom')!;
    b.roomCount += 1;
  }

  for (const bed of beds) {
    const room = roomMap.get(bed.roomId);
    const t: SharingType = room?.sharingType ?? 'Custom';
    const b = buckets.get(t)!;
    b.bedCount += 1;
    if (bed.status === 'occupied') b.occupiedBeds += 1;
  }

  return types.map((t) => buckets.get(t)!).filter((x) => x.roomCount > 0 || x.bedCount > 0);
}

export function computeMonthlyFinancials(
  state: AppDataState,
  monthKey: string,
  todayISO: string
): MonthlyFinancials {
  const activeTenants = state.tenants.filter((t) => t.status !== 'Checked Out');
  const expectedRentFromTenants = roundCurrency(
    activeTenants.reduce(
      (sum, t) => sum + (t.monthlyRent || 0) + (t.foodCharges || 0) + (t.additionalCharges || 0),
      0
    )
  );

  const monthInvoices = state.rentInvoices.filter((inv) => inv.monthKey === monthKey);
  const rentBilled =
    monthInvoices.length > 0
      ? roundCurrency(monthInvoices.reduce((s, inv) => s + (inv.totalDue || 0), 0))
      : expectedRentFromTenants;

  const monthPayments = state.payments.filter((p) => p.monthKey === monthKey);
  const rentCollected = roundCurrency(
    monthPayments.filter((p) => !p.isAdvance).reduce((s, p) => s + (p.amount || 0), 0)
  );
  const advanceCollected = roundCurrency(
    monthPayments.filter((p) => p.isAdvance).reduce((s, p) => s + (p.amount || 0), 0)
  );

  // Outstanding strictly from invoices (or full expected if no invoices generated yet)
  let pendingRent = 0;
  let overdueRent = 0;
  if (monthInvoices.length > 0) {
    for (const inv of monthInvoices) {
      const due = Math.max(0, (inv.totalDue || 0) - (inv.amountPaid || 0));
      pendingRent += due;
      const computedStatus = computeInvoiceStatus(inv.totalDue, inv.amountPaid, inv.dueDate, todayISO);
      if (computedStatus === 'Overdue') {
        overdueRent += due;
      }
    }
  } else {
    pendingRent = Math.max(0, expectedRentFromTenants - rentCollected);
  }
  pendingRent = roundCurrency(pendingRent);
  overdueRent = roundCurrency(overdueRent);

  const otherIncome = roundCurrency(
    state.otherIncome
      .filter((i) => i.monthKey === monthKey)
      .reduce((s, i) => s + (i.amount || 0), 0)
  );

  const monthExpenses = state.expenses.filter((e) => e.monthKey === monthKey);
  const fixedExpenses = roundCurrency(
    monthExpenses.filter((e) => e.expenseType === 'Fixed').reduce((s, e) => s + (e.amount || 0), 0)
  );
  const variableExpenses = roundCurrency(
    monthExpenses.filter((e) => e.expenseType === 'Variable').reduce((s, e) => s + (e.amount || 0), 0)
  );
  const totalExpenses = roundCurrency(fixedExpenses + variableExpenses);

  // Cash profit never counts unpaid rent or security deposits as income
  const netCashProfit = roundCurrency(rentCollected + otherIncome - totalExpenses);
  // Accrual profit uses rent billed/earned minus expenses
  const netAccrualProfit = roundCurrency(rentBilled + otherIncome - totalExpenses);

  const denominator = rentBilled > 0 ? rentBilled : expectedRentFromTenants;
  const collectionPct = denominator > 0 ? roundCurrency(Math.min(100, (rentCollected / denominator) * 100)) : 0;

  // Security deposits are liabilities, NEVER profit
  const depositsHeldLiability = roundCurrency(
    state.tenants
      .filter((t) => t.depositReceived && t.depositRefundStatus === 'Held')
      .reduce((s, t) => s + (t.securityDeposit || 0), 0)
  );
  const pendingRefundLiability = roundCurrency(
    state.tenants
      .filter((t) => t.depositReceived && t.depositRefundStatus === 'Pending Refund')
      .reduce((s, t) => s + (t.securityDeposit || 0), 0)
  );

  return {
    monthKey,
    expectedRentFromTenants,
    rentBilled,
    rentCollected,
    advanceCollected,
    pendingRent,
    overdueRent,
    otherIncome,
    totalExpenses,
    fixedExpenses,
    variableExpenses,
    netCashProfit,
    netAccrualProfit,
    collectionPct,
    depositsHeldLiability,
    pendingRefundLiability,
  };
}

export function computeBuildingSummaries(state: AppDataState, monthKey: string): BuildingSummary[] {
  return state.buildings.map((building) => {
    const rooms = state.rooms.filter((r) => r.buildingId === building.id);
    const beds = state.beds.filter((b) => b.buildingId === building.id);
    const occ = computeOccupancy([building], rooms, beds);

    const activeTenants = state.tenants.filter(
      (t) => t.buildingId === building.id && t.status !== 'Checked Out'
    );
    const expectedMonthlyRent = roundCurrency(
      activeTenants.reduce(
        (s, t) => s + (t.monthlyRent || 0) + (t.foodCharges || 0) + (t.additionalCharges || 0),
        0
      )
    );

    const rentCollected = roundCurrency(
      state.payments
        .filter((p) => p.buildingId === building.id && p.monthKey === monthKey && !p.isAdvance)
        .reduce((s, p) => s + (p.amount || 0), 0)
    );

    const otherIncome = roundCurrency(
      state.otherIncome
        .filter((i) => i.buildingId === building.id && i.monthKey === monthKey)
        .reduce((s, i) => s + (i.amount || 0), 0)
    );

    const expenses = roundCurrency(
      state.expenses
        .filter((e) => e.buildingId === building.id && e.monthKey === monthKey)
        .reduce((s, e) => s + (e.amount || 0), 0)
    );

    return {
      building,
      floorCount: building.floorCount,
      roomCount: occ.totalRooms,
      totalBeds: occ.totalBeds,
      availableBeds: occ.availableBeds,
      occupiedBeds: occ.occupiedBeds,
      vacantBeds: occ.vacantBeds,
      reservedBeds: occ.reservedBeds,
      maintenanceBeds: occ.maintenanceBeds,
      occupancyPct: occ.occupancyPct,
      expectedMonthlyRent,
      rentCollected,
      expenses,
      otherIncome,
      netCashProfit: roundCurrency(rentCollected + otherIncome - expenses),
    };
  });
}

export function computeMonthlyTrends(
  state: AppDataState,
  anchorMonthKey: string,
  monthsBack = 5
): MonthlyTrendPoint[] {
  const points: MonthlyTrendPoint[] = [];
  for (let i = -monthsBack; i <= 0; i++) {
    const mk = shiftMonthKey(anchorMonthKey, i);
    const billed = roundCurrency(
      state.rentInvoices.filter((inv) => inv.monthKey === mk).reduce((s, inv) => s + inv.totalDue, 0)
    );
    const collected = roundCurrency(
      state.payments
        .filter((p) => p.monthKey === mk && !p.isAdvance)
        .reduce((s, p) => s + p.amount, 0)
    );
    const otherInc = roundCurrency(
      state.otherIncome.filter((o) => o.monthKey === mk).reduce((s, o) => s + o.amount, 0)
    );
    const expenses = roundCurrency(
      state.expenses.filter((e) => e.monthKey === mk).reduce((s, e) => s + e.amount, 0)
    );
    points.push({
      monthKey: mk,
      label: formatMonthLabel(mk),
      rentBilled: billed,
      collected,
      expenses,
      profit: roundCurrency(collected + otherInc - expenses),
    });
  }
  return points;
}

export function computeRoomStatusSummary(
  room: Room,
  beds: Bed[]
): 'occupied' | 'vacant' | 'reserved' | 'maintenance' {
  if (room.status === 'maintenance') return 'maintenance';
  const roomBeds = beds.filter((b) => b.roomId === room.id);
  if (roomBeds.length === 0) return 'vacant';
  if (roomBeds.every((b) => b.status === 'maintenance')) return 'maintenance';
  if (roomBeds.some((b) => b.status === 'occupied')) return 'occupied';
  if (roomBeds.some((b) => b.status === 'reserved')) return 'reserved';
  return 'vacant';
}

export function computeAlerts(state: AppDataState, todayISO: string): DashboardAlert[] {
  const alerts: DashboardAlert[] = [];
  const prefs = state.workspace.notificationPrefs;

  // Due today & overdue invoices
  for (const inv of state.rentInvoices) {
    const remaining = Math.max(0, (inv.totalDue || 0) - (inv.amountPaid || 0));
    if (remaining <= 0) continue;
    if (inv.dueDate === todayISO && prefs.dueToday) {
      alerts.push({
        id: `due_${inv.id}`,
        type: 'due_today',
        severity: 'medium',
        title: `Rent due today: ${inv.tenantName}`,
        subtitle: `Room ${inv.roomNumber} · Bed ${inv.bedLabel}`,
        targetTab: 'rent',
        amount: remaining,
      });
    } else if (inv.dueDate < todayISO && prefs.overdueRent) {
      alerts.push({
        id: `overdue_${inv.id}`,
        type: 'overdue',
        severity: 'high',
        title: `Overdue rent: ${inv.tenantName}`,
        subtitle: `Due ${formatDateIN(inv.dueDate)} · Room ${inv.roomNumber}`,
        targetTab: 'rent',
        amount: remaining,
      });
    }
  }

  // Upcoming checkouts (within 30 days)
  const todayMs = Date.parse(todayISO);
  const in30DaysMs = todayMs + 30 * 24 * 60 * 60 * 1000;
  for (const t of state.tenants) {
    if (t.status === 'Checked Out') continue;
    if (prefs.upcomingCheckouts && t.expectedCheckoutDate) {
      const coMs = Date.parse(t.expectedCheckoutDate);
      if (!Number.isNaN(coMs) && coMs >= todayMs && coMs <= in30DaysMs) {
        alerts.push({
          id: `checkout_${t.id}`,
          type: 'checkout',
          severity: 'medium',
          title: `Upcoming checkout: ${t.fullName}`,
          subtitle: `Room ${t.roomNumber} · Bed ${t.bedLabel} · ${formatDateIN(t.expectedCheckoutDate)}`,
          targetTab: 'tenants',
        });
      }
    }
    if (prefs.agreementExpiry && t.agreementEndDate) {
      const agMs = Date.parse(t.agreementEndDate);
      if (!Number.isNaN(agMs) && agMs <= in30DaysMs) {
        alerts.push({
          id: `agreement_${t.id}`,
          type: 'agreement',
          severity: agMs < todayMs ? 'high' : 'medium',
          title: agMs < todayMs ? `Agreement expired: ${t.fullName}` : `Agreement expiring: ${t.fullName}`,
          subtitle: `Room ${t.roomNumber} · Ends ${formatDateIN(t.agreementEndDate)}`,
          targetTab: 'tenants',
        });
      }
    }
  }

  // Pending maintenance
  if (prefs.maintenanceAlerts) {
    for (const m of state.maintenance) {
      if (m.status === 'Resolved') continue;
      alerts.push({
        id: `maint_${m.id}`,
        type: 'maintenance',
        severity: m.priority === 'Urgent' || m.priority === 'High' ? 'high' : 'low',
        title: `${m.priority} maintenance: ${m.title}`,
        subtitle: m.roomNumber ? `Room ${m.roomNumber} · ${m.status}` : m.status,
        targetTab: 'maintenance',
      });
    }
  }

  // Vacant beds summary alert
  if (prefs.vacantBeds) {
    const vacantCount = state.beds.filter((b) => b.status === 'vacant').length;
    if (vacantCount > 0) {
      alerts.push({
        id: 'vacant_summary',
        type: 'vacant',
        severity: 'low',
        title: `${vacantCount} vacant bed${vacantCount === 1 ? '' : 's'} available`,
        subtitle: 'Ready for new tenant check-in',
        targetTab: 'rooms',
      });
    }
  }

  const weight = { high: 0, medium: 1, low: 2 };
  return alerts.sort((a, b) => weight[a.severity] - weight[b.severity]);
}

export function isDuplicatePayment(
  existingPayments: { tenantId: string; monthKey: string; amount: number; paymentDate: string; reference: string }[],
  candidate: { tenantId: string; monthKey: string; amount: number; paymentDate: string; reference: string }
): boolean {
  const ref = candidate.reference.trim().toLowerCase();
  return existingPayments.some((p) => {
    if (ref && p.reference.trim().toLowerCase() === ref && p.tenantId === candidate.tenantId) {
      return true;
    }
    return (
      p.tenantId === candidate.tenantId &&
      p.monthKey === candidate.monthKey &&
      p.amount === candidate.amount &&
      p.paymentDate === candidate.paymentDate &&
      p.reference.trim().toLowerCase() === ref
    );
  });
}

export function createEmptyState(ownerId = 'local_owner'): AppDataState {
  return {
    workspace: {
      ownerId,
      pgName: 'Advika Boys PG',
      ownerName: '',
      phone: '',
      email: '',
      address: '',
      city: 'Pune',
      startDate: new Date().toISOString().slice(0, 10),
      onboardingComplete: false,
      isDemoData: false,
      rentDueDay: 5,
      sharingDefaults: {
        Single: 12000,
        Double: 8000,
        Triple: 6500,
        Four: 5500,
        Custom: 5000,
      },
      facilities: ['Wi-Fi', 'Housekeeping', 'CCTV', 'Power backup', 'Water supply'],
      customFacilities: [],
      customExpenseCategories: [],
      notificationPrefs: {
        dueToday: true,
        overdueRent: true,
        upcomingCheckouts: true,
        maintenanceAlerts: true,
        agreementExpiry: true,
        vacantBeds: true,
      },
    },
    buildings: [],
    rooms: [],
    beds: [],
    tenants: [],
    rentInvoices: [],
    payments: [],
    otherIncome: [],
    expenses: [],
    staff: [],
    salaryPayments: [],
    maintenance: [],
    inventory: [],
    documents: [],
  };
}
