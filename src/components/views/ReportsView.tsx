import { Download } from 'lucide-react';
import type { AppDataState } from '../../types';
import {
  computeBuildingSummaries,
  computeMonthlyFinancials,
  computeSharingBreakdown,
} from '../../utils/analytics';
import { downloadCSV, formatDateIN, formatMonthLabel, getTodayISO } from '../../utils/format';
import { btnSecondaryCls } from '../ui';

interface ReportsViewProps {
  state: AppDataState;
  selectedMonth: string;
}

export function ReportsView({ state, selectedMonth }: ReportsViewProps) {
  const todayISO = getTodayISO();

  const reportGroups = [
    {
      heading: 'Property Reports',
      items: [
        {
          title: 'Building-wise Occupancy',
          desc: 'Floors, rooms, beds, occupied, vacant & occupancy % by building.',
          export: () => {
            const rows = computeBuildingSummaries(state, selectedMonth);
            downloadCSV(
              `Building_Occupancy_${selectedMonth}.csv`,
              ['Building', 'Ownership', 'Floors', 'Rooms', 'Total Beds', 'Occupied', 'Vacant', 'Reserved', 'Maintenance', 'Occupancy %'],
              rows.map((r) => [r.building.name, r.building.ownershipType, r.floorCount, r.roomCount, r.totalBeds, r.occupiedBeds, r.vacantBeds, r.reservedBeds, r.maintenanceBeds, r.occupancyPct])
            );
          },
        },
        {
          title: 'Sharing Configuration Report',
          desc: 'Room counts and actual bed totals grouped by Single, Double, Triple, Four, Custom.',
          export: () => {
            const rows = computeSharingBreakdown(state.rooms, state.beds);
            downloadCSV(
              `Sharing_Breakdown_${selectedMonth}.csv`,
              ['Sharing Type', 'Rooms', 'Total Beds', 'Occupied Beds'],
              rows.map((r) => [r.sharingType, r.roomCount, r.bedCount, r.occupiedBeds])
            );
          },
        },
        {
          title: 'Vacant Beds Report',
          desc: 'All currently vacant beds ready for immediate check-in with monthly rent.',
          export: () => {
            const vacant = state.beds.filter((b) => b.status === 'vacant');
            downloadCSV(
              `Vacant_Beds_${selectedMonth}.csv`,
              ['Building', 'Floor', 'Room', 'Bed', 'Sharing', 'Rent/Bed (INR)'],
              vacant.map((b) => {
                const room = state.rooms.find((r) => r.id === b.roomId);
                const bld = state.buildings.find((x) => x.id === b.buildingId);
                return [bld?.name || '', room?.floorNumber ?? '', room?.roomNumber || '', b.bedLabel, room?.sharingType || '', room?.monthlyRentPerBed || 0];
              })
            );
          },
        },
      ],
    },
    {
      heading: 'Financial Reports',
      items: [
        {
          title: `Monthly Rent Collection (${formatMonthLabel(selectedMonth)})`,
          desc: 'All payment receipts collected with mode, date, and transaction reference.',
          export: () => {
            const rows = state.payments.filter((p) => p.monthKey === selectedMonth);
            downloadCSV(
              `Rent_Collection_${selectedMonth}.csv`,
              ['Receipt', 'Tenant', 'Month', 'Date', 'Mode', 'Reference', 'Advance', 'Amount (INR)'],
              rows.map((p) => [p.receiptNumber, p.tenantName, p.monthKey, formatDateIN(p.paymentDate), p.mode, p.reference, p.isAdvance ? 'Yes' : 'No', p.amount])
            );
          },
        },
        {
          title: `Pending & Overdue Rent (${formatMonthLabel(selectedMonth)})`,
          desc: 'Unpaid and partially paid tenant invoices requiring follow-up.',
          export: () => {
            const rows = state.rentInvoices.filter((i) => i.monthKey === selectedMonth && i.totalDue > i.amountPaid);
            downloadCSV(
              `Pending_Rent_${selectedMonth}.csv`,
              ['Tenant', 'Room', 'Bed', 'Due Date', 'Total Due (INR)', 'Paid (INR)', 'Balance (INR)', 'Status'],
              rows.map((i) => [i.tenantName, i.roomNumber, i.bedLabel, formatDateIN(i.dueDate), i.totalDue, i.amountPaid, i.totalDue - i.amountPaid, i.status])
            );
          },
        },
        {
          title: `Expense Breakdown (${formatMonthLabel(selectedMonth)})`,
          desc: 'Full operating expenses ledger with fixed/variable classification and vendors.',
          export: () => {
            const rows = state.expenses.filter((e) => e.monthKey === selectedMonth);
            downloadCSV(
              `Expenses_${selectedMonth}.csv`,
              ['Date', 'Title', 'Type', 'Category', 'Vendor', 'Mode', 'Amount (INR)'],
              rows.map((e) => [formatDateIN(e.date), e.title, e.expenseType, e.category, e.vendor, e.paymentMethod, e.amount])
            );
          },
        },
        {
          title: `Profit & Loss Summary (${formatMonthLabel(selectedMonth)})`,
          desc: 'Cash basis vs accrual basis profitability with security deposits excluded.',
          export: () => {
            const fin = computeMonthlyFinancials(state, selectedMonth, todayISO);
            downloadCSV(
              `PnL_Summary_${selectedMonth}.csv`,
              ['Metric', 'Amount (INR)'],
              [
                ['Rent Billed', fin.rentBilled],
                ['Rent Collected', fin.rentCollected],
                ['Pending Rent', fin.pendingRent],
                ['Other Income', fin.otherIncome],
                ['Total Expenses', fin.totalExpenses],
                ['Net Cash Operating Profit', fin.netCashProfit],
                ['Net Accrual Result', fin.netAccrualProfit],
                ['Deposits Held (Liability)', fin.depositsHeldLiability],
              ]
            );
          },
        },
      ],
    },
    {
      heading: 'Operations Reports',
      items: [
        {
          title: 'Active Tenants Directory',
          desc: 'Tenant stay roster, contacts, rent terms, deposits, and agreement dates.',
          export: () => {
            const rows = state.tenants.filter((t) => t.status !== 'Checked Out');
            downloadCSV(
              `Active_Tenants_${selectedMonth}.csv`,
              ['Name', 'Mobile', 'Room', 'Bed', 'Check-in', 'Monthly Rent', 'Food', 'Deposit', 'Status'],
              rows.map((t) => [t.fullName, t.mobile, t.roomNumber, t.bedLabel, formatDateIN(t.checkInDate), t.monthlyRent, t.foodCharges, t.securityDeposit, t.status])
            );
          },
        },
        {
          title: 'Maintenance Log',
          desc: 'All maintenance tickets with priority, status, vendor, and costs.',
          export: () => {
            downloadCSV(
              `Maintenance_Report_${selectedMonth}.csv`,
              ['Date', 'Title', 'Room', 'Priority', 'Status', 'Assigned', 'Est Cost', 'Actual Cost'],
              state.maintenance.map((m) => [formatDateIN(m.dateReported), m.title, m.roomNumber || '', m.priority, m.status, m.assignedTo, m.estimatedCost, m.actualCost])
            );
          },
        },
        {
          title: 'Staff Payroll Roster',
          desc: 'Staff records and monthly salary commitments.',
          export: () => {
            downloadCSV(
              `Staff_Report_${selectedMonth}.csv`,
              ['Name', 'Designation', 'Phone', 'Joined', 'Monthly Salary (INR)', 'Status'],
              state.staff.map((s) => [s.name, s.designation, s.phone, formatDateIN(s.joiningDate), s.monthlySalary, s.status])
            );
          },
        },
        {
          title: 'Inventory & Asset Register',
          desc: 'Complete list of beds, appliances, condition, and warranty dates.',
          export: () => {
            downloadCSV(
              `Inventory_Report_${selectedMonth}.csv`,
              ['Item', 'Category', 'Qty', 'Location', 'Condition', 'Warranty Expiry', 'Purchase Price (INR)'],
              state.inventory.map((i) => [i.name, i.category, i.quantity, i.floorRoom, i.condition, formatDateIN(i.warrantyExpiry), i.purchasePrice])
            );
          },
        },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-white">Reports & CSV Exports</h2>
        <p className="text-xs text-slate-400">All exports derive live from your records for {formatMonthLabel(selectedMonth)}</p>
      </div>

      {reportGroups.map((group) => (
        <section key={group.heading} className="space-y-3">
          <h3 className="text-sm font-semibold text-white">{group.heading}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {group.items.map((rep) => (
              <div key={rep.title} className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl p-5 flex flex-col justify-between gap-4">
                <div>
                  <h4 className="text-sm font-semibold text-white">{rep.title}</h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{rep.desc}</p>
                </div>
                <button type="button" onClick={rep.export} className={`${btnSecondaryCls} w-fit`}>
                  <Download className="w-3.5 h-3.5" />
                  Export CSV
                </button>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
