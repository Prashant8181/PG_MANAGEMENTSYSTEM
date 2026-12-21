import type {
  AppDataState,
  Bed,
  Building,
  Expense,
  ExpenseType,
  InventoryCondition,
  InventoryItem,
  OwnershipType,
  PaymentMode,
  Room,
  RoomStatus,
  SharingType,
  Staff,
  StaffStatus,
  Tenant,
  TenantStatus,
} from '../types';
import { SHARING_BED_DEFAULTS } from '../types';
import { downloadCSV, generateId, getCurrentMonthKey, getTodayISO } from './format';

export type ImportEntityType = 'buildings' | 'rooms' | 'tenants' | 'expenses' | 'staff' | 'inventory';

export interface ImportTemplateMeta {
  type: ImportEntityType;
  label: string;
  description: string;
  filename: string;
  headers: string[];
  sampleRow: string[];
}

export const IMPORT_TEMPLATES: ImportTemplateMeta[] = [
  {
    type: 'buildings',
    label: 'Buildings',
    description: 'Building names, addresses, floor counts, and ownership type.',
    filename: 'Advika_PG_Buildings_Template.csv',
    headers: ['Building Name', 'Address', 'Floor Count', 'Ownership Type', 'Notes'],
    sampleRow: ['Building A', 'Lane 4, Near IT Park Gate', '3', 'Owned', 'Main building with mess hall'],
  },
  {
    type: 'rooms',
    label: 'Rooms & Beds',
    description: 'Rooms per floor with sharing type, bed count, and rent per bed. Missing buildings are created automatically.',
    filename: 'Advika_PG_Rooms_Template.csv',
    headers: ['Building Name', 'Floor Number', 'Room Number', 'Room Type', 'Sharing Type', 'Bed Count', 'Monthly Rent Per Bed', 'Status', 'Notes'],
    sampleRow: ['Building A', '1', '101', 'Standard', 'Double', '2', '8500', 'active', 'Attached balcony'],
  },
  {
    type: 'tenants',
    label: 'Tenants',
    description: 'Tenant profiles assigned to existing buildings, rooms, and beds. Supports DD/MM/YYYY or YYYY-MM-DD dates.',
    filename: 'Advika_PG_Tenants_Template.csv',
    headers: [
      'Full Name', 'Mobile', 'Emergency Contact', 'Permanent Address', 'Gov ID Ref',
      'Building Name', 'Room Number', 'Bed Label', 'Check-in Date', 'Expected Checkout Date',
      'Agreement End Date', 'Monthly Rent', 'Food Charges', 'Additional Charges',
      'Security Deposit', 'Deposit Received', 'Status', 'Due Day', 'Notes',
    ],
    sampleRow: [
      'Rohan Deshmukh', '9822014510', '9822000099', 'Pune, Maharashtra', 'AADHAAR-XXXX-4510',
      'Building A', '101', 'A', '01/12/2026', '', '31/10/2027',
      '8500', '2500', '0', '17000', 'Yes', 'Active', '5', '',
    ],
  },
  {
    type: 'expenses',
    label: 'Expenses',
    description: 'Fixed and variable operating expenses with category, vendor, and payment mode.',
    filename: 'Advika_PG_Expenses_Template.csv',
    headers: ['Date', 'Title', 'Expense Type', 'Category', 'Amount', 'Building Name', 'Payment Method', 'Vendor', 'Notes'],
    sampleRow: ['05/12/2026', 'Electricity bill', 'Variable', 'Electricity', '12500', 'Building A', 'UPI', 'MSEDCL', 'Monthly bill'],
  },
  {
    type: 'staff',
    label: 'Staff',
    description: 'Caretakers, cooks, housekeeping, and security staff with monthly salary.',
    filename: 'Advika_PG_Staff_Template.csv',
    headers: ['Name', 'Phone', 'Designation', 'Building Name', 'Joining Date', 'Monthly Salary', 'Status', 'Notes'],
    sampleRow: ['Ramesh Pawar', '9765412001', 'Caretaker', 'Building A', '01/04/2026', '15000', 'Active', 'Full time'],
  },
  {
    type: 'inventory',
    label: 'Inventory & Assets',
    description: 'Beds, ACs, geysers, mattresses, and appliances with quantity, condition, and warranty.',
    filename: 'Advika_PG_Inventory_Template.csv',
    headers: ['Item Name', 'Category', 'Quantity', 'Building Name', 'Floor / Room', 'Purchase Date', 'Purchase Price', 'Condition', 'Warranty Expiry', 'Maintenance History'],
    sampleRow: ['Steel Single Cot', 'Beds', '10', 'Building A', 'Floor 1', '10/03/2026', '45000', 'Good', '10/03/2029', ''],
  },
];

export function downloadTemplate(type: ImportEntityType): void {
  const meta = IMPORT_TEMPLATES.find((t) => t.type === type);
  if (!meta) return;
  downloadCSV(meta.filename, meta.headers, [meta.sampleRow]);
}

export function normalizeHeader(h: string): string {
  return h
    .replace(/^\uFEFF/, '')
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/[^a-z0-9]/g, '');
}

export function parseCSV(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

export function parseIndianNumber(raw: string | undefined, fallback = 0): number {
  if (!raw) return fallback;
  const cleaned = raw.replace(/[₹,\s]/g, '');
  if (cleaned === '') return fallback;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : fallback;
}

export function parseFlexibleDate(raw: string | undefined, fallback = ''): string {
  if (!raw) return fallback;
  const val = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
  const inMatch = val.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (inMatch) {
    const dd = inMatch[1].padStart(2, '0');
    const mm = inMatch[2].padStart(2, '0');
    const yyyy = inMatch[3];
    const dNum = Number(dd);
    const mNum = Number(mm);
    if (mNum >= 1 && mNum <= 12 && dNum >= 1 && dNum <= 31) {
      return `${yyyy}-${mm}-${dd}`;
    }
  }
  return fallback;
}

function getCol(record: Record<string, string>, keys: string[]): string {
  for (const k of keys) {
    const norm = normalizeHeader(k);
    if (record[norm] !== undefined && record[norm] !== '') {
      return record[norm];
    }
  }
  return '';
}

export interface ParsedImportResult {
  type: ImportEntityType;
  totalRows: number;
  validCount: number;
  errors: { rowNumber: number; message: string }[];
  buildingsToAdd: Building[];
  roomsToAdd: Room[];
  bedsToAdd: Bed[];
  bedsToUpdate: Bed[];
  tenantsToAdd: Tenant[];
  expensesToAdd: Expense[];
  staffToAdd: Staff[];
  inventoryToAdd: InventoryItem[];
  previewRows: { label: string; detail: string }[];
}

export function parseImportCSV(
  type: ImportEntityType,
  csvText: string,
  state: AppDataState
): ParsedImportResult {
  const result: ParsedImportResult = {
    type,
    totalRows: 0,
    validCount: 0,
    errors: [],
    buildingsToAdd: [],
    roomsToAdd: [],
    bedsToAdd: [],
    bedsToUpdate: [],
    tenantsToAdd: [],
    expensesToAdd: [],
    staffToAdd: [],
    inventoryToAdd: [],
    previewRows: [],
  };

  const matrix = parseCSV(csvText);
  if (matrix.length < 2) {
    result.errors.push({ rowNumber: 1, message: 'File must contain a header row and at least one data row.' });
    return result;
  }

  const headers = matrix[0].map(normalizeHeader);
  const dataRows = matrix.slice(1);
  result.totalRows = dataRows.length;

  const ownerId = state.workspace.ownerId;
  const knownBuildings = new Map<string, Building>();
  for (const b of state.buildings) knownBuildings.set(b.name.toLowerCase(), b);

  const findOrCreateBuilding = (name: string): Building => {
    const existing = knownBuildings.get(name.toLowerCase());
    if (existing) return existing;
    const created: Building = {
      id: generateId('bld'),
      ownerId,
      name,
      address: state.workspace.address,
      floorCount: 1,
      ownershipType: 'Owned',
      notes: 'Created during CSV import',
    };
    knownBuildings.set(name.toLowerCase(), created);
    result.buildingsToAdd.push(created);
    return created;
  };

  const roomKey = (bldId: string, rmNum: string) => `${bldId}::${rmNum.toLowerCase()}`;
  const knownRooms = new Map<string, Room>();
  for (const r of state.rooms) knownRooms.set(roomKey(r.buildingId, r.roomNumber), r);

  const bedLabels = 'ABCDEFGHIJKLMNOPQRST';
  const today = getTodayISO();

  dataRows.forEach((cols, idx) => {
    const rowNumber = idx + 2;
    const rec: Record<string, string> = {};
    headers.forEach((h, i) => {
      rec[h] = (cols[i] ?? '').trim();
    });

    if (type === 'buildings') {
      const name = getCol(rec, ['Building Name', 'Name', 'Building']);
      if (!name) {
        result.errors.push({ rowNumber, message: 'Missing Building Name.' });
        return;
      }
      if (knownBuildings.has(name.toLowerCase())) {
        result.errors.push({ rowNumber, message: `Building "${name}" already exists (skipped).` });
        return;
      }
      const rawOwn = getCol(rec, ['Ownership Type', 'Ownership']).toLowerCase();
      const ownershipType: OwnershipType =
        rawOwn === 'rented' ? 'Rented' : rawOwn === 'leased' ? 'Leased' : 'Owned';
      const bld: Building = {
        id: generateId('bld'),
        ownerId,
        name,
        address: getCol(rec, ['Address', 'Building Address']),
        floorCount: Math.max(1, Math.min(50, Math.round(parseIndianNumber(getCol(rec, ['Floor Count', 'Floors']), 1)))),
        ownershipType,
        notes: getCol(rec, ['Notes']),
      };
      knownBuildings.set(name.toLowerCase(), bld);
      result.buildingsToAdd.push(bld);
      result.previewRows.push({ label: bld.name, detail: `${bld.ownershipType} · ${bld.floorCount} floor(s)` });
      result.validCount++;
      return;
    }

    if (type === 'rooms') {
      const bldName = getCol(rec, ['Building Name', 'Building']);
      const roomNumber = getCol(rec, ['Room Number', 'Room']);
      if (!bldName || !roomNumber) {
        result.errors.push({ rowNumber, message: 'Building Name and Room Number are required.' });
        return;
      }
      const bld = findOrCreateBuilding(bldName);
      if (knownRooms.has(roomKey(bld.id, roomNumber))) {
        result.errors.push({ rowNumber, message: `Room "${roomNumber}" already exists in ${bld.name} (skipped).` });
        return;
      }
      const floorNumber = Math.max(0, Math.min(50, Math.round(parseIndianNumber(getCol(rec, ['Floor Number', 'Floor']), 1))));
      if (floorNumber > bld.floorCount) {
        bld.floorCount = floorNumber;
      }
      const rawSharing = getCol(rec, ['Sharing Type', 'Sharing']).toLowerCase();
      const sharingType: SharingType =
        rawSharing.includes('single') || rawSharing === '1'
          ? 'Single'
          : rawSharing.includes('triple') || rawSharing === '3'
            ? 'Triple'
            : rawSharing.includes('four') || rawSharing === '4'
              ? 'Four'
              : rawSharing.includes('custom')
                ? 'Custom'
                : 'Double';
      const bedCount = Math.max(
        1,
        Math.min(20, Math.round(parseIndianNumber(getCol(rec, ['Bed Count', 'Beds']), SHARING_BED_DEFAULTS[sharingType])))
      );
      const rent = Math.max(
        0,
        parseIndianNumber(
          getCol(rec, ['Monthly Rent Per Bed', 'Rent Per Bed', 'Rent', 'Monthly Rent']),
          state.workspace.sharingDefaults[sharingType] || 8000
        )
      );
      const rawStatus = getCol(rec, ['Status']).toLowerCase();
      const status: RoomStatus = rawStatus.includes('maint') ? 'maintenance' : 'active';

      const room: Room = {
        id: generateId('rm'),
        ownerId,
        buildingId: bld.id,
        floorNumber,
        roomNumber,
        roomType: getCol(rec, ['Room Type', 'Type']) || 'Standard',
        sharingType,
        bedCount,
        monthlyRentPerBed: rent,
        status,
        notes: getCol(rec, ['Notes']),
      };
      knownRooms.set(roomKey(bld.id, roomNumber), room);
      result.roomsToAdd.push(room);

      for (let i = 0; i < bedCount; i++) {
        result.bedsToAdd.push({
          id: generateId('bed'),
          ownerId,
          buildingId: bld.id,
          roomId: room.id,
          bedLabel: bedLabels[i] || `B${i + 1}`,
          status: status === 'maintenance' ? 'maintenance' : 'vacant',
          notes: '',
        });
      }
      result.previewRows.push({
        label: `${bld.name} · Room ${room.roomNumber}`,
        detail: `Floor ${floorNumber} · ${sharingType} (${bedCount} beds) · ₹${rent}/bed`,
      });
      result.validCount++;
      return;
    }

    if (type === 'tenants') {
      const fullName = getCol(rec, ['Full Name', 'Name', 'Tenant Name']);
      const mobile = getCol(rec, ['Mobile', 'Phone', 'Contact']);
      const bldName = getCol(rec, ['Building Name', 'Building']);
      const roomNumber = getCol(rec, ['Room Number', 'Room']);
      const bedLabel = (getCol(rec, ['Bed Label', 'Bed']) || 'A').toUpperCase();

      if (!fullName || !mobile) {
        result.errors.push({ rowNumber, message: 'Full Name and Mobile are required.' });
        return;
      }
      const bld = knownBuildings.get(bldName.toLowerCase());
      if (!bld) {
        result.errors.push({ rowNumber, message: `Building "${bldName}" not found. Import Buildings/Rooms first.` });
        return;
      }
      const room = knownRooms.get(roomKey(bld.id, roomNumber));
      if (!room) {
        result.errors.push({ rowNumber, message: `Room "${roomNumber}" not found in ${bld.name}. Import Rooms first.` });
        return;
      }
      const alreadyBooked = new Set(result.bedsToUpdate.map((b) => b.id));
      const candidateBeds = state.beds.filter((b) => b.roomId === room.id);
      const bed =
        candidateBeds.find((b) => b.bedLabel.toUpperCase() === bedLabel && b.status !== 'occupied' && !alreadyBooked.has(b.id)) ||
        candidateBeds.find((b) => b.status === 'vacant' && !alreadyBooked.has(b.id));
      if (!bed) {
        result.errors.push({ rowNumber, message: `No vacant bed "${bedLabel}" available in ${bld.name} Room ${room.roomNumber}.` });
        return;
      }
      const rawStatus = getCol(rec, ['Status']).toLowerCase();
      const status: TenantStatus = rawStatus.includes('notice')
        ? 'Notice Period'
        : rawStatus.includes('out')
          ? 'Checked Out'
          : 'Active';
      const monthlyRent = Math.max(0, parseIndianNumber(getCol(rec, ['Monthly Rent', 'Rent']), room.monthlyRentPerBed));
      const tenant: Tenant = {
        id: generateId('ten'),
        ownerId,
        fullName,
        mobile,
        emergencyContact: getCol(rec, ['Emergency Contact']),
        permanentAddress: getCol(rec, ['Permanent Address', 'Address']),
        govIdRef: getCol(rec, ['Gov ID Ref', 'ID Reference']),
        buildingId: bld.id,
        floorNumber: room.floorNumber,
        roomId: room.id,
        roomNumber: room.roomNumber,
        bedId: bed.id,
        bedLabel: bed.bedLabel,
        checkInDate: parseFlexibleDate(getCol(rec, ['Check-in Date', 'CheckIn']), today),
        expectedCheckoutDate: parseFlexibleDate(getCol(rec, ['Expected Checkout Date', 'Expected Checkout']), ''),
        actualCheckoutDate: '',
        agreementEndDate: parseFlexibleDate(getCol(rec, ['Agreement End Date', 'Agreement End']), ''),
        monthlyRent,
        foodCharges: Math.max(0, parseIndianNumber(getCol(rec, ['Food Charges', 'Mess Charges']), 0)),
        additionalCharges: Math.max(0, parseIndianNumber(getCol(rec, ['Additional Charges', 'Other Charges']), 0)),
        securityDeposit: Math.max(0, parseIndianNumber(getCol(rec, ['Security Deposit', 'Deposit']), monthlyRent * 2)),
        depositReceived: !['no', 'false', '0'].includes(getCol(rec, ['Deposit Received']).toLowerCase()),
        depositRefundStatus: 'Held',
        status,
        dueDay: Math.max(1, Math.min(28, Math.round(parseIndianNumber(getCol(rec, ['Due Day']), state.workspace.rentDueDay || 5)))),
        notes: getCol(rec, ['Notes']),
      };
      result.tenantsToAdd.push(tenant);
      if (status !== 'Checked Out') {
        result.bedsToUpdate.push({ ...bed, status: 'occupied', tenantId: tenant.id });
      }
      result.previewRows.push({
        label: tenant.fullName,
        detail: `${bld.name} · Room ${room.roomNumber} Bed ${bed.bedLabel} · ₹${tenant.monthlyRent}/mo`,
      });
      result.validCount++;
      return;
    }

    if (type === 'expenses') {
      const title = getCol(rec, ['Title', 'Expense Title']);
      const amt = parseIndianNumber(getCol(rec, ['Amount']), 0);
      if (!title || amt <= 0) {
        result.errors.push({ rowNumber, message: 'Title and a positive Amount are required.' });
        return;
      }
      const date = parseFlexibleDate(getCol(rec, ['Date']), today);
      const rawType = getCol(rec, ['Expense Type', 'Type']).toLowerCase();
      const expenseType: ExpenseType = rawType.includes('fix') ? 'Fixed' : 'Variable';
      const rawMode = getCol(rec, ['Payment Method', 'Mode']).toLowerCase();
      const paymentMethod: PaymentMode = rawMode.includes('cash')
        ? 'Cash'
        : rawMode.includes('bank')
          ? 'Bank transfer'
          : rawMode.includes('other')
            ? 'Other'
            : 'UPI';
      const bldName = getCol(rec, ['Building Name', 'Building']);
      const matchedBld = bldName ? knownBuildings.get(bldName.toLowerCase()) : undefined;

      const exp: Expense = {
        id: generateId('exp'),
        ownerId,
        title,
        category: getCol(rec, ['Category']) || 'Miscellaneous',
        expenseType,
        amount: amt,
        date,
        monthKey: date.slice(0, 7) || getCurrentMonthKey(),
        buildingId: matchedBld?.id || '',
        paymentMethod,
        vendor: getCol(rec, ['Vendor']),
        notes: getCol(rec, ['Notes']),
      };
      result.expensesToAdd.push(exp);
      result.previewRows.push({
        label: exp.title,
        detail: `${exp.category} (${exp.expenseType}) · ₹${exp.amount}`,
      });
      result.validCount++;
      return;
    }

    if (type === 'staff') {
      const name = getCol(rec, ['Name', 'Staff Name']);
      if (!name) {
        result.errors.push({ rowNumber, message: 'Staff Name is required.' });
        return;
      }
      const bldName = getCol(rec, ['Building Name', 'Building']);
      const matchedBld = bldName ? knownBuildings.get(bldName.toLowerCase()) : undefined;
      const rawStatus = getCol(rec, ['Status']).toLowerCase();
      const status: StaffStatus = rawStatus.includes('inact') ? 'Inactive' : 'Active';
      const staff: Staff = {
        id: generateId('stf'),
        ownerId,
        name,
        phone: getCol(rec, ['Phone', 'Mobile']),
        designation: getCol(rec, ['Designation', 'Role']) || 'Caretaker',
        buildingId: matchedBld?.id || '',
        joiningDate: parseFlexibleDate(getCol(rec, ['Joining Date', 'Joined']), today),
        monthlySalary: Math.max(0, parseIndianNumber(getCol(rec, ['Monthly Salary', 'Salary']), 0)),
        status,
        notes: getCol(rec, ['Notes']),
      };
      result.staffToAdd.push(staff);
      result.previewRows.push({
        label: staff.name,
        detail: `${staff.designation} · ₹${staff.monthlySalary}/mo`,
      });
      result.validCount++;
      return;
    }

    if (type === 'inventory') {
      const name = getCol(rec, ['Item Name', 'Name', 'Item']);
      if (!name) {
        result.errors.push({ rowNumber, message: 'Item Name is required.' });
        return;
      }
      const bldName = getCol(rec, ['Building Name', 'Building']);
      const bld = bldName ? findOrCreateBuilding(bldName) : state.buildings[0];
      if (!bld) {
        result.errors.push({ rowNumber, message: 'Specify a Building Name for this inventory item.' });
        return;
      }
      const rawCond = getCol(rec, ['Condition']).toLowerCase();
      const condition: InventoryCondition = rawCond.includes('new')
        ? 'New'
        : rawCond.includes('repair')
          ? 'Needs Repair'
          : rawCond.includes('damag')
            ? 'Damaged'
            : rawCond.includes('retir')
              ? 'Retired'
              : 'Good';
      const item: InventoryItem = {
        id: generateId('inv'),
        ownerId,
        name,
        category: getCol(rec, ['Category']) || 'Other',
        quantity: Math.max(0, Math.round(parseIndianNumber(getCol(rec, ['Quantity', 'Qty']), 1))),
        buildingId: bld.id,
        floorRoom: getCol(rec, ['Floor / Room', 'Location', 'Room']),
        purchaseDate: parseFlexibleDate(getCol(rec, ['Purchase Date']), today),
        purchasePrice: Math.max(0, parseIndianNumber(getCol(rec, ['Purchase Price', 'Price', 'Cost']), 0)),
        condition,
        warrantyExpiry: parseFlexibleDate(getCol(rec, ['Warranty Expiry', 'Warranty']), ''),
        maintenanceHistory: getCol(rec, ['Maintenance History', 'Notes']),
      };
      result.inventoryToAdd.push(item);
      result.previewRows.push({
        label: item.name,
        detail: `${item.quantity} unit(s) · ${item.condition} · ${bld.name}`,
      });
      result.validCount++;
    }
  });

  return result;
}
