import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyState } from './analytics';
import { parseCSV, parseFlexibleDate, parseImportCSV, parseIndianNumber } from './bulkImport';

test('parseCSV handles BOM, quoted commas, and escaped quotes', () => {
  const rows = parseCSV('\uFEFFName,Address,Notes\r\n"Building A","Lane 4, Baner","Said ""OK"""\n');
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[1], ['Building A', 'Lane 4, Baner', 'Said "OK"']);
});

test('parseIndianNumber and parseFlexibleDate normalize Indian spreadsheet inputs', () => {
  assert.equal(parseIndianNumber('₹1,25,000'), 125000);
  assert.equal(parseIndianNumber('8,500'), 8500);
  assert.equal(parseFlexibleDate('05/12/2026'), '2026-12-05');
  assert.equal(parseFlexibleDate('2026-12-19'), '2026-12-19');
});

test('parseImportCSV imports rooms and auto-creates missing buildings and beds', () => {
  const state = createEmptyState('owner_1');
  const csv = [
    'Building Name,Floor Number,Room Number,Room Type,Sharing Type,Bed Count,Monthly Rent Per Bed,Status,Notes',
    'Building A,2,201,AC Deluxe,Double,2,"₹9,000",active,Corner room',
  ].join('\n');

  const res = parseImportCSV('rooms', csv, state);
  assert.equal(res.errors.length, 0);
  assert.equal(res.buildingsToAdd.length, 1);
  assert.equal(res.roomsToAdd.length, 1);
  assert.equal(res.bedsToAdd.length, 2);
  assert.equal(res.roomsToAdd[0].monthlyRentPerBed, 9000);
});

test('parseImportCSV validates tenant rows against existing rooms and marks beds occupied', () => {
  const state = createEmptyState('owner_1');
  state.buildings = [{ id: 'b1', ownerId: 'owner_1', name: 'Building A', address: '', floorCount: 1, ownershipType: 'Owned', notes: '' }];
  state.rooms = [{ id: 'r1', ownerId: 'owner_1', buildingId: 'b1', floorNumber: 1, roomNumber: '101', roomType: 'Standard', sharingType: 'Double', bedCount: 2, monthlyRentPerBed: 8500, status: 'active', notes: '' }];
  state.beds = [
    { id: 'bed1', ownerId: 'owner_1', buildingId: 'b1', roomId: 'r1', bedLabel: 'A', status: 'vacant', notes: '' },
    { id: 'bed2', ownerId: 'owner_1', buildingId: 'b1', roomId: 'r1', bedLabel: 'B', status: 'vacant', notes: '' },
  ];

  const csv = [
    'Full Name,Mobile,Building Name,Room Number,Bed Label,Check-in Date,Monthly Rent,Security Deposit,Status',
    'Aarav Joshi,9822011223,Building A,101,A,01/12/2026,8500,17000,Active',
    'Invalid Tenant,9822011224,Building X,999,A,01/12/2026,8500,17000,Active',
  ].join('\n');

  const res = parseImportCSV('tenants', csv, state);
  assert.equal(res.validCount, 1);
  assert.equal(res.errors.length, 1);
  assert.equal(res.tenantsToAdd[0].checkInDate, '2026-12-01');
  assert.equal(res.bedsToUpdate[0].status, 'occupied');
});
