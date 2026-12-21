import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeInvoiceStatus,
  computeMonthlyFinancials,
  computeOccupancy,
  computeSharingBreakdown,
  createEmptyState,
  isDuplicatePayment,
} from './analytics';
import { formatDateIN, formatINR } from './format';

test('formatINR formats Indian currency grouping properly', () => {
  assert.equal(formatINR(125000), '₹1,25,000');
  assert.equal(formatINR(0), '₹0');
  assert.equal(formatINR(8500), '₹8,500');
});

test('formatDateIN converts ISO dates to DD/MM/YYYY', () => {
  assert.equal(formatDateIN('2026-12-19'), '19/12/2026');
  assert.equal(formatDateIN(''), '—');
});

test('computeOccupancy excludes maintenance beds from available denominator', () => {
  const buildings = [
    { id: 'b1', ownerId: 'o1', name: 'Block A', address: '', floorCount: 3, ownershipType: 'Owned' as const, notes: '' },
  ];
  const rooms = [
    { id: 'r1', ownerId: 'o1', buildingId: 'b1', floorNumber: 1, roomNumber: '101', roomType: 'Standard', sharingType: 'Double' as const, bedCount: 2, monthlyRentPerBed: 8000, status: 'active' as const, notes: '' },
    { id: 'r2', ownerId: 'o1', buildingId: 'b1', floorNumber: 1, roomNumber: '102', roomType: 'Standard', sharingType: 'Double' as const, bedCount: 2, monthlyRentPerBed: 8000, status: 'active' as const, notes: '' },
  ];
  const beds = [
    { id: 'bed1', ownerId: 'o1', buildingId: 'b1', roomId: 'r1', bedLabel: 'A', status: 'occupied' as const, tenantId: 't1', notes: '' },
    { id: 'bed2', ownerId: 'o1', buildingId: 'b1', roomId: 'r1', bedLabel: 'B', status: 'occupied' as const, tenantId: 't2', notes: '' },
    { id: 'bed3', ownerId: 'o1', buildingId: 'b1', roomId: 'r2', bedLabel: 'A', status: 'vacant' as const, notes: '' },
    { id: 'bed4', ownerId: 'o1', buildingId: 'b1', roomId: 'r2', bedLabel: 'B', status: 'maintenance' as const, notes: '' },
  ];

  const occ = computeOccupancy(buildings, rooms, beds);
  assert.equal(occ.totalBeds, 4);
  assert.equal(occ.availableBeds, 3);
  assert.equal(occ.occupiedBeds, 2);
  assert.equal(occ.vacantBeds, 1);
  assert.equal(occ.maintenanceBeds, 1);
  assert.equal(occ.occupancyPct, 66.67);

  const sharing = computeSharingBreakdown(rooms, beds);
  assert.equal(sharing.length, 1);
  assert.equal(sharing[0].sharingType, 'Double');
  assert.equal(sharing[0].bedCount, 4);
  assert.equal(sharing[0].occupiedBeds, 2);
});

test('computeMonthlyFinancials keeps unpaid rent and deposits out of cash profit', () => {
  const state = createEmptyState('o1');
  state.tenants = [
    {
      id: 't1', ownerId: 'o1', fullName: 'Rahul', mobile: '9800000001',
      emergencyContact: '', permanentAddress: '', govIdRef: '',
      buildingId: 'b1', floorNumber: 1, roomId: 'r1', roomNumber: '101', bedId: 'bed1', bedLabel: 'A',
      checkInDate: '2026-10-01', expectedCheckoutDate: '', actualCheckoutDate: '', agreementEndDate: '',
      monthlyRent: 8000, securityDeposit: 16000, foodCharges: 2000, additionalCharges: 0,
      depositReceived: true, depositRefundStatus: 'Held', status: 'Active', dueDay: 5, notes: '',
    },
  ];
  state.rentInvoices = [
    {
      id: 'inv1', ownerId: 'o1', tenantId: 't1', tenantName: 'Rahul', buildingId: 'b1',
      roomNumber: '101', bedLabel: 'A', monthKey: '2026-12', dueDate: '2026-12-05',
      rentAmount: 8000, foodCharges: 2000, additionalCharges: 0, totalDue: 10000, amountPaid: 6000,
      status: 'Partial', notes: '',
    },
  ];
  state.payments = [
    {
      id: 'p1', ownerId: 'o1', invoiceId: 'inv1', tenantId: 't1', tenantName: 'Rahul', buildingId: 'b1',
      monthKey: '2026-12', amount: 6000, paymentDate: '2026-12-04', mode: 'UPI', reference: 'UPI123',
      isAdvance: false, receiptNumber: 'RCP-001', notes: '',
    },
  ];
  state.expenses = [
    {
      id: 'e1', ownerId: 'o1', title: 'Electricity', category: 'Electricity', expenseType: 'Variable',
      amount: 2500, date: '2026-12-10', monthKey: '2026-12', buildingId: 'b1', paymentMethod: 'UPI',
      vendor: 'MSEDCL', notes: '',
    },
  ];
  state.otherIncome = [
    {
      id: 'inc1', ownerId: 'o1', title: 'Laundry fee', amount: 500, date: '2026-12-11',
      monthKey: '2026-12', buildingId: 'b1', mode: 'Cash', notes: '',
    },
  ];

  const fin = computeMonthlyFinancials(state, '2026-12', '2026-12-19');
  assert.equal(fin.rentBilled, 10000);
  assert.equal(fin.rentCollected, 6000);
  assert.equal(fin.pendingRent, 4000);
  assert.equal(fin.overdueRent, 4000);
  assert.equal(fin.netCashProfit, 4000); // 6000 + 500 - 2500 (deposit 16000 excluded!)
  assert.equal(fin.netAccrualProfit, 8000); // 10000 + 500 - 2500
  assert.equal(fin.depositsHeldLiability, 16000);
  assert.equal(fin.collectionPct, 60);
});

test('computeInvoiceStatus and isDuplicatePayment behave strictly', () => {
  assert.equal(computeInvoiceStatus(10000, 10000, '2026-12-05', '2026-12-19'), 'Paid');
  assert.equal(computeInvoiceStatus(10000, 5000, '2026-12-25', '2026-12-19'), 'Partial');
  assert.equal(computeInvoiceStatus(10000, 5000, '2026-12-05', '2026-12-19'), 'Overdue');
  assert.equal(computeInvoiceStatus(10000, 0, '2026-12-25', '2026-12-19'), 'Pending');

  const existing = [
    { tenantId: 't1', monthKey: '2026-12', amount: 8000, paymentDate: '2026-12-05', reference: 'TXN9988' },
  ];
  assert.equal(
    isDuplicatePayment(existing, { tenantId: 't1', monthKey: '2026-12', amount: 8000, paymentDate: '2026-12-06', reference: 'txn9988' }),
    true
  );
  assert.equal(
    isDuplicatePayment(existing, { tenantId: 't1', monthKey: '2026-12', amount: 4000, paymentDate: '2026-12-06', reference: 'TXN9989' }),
    false
  );
});
