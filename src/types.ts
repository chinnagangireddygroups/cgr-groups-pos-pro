export type UserRole = "ADMIN" | "MANAGER" | "CASHIER";

export interface BranchInfo {
  code: string;
  name: string;
  city: string;
  assignedManagerId?: string;
  cgstRate?: number;
  sgstRate?: number;
}

export interface StaffUser {
  id: string;
  name: string;
  role: UserRole;
  pin: string;
  branchCode: string;
}

export interface MenuItem {
  id: string;
  name: string;
  category: string;
  price: number;
  gstRate: number;
  isVeg: boolean;
  availableBranches?: string[];
  branchCodes: string[];
  imageDataUrl?: string;
}

export interface CartLine {
  item: MenuItem;
  quantity: number;
}

export interface PaymentSplit {
  cash: number;
  upi: number;
  card: number;
}

export interface OrderRecord {
  syncUuid: string;
  invoiceNumber: string;
  branchCode: string;
  cashierName: string;
  orderType: "DINE_IN" | "TAKEAWAY" | "DELIVERY";
  tableOrToken: string;
  discount: number;
  paymentMode: "CASH" | "UPI" | "CARD" | "SPLIT" | "PR";
  paymentSplit: PaymentSplit;
  subtotal: number;
  deliveryCharge?: number;
  cgst: number;
  sgst: number;
  roundOff?: number;
  grandTotal: number;
  lines: CartLine[];
  approvedBy?: string;
  approvedRole?: string;
  createdAt: string;
}

export interface ExpenseRecord {
  id: string;
  branchCode: string;
  title: string;
  category: string;
  amount: number;
  paymentMode: "CASH" | "UPI" | "CARD";
  approvedBy?: string;
  approvedRole?: string;
  createdAt: string;
}

export interface MaintenanceLog {
  id: string;
  branchCode: string;
  checkType: "CLEANLINESS_HYGIENE" | "PEST_CONTROL";
  notes: string;
  photoDataUrl?: string;
  photoName?: string;
  loggedBy: string;
  approvedBy?: string;
  approvedRole?: string;
  createdAt: string;
}

export interface DayTallyReport {
  id: string;
  dateKey: string;
  branchCode: string;
  managerName: string;
  totalBills: number;
  cashSales: number;
  upiSales: number;
  cardSales: number;
  grossSales: number;
  expensesTotal: number;
  netCashExpected: number;
  actualCashCounted?: number;
  missingAmount?: number;
  missingReason?: string;
  status: "SUBMITTED_WITH_MANAGER_APPROVAL" | "ADMIN_VERIFIED";
  approvedAt: string;
}

export interface StoreSnapshot {
  brand: string;
  adminPin: string;
  updatedAt: string;
  branches: BranchInfo[];
  staff: StaffUser[];
  menuItems: MenuItem[];
  orders: OrderRecord[];
  expenses: ExpenseRecord[];
  maintenanceLogs: MaintenanceLog[];
  tallyReports: DayTallyReport[];
  deletedOrderKeys?: string[];
}