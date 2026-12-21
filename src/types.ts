export type SharingType = 'Single' | 'Double' | 'Triple' | 'Four' | 'Custom';
export type OwnershipType = 'Owned' | 'Rented' | 'Leased';
export type BedStatus = 'vacant' | 'occupied' | 'reserved' | 'maintenance';
export type RoomStatus = 'active' | 'maintenance';
export type TenantStatus = 'Active' | 'Notice Period' | 'Checked Out';
export type DepositRefundStatus = 'Held' | 'Pending Refund' | 'Refunded' | 'Forfeited';
export type InvoiceStatus = 'Pending' | 'Partial' | 'Paid' | 'Overdue';
export type PaymentMode = 'Cash' | 'UPI' | 'Bank transfer' | 'Other';
export type ExpenseType = 'Fixed' | 'Variable';
export type MaintenancePriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type MaintenanceStatus = 'Open' | 'In Progress' | 'Resolved';
export type InventoryCondition = 'New' | 'Good' | 'Needs Repair' | 'Damaged' | 'Retired';
export type StaffStatus = 'Active' | 'Inactive';
export type DocumentLinkedType = 'Tenant' | 'Building' | 'Expense' | 'Staff' | 'General';

export type NavTab =
  | 'overview'
  | 'properties'
  | 'rooms'
  | 'tenants'
  | 'rent'
  | 'expenses'
  | 'pnl'
  | 'staff'
  | 'maintenance'
  | 'inventory'
  | 'documents'
  | 'reports'
  | 'settings';

export interface NotificationPrefs {
  dueToday: boolean;
  overdueRent: boolean;
  upcomingCheckouts: boolean;
  maintenanceAlerts: boolean;
  agreementExpiry: boolean;
  vacantBeds: boolean;
}

export interface SharingDefaults {
  Single: number;
  Double: number;
  Triple: number;
  Four: number;
  Custom: number;
}

export interface OwnerWorkspace {
  ownerId: string;
  pgName: string;
  ownerName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  startDate: string; // YYYY-MM-DD
  onboardingComplete: boolean;
  isDemoData: boolean;
  rentDueDay: number; // 1..28
  sharingDefaults: SharingDefaults;
  facilities: string[];
  customFacilities: string[];
  customExpenseCategories: string[];
  notificationPrefs: NotificationPrefs;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Building {
  id: string;
  ownerId: string;
  name: string;
  address: string;
  floorCount: number;
  ownershipType: OwnershipType;
  notes: string;
}

export interface Room {
  id: string;
  ownerId: string;
  buildingId: string;
  floorNumber: number;
  roomNumber: string;
  roomType: string;
  sharingType: SharingType;
  bedCount: number;
  monthlyRentPerBed: number;
  status: RoomStatus;
  notes: string;
}

export interface Bed {
  id: string;
  ownerId: string;
  buildingId: string;
  roomId: string;
  bedLabel: string;
  status: BedStatus;
  tenantId?: string;
  notes: string;
}

export interface Tenant {
  id: string;
  ownerId: string;
  fullName: string;
  mobile: string;
  emergencyContact: string;
  permanentAddress: string;
  govIdRef: string;
  buildingId: string;
  floorNumber: number;
  roomId: string;
  roomNumber: string;
  bedId: string;
  bedLabel: string;
  checkInDate: string;
  expectedCheckoutDate: string;
  actualCheckoutDate: string;
  agreementEndDate: string;
  monthlyRent: number;
  securityDeposit: number;
  foodCharges: number;
  additionalCharges: number;
  depositReceived: boolean;
  depositRefundStatus: DepositRefundStatus;
  status: TenantStatus;
  dueDay: number;
  notes: string;
}

export interface RentInvoice {
  id: string;
  ownerId: string;
  tenantId: string;
  tenantName: string;
  buildingId: string;
  roomNumber: string;
  bedLabel: string;
  monthKey: string; // YYYY-MM
  dueDate: string; // YYYY-MM-DD
  rentAmount: number;
  foodCharges: number;
  additionalCharges: number;
  totalDue: number;
  amountPaid: number;
  status: InvoiceStatus;
  notes: string;
}

export interface Payment {
  id: string;
  ownerId: string;
  invoiceId?: string;
  tenantId: string;
  tenantName: string;
  buildingId: string;
  monthKey: string;
  amount: number;
  paymentDate: string;
  mode: PaymentMode;
  reference: string;
  isAdvance: boolean;
  receiptNumber: string;
  notes: string;
}

export interface OtherIncome {
  id: string;
  ownerId: string;
  title: string;
  amount: number;
  date: string;
  monthKey: string;
  buildingId: string;
  mode: PaymentMode;
  notes: string;
}

export interface Expense {
  id: string;
  ownerId: string;
  title: string;
  category: string;
  expenseType: ExpenseType;
  amount: number;
  date: string;
  monthKey: string;
  buildingId: string;
  paymentMethod: PaymentMode;
  vendor: string;
  linkedMaintenanceId?: string;
  attachmentName?: string;
  notes: string;
}

export interface Staff {
  id: string;
  ownerId: string;
  name: string;
  phone: string;
  designation: string;
  buildingId: string;
  joiningDate: string;
  monthlySalary: number;
  status: StaffStatus;
  notes: string;
}

export interface SalaryPayment {
  id: string;
  ownerId: string;
  staffId: string;
  staffName: string;
  buildingId: string;
  monthKey: string;
  amount: number;
  paymentDate: string;
  mode: PaymentMode;
  notes: string;
}

export interface MaintenanceRequest {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  buildingId: string;
  floorNumber: number;
  roomId?: string;
  roomNumber?: string;
  priority: MaintenancePriority;
  status: MaintenanceStatus;
  dateReported: string;
  assignedTo: string;
  estimatedCost: number;
  actualCost: number;
  linkedExpenseId?: string;
}

export interface InventoryItem {
  id: string;
  ownerId: string;
  name: string;
  category: string;
  quantity: number;
  buildingId: string;
  floorRoom: string;
  purchaseDate: string;
  purchasePrice: number;
  condition: InventoryCondition;
  warrantyExpiry: string;
  maintenanceHistory: string;
}

export interface DocumentRecord {
  id: string;
  ownerId: string;
  title: string;
  category: string;
  linkedType: DocumentLinkedType;
  linkedId?: string;
  linkedLabel?: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  uploadedDate: string;
  notes: string;
}

export interface AppDataState {
  workspace: OwnerWorkspace;
  buildings: Building[];
  rooms: Room[];
  beds: Bed[];
  tenants: Tenant[];
  rentInvoices: RentInvoice[];
  payments: Payment[];
  otherIncome: OtherIncome[];
  expenses: Expense[];
  staff: Staff[];
  salaryPayments: SalaryPayment[];
  maintenance: MaintenanceRequest[];
  inventory: InventoryItem[];
  documents: DocumentRecord[];
}

export const DEFAULT_FACILITIES = [
  'Wi-Fi',
  'Food / Mess',
  'Housekeeping',
  'Laundry',
  'CCTV',
  'Security',
  'Parking',
  'Power backup',
  'Water supply',
  'AC',
  'Refrigerator',
  'Washing machine',
];

export const FIXED_EXPENSE_CATEGORIES = [
  'Building rent / lease',
  'Salaries',
  'Internet',
  'Security staff',
  'Property taxes',
  'Insurance',
];

export const VARIABLE_EXPENSE_CATEGORIES = [
  'Electricity',
  'Water',
  'Gas',
  'Groceries / Mess',
  'Cleaning supplies',
  'Repairs',
  'Plumbing',
  'Electrical work',
  'Maintenance',
  'Laundry',
  'Miscellaneous',
];

export const STAFF_DESIGNATIONS = [
  'Caretaker',
  'Housekeeping',
  'Cook',
  'Security guard',
  'Maintenance staff',
  'Manager',
];

export const INVENTORY_CATEGORIES = [
  'Beds',
  'Mattresses',
  'Pillows',
  'Wardrobes',
  'Tables',
  'Chairs',
  'Fans',
  'Air conditioners',
  'Geysers',
  'Refrigerators',
  'Washing machines',
  'CCTV cameras',
  'Fire extinguishers',
  'Other',
];

export const DOCUMENT_CATEGORIES = [
  'Tenant agreement',
  'Rent receipt',
  'Property agreement',
  'Maintenance bill',
  'Vendor invoice',
  'Staff document',
  'Other',
];

export const SHARING_BED_DEFAULTS: Record<SharingType, number> = {
  Single: 1,
  Double: 2,
  Triple: 3,
  Four: 4,
  Custom: 5,
};

export const ENHANCED_BUILDING_IMAGE = '/src/assets/images/advika_boys_pg_building_1797697451001.jpg';
