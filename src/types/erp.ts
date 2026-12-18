import type { ExtendedUserRole, PermissionsMatrix } from './rbac';

export type UserRole = ExtendedUserRole;

export interface User {
  id: string;
  uid?: string;
  orgId?: string;
  name: string;
  email: string;
  role: UserRole;
  customRoleName?: string;
  phone: string;
  avatar?: string;
  active: boolean;
  suspended?: boolean;
  suspendedReason?: string;
  emailVerified?: boolean;
  mfaEnabled?: boolean;
  sessionVersion?: number;
  permissions?: PermissionsMatrix;
  lastLogin: string;
  lastSeen?: string;
  presenceStatus?: 'online' | 'offline';
  pendingApproval?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Customer {
  id: string;
  name: string;
  fatherName?: string;
  phone: string;
  whatsapp?: string;
  cnic: string;
  email?: string;
  address: string;
  city: string;
  locationSector?: string;
  subArea?: string;
  openingBalance: number;
  currentBalance: number; // Positive = Receivable from customer
  creditLimit: number;
  customerType: 'Retail' | 'Wholesale' | 'Installment' | 'Credit';
  createdAt: string;
  notes?: string;
}

export interface Supplier {
  id: string;
  companyName: string;
  contactPerson: string;
  phone: string;
  whatsapp?: string;
  email?: string;
  address: string;
  city: string;
  ntn?: string;
  openingBalance: number;
  currentBalance: number; // Positive = Payable to supplier
  paymentTerms: string;
  createdAt: string;
}

export type MasterDirectoryType = 'Employee' | 'Dealer' | 'Wholesaler' | 'Investor';

export interface Employee {
  id: string;
  name: string;
  fatherName?: string;
  phone: string;
  cnic: string;
  designation: string;
  department: string;
  joiningDate: string;
  salary: number;
  status: 'Active' | 'On Leave' | 'Terminated';
  shift: string;
  directoryType?: MasterDirectoryType;
  address?: string;
  companyName?: string;
  city?: string;
  notes?: string;
  updatedAt?: string;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string; // YYYY-MM-DD
  checkInTime: string;
  checkOutTime?: string;
  status: 'Present' | 'Late' | 'Half Day' | 'Absent' | 'On Leave';
  workingHours?: number;
  notes?: string;
}

export interface VisitorRecord {
  id: string;
  name: string;
  phone: string;
  cnic?: string;
  purpose: 'Product Inquiry' | 'Product Purchase' | 'Installment Inquiry' | 'Installment Payment' | 'Warranty Claim' | 'Vendor Meeting' | 'Other';
  personToMeet: string;
  entryDate: string;
  entryTime: string;
  exitTime?: string;
  status: 'Inside' | 'Checked Out';
  remarks?: string;
  createdBy: string;
}

export interface SerialUnit {
  serialNumber: string;
  productId: string;
  productName: string;
  condition: 'Brand New' | 'Display Unit' | 'Open Box' | 'Refurbished';
  purchaseCost: number;
  supplierId?: string;
  supplierName?: string;
  purchaseInvoiceNo?: string;
  purchaseDate: string;
  saleInvoiceNo?: string;
  saleDate?: string;
  customerId?: string;
  customerName?: string;
  status: 'In Stock' | 'Reserved' | 'Sold' | 'Returned' | 'Damaged';
  warrantyMonths: number;
  engineNumber?: string;
  chassisNumber?: string;
  registrationNumber?: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  subCategory?: string;
  brand: string;
  modelNumber: string;
  sku: string;
  barcode: string;
  unit: string;
  purchasePrice: number;
  retailPrice: number;
  minSalePrice: number;
  stockQuantity: number;
  minStockLevel: number;
  warrantyMonths: number;
  hasSerialTracking: boolean;
  wholesalePrice?: number;
  openingStock?: number;
  reorderLevel?: number;
  warehouseId?: string;
  warehouseName?: string;
  damagedQuantity?: number;
  engineNumber?: string;
  chassisNumber?: string;
  registrationNumber?: string;
  image?: string;
  description?: string;
  serials?: SerialUnit[];
}

export interface Warehouse {
  id: string;
  orgId?: string;
  name: string;
  code: string;
  city: string;
  address?: string;
  managerName?: string;
  isDefault?: boolean;
  active: boolean;
}

export interface StockTransfer {
  id: string;
  orgId?: string;
  createdByUid?: string;
  transferNumber: string;
  date: string;
  productId: string;
  productName: string;
  quantity: number;
  fromWarehouseId: string;
  fromWarehouseName: string;
  toWarehouseId: string;
  toWarehouseName: string;
  serialNumbers?: string[];
  notes?: string;
  transferredBy: string;
}

export interface StockAdjustmentRecord {
  id: string;
  orgId?: string;
  createdByUid?: string;
  date: string;
  productId: string;
  productName: string;
  adjustmentQty: number;
  previousQty: number;
  newQty: number;
  adjustmentType: 'Adjustment' | 'Damaged' | 'Opening' | 'CountCorrection';
  reason: string;
  adjustedBy: string;
}

export interface PurchaseUnitDetail {
  serialNumber?: string;
  engineNumber?: string;
  chassisNumber?: string;
  registrationNumber?: string;
}

export interface PurchaseItem {
  productId: string;
  productName: string;
  brand: string;
  modelNumber: string;
  quantity: number;
  purchasePrice: number;
  total: number;
  serialNumbers?: string[];
  unitDetails?: PurchaseUnitDetail[];
}

export interface PurchaseInvoice {
  id: string;
  invoiceNumber: string;
  supplierId: string;
  supplierName: string;
  supplierPhone?: string;
  supplierAddress?: string;
  date: string;
  items: PurchaseItem[];
  subTotal: number;
  discount: number;
  tax: number;
  freightCharges: number;
  grandTotal: number;
  paidAmount: number;
  remainingBalance: number;
  paymentMethod: 'Cash' | 'Bank Transfer' | 'Cheque' | 'Credit';
  status: 'Received' | 'Returned' | 'Draft';
  notes?: string;
  createdBy: string;
}

export interface SaleItem {
  productId: string;
  productName: string;
  brand: string;
  modelNumber: string;
  quantity: number;
  unitPrice: number;
  costPrice: number;
  discount: number;
  total: number;
  selectedSerial?: string;
  engineNumber?: string;
  chassisNumber?: string;
  registrationNumber?: string;
}

export interface SalesInvoice {
  id: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerCnic?: string;
  customerAddress?: string;
  saleType: 'Cash' | 'Credit' | 'Wholesale' | 'Installment';
  date: string;
  items: SaleItem[];
  subTotal: number;
  discount: number;
  tax: number;
  grandTotal: number;
  paidAmount: number;
  changeAmount: number;
  remainingBalance: number;
  paymentMethod: 'Cash' | 'Bank Transfer' | 'Card' | 'Cheque' | 'Split';
  status: 'Completed' | 'Returned' | 'Cancelled';
  salesPerson: string;
  notes?: string;
  installmentAccountId?: string;
}

export interface SalesReturnItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  total: number;
  serialNumber?: string;
  reason: string;
}

export interface SalesReturn {
  id: string;
  returnNumber: string;
  originalInvoiceNo: string;
  customerId: string;
  customerName: string;
  date: string;
  items: SalesReturnItem[];
  grandTotal: number;
  refundMethod: 'Cash' | 'Credit Note' | 'Bank';
  remarks?: string;
  processedBy: string;
}

export interface PurchaseReturnItem {
  productId: string;
  productName: string;
  quantity: number;
  purchasePrice: number;
  total: number;
  serialNumber?: string;
  reason: string;
}

export interface PurchaseReturn {
  id: string;
  returnNumber: string;
  originalPurchaseNo: string;
  supplierId: string;
  supplierName: string;
  date: string;
  items: PurchaseReturnItem[];
  grandTotal: number;
  refundMethod: 'Deduct Payable' | 'Cash Refund' | 'Bank Refund';
  remarks?: string;
  processedBy: string;
}

export interface InstallmentScheduleItem {
  installmentNumber: number;
  dueDate: string;
  principalAmount: number;
  markupAmount: number;
  totalDue: number;
  paidAmount: number;
  remainingAmount: number;
  paidDate?: string;
  status: 'Paid' | 'Partially Paid' | 'Due' | 'Overdue' | 'Upcoming';
  receiptNo?: string;
}

export interface InstallmentItem {
  productId: string;
  productName: string;
  modelNumber?: string;
  quantity: number;
  unitPrice: number;
  costPrice?: number;
  total: number;
  selectedSerial?: string;
  engineNumber?: string;
  chassisNumber?: string;
  registrationNumber?: string;
}

export interface InstallmentAccount {
  id: string;
  accountNumber: string;
  customerId: string;
  customerName: string;
  customerFatherName?: string;
  customerPhone: string;
  customerCnic: string;
  customerAddress: string;
  customerPhoto?: string;
  productId: string;
  productName: string;
  productModel: string;
  productSerial?: string;
  engineNumber?: string;
  chassisNumber?: string;
  registrationNumber?: string;
  items?: InstallmentItem[];
  stockDeducted?: boolean;
  salesInvoiceNo: string;
  cashPrice: number;
  installmentPrice?: number;
  downPayment: number;
  financedAmount: number;
  markupPercentage: number;
  markupAmount: number;
  totalFinancedPayable: number;
  totalPayableWithDown: number;
  durationMonths: number;
  monthlyInstallment: number;
  startDate: string;
  firstDueDate: string;
  guarantor1Name?: string;
  guarantor1FatherName?: string;
  guarantor1Phone?: string;
  guarantor1Cnic?: string;
  guarantor1Relation?: string;
  guarantor1Address?: string;
  guarantor2Name?: string;
  guarantor2FatherName?: string;
  guarantor2Phone?: string;
  guarantor2Cnic?: string;
  guarantor2Relation?: string;
  guarantor2Address?: string;
  locationSector?: string;
  subArea?: string;
  mobile2?: string;
  profession?: string;
  referenceName?: string;
  slipNo?: string;
  commitmentDate?: string;
  rescheduleHistory?: {
    date: string;
    reason: string;
    previousMonthly: number;
    newMonthly: number;
    previousTenure: number;
    newTenure: number;
    by: string;
  }[];
  recoveryOfficerId: string;
  recoveryOfficerName: string;
  totalReceived: number;
  remainingBalance: number;
  status: 'Active' | 'Completed' | 'Overdue' | 'Defaulted' | 'Closed Early';
  schedule: InstallmentScheduleItem[];
  notes?: string;
  updatedAt?: string;
}

export interface InstallmentCommitment {
  id: string;
  orgId?: string;
  createdByUid?: string;
  installmentAccountId: string;
  accountNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  commitmentDate: string;
  promisedAmount: number;
  status: 'Pending' | 'Fulfilled' | 'Broken';
  officerName: string;
  remarks?: string;
  createdAt: string;
}

export interface InstallmentReceipt {
  id: string;
  receiptNumber: string;
  installmentAccountId: string;
  customerName: string;
  date: string;
  amountReceived: number;
  paymentMethod: 'Cash' | 'Bank' | 'Cheque';
  receivedBy: string;
  remarks?: string;
  allocatedToInstallments: number[];
}

export interface VoucherEntry {
  accountId: string;
  accountName: string;
  debit: number;
  credit: number;
  narration?: string;
}

export interface Voucher {
  id: string;
  orgId?: string;
  createdByUid?: string;
  voucherNumber: string;
  voucherType: 'Payment Voucher' | 'Receive Voucher' | 'Journal Voucher' | 'Contra Voucher';
  date: string;
  partyType?: 'Customer' | 'Supplier' | 'Employee' | 'Expense' | 'Other';
  partyId?: string;
  partyName?: string;
  amount: number;
  paymentMethod?: 'Cash' | 'Bank' | 'Cheque';
  entries: VoucherEntry[]; // Double entry rows
  narration: string;
  createdBy: string;
  status: 'Posted' | 'Cancelled';
  sourceRef?: string;
  reversedByVoucherId?: string;
}

export interface LedgerEntry {
  id: string;
  date: string;
  voucherNo: string;
  voucherType: string;
  description: string;
  debit: number;
  credit: number;
  balance: number;
  partyId?: string;
  partyType?: 'Customer' | 'Supplier' | 'Account';
}

export interface AccountHead {
  id: string;
  code: string;
  name: string;
  category: 'Asset' | 'Liability' | 'Equity' | 'Income' | 'Expense';
  subCategory: string;
  currentBalance: number;
}

export interface ChequeRecord {
  id: string;
  chequeNumber: string;
  type: 'Received' | 'Issued';
  bankName: string;
  bankAccountId?: string;
  partyId?: string;
  partyType?: 'Customer' | 'Supplier';
  partyName: string;
  amount: number;
  issueDate: string;
  chequeDate: string;
  clearanceDate?: string;
  status: 'Pending' | 'Deposited' | 'Cleared' | 'Bounced' | 'Cancelled';
  reconciled?: boolean;
  reconciledDate?: string;
  remarks?: string;
}

export interface Target {
  id: string;
  targetType: 'Sales' | 'Recovery';
  period: 'Daily' | 'Monthly';
  monthYear: string; // e.g. 2026-11
  targetAmount: number;
  achievedAmount: number;
  assignedTo: string; // Employee or 'Showroom'
  status: 'In Progress' | 'Achieved' | 'Missed';
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  module: string;
  action: string;
  details: string;
  recordId?: string;
}

export interface ShowroomSettings {
  showroomName: string;
  ownerName: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  city: string;
  currency: string;
  currencySymbol: string;
  ntn: string;
  strn: string;
  invoicePrefix: string;
  purchasePrefix: string;
  receiptPrefix: string;
  defaultTaxRate: number;
  defaultMarkupRate: number;
  printFormat: 'A4' | 'Thermal';
  invoiceFooterNote: string;
}

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type TaskStatus = 'Pending' | 'In Progress' | 'Completed' | 'Deferred';

export interface StaffTask {
  id: string;
  title: string;
  description?: string;
  assignedTo: string; // Employee name or ID
  assignedBy: string;
  priority: TaskPriority;
  status: TaskStatus;
  category: 'Showroom Floor' | 'Stock & Warehouse' | 'Recovery & Calls' | 'Accounts & Banking' | 'Customer Support' | 'General';
  dueDate: string;
  completedAt?: string;
  createdAt: string;
  progressPercent: number; // 0 to 100
  notes?: string;
}

export interface CashBankBookRow {
  id: string;
  date: string;
  voucherNo: string;
  voucherType: string;
  accountId: string;
  accountName: string;
  partyName: string;
  narration: string;
  receiptDebit: number;
  paymentCredit: number;
  runningBalance: number;
}

export interface GeneralLedgerRow {
  id: string;
  date: string;
  voucherNo: string;
  voucherType: string;
  accountId: string;
  accountCode: string;
  accountName: string;
  partyName: string;
  narration: string;
  debit: number;
  credit: number;
  runningBalance: number;
}

export interface BalanceSheetSectionRow {
  id: string;
  code: string;
  name: string;
  subCategory: string;
  balance: number;
}

export interface BalanceSheetReport {
  assets: BalanceSheetSectionRow[];
  liabilities: BalanceSheetSectionRow[];
  equity: BalanceSheetSectionRow[];
  netIncome: number;
  assetsTotal: number;
  liabilitiesTotal: number;
  equityTotal: number;
  liabilitiesAndEquityTotal: number;
  isBalanced: boolean;
}

export interface CashFlowReport {
  operatingInflows: number;
  operatingOutflows: number;
  netOperatingCashFlow: number;
  investingCashFlow: number;
  financingCashFlow: number;
  netCashChange: number;
  endingCashAndBank: number;
}

export type FormSubmissionType = 'Sale Invoice' | 'Wholesale' | 'Installment';
export type FormCompletionStatus = 'Complete' | 'Partial';

export interface FormSubmissionRecord {
  id: string;
  orgId?: string;
  createdByUid?: string;
  formType: FormSubmissionType;
  refNumber: string;
  date: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  submittedAt: string; // ISO timestamp
  updatedAt?: string;
  completionStatus: FormCompletionStatus;
  missingFields: string[];
  customerName: string;
  customerPhone?: string;
  productSummary: string;
  itemCount: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  paymentMethod?: string;
  notes?: string;
  linkedRecordId?: string;
  createdBy: string;
  rawPayload?: Record<string, any>;
}

export type DashboardActivityCategory =
  | 'Sales & Wholesale'
  | 'Purchases & Vendors'
  | 'Installments & Recovery'
  | 'Cash & Expenses'
  | 'Catalog & Stock'
  | 'System & Other';

export interface DashboardActivityItem {
  id: string;
  date: string; // YYYY-MM-DD
  timestamp: string; // sortable YYYY-MM-DD HH:mm:ss or ISO
  monthKey: string; // YYYY-MM
  category: DashboardActivityCategory;
  badgeLabel: string;
  targetModule: string;
  refNumber: string;
  title: string;
  partyOrItem: string;
  details: string;
  amount: number;
  direction: 'in' | 'out' | 'neutral';
  actor: string;
}

export interface MonthlyDashboardDigest {
  monthKey: string;
  summary: {
    cashSalesCount: number;
    cashSalesTotal: number;
    cashSalesPaid: number;
    wholesaleCount: number;
    wholesaleTotal: number;
    wholesalePaid: number;
    wholesaleCredit: number;
    salesReturnsCount: number;
    salesReturnsTotal: number;
    purchasesCount: number;
    purchasesTotal: number;
    purchasesPaid: number;
    purchasesCredit: number;
    purchaseReturnsCount: number;
    purchaseReturnsTotal: number;
    installmentsCreatedCount: number;
    installmentsTotalValue: number;
    installmentsDownPayment: number;
    installmentRecoveryCount: number;
    installmentRecoveryTotal: number;
    khataWasooliCount: number;
    khataWasooliTotal: number;
    vendorPaymentsCount: number;
    vendorPaymentsTotal: number;
    dailyExpensesCount: number;
    dailyExpensesTotal: number;
    catalogChangesCount: number;
    stockMovementsCount: number;
    formsCount: number;
    partialFormsCount: number;
    completeFormsCount: number;
    totalEventsCount: number;
  };
  activities: DashboardActivityItem[];
}

export interface DailyDashboardTrendPoint {
  date: string; // YYYY-MM-DD
  dayLabel: string; // e.g. Dec 16
  shortDay: string; // e.g. 16
  dailySales: number;
  cashSales: number;
  wholesaleSales: number;
  installmentCollections: number;
  installmentQist: number;
  installmentDownPayments: number;
  salesCount: number;
  collectionsCount: number;
}

export interface InstallmentAgingBucketItem {
  accountId: string;
  accountNumber: string;
  customerName: string;
  customerPhone: string;
  productName: string;
  installmentNumber: number;
  dueDate: string;
  amount: number;
  bucket: 'overdue' | 'dueToday' | 'upcoming';
  daysDelta: number; // positive = days overdue or days until due
}

export interface InstallmentAgingBreakdown {
  asOfDate: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM or 'all'
  activeAccountsCount: number;
  overdue: {
    count: number;
    accountsCount: number;
    amount: number;
    items: InstallmentAgingBucketItem[];
  };
  dueToday: {
    count: number;
    accountsCount: number;
    amount: number;
    items: InstallmentAgingBucketItem[];
  };
  upcoming: {
    count: number;
    accountsCount: number;
    amount: number;
    items: InstallmentAgingBucketItem[];
  };
  collectedThisMonth: number;
  collectedThisMonthCount: number;
  totalScheduledPending: number;
  allItems: InstallmentAgingBucketItem[];
}

export interface MonthlyCycleSummaryReport {
  mode: 'rolling30' | 'month' | 'all';
  monthKey: string;
  periodLabel: string;
  startDate: string;
  endDate: string;
  salesCount: number;
  cashSalesTotal: number;
  wholesaleSalesTotal: number;
  grossSalesTotal: number;
  salesReturnsTotal: number;
  netSalesTotal: number;
  paidOnSalesTotal: number;
  cogsTotal: number;
  grossProfit: number;
  purchasesCount: number;
  purchasesTotal: number;
  purchaseReturnsTotal: number;
  netPurchasesTotal: number;
  dailyExpensesCount: number;
  dailyExpensesTotal: number;
  otherExpensesTotal: number;
  operatingExpensesTotal: number;
  totalExpenses: number; // COGS + operatingExpensesTotal
  netProfit: number; // grossProfit - operatingExpensesTotal
  netMarginPct: number;
  recoveriesIn: number;
  vendorPaymentsOut: number;
  collectionRatePct: number;
}


