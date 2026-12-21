import type { AppDataState, Bed, Room, Tenant } from '../types';
import { getCurrentMonthKey, getTodayISO, shiftMonthKey } from './format';

/**
 * Explicit opt-in sample demo dataset for Advika Boys PG.
 * Only loaded when the owner clicks "Explore with Sample Demo Data".
 * Always marked with workspace.isDemoData = true.
 */
export function buildSampleDemoState(ownerId = 'local_owner'): AppDataState {
  const today = getTodayISO();
  const currentMonth = getCurrentMonthKey();
  const prevMonth1 = shiftMonthKey(currentMonth, -1);
  const prevMonth2 = shiftMonthKey(currentMonth, -2);
  const prevMonth3 = shiftMonthKey(currentMonth, -3);

  const buildings = [
    {
      id: 'b_advika_a',
      ownerId,
      name: 'Building A — Main Wing',
      address: 'Lane 4, Near IT Park Gate, Pune',
      floorCount: 3,
      ownershipType: 'Owned' as const,
      notes: 'Primary building with mess hall on ground floor and rooftop solar water heater.',
    },
    {
      id: 'b_advika_b',
      ownerId,
      name: 'Building B — Annexe',
      address: 'Plot 12, Opposite Metro Lane, Pune',
      floorCount: 2,
      ownershipType: 'Leased' as const,
      notes: 'Executive single & double sharing wing leased for 5 years.',
    },
  ];

  const rooms: Room[] = [
    // Building A - Floor 1
    { id: 'r_a101', ownerId, buildingId: 'b_advika_a', floorNumber: 1, roomNumber: '101', roomType: 'AC Deluxe', sharingType: 'Single', bedCount: 1, monthlyRentPerBed: 12500, status: 'active', notes: 'Attached balcony' },
    { id: 'r_a102', ownerId, buildingId: 'b_advika_a', floorNumber: 1, roomNumber: '102', roomType: 'Standard', sharingType: 'Double', bedCount: 2, monthlyRentPerBed: 8500, status: 'active', notes: '' },
    { id: 'r_a103', ownerId, buildingId: 'b_advika_a', floorNumber: 1, roomNumber: '103', roomType: 'Standard', sharingType: 'Triple', bedCount: 3, monthlyRentPerBed: 6500, status: 'active', notes: 'Corner ventilation' },
    // Building A - Floor 2
    { id: 'r_a201', ownerId, buildingId: 'b_advika_a', floorNumber: 2, roomNumber: '201', roomType: 'AC Standard', sharingType: 'Double', bedCount: 2, monthlyRentPerBed: 9000, status: 'active', notes: '' },
    { id: 'r_a202', ownerId, buildingId: 'b_advika_a', floorNumber: 2, roomNumber: '202', roomType: 'Standard', sharingType: 'Triple', bedCount: 3, monthlyRentPerBed: 6500, status: 'active', notes: '' },
    { id: 'r_a203', ownerId, buildingId: 'b_advika_a', floorNumber: 2, roomNumber: '203', roomType: 'Economy', sharingType: 'Four', bedCount: 4, monthlyRentPerBed: 5500, status: 'active', notes: 'Student floor' },
    // Building A - Floor 3
    { id: 'r_a301', ownerId, buildingId: 'b_advika_a', floorNumber: 3, roomNumber: '301', roomType: 'Standard', sharingType: 'Double', bedCount: 2, monthlyRentPerBed: 8000, status: 'maintenance', notes: 'Bathroom waterproofing in progress' },
    // Building B - Floor 1 & 2
    { id: 'r_b101', ownerId, buildingId: 'b_advika_b', floorNumber: 1, roomNumber: 'B-101', roomType: 'AC Executive', sharingType: 'Single', bedCount: 1, monthlyRentPerBed: 13500, status: 'active', notes: 'Quiet workspace desk' },
    { id: 'r_b102', ownerId, buildingId: 'b_advika_b', floorNumber: 1, roomNumber: 'B-102', roomType: 'AC Standard', sharingType: 'Double', bedCount: 2, monthlyRentPerBed: 9500, status: 'active', notes: '' },
    { id: 'r_b201', ownerId, buildingId: 'b_advika_b', floorNumber: 2, roomNumber: 'B-201', roomType: 'Standard', sharingType: 'Double', bedCount: 2, monthlyRentPerBed: 8500, status: 'active', notes: '' },
  ];

  const labels = ['A', 'B', 'C', 'D'];
  const beds: Bed[] = [];
  for (const r of rooms) {
    for (let i = 0; i < r.bedCount; i++) {
      beds.push({
        id: `bed_${r.id}_${labels[i]}`,
        ownerId,
        buildingId: r.buildingId,
        roomId: r.id,
        bedLabel: labels[i],
        status: r.status === 'maintenance' ? 'maintenance' : 'vacant',
        notes: '',
      });
    }
  }

  const occupantSeeds = [
    { bedId: 'bed_r_a101_A', id: 't_1', name: 'Rohan Deshmukh', mobile: '9822014510', rent: 12500, food: 2500, dep: 25000, status: 'Active' as const, checkIn: `${prevMonth3}-02`, agEnd: `${currentMonth}-28` },
    { bedId: 'bed_r_a102_A', id: 't_2', name: 'Siddharth Kulkarni', mobile: '9822014511', rent: 8500, food: 2500, dep: 16000, status: 'Active' as const, checkIn: `${prevMonth3}-05`, agEnd: '2027-06-30' },
    { bedId: 'bed_r_a102_B', id: 't_3', name: 'Arjun Nair', mobile: '9822014512', rent: 8500, food: 2500, dep: 16000, status: 'Notice Period' as const, checkIn: `${prevMonth3}-01`, co: `${currentMonth}-28`, agEnd: `${currentMonth}-28` },
    { bedId: 'bed_r_a103_A', id: 't_4', name: 'Pranav Joshi', mobile: '9822014513', rent: 6500, food: 2500, dep: 12000, status: 'Active' as const, checkIn: `${prevMonth2}-01`, agEnd: '2027-08-31' },
    { bedId: 'bed_r_a103_B', id: 't_5', name: 'Karan Mehta', mobile: '9822014514', rent: 6500, food: 2500, dep: 12000, status: 'Active' as const, checkIn: `${prevMonth2}-10`, agEnd: '2027-09-10' },
    { bedId: 'bed_r_a201_A', id: 't_6', name: 'Vikram Sharma', mobile: '9822014515', rent: 9000, food: 2500, dep: 18000, status: 'Active' as const, checkIn: `${prevMonth3}-12`, agEnd: '2027-05-12' },
    { bedId: 'bed_r_a201_B', id: 't_7', name: 'Nikhil Verma', mobile: '9822014516', rent: 9000, food: 0, dep: 18000, status: 'Active' as const, checkIn: `${prevMonth1}-01`, agEnd: '2027-10-31' },
    { bedId: 'bed_r_a202_A', id: 't_8', name: 'Aditya Tiwari', mobile: '9822014517', rent: 6500, food: 2500, dep: 12000, status: 'Active' as const, checkIn: `${prevMonth2}-03`, agEnd: '2027-07-03' },
    { bedId: 'bed_r_a203_A', id: 't_9', name: 'Harsh Patel', mobile: '9822014518', rent: 5500, food: 2500, dep: 10000, status: 'Active' as const, checkIn: `${prevMonth1}-04`, agEnd: '2027-11-04' },
    { bedId: 'bed_r_a203_B', id: 't_10', name: 'Omkar Sawant', mobile: '9822014519', rent: 5500, food: 2500, dep: 10000, status: 'Active' as const, checkIn: `${prevMonth1}-04`, agEnd: '2027-11-04' },
    { bedId: 'bed_r_b101_A', id: 't_11', name: 'Devansh Gupta', mobile: '9822014520', rent: 13500, food: 2500, dep: 27000, status: 'Active' as const, checkIn: `${prevMonth3}-01`, agEnd: '2027-06-01' },
    { bedId: 'bed_r_b102_A', id: 't_12', name: 'Manish Yadav', mobile: '9822014521', rent: 9500, food: 2500, dep: 19000, status: 'Active' as const, checkIn: `${prevMonth2}-07`, agEnd: '2027-08-07' },
    { bedId: 'bed_r_b102_B', id: 't_13', name: 'Tushar Bane', mobile: '9822014522', rent: 9500, food: 0, dep: 19000, status: 'Active' as const, checkIn: `${prevMonth1}-15`, agEnd: '2027-11-15' },
  ];

  // Mark 2 reserved beds
  for (const bid of ['bed_r_a103_C', 'bed_r_b201_A']) {
    const b = beds.find((x) => x.id === bid);
    if (b) {
      b.status = 'reserved';
      b.notes = 'Token advance received';
    }
  }

  const roomMap = new Map(rooms.map((r) => [r.id, r]));
  const tenants: Tenant[] = occupantSeeds.map((seed) => {
    const bed = beds.find((x) => x.id === seed.bedId)!;
    const room = roomMap.get(bed.roomId)!;
    bed.status = 'occupied';
    bed.tenantId = seed.id;
    return {
      id: seed.id,
      ownerId,
      fullName: seed.name,
      mobile: seed.mobile,
      emergencyContact: '9822000099',
      permanentAddress: 'Maharashtra, India',
      govIdRef: `AADHAAR-XXXX-${seed.mobile.slice(-4)}`,
      buildingId: room.buildingId,
      floorNumber: room.floorNumber,
      roomId: room.id,
      roomNumber: room.roomNumber,
      bedId: bed.id,
      bedLabel: bed.bedLabel,
      checkInDate: seed.checkIn,
      expectedCheckoutDate: seed.co || '',
      actualCheckoutDate: '',
      agreementEndDate: seed.agEnd,
      monthlyRent: seed.rent,
      securityDeposit: seed.dep,
      foodCharges: seed.food,
      additionalCharges: 0,
      depositReceived: true,
      depositRefundStatus: 'Held',
      status: seed.status,
      dueDay: 5,
      notes: seed.status === 'Notice Period' ? 'Moving for new job posting' : '',
    };
  });

  // Historical checked-out tenant
  tenants.push({
    id: 't_hist_1',
    ownerId,
    fullName: 'Saurabh Mishra',
    mobile: '9822014599',
    emergencyContact: '9822000011',
    permanentAddress: 'Nagpur, Maharashtra',
    govIdRef: 'AADHAAR-XXXX-4599',
    buildingId: 'b_advika_a',
    floorNumber: 2,
    roomId: 'r_a202',
    roomNumber: '202',
    bedId: 'bed_r_a202_C',
    bedLabel: 'C',
    checkInDate: `${prevMonth3}-01`,
    expectedCheckoutDate: `${prevMonth1}-30`,
    actualCheckoutDate: `${prevMonth1}-28`,
    agreementEndDate: `${prevMonth1}-30`,
    monthlyRent: 6500,
    securityDeposit: 12000,
    foodCharges: 2500,
    additionalCharges: 0,
    depositReceived: true,
    depositRefundStatus: 'Refunded',
    status: 'Checked Out',
    dueDay: 5,
    notes: 'Full deposit refunded via UPI',
  });

  // Invoices & Payments across past 3 months + current month
  const rentInvoices: AppDataState['rentInvoices'] = [];
  const payments: AppDataState['payments'] = [];
  let rcpSeq = 1001;

  for (const mk of [prevMonth3, prevMonth2, prevMonth1, currentMonth]) {
    const isCurrent = mk === currentMonth;
    tenants.forEach((t, idx) => {
      if (t.status === 'Checked Out' && isCurrent) return;
      const total = t.monthlyRent + t.foodCharges + t.additionalCharges;
      const invId = `inv_${mk}_${t.id}`;
      let paid = total;
      let status: 'Paid' | 'Partial' | 'Overdue' | 'Pending' = 'Paid';

      if (isCurrent) {
        if (idx % 5 === 0) {
          paid = 0;
          status = 'Overdue';
        } else if (idx % 4 === 0) {
          paid = Math.round(total * 0.5);
          status = 'Partial';
        }
      }

      rentInvoices.push({
        id: invId,
        ownerId,
        tenantId: t.id,
        tenantName: t.fullName,
        buildingId: t.buildingId,
        roomNumber: t.roomNumber,
        bedLabel: t.bedLabel,
        monthKey: mk,
        dueDate: `${mk}-05`,
        rentAmount: t.monthlyRent,
        foodCharges: t.foodCharges,
        additionalCharges: t.additionalCharges,
        totalDue: total,
        amountPaid: paid,
        status,
        notes: '',
      });

      if (paid > 0) {
        payments.push({
          id: `pay_${mk}_${t.id}`,
          ownerId,
          invoiceId: invId,
          tenantId: t.id,
          tenantName: t.fullName,
          buildingId: t.buildingId,
          monthKey: mk,
          amount: paid,
          paymentDate: `${mk}-04`,
          mode: idx % 3 === 0 ? 'Cash' : idx % 2 === 0 ? 'UPI' : 'Bank transfer',
          reference: idx % 3 === 0 ? '' : `UPI${rcpSeq}ADV`,
          isAdvance: false,
          receiptNumber: `ADV-${rcpSeq++}`,
          notes: '',
        });
      }
    });
  }

  const expenses: AppDataState['expenses'] = [
    // Current month
    { id: 'exp_1', ownerId, title: 'Building B monthly lease', category: 'Building rent / lease', expenseType: 'Fixed', amount: 28000, date: `${currentMonth}-02`, monthKey: currentMonth, buildingId: 'b_advika_b', paymentMethod: 'Bank transfer', vendor: 'Kulkarni Estates', notes: '' },
    { id: 'exp_2', ownerId, title: 'Staff salaries (caretaker & cook)', category: 'Salaries', expenseType: 'Fixed', amount: 34000, date: `${currentMonth}-03`, monthKey: currentMonth, buildingId: 'b_advika_a', paymentMethod: 'Bank transfer', vendor: 'Payroll', notes: '' },
    { id: 'exp_3', ownerId, title: 'MSEDCL electricity bill', category: 'Electricity', expenseType: 'Variable', amount: 14800, date: `${currentMonth}-08`, monthKey: currentMonth, buildingId: 'b_advika_a', paymentMethod: 'UPI', vendor: 'MSEDCL', notes: '' },
    { id: 'exp_4', ownerId, title: 'Groceries & mess supplies', category: 'Groceries / Mess', expenseType: 'Variable', amount: 21500, date: `${currentMonth}-10`, monthKey: currentMonth, buildingId: 'b_advika_a', paymentMethod: 'UPI', vendor: 'Metro Cash & Carry', notes: '' },
    { id: 'exp_5', ownerId, title: 'Fiber broadband (400 Mbps)', category: 'Internet', expenseType: 'Fixed', amount: 3600, date: `${currentMonth}-05`, monthKey: currentMonth, buildingId: 'b_advika_a', paymentMethod: 'UPI', vendor: 'Airtel Fiber', notes: '' },
    { id: 'exp_6', ownerId, title: 'LPG cylinders & water cans', category: 'Gas', expenseType: 'Variable', amount: 4200, date: `${currentMonth}-11`, monthKey: currentMonth, buildingId: 'b_advika_a', paymentMethod: 'Cash', vendor: 'Bharat Gas', notes: '' },
    // Prior months for trend chart
    { id: 'exp_p1_1', ownerId, title: 'Fixed operations & lease', category: 'Building rent / lease', expenseType: 'Fixed', amount: 65600, date: `${prevMonth1}-05`, monthKey: prevMonth1, buildingId: 'b_advika_a', paymentMethod: 'Bank transfer', vendor: 'Combined', notes: '' },
    { id: 'exp_p1_2', ownerId, title: 'Utilities & groceries', category: 'Groceries / Mess', expenseType: 'Variable', amount: 38200, date: `${prevMonth1}-14`, monthKey: prevMonth1, buildingId: 'b_advika_a', paymentMethod: 'UPI', vendor: 'Combined', notes: '' },
    { id: 'exp_p2_1', ownerId, title: 'Fixed operations & lease', category: 'Building rent / lease', expenseType: 'Fixed', amount: 65600, date: `${prevMonth2}-05`, monthKey: prevMonth2, buildingId: 'b_advika_a', paymentMethod: 'Bank transfer', vendor: 'Combined', notes: '' },
    { id: 'exp_p2_2', ownerId, title: 'Utilities & groceries', category: 'Groceries / Mess', expenseType: 'Variable', amount: 33400, date: `${prevMonth2}-15`, monthKey: prevMonth2, buildingId: 'b_advika_a', paymentMethod: 'UPI', vendor: 'Combined', notes: '' },
    { id: 'exp_p3_1', ownerId, title: 'Fixed operations & lease', category: 'Building rent / lease', expenseType: 'Fixed', amount: 62000, date: `${prevMonth3}-05`, monthKey: prevMonth3, buildingId: 'b_advika_a', paymentMethod: 'Bank transfer', vendor: 'Combined', notes: '' },
    { id: 'exp_p3_2', ownerId, title: 'Utilities & groceries', category: 'Groceries / Mess', expenseType: 'Variable', amount: 29800, date: `${prevMonth3}-15`, monthKey: prevMonth3, buildingId: 'b_advika_a', paymentMethod: 'UPI', vendor: 'Combined', notes: '' },
  ];

  const otherIncome: AppDataState['otherIncome'] = [
    { id: 'oi_1', ownerId, title: 'Two-wheeler covered parking fees', amount: 3500, date: `${currentMonth}-06`, monthKey: currentMonth, buildingId: 'b_advika_a', mode: 'UPI', notes: '7 monthly passes' },
    { id: 'oi_2', ownerId, title: 'Washing machine token fees', amount: 1800, date: `${prevMonth1}-20`, monthKey: prevMonth1, buildingId: 'b_advika_a', mode: 'Cash', notes: '' },
  ];

  const staff: AppDataState['staff'] = [
    { id: 'st_1', ownerId, name: 'Ramesh Pawar', phone: '9765412001', designation: 'Caretaker', buildingId: 'b_advika_a', joiningDate: '2025-04-01', monthlySalary: 16000, status: 'Active', notes: 'On-site night supervision' },
    { id: 'st_2', ownerId, name: 'Sunil More', phone: '9765412002', designation: 'Cook', buildingId: 'b_advika_a', joiningDate: '2025-06-15', monthlySalary: 18000, status: 'Active', notes: 'Breakfast & dinner mess' },
    { id: 'st_3', ownerId, name: 'Mahesh Shinde', phone: '9765412003', designation: 'Housekeeping', buildingId: 'b_advika_b', joiningDate: '2026-01-10', monthlySalary: 11000, status: 'Active', notes: 'Daily room cleaning' },
  ];

  const salaryPayments: AppDataState['salaryPayments'] = [
    { id: 'sal_1', ownerId, staffId: 'st_1', staffName: 'Ramesh Pawar', buildingId: 'b_advika_a', monthKey: currentMonth, amount: 16000, paymentDate: `${currentMonth}-03`, mode: 'Bank transfer', notes: '' },
    { id: 'sal_2', ownerId, staffId: 'st_2', staffName: 'Sunil More', buildingId: 'b_advika_a', monthKey: currentMonth, amount: 18000, paymentDate: `${currentMonth}-03`, mode: 'Bank transfer', notes: '' },
  ];

  const maintenance: AppDataState['maintenance'] = [
    { id: 'm_1', ownerId, title: 'Bathroom waterproofing in Room 301', description: 'Seepage observed on floor 2 ceiling below 301 shower area.', buildingId: 'b_advika_a', floorNumber: 3, roomId: 'r_a301', roomNumber: '301', priority: 'Urgent', status: 'In Progress', dateReported: `${currentMonth}-02`, assignedTo: 'Patil Civil Works', estimatedCost: 12000, actualCost: 0 },
    { id: 'm_2', ownerId, title: 'Wi-Fi repeater signal drop on 2nd floor', description: 'Tenants in 203 reporting frequent disconnects in the evening.', buildingId: 'b_advika_a', floorNumber: 2, roomId: 'r_a203', roomNumber: '203', priority: 'High', status: 'Open', dateReported: today, assignedTo: 'Airtel Tech', estimatedCost: 1500, actualCost: 0 },
    { id: 'm_3', ownerId, title: 'Geyser thermostat replaced', description: 'Hot water temperature fixed in B-102.', buildingId: 'b_advika_b', floorNumber: 1, roomId: 'r_b102', roomNumber: 'B-102', priority: 'Medium', status: 'Resolved', dateReported: `${prevMonth1}-18`, assignedTo: 'Suresh Electricals', estimatedCost: 1200, actualCost: 1150 },
  ];

  const inventory: AppDataState['inventory'] = [
    { id: 'inv_item_1', ownerId, name: 'Steel Single Cots (6x3 ft)', category: 'Beds', quantity: 22, buildingId: 'b_advika_a', floorRoom: 'All floors', purchaseDate: '2025-03-10', purchasePrice: 99000, condition: 'Good', warrantyExpiry: '2028-03-10', maintenanceHistory: 'Routine tightening done' },
    { id: 'inv_item_2', ownerId, name: 'Split AC 1.5 Ton (Inverter)', category: 'Air conditioners', quantity: 5, buildingId: 'b_advika_b', floorRoom: 'B-101, B-102, 101, 201', purchaseDate: '2025-05-01', purchasePrice: 165000, condition: 'Good', warrantyExpiry: '2027-05-01', maintenanceHistory: 'Pre-summer servicing completed' },
    { id: 'inv_item_3', ownerId, name: 'CCTV Dome Cameras (4MP)', category: 'CCTV cameras', quantity: 10, buildingId: 'b_advika_a', floorRoom: 'Entrances & Corridors', purchaseDate: '2025-03-20', purchasePrice: 32000, condition: 'New', warrantyExpiry: '2027-03-20', maintenanceHistory: '' },
    { id: 'inv_item_4', ownerId, name: 'Automatic Washing Machine 8kg', category: 'Washing machines', quantity: 2, buildingId: 'b_advika_a', floorRoom: 'Terrace Laundry', purchaseDate: '2025-04-05', purchasePrice: 44000, condition: 'Needs Repair', warrantyExpiry: '2027-04-05', maintenanceHistory: 'Minor spin noise on unit #2' },
  ];

  const documents: AppDataState['documents'] = [
    { id: 'doc_1', ownerId, title: 'Building B Lease Agreement (2025–2030)', category: 'Property agreement', linkedType: 'Building', linkedId: 'b_advika_b', linkedLabel: 'Building B — Annexe', fileName: 'Advika_BuildingB_Lease.pdf', fileSizeBytes: 842000, mimeType: 'application/pdf', uploadedDate: '2025-04-02', notes: 'Signed registered copy' },
    { id: 'doc_2', ownerId, title: 'Rohan Deshmukh — Leave & License', category: 'Tenant agreement', linkedType: 'Tenant', linkedId: 't_1', linkedLabel: 'Rohan Deshmukh', fileName: 'Rohan_101_Agreement.pdf', fileSizeBytes: 315000, mimeType: 'application/pdf', uploadedDate: `${prevMonth3}-02`, notes: 'Valid 11 months' },
    { id: 'doc_3', ownerId, title: 'MSEDCL Electricity Bill', category: 'Vendor invoice', linkedType: 'Expense', linkedId: 'exp_3', linkedLabel: 'MSEDCL electricity bill', fileName: 'MSEDCL_Invoice.pdf', fileSizeBytes: 185000, mimeType: 'application/pdf', uploadedDate: `${currentMonth}-08`, notes: '' },
  ];

  return {
    workspace: {
      ownerId,
      pgName: 'Advika Boys PG',
      ownerName: 'Ayush Shukla',
      phone: '9822014500',
      email: 'owner@advikaboyspg.in',
      address: 'Lane 4, Near IT Park Gate, Baner',
      city: 'Pune',
      startDate: '2025-03-01',
      onboardingComplete: true,
      isDemoData: true,
      rentDueDay: 5,
      sharingDefaults: { Single: 12500, Double: 8500, Triple: 6500, Four: 5500, Custom: 5000 },
      facilities: ['Wi-Fi', 'Food / Mess', 'Housekeeping', 'Laundry', 'CCTV', 'Security', 'Parking', 'Power backup', 'Water supply', 'AC', 'Refrigerator', 'Washing machine'],
      customFacilities: ['Solar hot water', 'Study lounge'],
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
    buildings,
    rooms,
    beds,
    tenants,
    rentInvoices,
    payments,
    otherIncome,
    expenses,
    staff,
    salaryPayments,
    maintenance,
    inventory,
    documents,
  };
}
