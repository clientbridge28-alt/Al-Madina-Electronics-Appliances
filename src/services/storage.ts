import {
  Customer, Supplier, Employee, AttendanceRecord, VisitorRecord,
  Product, PurchaseInvoice, SalesInvoice, InstallmentAccount,
  Voucher, LedgerEntry, AccountHead, ChequeRecord, Target, AuditLog,
  ShowroomSettings, User, UserRole, SerialUnit, StaffTask, TaskStatus,
  SalesReturn, PurchaseReturn, Warehouse, StockTransfer, StockAdjustmentRecord,
  InstallmentCommitment, CashBankBookRow, GeneralLedgerRow, BalanceSheetReport,
  CashFlowReport, BalanceSheetSectionRow, MasterDirectoryType, FormSubmissionRecord, FormSubmissionType,
  DashboardActivityCategory, DashboardActivityItem, MonthlyDashboardDigest, DailyDashboardTrendPoint,
  InstallmentAgingBucketItem, InstallmentAgingBreakdown, MonthlyCycleSummaryReport,
} from '../types/erp';
import {
  ORG_ID,
  getDefaultPermissionsForRole,
  type AdminLoginAudit,
  type BackupRecord,
  type RoleTemplate,
  type SecurityEvent,
  type UserSession,
} from '../types/rbac';
import {
  initialSettings, initialUsers, initialCustomers, initialSuppliers,
  initialEmployees, initialAttendance, initialVisitors, initialProducts,
  initialPurchases, initialSales, initialInstallments, initialChartOfAccounts,
  initialVouchers, initialCheques, initialTargets, initialAuditLogs, initialTasks,
} from './mockData';
import {
  ACCOUNT_IDS,
  applyVoucherToAccounts,
  buildChequeBounceVoucher,
  buildChequeClearanceVoucher,
  buildCustomerWasooliVoucher,
  buildDailyExpenseVoucher,
  buildEmployeeLedgerVoucher,
  buildInstallmentCreationVoucher,
  buildInstallmentReceiptVoucher,
  buildPurchaseReturnVoucher,
  buildPurchaseVoucher,
  buildReversalVoucher,
  buildSalesReturnVoucher,
  buildSalesVoucher,
  roundMoney,
  sumVoucherSides,
} from './accounting';
import {
  commitCloudBatch,
  deleteCloudDoc,
  persistCloudDoc,
  sanitizeDocId,
  seedInitialCloudDefaultsIfNeeded,
  type BatchWriteOp,
  type CloudCollectionName,
} from './firestoreSync';
import {
  deleteErpStateOnServer,
  deleteFormSubmissionOnServer,
  fetchErpStateFromServer,
  fetchFormSubmissionsFromServer,
  idbClearErpStateSnapshot,
  idbDeleteFormSubmission,
  idbGetAllFormSubmissions,
  idbLoadErpStateSnapshot,
  idbSaveErpStateSnapshot,
  idbSaveFormSubmission,
  postErpStateToServer,
  postFormSubmissionToServer,
  type PersistedErpEnvelope,
} from './formPersistence';
import {
  PROVIDED_DWR_BACKUP_DUMP,
  PROVIDED_DWR_COMPLETE_DUMP,
  PROVIDED_DWR_TRAIL_BAL_PARTIES,
  PROVIDED_DWR_STOCK_ITEMS,
  PROVIDED_DWR_DEALER_RECEIPTS,
  PROVIDED_DWR_PURCHASE_RECORDS,
  PROVIDED_DWR_TARGETS,
  PROVIDED_DWR_CHEQUES,
  PROVIDED_DWR_SALE_RETURNS,
  PROVIDED_DWR_EXTENDED_SUMMARY,
  PROVIDED_DWR_REC_DEALER_NAMES,
  PROVIDED_DWR_CASH_INVOICES,
  PROVIDED_DWR_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH4_SUMMARY,
  PROVIDED_DWR_CASH_DTL_LINES,
  PROVIDED_DWR_BATCH5_FORMS,
  PROVIDED_DWR_BATCH5_SLIPS,
  PROVIDED_DWR_BATCH5_DEBITS,
  PROVIDED_DWR_BATCH5_PUR_MST,
  PROVIDED_DWR_BATCH5_PUR_DTL,
  PROVIDED_DWR_BRANCHES,
  PROVIDED_DWR_APP_FORMS,
  PROVIDED_DWR_BATCH5_SUMMARY,
  PROVIDED_DWR_BATCH6_CASH_INVOICES,
  PROVIDED_DWR_BATCH6_CASH_DTL_LINES,
  PROVIDED_DWR_BATCH6_SUMMARY,
  PROVIDED_DWR_BATCH7_FORMS,
  PROVIDED_DWR_BATCH7_SLIPS,
  PROVIDED_DWR_BATCH7_DEBITS,
  PROVIDED_DWR_BATCH7_SUMMARY,
  PROVIDED_DWR_BATCH8_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH8_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH8_SUMMARY,
  PROVIDED_DWR_BATCH9_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH9_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH9_SUMMARY,
  PROVIDED_DWR_BATCH10_CASH_DTL_LINES,
  PROVIDED_DWR_BATCH10_SUMMARY,
  PROVIDED_DWR_BATCH11_CASH_INVOICES,
  PROVIDED_DWR_BATCH11_CASH_OLD_ITEMS,
  PROVIDED_DWR_BATCH11_CHEQUES,
  PROVIDED_DWR_BATCH11_CHQ_INSTALLMENTS,
  PROVIDED_DWR_BATCH11_COMPANY_INFO,
  PROVIDED_DWR_BATCH11_DEALERS,
  PROVIDED_DWR_BATCH11_DEALERS_OLD,
  PROVIDED_DWR_BATCH11_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH11_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH11_SUMMARY,
  PROVIDED_DWR_BATCH12_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH12_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH12_SUMMARY,
  PROVIDED_DWR_BATCH13_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH13_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH13_SUMMARY,
  PROVIDED_DWR_BATCH14_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH14_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH14_SUMMARY,
  PROVIDED_DWR_BATCH15_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH15_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH15_SUMMARY,
  PROVIDED_DWR_BATCH16_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH16_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH16_SUMMARY,
  PROVIDED_DWR_BATCH17_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH17_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH17_SUMMARY,
  PROVIDED_DWR_BATCH18_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH18_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH18_SUMMARY,
  PROVIDED_DWR_BATCH19_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH19_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH19_SUMMARY,
  PROVIDED_DWR_BATCH20_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH20_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH20_SUMMARY,
  PROVIDED_DWR_BATCH21_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH21_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH21_SUMMARY,
  PROVIDED_DWR_BATCH22_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH22_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH22_SUMMARY,
  PROVIDED_DWR_BATCH23_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH23_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH23_SUMMARY,
  PROVIDED_DWR_BATCH24_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH24_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH24_SUMMARY,
  PROVIDED_DWR_BATCH25_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH25_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH25_SUMMARY,
  PROVIDED_DWR_BATCH26_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH26_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH26_SUMMARY,
  PROVIDED_DWR_BATCH27_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH27_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH27_SUMMARY,
  PROVIDED_DWR_BATCH28_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH28_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH28_SUMMARY,
  PROVIDED_DWR_BATCH29_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH29_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH29_SUMMARY,
  PROVIDED_DWR_BATCH30_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH30_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH30_SUMMARY,
  fetchOracleMigrationFromServer,
  idbLoadOracleMigrationSnapshot,
  idbSaveOracleMigrationSnapshot,
  parseOracleDumpContent,
  postOracleMigrationToServer,
  type OracleMigrationSnapshot,
  type ParsedOracleDump,
} from './oracleDumpMigration';
import { fetchDwrVaultBootstrap, enrichSlipAcNosFromVault } from './dwrFullDumpSummary';

const LEGACY_DEMO_DB_KEY = 'electro_erp_demo_db_v2';
const LEGACY_DEMO_MODE_KEY = 'electro_erp_demo_mode_v1';
const LEGACY_BACKUP_RECORDS_KEY = 'electro_erp_backup_records_v1';

// Ensure any legacy demo or backup data cannot persist in localStorage or sessionStorage
try {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(LEGACY_DEMO_MODE_KEY);
    localStorage.removeItem(LEGACY_DEMO_DB_KEY);
    localStorage.removeItem(LEGACY_BACKUP_RECORDS_KEY);
  }
  if (typeof sessionStorage !== 'undefined') {
    sessionStorage.removeItem(LEGACY_DEMO_MODE_KEY);
    sessionStorage.removeItem(LEGACY_DEMO_DB_KEY);
  }
} catch {
  // Ignore storage access restrictions
}

export interface ErpDatabase {
  settings: ShowroomSettings;
  users: User[];
  customers: Customer[];
  suppliers: Supplier[];
  employees: Employee[];
  attendance: AttendanceRecord[];
  visitors: VisitorRecord[];
  products: Product[];
  warehouses: Warehouse[];
  stockTransfers: StockTransfer[];
  stockAdjustments: StockAdjustmentRecord[];
  purchases: PurchaseInvoice[];
  sales: SalesInvoice[];
  salesReturns: SalesReturn[];
  purchaseReturns: PurchaseReturn[];
  installments: InstallmentAccount[];
  installmentCommitments: InstallmentCommitment[];
  accounts: AccountHead[];
  vouchers: Voucher[];
  cheques: ChequeRecord[];
  targets: Target[];
  auditLogs: AuditLog[];
  tasks: StaffTask[];
  backups: BackupRecord[];
  roles: RoleTemplate[];
  sessions: UserSession[];
  securityEvents: SecurityEvent[];
  adminLoginAudits: AdminLoginAudit[];
  formSubmissions: FormSubmissionRecord[];
}

export interface StockLedgerRow {
  id: string;
  date: string;
  refNo: string;
  type:
    | 'Opening Balance'
    | 'Purchase In'
    | 'Sale Out'
    | 'Installment Out'
    | 'Sales Return In'
    | 'Purchase Return Out'
    | 'Adjustment'
    | 'Damaged Out'
    | 'Transfer Out'
    | 'Transfer In';
  party: string;
  qtyIn: number;
  qtyOut: number;
  runningQty: number;
  unitRate: number;
  serial?: string;
}

let dbCache: ErpDatabase | null = null;
let cloudActiveUid: string | null = null;
let cloudActiveUser: User | null = null;
let cloudInitializedFlags = {
  settings: false,
  settingsReceived: false,
  accounts: false,
  accountsReceived: false,
  seededCheckDone: false,
};
let lastCloudSyncError: string | null = null;
let oracleMigrationSnapshot: OracleMigrationSnapshot | null = null;
let legacySaleOutNextSeq = 0;
const listeners = new Set<() => void>();

export function getLastCloudSyncError(): string | null {
  return lastCloudSyncError;
}

export function clearLastCloudSyncError(): void {
  if (lastCloudSyncError !== null) {
    lastCloudSyncError = null;
    notifySubscribers();
  }
}

function setCloudSyncError(message: string): void {
  lastCloudSyncError = message;
  notifySubscribers();
}

function notifySubscribers() {
  listeners.forEach(cb => {
    try {
      cb();
    } catch (e) {
      console.error('Storage subscriber error:', e);
    }
  });
}

export function subscribeToDatabase(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function buildEmptyProductionDatabase(): ErpDatabase {
  return {
    settings: { ...initialSettings },
    users: [],
    customers: [],
    suppliers: [],
    employees: [],
    attendance: [],
    visitors: [],
    products: [],
    warehouses: [],
    stockTransfers: [],
    stockAdjustments: [],
    purchases: [],
    sales: [],
    salesReturns: [],
    purchaseReturns: [],
    installments: [],
    installmentCommitments: [],
    accounts: initialChartOfAccounts.map(a => ({ ...a, currentBalance: 0 })),
    vouchers: [],
    cheques: [],
    targets: [],
    auditLogs: [],
    tasks: [],
    backups: [],
    roles: [],
    sessions: [],
    securityEvents: [],
    adminLoginAudits: [],
    formSubmissions: [],
  };
}

export function isDemoMode(): boolean {
  return false;
}

export function isCloudConnected(): boolean {
  return Boolean(cloudActiveUid);
}

export function clearToProductionEmpty(): void {
  dbCache = buildEmptyProductionDatabase();
  oracleMigrationSnapshot = null;
  legacySaleOutNextSeq = 0;
  notifySubscribers();
}

export function setCloudSessionUser(user: User | null): void {
  const prevUid = cloudActiveUid;
  const nextUid = user ? (user.uid || user.id) : null;
  cloudActiveUser = user;
  cloudActiveUid = nextUid;
  lastCloudSyncError = null;
  if (user && prevUid !== nextUid) {
    cloudInitializedFlags = {
      settings: false,
      settingsReceived: false,
      accounts: false,
      accountsReceived: false,
      seededCheckDone: false,
    };
    dbCache = buildEmptyProductionDatabase();
  }
  notifySubscribers();
}

export function updateCloudSessionUser(user: User): void {
  cloudActiveUser = user;
  cloudActiveUid = user.uid || user.id;
  notifySubscribers();
}

export function clearCloudSession(): void {
  cloudActiveUser = null;
  cloudActiveUid = null;
  lastCloudSyncError = null;
  cloudInitializedFlags = {
    settings: false,
    settingsReceived: false,
    accounts: false,
    accountsReceived: false,
    seededCheckDone: false,
  };
  dbCache = buildEmptyProductionDatabase();
  notifySubscribers();
}

export function applyCloudCollectionSnapshot(colName: CloudCollectionName, docs: any[]): void {
  const db = getDatabase();
  if (colName === 'settings') {
    cloudInitializedFlags.settingsReceived = true;
    const main = docs.find(d => d.id === 'main') || docs[0];
    if (main) {
      const { id: _omitSettingsId, ...cleanMain } = main as Record<string, any>;
      db.settings = { ...initialSettings, ...cleanMain };
      cloudInitializedFlags.settings = true;
    } else {
      cloudInitializedFlags.settings = false;
    }
  } else if (colName === 'accounts') {
    cloudInitializedFlags.accountsReceived = true;
    if (docs.length > 0) {
      const sorted = [...docs].sort((a, b) => String(a.code).localeCompare(String(b.code)));
      for (const fallbackId of [ACCOUNT_IDS.DAILY_EXPENSES, ACCOUNT_IDS.EMPLOYEE_ADVANCES]) {
        if (!sorted.some(a => a.id === fallbackId)) {
          const defaultAcc = initialChartOfAccounts.find(a => a.id === fallbackId);
          if (defaultAcc) {
            sorted.push({ ...defaultAcc, currentBalance: 0 });
          }
        }
      }
      sorted.sort((a, b) => String(a.code).localeCompare(String(b.code)));
      db.accounts = sorted;
      cloudInitializedFlags.accounts = true;
    } else {
      cloudInitializedFlags.accounts = false;
    }
  } else if (colName in db) {
    (db as any)[colName] = docs;
  }

  // Bootstrap initial empty chart of accounts & showroom settings in Firestore only after BOTH snapshots arrive
  if (
    !cloudInitializedFlags.seededCheckDone &&
    cloudActiveUser?.role === 'Owner' &&
    cloudInitializedFlags.settingsReceived &&
    cloudInitializedFlags.accountsReceived
  ) {
    cloudInitializedFlags.seededCheckDone = true;
    if (!cloudInitializedFlags.settings || !cloudInitializedFlags.accounts) {
      seedInitialCloudDefaultsIfNeeded(
        db.settings,
        initialChartOfAccounts.map(a => ({ ...a, currentBalance: 0 })),
        cloudInitializedFlags.settings ? 1 : 0,
        cloudInitializedFlags.accounts ? db.accounts.length : 0
      ).catch(err => console.warn('Initial cloud defaults seed deferred:', err));
    }
  }

  notifySubscribers();
}

let durableSaveTimer: ReturnType<typeof setTimeout> | null = null;
let erpHydrationPromise: Promise<void> | null = null;

function isLiveCloudAuthoritative(): boolean {
  return cloudInitializedFlags.settingsReceived || cloudInitializedFlags.accountsReceived;
}

function scheduleDurableErpSave(db: ErpDatabase): void {
  if (typeof window === 'undefined') return;
  if (isLiveCloudAuthoritative()) return;
  if (durableSaveTimer) {
    clearTimeout(durableSaveTimer);
  }
  durableSaveTimer = setTimeout(() => {
    durableSaveTimer = null;
    if (isLiveCloudAuthoritative()) return;
    const envelope: PersistedErpEnvelope = {
      version: 1,
      updatedAt: new Date().toISOString(),
      data: {
        settings: db.settings,
        customers: db.customers,
        suppliers: db.suppliers,
        employees: db.employees,
        attendance: db.attendance,
        visitors: db.visitors,
        products: db.products,
        warehouses: db.warehouses,
        stockTransfers: db.stockTransfers,
        stockAdjustments: db.stockAdjustments,
        purchases: db.purchases,
        sales: db.sales,
        salesReturns: db.salesReturns,
        purchaseReturns: db.purchaseReturns,
        installments: db.installments,
        installmentCommitments: db.installmentCommitments,
        accounts: db.accounts,
        vouchers: db.vouchers,
        cheques: db.cheques,
        targets: db.targets,
        auditLogs: db.auditLogs,
        tasks: db.tasks,
        backups: db.backups,
        formSubmissions: db.formSubmissions,
      },
    };
    void idbSaveErpStateSnapshot(envelope);
    void postErpStateToServer(envelope);
  }, 150);
}

export async function hydrateErpDatabaseFromStorage(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (isLiveCloudAuthoritative()) return;
  if (erpHydrationPromise) return erpHydrationPromise;

  erpHydrationPromise = (async () => {
    const [idbEnv, serverEnv] = await Promise.all([
      idbLoadErpStateSnapshot().catch(() => null),
      fetchErpStateFromServer().catch(() => null),
    ]);
    if (isLiveCloudAuthoritative()) return;

    const candidates = [idbEnv, serverEnv].filter((x): x is PersistedErpEnvelope => Boolean(x && x.data));
    if (candidates.length === 0) return;

    candidates.sort((a, b) => (Date.parse(b.updatedAt || '') || 0) - (Date.parse(a.updatedAt || '') || 0));
    const chosen = candidates[0].data;
    const db = getDatabase();

    const arrayKeys: (keyof ErpDatabase)[] = [
      'customers', 'suppliers', 'employees', 'attendance', 'visitors',
      'products', 'warehouses', 'stockTransfers', 'stockAdjustments',
      'purchases', 'purchaseReturns', 'sales', 'salesReturns',
      'installments', 'installmentCommitments', 'vouchers', 'cheques',
      'targets', 'tasks', 'auditLogs', 'backups', 'formSubmissions',
    ];

    let changed = false;
    for (const key of arrayKeys) {
      const incoming = Array.isArray(chosen[key]) ? chosen[key] : [];
      if (incoming.length === 0) continue;
      const current: any[] = Array.isArray((db as any)[key]) ? [...(db as any)[key]] : [];
      const byId = new Map<string, any>();
      for (const item of incoming) {
        if (item?.id) byId.set(String(item.id), item);
      }
      for (const item of current) {
        if (item?.id) byId.set(String(item.id), item);
      }
      (db as any)[key] = Array.from(byId.values());
      changed = true;
    }

    if (Array.isArray(chosen.accounts) && chosen.accounts.length > 0) {
      const hasInMemoryBalance = db.accounts.some(a => Math.abs(a.currentBalance) > 0.001);
      if (!hasInMemoryBalance) {
        const mergedAccs = [...chosen.accounts];
        for (const defAcc of initialChartOfAccounts) {
          if (!mergedAccs.some((a: any) => a.id === defAcc.id)) {
            mergedAccs.push({ ...defAcc, currentBalance: 0 });
          }
        }
        db.accounts = mergedAccs;
        changed = true;
      }
    }

    if (chosen.settings && typeof chosen.settings === 'object') {
      db.settings = { ...db.settings, ...chosen.settings };
      changed = true;
    }

    if (changed) {
      dbCache = db;
      notifySubscribers();
    }
  })().finally(() => {
    erpHydrationPromise = null;
  });

  return erpHydrationPromise;
}

function getDatabase(): ErpDatabase {
  if (dbCache) return dbCache;
  dbCache = buildEmptyProductionDatabase();
  return dbCache;
}

function saveDatabase(db: ErpDatabase): void {
  dbCache = db;
  scheduleDurableErpSave(db);
  notifySubscribers();
}

function getActorUid(): string {
  return cloudActiveUid || getActiveUser().uid || getActiveUser().id || 'system';
}

function persistBatchIfLive(ops: BatchWriteOp[]): void {
  if (!isCloudConnected()) return;
  commitCloudBatch(ops)
    .then(() => {
      if (lastCloudSyncError !== null) {
        clearLastCloudSyncError();
      }
    })
    .catch(err => {
      console.error('Cloud batch persistence error:', err);
      setCloudSyncError(err?.message || 'Cloud Firestore write rejected or offline. Changes were not confirmed in cloud.');
    });
}

// ---------------- AUTHENTICATION & USERS ----------------

const GUEST_USER: User = {
  id: 'guest',
  uid: 'guest',
  name: 'Guest Viewer',
  email: 'guest@preview.local',
  role: 'Cashier',
  phone: '',
  active: false,
  lastLogin: '',
};

export function getActiveUser(): User {
  return cloudActiveUser || GUEST_USER;
}

export function setActiveUser(user: User): void {
  cloudActiveUser = user;
  cloudActiveUid = user.uid || user.id;
  notifySubscribers();
}

export function getUsers(): User[] {
  return getDatabase().users;
}

export function getRoleTemplates(): RoleTemplate[] {
  return getDatabase().roles;
}

export function getUserSessions(): UserSession[] {
  return getDatabase().sessions;
}

export function getSecurityEvents(): SecurityEvent[] {
  return [...getDatabase().securityEvents].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getAdminLoginAudits(): AdminLoginAudit[] {
  return [...getDatabase().adminLoginAudits].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

// Legacy switchRole disabled — authentication is strictly handled by Firebase Auth
export function switchRole(_role: UserRole): User {
  throw new Error('Direct role switching is disabled. Sign in with Firebase Authentication.');
}

// ---------------- SETTINGS ----------------

export function getSettings(): ShowroomSettings {
  return getDatabase().settings;
}

export function saveSettings(settings: ShowroomSettings): void {
  const db = getDatabase();
  const { id: _omitSettingsId, ...cleanSettings } = (settings as ShowroomSettings & { id?: string });
  db.settings = cleanSettings;
  saveDatabase(db);
  if (isCloudConnected()) {
    persistCloudDoc('settings', 'main', {
      ...cleanSettings,
      orgId: ORG_ID,
      updatedAt: new Date().toISOString(),
    })
      .then(() => {
        if (lastCloudSyncError !== null) clearLastCloudSyncError();
      })
      .catch(err => {
        console.error(err);
        setCloudSyncError(err?.message || 'Could not save showroom settings to Cloud Firestore.');
      });
  }
  logAuditAction('Settings', 'Update Showroom Profile', `Updated showroom profile for ${cleanSettings.showroomName}`);
}

// ---------------- AUDIT LOGS ----------------

export function getAuditLogs(): AuditLog[] {
  return [...getDatabase().auditLogs].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

export function logAuditAction(module: string, action: string, details: string, recordId?: string): void {
  const user = getActiveUser();
  const db = getDatabase();
  const uid = getActorUid();
  const safeDetails = (details || action || 'Audit event').trim().slice(0, 990) || 'Audit event';
  const newLog: AuditLog & { orgId?: string } = {
    id: sanitizeDocId(`AUD-${Date.now()}-${Math.floor(Math.random() * 1000)}`),
    orgId: ORG_ID,
    timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
    userId: uid,
    userName: user.name || 'System User',
    userRole: user.role,
    module,
    action,
    details: safeDetails,
    recordId,
  };
  db.auditLogs.unshift(newLog);
  if (db.auditLogs.length > 1000) {
    db.auditLogs.pop();
  }
  saveDatabase(db);
  if (isCloudConnected()) {
    persistCloudDoc('auditLogs', newLog.id, newLog).catch(err => console.warn('Audit log cloud write skipped:', err));
  }
}

// ---------------- CUSTOMERS ----------------

export function getCustomers(): Customer[] {
  return getDatabase().customers;
}

export function getCustomerById(id: string): Customer | undefined {
  return getDatabase().customers.find(c => c.id === id);
}

export function saveCustomer(customer: Customer): void {
  const db = getDatabase();
  const uid = getActorUid();
  const payload = {
    ...customer,
    id: sanitizeDocId(customer.id),
    name: String(customer.name || '').trim().slice(0, 160) || 'Customer',
    phone: String(customer.phone || '').trim().slice(0, 40) || 'N/A',
    cnic: String(customer.cnic || '').trim().slice(0, 32),
    orgId: ORG_ID,
    createdByUid: (customer as any).createdByUid || uid,
    updatedAt: new Date().toISOString(),
  };
  const idx = db.customers.findIndex(c => c.id === payload.id);
  if (idx >= 0) {
    db.customers[idx] = payload;
    logAuditAction('Customers', 'Edit Customer', `Updated profile of customer: ${payload.name}`, payload.id);
  } else {
    db.customers.unshift(payload);
    logAuditAction('Customers', 'New Customer Registered', `Added new customer: ${payload.name} (CNIC: ${payload.cnic})`, payload.id);
  }
  saveDatabase(db);
  persistBatchIfLive([{ collection: 'customers', id: payload.id, data: payload }]);
}

export function deleteCustomer(customerId: string): void {
  const db = getDatabase();
  const safeId = sanitizeDocId(customerId);
  const target = db.customers.find(c => c.id === safeId);
  db.customers = db.customers.filter(c => c.id !== safeId);
  saveDatabase(db);
  if (isCloudConnected()) {
    deleteCloudDoc('customers', safeId).catch(err => {
      console.error('Cloud customer deletion error:', err);
      setCloudSyncError(err?.message || 'Could not delete customer in Cloud Firestore.');
    });
  }
  logAuditAction('Customers', 'Delete Customer', `Deleted customer record: ${target?.name || safeId}`, safeId);
}

// ---------------- SUPPLIERS ----------------

export function getSuppliers(): Supplier[] {
  return getDatabase().suppliers;
}

export function getSupplierById(id: string): Supplier | undefined {
  return getDatabase().suppliers.find(s => s.id === id);
}

export function saveSupplier(supplier: Supplier): void {
  const db = getDatabase();
  const uid = getActorUid();
  const payload = {
    ...supplier,
    id: sanitizeDocId(supplier.id),
    companyName: String(supplier.companyName || '').trim().slice(0, 180) || 'Vendor',
    contactPerson: String(supplier.contactPerson || supplier.companyName || '').trim().slice(0, 120),
    phone: String(supplier.phone || '').trim().slice(0, 40) || 'N/A',
    orgId: ORG_ID,
    createdByUid: (supplier as any).createdByUid || uid,
    updatedAt: new Date().toISOString(),
  };
  const idx = db.suppliers.findIndex(s => s.id === payload.id);
  if (idx >= 0) {
    db.suppliers[idx] = payload;
    logAuditAction('Suppliers', 'Edit Supplier', `Updated supplier profile: ${payload.companyName}`, payload.id);
  } else {
    db.suppliers.unshift(payload);
    logAuditAction('Suppliers', 'New Supplier Registered', `Added supplier: ${payload.companyName}`, payload.id);
  }
  saveDatabase(db);
  persistBatchIfLive([{ collection: 'suppliers', id: payload.id, data: payload }]);
}

export function ensureWholesaleCustomerFromSupplier(supplier: Supplier): Customer {
  const db = getDatabase();
  const vendCustId = sanitizeDocId(`CUST-VEND-${supplier.id}`);
  const suppPhoneDigits = String(supplier.phone || '').replace(/[^\d]/g, '');
  const existing = db.customers.find(
    c =>
      c.id === vendCustId ||
      c.name.trim().toLowerCase() === supplier.companyName.trim().toLowerCase() ||
      (suppPhoneDigits.length >= 7 &&
        String(c.phone || '').replace(/[^\d]/g, '') === suppPhoneDigits)
  );
  if (existing) return existing;

  const created: Customer = {
    id: vendCustId,
    name: supplier.companyName.slice(0, 160),
    phone: String(supplier.phone || '').trim() || 'N/A',
    whatsapp: supplier.whatsapp || supplier.phone || undefined,
    cnic: '',
    address: supplier.address || 'Wholesale Vendor',
    city: supplier.city || 'Lahore',
    openingBalance: 0,
    currentBalance: 0,
    creditLimit: 5000000,
    customerType: 'Wholesale',
    createdAt: new Date().toISOString().split('T')[0],
    notes: `Auto-linked Wholesale Khata for Vendor (${supplier.id})`,
  };
  saveCustomer(created);
  return created;
}

export function deleteSupplier(supplierId: string): void {
  const db = getDatabase();
  const safeId = sanitizeDocId(supplierId);
  const target = db.suppliers.find(s => s.id === safeId);
  db.suppliers = db.suppliers.filter(s => s.id !== safeId);
  saveDatabase(db);
  if (isCloudConnected()) {
    deleteCloudDoc('suppliers', safeId).catch(err => {
      console.error('Cloud supplier deletion error:', err);
      setCloudSyncError(err?.message || 'Could not delete supplier in Cloud Firestore.');
    });
  }
  logAuditAction('Suppliers', 'Delete Supplier', `Deleted supplier record: ${target?.companyName || safeId}`, safeId);
}

// ---------------- WHATSAPP LINK & MASTER DIRECTORY ----------------

export function formatPakistanWhatsAppUrl(phone?: string, message?: string): string {
  const raw = String(phone || '').replace(/[^\d]/g, '');
  let normalized = raw;
  if (normalized.startsWith('00')) {
    normalized = normalized.slice(2);
  }
  if (normalized.startsWith('0') && normalized.length >= 10) {
    normalized = `92${normalized.slice(1)}`;
  } else if (normalized.startsWith('3') && normalized.length === 10) {
    normalized = `92${normalized}`;
  }
  if (!normalized || normalized.length < 10) {
    return 'https://web.whatsapp.com/';
  }
  const base = `https://wa.me/${normalized}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

// ---------------- EMPLOYEES, MASTER DIRECTORY & ATTENDANCE ----------------

export function getEmployees(): Employee[] {
  return getDatabase().employees;
}

export function getMasterDirectory(type?: MasterDirectoryType): Employee[] {
  const list = getDatabase().employees || [];
  if (!type) return list;
  return list.filter(item => (item.directoryType || 'Employee') === type);
}

export function saveEmployee(employee: Employee): void {
  const db = getDatabase();
  const safeId = sanitizeDocId(employee.id || `DIR-${Date.now().toString().slice(-5)}`);
  const dirType: MasterDirectoryType = employee.directoryType || 'Employee';
  const payload: Employee & { orgId?: string } = {
    id: safeId,
    orgId: ORG_ID,
    name: String(employee.name || '').trim().slice(0, 120),
    phone: String(employee.phone || '').trim().slice(0, 40),
    cnic: String(employee.cnic || '').trim().slice(0, 32),
    designation: String(employee.designation || dirType).trim().slice(0, 80) || dirType,
    department: String(employee.department || dirType).trim().slice(0, 80) || dirType,
    joiningDate: String(employee.joiningDate || new Date().toISOString().split('T')[0]).slice(0, 64),
    salary: Math.max(0, Number(employee.salary) || 0),
    status: employee.status || 'Active',
    shift: String(employee.shift || (dirType === 'Employee' ? 'General (09:00 AM - 09:00 PM)' : 'Directory Contact')).trim().slice(0, 80),
    directoryType: dirType,
    updatedAt: new Date().toISOString(),
  };
  if (employee.fatherName?.trim()) payload.fatherName = employee.fatherName.trim().slice(0, 120);
  if (employee.address?.trim()) payload.address = employee.address.trim().slice(0, 300);
  if (employee.companyName?.trim()) payload.companyName = employee.companyName.trim().slice(0, 160);
  if (employee.city?.trim()) payload.city = employee.city.trim().slice(0, 80);
  if (employee.notes?.trim()) payload.notes = employee.notes.trim().slice(0, 400);

  const idx = db.employees.findIndex(e => e.id === payload.id);
  if (idx >= 0) {
    db.employees[idx] = payload;
    logAuditAction('Master Directory', 'Edit Directory Entry', `Updated ${dirType}: ${payload.name}`, payload.id);
  } else {
    db.employees.unshift(payload);
    logAuditAction('Master Directory', 'New Directory Entry', `Registered ${dirType}: ${payload.name} (${payload.designation})`, payload.id);
  }
  saveDatabase(db);
  persistBatchIfLive([{ collection: 'employees', id: payload.id, data: payload }]);
}

export function ensureSupplierFromDirectoryMember(member: Employee): Supplier {
  const db = getDatabase();
  const dirSupplierId = sanitizeDocId(`SUP-DIR-${member.id}`);
  const existing = db.suppliers.find(
    s =>
      s.id === dirSupplierId ||
      (member.phone && s.phone.replace(/[^\d]/g, '') === member.phone.replace(/[^\d]/g, '') && member.phone.replace(/[^\d]/g, '').length >= 7) ||
      s.companyName.toLowerCase() === (member.companyName || member.name).toLowerCase()
  );
  if (existing) return existing;

  const created: Supplier = {
    id: dirSupplierId,
    companyName: (member.companyName?.trim() || member.name).slice(0, 180),
    contactPerson: member.name.slice(0, 120),
    phone: member.phone || '0300-0000000',
    whatsapp: member.phone || '',
    address: member.address || 'Showroom Master Directory',
    city: member.city || 'Karachi',
    openingBalance: 0,
    currentBalance: 0,
    paymentTerms: `${member.directoryType || 'Dealer'} Account`,
    createdAt: new Date().toISOString().split('T')[0],
  };
  saveSupplier(created);
  return created;
}

export function ensureCustomerFromDirectoryMember(member: Employee): Customer {
  const db = getDatabase();
  const dirCustId = sanitizeDocId(`CUST-DIR-${member.id}`);
  const existing = db.customers.find(
    c =>
      c.id === dirCustId ||
      (member.phone && c.phone.replace(/[^\d]/g, '') === member.phone.replace(/[^\d]/g, '') && member.phone.replace(/[^\d]/g, '').length >= 7) ||
      c.name.toLowerCase() === (member.companyName || member.name).toLowerCase()
  );
  if (existing) return existing;

  const created: Customer = {
    id: dirCustId,
    name: member.companyName?.trim() ? `${member.name} (${member.companyName.trim()})`.slice(0, 160) : member.name.slice(0, 160),
    fatherName: member.fatherName || undefined,
    phone: member.phone || '0300-0000000',
    whatsapp: member.phone || undefined,
    cnic: member.cnic || '',
    address: member.address || 'Wholesale / Dealer Directory',
    city: member.city || 'Karachi',
    openingBalance: 0,
    currentBalance: 0,
    creditLimit: 2000000,
    customerType: 'Wholesale',
    createdAt: new Date().toISOString().split('T')[0],
    notes: member.notes || `Linked from Master Directory (${member.directoryType || 'Dealer'})`,
  };
  saveCustomer(created);
  return created;
}

export function getAttendance(): AttendanceRecord[] {
  return getDatabase().attendance;
}

export function markStaffCheckIn(employeeId: string, notes?: string): AttendanceRecord {
  const db = getDatabase();
  const emp = db.employees.find(e => e.id === employeeId);
  if (!emp) throw new Error('Employee not found');

  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  const isLate = now.getHours() > 9 || (now.getHours() === 9 && now.getMinutes() > 15);

  const newRecord: AttendanceRecord & { orgId?: string } = {
    id: sanitizeDocId(`ATT-${Date.now()}`),
    orgId: ORG_ID,
    employeeId: emp.id,
    employeeName: emp.name,
    date: todayStr,
    checkInTime: timeStr,
    status: isLate ? 'Late' : 'Present',
    workingHours: 0,
    notes: notes || (isLate ? 'Late arrival' : 'On time'),
  };

  db.attendance.unshift(newRecord);
  saveDatabase(db);
  persistBatchIfLive([{ collection: 'attendance', id: newRecord.id, data: newRecord }]);
  logAuditAction('Attendance', 'Staff Check-In', `Staff check-in for ${emp.name} at ${timeStr} (${newRecord.status})`, newRecord.id);
  return newRecord;
}

export function markStaffCheckOut(attendanceId: string): void {
  const db = getDatabase();
  const record = db.attendance.find(a => a.id === attendanceId);
  if (!record) return;

  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  record.checkOutTime = timeStr;
  record.workingHours = 8.5;
  saveDatabase(db);
  persistBatchIfLive([{ collection: 'attendance', id: record.id, data: { ...record, orgId: ORG_ID } }]);
  logAuditAction('Attendance', 'Staff Check-Out', `Staff checked out: ${record.employeeName} at ${timeStr}`, record.id);
}

// ---------------- VISITORS ----------------

export function getVisitors(): VisitorRecord[] {
  return getDatabase().visitors;
}

export function checkInVisitor(visitor: Omit<VisitorRecord, 'id' | 'entryTime' | 'entryDate' | 'status' | 'createdBy'>): VisitorRecord {
  const db = getDatabase();
  const user = getActiveUser();
  const now = new Date();
  const entryDate = now.toISOString().split('T')[0];
  const entryTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

  const newVisitor: VisitorRecord & { orgId?: string } = {
    ...visitor,
    id: sanitizeDocId(`VIS-${Date.now().toString().slice(-6)}`),
    orgId: ORG_ID,
    entryDate,
    entryTime,
    status: 'Inside',
    createdBy: user.name,
  };

  db.visitors.unshift(newVisitor);
  saveDatabase(db);
  persistBatchIfLive([{ collection: 'visitors', id: newVisitor.id, data: newVisitor }]);
  logAuditAction('Visitors', 'Visitor Check-In', `Visitor entry: ${visitor.name} (${visitor.purpose}) to meet ${visitor.personToMeet}`, newVisitor.id);
  return newVisitor;
}

export function checkOutVisitor(visitorId: string): void {
  const db = getDatabase();
  const v = db.visitors.find(x => x.id === visitorId);
  if (!v) return;

  const now = new Date();
  v.exitTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  v.status = 'Checked Out';
  saveDatabase(db);
  persistBatchIfLive([{ collection: 'visitors', id: v.id, data: { ...v, orgId: ORG_ID } }]);
  logAuditAction('Visitors', 'Visitor Check-Out', `Visitor departed: ${v.name} at ${v.exitTime}`, v.id);
}

// ---------------- PRODUCTS, SERIALS & ITEM STOCK LEDGER ----------------

export function getProducts(): Product[] {
  return getDatabase().products;
}

export function getProductById(id: string): Product | undefined {
  return getDatabase().products.find(p => p.id === id);
}

export function saveProduct(product: Product): void {
  const db = getDatabase();
  const shortSuffix = Date.now().toString().slice(-5);
  const safeId = sanitizeDocId(product.id || `PROD-${shortSuffix}`);
  const idx = db.products.findIndex(p => p.id === safeId);
  const normalizedSku = String(product.sku || '').trim().toLowerCase();
  if (
    idx < 0 &&
    normalizedSku &&
    db.products.some(p => String(p.sku || '').trim().toLowerCase() === normalizedSku)
  ) {
    throw new Error(`Duplicate SKU "${product.sku}" already exists in inventory.`);
  }

  const brand = String(product.brand || '').trim() || 'General';
  const category = String(product.category || '').trim() || 'Home Appliances';
  const modelNumber = String(product.modelNumber || '').trim() || 'STD';
  const sku = String(product.sku || '').trim() || `SKU-${shortSuffix}`;
  const name =
    String(product.name || '').trim() ||
    [brand !== 'General' ? brand : '', modelNumber !== 'STD' ? modelNumber : ''].filter(Boolean).join(' ') ||
    category ||
    `Product ${shortSuffix}`;

  const payload: Product & { orgId?: string; updatedAt?: string } = {
    ...product,
    id: safeId,
    orgId: ORG_ID,
    name,
    category,
    brand,
    modelNumber,
    sku,
    purchasePrice: Math.max(0, Number(product.purchasePrice) || 0),
    retailPrice: Math.max(0, Number(product.retailPrice) || 0),
    stockQuantity: Math.max(0, Math.round(Number(product.stockQuantity) || 0)),
    minStockLevel: Math.max(0, Math.round(Number(product.minStockLevel) || 0)),
    warrantyMonths: Math.max(0, Math.round(Number(product.warrantyMonths) || 0)),
    updatedAt: new Date().toISOString(),
  };
  if (idx >= 0) {
    db.products[idx] = payload;
    logAuditAction('Inventory', 'Update Product', `Updated product: ${payload.name} (SKU: ${payload.sku})`, payload.id);
  } else {
    db.products.unshift(payload);
    logAuditAction('Inventory', 'Add Product', `Added new product: ${payload.name} (Qty: ${payload.stockQuantity})`, payload.id);
  }
  saveDatabase(db);
  persistBatchIfLive([{ collection: 'products', id: payload.id, data: payload }]);
}

export function deleteProduct(productId: string): void {
  const db = getDatabase();
  const safeId = sanitizeDocId(productId);
  const target = db.products.find(p => p.id === safeId);
  db.products = db.products.filter(p => p.id !== safeId);
  saveDatabase(db);
  if (isCloudConnected()) {
    deleteCloudDoc('products', safeId).catch(err => {
      console.error('Cloud product deletion error:', err);
      setCloudSyncError(err?.message || 'Could not delete product in Cloud Firestore.');
    });
  }
  logAuditAction('Inventory', 'Delete Product', `Deleted product: ${target?.name || safeId}`, safeId);
}

export function adjustProductStock(
  productId: string,
  adjustmentQty: number,
  reason: string,
  options?: {
    allowNegativeStock?: boolean;
    adjustmentType?: StockAdjustmentRecord['adjustmentType'];
  }
): StockAdjustmentRecord | null {
  const db = getDatabase();
  const user = getActiveUser();
  const uid = getActorUid();
  const p = db.products.find(x => x.id === productId);
  if (!p) return null;

  const delta = Math.round(Number(adjustmentQty) || 0);
  const oldQty = Math.round(Number(p.stockQuantity) || 0);
  const nextQty = oldQty + delta;

  if (nextQty < 0 && !(options?.allowNegativeStock && user.role === 'Owner')) {
    throw new Error(`Insufficient stock for ${p.name}: available ${oldQty}, requested reduction ${Math.abs(delta)}.`);
  }

  p.stockQuantity = nextQty;
  const adjustmentType = options?.adjustmentType || 'Adjustment';
  if (adjustmentType === 'Damaged' && delta < 0) {
    p.damagedQuantity = Math.max(0, Math.round(Number(p.damagedQuantity || 0) + Math.abs(delta)));
  }
  (p as any).updatedAt = new Date().toISOString();

  const record: StockAdjustmentRecord = {
    id: sanitizeDocId(`ADJ-${Date.now()}-${Math.floor(Math.random() * 1000)}`),
    orgId: ORG_ID,
    createdByUid: uid,
    date: new Date().toISOString().split('T')[0],
    productId: p.id,
    productName: p.name,
    adjustmentQty: delta,
    previousQty: oldQty,
    newQty: nextQty,
    adjustmentType,
    reason: reason || 'Manual stock adjustment',
    adjustedBy: user.name,
  };

  if (!db.stockAdjustments) db.stockAdjustments = [];
  db.stockAdjustments.unshift(record);
  saveDatabase(db);
  persistBatchIfLive([
    { collection: 'products', id: p.id, data: { ...p, orgId: ORG_ID } },
    { collection: 'stockAdjustments', id: record.id, data: record },
  ]);
  logAuditAction('Inventory', adjustmentType === 'Damaged' ? 'Damaged Stock Entry' : 'Stock Adjustment', `Adjusted stock for ${p.name} from ${oldQty} to ${nextQty}. Reason: ${record.reason}`, p.id);
  return record;
}

export function getWarehouses(): Warehouse[] {
  return getDatabase().warehouses || [];
}

export function saveWarehouse(warehouse: Warehouse): Warehouse {
  const db = getDatabase();
  if (!db.warehouses) db.warehouses = [];
  const payload: Warehouse = {
    ...warehouse,
    id: sanitizeDocId(warehouse.id || `WH-${Date.now().toString().slice(-4)}`),
    orgId: ORG_ID,
  };
  const idx = db.warehouses.findIndex(w => w.id === payload.id);
  if (idx >= 0) {
    db.warehouses[idx] = payload;
  } else {
    db.warehouses.unshift(payload);
  }
  saveDatabase(db);
  persistBatchIfLive([{ collection: 'warehouses', id: payload.id, data: payload }]);
  logAuditAction('Inventory', 'Save Warehouse', `Saved warehouse ${payload.name} (${payload.code})`, payload.id);
  return payload;
}

export function getStockTransfers(): StockTransfer[] {
  return getDatabase().stockTransfers || [];
}

export function getStockAdjustments(): StockAdjustmentRecord[] {
  return getDatabase().stockAdjustments || [];
}

export function createStockTransfer(transfer: Omit<StockTransfer, 'id' | 'transferredBy' | 'orgId' | 'createdByUid'>): StockTransfer {
  const db = getDatabase();
  const user = getActiveUser();
  const uid = getActorUid();
  if (!db.stockTransfers) db.stockTransfers = [];

  const qty = Math.round(Number(transfer.quantity) || 0);
  if (qty <= 0) {
    throw new Error('Transfer quantity must be greater than zero.');
  }
  if (transfer.fromWarehouseId === transfer.toWarehouseId) {
    throw new Error('Source and destination warehouses must be different.');
  }

  const product = db.products.find(p => p.id === transfer.productId);
  if (!product) {
    throw new Error('Selected product not found.');
  }
  if (product.stockQuantity < qty) {
    throw new Error(`Insufficient stock for transfer of ${product.name}: available ${product.stockQuantity}, requested ${qty}.`);
  }

  const record: StockTransfer = {
    ...transfer,
    id: sanitizeDocId(transfer.transferNumber || `STRF-${Date.now().toString().slice(-5)}`),
    orgId: ORG_ID,
    createdByUid: uid,
    quantity: qty,
    transferredBy: user.name,
  };

  product.warehouseId = transfer.toWarehouseId;
  product.warehouseName = transfer.toWarehouseName;
  (product as any).updatedAt = new Date().toISOString();

  db.stockTransfers.unshift(record);
  saveDatabase(db);
  persistBatchIfLive([
    { collection: 'stockTransfers', id: record.id, data: record },
    { collection: 'products', id: product.id, data: { ...product, orgId: ORG_ID } },
  ]);
  logAuditAction('Inventory', 'Stock Transfer', `Transferred ${qty} x ${product.name} from ${transfer.fromWarehouseName} to ${transfer.toWarehouseName}`, record.id);
  return record;
}

export function getItemStockLedger(productId: string): StockLedgerRow[] {
  const db = getDatabase();
  const product = db.products.find(p => p.id === productId);
  const rows: (Omit<StockLedgerRow, 'runningQty'> & { sortOrder: number })[] = [];

  if (product && (product.openingStock || 0) > 0) {
    rows.push({
      id: `STK-OP-${product.id}`,
      date: '0000-01-01',
      refNo: 'OPENING',
      type: 'Opening Balance',
      party: product.warehouseName || 'Main Showroom',
      qtyIn: product.openingStock || 0,
      qtyOut: 0,
      unitRate: product.purchasePrice,
      sortOrder: 0,
    });
  }

  db.purchases
    .filter(pur => pur.status !== 'Draft')
    .forEach(pur => {
      pur.items.filter(i => i.productId === productId).forEach((item, idx) => {
        rows.push({
          id: `STK-PUR-${pur.id}-${idx}`,
          date: pur.date,
          refNo: pur.invoiceNumber,
          type: 'Purchase In',
          party: pur.supplierName,
          qtyIn: item.quantity,
          qtyOut: 0,
          unitRate: item.purchasePrice,
          serial: item.serialNumbers?.join(', '),
          sortOrder: 1,
        });
      });
    });

  db.sales
    .filter(sale => sale.status !== 'Cancelled')
    .forEach(sale => {
      sale.items.filter(i => i.productId === productId).forEach((item, idx) => {
        rows.push({
          id: `STK-SAL-${sale.id}-${idx}`,
          date: sale.date,
          refNo: sale.invoiceNumber,
          type: 'Sale Out',
          party: sale.customerName,
          qtyIn: 0,
          qtyOut: item.quantity,
          unitRate: item.unitPrice,
          serial: item.selectedSerial,
          sortOrder: 2,
        });
      });
    });

  (db.installments || [])
    .filter(inst => inst.stockDeducted === true)
    .forEach(inst => {
      const instItems =
        inst.items && inst.items.length > 0
          ? inst.items
          : [
              {
                productId: inst.productId,
                productName: inst.productName,
                quantity: 1,
                unitPrice: inst.cashPrice,
                total: inst.cashPrice,
                selectedSerial: inst.productSerial,
                engineNumber: inst.engineNumber,
                chassisNumber: inst.chassisNumber,
              },
            ];
      instItems
        .filter(i => i.productId === productId)
        .forEach((item, idx) => {
          rows.push({
            id: `STK-INST-${inst.id}-${idx}`,
            date: inst.startDate,
            refNo: inst.accountNumber,
            type: 'Installment Out',
            party: inst.customerName,
            qtyIn: 0,
            qtyOut: Math.max(1, Math.round(Number(item.quantity) || 1)),
            unitRate: item.unitPrice || inst.cashPrice,
            serial:
              item.selectedSerial ||
              [item.engineNumber, item.chassisNumber].filter(Boolean).join(' / ') ||
              undefined,
            sortOrder: 2,
          });
        });
    });

  (db.salesReturns || []).forEach(ret => {
    ret.items.filter(i => i.productId === productId).forEach((item, idx) => {
      rows.push({
        id: `STK-SRTN-${ret.id}-${idx}`,
        date: ret.date,
        refNo: ret.returnNumber,
        type: 'Sales Return In',
        party: ret.customerName,
        qtyIn: item.quantity,
        qtyOut: 0,
        unitRate: item.unitPrice,
        serial: item.serialNumber,
        sortOrder: 3,
      });
    });
  });

  (db.purchaseReturns || []).forEach(ret => {
    ret.items.filter(i => i.productId === productId).forEach((item, idx) => {
      rows.push({
        id: `STK-PRTN-${ret.id}-${idx}`,
        date: ret.date,
        refNo: ret.returnNumber,
        type: 'Purchase Return Out',
        party: ret.supplierName,
        qtyIn: 0,
        qtyOut: item.quantity,
        unitRate: item.purchasePrice,
        serial: item.serialNumber,
        sortOrder: 4,
      });
    });
  });

  (db.stockAdjustments || [])
    .filter(a => a.productId === productId)
    .forEach(adj => {
      rows.push({
        id: `STK-ADJ-${adj.id}`,
        date: adj.date,
        refNo: adj.id,
        type: adj.adjustmentType === 'Damaged' ? 'Damaged Out' : 'Adjustment',
        party: adj.reason,
        qtyIn: adj.adjustmentQty > 0 ? adj.adjustmentQty : 0,
        qtyOut: adj.adjustmentQty < 0 ? Math.abs(adj.adjustmentQty) : 0,
        unitRate: product?.purchasePrice || 0,
        sortOrder: 5,
      });
    });

  (db.stockTransfers || [])
    .filter(tr => tr.productId === productId)
    .forEach(tr => {
      rows.push({
        id: `STK-TRF-${tr.id}`,
        date: tr.date,
        refNo: tr.transferNumber,
        type: 'Transfer Out',
        party: `${tr.fromWarehouseName} -> ${tr.toWarehouseName}`,
        qtyIn: 0,
        qtyOut: 0,
        unitRate: product?.purchasePrice || 0,
        serial: `${tr.quantity} unit(s) moved`,
        sortOrder: 6,
      });
    });

  rows.sort((a, b) => a.date.localeCompare(b.date) || a.sortOrder - b.sortOrder);
  let running = 0;
  return rows.map(({ sortOrder: _s, ...r }) => {
    running += r.qtyIn - r.qtyOut;
    return { ...r, runningQty: running };
  });
}

// ---------------- PURCHASES & PURCHASE RETURNS ----------------

export function getPurchases(): PurchaseInvoice[] {
  return getDatabase().purchases;
}

export function createPurchaseInvoice(invoice: Omit<PurchaseInvoice, 'id' | 'createdBy'>): PurchaseInvoice {
  const db = getDatabase();
  const user = getActiveUser();
  const uid = getActorUid();
  const safeId = sanitizeDocId(invoice.invoiceNumber || `PINV-${Date.now().toString().slice(-5)}`);
  const normalizedNo = String(invoice.invoiceNumber || safeId).trim().toLowerCase();

  if (db.purchases.some(p => p.id === safeId || String(p.invoiceNumber || '').trim().toLowerCase() === normalizedNo)) {
    throw new Error(`Duplicate Purchase Invoice #${invoice.invoiceNumber || safeId} already exists.`);
  }

  const nowIso = new Date().toISOString();
  const newInvoice: PurchaseInvoice & { orgId?: string; createdByUid?: string; updatedAt?: string } = {
    ...invoice,
    id: safeId,
    orgId: ORG_ID,
    createdByUid: uid,
    createdBy: user.name,
    updatedAt: nowIso,
  };

  const batchOps: BatchWriteOp[] = [{ collection: 'purchases', id: newInvoice.id, data: newInvoice }];

  newInvoice.items.forEach(item => {
    const prod = db.products.find(p => p.id === item.productId);
    if (prod) {
      prod.stockQuantity = Math.round(prod.stockQuantity + Number(item.quantity || 0));
      prod.purchasePrice = item.purchasePrice || prod.purchasePrice;
      (prod as any).updatedAt = nowIso;

      const detailRows = (item.unitDetails || []).filter(
        u =>
          Boolean(u.serialNumber?.trim()) ||
          Boolean(u.engineNumber?.trim()) ||
          Boolean(u.chassisNumber?.trim()) ||
          Boolean(u.registrationNumber?.trim())
      );

      if (detailRows.length > 0) {
        if (!prod.serials) prod.serials = [];
        detailRows.forEach((u, idx) => {
          const fallbackSerial = `UNIT-${Date.now().toString().slice(-5)}-${idx + 1}`;
          const newUnit: SerialUnit = {
            serialNumber: u.serialNumber?.trim() || u.engineNumber?.trim() || u.chassisNumber?.trim() || fallbackSerial,
            productId: prod.id,
            productName: prod.name,
            condition: 'Brand New',
            purchaseCost: item.purchasePrice,
            supplierId: newInvoice.supplierId,
            supplierName: newInvoice.supplierName,
            purchaseInvoiceNo: newInvoice.invoiceNumber,
            purchaseDate: newInvoice.date,
            status: 'In Stock',
            warrantyMonths: prod.warrantyMonths,
            ...(u.engineNumber?.trim() ? { engineNumber: u.engineNumber.trim() } : {}),
            ...(u.chassisNumber?.trim() ? { chassisNumber: u.chassisNumber.trim() } : {}),
            ...(u.registrationNumber?.trim() ? { registrationNumber: u.registrationNumber.trim() } : {}),
          };
          prod.serials!.push(newUnit);
        });
      } else if (item.serialNumbers && item.serialNumbers.length > 0) {
        if (!prod.serials) prod.serials = [];
        item.serialNumbers.forEach(sn => {
          const newUnit: SerialUnit = {
            serialNumber: sn,
            productId: prod.id,
            productName: prod.name,
            condition: 'Brand New',
            purchaseCost: item.purchasePrice,
            supplierId: newInvoice.supplierId,
            supplierName: newInvoice.supplierName,
            purchaseInvoiceNo: newInvoice.invoiceNumber,
            purchaseDate: newInvoice.date,
            status: 'In Stock',
            warrantyMonths: prod.warrantyMonths,
          };
          prod.serials!.push(newUnit);
        });
      }
      batchOps.push({ collection: 'products', id: prod.id, data: { ...prod, orgId: ORG_ID } });
    }
  });

  const supp = db.suppliers.find(s => s.id === newInvoice.supplierId);
  if (supp && newInvoice.remainingBalance > 0) {
    supp.currentBalance = roundMoney(supp.currentBalance + newInvoice.remainingBalance);
    batchOps.push({ collection: 'suppliers', id: supp.id, data: { ...supp, orgId: ORG_ID } });
  }

  // Balanced double-entry accounting voucher
  const voucher = buildPurchaseVoucher(newInvoice, user.name, uid);
  db.accounts = applyVoucherToAccounts(db.accounts, voucher.entries);
  db.vouchers.unshift(voucher);
  batchOps.push({ collection: 'vouchers', id: voucher.id, data: { ...voucher, orgId: ORG_ID } });
  for (const entry of voucher.entries) {
    const acc = db.accounts.find(a => a.id === entry.accountId);
    if (acc) batchOps.push({ collection: 'accounts', id: acc.id, data: { ...acc, orgId: ORG_ID } });
  }

  db.purchases.unshift(newInvoice);
  saveDatabase(db);
  persistBatchIfLive(batchOps);
  logAuditAction('Purchases', 'Create Purchase Invoice', `Created invoice #${newInvoice.invoiceNumber} from ${newInvoice.supplierName} total: PKR ${newInvoice.grandTotal.toLocaleString()}`, newInvoice.id);
  return newInvoice;
}

export function getPurchaseReturns(): PurchaseReturn[] {
  return getDatabase().purchaseReturns || [];
}

export function createPurchaseReturn(returnData: Omit<PurchaseReturn, 'id' | 'processedBy'>): PurchaseReturn {
  const db = getDatabase();
  const user = getActiveUser();
  const uid = getActorUid();

  const newReturn: PurchaseReturn & { orgId?: string; createdByUid?: string } = {
    ...returnData,
    id: sanitizeDocId(returnData.returnNumber || `PRTN-${Date.now().toString().slice(-5)}`),
    orgId: ORG_ID,
    createdByUid: uid,
    processedBy: user.name,
  };

  const batchOps: BatchWriteOp[] = [{ collection: 'purchaseReturns', id: newReturn.id, data: newReturn }];

  newReturn.items.forEach(item => {
    const prod = db.products.find(p => p.id === item.productId);
    if (prod && prod.stockQuantity < item.quantity) {
      throw new Error(`Insufficient stock for purchase return of ${prod.name}: available ${prod.stockQuantity}, requested ${item.quantity}.`);
    }
  });

  newReturn.items.forEach(item => {
    const prod = db.products.find(p => p.id === item.productId);
    if (prod) {
      prod.stockQuantity = Math.round(prod.stockQuantity - item.quantity);
      if (item.serialNumber && prod.serials) {
        const serialUnit = prod.serials.find(s => s.serialNumber === item.serialNumber);
        if (serialUnit) serialUnit.status = 'Returned';
      }
      batchOps.push({ collection: 'products', id: prod.id, data: { ...prod, orgId: ORG_ID } });
    }
  });

  if (newReturn.refundMethod === 'Deduct Payable') {
    const supp = db.suppliers.find(s => s.id === newReturn.supplierId);
    if (supp) {
      supp.currentBalance = Math.max(0, roundMoney(supp.currentBalance - newReturn.grandTotal));
      batchOps.push({ collection: 'suppliers', id: supp.id, data: { ...supp, orgId: ORG_ID } });
    }
  }

  const origPurchase = db.purchases.find(p => p.invoiceNumber === newReturn.originalPurchaseNo);
  if (origPurchase) {
    origPurchase.status = 'Returned';
    batchOps.push({ collection: 'purchases', id: origPurchase.id, data: { ...origPurchase, orgId: ORG_ID } });
  }

  const voucher = buildPurchaseReturnVoucher(newReturn, user.name, uid);
  db.accounts = applyVoucherToAccounts(db.accounts, voucher.entries);
  db.vouchers.unshift(voucher);
  batchOps.push({ collection: 'vouchers', id: voucher.id, data: { ...voucher, orgId: ORG_ID } });
  for (const entry of voucher.entries) {
    const acc = db.accounts.find(a => a.id === entry.accountId);
    if (acc) batchOps.push({ collection: 'accounts', id: acc.id, data: { ...acc, orgId: ORG_ID } });
  }

  db.purchaseReturns.unshift(newReturn);
  saveDatabase(db);
  persistBatchIfLive(batchOps);
  logAuditAction('Purchase Return', 'Process Purchase Return', `Processed Purchase Return #${newReturn.returnNumber} to ${newReturn.supplierName} (PKR ${newReturn.grandTotal.toLocaleString()})`, newReturn.id);
  return newReturn;
}

// ---------------- SALES, POS & SALES RETURNS ----------------

export function getSales(): SalesInvoice[] {
  return getDatabase().sales;
}

export function createSalesInvoice(
  saleData: Omit<SalesInvoice, 'id' | 'status'>,
  options?: { allowNegativeStock?: boolean }
): SalesInvoice {
  const db = getDatabase();
  const user = getActiveUser();
  const uid = getActorUid();
  const safeId = sanitizeDocId(saleData.invoiceNumber || `INV-${Date.now().toString().slice(-5)}`);
  const normalizedNo = String(saleData.invoiceNumber || safeId).trim().toLowerCase();

  if (db.sales.some(s => s.id === safeId || String(s.invoiceNumber || '').trim().toLowerCase() === normalizedNo)) {
    throw new Error(`Duplicate Sales Invoice #${saleData.invoiceNumber || safeId} already exists.`);
  }

  let negativeOverrideUsed = false;
  for (const item of saleData.items) {
    const prod = db.products.find(p => p.id === item.productId);
    if (prod && prod.stockQuantity < item.quantity) {
      if (options?.allowNegativeStock && user.role === 'Owner') {
        negativeOverrideUsed = true;
      } else {
        throw new Error(`Insufficient stock for ${prod.name}: available ${prod.stockQuantity}, requested ${item.quantity}.`);
      }
    }
  }

  const nowIso = new Date().toISOString();
  const newSale: SalesInvoice & { orgId?: string; createdByUid?: string; updatedAt?: string } = {
    ...saleData,
    id: safeId,
    orgId: ORG_ID,
    createdByUid: uid,
    status: 'Completed',
    notes: negativeOverrideUsed
      ? `${saleData.notes ? `${saleData.notes} ` : ''}[Owner Negative Stock Override]`.trim()
      : saleData.notes,
    updatedAt: nowIso,
  };

  const batchOps: BatchWriteOp[] = [{ collection: 'sales', id: newSale.id, data: newSale }];

  newSale.items.forEach(item => {
    const prod = db.products.find(p => p.id === item.productId);
    if (prod) {
      prod.stockQuantity = Math.round(prod.stockQuantity - item.quantity);
      (prod as any).updatedAt = nowIso;
      if (item.selectedSerial && prod.serials) {
        const serialUnit = prod.serials.find(s => s.serialNumber === item.selectedSerial);
        if (serialUnit) {
          serialUnit.status = 'Sold';
          serialUnit.saleInvoiceNo = newSale.invoiceNumber;
          serialUnit.saleDate = newSale.date;
          serialUnit.customerId = newSale.customerId;
          serialUnit.customerName = newSale.customerName;
        }
      }
      batchOps.push({ collection: 'products', id: prod.id, data: { ...prod, orgId: ORG_ID } });
    }
  });

  if ((newSale.saleType === 'Credit' || newSale.saleType === 'Wholesale') && newSale.remainingBalance > 0) {
    const cust = db.customers.find(c => c.id === newSale.customerId);
    if (cust) {
      cust.currentBalance = roundMoney(cust.currentBalance + newSale.remainingBalance);
      batchOps.push({ collection: 'customers', id: cust.id, data: { ...cust, orgId: ORG_ID } });
    }
  }

  const voucher = buildSalesVoucher(newSale, user.name, uid);
  db.accounts = applyVoucherToAccounts(db.accounts, voucher.entries);
  db.vouchers.unshift(voucher);
  batchOps.push({ collection: 'vouchers', id: voucher.id, data: { ...voucher, orgId: ORG_ID } });
  for (const entry of voucher.entries) {
    const acc = db.accounts.find(a => a.id === entry.accountId);
    if (acc) batchOps.push({ collection: 'accounts', id: acc.id, data: { ...acc, orgId: ORG_ID } });
  }

  db.sales.unshift(newSale);
  saveDatabase(db);
  persistBatchIfLive(batchOps);
  logAuditAction('Sales & POS', 'Post Sales Invoice', `Completed ${newSale.saleType} Sale #${newSale.invoiceNumber} for ${newSale.customerName} - PKR ${newSale.grandTotal.toLocaleString()}`, newSale.id);
  return newSale;
}

export function getSalesReturns(): SalesReturn[] {
  return getDatabase().salesReturns || [];
}

export function createSalesReturn(returnData: Omit<SalesReturn, 'id' | 'processedBy'>): SalesReturn {
  const db = getDatabase();
  const user = getActiveUser();
  const uid = getActorUid();

  const newReturn: SalesReturn & { orgId?: string; createdByUid?: string } = {
    ...returnData,
    id: sanitizeDocId(returnData.returnNumber || `SRTN-${Date.now().toString().slice(-5)}`),
    orgId: ORG_ID,
    createdByUid: uid,
    processedBy: user.name,
  };

  const batchOps: BatchWriteOp[] = [{ collection: 'salesReturns', id: newReturn.id, data: newReturn }];
  let cogsRestore = 0;

  newReturn.items.forEach(item => {
    const prod = db.products.find(p => p.id === item.productId);
    if (prod) {
      prod.stockQuantity = Math.round(prod.stockQuantity + Number(item.quantity || 0));
      (prod as any).updatedAt = new Date().toISOString();
      cogsRestore += roundMoney((prod.purchasePrice || 0) * item.quantity);
      if (item.serialNumber && prod.serials) {
        const serialUnit = prod.serials.find(s => s.serialNumber === item.serialNumber);
        if (serialUnit) {
          serialUnit.status = 'In Stock';
          serialUnit.saleInvoiceNo = undefined;
          serialUnit.saleDate = undefined;
          serialUnit.customerId = undefined;
          serialUnit.customerName = undefined;
        }
      }
      batchOps.push({ collection: 'products', id: prod.id, data: { ...prod, orgId: ORG_ID } });
    }
  });

  if (newReturn.refundMethod === 'Credit Note') {
    const cust = db.customers.find(c => c.id === newReturn.customerId);
    if (cust) {
      cust.currentBalance = Math.max(0, roundMoney(cust.currentBalance - newReturn.grandTotal));
      batchOps.push({ collection: 'customers', id: cust.id, data: { ...cust, orgId: ORG_ID } });
    }
  }

  const origSale = db.sales.find(s => s.invoiceNumber === newReturn.originalInvoiceNo);
  if (origSale) {
    origSale.status = 'Returned';
    batchOps.push({ collection: 'sales', id: origSale.id, data: { ...origSale, orgId: ORG_ID } });
  }

  const voucher = buildSalesReturnVoucher(newReturn, cogsRestore, user.name, uid);
  db.accounts = applyVoucherToAccounts(db.accounts, voucher.entries);
  db.vouchers.unshift(voucher);
  batchOps.push({ collection: 'vouchers', id: voucher.id, data: { ...voucher, orgId: ORG_ID } });
  for (const entry of voucher.entries) {
    const acc = db.accounts.find(a => a.id === entry.accountId);
    if (acc) batchOps.push({ collection: 'accounts', id: acc.id, data: { ...acc, orgId: ORG_ID } });
  }

  db.salesReturns.unshift(newReturn);
  saveDatabase(db);
  persistBatchIfLive(batchOps);
  logAuditAction('Sales Return', 'Process Sales Return', `Processed Sales Return #${newReturn.returnNumber} for invoice #${newReturn.originalInvoiceNo} (PKR ${newReturn.grandTotal.toLocaleString()})`, newReturn.id);
  return newReturn;
}

// ---------------- INSTALLMENTS & RECOVERY ----------------

export function getInstallmentAccounts(): InstallmentAccount[] {
  return getDatabase().installments;
}

export function getUnpaidOverdueMonthsCount(
  account: InstallmentAccount,
  asOfDate: string = new Date().toISOString().split('T')[0]
): number {
  if (account.status === 'Completed' || account.status === 'Closed Early' || account.remainingBalance <= 0) {
    return 0;
  }
  return (account.schedule || []).filter(
    item =>
      item.status !== 'Paid' &&
      Number(item.remainingAmount || 0) > 0 &&
      (item.status === 'Overdue' || item.dueDate <= asOfDate)
  ).length;
}

export function createInstallmentAccount(
  account: Omit<InstallmentAccount, 'id' | 'totalReceived' | 'status' | 'remainingBalance'>,
  options?: { deductStock?: boolean; allowNegativeStock?: boolean }
): InstallmentAccount {
  const db = getDatabase();
  const user = getActiveUser();
  const uid = getActorUid();

  const resolvedAccountNumber = (account.accountNumber || `INST-${Date.now().toString().slice(-5)}`).trim().slice(0, 64);
  const safeId = sanitizeDocId(resolvedAccountNumber || `INST-${Date.now().toString().slice(-5)}`);
  if (
    db.installments.some(
      a => a.id === safeId || a.accountNumber.trim().toLowerCase() === resolvedAccountNumber.toLowerCase()
    )
  ) {
    throw new Error(`Installment Account # "${resolvedAccountNumber}" already exists. Please use a unique Account Number.`);
  }

  const shouldDeductStock = Boolean(
    options?.deductStock ?? (account.stockDeducted || (account.items && account.items.length > 0))
  );
  const rawItems =
    account.items && account.items.length > 0
      ? account.items
      : shouldDeductStock && account.productId && account.productId !== 'PROD-MANUAL'
      ? [
          {
            productId: account.productId,
            productName: account.productName,
            modelNumber: account.productModel,
            quantity: 1,
            unitPrice: account.cashPrice,
            total: account.cashPrice,
            selectedSerial: account.productSerial,
            engineNumber: account.engineNumber,
            chassisNumber: account.chassisNumber,
            registrationNumber: account.registrationNumber,
          },
        ]
      : undefined;

  let stockDeductedActual = false;
  const resolvedItems = rawItems?.map(item => {
    const prod = db.products.find(p => p.id === item.productId);
    const qty = Math.max(1, Math.round(Number(item.quantity) || 1));
    if (shouldDeductStock && prod) {
      if (prod.stockQuantity < qty && !(options?.allowNegativeStock && user.role === 'Owner')) {
        throw new Error(`Insufficient stock for ${prod.name}: available ${prod.stockQuantity}, requested ${qty}.`);
      }
      stockDeductedActual = true;
    }
    return {
      ...item,
      quantity: qty,
      unitPrice: Math.max(0, Number(item.unitPrice) || 0),
      costPrice: item.costPrice ?? prod?.purchasePrice ?? 0,
      total: roundMoney(qty * Math.max(0, Number(item.unitPrice) || 0)),
    };
  });

  const nowIso = new Date().toISOString();
  const newAccount: InstallmentAccount & { orgId?: string; createdByUid?: string; updatedAt?: string } = {
    ...account,
    id: safeId,
    accountNumber: resolvedAccountNumber,
    orgId: ORG_ID,
    createdByUid: uid,
    durationMonths: Math.max(1, Math.min(60, Math.round(Number(account.durationMonths) || 12))),
    schedule: (account.schedule || []).slice(0, 60),
    guarantor1Name: account.guarantor1Name?.trim() || '',
    guarantor1FatherName: account.guarantor1FatherName?.trim() || '',
    guarantor1Phone: account.guarantor1Phone?.trim() || '',
    guarantor1Cnic: account.guarantor1Cnic?.trim() || '',
    guarantor1Relation: account.guarantor1Relation?.trim() || '',
    guarantor1Address: account.guarantor1Address?.trim() || '',
    guarantor2Name: account.guarantor2Name?.trim() || '',
    guarantor2FatherName: account.guarantor2FatherName?.trim() || '',
    guarantor2Phone: account.guarantor2Phone?.trim() || '',
    guarantor2Cnic: account.guarantor2Cnic?.trim() || '',
    guarantor2Relation: account.guarantor2Relation?.trim() || '',
    guarantor2Address: account.guarantor2Address?.trim() || '',
    ...(resolvedItems && resolvedItems.length > 0 ? { items: resolvedItems } : {}),
    ...(stockDeductedActual ? { stockDeducted: true } : {}),
    totalReceived: account.downPayment,
    remainingBalance: account.totalFinancedPayable,
    status: account.totalFinancedPayable <= 0 ? 'Completed' : 'Active',
    updatedAt: nowIso,
  };

  if (!newAccount.customerFatherName) delete newAccount.customerFatherName;
  if (!newAccount.subArea) delete newAccount.subArea;
  if (!newAccount.customerPhoto) delete newAccount.customerPhoto;
  if (!newAccount.engineNumber) delete newAccount.engineNumber;
  if (!newAccount.chassisNumber) delete newAccount.chassisNumber;
  if (!newAccount.registrationNumber) delete newAccount.registrationNumber;

  const batchOps: BatchWriteOp[] = [{ collection: 'installments', id: newAccount.id, data: newAccount }];

  if (stockDeductedActual && resolvedItems) {
    const touchedProducts = new Set<string>();
    for (const item of resolvedItems) {
      const prod = db.products.find(p => p.id === item.productId);
      if (!prod) continue;
      prod.stockQuantity = Math.round(prod.stockQuantity - item.quantity);
      (prod as any).updatedAt = nowIso;
      if (prod.serials && (item.selectedSerial || item.engineNumber || item.chassisNumber)) {
        const serialUnit = prod.serials.find(
          s =>
            s.status === 'In Stock' &&
            ((item.selectedSerial && s.serialNumber === item.selectedSerial) ||
              (item.engineNumber && s.engineNumber === item.engineNumber) ||
              (item.chassisNumber && s.chassisNumber === item.chassisNumber))
        );
        if (serialUnit) {
          serialUnit.status = 'Sold';
          serialUnit.saleInvoiceNo = newAccount.accountNumber;
          serialUnit.saleDate = newAccount.startDate;
          serialUnit.customerId = newAccount.customerId;
          serialUnit.customerName = newAccount.customerName;
        }
      }
      touchedProducts.add(prod.id);
    }
    touchedProducts.forEach(pid => {
      const prod = db.products.find(p => p.id === pid);
      if (prod) batchOps.push({ collection: 'products', id: prod.id, data: { ...prod, orgId: ORG_ID } });
    });
  }

  const cust = db.customers.find(c => c.id === newAccount.customerId);
  if (cust) {
    cust.currentBalance = roundMoney(cust.currentBalance + newAccount.totalFinancedPayable);
    cust.customerType = 'Installment';
    batchOps.push({ collection: 'customers', id: cust.id, data: { ...cust, orgId: ORG_ID } });
  }

  const voucher = buildInstallmentCreationVoucher(newAccount, user.name, uid);
  db.accounts = applyVoucherToAccounts(db.accounts, voucher.entries);
  db.vouchers.unshift(voucher);
  batchOps.push({ collection: 'vouchers', id: voucher.id, data: { ...voucher, orgId: ORG_ID } });
  for (const entry of voucher.entries) {
    const acc = db.accounts.find(a => a.id === entry.accountId);
    if (acc) batchOps.push({ collection: 'accounts', id: acc.id, data: { ...acc, orgId: ORG_ID } });
  }

  db.installments.unshift(newAccount);
  saveDatabase(db);
  persistBatchIfLive(batchOps);
  logAuditAction('Installments', 'New Installment Account', `Opened installment account #${newAccount.accountNumber} for ${newAccount.customerName} - Total: PKR ${newAccount.totalPayableWithDown.toLocaleString()}`, newAccount.id);
  return newAccount;
}

export function receiveInstallmentPayment(
  accountId: string,
  amount: number,
  paymentMethod: 'Cash' | 'Bank' | 'Cheque',
  remarks?: string
): { receiptNo: string; updatedAccount: InstallmentAccount } {
  const db = getDatabase();
  const user = getActiveUser();
  const uid = getActorUid();
  const account = db.installments.find(a => a.id === accountId);
  if (!account) throw new Error('Installment account not found');

  const receiptNo = `RCT-${Date.now().toString().slice(-5)}`;
  const today = new Date().toISOString().split('T')[0];

  let remainingToAllocate = roundMoney(amount);
  for (const item of account.schedule) {
    if (remainingToAllocate <= 0) break;
    if (item.status !== 'Paid') {
      const needed = item.remainingAmount;
      if (remainingToAllocate >= needed) {
        item.paidAmount = roundMoney(item.paidAmount + needed);
        item.remainingAmount = 0;
        item.status = 'Paid';
        item.paidDate = today;
        item.receiptNo = receiptNo;
        remainingToAllocate = roundMoney(remainingToAllocate - needed);
      } else {
        item.paidAmount = roundMoney(item.paidAmount + remainingToAllocate);
        item.remainingAmount = roundMoney(item.remainingAmount - remainingToAllocate);
        item.status = 'Partially Paid';
        item.paidDate = today;
        item.receiptNo = receiptNo;
        remainingToAllocate = 0;
      }
    }
  }

  account.totalReceived = roundMoney(account.totalReceived + amount);
  account.remainingBalance = Math.max(0, roundMoney(account.remainingBalance - amount));

  if (account.remainingBalance === 0) {
    account.status = 'Completed';
  } else {
    const hasOverdue = account.schedule.some(s => s.status === 'Overdue');
    account.status = hasOverdue ? 'Overdue' : 'Active';
  }

  account.updatedAt = new Date().toISOString();

  const batchOps: BatchWriteOp[] = [{ collection: 'installments', id: account.id, data: { ...account, orgId: ORG_ID } }];

  const cust = db.customers.find(c => c.id === account.customerId);
  if (cust) {
    cust.currentBalance = Math.max(0, roundMoney(cust.currentBalance - amount));
    batchOps.push({ collection: 'customers', id: cust.id, data: { ...cust, orgId: ORG_ID } });
  }

  const voucher = buildInstallmentReceiptVoucher(account, receiptNo, amount, paymentMethod, user.name, uid);
  db.accounts = applyVoucherToAccounts(db.accounts, voucher.entries);
  db.vouchers.unshift(voucher);
  batchOps.push({ collection: 'vouchers', id: voucher.id, data: { ...voucher, orgId: ORG_ID } });
  for (const entry of voucher.entries) {
    const acc = db.accounts.find(a => a.id === entry.accountId);
    if (acc) batchOps.push({ collection: 'accounts', id: acc.id, data: { ...acc, orgId: ORG_ID } });
  }

  saveDatabase(db);
  persistBatchIfLive(batchOps);
  logAuditAction('Recovery', 'Receive Installment', `Received installment PKR ${amount.toLocaleString()} for account #${account.accountNumber} (${account.customerName}) Receipt: ${receiptNo}. ${remarks || ''}`, account.id);

  return { receiptNo, updatedAccount: { ...account } };
}

export function closeInstallmentAccountEarly(
  accountId: string,
  settlementAmount: number,
  paymentMethod: 'Cash' | 'Bank' | 'Cheque',
  notes?: string
): { receiptNo: string; updatedAccount: InstallmentAccount } {
  const db = getDatabase();
  const user = getActiveUser();
  const uid = getActorUid();
  const account = db.installments.find(a => a.id === accountId);
  if (!account) throw new Error('Installment account not found');

  const receiptNo = `CLOSE-${Date.now().toString().slice(-5)}`;
  const today = new Date().toISOString().split('T')[0];
  const previousBalance = roundMoney(account.remainingBalance);
  const paid = roundMoney(Math.max(0, settlementAmount));

  account.schedule.forEach(item => {
    if (item.status !== 'Paid') {
      item.paidAmount = item.totalDue;
      item.remainingAmount = 0;
      item.status = 'Paid';
      item.paidDate = today;
      item.receiptNo = receiptNo;
    }
  });

  account.totalReceived = roundMoney(account.totalReceived + paid);
  account.remainingBalance = 0;
  account.status = 'Closed Early';
  account.notes = notes || `Closed early with settlement PKR ${paid.toLocaleString()} (Prior bal: PKR ${previousBalance.toLocaleString()})`;
  account.updatedAt = new Date().toISOString();

  const batchOps: BatchWriteOp[] = [{ collection: 'installments', id: account.id, data: { ...account, orgId: ORG_ID } }];

  const cust = db.customers.find(c => c.id === account.customerId);
  if (cust) {
    cust.currentBalance = Math.max(0, roundMoney(cust.currentBalance - previousBalance));
    batchOps.push({ collection: 'customers', id: cust.id, data: { ...cust, orgId: ORG_ID } });
  }

  if (paid > 0) {
    const voucher = buildInstallmentReceiptVoucher(account, receiptNo, paid, paymentMethod, user.name, uid);
    db.accounts = applyVoucherToAccounts(db.accounts, voucher.entries);
    db.vouchers.unshift(voucher);
    batchOps.push({ collection: 'vouchers', id: voucher.id, data: { ...voucher, orgId: ORG_ID } });
    for (const entry of voucher.entries) {
      const acc = db.accounts.find(a => a.id === entry.accountId);
      if (acc) batchOps.push({ collection: 'accounts', id: acc.id, data: { ...acc, orgId: ORG_ID } });
    }
  }

  saveDatabase(db);
  persistBatchIfLive(batchOps);
  logAuditAction('Installments', 'Early Account Closure', `Closed account #${account.accountNumber} early. Settlement: PKR ${paid.toLocaleString()}`, account.id);
  return { receiptNo, updatedAccount: { ...account } };
}

export function updateInstallmentAccountDetails(
  accountId: string,
  updates: Partial<
    Pick<
      InstallmentAccount,
      | 'customerFatherName'
      | 'customerPhoto'
      | 'guarantor1Name'
      | 'guarantor1FatherName'
      | 'guarantor1Phone'
      | 'guarantor1Cnic'
      | 'guarantor1Relation'
      | 'guarantor1Address'
      | 'guarantor2Name'
      | 'guarantor2FatherName'
      | 'guarantor2Phone'
      | 'guarantor2Cnic'
      | 'guarantor2Relation'
      | 'guarantor2Address'
      | 'locationSector'
      | 'subArea'
      | 'mobile2'
      | 'profession'
      | 'referenceName'
      | 'slipNo'
      | 'commitmentDate'
      | 'recoveryOfficerId'
      | 'recoveryOfficerName'
      | 'status'
      | 'notes'
    >
  >
): InstallmentAccount | null {
  const db = getDatabase();
  const account = db.installments.find(a => a.id === accountId);
  if (!account) return null;
  Object.assign(account, updates, { updatedAt: new Date().toISOString() });
  saveDatabase(db);
  persistBatchIfLive([{ collection: 'installments', id: account.id, data: { ...account, orgId: ORG_ID } }]);
  logAuditAction('Installments', 'Update Account Plan', `Updated plan details for #${account.accountNumber}`, account.id);
  return { ...account };
}

export function rescheduleInstallmentPlan(
  accountId: string,
  newTenureMonths: number,
  newStartDueDate: string,
  reason: string
): InstallmentAccount {
  const db = getDatabase();
  const user = getActiveUser();
  const account = db.installments.find(a => a.id === accountId);
  if (!account) throw new Error('Installment account not found');
  if (account.status === 'Completed' || account.status === 'Closed Early') {
    throw new Error('Completed or early-closed installment plans cannot be rescheduled.');
  }

  const remainingTenure = Math.max(1, Math.min(48, Math.round(Number(newTenureMonths) || 6)));
  const remainingTotal = roundMoney(account.remainingBalance);
  if (remainingTotal <= 0) {
    throw new Error('Account has zero remaining balance to reschedule.');
  }

  const paidRows = account.schedule.filter(s => s.status === 'Paid');
  const paidMarkupSum = roundMoney(paidRows.reduce((s, r) => s + r.markupAmount, 0));
  const remainingMarkupTotal = Math.max(0, roundMoney(account.markupAmount - paidMarkupSum));
  const remainingPrincipalTotal = Math.max(0, roundMoney(remainingTotal - remainingMarkupTotal));

  const perInstallmentTotal = Math.round(remainingTotal / remainingTenure);
  const perInstallmentPrincipal = Math.round(remainingPrincipalTotal / remainingTenure);
  const perInstallmentMarkup = perInstallmentTotal - perInstallmentPrincipal;

  const baseDate = new Date(newStartDueDate || new Date().toISOString().split('T')[0]);
  const startNo = paidRows.length + 1;
  const newPendingRows = Array.from({ length: remainingTenure }, (_, idx) => {
    const due = new Date(baseDate);
    due.setMonth(due.getMonth() + idx);
    const isLast = idx === remainingTenure - 1;
    const allocatedPriorTotal = perInstallmentTotal * idx;
    const totalDue = isLast ? roundMoney(remainingTotal - allocatedPriorTotal) : perInstallmentTotal;
    const markupAmt = isLast
      ? Math.max(0, roundMoney(remainingMarkupTotal - perInstallmentMarkup * idx))
      : Math.max(0, perInstallmentMarkup);
    const principalAmt = Math.max(0, roundMoney(totalDue - markupAmt));
    return {
      installmentNumber: startNo + idx,
      dueDate: due.toISOString().split('T')[0],
      principalAmount: principalAmt,
      markupAmount: markupAmt,
      totalDue,
      paidAmount: 0,
      remainingAmount: totalDue,
      status: 'Upcoming' as const,
    };
  });

  const previousMonthly = account.monthlyInstallment;
  const previousTenure = account.durationMonths;
  account.schedule = [...paidRows, ...newPendingRows];
  account.durationMonths = paidRows.length + remainingTenure;
  account.monthlyInstallment = perInstallmentTotal;
  account.status = 'Active';
  account.rescheduleHistory = [
    ...(account.rescheduleHistory || []),
    {
      date: new Date().toISOString().split('T')[0],
      reason: reason || 'Customer payment plan rescheduling',
      previousMonthly,
      newMonthly: perInstallmentTotal,
      previousTenure,
      newTenure: account.durationMonths,
      by: user.name,
    },
  ];
  (account as any).updatedAt = new Date().toISOString();

  saveDatabase(db);
  persistBatchIfLive([{ collection: 'installments', id: account.id, data: { ...account, orgId: ORG_ID } }]);
  logAuditAction(
    'Installments',
    'Reschedule Plan',
    `Rescheduled #${account.accountNumber} (${account.customerName}) to ${remainingTenure} remaining months @ PKR ${perInstallmentTotal.toLocaleString()}/mo. Reason: ${reason}`,
    account.id
  );
  return { ...account };
}

export function getInstallmentCommitments(): InstallmentCommitment[] {
  return [...(getDatabase().installmentCommitments || [])].sort((a, b) => a.commitmentDate.localeCompare(b.commitmentDate));
}

export function saveInstallmentCommitment(
  commitment: Omit<InstallmentCommitment, 'id' | 'createdAt' | 'orgId' | 'createdByUid'>
): InstallmentCommitment {
  const db = getDatabase();
  const uid = getActorUid();
  if (!db.installmentCommitments) db.installmentCommitments = [];
  const record: InstallmentCommitment = {
    ...commitment,
    id: sanitizeDocId(`CMT-${Date.now()}-${Math.floor(Math.random() * 1000)}`),
    orgId: ORG_ID,
    createdByUid: uid,
    createdAt: new Date().toISOString().split('T')[0],
  };
  db.installmentCommitments.unshift(record);

  const account = db.installments.find(i => i.id === commitment.installmentAccountId);
  const ops: BatchWriteOp[] = [{ collection: 'installmentCommitments', id: record.id, data: record }];
  if (account) {
    account.commitmentDate = commitment.commitmentDate;
    (account as any).updatedAt = new Date().toISOString();
    ops.push({ collection: 'installments', id: account.id, data: { ...account, orgId: ORG_ID } });
  }

  saveDatabase(db);
  persistBatchIfLive(ops);
  logAuditAction('Installments', 'Log Commitment', `Logged payment commitment PKR ${record.promisedAmount.toLocaleString()} due ${record.commitmentDate} for ${record.customerName}`, record.id);
  return record;
}

export function updateCommitmentStatus(commitmentId: string, status: InstallmentCommitment['status']): void {
  const db = getDatabase();
  const target = (db.installmentCommitments || []).find(c => c.id === commitmentId);
  if (!target) return;
  target.status = status;
  saveDatabase(db);
  persistBatchIfLive([{ collection: 'installmentCommitments', id: target.id, data: { ...target, orgId: ORG_ID } }]);
  logAuditAction('Installments', 'Update Commitment', `Marked commitment ${target.id} as ${status}`, target.id);
}

// ---------------- ACCOUNTS, VOUCHERS & LEDGERS ----------------

export function getChartOfAccounts(): AccountHead[] {
  return getDatabase().accounts;
}

export function saveAccountHead(account: AccountHead): void {
  const db = getDatabase();
  const payload = { ...account, id: sanitizeDocId(account.id), orgId: ORG_ID };
  const idx = db.accounts.findIndex(a => a.id === payload.id);
  if (idx >= 0) {
    db.accounts[idx] = payload;
  } else {
    db.accounts.push(payload);
  }
  saveDatabase(db);
  persistBatchIfLive([{ collection: 'accounts', id: payload.id, data: payload }]);
  logAuditAction('Accounting', 'Chart of Accounts', `Saved account head: ${payload.name} (${payload.code})`, payload.id);
}

export function getVouchers(): Voucher[] {
  return getDatabase().vouchers;
}

export function createVoucher(voucher: Omit<Voucher, 'id' | 'createdBy' | 'status'>): Voucher {
  const db = getDatabase();
  const user = getActiveUser();
  const uid = getActorUid();

  const check = sumVoucherSides(voucher.entries);
  if (!check.isBalanced) {
    throw new Error(`Double entry unbalanced! Total Debits (PKR ${check.debit}) must equal Total Credits (PKR ${check.credit})`);
  }

  const newVoucher: Voucher = {
    ...voucher,
    id: sanitizeDocId(voucher.voucherNumber || `VOUCH-${Date.now().toString().slice(-5)}`),
    orgId: ORG_ID,
    createdByUid: uid,
    createdBy: user.name,
    status: 'Posted',
  };

  db.accounts = applyVoucherToAccounts(db.accounts, newVoucher.entries);
  const batchOps: BatchWriteOp[] = [{ collection: 'vouchers', id: newVoucher.id, data: newVoucher }];
  for (const entry of newVoucher.entries) {
    const acc = db.accounts.find(a => a.id === entry.accountId);
    if (acc) batchOps.push({ collection: 'accounts', id: acc.id, data: { ...acc, orgId: ORG_ID } });
  }

  // Synchronize standalone party voucher with Customer / Supplier balances
  if (newVoucher.partyId && newVoucher.partyType === 'Customer' && !newVoucher.sourceRef) {
    const cust = db.customers.find(c => c.id === newVoucher.partyId);
    if (cust) {
      if (newVoucher.voucherType === 'Receive Voucher') {
        cust.currentBalance = roundMoney(cust.currentBalance - newVoucher.amount);
      } else if (newVoucher.voucherType === 'Payment Voucher') {
        cust.currentBalance = roundMoney(cust.currentBalance + newVoucher.amount);
      }
      batchOps.push({ collection: 'customers', id: cust.id, data: { ...cust, orgId: ORG_ID } });
    }
  } else if (newVoucher.partyId && newVoucher.partyType === 'Supplier' && !newVoucher.sourceRef) {
    const supp = db.suppliers.find(s => s.id === newVoucher.partyId);
    if (supp) {
      if (newVoucher.voucherType === 'Payment Voucher') {
        supp.currentBalance = roundMoney(supp.currentBalance - newVoucher.amount);
      } else if (newVoucher.voucherType === 'Receive Voucher') {
        supp.currentBalance = roundMoney(supp.currentBalance + newVoucher.amount);
      }
      batchOps.push({ collection: 'suppliers', id: supp.id, data: { ...supp, orgId: ORG_ID } });
    }
  }

  db.vouchers.unshift(newVoucher);
  saveDatabase(db);
  persistBatchIfLive(batchOps);
  logAuditAction('Accounting', 'Post Voucher', `Posted ${newVoucher.voucherType} #${newVoucher.voucherNumber} amount PKR ${newVoucher.amount.toLocaleString()}`, newVoucher.id);
  return newVoucher;
}

export function recordCustomerKhataPayment(params: {
  customerId: string;
  amount: number;
  paymentMethod?: 'Cash' | 'Bank' | 'Cheque';
  date?: string;
  notes?: string;
}): { voucher: Voucher; updatedCustomer: Customer } {
  const db = getDatabase();
  const user = getActiveUser();
  const uid = getActorUid();
  const cust = db.customers.find(c => c.id === params.customerId);
  if (!cust) {
    throw new Error('Customer profile not found.');
  }
  const amt = roundMoney(params.amount);
  if (amt <= 0) {
    throw new Error('Wasooli / payment amount must be greater than 0.');
  }
  const date = params.date || new Date().toISOString().split('T')[0];
  const method = params.paymentMethod || 'Cash';
  const receiptNumber = `WAS-${Date.now().toString().slice(-6)}`;

  const voucher = buildCustomerWasooliVoucher({
    receiptNumber,
    customerId: cust.id,
    customerName: cust.name,
    amount: amt,
    paymentMethod: method,
    date,
    notes: params.notes,
    createdBy: user.name,
    uid,
  });

  cust.currentBalance = roundMoney(cust.currentBalance - amt);
  db.accounts = applyVoucherToAccounts(db.accounts, voucher.entries);
  db.vouchers.unshift(voucher);

  const batchOps: BatchWriteOp[] = [
    { collection: 'vouchers', id: voucher.id, data: { ...voucher, orgId: ORG_ID } },
    { collection: 'customers', id: cust.id, data: { ...cust, orgId: ORG_ID } },
  ];
  for (const entry of voucher.entries) {
    const acc = db.accounts.find(a => a.id === entry.accountId);
    if (acc) batchOps.push({ collection: 'accounts', id: acc.id, data: { ...acc, orgId: ORG_ID } });
  }

  saveDatabase(db);
  persistBatchIfLive(batchOps);
  logAuditAction(
    'Khata & Wasooli',
    'Receive Khata Payment',
    `Received Khata Wasooli PKR ${amt.toLocaleString()} from ${cust.name} (${method}). New Khata Balance: PKR ${cust.currentBalance.toLocaleString()}`,
    voucher.id
  );
  return { voucher, updatedCustomer: { ...cust } };
}

export function recordDailyShopExpense(params: {
  expenseAccountId?: string;
  amount: number;
  paymentMethod?: 'Cash' | 'Bank';
  date?: string;
  description: string;
  employeeId?: string;
  employeeName?: string;
}): Voucher {
  const db = getDatabase();
  const user = getActiveUser();
  const uid = getActorUid();
  const amt = roundMoney(params.amount);
  if (amt <= 0) {
    throw new Error('Expense amount must be greater than 0.');
  }
  if (!params.description?.trim()) {
    throw new Error('Please enter expense description (e.g., Chai, Baraf, Petrol, Bijli).');
  }

  let expAccId = params.expenseAccountId || ACCOUNT_IDS.DAILY_EXPENSES;
  let expAcc = db.accounts.find(a => a.id === expAccId);
  const batchOps: BatchWriteOp[] = [];

  if (!expAcc && expAccId === ACCOUNT_IDS.DAILY_EXPENSES) {
    const seedAcc = initialChartOfAccounts.find(a => a.id === ACCOUNT_IDS.DAILY_EXPENSES);
    if (seedAcc) {
      if (user.role === 'Owner') {
        expAcc = { ...seedAcc, currentBalance: 0 };
        db.accounts.push(expAcc);
      } else {
        expAcc = db.accounts.find(a => a.id === 'ACC-502') || db.accounts.find(a => a.category === 'Expense');
        if (expAcc) expAccId = expAcc.id;
      }
    }
  }
  if (!expAcc) {
    throw new Error('Selected expense account was not found in Chart of Accounts.');
  }

  const voucherNumber = `EXP-${Date.now().toString().slice(-6)}`;
  const date = params.date || new Date().toISOString().split('T')[0];
  const method = params.paymentMethod || 'Cash';

  const voucher = params.employeeId
    ? buildEmployeeLedgerVoucher({
        voucherNumber,
        employeeId: params.employeeId,
        employeeName: params.employeeName || 'Showroom Staff',
        entryType: 'StaffExpense',
        advanceAccountId: ACCOUNT_IDS.EMPLOYEE_ADVANCES,
        advanceAccountName: 'Employee Advances & Staff Khata',
        expenseAccountId: expAcc.id,
        expenseAccountName: expAcc.name,
        amount: amt,
        paymentMethod: method,
        date,
        description: params.description.trim(),
        createdBy: user.name,
        uid,
      })
    : buildDailyExpenseVoucher({
        voucherNumber,
        expenseAccountId: expAcc.id,
        expenseAccountName: expAcc.name,
        amount: amt,
        paymentMethod: method,
        date,
        description: params.description.trim(),
        createdBy: user.name,
        uid,
      });

  db.accounts = applyVoucherToAccounts(db.accounts, voucher.entries);
  db.vouchers.unshift(voucher);

  batchOps.push({ collection: 'vouchers', id: voucher.id, data: { ...voucher, orgId: ORG_ID } });
  for (const entry of voucher.entries) {
    const acc = db.accounts.find(a => a.id === entry.accountId);
    if (acc) batchOps.push({ collection: 'accounts', id: acc.id, data: { ...acc, orgId: ORG_ID } });
  }

  saveDatabase(db);
  persistBatchIfLive(batchOps);
  logAuditAction(
    'Accounting',
    'Daily Shop Expense',
    `Recorded ${method} expense PKR ${amt.toLocaleString()} (${expAcc.name})${params.employeeName ? ` via ${params.employeeName}` : ''}: ${params.description.trim()}`,
    voucher.id
  );
  return voucher;
}

export function recordEmployeeKhataEntry(params: {
  employeeId: string;
  entryType: 'Advance' | 'Repayment' | 'SalaryDeduction' | 'StaffExpense';
  amount: number;
  paymentMethod?: 'Cash' | 'Bank';
  date?: string;
  description: string;
}): Voucher {
  const db = getDatabase();
  const user = getActiveUser();
  const uid = getActorUid();
  const emp = db.employees.find(e => e.id === params.employeeId);
  if (!emp) {
    throw new Error('Selected employee/directory member was not found.');
  }
  const amt = roundMoney(params.amount);
  if (amt <= 0) {
    throw new Error('Amount must be greater than 0.');
  }
  if (!params.description?.trim()) {
    throw new Error('Please enter description/narration for this employee khata entry.');
  }

  let advAcc = db.accounts.find(a => a.id === ACCOUNT_IDS.EMPLOYEE_ADVANCES);
  if (!advAcc) {
    const seedAdv = initialChartOfAccounts.find(a => a.id === ACCOUNT_IDS.EMPLOYEE_ADVANCES);
    if (seedAdv && user.role === 'Owner') {
      advAcc = { ...seedAdv, currentBalance: 0 };
      db.accounts.push(advAcc);
    } else {
      advAcc = db.accounts.find(a => a.id === ACCOUNT_IDS.ACCOUNTS_RECEIVABLE) || db.accounts.find(a => a.category === 'Asset');
    }
  }
  if (!advAcc) {
    throw new Error('Employee Advances account was not found in Chart of Accounts.');
  }

  let expAcc = db.accounts.find(a => a.id === ACCOUNT_IDS.DAILY_EXPENSES) || db.accounts.find(a => a.id === 'ACC-502');
  const salaryAcc = db.accounts.find(a => a.id === 'ACC-504') || expAcc || advAcc;
  if (!expAcc) {
    const seedExp = initialChartOfAccounts.find(a => a.id === ACCOUNT_IDS.DAILY_EXPENSES);
    if (seedExp && user.role === 'Owner') {
      expAcc = { ...seedExp, currentBalance: 0 };
      db.accounts.push(expAcc);
    } else {
      expAcc = db.accounts.find(a => a.category === 'Expense') || advAcc;
    }
  }

  const prefix = params.entryType === 'Advance' ? 'EADV' : params.entryType === 'Repayment' ? 'EREC' : params.entryType === 'SalaryDeduction' ? 'ESAL' : 'EEXP';
  const voucherNumber = `${prefix}-${Date.now().toString().slice(-6)}`;
  const date = params.date || new Date().toISOString().split('T')[0];
  const method = params.paymentMethod || 'Cash';

  const voucher = buildEmployeeLedgerVoucher({
    voucherNumber,
    employeeId: emp.id,
    employeeName: emp.name,
    entryType: params.entryType,
    advanceAccountId: advAcc.id,
    advanceAccountName: advAcc.name,
    expenseAccountId: params.entryType === 'SalaryDeduction' ? salaryAcc.id : expAcc.id,
    expenseAccountName: params.entryType === 'SalaryDeduction' ? salaryAcc.name : expAcc.name,
    amount: amt,
    paymentMethod: method,
    date,
    description: params.description.trim(),
    createdBy: user.name,
    uid,
  });

  db.accounts = applyVoucherToAccounts(db.accounts, voucher.entries);
  db.vouchers.unshift(voucher);

  const batchOps: BatchWriteOp[] = [{ collection: 'vouchers', id: voucher.id, data: { ...voucher, orgId: ORG_ID } }];
  for (const entry of voucher.entries) {
    const acc = db.accounts.find(a => a.id === entry.accountId);
    if (acc) batchOps.push({ collection: 'accounts', id: acc.id, data: { ...acc, orgId: ORG_ID } });
  }

  saveDatabase(db);
  persistBatchIfLive(batchOps);
  logAuditAction(
    'Employee Khata',
    `Employee ${params.entryType}`,
    `Posted ${params.entryType} PKR ${amt.toLocaleString()} for ${emp.name} (${method}): ${params.description.trim()}`,
    voucher.id
  );
  return voucher;
}

export function getEmployeeKhataEntries(employeeId?: string): Array<{
  id: string;
  voucherNumber: string;
  date: string;
  employeeId: string;
  employeeName: string;
  entryType: 'Advance' | 'Repayment' | 'SalaryDeduction' | 'StaffExpense';
  debit: number;
  credit: number;
  expenseAmount: number;
  runningAdvanceBalance: number;
  paymentMethod: string;
  narration: string;
  createdBy: string;
}> {
  const vouchers = (getDatabase().vouchers || [])
    .filter(v => v.status === 'Posted' && v.partyType === 'Employee' && (!employeeId || v.partyId === employeeId))
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));

  const runningByEmp = new Map<string, number>();
  const rows = vouchers.map(v => {
    const empId = v.partyId || 'UNKNOWN';
    const ref = v.sourceRef || '';
    const entryType: 'Advance' | 'Repayment' | 'SalaryDeduction' | 'StaffExpense' =
      ref === 'EMPKH-Repayment'
        ? 'Repayment'
        : ref === 'EMPKH-SalaryDeduction'
          ? 'SalaryDeduction'
          : ref === 'EMPKH-StaffExpense' || v.voucherNumber.startsWith('EXP-')
            ? 'StaffExpense'
            : 'Advance';

    const debit = entryType === 'Advance' ? roundMoney(v.amount) : 0;
    const credit = entryType === 'Repayment' || entryType === 'SalaryDeduction' ? roundMoney(v.amount) : 0;
    const expenseAmount = entryType === 'StaffExpense' ? roundMoney(v.amount) : 0;
    const prevBal = runningByEmp.get(empId) || 0;
    const nextBal = roundMoney(prevBal + debit - credit);
    runningByEmp.set(empId, nextBal);

    return {
      id: v.id,
      voucherNumber: v.voucherNumber,
      date: v.date,
      employeeId: empId,
      employeeName: v.partyName || 'Staff',
      entryType,
      debit,
      credit,
      expenseAmount,
      runningAdvanceBalance: nextBal,
      paymentMethod: v.paymentMethod || 'Cash',
      narration: v.narration,
      createdBy: v.createdBy,
    };
  });

  return rows.reverse();
}

export function getEmployeeKhataSummary(): Array<{
  employeeId: string;
  employeeName: string;
  designation: string;
  totalAdvances: number;
  totalRepaidOrAdjusted: number;
  netAdvanceBalance: number;
  staffPettyExpenses: number;
}> {
  const employees = getDatabase().employees || [];
  const entries = getEmployeeKhataEntries();
  return employees
    .filter(e => (e.directoryType || 'Employee') === 'Employee' || entries.some(x => x.employeeId === e.id))
    .map(emp => {
      const mine = entries.filter(x => x.employeeId === emp.id);
      const totalAdvances = roundMoney(mine.reduce((s, r) => s + r.debit, 0));
      const totalRepaidOrAdjusted = roundMoney(mine.reduce((s, r) => s + r.credit, 0));
      const staffPettyExpenses = roundMoney(mine.reduce((s, r) => s + r.expenseAmount, 0));
      return {
        employeeId: emp.id,
        employeeName: emp.name,
        designation: emp.designation,
        totalAdvances,
        totalRepaidOrAdjusted,
        netAdvanceBalance: roundMoney(totalAdvances - totalRepaidOrAdjusted),
        staffPettyExpenses,
      };
    });
}

export function getDailyPettyCashEntries(dateFilter?: string): {
  entries: Array<{
    id: string;
    voucherNumber: string;
    date: string;
    category: 'Shop Petty Expense' | 'Staff Petty Expense' | 'Employee Cash Advance' | 'Operating Expense';
    partyName: string;
    paymentMethod: string;
    amount: number;
    narration: string;
    createdBy: string;
  }>;
  totalCashOut: number;
  totalBankOut: number;
} {
  const vouchers = (getDatabase().vouchers || []).filter(v => {
    if (v.status !== 'Posted' || v.voucherType !== 'Payment Voucher') return false;
    if (dateFilter && v.date !== dateFilter) return false;
    return (
      v.partyType === 'Expense' ||
      v.partyType === 'Employee' ||
      v.voucherNumber.startsWith('EXP-') ||
      v.entries.some(e => e.accountId === ACCOUNT_IDS.DAILY_EXPENSES || e.accountId === ACCOUNT_IDS.EMPLOYEE_ADVANCES)
    );
  });

  const entries = vouchers.map(v => {
    const isAdvance = v.sourceRef === 'EMPKH-Advance' || v.voucherNumber.startsWith('EADV-');
    const isStaffPetty = v.partyType === 'Employee' && !isAdvance;
    const isDailyShop = v.voucherNumber.startsWith('EXP-') || v.entries.some(e => e.accountId === ACCOUNT_IDS.DAILY_EXPENSES);
    return {
      id: v.id,
      voucherNumber: v.voucherNumber,
      date: v.date,
      category: (isAdvance
        ? 'Employee Cash Advance'
        : isStaffPetty
          ? 'Staff Petty Expense'
          : isDailyShop
            ? 'Shop Petty Expense'
            : 'Operating Expense') as 'Shop Petty Expense' | 'Staff Petty Expense' | 'Employee Cash Advance' | 'Operating Expense',
      partyName: v.partyName || 'Showroom Cash Counter',
      paymentMethod: v.paymentMethod || 'Cash',
      amount: roundMoney(v.amount),
      narration: v.narration,
      createdBy: v.createdBy,
    };
  });

  const totalCashOut = roundMoney(entries.filter(e => e.paymentMethod === 'Cash').reduce((s, e) => s + e.amount, 0));
  const totalBankOut = roundMoney(entries.filter(e => e.paymentMethod !== 'Cash').reduce((s, e) => s + e.amount, 0));

  return { entries, totalCashOut, totalBankOut };
}

export function reverseVoucher(voucherId: string, reason: string): Voucher {
  const db = getDatabase();
  const user = getActiveUser();
  const uid = getActorUid();
  const original = db.vouchers.find(v => v.id === voucherId);
  if (!original) {
    throw new Error('Voucher not found.');
  }
  if (original.status === 'Cancelled' || original.reversedByVoucherId) {
    throw new Error(`Voucher ${original.voucherNumber} has already been reversed/cancelled.`);
  }

  const reversal = buildReversalVoucher(original, reason, user.name, uid);
  db.accounts = applyVoucherToAccounts(db.accounts, reversal.entries);
  original.status = 'Cancelled';
  original.reversedByVoucherId = reversal.id;

  const batchOps: BatchWriteOp[] = [
    { collection: 'vouchers', id: original.id, data: { ...original, orgId: ORG_ID } },
    { collection: 'vouchers', id: reversal.id, data: { ...reversal, orgId: ORG_ID } },
  ];

  for (const entry of reversal.entries) {
    const acc = db.accounts.find(a => a.id === entry.accountId);
    if (acc) batchOps.push({ collection: 'accounts', id: acc.id, data: { ...acc, orgId: ORG_ID } });
  }

  if (original.partyId && !original.sourceRef) {
    if (original.partyType === 'Customer') {
      const cust = db.customers.find(c => c.id === original.partyId);
      if (cust) {
        if (original.voucherType === 'Receive Voucher') {
          cust.currentBalance = roundMoney(cust.currentBalance + original.amount);
        } else if (original.voucherType === 'Payment Voucher') {
          cust.currentBalance = roundMoney(cust.currentBalance - original.amount);
        }
        batchOps.push({ collection: 'customers', id: cust.id, data: { ...cust, orgId: ORG_ID } });
      }
    } else if (original.partyType === 'Supplier') {
      const supp = db.suppliers.find(s => s.id === original.partyId);
      if (supp) {
        if (original.voucherType === 'Payment Voucher') {
          supp.currentBalance = roundMoney(supp.currentBalance + original.amount);
        } else if (original.voucherType === 'Receive Voucher') {
          supp.currentBalance = roundMoney(supp.currentBalance - original.amount);
        }
        batchOps.push({ collection: 'suppliers', id: supp.id, data: { ...supp, orgId: ORG_ID } });
      }
    }
  }

  db.vouchers.unshift(reversal);
  saveDatabase(db);
  persistBatchIfLive(batchOps);
  logAuditAction('Accounting', 'Reverse Voucher', `Reversed voucher #${original.voucherNumber} via #${reversal.voucherNumber}. Reason: ${reason}`, original.id);
  return reversal;
}

export function getCustomerLedgerEntries(customerId: string): LedgerEntry[] {
  const db = getDatabase();
  const cust = db.customers.find(c => c.id === customerId);
  if (!cust) return [];

  const rawRows: (Omit<LedgerEntry, 'balance'> & { sortOrder: number })[] = [];

  rawRows.push({
    id: 'op-1',
    date: cust.createdAt,
    voucherNo: 'OPENING',
    voucherType: 'Opening Balance',
    description: 'Account Opening Balance',
    debit: cust.openingBalance > 0 ? cust.openingBalance : 0,
    credit: cust.openingBalance < 0 ? Math.abs(cust.openingBalance) : 0,
    partyId: customerId,
    partyType: 'Customer',
    sortOrder: 0,
  });

  const coveredSourceRefs = new Set<string>();

  db.sales
    .filter(s => s.customerId === customerId && s.status !== 'Cancelled')
    .forEach(s => {
      coveredSourceRefs.add(s.id);
      rawRows.push({
        id: `sale-${s.id}`,
        date: s.date,
        voucherNo: s.invoiceNumber,
        voucherType: 'Sales Invoice',
        description: `Sold: ${s.items.map(i => `${i.productName} (x${i.quantity})`).join(', ')}`,
        debit: roundMoney(s.grandTotal),
        credit: 0,
        partyId: customerId,
        partyType: 'Customer',
        sortOrder: 1,
      });

      if (s.paidAmount > 0) {
        rawRows.push({
          id: `pay-${s.id}`,
          date: s.date,
          voucherNo: s.invoiceNumber,
          voucherType: 'Receipt / Payment',
          description: `Payment received via ${s.paymentMethod}`,
          debit: 0,
          credit: roundMoney(s.paidAmount),
          partyId: customerId,
          partyType: 'Customer',
          sortOrder: 2,
        });
      }
    });

  (db.salesReturns || [])
    .filter(r => r.customerId === customerId && r.refundMethod === 'Credit Note')
    .forEach(r => {
      coveredSourceRefs.add(r.id);
      rawRows.push({
        id: `srtn-${r.id}`,
        date: r.date,
        voucherNo: r.returnNumber,
        voucherType: 'Sales Return',
        description: `Credit Note for Invoice #${r.originalInvoiceNo}`,
        debit: 0,
        credit: roundMoney(r.grandTotal),
        partyId: customerId,
        partyType: 'Customer',
        sortOrder: 3,
      });
    });

  (db.installments || [])
    .filter(i => i.customerId === customerId)
    .forEach(inst => {
      coveredSourceRefs.add(inst.id);
      if (inst.totalFinancedPayable > 0) {
        rawRows.push({
          id: `inst-open-${inst.id}`,
          date: inst.startDate,
          voucherNo: inst.accountNumber,
          voucherType: 'Installment Plan',
          description: `Installment: ${inst.productName} (${inst.durationMonths}m, Adv: PKR ${(inst.downPayment || 0).toLocaleString()})`,
          debit: roundMoney(inst.totalFinancedPayable),
          credit: 0,
          partyId: customerId,
          partyType: 'Customer',
          sortOrder: 1,
        });
      }
      const recoveredAgainstFinanced = roundMoney(
        Math.max(0, inst.totalFinancedPayable - inst.remainingBalance)
      );
      if (recoveredAgainstFinanced > 0) {
        const lastPaid = (inst.schedule || [])
          .filter(s => s.paidDate)
          .map(s => s.paidDate!)
          .sort()
          .pop();
        rawRows.push({
          id: `inst-rec-${inst.id}`,
          date: lastPaid || inst.startDate,
          voucherNo: inst.accountNumber,
          voucherType: 'Installment Recovery',
          description:
            inst.status === 'Closed Early'
              ? `Installment recoveries & early settlement (#${inst.accountNumber})`
              : `Installment payments received (#${inst.accountNumber})`,
          debit: 0,
          credit: recoveredAgainstFinanced,
          partyId: customerId,
          partyType: 'Customer',
          sortOrder: 2,
        });
      }
    });

  db.vouchers
    .filter(
      v =>
        v.partyId === customerId &&
        v.status !== 'Cancelled' &&
        !coveredSourceRefs.has(v.sourceRef || '') &&
        !v.sourceRef?.startsWith('INV-') &&
        !v.sourceRef?.startsWith('REV-')
    )
    .forEach(v => {
      const isBounceOrCharge =
        v.voucherType === 'Payment Voucher' ||
        v.sourceRef?.startsWith('BOUNCE-') ||
        v.entries.some(
          e =>
            (e.accountId === ACCOUNT_IDS.ACCOUNTS_RECEIVABLE || e.accountId === ACCOUNT_IDS.INSTALLMENT_RECEIVABLE) &&
            e.debit > 0
        );
      rawRows.push({
        id: `vouch-${v.id}`,
        date: v.date,
        voucherNo: v.voucherNumber,
        voucherType: v.voucherType,
        description: v.narration,
        debit: isBounceOrCharge ? roundMoney(v.amount) : 0,
        credit: isBounceOrCharge ? 0 : roundMoney(v.amount),
        partyId: customerId,
        partyType: 'Customer',
        sortOrder: 4,
      });
    });

  rawRows.sort((a, b) => a.date.localeCompare(b.date) || a.sortOrder - b.sortOrder);

  let runningBalance = 0;
  return rawRows.map(({ sortOrder: _s, ...row }) => {
    runningBalance = roundMoney(runningBalance + row.debit - row.credit);
    return { ...row, balance: runningBalance };
  });
}

export function getSupplierLedgerEntries(supplierId: string): LedgerEntry[] {
  const db = getDatabase();
  const supp = db.suppliers.find(s => s.id === supplierId);
  if (!supp) return [];

  const rawRows: (Omit<LedgerEntry, 'balance'> & { sortOrder: number })[] = [];

  rawRows.push({
    id: 'op-supp-1',
    date: supp.createdAt,
    voucherNo: 'OPENING',
    voucherType: 'Opening Balance',
    description: 'Initial Opening Balance',
    debit: supp.openingBalance < 0 ? Math.abs(supp.openingBalance) : 0,
    credit: supp.openingBalance > 0 ? supp.openingBalance : 0,
    partyId: supplierId,
    partyType: 'Supplier',
    sortOrder: 0,
  });

  const coveredSourceRefs = new Set<string>();

  db.purchases
    .filter(p => p.supplierId === supplierId && p.status !== 'Draft')
    .forEach(p => {
      coveredSourceRefs.add(p.id);
      rawRows.push({
        id: `pur-${p.id}`,
        date: p.date,
        voucherNo: p.invoiceNumber,
        voucherType: 'Purchase Invoice',
        description: `Purchased: ${p.items.map(i => `${i.productName} (x${i.quantity})`).join(', ')}`,
        debit: 0,
        credit: roundMoney(p.grandTotal),
        partyId: supplierId,
        partyType: 'Supplier',
        sortOrder: 1,
      });

      if (p.paidAmount > 0) {
        rawRows.push({
          id: `pur-pay-${p.id}`,
          date: p.date,
          voucherNo: p.invoiceNumber,
          voucherType: 'Payment Voucher',
          description: `Paid via ${p.paymentMethod}`,
          debit: roundMoney(p.paidAmount),
          credit: 0,
          partyId: supplierId,
          partyType: 'Supplier',
          sortOrder: 2,
        });
      }
    });

  (db.purchaseReturns || [])
    .filter(r => r.supplierId === supplierId && r.refundMethod === 'Deduct Payable')
    .forEach(r => {
      coveredSourceRefs.add(r.id);
      rawRows.push({
        id: `prtn-${r.id}`,
        date: r.date,
        voucherNo: r.returnNumber,
        voucherType: 'Purchase Return',
        description: `Debit Note against Purchase #${r.originalPurchaseNo}`,
        debit: roundMoney(r.grandTotal),
        credit: 0,
        partyId: supplierId,
        partyType: 'Supplier',
        sortOrder: 3,
      });
    });

  db.vouchers
    .filter(
      v =>
        v.partyId === supplierId &&
        v.status !== 'Cancelled' &&
        !coveredSourceRefs.has(v.sourceRef || '') &&
        !v.sourceRef?.startsWith('PINV-') &&
        !v.sourceRef?.startsWith('REV-')
    )
    .forEach(v => {
      const isCreditPayableIncrease =
        v.voucherType === 'Receive Voucher' ||
        v.sourceRef?.startsWith('BOUNCE-') ||
        v.entries.some(e => e.accountId === ACCOUNT_IDS.ACCOUNTS_PAYABLE && e.credit > 0);
      rawRows.push({
        id: `vouch-supp-${v.id}`,
        date: v.date,
        voucherNo: v.voucherNumber,
        voucherType: v.voucherType,
        description: v.narration,
        debit: isCreditPayableIncrease ? 0 : roundMoney(v.amount),
        credit: isCreditPayableIncrease ? roundMoney(v.amount) : 0,
        partyId: supplierId,
        partyType: 'Supplier',
        sortOrder: 4,
      });
    });

  rawRows.sort((a, b) => a.date.localeCompare(b.date) || a.sortOrder - b.sortOrder);

  let runningBalance = 0;
  return rawRows.map(({ sortOrder: _s, ...row }) => {
    runningBalance = roundMoney(runningBalance + row.credit - row.debit);
    return { ...row, balance: runningBalance };
  });
}

// ---------------- CHEQUES ----------------

export function getCheques(): ChequeRecord[] {
  return getDatabase().cheques;
}

export function saveCheque(cheque: ChequeRecord): void {
  const db = getDatabase();
  const payload = { ...cheque, id: sanitizeDocId(cheque.id), orgId: ORG_ID };
  const idx = db.cheques.findIndex(c => c.id === payload.id);
  if (idx >= 0) {
    db.cheques[idx] = payload;
    logAuditAction('Cheques', 'Update Cheque', `Updated cheque #${payload.chequeNumber} status: ${payload.status}`, payload.id);
  } else {
    db.cheques.unshift(payload);
    logAuditAction('Cheques', 'New Cheque', `Recorded ${payload.type} cheque #${payload.chequeNumber} amount PKR ${payload.amount.toLocaleString()}`, payload.id);
  }
  saveDatabase(db);
  persistBatchIfLive([{ collection: 'cheques', id: payload.id, data: payload }]);
}

export function clearChequeWithAccounting(chequeId: string, clearanceDate: string, bankAccountId?: string): boolean {
  const db = getDatabase();
  const user = getActiveUser();
  const uid = getActorUid();
  const cheque = db.cheques.find(c => c.id === chequeId);
  if (!cheque || cheque.status === 'Cleared') return false;

  cheque.status = 'Cleared';
  cheque.clearanceDate = clearanceDate;
  if (bankAccountId) cheque.bankAccountId = bankAccountId;

  const bankAcc = db.accounts.find(a => a.id === (bankAccountId || cheque.bankAccountId || ACCOUNT_IDS.MEEZAN_BANK));
  const voucher = buildChequeClearanceVoucher(
    cheque,
    clearanceDate,
    user.name,
    uid,
    bankAcc ? { id: bankAcc.id, name: bankAcc.name } : undefined
  );
  db.accounts = applyVoucherToAccounts(db.accounts, voucher.entries);
  db.vouchers.unshift(voucher);

  const batchOps: BatchWriteOp[] = [
    { collection: 'cheques', id: cheque.id, data: { ...cheque, orgId: ORG_ID } },
    { collection: 'vouchers', id: voucher.id, data: { ...voucher, orgId: ORG_ID } },
  ];
  for (const entry of voucher.entries) {
    const acc = db.accounts.find(a => a.id === entry.accountId);
    if (acc) batchOps.push({ collection: 'accounts', id: acc.id, data: { ...acc, orgId: ORG_ID } });
  }

  if (cheque.partyId) {
    if (cheque.type === 'Received') {
      const cust = db.customers.find(c => c.id === cheque.partyId);
      if (cust) {
        cust.currentBalance = Math.max(0, roundMoney(cust.currentBalance - cheque.amount));
        batchOps.push({ collection: 'customers', id: cust.id, data: { ...cust, orgId: ORG_ID } });
      }
    } else {
      const supp = db.suppliers.find(s => s.id === cheque.partyId);
      if (supp) {
        supp.currentBalance = Math.max(0, roundMoney(supp.currentBalance - cheque.amount));
        batchOps.push({ collection: 'suppliers', id: supp.id, data: { ...supp, orgId: ORG_ID } });
      }
    }
  }

  saveDatabase(db);
  persistBatchIfLive(batchOps);
  logAuditAction('Cheques', 'Clear Cheque', `Cheque #${cheque.chequeNumber} (${cheque.type}) cleared through ${bankAcc?.name || cheque.bankName} for PKR ${cheque.amount.toLocaleString()}`, cheque.id);
  return true;
}

export function bounceChequeWithAccounting(chequeId: string, bounceDate: string, reason?: string): boolean {
  const db = getDatabase();
  const user = getActiveUser();
  const uid = getActorUid();
  const cheque = db.cheques.find(c => c.id === chequeId);
  if (!cheque || cheque.status === 'Bounced' || cheque.status === 'Cancelled') return false;

  const wasCleared = cheque.status === 'Cleared';
  cheque.status = 'Bounced';
  cheque.clearanceDate = bounceDate;
  cheque.reconciled = false;
  if (reason) {
    cheque.remarks = `${cheque.remarks ? `${cheque.remarks} | ` : ''}[Bounced: ${reason}]`;
  }

  const batchOps: BatchWriteOp[] = [
    { collection: 'cheques', id: cheque.id, data: { ...cheque, orgId: ORG_ID } },
  ];

  if (wasCleared) {
    const bankAcc = db.accounts.find(a => a.id === (cheque.bankAccountId || ACCOUNT_IDS.MEEZAN_BANK));
    const voucher = buildChequeBounceVoucher(
      cheque,
      bounceDate,
      user.name,
      uid,
      bankAcc ? { id: bankAcc.id, name: bankAcc.name } : undefined
    );
    db.accounts = applyVoucherToAccounts(db.accounts, voucher.entries);
    db.vouchers.unshift(voucher);
    batchOps.push({ collection: 'vouchers', id: voucher.id, data: { ...voucher, orgId: ORG_ID } });
    for (const entry of voucher.entries) {
      const acc = db.accounts.find(a => a.id === entry.accountId);
      if (acc) batchOps.push({ collection: 'accounts', id: acc.id, data: { ...acc, orgId: ORG_ID } });
    }

    if (cheque.partyId) {
      if (cheque.type === 'Received') {
        const cust = db.customers.find(c => c.id === cheque.partyId);
        if (cust) {
          cust.currentBalance = roundMoney(cust.currentBalance + cheque.amount);
          batchOps.push({ collection: 'customers', id: cust.id, data: { ...cust, orgId: ORG_ID } });
        }
      } else {
        const supp = db.suppliers.find(s => s.id === cheque.partyId);
        if (supp) {
          supp.currentBalance = roundMoney(supp.currentBalance + cheque.amount);
          batchOps.push({ collection: 'suppliers', id: supp.id, data: { ...supp, orgId: ORG_ID } });
        }
      }
    }
  }

  saveDatabase(db);
  persistBatchIfLive(batchOps);
  logAuditAction('Cheques', 'Bounce Cheque', `Marked ${cheque.type} cheque #${cheque.chequeNumber} as Bounced.${wasCleared ? ' Reversal entry posted.' : ''} ${reason || ''}`, cheque.id);
  return true;
}

export function reconcileCheque(chequeId: string, reconciledDate: string, reconciled: boolean = true): boolean {
  const db = getDatabase();
  const cheque = db.cheques.find(c => c.id === chequeId);
  if (!cheque) return false;
  cheque.reconciled = reconciled;
  cheque.reconciledDate = reconciled ? reconciledDate : undefined;
  saveDatabase(db);
  persistBatchIfLive([{ collection: 'cheques', id: cheque.id, data: { ...cheque, orgId: ORG_ID } }]);
  logAuditAction('Cheques', 'Reconcile Cheque', `${reconciled ? 'Reconciled' : 'Unreconciled'} cheque #${cheque.chequeNumber} on ${reconciledDate}`, cheque.id);
  return true;
}

// ---------------- TARGETS ----------------

export function getTargets(): Target[] {
  const db = getDatabase();
  return db.targets.map(t => {
    let actualAchieved = 0;
    if (t.targetType === 'Sales') {
      const monthSales = db.sales.filter(s => s.date.startsWith(t.monthYear));
      if (t.assignedTo === 'Showroom Overall' || t.assignedTo === 'Showroom') {
        actualAchieved = monthSales.reduce((sum, s) => sum + s.grandTotal, 0);
      } else {
        actualAchieved = monthSales.filter(s => s.salesPerson === t.assignedTo).reduce((sum, s) => sum + s.grandTotal, 0);
      }
    } else if (t.targetType === 'Recovery') {
      const monthInstallments = db.installments.filter(inst => {
        if (t.assignedTo === 'Showroom Overall' || t.assignedTo === 'Showroom') return true;
        return inst.recoveryOfficerName === t.assignedTo || inst.recoveryOfficerId === t.assignedTo;
      });
      actualAchieved = monthInstallments.reduce((sum, inst) => {
        const monthPaid = inst.schedule
          .filter(s => s.paidDate && s.paidDate.startsWith(t.monthYear))
          .reduce((itemSum, s) => itemSum + s.paidAmount, 0);
        return sum + monthPaid;
      }, 0);
    }

    const isAchieved = actualAchieved >= t.targetAmount && t.targetAmount > 0;
    return {
      ...t,
      achievedAmount: actualAchieved,
      status: isAchieved ? 'Achieved' : 'In Progress',
    };
  });
}

export function saveTarget(target: Target): void {
  const db = getDatabase();
  const payload = { ...target, id: sanitizeDocId(target.id), orgId: ORG_ID };
  const idx = db.targets.findIndex(t => t.id === payload.id);
  if (idx >= 0) {
    db.targets[idx] = payload;
  } else {
    db.targets.push(payload);
  }
  saveDatabase(db);
  persistBatchIfLive([{ collection: 'targets', id: payload.id, data: payload }]);
  logAuditAction('Targets', 'Target Updated', `Saved ${payload.targetType} target for ${payload.assignedTo} (PKR ${payload.targetAmount.toLocaleString()})`, payload.id);
}

// ---------------- REPORTS ANALYTICS HELPERS ----------------

export function getDateWiseProfitReport(startDate?: string, endDate?: string) {
  const db = getDatabase();
  const filteredSales = db.sales.filter(s => {
    if (s.status === 'Returned' || s.status === 'Cancelled') return false;
    if (startDate && s.date < startDate) return false;
    if (endDate && s.date > endDate) return false;
    return true;
  });

  const byDate = new Map<string, { date: string; invoices: number; revenue: number; cogs: number; grossProfit: number }>();
  for (const s of filteredSales) {
    const cogs = roundMoney(s.items.reduce((sum, i) => sum + (i.costPrice || 0) * i.quantity, 0));
    const rev = roundMoney(s.grandTotal);
    const cur = byDate.get(s.date) || { date: s.date, invoices: 0, revenue: 0, cogs: 0, grossProfit: 0 };
    cur.invoices += 1;
    cur.revenue = roundMoney(cur.revenue + rev);
    cur.cogs = roundMoney(cur.cogs + cogs);
    cur.grossProfit = roundMoney(cur.revenue - cur.cogs);
    byDate.set(s.date, cur);
  }
  return Array.from(byDate.values()).sort((a, b) => b.date.localeCompare(a.date));
}

export function getBrandWiseStockReport() {
  const db = getDatabase();
  const byBrand = new Map<string, { brand: string; skuCount: number; totalUnits: number; costValue: number; retailValue: number; potentialMargin: number }>();
  for (const p of db.products) {
    const cur = byBrand.get(p.brand) || { brand: p.brand, skuCount: 0, totalUnits: 0, costValue: 0, retailValue: 0, potentialMargin: 0 };
    cur.skuCount += 1;
    cur.totalUnits += p.stockQuantity;
    cur.costValue = roundMoney(cur.costValue + p.purchasePrice * p.stockQuantity);
    cur.retailValue = roundMoney(cur.retailValue + p.retailPrice * p.stockQuantity);
    cur.potentialMargin = roundMoney(cur.retailValue - cur.costValue);
    byBrand.set(p.brand, cur);
  }
  return Array.from(byBrand.values()).sort((a, b) => b.costValue - a.costValue);
}

export function getMonthlyReceivedReport(monthYear: string) {
  const db = getDatabase();
  const cashSalesReceived = db.sales
    .filter(s => s.date.startsWith(monthYear) && s.paidAmount > 0)
    .map(s => ({
      date: s.date,
      source: 'POS / Sales Spot Receipt',
      ref: s.invoiceNumber,
      party: s.customerName,
      method: s.paymentMethod,
      amount: s.paidAmount,
    }));

  const installmentReceived = db.vouchers
    .filter(v => v.date.startsWith(monthYear) && v.voucherType === 'Receive Voucher')
    .map(v => ({
      date: v.date,
      source: v.narration.includes('Installment') ? 'Installment Recovery' : 'Customer Receive Voucher',
      ref: v.voucherNumber,
      party: v.partyName || 'Customer',
      method: v.paymentMethod || 'Cash',
      amount: v.amount,
    }));

  return [...cashSalesReceived, ...installmentReceived].sort((a, b) => b.date.localeCompare(a.date));
}

export function getCashBookEntries(startDate?: string, endDate?: string): CashBankBookRow[] {
  return getAccountBookEntries(ACCOUNT_IDS.CASH, startDate, endDate);
}

export function getBankBookEntries(bankAccountId: string = ACCOUNT_IDS.MEEZAN_BANK, startDate?: string, endDate?: string): CashBankBookRow[] {
  return getAccountBookEntries(bankAccountId, startDate, endDate);
}

function getAccountBookEntries(accountId: string, startDate?: string, endDate?: string): CashBankBookRow[] {
  const db = getDatabase();
  const raw: Omit<CashBankBookRow, 'runningBalance'>[] = [];

  for (const v of db.vouchers) {
    if (v.status === 'Cancelled') continue;
    if (startDate && v.date < startDate) continue;
    if (endDate && v.date > endDate) continue;
    v.entries.forEach((e, idx) => {
      if (e.accountId === accountId && (e.debit > 0 || e.credit > 0)) {
        raw.push({
          id: `${v.id}-${idx}`,
          date: v.date,
          voucherNo: v.voucherNumber,
          voucherType: v.voucherType,
          accountId: e.accountId,
          accountName: e.accountName,
          partyName: v.partyName || 'Showroom / General',
          narration: e.narration || v.narration,
          receiptDebit: roundMoney(e.debit || 0),
          paymentCredit: roundMoney(e.credit || 0),
        });
      }
    });
  }

  raw.sort((a, b) => a.date.localeCompare(b.date));
  let running = 0;
  return raw.map(row => {
    running = roundMoney(running + row.receiptDebit - row.paymentCredit);
    return { ...row, runningBalance: running };
  });
}

export function getGeneralLedgerEntries(accountId?: string, startDate?: string, endDate?: string): GeneralLedgerRow[] {
  const db = getDatabase();
  const accMap = new Map(db.accounts.map(a => [a.id, a]));
  const raw: Omit<GeneralLedgerRow, 'runningBalance'>[] = [];

  for (const v of db.vouchers) {
    if (v.status === 'Cancelled') continue;
    if (startDate && v.date < startDate) continue;
    if (endDate && v.date > endDate) continue;
    v.entries.forEach((e, idx) => {
      if (accountId && e.accountId !== accountId) return;
      const acc = accMap.get(e.accountId);
      raw.push({
        id: `${v.id}-${idx}`,
        date: v.date,
        voucherNo: v.voucherNumber,
        voucherType: v.voucherType,
        accountId: e.accountId,
        accountCode: acc?.code || '-',
        accountName: acc?.name || e.accountName,
        partyName: v.partyName || 'General',
        narration: e.narration || v.narration,
        debit: roundMoney(e.debit || 0),
        credit: roundMoney(e.credit || 0),
      });
    });
  }

  raw.sort((a, b) => a.date.localeCompare(b.date));
  const runningPerAccount = new Map<string, number>();
  return raw.map(row => {
    const acc = accMap.get(row.accountId);
    const isDebitNormal = !acc || acc.category === 'Asset' || acc.category === 'Expense';
    const prev = runningPerAccount.get(row.accountId) || 0;
    const next = roundMoney(prev + (isDebitNormal ? row.debit - row.credit : row.credit - row.debit));
    runningPerAccount.set(row.accountId, next);
    return { ...row, runningBalance: next };
  });
}

export function getHeadWiseBalanceReport() {
  const accounts = getChartOfAccounts();
  const rows = accounts.map(acc => {
    const isDebitNormal = acc.category === 'Asset' || acc.category === 'Expense';
    const bal = roundMoney(acc.currentBalance);
    return {
      id: acc.id,
      code: acc.code,
      name: acc.name,
      category: acc.category,
      subCategory: acc.subCategory,
      debit: isDebitNormal ? (bal >= 0 ? bal : 0) : bal < 0 ? Math.abs(bal) : 0,
      credit: !isDebitNormal ? (bal >= 0 ? bal : 0) : bal < 0 ? Math.abs(bal) : 0,
      balance: bal,
    };
  });

  const totalDebit = roundMoney(rows.reduce((s, r) => s + r.debit, 0));
  const totalCredit = roundMoney(rows.reduce((s, r) => s + r.credit, 0));
  return {
    rows,
    totalDebit,
    totalCredit,
    isBalanced: Math.abs(totalDebit - totalCredit) < 0.5,
  };
}

export function getBalanceSheetStatement(): BalanceSheetReport {
  const accounts = getChartOfAccounts();
  const toSection = (cat: AccountHead['category']): BalanceSheetSectionRow[] =>
    accounts
      .filter(a => a.category === cat)
      .map(a => ({ id: a.id, code: a.code, name: a.name, subCategory: a.subCategory, balance: roundMoney(a.currentBalance) }));

  const assets = toSection('Asset');
  const liabilities = toSection('Liability');
  const equity = toSection('Equity');

  const incomeTotal = roundMoney(accounts.filter(a => a.category === 'Income').reduce((s, a) => s + a.currentBalance, 0));
  const expenseTotal = roundMoney(accounts.filter(a => a.category === 'Expense').reduce((s, a) => s + a.currentBalance, 0));
  const netIncome = roundMoney(incomeTotal - expenseTotal);

  const assetsTotal = roundMoney(assets.reduce((s, a) => s + a.balance, 0));
  const liabilitiesTotal = roundMoney(liabilities.reduce((s, a) => s + a.balance, 0));
  const equityTotal = roundMoney(equity.reduce((s, a) => s + a.balance, 0) + netIncome);
  const liabilitiesAndEquityTotal = roundMoney(liabilitiesTotal + equityTotal);

  return {
    assets,
    liabilities,
    equity,
    netIncome,
    assetsTotal,
    liabilitiesTotal,
    equityTotal,
    liabilitiesAndEquityTotal,
    isBalanced: Math.abs(assetsTotal - liabilitiesAndEquityTotal) < 0.5,
  };
}

export function getCashFlowStatement(): CashFlowReport {
  const db = getDatabase();
  const cashAccountIds = new Set(
    db.accounts.filter(a => a.subCategory === 'Cash & Bank' || a.id === ACCOUNT_IDS.CASH || a.id === ACCOUNT_IDS.MEEZAN_BANK || a.id === ACCOUNT_IDS.ALFALAH_BANK).map(a => a.id)
  );

  let operatingInflows = 0;
  let operatingOutflows = 0;
  let investingCashFlow = 0;
  let financingCashFlow = 0;

  for (const v of db.vouchers) {
    if (v.status === 'Cancelled') continue;
    let cashDelta = 0;
    let touchesFixedAsset = false;
    let touchesEquity = false;

    for (const e of v.entries) {
      if (cashAccountIds.has(e.accountId)) {
        cashDelta += roundMoney(e.debit - e.credit);
      } else {
        const acc = db.accounts.find(a => a.id === e.accountId);
        if (acc?.subCategory === 'Fixed Assets') touchesFixedAsset = true;
        if (acc?.category === 'Equity') touchesEquity = true;
      }
    }

    if (Math.abs(cashDelta) < 0.01) continue;
    if (touchesFixedAsset) {
      investingCashFlow = roundMoney(investingCashFlow + cashDelta);
    } else if (touchesEquity) {
      financingCashFlow = roundMoney(financingCashFlow + cashDelta);
    } else if (cashDelta > 0) {
      operatingInflows = roundMoney(operatingInflows + cashDelta);
    } else {
      operatingOutflows = roundMoney(operatingOutflows + Math.abs(cashDelta));
    }
  }

  const netOperatingCashFlow = roundMoney(operatingInflows - operatingOutflows);
  const netCashChange = roundMoney(netOperatingCashFlow + investingCashFlow + financingCashFlow);
  const endingCashAndBank = roundMoney(
    db.accounts.filter(a => cashAccountIds.has(a.id)).reduce((s, a) => s + a.currentBalance, 0)
  );

  return {
    operatingInflows,
    operatingOutflows,
    netOperatingCashFlow,
    investingCashFlow,
    financingCashFlow,
    netCashChange,
    endingCashAndBank,
  };
}

export function getInventoryReportsData() {
  const db = getDatabase();
  const products = db.products || [];
  const warehouses = db.warehouses || [];

  const stockValuation = products.map(p => {
    const costValue = roundMoney(p.purchasePrice * p.stockQuantity);
    const retailValue = roundMoney(p.retailPrice * p.stockQuantity);
    const wholesaleValue = roundMoney((p.wholesalePrice ?? p.minSalePrice ?? p.retailPrice) * p.stockQuantity);
    return {
      id: p.id,
      sku: p.sku,
      name: p.name,
      brand: p.brand,
      category: p.category,
      warehouseName: p.warehouseName || 'Main Showroom',
      stockQuantity: p.stockQuantity,
      damagedQuantity: p.damagedQuantity || 0,
      purchasePrice: p.purchasePrice,
      retailPrice: p.retailPrice,
      wholesalePrice: p.wholesalePrice ?? p.minSalePrice ?? p.retailPrice,
      costValue,
      retailValue,
      wholesaleValue,
      potentialMargin: roundMoney(retailValue - costValue),
    };
  });

  const brandWise = getBrandWiseStockReport();

  const catMap = new Map<string, { category: string; models: number; units: number; costValue: number; retailValue: number }>();
  for (const p of products) {
    const cur = catMap.get(p.category) || { category: p.category, models: 0, units: 0, costValue: 0, retailValue: 0 };
    cur.models += 1;
    cur.units += p.stockQuantity;
    cur.costValue = roundMoney(cur.costValue + p.purchasePrice * p.stockQuantity);
    cur.retailValue = roundMoney(cur.retailValue + p.retailPrice * p.stockQuantity);
    catMap.set(p.category, cur);
  }
  const categoryWise = Array.from(catMap.values()).sort((a, b) => b.costValue - a.costValue);

  const lowStockReorder = products.filter(p => p.stockQuantity <= (p.reorderLevel ?? p.minStockLevel));
  const outOfStock = products.filter(p => p.stockQuantity <= 0);
  const serializedUnits = products.flatMap(p =>
    (p.serials || []).map(s => ({
      ...s,
      sku: p.sku,
      brand: p.brand,
      category: p.category,
      engineNumber: s.engineNumber || p.engineNumber,
      chassisNumber: s.chassisNumber || p.chassisNumber,
      registrationNumber: s.registrationNumber || p.registrationNumber,
    }))
  );
  const damagedAndReturned = products.filter(
    p => (p.damagedQuantity || 0) > 0 || (p.serials || []).some(s => s.status === 'Damaged' || s.status === 'Returned')
  );

  const stockMovementSummary = products.map(p => {
    const qtyPurchased = db.purchases.reduce(
      (s, pur) => s + pur.items.filter(i => i.productId === p.id).reduce((q, i) => q + i.quantity, 0),
      0
    );
    const qtySold = db.sales
      .filter(sa => sa.status !== 'Cancelled')
      .reduce((s, sa) => s + sa.items.filter(i => i.productId === p.id).reduce((q, i) => q + i.quantity, 0), 0);
    const qtyReturned = (db.salesReturns || []).reduce(
      (s, r) => s + r.items.filter(i => i.productId === p.id).reduce((q, i) => q + i.quantity, 0),
      0
    );
    return {
      productId: p.id,
      sku: p.sku,
      name: p.name,
      openingStock: p.openingStock || 0,
      qtyPurchased,
      qtySold,
      qtyReturned,
      closingStock: p.stockQuantity,
    };
  });

  const whMap = new Map<string, { warehouseId: string; warehouseName: string; models: number; units: number; costValue: number }>();
  for (const w of warehouses) {
    whMap.set(w.id, { warehouseId: w.id, warehouseName: w.name, models: 0, units: 0, costValue: 0 });
  }
  for (const p of products) {
    const wId = p.warehouseId || 'MAIN';
    const wName = p.warehouseName || 'Main Showroom';
    const cur = whMap.get(wId) || { warehouseId: wId, warehouseName: wName, models: 0, units: 0, costValue: 0 };
    cur.models += 1;
    cur.units += p.stockQuantity;
    cur.costValue = roundMoney(cur.costValue + p.purchasePrice * p.stockQuantity);
    whMap.set(wId, cur);
  }
  const warehouseWiseStock = Array.from(whMap.values());

  const marginAndPricingAnalysis = products.map(p => {
    const margin = roundMoney(p.retailPrice - p.purchasePrice);
    const marginPct = p.retailPrice > 0 ? Math.round((margin / p.retailPrice) * 1000) / 10 : 0;
    const wholesale = p.wholesalePrice ?? p.minSalePrice ?? p.retailPrice;
    return {
      id: p.id,
      name: p.name,
      brand: p.brand,
      purchasePrice: p.purchasePrice,
      wholesalePrice: wholesale,
      retailPrice: p.retailPrice,
      unitMargin: margin,
      marginPercent: marginPct,
    };
  });

  return {
    stockValuation,
    brandWise,
    categoryWise,
    lowStockReorder,
    outOfStock,
    serializedUnits,
    damagedAndReturned,
    stockMovementSummary,
    warehouseWiseStock,
    marginAndPricingAnalysis,
  };
}

export function getInstallmentReportsData(asOfDate: string = new Date().toISOString().split('T')[0]) {
  const db = getDatabase();
  const accounts = db.installments || [];
  const commitments = db.installmentCommitments || [];

  const activeAccounts = accounts.filter(a => a.status === 'Active');
  const completedAccounts = accounts.filter(a => a.status === 'Completed');
  const closedEarlyAccounts = accounts.filter(a => a.status === 'Closed Early');
  const overdueAccounts = accounts.filter(a => a.status === 'Overdue');
  const defaultedAccounts = accounts.filter(a => a.status === 'Defaulted');

  const horizon30 = new Date(asOfDate);
  horizon30.setDate(horizon30.getDate() + 30);
  const horizonStr = horizon30.toISOString().split('T')[0];

  const upcomingDues = accounts.flatMap(a =>
    a.schedule
      .filter(s => s.status !== 'Paid' && s.dueDate >= asOfDate && s.dueDate <= horizonStr)
      .map(s => ({
        accountNumber: a.accountNumber,
        customerName: a.customerName,
        customerPhone: a.customerPhone,
        officer: a.recoveryOfficerName,
        installmentNumber: s.installmentNumber,
        dueDate: s.dueDate,
        remainingAmount: s.remainingAmount,
      }))
  );

  const dueToday = upcomingDues.filter(u => u.dueDate === asOfDate);

  const officerMap = new Map<string, { officerName: string; accountCount: number; financedTotal: number; collectedTotal: number; remainingTotal: number; overdueCount: number }>();
  for (const a of accounts) {
    const key = a.recoveryOfficerName || 'Unassigned';
    const cur = officerMap.get(key) || { officerName: key, accountCount: 0, financedTotal: 0, collectedTotal: 0, remainingTotal: 0, overdueCount: 0 };
    cur.accountCount += 1;
    cur.financedTotal = roundMoney(cur.financedTotal + a.totalPayableWithDown);
    cur.collectedTotal = roundMoney(cur.collectedTotal + a.totalReceived);
    cur.remainingTotal = roundMoney(cur.remainingTotal + a.remainingBalance);
    if (a.status === 'Overdue' || a.status === 'Defaulted') cur.overdueCount += 1;
    officerMap.set(key, cur);
  }
  const officerPerformance = Array.from(officerMap.values());

  const recoveryCollections = accounts.flatMap(a =>
    a.schedule
      .filter(s => s.paidAmount > 0 && s.paidDate)
      .map(s => ({
        accountNumber: a.accountNumber,
        customerName: a.customerName,
        receiptNo: s.receiptNo || '-',
        paidDate: s.paidDate!,
        installmentNumber: s.installmentNumber,
        paidAmount: s.paidAmount,
        officer: a.recoveryOfficerName,
      }))
  ).sort((a, b) => b.paidDate.localeCompare(a.paidDate));

  const guarantorDirectory = accounts.map(a => ({
    accountNumber: a.accountNumber,
    customerName: a.customerName,
    guarantor1Name: a.guarantor1Name || '—',
    guarantor1FatherName: a.guarantor1FatherName || '—',
    guarantor1Phone: a.guarantor1Phone || '—',
    guarantor1Cnic: a.guarantor1Cnic || '—',
    guarantor1Relation: a.guarantor1Relation || '—',
    guarantor1Address: a.guarantor1Address || '—',
    guarantor2Name: a.guarantor2Name || '—',
    guarantor2FatherName: a.guarantor2FatherName || '—',
    guarantor2Phone: a.guarantor2Phone || '—',
    guarantor2Cnic: a.guarantor2Cnic || '—',
    guarantor2Relation: a.guarantor2Relation || '—',
    guarantor2Address: a.guarantor2Address || '—',
  }));

  const sectorMap = new Map<string, { sector: string; accounts: number; totalRemaining: number; overdueAccounts: number }>();
  for (const a of accounts) {
    const sec = [a.locationSector, a.subArea].filter(Boolean).join(' / ') || 'General Showroom Area';
    const cur = sectorMap.get(sec) || { sector: sec, accounts: 0, totalRemaining: 0, overdueAccounts: 0 };
    cur.accounts += 1;
    cur.totalRemaining = roundMoney(cur.totalRemaining + a.remainingBalance);
    if (a.status === 'Overdue' || a.status === 'Defaulted') cur.overdueAccounts += 1;
    sectorMap.set(sec, cur);
  }
  const sectorWiseDistribution = Array.from(sectorMap.values());

  const prodMap = new Map<string, { productName: string; count: number; cashTotal: number; markupTotal: number; remaining: number }>();
  for (const a of accounts) {
    const cur = prodMap.get(a.productName) || { productName: a.productName, count: 0, cashTotal: 0, markupTotal: 0, remaining: 0 };
    cur.count += 1;
    cur.cashTotal = roundMoney(cur.cashTotal + a.cashPrice);
    cur.markupTotal = roundMoney(cur.markupTotal + a.markupAmount);
    cur.remaining = roundMoney(cur.remaining + a.remainingBalance);
    prodMap.set(a.productName, cur);
  }
  const productBrandFinanced = Array.from(prodMap.values());

  const markupVsPrincipal = accounts.map(a => {
    const principalPaid = roundMoney(a.schedule.filter(s => s.status === 'Paid').reduce((sum, s) => sum + s.principalAmount, 0) + a.downPayment);
    const markupEarned = roundMoney(a.schedule.filter(s => s.status === 'Paid').reduce((sum, s) => sum + s.markupAmount, 0));
    return {
      accountNumber: a.accountNumber,
      customerName: a.customerName,
      cashPrice: a.cashPrice,
      markupAmount: a.markupAmount,
      principalPaid,
      markupEarned,
      remainingBalance: a.remainingBalance,
    };
  });

  const asOfMs = Date.parse(asOfDate);
  const agingBuckets = [
    { bucket: '1 - 30 Days Overdue', count: 0, amount: 0 },
    { bucket: '31 - 60 Days Overdue', count: 0, amount: 0 },
    { bucket: '61 - 90 Days Overdue', count: 0, amount: 0 },
    { bucket: '90+ Days Overdue', count: 0, amount: 0 },
  ];
  for (const a of accounts) {
    for (const s of a.schedule) {
      if (s.status !== 'Paid' && s.dueDate < asOfDate && s.remainingAmount > 0) {
        const diffDays = Math.floor((asOfMs - Date.parse(s.dueDate)) / (1000 * 60 * 60 * 24));
        const idx = diffDays <= 30 ? 0 : diffDays <= 60 ? 1 : diffDays <= 90 ? 2 : 3;
        agingBuckets[idx].count += 1;
        agingBuckets[idx].amount = roundMoney(agingBuckets[idx].amount + s.remainingAmount);
      }
    }
  }

  const rescheduledPlans = accounts.filter(a => (a.rescheduleHistory?.length || 0) > 0);
  const defaulterFollowUpList = accounts
    .filter(a => getUnpaidOverdueMonthsCount(a, asOfDate) > 0 || a.status === 'Overdue' || a.status === 'Defaulted')
    .map(a => ({
      accountNumber: a.accountNumber,
      customerName: a.customerName,
      fatherName: a.customerFatherName || '—',
      mobile1: a.customerPhone,
      mobile2: a.mobile2 || '—',
      sector: a.locationSector || a.customerAddress,
      subArea: a.subArea || '—',
      unpaidOverdueMonths: getUnpaidOverdueMonthsCount(a, asOfDate),
      remainingBalance: a.remainingBalance,
      commitmentDate: a.commitmentDate || 'None',
      officer: a.recoveryOfficerName,
    }))
    .sort((a, b) => b.unpaidOverdueMonths - a.unpaidOverdueMonths || b.remainingBalance - a.remainingBalance);

  const downPaymentSummary = accounts.map(a => ({
    accountNumber: a.accountNumber,
    customerName: a.customerName,
    cashPrice: a.cashPrice,
    downPayment: a.downPayment,
    downPercent: a.cashPrice > 0 ? Math.round((a.downPayment / a.cashPrice) * 1000) / 10 : 0,
    financedAmount: a.financedAmount,
  }));

  const riskExposureReport = accounts
    .filter(a => a.remainingBalance > 0)
    .map(a => {
      const overdueCount = a.schedule.filter(s => s.status === 'Overdue' || (s.status !== 'Paid' && s.dueDate < asOfDate)).length;
      return {
        accountNumber: a.accountNumber,
        customerName: a.customerName,
        status: a.status,
        overdueInstallments: overdueCount,
        remainingBalance: a.remainingBalance,
        riskTier: a.status === 'Defaulted' || overdueCount >= 2 ? 'HIGH' : overdueCount === 1 ? 'MEDIUM' : 'LOW',
      };
    })
    .sort((a, b) => b.overdueInstallments - a.overdueInstallments || b.remainingBalance - a.remainingBalance);

  const customerPortfolioSummary = accounts.map(a => ({
    accountNumber: a.accountNumber,
    slipNo: a.slipNo || '—',
    customerName: a.customerName,
    profession: a.profession || '—',
    referenceName: a.referenceName || '—',
    totalPayableWithDown: a.totalPayableWithDown,
    totalReceived: a.totalReceived,
    remainingBalance: a.remainingBalance,
    status: a.status,
  }));

  const officerAreaMap = new Map<
    string,
    {
      key: string;
      officerName: string;
      referenceName: string;
      sector: string;
      subArea: string;
      totalAccounts: number;
      activeCount: number;
      overdueCount: number;
      months2Plus: number;
      months3Plus: number;
      months4Plus: number;
      months6Plus: number;
      months8Plus: number;
      totalFinanced: number;
      totalRecovered: number;
      remainingBalance: number;
    }
  >();
  for (const a of accounts) {
    const officerName = a.recoveryOfficerName?.trim() || 'Unassigned';
    const referenceName = a.referenceName?.trim() || 'Direct / Showroom';
    const sector = a.locationSector?.trim() || 'General';
    const subArea = a.subArea?.trim() || 'All Blocks';
    const key = `${officerName}||${referenceName}||${sector}||${subArea}`;
    const cur = officerAreaMap.get(key) || {
      key,
      officerName,
      referenceName,
      sector,
      subArea,
      totalAccounts: 0,
      activeCount: 0,
      overdueCount: 0,
      months2Plus: 0,
      months3Plus: 0,
      months4Plus: 0,
      months6Plus: 0,
      months8Plus: 0,
      totalFinanced: 0,
      totalRecovered: 0,
      remainingBalance: 0,
    };
    const unpaidMonths = getUnpaidOverdueMonthsCount(a, asOfDate);
    cur.totalAccounts += 1;
    if (a.status === 'Active') cur.activeCount += 1;
    if (unpaidMonths > 0 || a.status === 'Overdue' || a.status === 'Defaulted') cur.overdueCount += 1;
    if (unpaidMonths >= 2) cur.months2Plus += 1;
    if (unpaidMonths >= 3) cur.months3Plus += 1;
    if (unpaidMonths >= 4) cur.months4Plus += 1;
    if (unpaidMonths >= 6) cur.months6Plus += 1;
    if (unpaidMonths >= 8) cur.months8Plus += 1;
    cur.totalFinanced = roundMoney(cur.totalFinanced + a.totalPayableWithDown);
    cur.totalRecovered = roundMoney(cur.totalRecovered + a.totalReceived);
    cur.remainingBalance = roundMoney(cur.remainingBalance + a.remainingBalance);
    officerAreaMap.set(key, cur);
  }
  const officerAreaBreakdown = Array.from(officerAreaMap.values()).sort(
    (a, b) => b.remainingBalance - a.remainingBalance || b.overdueCount - a.overdueCount
  );

  return {
    activeAccounts,
    completedAccounts,
    closedEarlyAccounts,
    overdueAccounts,
    defaultedAccounts,
    upcomingDues,
    dueToday,
    officerPerformance,
    recoveryCollections,
    guarantorDirectory,
    sectorWiseDistribution,
    productBrandFinanced,
    markupVsPrincipal,
    agingBuckets,
    commitmentsSchedule: commitments,
    rescheduledPlans,
    defaulterFollowUpList,
    downPaymentSummary,
    riskExposureReport,
    customerPortfolioSummary,
    officerAreaBreakdown,
  };
}

// ---------------- BACKUP, RESTORE & EXPORT ----------------

export function getDatabaseSnapshot(): Record<string, any> {
  const db = getDatabase();
  return {
    settings: db.settings,
    customers: db.customers,
    suppliers: db.suppliers,
    employees: db.employees,
    attendance: db.attendance,
    visitors: db.visitors,
    products: db.products,
    warehouses: db.warehouses,
    stockTransfers: db.stockTransfers,
    stockAdjustments: db.stockAdjustments,
    purchases: db.purchases,
    purchaseReturns: db.purchaseReturns,
    sales: db.sales,
    salesReturns: db.salesReturns,
    installments: db.installments,
    installmentCommitments: db.installmentCommitments,
    accounts: db.accounts,
    vouchers: db.vouchers,
    cheques: db.cheques,
    targets: db.targets,
    tasks: db.tasks,
    auditLogs: db.auditLogs,
    formSubmissions: db.formSubmissions || [],
  };
}

export function getBackupRecords(): BackupRecord[] {
  const db = getDatabase();
  return [...db.backups].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function addBackupRecord(record: BackupRecord): void {
  const db = getDatabase();
  const normalized: BackupRecord = {
    ...record,
    id: sanitizeDocId(record.id),
    orgId: ORG_ID,
    recordCount: Math.max(0, Math.round(Number(record.recordCount) || 0)),
  };
  db.backups.unshift(normalized);
  saveDatabase(db);
  if (isCloudConnected()) {
    persistCloudDoc('backups', normalized.id, normalized).catch(err => {
      console.warn('Backup metadata write error:', err);
      setCloudSyncError(err?.message || 'Backup metadata could not be saved to Cloud Firestore.');
    });
  }
}

export function exportDatabaseJSON(): string {
  return JSON.stringify(getDatabaseSnapshot(), null, 2);
}

function getRecordTimestampMs(doc: any): number {
  if (!doc || typeof doc !== 'object') return 0;
  const candidate = doc.updatedAt || doc.createdAt || doc.timestamp || doc.lastLogin || doc.date || '';
  if (!candidate || typeof candidate !== 'string') return 0;
  const ms = Date.parse(candidate);
  return Number.isFinite(ms) ? ms : 0;
}

export function importDatabaseJSON(jsonStr: string, options: { overwriteNewer?: boolean } = {}): boolean {
  if (isCloudConnected()) {
    throw new Error('Live Cloud Firestore cannot be overwritten via local JSON import. Use Owner Super Admin -> Disaster Recovery.');
  }
  try {
    const parsed = JSON.parse(jsonStr) as Partial<ErpDatabase>;
    if (!parsed.products || !parsed.sales || !parsed.customers) {
      throw new Error('Invalid ERP backup file structure');
    }
    const db = getDatabase();
    const overwriteNewer = Boolean(options.overwriteNewer);
    const arrayKeys: (keyof ErpDatabase)[] = [
      'customers', 'suppliers', 'employees', 'attendance', 'visitors',
      'products', 'warehouses', 'stockTransfers', 'stockAdjustments',
      'purchases', 'purchaseReturns', 'sales', 'salesReturns',
      'installments', 'installmentCommitments', 'accounts', 'vouchers', 'cheques', 'targets', 'tasks', 'auditLogs', 'formSubmissions',
    ];

    for (const key of arrayKeys) {
      const incomingList = (parsed as any)[key];
      if (!Array.isArray(incomingList)) continue;
      const existingList: any[] = Array.isArray((db as any)[key]) ? [...(db as any)[key]] : [];
      const byId = new Map<string, any>();
      for (const item of existingList) {
        if (item?.id) byId.set(String(item.id), item);
      }
      for (const item of incomingList) {
        if (!item?.id) continue;
        const id = String(item.id);
        const existingItem = byId.get(id);
        if (existingItem && !overwriteNewer) {
          const existingMs = getRecordTimestampMs(existingItem);
          const incomingMs = getRecordTimestampMs(item);
          if (existingMs > 0 && existingMs > incomingMs) {
            continue;
          }
        }
        byId.set(id, item);
      }
      (db as any)[key] = Array.from(byId.values());
    }

    if (parsed.settings && typeof parsed.settings === 'object') {
      const existingSettingsMs = getRecordTimestampMs(db.settings);
      const incomingSettingsMs = getRecordTimestampMs(parsed.settings);
      if (overwriteNewer || existingSettingsMs <= incomingSettingsMs) {
        db.settings = { ...db.settings, ...parsed.settings };
      }
    }

    saveDatabase(db);
    logAuditAction('Backup', 'Database Restored', 'Non-destructive timestamp-aware restore completed from backup JSON');
    return true;
  } catch (err) {
    console.error('Import database failed:', err);
    return false;
  }
}

export function resetToDefaultData(): void {
  clearToProductionEmpty();
  if (typeof window !== 'undefined' && !isLiveCloudAuthoritative()) {
    if (durableSaveTimer) {
      clearTimeout(durableSaveTimer);
      durableSaveTimer = null;
    }
    void idbClearErpStateSnapshot();
    void deleteErpStateOnServer();
  }
  logAuditAction('Backup', 'Database Reset', 'Reset workspace database');
  notifySubscribers();
}

// ---------------- STAFF TASKS & TO-DO MANAGEMENT ----------------

export function getTasks(): StaffTask[] {
  return getDatabase().tasks || [];
}

export function saveTask(task: StaffTask): void {
  const db = getDatabase();
  const uid = getActorUid();
  if (!db.tasks) db.tasks = [];
  const payload: StaffTask & { orgId?: string; createdByUid?: string } = {
    ...task,
    id: sanitizeDocId(task.id),
    orgId: ORG_ID,
    createdByUid: (task as any).createdByUid || uid,
    progressPercent: Math.max(0, Math.min(100, Math.round(Number(task.progressPercent) || 0))),
  };
  const idx = db.tasks.findIndex(t => t.id === payload.id);
  if (idx >= 0) {
    db.tasks[idx] = payload;
  } else {
    db.tasks.unshift(payload);
  }
  saveDatabase(db);
  persistBatchIfLive([{ collection: 'tasks', id: payload.id, data: payload }]);
  logAuditAction('Tasks', 'Task Saved', `Saved task: "${payload.title}" assigned to ${payload.assignedTo}`, payload.id);
}

export function updateTaskStatus(taskId: string, status: TaskStatus, progressPercent?: number): void {
  const db = getDatabase();
  if (!db.tasks) db.tasks = [];
  const task = db.tasks.find(t => t.id === taskId);
  if (task) {
    task.status = status;
    if (progressPercent !== undefined) {
      task.progressPercent = Math.max(0, Math.min(100, Math.round(Number(progressPercent) || 0)));
    } else if (status === 'Completed') {
      task.progressPercent = 100;
      task.completedAt = new Date().toISOString().replace('T', ' ').substring(0, 19);
    } else if (status === 'Pending') {
      task.progressPercent = 0;
      task.completedAt = undefined;
    }
    saveDatabase(db);
    persistBatchIfLive([{ collection: 'tasks', id: task.id, data: { ...task, orgId: ORG_ID } }]);
    logAuditAction('Tasks', 'Task Status Updated', `Updated task ${task.id} to ${status} (${task.progressPercent}%)`, task.id);
  }
}

export function deleteTask(taskId: string): void {
  const db = getDatabase();
  if (!db.tasks) db.tasks = [];
  db.tasks = db.tasks.filter(t => t.id !== taskId);
  saveDatabase(db);
  if (isCloudConnected()) {
    deleteCloudDoc('tasks', taskId)
      .then(() => {
        if (lastCloudSyncError !== null) clearLastCloudSyncError();
      })
      .catch(err => {
        console.error('Cloud task deletion error:', err);
        setCloudSyncError(err?.message || 'Could not delete task from Cloud Firestore.');
      });
  }
  logAuditAction('Tasks', 'Task Deleted', `Removed task ${taskId}`, taskId);
}

// ---------------- FULL-MONTH FORM SUBMISSIONS (SALE INVOICE, WHOLESALE, INSTALLMENT) ----------------

function resolveMonthKey(dateStr?: string): string {
  const clean = String(dateStr || '').trim();
  if (/^\d{4}-\d{2}/.test(clean)) {
    return clean.slice(0, 7);
  }
  return new Date().toISOString().slice(0, 7);
}

export function getFormSubmissions(monthKey?: string): FormSubmissionRecord[] {
  const db = getDatabase();
  const list = [...(db.formSubmissions || [])];
  const filtered =
    !monthKey || monthKey === 'all'
      ? list
      : list.filter(item => (item.monthKey || resolveMonthKey(item.date)) === monthKey);
  return filtered.sort((a, b) => (b.submittedAt || b.date).localeCompare(a.submittedAt || a.date));
}

export interface SubmitMonthlyFormInput {
  id?: string;
  formType: FormSubmissionType;
  refNumber?: string;
  date?: string;
  customerName?: string;
  customerPhone?: string;
  productSummary?: string;
  itemCount?: number;
  totalAmount?: number;
  paidAmount?: number;
  balanceAmount?: number;
  paymentMethod?: string;
  notes?: string;
  linkedRecordId?: string;
  missingFields?: string[];
  rawPayload?: Record<string, any>;
}

export function submitMonthlyFormRecord(input: SubmitMonthlyFormInput): FormSubmissionRecord {
  const db = getDatabase();
  if (!db.formSubmissions) db.formSubmissions = [];
  const user = getActiveUser();
  const uid = getActorUid();
  const nowIso = new Date().toISOString();
  const dateStr = (input.date || nowIso.split('T')[0]).slice(0, 10);
  const monthKey = resolveMonthKey(dateStr);

  const prefix =
    input.formType === 'Wholesale'
      ? 'WHL'
      : input.formType === 'Installment'
      ? 'INST'
      : 'SAL';
  const refNumber = (input.refNumber || `${prefix}-${Date.now().toString().slice(-6)}`).trim();
  const id = sanitizeDocId(input.id || `FRM-${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`);

  const missingFields = Array.isArray(input.missingFields)
    ? input.missingFields.map(f => String(f).trim()).filter(Boolean)
    : [];
  const completionStatus = missingFields.length > 0 ? 'Partial' : 'Complete';

  const totalAmount = roundMoney(Math.max(0, Number(input.totalAmount) || 0));
  const paidAmount = roundMoney(Math.max(0, Number(input.paidAmount) || 0));
  const balanceAmount =
    input.balanceAmount !== undefined
      ? roundMoney(Math.max(0, Number(input.balanceAmount) || 0))
      : roundMoney(Math.max(0, totalAmount - paidAmount));

  const record: FormSubmissionRecord = {
    id,
    orgId: ORG_ID,
    createdByUid: uid,
    formType: input.formType,
    refNumber,
    date: dateStr,
    monthKey,
    submittedAt: nowIso,
    updatedAt: nowIso,
    completionStatus,
    missingFields,
    customerName: (input.customerName || '').trim() || 'Walk-in / Partial Entry',
    customerPhone: (input.customerPhone || '').trim() || undefined,
    productSummary: (input.productSummary || '').trim() || 'Manual / Partial Entry',
    itemCount: Math.max(0, Math.round(Number(input.itemCount) || 0)),
    totalAmount,
    paidAmount,
    balanceAmount,
    paymentMethod: input.paymentMethod || 'Cash',
    notes: (input.notes || '').trim() || undefined,
    linkedRecordId: input.linkedRecordId,
    createdBy: user.name || 'Showroom User',
    rawPayload: input.rawPayload,
  };

  const existingIdx = db.formSubmissions.findIndex(f => f.id === record.id);
  if (existingIdx >= 0) {
    db.formSubmissions[existingIdx] = record;
  } else {
    db.formSubmissions.unshift(record);
  }

  saveDatabase(db);
  persistBatchIfLive([{ collection: 'formSubmissions', id: record.id, data: record }]);

  // Persist asynchronously across browser IndexedDB and server disk JSON (zero localStorage usage)
  void idbSaveFormSubmission(record);
  void postFormSubmissionToServer(record);

  logAuditAction(
    'Forms',
    `${completionStatus} ${record.formType} Saved`,
    `Saved ${completionStatus.toLowerCase()} ${record.formType} #${record.refNumber} (${record.customerName}) - Total PKR ${record.totalAmount.toLocaleString()}`,
    record.id
  );
  return record;
}

export function deleteFormSubmissionRecord(id: string): void {
  const db = getDatabase();
  const safeId = sanitizeDocId(id);
  if (!db.formSubmissions) db.formSubmissions = [];
  db.formSubmissions = db.formSubmissions.filter(f => f.id !== safeId);
  saveDatabase(db);
  if (isCloudConnected()) {
    deleteCloudDoc('formSubmissions', safeId).catch(() => {});
  }
  void idbDeleteFormSubmission(safeId);
  void deleteFormSubmissionOnServer(safeId);
}

let formsHydrationPromise: Promise<FormSubmissionRecord[]> | null = null;

export async function hydrateMonthlyFormsFromStorage(): Promise<FormSubmissionRecord[]> {
  if (formsHydrationPromise) return formsHydrationPromise;
  formsHydrationPromise = (async () => {
    const [idbRows, serverRows] = await Promise.all([
      idbGetAllFormSubmissions().catch(() => [] as FormSubmissionRecord[]),
      fetchFormSubmissionsFromServer('all').catch(() => [] as FormSubmissionRecord[]),
    ]);
    const db = getDatabase();
    if (!db.formSubmissions) db.formSubmissions = [];

    const byId = new Map<string, FormSubmissionRecord>();
    for (const existing of db.formSubmissions) {
      if (existing?.id) byId.set(existing.id, existing);
    }
    for (const row of [...idbRows, ...serverRows]) {
      if (!row?.id) continue;
      const cur = byId.get(row.id);
      const curMs = cur ? Date.parse(cur.updatedAt || cur.submittedAt || cur.date || '') || 0 : 0;
      const rowMs = Date.parse(row.updatedAt || row.submittedAt || row.date || '') || 0;
      if (!cur || rowMs >= curMs) {
        byId.set(row.id, row);
      }
    }

    const merged = Array.from(byId.values()).sort((a, b) =>
      (b.submittedAt || b.date || '').localeCompare(a.submittedAt || a.date || '')
    );
    db.formSubmissions = merged;

    // Backfill IndexedDB if server had entries missing locally
    for (const row of merged) {
      if (!idbRows.some(r => r.id === row.id)) {
        void idbSaveFormSubmission(row);
      }
    }

    notifySubscribers();
    return merged;
  })().finally(() => {
    formsHydrationPromise = null;
  });
  return formsHydrationPromise;
}

// ---------------- ORACLE DUMP (.DMP) MIGRATION (DWR / BACKCAT) ----------------

export function getOracleMigrationSnapshot(): OracleMigrationSnapshot | null {
  return oracleMigrationSnapshot;
}

export function getNextSaleSequenceRef(prefix?: string): string {
  const settings = getDatabase().settings;
  const resolvedPrefix = (prefix ?? settings.invoicePrefix) || 'INV-';
  if (legacySaleOutNextSeq > 0) {
    const seqNum = legacySaleOutNextSeq;
    legacySaleOutNextSeq += 1;
    return `${resolvedPrefix}${seqNum}`;
  }
  return `${resolvedPrefix}${Date.now().toString().slice(-5)}`;
}

export interface IngestOracleMigrationOptions {
  sourceName?: string;
  persistRemote?: boolean;
  logMigrationAudit?: boolean;
}

function parseLegacyExportTimestamp(exportedAt?: string): string {
  const ms = Date.parse(exportedAt || '');
  if (Number.isFinite(ms)) {
    return new Date(ms).toISOString().replace('T', ' ').substring(0, 19);
  }
  return '2026-12-02 19:44:42';
}

function firstField(rec: Record<string, string>, keys: string[], fallback = ''): string {
  for (const k of keys) {
    const val = rec[k];
    if (val !== undefined && String(val).trim() !== '') {
      return String(val).trim();
    }
  }
  return fallback;
}

export function ingestOracleDumpMigration(
  parsedOrRaw: ParsedOracleDump | string | ArrayBuffer | Uint8Array,
  options: IngestOracleMigrationOptions = {}
): OracleMigrationSnapshot {
  const parsed: ParsedOracleDump =
    typeof parsedOrRaw === 'string' || parsedOrRaw instanceof ArrayBuffer || parsedOrRaw instanceof Uint8Array
      ? parseOracleDumpContent(parsedOrRaw)
      : parsedOrRaw;

  const db = getDatabase();
  const uid = getActorUid();
  const activeUser = getActiveUser();
  const batchOps: BatchWriteOp[] = [];
  const nowIso = new Date().toISOString();
  const baseAuditTs = parseLegacyExportTimestamp(parsed.metadata.exportedAt);

  // 1. Apply Oracle sequences (e.g. SALE_OUT_SEQ = 64075)
  const saleSeq = parsed.sequences.find(s => s.name === 'SALE_OUT_SEQ');
  if (saleSeq && saleSeq.startWith > legacySaleOutNextSeq) {
    legacySaleOutNextSeq = saleSeq.startWith;
  }

  // 2. Upsert legacy operators into Staff Directory without duplicating existing records
  for (const op of parsed.operators) {
    const empId = sanitizeDocId(`EMP-DWR-${op.ucode}`);
    if (!db.employees.some(e => e.id === empId || e.name.toUpperCase() === op.userName.toUpperCase())) {
      const designation = op.userName.includes('ADMIN')
        ? 'System Administrator (DWR)'
        : op.userName.includes('LEDGER')
        ? 'Accounts & Ledger Officer (DWR)'
        : 'Showroom Operator (DWR)';
      const newEmp: Employee & { orgId?: string } = {
        id: empId,
        orgId: ORG_ID,
        name: op.userName.slice(0, 120),
        phone: '0300-0000000',
        cnic: '',
        designation: designation.slice(0, 80),
        department: `Branch ${op.branchCode}`.slice(0, 80),
        joiningDate: baseAuditTs.slice(0, 10),
        salary: 0,
        status: 'Active',
        shift: 'Migrated DWR Operator',
        directoryType: 'Employee',
        notes: `Migrated from Oracle DWR backup (UCODE: ${op.ucode}, Branch: ${op.branchCode}, ${op.eventCount} events)`,
        updatedAt: nowIso,
      };
      db.employees.push(newEmp);
      batchOps.push({ collection: 'employees', id: newEmp.id, data: newEmp });
    }
  }

  // 3. Ingest AL_ACTIVITY rows into auditLogs (deduplicated by ID)
  const existingLogIds = new Set(db.auditLogs.map(l => l.id));
  const ingestedLogs: (AuditLog & { orgId?: string })[] = [];
  parsed.activities.forEach((act, idx) => {
    const logId = sanitizeDocId(act.id);
    if (existingLogIds.has(logId)) return;
    existingLogIds.add(logId);

    // Offset seconds chronologically inside the backup date window
    const secOffset = idx % 60;
    const minOffset = Math.floor(idx / 60) % 60;
    const basePrefix = baseAuditTs.slice(0, 14);
    const ts = `${basePrefix}${String(minOffset).padStart(2, '0')}:${String(secOffset).padStart(2, '0')}`;

    const entry: AuditLog & { orgId?: string } = {
      id: logId,
      orgId: ORG_ID,
      timestamp: ts,
      userId: uid,
      userName: `${act.userName} (DWR #${act.ucode})`.slice(0, 120),
      userRole: 'Administrator',
      module: act.mappedModule.slice(0, 80),
      action: `${act.action} (${act.formPath})`.slice(0, 120),
      details: `[Branch ${act.branchCode} | ${act.mappedLabel}] ${act.details}`.slice(0, 990),
      recordId: sanitizeDocId(act.requestId),
    };
    ingestedLogs.push(entry);
    batchOps.push({ collection: 'auditLogs', id: entry.id, data: entry });
  });

  if (ingestedLogs.length > 0) {
    db.auditLogs = [...ingestedLogs, ...db.auditLogs].slice(0, 1000);
  }

  // 4. Ingest Dealers -> suppliers (when SQL INSERT rows exist in .dmp/.sql)
  for (let i = 0; i < parsed.sqlRecords.dealers.length; i++) {
    const rec = parsed.sqlRecords.dealers[i];
    const companyName = firstField(rec, ['DEALER_NAME', 'COMPANY_NAME', 'NAME', 'PARTY_NAME', 'COL_1'], `DWR Dealer ${i + 1}`).slice(0, 180);
    const supId = sanitizeDocId(`SUP-DWR-${firstField(rec, ['ID', 'DEALER_ID', 'DCODE', 'CODE', 'COL_0'], String(i + 1))}`);
    if (!db.suppliers.some(s => s.id === supId || s.companyName.toLowerCase() === companyName.toLowerCase())) {
      const opening = roundMoney(Number(firstField(rec, ['OPENING_BALANCE', 'BALANCE', 'OP_BAL'], '0')) || 0);
      const createdDate = baseAuditTs.slice(0, 10);
      const supplier: Supplier & { orgId?: string; createdByUid?: string; updatedAt?: string } = {
        id: supId,
        orgId: ORG_ID,
        createdByUid: uid,
        companyName,
        contactPerson: firstField(rec, ['CONTACT_PERSON', 'OWNER_NAME', 'CONTACT'], companyName).slice(0, 120),
        phone: firstField(rec, ['PHONE', 'MOBILE', 'CONTACT_NO', 'TEL'], '0300-0000000').slice(0, 40),
        address: firstField(rec, ['ADDRESS', 'ADDR'], 'Migrated from Oracle DWR').slice(0, 300),
        city: firstField(rec, ['CITY'], db.settings.city || 'Karachi').slice(0, 80),
        openingBalance: opening,
        currentBalance: opening,
        paymentTerms: 'Migrated DWR Dealer',
        createdAt: createdDate,
        updatedAt: nowIso,
      };
      db.suppliers.unshift(supplier);
      batchOps.push({ collection: 'suppliers', id: supplier.id, data: supplier });

      if (opening > 0) {
        const opVchId = sanitizeDocId(`VCH-OP-${supplier.id}`);
        if (!db.vouchers.some(v => v.id === opVchId)) {
          const opVch: Voucher & { orgId?: string; createdByUid?: string } = {
            id: opVchId,
            orgId: ORG_ID,
            createdByUid: uid,
            voucherNumber: `OP-${supplier.id.slice(-8)}`,
            voucherType: 'Journal Voucher',
            date: createdDate,
            amount: opening,
            entries: [
              { accountId: ACCOUNT_IDS.RETAINED_EARNINGS, accountName: 'Retained Earnings', debit: opening, credit: 0 },
              { accountId: ACCOUNT_IDS.ACCOUNTS_PAYABLE, accountName: 'Accounts Payable (Distributors & Suppliers)', debit: 0, credit: opening },
            ],
            narration: `Opening payable migrated for dealer ${companyName}`,
            createdBy: 'Oracle DWR Migration',
            status: 'Posted',
            sourceRef: `REV-${supplier.id}`,
          };
          db.accounts = applyVoucherToAccounts(db.accounts, opVch.entries);
          db.vouchers.unshift(opVch);
          batchOps.push({ collection: 'vouchers', id: opVch.id, data: opVch });
        }
      }
    }
  }

  // 5. Ingest Customers -> customers
  for (let i = 0; i < parsed.sqlRecords.customers.length; i++) {
    const rec = parsed.sqlRecords.customers[i];
    const name = firstField(rec, ['CUSTOMER_NAME', 'CUST_NAME', 'NAME', 'PARTY_NAME', 'COL_1'], `DWR Customer ${i + 1}`).slice(0, 160);
    const custId = sanitizeDocId(`CUST-DWR-${firstField(rec, ['ID', 'CUSTOMER_ID', 'CCODE', 'CODE', 'COL_0'], String(i + 1))}`);
    if (!db.customers.some(c => c.id === custId || c.name.toLowerCase() === name.toLowerCase())) {
      const bal = roundMoney(Number(firstField(rec, ['BALANCE', 'OPENING_BALANCE', 'OP_BAL'], '0')) || 0);
      const createdDate = baseAuditTs.slice(0, 10);
      const customer: Customer & { orgId?: string; createdByUid?: string; updatedAt?: string } = {
        id: custId,
        orgId: ORG_ID,
        createdByUid: uid,
        name,
        phone: firstField(rec, ['PHONE', 'MOBILE', 'CONTACT_NO'], '0300-0000000').slice(0, 40),
        cnic: firstField(rec, ['CNIC', 'NIC'], '').slice(0, 32),
        address: firstField(rec, ['ADDRESS', 'ADDR'], 'Migrated from DWR').slice(0, 300),
        city: firstField(rec, ['CITY'], db.settings.city || 'Karachi').slice(0, 80),
        openingBalance: bal,
        currentBalance: bal,
        creditLimit: 500000,
        customerType: 'Retail',
        createdAt: createdDate,
        notes: 'Migrated from Oracle DWR dump',
        updatedAt: nowIso,
      };
      db.customers.unshift(customer);
      batchOps.push({ collection: 'customers', id: customer.id, data: customer });

      if (bal > 0) {
        const opVchId = sanitizeDocId(`VCH-OP-${customer.id}`);
        if (!db.vouchers.some(v => v.id === opVchId)) {
          const opVch: Voucher & { orgId?: string; createdByUid?: string } = {
            id: opVchId,
            orgId: ORG_ID,
            createdByUid: uid,
            voucherNumber: `OP-${customer.id.slice(-8)}`,
            voucherType: 'Journal Voucher',
            date: createdDate,
            amount: bal,
            entries: [
              { accountId: ACCOUNT_IDS.ACCOUNTS_RECEIVABLE, accountName: 'Accounts Receivable (Customers)', debit: bal, credit: 0 },
              { accountId: ACCOUNT_IDS.RETAINED_EARNINGS, accountName: 'Retained Earnings', debit: 0, credit: bal },
            ],
            narration: `Opening receivable migrated for customer ${name}`,
            createdBy: 'Oracle DWR Migration',
            status: 'Posted',
            sourceRef: `REV-${customer.id}`,
          };
          db.accounts = applyVoucherToAccounts(db.accounts, opVch.entries);
          db.vouchers.unshift(opVch);
          batchOps.push({ collection: 'vouchers', id: opVch.id, data: opVch });
        }
      }
    }
  }

  // 6. Ingest Items -> products (setting openingStock so Item Stock Ledger reconciles 100%)
  for (let i = 0; i < parsed.sqlRecords.items.length; i++) {
    const rec = parsed.sqlRecords.items[i];
    const name = firstField(rec, ['ITEM_NAME', 'PRODUCT_NAME', 'NAME', 'DESCRIPTION', 'COL_1'], `DWR Item ${i + 1}`).slice(0, 200);
    const prodId = sanitizeDocId(`PRD-DWR-${firstField(rec, ['ITEM_ID', 'ID', 'ICODE', 'CODE', 'COL_0'], String(i + 1))}`);
    if (!db.products.some(p => p.id === prodId || p.name.toLowerCase() === name.toLowerCase())) {
      const purchasePrice = Math.max(0, Number(firstField(rec, ['PURCHASE_PRICE', 'COST', 'COST_PRICE', 'RATE'], '0')) || 0);
      const retailPrice = Math.max(0, Number(firstField(rec, ['SALE_PRICE', 'RETAIL_PRICE', 'PRICE'], String(purchasePrice))) || purchasePrice);
      const qty = Math.max(0, Math.round(Number(firstField(rec, ['QTY', 'STOCK_QTY', 'STOCK', 'BALANCE_QTY'], '0')) || 0));
      const product: Product & { orgId?: string; updatedAt?: string } = {
        id: prodId,
        orgId: ORG_ID,
        name,
        category: firstField(rec, ['CATEGORY', 'CAT_NAME'], 'Appliances').slice(0, 80),
        brand: firstField(rec, ['BRAND', 'COMPANY'], 'General').slice(0, 80),
        modelNumber: firstField(rec, ['MODEL', 'MODEL_NO', 'SKU'], `DWR-${i + 1}`).slice(0, 80),
        sku: firstField(rec, ['SKU', 'ITEM_CODE', 'ICODE'], prodId).slice(0, 80),
        barcode: firstField(rec, ['BARCODE'], prodId).slice(0, 80),
        unit: 'Unit',
        purchasePrice,
        retailPrice,
        minSalePrice: retailPrice,
        stockQuantity: qty,
        openingStock: qty,
        minStockLevel: 1,
        warrantyMonths: 12,
        hasSerialTracking: false,
        updatedAt: nowIso,
      };
      db.products.unshift(product);
      batchOps.push({ collection: 'products', id: product.id, data: product });

      const stockValue = roundMoney(qty * purchasePrice);
      if (stockValue > 0) {
        const opStkVchId = sanitizeDocId(`VCH-OP-STK-${product.id}`);
        if (!db.vouchers.some(v => v.id === opStkVchId)) {
          const opStkVch: Voucher & { orgId?: string; createdByUid?: string } = {
            id: opStkVchId,
            orgId: ORG_ID,
            createdByUid: uid,
            voucherNumber: `OPSTK-${product.id.slice(-7)}`,
            voucherType: 'Journal Voucher',
            date: baseAuditTs.slice(0, 10),
            amount: stockValue,
            entries: [
              { accountId: ACCOUNT_IDS.INVENTORY, accountName: 'Finished Electronics Merchandise Inventory', debit: stockValue, credit: 0 },
              { accountId: ACCOUNT_IDS.OWNER_CAPITAL, accountName: 'Owner Capital', debit: 0, credit: stockValue },
            ],
            narration: `Opening stock valuation for migrated item ${name} (${qty} units)`,
            createdBy: 'Oracle DWR Migration',
            status: 'Posted',
            sourceRef: product.id,
          };
          db.accounts = applyVoucherToAccounts(db.accounts, opStkVch.entries);
          db.vouchers.unshift(opStkVch);
          batchOps.push({ collection: 'vouchers', id: opStkVch.id, data: opStkVch });
        }
      }
    }
  }

  // 7. Ingest Cash Sales & Credit/Wholesale Sales -> customers + sales + vouchers + formSubmissions
  const allSaleSql = [
    ...parsed.sqlRecords.cashSales.map(rec => ({ rec, mode: 'Cash' as const })),
    ...parsed.sqlRecords.creditSales.map(rec => ({ rec, mode: 'Wholesale' as const })),
  ];
  for (let i = 0; i < allSaleSql.length; i++) {
    const { rec, mode } = allSaleSql[i];
    const invNo = firstField(rec, ['INVOICE_NO', 'INV_NO', 'BILL_NO', 'ID', 'COL_0'], `DWR-INV-${i + 1}`).slice(0, 64);
    const saleId = sanitizeDocId(`DWR-SALE-${invNo}`);
    if (!db.sales.some(s => s.id === saleId || s.invoiceNumber === invNo)) {
      const total = roundMoney(Math.max(0, Number(firstField(rec, ['GRAND_TOTAL', 'TOTAL_AMOUNT', 'AMOUNT', 'NET_TOTAL'], '0')) || 0));
      const paid = roundMoney(Math.min(total, Math.max(0, Number(firstField(rec, ['PAID_AMOUNT', 'RECEIVED', 'CASH_PAID'], mode === 'Cash' ? String(total) : '0')) || 0)));
      const bal = roundMoney(Math.max(0, total - paid));
      const custName = firstField(rec, ['CUSTOMER_NAME', 'PARTY_NAME', 'CUST_NAME'], 'DWR Migrated Customer').slice(0, 160);
      const custPhone = firstField(rec, ['PHONE', 'MOBILE'], '0300-0000000').slice(0, 40);
      const itemName = firstField(rec, ['ITEM_NAME', 'PRODUCT_NAME', 'DESCRIPTION'], 'Legacy DWR Sale Item').slice(0, 180);
      const saleQty = Math.max(1, Math.round(Number(firstField(rec, ['QTY', 'QUANTITY'], '1')) || 1));
      const saleDate = firstField(rec, ['SALE_DATE', 'INV_DATE', 'DATE'], baseAuditTs.slice(0, 10)).slice(0, 10);

      // Ensure customer exists and balance matches Customer Ledger
      let matchedCustomer = db.customers.find(c => c.name.toLowerCase() === custName.toLowerCase());
      if (!matchedCustomer) {
        const newCustId = sanitizeDocId(`CUST-DWR-${custName.toUpperCase().replace(/[^A-Z0-9]+/g, '-').slice(0, 24)}-${i + 1}`);
        matchedCustomer = {
          id: newCustId,
          orgId: ORG_ID,
          createdByUid: uid,
          name: custName,
          phone: custPhone,
          cnic: '',
          address: 'Migrated from Oracle DWR',
          city: db.settings.city || 'Karachi',
          openingBalance: 0,
          currentBalance: 0,
          creditLimit: 500000,
          customerType: mode === 'Wholesale' ? 'Wholesale' : 'Retail',
          createdAt: saleDate,
          notes: 'Auto-linked during Oracle DWR migration',
          updatedAt: nowIso,
        } as Customer & { orgId?: string; createdByUid?: string; updatedAt?: string };
        db.customers.unshift(matchedCustomer);
      }
      if (bal > 0) {
        matchedCustomer.currentBalance = roundMoney(matchedCustomer.currentBalance + bal);
      }
      batchOps.push({ collection: 'customers', id: matchedCustomer.id, data: { ...matchedCustomer, orgId: ORG_ID } });

      // Resolve inventory item only if tracked with sufficient stock so stock ledger stays reconciled
      const matchedProduct = db.products.find(p => p.name.toLowerCase() === itemName.toLowerCase());
      const hasStockForDeduction = Boolean(matchedProduct && matchedProduct.stockQuantity >= saleQty);
      if (matchedProduct && hasStockForDeduction) {
        matchedProduct.stockQuantity = Math.round(matchedProduct.stockQuantity - saleQty);
        (matchedProduct as any).updatedAt = nowIso;
        batchOps.push({ collection: 'products', id: matchedProduct.id, data: { ...matchedProduct, orgId: ORG_ID } });
      }

      const sale: SalesInvoice & { orgId?: string; createdByUid?: string; updatedAt?: string } = {
        id: saleId,
        orgId: ORG_ID,
        createdByUid: uid,
        invoiceNumber: invNo,
        customerId: matchedCustomer.id,
        customerName: matchedCustomer.name,
        customerPhone: matchedCustomer.phone,
        saleType: mode,
        date: saleDate,
        items: [{
          productId: hasStockForDeduction && matchedProduct ? matchedProduct.id : 'PRD-DWR-MIGRATED',
          productName: itemName,
          brand: matchedProduct?.brand || 'DWR',
          modelNumber: matchedProduct?.modelNumber || 'LEGACY',
          quantity: saleQty,
          unitPrice: roundMoney(total / saleQty),
          costPrice: hasStockForDeduction && matchedProduct ? matchedProduct.purchasePrice : 0,
          discount: 0,
          total,
        }],
        subTotal: total,
        discount: 0,
        tax: 0,
        grandTotal: total,
        paidAmount: paid,
        changeAmount: 0,
        remainingBalance: bal,
        paymentMethod: 'Cash',
        status: 'Completed',
        salesPerson: firstField(rec, ['USER_NAME', 'CREATED_BY'], 'DWR Operator').slice(0, 120),
        notes: 'Migrated from Oracle DWR dump',
        updatedAt: nowIso,
      };
      db.sales.unshift(sale);
      batchOps.push({ collection: 'sales', id: sale.id, data: sale });

      const saleVoucher = buildSalesVoucher(sale, sale.salesPerson, uid);
      db.accounts = applyVoucherToAccounts(db.accounts, saleVoucher.entries);
      db.vouchers.unshift(saleVoucher);
      batchOps.push({ collection: 'vouchers', id: saleVoucher.id, data: { ...saleVoucher, orgId: ORG_ID } });

      const formId = sanitizeDocId(`FRM-DWR-${invNo}`);
      if (!db.formSubmissions.some(f => f.id === formId)) {
        const frm: FormSubmissionRecord = {
          id: formId,
          orgId: ORG_ID,
          createdByUid: uid,
          formType: mode === 'Wholesale' ? 'Wholesale' : 'Sale Invoice',
          refNumber: invNo,
          date: saleDate,
          monthKey: resolveMonthKey(saleDate),
          submittedAt: nowIso,
          updatedAt: nowIso,
          completionStatus: 'Complete',
          missingFields: [],
          customerName: matchedCustomer.name,
          customerPhone: matchedCustomer.phone,
          productSummary: itemName,
          itemCount: saleQty,
          totalAmount: total,
          paidAmount: paid,
          balanceAmount: bal,
          paymentMethod: 'Cash',
          linkedRecordId: sale.id,
          createdBy: sale.salesPerson,
        };
        db.formSubmissions.unshift(frm);
        batchOps.push({ collection: 'formSubmissions', id: frm.id, data: frm });
      }
    }
  }

  // 8. Ingest Purchase Returns -> suppliers + purchaseReturns + vouchers + stock
  for (let i = 0; i < parsed.sqlRecords.purchaseReturns.length; i++) {
    const rec = parsed.sqlRecords.purchaseReturns[i];
    const retNo = firstField(rec, ['RETURN_NO', 'PR_NO', 'ID', 'COL_0'], `DWR-PRET-${i + 1}`).slice(0, 64);
    const retId = sanitizeDocId(`PRTN-DWR-${retNo}`);
    if (!db.purchaseReturns.some(r => r.id === retId || r.returnNumber === retNo)) {
      const total = roundMoney(Math.max(0, Number(firstField(rec, ['GRAND_TOTAL', 'TOTAL_AMOUNT', 'AMOUNT'], '0')) || 0));
      const dealerName = firstField(rec, ['DEALER_NAME', 'SUPPLIER_NAME'], 'DWR Dealer').slice(0, 180);
      const itemName = firstField(rec, ['ITEM_NAME', 'PRODUCT_NAME'], 'Legacy Return Item').slice(0, 160);
      const retQty = Math.max(1, Math.round(Number(firstField(rec, ['QTY', 'QUANTITY'], '1')) || 1));
      const retDate = firstField(rec, ['RETURN_DATE', 'DATE'], baseAuditTs.slice(0, 10)).slice(0, 32);

      // Resolve dealer in db.suppliers (auto-creating if missing) so Supplier Ledger stays 100% synced
      let matchedDealer = db.suppliers.find(s => s.companyName.toLowerCase() === dealerName.toLowerCase());
      if (!matchedDealer) {
        const newSupId = sanitizeDocId(`SUP-DWR-${dealerName.toUpperCase().replace(/[^A-Z0-9]+/g, '-').slice(0, 24)}-${i + 1}`);
        matchedDealer = {
          id: newSupId,
          orgId: ORG_ID,
          createdByUid: uid,
          companyName: dealerName,
          contactPerson: dealerName,
          phone: '0300-0000000',
          address: 'Migrated from Oracle DWR',
          city: db.settings.city || 'Karachi',
          openingBalance: 0,
          currentBalance: 0,
          paymentTerms: 'Migrated DWR Dealer',
          createdAt: retDate,
          updatedAt: nowIso,
        } as Supplier & { orgId?: string; createdByUid?: string; updatedAt?: string };
        db.suppliers.unshift(matchedDealer);
      }

      const refundMethod: PurchaseReturn['refundMethod'] =
        matchedDealer.currentBalance >= total ? 'Deduct Payable' : 'Cash Refund';
      if (refundMethod === 'Deduct Payable') {
        matchedDealer.currentBalance = roundMoney(matchedDealer.currentBalance - total);
      }
      batchOps.push({ collection: 'suppliers', id: matchedDealer.id, data: { ...matchedDealer, orgId: ORG_ID } });

      const matchedProduct = db.products.find(p => p.name.toLowerCase() === itemName.toLowerCase());
      const canDeductProduct = Boolean(matchedProduct && matchedProduct.stockQuantity >= retQty);
      if (matchedProduct && canDeductProduct) {
        matchedProduct.stockQuantity = Math.round(matchedProduct.stockQuantity - retQty);
        (matchedProduct as any).updatedAt = nowIso;
        batchOps.push({ collection: 'products', id: matchedProduct.id, data: { ...matchedProduct, orgId: ORG_ID } });
      }

      const pr: PurchaseReturn & { orgId?: string; createdByUid?: string } = {
        id: retId,
        orgId: ORG_ID,
        createdByUid: uid,
        returnNumber: retNo,
        originalPurchaseNo: firstField(rec, ['PURCHASE_NO', 'PINV_NO', 'ORIG_NO'], 'DWR-PUR').slice(0, 64),
        supplierId: matchedDealer.id,
        supplierName: matchedDealer.companyName,
        date: retDate,
        items: [{
          productId: canDeductProduct && matchedProduct ? matchedProduct.id : 'PRD-DWR-MIGRATED',
          productName: itemName,
          quantity: retQty,
          purchasePrice: roundMoney(total / retQty),
          total,
          reason: firstField(rec, ['REASON', 'REMARKS'], 'DWR Purchase Return').slice(0, 200),
        }],
        grandTotal: total,
        refundMethod,
        remarks: 'Migrated from Oracle DWR dump',
        processedBy: firstField(rec, ['USER_NAME'], 'DWR Operator').slice(0, 120),
      };
      db.purchaseReturns.unshift(pr);
      batchOps.push({ collection: 'purchaseReturns', id: pr.id, data: pr });

      const prVoucher = buildPurchaseReturnVoucher(pr, pr.processedBy, uid);
      db.accounts = applyVoucherToAccounts(db.accounts, prVoucher.entries);
      db.vouchers.unshift(prVoucher);
      batchOps.push({ collection: 'vouchers', id: prVoucher.id, data: { ...prVoucher, orgId: ORG_ID } });
    }
  }

  // 9. Ingest Installments
  for (let i = 0; i < parsed.sqlRecords.installments.length; i++) {
    const rec = parsed.sqlRecords.installments[i];
    const accNo = firstField(rec, ['ACCOUNT_NO', 'INST_NO', 'ID', 'COL_0'], `DWR-INST-${i + 1}`).slice(0, 64);
    const instId = sanitizeDocId(`INST-DWR-${accNo}`);
    if (!db.installments.some(a => a.id === instId || a.accountNumber === accNo)) {
      const cashPrice = roundMoney(Math.max(0, Number(firstField(rec, ['CASH_PRICE', 'PRICE', 'TOTAL'], '0')) || 0));
      const down = roundMoney(Math.max(0, Number(firstField(rec, ['ADVANCE', 'DOWN_PAYMENT'], '0')) || 0));
      const financed = roundMoney(Math.max(0, cashPrice - down));
      const months = Math.max(1, Math.min(60, Math.round(Number(firstField(rec, ['MONTHS', 'DURATION'], '12')) || 12)));
      const custName = firstField(rec, ['CUSTOMER_NAME', 'NAME'], 'DWR Installment Customer').slice(0, 160);
      const acc: InstallmentAccount & { orgId?: string; createdByUid?: string; updatedAt?: string } = {
        id: instId,
        orgId: ORG_ID,
        createdByUid: uid,
        accountNumber: accNo,
        customerId: 'CUST-DWR-MIGRATED',
        customerName: custName,
        customerPhone: firstField(rec, ['PHONE', 'MOBILE'], '').slice(0, 40),
        customerCnic: firstField(rec, ['CNIC'], '').slice(0, 32),
        customerAddress: firstField(rec, ['ADDRESS'], 'Migrated DWR').slice(0, 300),
        productId: 'PRD-DWR-MIGRATED',
        productName: firstField(rec, ['ITEM_NAME', 'PRODUCT_NAME'], 'Migrated Appliance').slice(0, 200),
        productModel: firstField(rec, ['MODEL'], 'DWR').slice(0, 80),
        salesInvoiceNo: accNo,
        cashPrice,
        downPayment: down,
        financedAmount: financed,
        markupPercentage: 0,
        markupAmount: 0,
        totalFinancedPayable: financed,
        totalPayableWithDown: cashPrice,
        durationMonths: months,
        monthlyInstallment: months > 0 ? Math.round(financed / months) : financed,
        startDate: baseAuditTs.slice(0, 10),
        firstDueDate: baseAuditTs.slice(0, 10),
        recoveryOfficerId: uid,
        recoveryOfficerName: activeUser.name || 'Showroom Officer',
        totalReceived: down,
        remainingBalance: financed,
        status: financed === 0 ? 'Completed' : 'Active',
        schedule: [],
        notes: 'Migrated from Oracle DWR dump',
        updatedAt: nowIso,
      };
      db.installments.unshift(acc);
      batchOps.push({ collection: 'installments', id: acc.id, data: acc });
    }
  }

  // 10. Ingest Journal Vouchers / Cash Receipts -> vouchers + Chart of Accounts
  for (let i = 0; i < parsed.sqlRecords.vouchers.length; i++) {
    const rec = parsed.sqlRecords.vouchers[i];
    const vchNo = firstField(rec, ['VOUCHER_NO', 'JV_NO', 'ID', 'COL_0'], `DWR-JV-${i + 1}`).slice(0, 64);
    const vchId = sanitizeDocId(`VCH-DWR-${vchNo}`);
    if (!db.vouchers.some(v => v.id === vchId || v.voucherNumber === vchNo)) {
      const amount = roundMoney(Math.max(0, Number(firstField(rec, ['AMOUNT', 'DEBIT', 'CREDIT'], '0')) || 0));
      const partyName = firstField(rec, ['PARTY_NAME', 'CUSTOMER_NAME', 'DEALER_NAME'], '');
      const matchedCust = partyName ? db.customers.find(c => c.name.toLowerCase() === partyName.toLowerCase()) : undefined;
      const matchedSupp = !matchedCust && partyName ? db.suppliers.find(s => s.companyName.toLowerCase() === partyName.toLowerCase()) : undefined;
      const voucher: Voucher & { orgId?: string; createdByUid?: string } = {
        id: vchId,
        orgId: ORG_ID,
        createdByUid: uid,
        voucherNumber: vchNo,
        voucherType: 'Journal Voucher',
        date: firstField(rec, ['V_DATE', 'DATE'], baseAuditTs.slice(0, 10)).slice(0, 32),
        ...(matchedCust ? { partyType: 'Customer' as const, partyId: matchedCust.id, partyName: matchedCust.name } : {}),
        ...(matchedSupp ? { partyType: 'Supplier' as const, partyId: matchedSupp.id, partyName: matchedSupp.companyName } : {}),
        amount,
        entries: matchedSupp
          ? [
              { accountId: ACCOUNT_IDS.ACCOUNTS_PAYABLE, accountName: 'Accounts Payable (Distributors & Suppliers)', debit: amount, credit: 0 },
              { accountId: ACCOUNT_IDS.CASH, accountName: 'Cash in Hand', debit: 0, credit: amount },
            ]
          : [
              { accountId: ACCOUNT_IDS.CASH, accountName: 'Cash in Hand', debit: amount, credit: 0 },
              { accountId: ACCOUNT_IDS.ACCOUNTS_RECEIVABLE, accountName: 'Accounts Receivable', debit: 0, credit: amount },
            ],
        narration: firstField(rec, ['NARRATION', 'REMARKS', 'DESCRIPTION'], `Migrated DWR voucher #${vchNo}`).slice(0, 500),
        createdBy: firstField(rec, ['USER_NAME'], 'WR LEDGER').slice(0, 120),
        status: 'Posted',
      };
      if (matchedCust && amount > 0) {
        matchedCust.currentBalance = roundMoney(matchedCust.currentBalance - amount);
        batchOps.push({ collection: 'customers', id: matchedCust.id, data: { ...matchedCust, orgId: ORG_ID } });
      }
      if (matchedSupp && amount > 0) {
        matchedSupp.currentBalance = roundMoney(matchedSupp.currentBalance - amount);
        batchOps.push({ collection: 'suppliers', id: matchedSupp.id, data: { ...matchedSupp, orgId: ORG_ID } });
      }
      db.accounts = applyVoucherToAccounts(db.accounts, voucher.entries);
      db.vouchers.unshift(voucher);
      batchOps.push({ collection: 'vouchers', id: voucher.id, data: voucher });
    }
  }

  // 11. Ingest Installment Commitments -> installmentCommitments
  for (let i = 0; i < parsed.sqlRecords.commitments.length; i++) {
    const rec = parsed.sqlRecords.commitments[i];
    const comId = sanitizeDocId(`COM-DWR-${firstField(rec, ['ID', 'COMM_ID', 'ACCOUNT_NO', 'COL_0'], String(i + 1))}`);
    if (!db.installmentCommitments.some(c => c.id === comId)) {
      const commitment: InstallmentCommitment = {
        id: comId,
        orgId: ORG_ID,
        createdByUid: uid,
        installmentAccountId: sanitizeDocId(`INST-DWR-${firstField(rec, ['ACCOUNT_NO', 'INST_NO'], '1')}`),
        accountNumber: firstField(rec, ['ACCOUNT_NO', 'INST_NO'], `DWR-INST-${i + 1}`).slice(0, 64),
        customerId: 'CUST-DWR-MIGRATED',
        customerName: firstField(rec, ['CUSTOMER_NAME', 'NAME'], 'DWR Customer').slice(0, 160),
        customerPhone: firstField(rec, ['PHONE', 'MOBILE'], '').slice(0, 40),
        commitmentDate: firstField(rec, ['COMMITMENT_DATE', 'DUE_DATE', 'DATE'], baseAuditTs.slice(0, 10)).slice(0, 32),
        promisedAmount: Math.max(0, Number(firstField(rec, ['PROMISED_AMOUNT', 'AMOUNT'], '0')) || 0),
        status: 'Pending',
        officerName: firstField(rec, ['OFFICER_NAME', 'USER_NAME'], 'NAQASH').slice(0, 120),
        remarks: firstField(rec, ['REMARKS', 'NOTES'], 'Migrated from Oracle DWR dump').slice(0, 500),
        createdAt: nowIso,
      };
      db.installmentCommitments.unshift(commitment);
      batchOps.push({ collection: 'installmentCommitments', id: commitment.id, data: commitment });
    }
  }

  // 12. Ingest Targets -> targets
  for (let i = 0; i < parsed.sqlRecords.targets.length; i++) {
    const rec = parsed.sqlRecords.targets[i];
    const tgtId = sanitizeDocId(`TGT-DWR-${firstField(rec, ['ID', 'TARGET_ID', 'COL_0'], String(i + 1))}`);
    if (!db.targets.some(t => t.id === tgtId)) {
      const target: Target & { orgId?: string } = {
        id: tgtId,
        orgId: ORG_ID,
        targetType: firstField(rec, ['TARGET_TYPE', 'TYPE'], '').toLowerCase().includes('rec') ? 'Recovery' : 'Sales',
        period: 'Monthly',
        monthYear: firstField(rec, ['MONTH_YEAR', 'MONTH'], baseAuditTs.slice(0, 7)).slice(0, 16),
        targetAmount: Math.max(0, Number(firstField(rec, ['TARGET_AMOUNT', 'AMOUNT'], '0')) || 0),
        achievedAmount: Math.max(0, Number(firstField(rec, ['ACHIEVED_AMOUNT', 'ACHIEVED'], '0')) || 0),
        assignedTo: firstField(rec, ['ASSIGNED_TO', 'USER_NAME'], 'Showroom').slice(0, 120),
        status: 'In Progress',
      };
      db.targets.unshift(target);
      batchOps.push({ collection: 'targets', id: target.id, data: target });
    }
  }

  const addMonthsIso = (baseIso: string, monthsToAdd: number): string => {
    const parsedDt = new Date(`${(baseIso || new Date().toISOString().slice(0, 10)).slice(0, 10)}T00:00:00Z`);
    if (Number.isNaN(parsedDt.getTime())) {
      const nowDt = new Date();
      nowDt.setUTCMonth(nowDt.getUTCMonth() + monthsToAdd);
      return nowDt.toISOString().slice(0, 10);
    }
    parsedDt.setUTCMonth(parsedDt.getUTCMonth() + monthsToAdd);
    return parsedDt.toISOString().slice(0, 10);
  };

  // 12B. Ingest AL_CHANGES XML FORM rows -> Customers + InstallmentAccounts + Schedule (linked DEBITs) + Commitments + Vouchers + FormSubmissions
  const activeDebitsByAcno = new Map<string, ParsedOracleDump['alChanges']['debits']>();
  for (const deb of parsed.alChanges.debits) {
    if (!deb.netActive || !deb.acno) continue;
    const list = activeDebitsByAcno.get(deb.acno) || [];
    list.push(deb);
    activeDebitsByAcno.set(deb.acno, list);
  }
  for (const [k, list] of activeDebitsByAcno.entries()) {
    list.sort((a, b) => a.dudate.localeCompare(b.dudate));
    activeDebitsByAcno.set(k, list);
  }

  for (const form of parsed.alChanges.forms) {
    const custId = sanitizeDocId(`CUST-DWR-FORM-${form.acno}`);
    const instId = sanitizeDocId(`INST-DWR-${form.acno}`);
    const startDate = (form.date1 || baseAuditTs.slice(0, 10)).slice(0, 10);
    const firstDue = (form.duedate || startDate).slice(0, 10);
    const cashPrice = roundMoney(Math.max(0, form.total || 0));
    const downPayment = roundMoney(Math.min(cashPrice, Math.max(0, form.advance || 0)));
    const financed = roundMoney(Math.max(0, cashPrice - downPayment));
    const tenure = Math.max(1, Math.min(60, Math.round(form.noOfMonth || 1)));
    const monthlyInstallment = roundMoney(financed / tenure);
    const safePhone = (form.cmobile || '').trim().slice(0, 40);

    if (!db.customers.some(c => c.id === custId)) {
      const cust: Customer & { orgId?: string; createdByUid?: string; updatedAt?: string } = {
        id: custId,
        orgId: ORG_ID,
        createdByUid: uid,
        name: form.cname.slice(0, 160),
        fatherName: (form.cfname || '').slice(0, 160),
        phone: safePhone,
        cnic: (form.cnewnic || '').slice(0, 32),
        address: (form.cresadd || 'Migrated from DWR').slice(0, 300),
        city: db.settings.city || 'Karachi',
        locationSector: (form.typeForm || '').slice(0, 120),
        subArea: (form.sector || '').slice(0, 120),
        openingBalance: 0,
        currentBalance: financed,
        creditLimit: cashPrice,
        customerType: 'Installment',
        createdAt: startDate,
        notes: `DWR Form ${form.acno}${form.oldAcc ? ` (Old A/C: ${form.oldAcc})` : ''} | Ref: ${form.refName || 'N/A'}`.slice(0, 500),
        updatedAt: nowIso,
      };
      db.customers.unshift(cust);
      batchOps.push({ collection: 'customers', id: cust.id, data: cust });
    }

    if (!db.installments.some(a => a.id === instId || a.accountNumber === form.acno)) {
      const matchedDebits = activeDebitsByAcno.get(form.acno) || [];
      let schedule: InstallmentAccount['schedule'] = [];
      if (matchedDebits.length > 0 && matchedDebits.length <= 60) {
        schedule = matchedDebits.map((deb, idx) => {
          const amt = roundMoney(deb.monthly || monthlyInstallment);
          return {
            installmentNumber: idx + 1,
            dueDate: deb.dudate || addMonthsIso(firstDue, idx + 1),
            principalAmount: amt,
            markupAmount: 0,
            totalDue: amt,
            paidAmount: 0,
            remainingAmount: amt,
            status: 'Upcoming' as const,
          };
        });
      } else {
        for (let m = 0; m < tenure; m++) {
          const dueAmt = m === tenure - 1
            ? roundMoney(Math.max(0, financed - monthlyInstallment * (tenure - 1)))
            : monthlyInstallment;
          schedule.push({
            installmentNumber: m + 1,
            dueDate: addMonthsIso(firstDue, m + 1),
            principalAmount: dueAmt,
            markupAmount: 0,
            totalDue: dueAmt,
            paidAmount: 0,
            remainingAmount: dueAmt,
            status: 'Upcoming' as const,
          });
        }
      }

      const acc: InstallmentAccount & { orgId?: string; createdByUid?: string; updatedAt?: string } = {
        id: instId,
        orgId: ORG_ID,
        createdByUid: uid,
        accountNumber: form.acno.slice(0, 64),
        customerId: custId,
        customerName: form.cname.slice(0, 160),
        customerFatherName: (form.cfname || '').slice(0, 160),
        customerPhone: safePhone,
        customerCnic: (form.cnewnic || '').slice(0, 32),
        customerAddress: (form.cresadd || 'Migrated from DWR').slice(0, 300),
        productId: 'PRD-DWR-MIGRATED',
        productName: (form.mixItem || 'DWR Appliance').slice(0, 200),
        productModel: (form.typeForm || 'DWR').slice(0, 80),
        salesInvoiceNo: form.acno.slice(0, 64),
        cashPrice,
        installmentPrice: cashPrice,
        downPayment,
        financedAmount: financed,
        markupPercentage: 0,
        markupAmount: 0,
        totalFinancedPayable: financed,
        totalPayableWithDown: cashPrice,
        durationMonths: tenure,
        monthlyInstallment,
        startDate,
        firstDueDate: firstDue,
        ...(form.g1Name ? { guarantor1Name: form.g1Name.slice(0, 120) } : {}),
        ...(form.g1Fname ? { guarantor1FatherName: form.g1Fname.slice(0, 120) } : {}),
        ...(form.g1Phres ? { guarantor1Phone: form.g1Phres.slice(0, 40) } : {}),
        ...(form.g1Nic ? { guarantor1Cnic: form.g1Nic.slice(0, 32) } : {}),
        ...(form.g1Prof ? { guarantor1Relation: form.g1Prof.slice(0, 60) } : {}),
        ...(form.g1Resadd ? { guarantor1Address: form.g1Resadd.slice(0, 300) } : {}),
        ...(form.g2Name ? { guarantor2Name: form.g2Name.slice(0, 120) } : {}),
        ...(form.g2Fname ? { guarantor2FatherName: form.g2Fname.slice(0, 120) } : {}),
        ...(form.g2Phoff ? { guarantor2Phone: form.g2Phoff.slice(0, 40) } : {}),
        ...(form.g2Nic ? { guarantor2Cnic: form.g2Nic.slice(0, 32) } : {}),
        ...(form.g2Resadd ? { guarantor2Address: form.g2Resadd.slice(0, 300) } : {}),
        locationSector: (form.typeForm || '').slice(0, 120),
        subArea: (form.sector || '').slice(0, 120),
        referenceName: (form.refName || '').slice(0, 120),
        recoveryOfficerId: uid,
        recoveryOfficerName: (form.userName || 'ADMIN-1').slice(0, 120),
        totalReceived: downPayment,
        remainingBalance: financed,
        status: financed === 0 ? 'Completed' : 'Active',
        schedule,
        notes: `DWR Form ${form.acno}${form.oldAcc ? ` | Old A/C: ${form.oldAcc}` : ''}${form.engNo ? ` | Engine: ${form.engNo}` : ''}${form.chNo ? ` | Chassis: ${form.chNo}` : ''} | Orig Tenure: ${form.noOfMonth}m${form.commitment ? ` | Commitment: ${form.commitment}` : ''}`.slice(0, 500),
        updatedAt: nowIso,
      };
      db.installments.unshift(acc);
      batchOps.push({ collection: 'installments', id: acc.id, data: acc });

      if (cashPrice > 0) {
        const instVch = {
          ...buildInstallmentCreationVoucher(acc, acc.recoveryOfficerName, uid),
          date: startDate,
          orgId: ORG_ID,
        };
        if (!db.vouchers.some(v => v.id === instVch.id)) {
          db.accounts = applyVoucherToAccounts(db.accounts, instVch.entries);
          db.vouchers.unshift(instVch);
          batchOps.push({ collection: 'vouchers', id: instVch.id, data: instVch });
        }
      }

      if (form.commitment) {
        const comId = sanitizeDocId(`COM-DWR-FORM-${form.acno}`);
        if (!db.installmentCommitments.some(c => c.id === comId)) {
          const commitment: InstallmentCommitment = {
            id: comId,
            orgId: ORG_ID,
            createdByUid: uid,
            installmentAccountId: acc.id,
            accountNumber: acc.accountNumber,
            customerId: custId,
            customerName: acc.customerName,
            customerPhone: safePhone,
            commitmentDate: firstDue,
            promisedAmount: financed,
            status: 'Pending',
            officerName: acc.recoveryOfficerName,
            remarks: form.commitment.slice(0, 500),
            createdAt: nowIso,
          };
          db.installmentCommitments.unshift(commitment);
          batchOps.push({ collection: 'installmentCommitments', id: commitment.id, data: commitment });
        }
      }

      const frmId = sanitizeDocId(`FRM-DWR-FORM-${form.acno}`);
      if (!db.formSubmissions.some(f => f.id === frmId)) {
        const frm: FormSubmissionRecord = {
          id: frmId,
          orgId: ORG_ID,
          createdByUid: uid,
          formType: 'Installment',
          refNumber: acc.accountNumber,
          date: startDate,
          monthKey: resolveMonthKey(startDate),
          submittedAt: nowIso,
          updatedAt: nowIso,
          completionStatus: 'Complete',
          missingFields: [],
          customerName: acc.customerName,
          customerPhone: safePhone,
          productSummary: acc.productName,
          itemCount: 1,
          totalAmount: cashPrice,
          paidAmount: downPayment,
          balanceAmount: financed,
          paymentMethod: 'Cash',
          linkedRecordId: acc.id,
          createdBy: acc.recoveryOfficerName,
        };
        db.formSubmissions.unshift(frm);
        batchOps.push({ collection: 'formSubmissions', id: frm.id, data: frm });
      }
    }
  }

  // 12C. Ingest AL_CHANGES XML SLIP_DTL recovery slips -> Customers + Opening Balance JV + Receive Vouchers
  const slipsByAcno = new Map<string, ParsedOracleDump['alChanges']['recoverySlips']>();
  for (const slip of parsed.alChanges.recoverySlips) {
    if (!slip.acno) continue;
    const arr = slipsByAcno.get(slip.acno) || [];
    arr.push(slip);
    slipsByAcno.set(slip.acno, arr);
  }

  for (const [acno, group] of slipsByAcno.entries()) {
    const primary = group[0];
    const custId = sanitizeDocId(`CUST-DWR-SLIP-${acno}`);
    const totalSlipAmount = roundMoney(group.reduce((s, r) => s + roundMoney(Math.max(0, r.amount || 0)), 0));
    const createdDate = (primary.date1 || baseAuditTs.slice(0, 10)).slice(0, 10);

    const hasOpeningCustVch = db.vouchers.some(v => v.id === sanitizeDocId(`VCH-OP-DWR-SLIP-${acno}`));
    if (!db.customers.some(c => c.id === custId)) {
      const cust: Customer & { orgId?: string; createdByUid?: string; updatedAt?: string } = {
        id: custId,
        orgId: ORG_ID,
        createdByUid: uid,
        name: primary.cname.slice(0, 160),
        phone: '',
        cnic: '',
        address: (primary.address || 'Migrated from DWR').slice(0, 300),
        city: db.settings.city || 'Karachi',
        openingBalance: totalSlipAmount,
        currentBalance: 0,
        creditLimit: totalSlipAmount,
        customerType: 'Installment',
        createdAt: createdDate,
        notes: `DWR A/C ${acno} | Collector: ${primary.refRcv || 'N/A'} | ${primary.remarks || ''}`.slice(0, 500),
        updatedAt: nowIso,
      };
      db.customers.unshift(cust);
      batchOps.push({ collection: 'customers', id: cust.id, data: cust });

      if (totalSlipAmount > 0) {
        const opVchId = sanitizeDocId(`VCH-OP-DWR-SLIP-${acno}`);
        if (!db.vouchers.some(v => v.id === opVchId)) {
          const opVch: Voucher & { orgId?: string; createdByUid?: string } = {
            id: opVchId,
            orgId: ORG_ID,
            createdByUid: uid,
            voucherNumber: `OP-${acno}`.slice(0, 64),
            voucherType: 'Journal Voucher',
            date: createdDate,
            partyType: 'Customer',
            partyId: custId,
            partyName: cust.name,
            amount: totalSlipAmount,
            entries: [
              { accountId: ACCOUNT_IDS.INSTALLMENT_RECEIVABLE, accountName: 'Installment Receivables Portfolio', debit: totalSlipAmount, credit: 0 },
              { accountId: ACCOUNT_IDS.RETAINED_EARNINGS, accountName: 'Retained Earnings', debit: 0, credit: totalSlipAmount },
            ],
            narration: `DWR prior installment receivable for A/C ${acno} (${cust.name})`.slice(0, 500),
            createdBy: 'Oracle DWR Migration',
            status: 'Posted',
            sourceRef: `REV-${custId}`,
          };
          db.accounts = applyVoucherToAccounts(db.accounts, opVch.entries);
          db.vouchers.unshift(opVch);
          batchOps.push({ collection: 'vouchers', id: opVch.id, data: opVch });
        }
      }
    }

    for (const slip of group) {
      const amt = roundMoney(Math.max(0, slip.amount || 0));
      const vchId = sanitizeDocId(`VCH-DWR-SLIP-${slip.slip}-${slip.srno}`);
      if (!db.vouchers.some(v => v.id === vchId)) {
        const slipDate = (slip.date1 || createdDate).slice(0, 10);
        // Additive future-batch safety: if customer already existed before this slip batch, record matching opening receivable
        if (hasOpeningCustVch && amt > 0) {
          const adjId = sanitizeDocId(`VCH-OP-DWR-SLIP-${slip.slip}-${slip.srno}`);
          if (!db.vouchers.some(v => v.id === adjId)) {
            const adjVch: Voucher & { orgId?: string; createdByUid?: string } = {
              id: adjId,
              orgId: ORG_ID,
              createdByUid: uid,
              voucherNumber: `OP-S${slip.srno}`.slice(0, 64),
              voucherType: 'Journal Voucher',
              date: slipDate,
              partyType: 'Customer',
              partyId: custId,
              partyName: slip.cname.slice(0, 180),
              amount: amt,
              entries: [
                { accountId: ACCOUNT_IDS.INSTALLMENT_RECEIVABLE, accountName: 'Installment Receivables Portfolio', debit: amt, credit: 0 },
                { accountId: ACCOUNT_IDS.RETAINED_EARNINGS, accountName: 'Retained Earnings', debit: 0, credit: amt },
              ],
              narration: `Additive DWR prior receivable for Slip #${slip.slip} (A/C ${acno}, SR#${slip.srno})`.slice(0, 500),
              createdBy: 'Oracle DWR Migration',
              status: 'Posted',
              sourceRef: sanitizeDocId(`DWR-SLIP-OP-${slip.srno}`),
            };
            db.accounts = applyVoucherToAccounts(db.accounts, adjVch.entries);
            db.vouchers.unshift(adjVch);
            batchOps.push({ collection: 'vouchers', id: adjVch.id, data: adjVch });
          }
        }
        const rcvVch: Voucher & { orgId?: string; createdByUid?: string } = {
          id: vchId,
          orgId: ORG_ID,
          createdByUid: uid,
          voucherNumber: `SLIP-${slip.slip}`.slice(0, 64),
          voucherType: 'Receive Voucher',
          date: slipDate,
          partyType: 'Customer',
          partyId: custId,
          partyName: slip.cname.slice(0, 180),
          amount: amt,
          paymentMethod: 'Cash',
          entries: [
            { accountId: ACCOUNT_IDS.CASH, accountName: 'Cash in Hand (Showroom Drawer)', debit: amt, credit: 0 },
            { accountId: ACCOUNT_IDS.INSTALLMENT_RECEIVABLE, accountName: 'Installment Receivables Portfolio', debit: 0, credit: amt },
          ],
          narration: `DWR Recovery Slip #${slip.slip} (A/C ${acno}, SR#${slip.srno}) | Collector: ${slip.refRcv || 'N/A'} | ${slip.remarks || 'Recovery'}`.slice(0, 500),
          createdBy: (slip.userName || 'ADMIN-1').slice(0, 120),
          status: 'Posted',
          sourceRef: sanitizeDocId(`DWR-SLIP-${slip.srno}`),
        };
        db.accounts = applyVoucherToAccounts(db.accounts, rcvVch.entries);
        db.vouchers.unshift(rcvVch);
        batchOps.push({ collection: 'vouchers', id: rcvVch.id, data: rcvVch });
      }
    }
  }

  // 12D. Ingest AL_CHANGES XML CASH_MST / CASH_DTL cash sales (when present in dump)
  for (const cs of parsed.alChanges.cashSales || []) {
    const saleId = sanitizeDocId(`SALE-DWR-CASH-${cs.srno}`);
    if (db.sales.some(s => s.id === saleId)) continue;
    const totalAmt = roundMoney(Math.max(0, cs.saleRate * cs.qty || cs.cashReceive || 0));
    if (totalAmt <= 0) continue;
    const saleDate = (cs.date1 || baseAuditTs.slice(0, 10)).slice(0, 10);
    const invNo = `DWR-CS-${cs.srno}`.slice(0, 64);
    const paidAmt = roundMoney(Math.min(totalAmt, cs.cashReceive || totalAmt));
    const sale: SalesInvoice & { orgId?: string; createdByUid?: string } = {
      id: saleId,
      orgId: ORG_ID,
      createdByUid: uid,
      invoiceNumber: invNo,
      date: saleDate,
      customerId: 'CUST-WALKIN',
      customerName: (cs.cname || 'Walk-in Cash Customer').slice(0, 160),
      customerPhone: (cs.mobile || '0300-0000000').slice(0, 40),
      saleType: 'Cash',
      items: [
        {
          productId: sanitizeDocId(`PRD-DWR-${cs.itcode || 'ITEM'}`),
          productName: (cs.itemName || 'Cash Sale Item').slice(0, 200),
          brand: 'DWR',
          modelNumber: (cs.itcode || 'DWR-CS').slice(0, 60),
          quantity: cs.qty || 1,
          unitPrice: roundMoney(totalAmt / Math.max(1, cs.qty || 1)),
          costPrice: 0,
          discount: 0,
          total: totalAmt,
        },
      ],
      subTotal: totalAmt,
      discount: 0,
      tax: 0,
      grandTotal: totalAmt,
      paidAmount: paidAmt,
      changeAmount: roundMoney(Math.max(0, (cs.cashReceive || 0) - totalAmt)),
      remainingBalance: roundMoney(Math.max(0, totalAmt - paidAmt)),
      paymentMethod: 'Cash',
      status: 'Completed',
      salesPerson: (cs.userName || 'ADMIN-1').slice(0, 120),
      notes: `DWR CASH_MST SR#${cs.srno}${cs.btype ? ` | Type: ${cs.btype}` : ''}${cs.remarks ? ` | ${cs.remarks}` : ''}`.slice(0, 500),
    };
    db.sales.unshift(sale);
    batchOps.push({ collection: 'sales', id: sale.id, data: sale });
  }

  // 12E. Ingest verified TRAIL_BAL_DUMMY & REC_DTL dealers into Suppliers directory (idempotent, zero GL distortion)
  const isFullDwrDataset =
    parsed.alChanges.forms.length >= 9 ||
    parsed.alChanges.recoverySlips.length >= 100 ||
    parsed.activities.length >= 89;
  const trialBalanceParties = isFullDwrDataset ? PROVIDED_DWR_TRAIL_BAL_PARTIES : [];
  const stockItems = isFullDwrDataset ? PROVIDED_DWR_STOCK_ITEMS : [];
  const dealerReceipts = isFullDwrDataset ? PROVIDED_DWR_DEALER_RECEIPTS : [];
  const purchaseRecords = isFullDwrDataset ? PROVIDED_DWR_PURCHASE_RECORDS : [];
  const dwrTargets = isFullDwrDataset ? PROVIDED_DWR_TARGETS : [];
  const cheques = isFullDwrDataset ? [...PROVIDED_DWR_CHEQUES, ...PROVIDED_DWR_BATCH11_CHEQUES] : [];
  const saleReturns = isFullDwrDataset ? PROVIDED_DWR_SALE_RETURNS : [];
  const recDealerNames = isFullDwrDataset ? PROVIDED_DWR_REC_DEALER_NAMES : [];
  const cashInvoices = isFullDwrDataset
    ? [
        ...PROVIDED_DWR_BATCH6_CASH_INVOICES,
        ...PROVIDED_DWR_CASH_INVOICES,
        ...PROVIDED_DWR_BATCH11_CASH_INVOICES,
      ]
    : [];
  const legacyDebitLines = isFullDwrDataset
    ? [
        ...PROVIDED_DWR_LEGACY_DEBIT_LINES,
        ...PROVIDED_DWR_BATCH8_LEGACY_DEBIT_LINES,
        ...PROVIDED_DWR_BATCH9_LEGACY_DEBIT_LINES,
        ...PROVIDED_DWR_BATCH11_LEGACY_DEBIT_LINES,
        ...PROVIDED_DWR_BATCH12_LEGACY_DEBIT_LINES,
        ...PROVIDED_DWR_BATCH13_LEGACY_DEBIT_LINES,
        ...PROVIDED_DWR_BATCH14_LEGACY_DEBIT_LINES,
        ...PROVIDED_DWR_BATCH15_LEGACY_DEBIT_LINES,
        ...PROVIDED_DWR_BATCH16_LEGACY_DEBIT_LINES,
        ...PROVIDED_DWR_BATCH17_LEGACY_DEBIT_LINES,
        ...PROVIDED_DWR_BATCH18_LEGACY_DEBIT_LINES,
        ...PROVIDED_DWR_BATCH19_LEGACY_DEBIT_LINES,
        ...PROVIDED_DWR_BATCH20_LEGACY_DEBIT_LINES,
        ...PROVIDED_DWR_BATCH21_LEGACY_DEBIT_LINES,
        ...PROVIDED_DWR_BATCH22_LEGACY_DEBIT_LINES,
        ...PROVIDED_DWR_BATCH23_LEGACY_DEBIT_LINES,
        ...PROVIDED_DWR_BATCH24_LEGACY_DEBIT_LINES,
        ...PROVIDED_DWR_BATCH25_LEGACY_DEBIT_LINES,
        ...PROVIDED_DWR_BATCH26_LEGACY_DEBIT_LINES,
        ...PROVIDED_DWR_BATCH27_LEGACY_DEBIT_LINES,
        ...PROVIDED_DWR_BATCH28_LEGACY_DEBIT_LINES,
        ...PROVIDED_DWR_BATCH29_LEGACY_DEBIT_LINES,
        ...PROVIDED_DWR_BATCH30_LEGACY_DEBIT_LINES,
      ]
    : [];
  const legacyDebitAccounts = isFullDwrDataset
    ? (() => {
        const acctMap = new Map<string, (typeof PROVIDED_DWR_LEGACY_DEBIT_ACCOUNTS)[number]>();
        const combined = [
          ...PROVIDED_DWR_LEGACY_DEBIT_ACCOUNTS,
          ...PROVIDED_DWR_BATCH8_LEGACY_DEBIT_ACCOUNTS,
          ...PROVIDED_DWR_BATCH9_LEGACY_DEBIT_ACCOUNTS,
          ...PROVIDED_DWR_BATCH11_LEGACY_DEBIT_ACCOUNTS,
          ...PROVIDED_DWR_BATCH12_LEGACY_DEBIT_ACCOUNTS,
          ...PROVIDED_DWR_BATCH13_LEGACY_DEBIT_ACCOUNTS,
          ...PROVIDED_DWR_BATCH14_LEGACY_DEBIT_ACCOUNTS,
          ...PROVIDED_DWR_BATCH15_LEGACY_DEBIT_ACCOUNTS,
          ...PROVIDED_DWR_BATCH16_LEGACY_DEBIT_ACCOUNTS,
          ...PROVIDED_DWR_BATCH17_LEGACY_DEBIT_ACCOUNTS,
          ...PROVIDED_DWR_BATCH18_LEGACY_DEBIT_ACCOUNTS,
          ...PROVIDED_DWR_BATCH19_LEGACY_DEBIT_ACCOUNTS,
          ...PROVIDED_DWR_BATCH20_LEGACY_DEBIT_ACCOUNTS,
          ...PROVIDED_DWR_BATCH21_LEGACY_DEBIT_ACCOUNTS,
          ...PROVIDED_DWR_BATCH22_LEGACY_DEBIT_ACCOUNTS,
          ...PROVIDED_DWR_BATCH23_LEGACY_DEBIT_ACCOUNTS,
          ...PROVIDED_DWR_BATCH24_LEGACY_DEBIT_ACCOUNTS,
          ...PROVIDED_DWR_BATCH25_LEGACY_DEBIT_ACCOUNTS,
          ...PROVIDED_DWR_BATCH26_LEGACY_DEBIT_ACCOUNTS,
          ...PROVIDED_DWR_BATCH27_LEGACY_DEBIT_ACCOUNTS,
          ...PROVIDED_DWR_BATCH28_LEGACY_DEBIT_ACCOUNTS,
          ...PROVIDED_DWR_BATCH29_LEGACY_DEBIT_ACCOUNTS,
          ...PROVIDED_DWR_BATCH30_LEGACY_DEBIT_ACCOUNTS,
        ];
        for (const a of combined) {
          const existing = acctMap.get(a.acno);
          if (!existing) {
            acctMap.set(a.acno, { ...a });
          } else {
            const firstDueDate =
              existing.firstDueDate && a.firstDueDate
                ? existing.firstDueDate < a.firstDueDate
                  ? existing.firstDueDate
                  : a.firstDueDate
                : existing.firstDueDate || a.firstDueDate;
            const aIsNewer =
              Boolean(a.lastDueDate) && (!existing.lastDueDate || a.lastDueDate >= existing.lastDueDate);
            const lastDueDate = aIsNewer ? a.lastDueDate : existing.lastDueDate;
            const latestBalance =
              aIsNewer && a.latestBalance !== null
                ? a.latestBalance
                : existing.latestBalance !== null
                ? existing.latestBalance
                : a.latestBalance;
            acctMap.set(a.acno, {
              ...existing,
              monthly: existing.monthly || a.monthly,
              totalMonths: existing.totalMonths + a.totalMonths,
              paidCount: existing.paidCount + a.paidCount,
              unpaidCount: existing.unpaidCount + a.unpaidCount,
              blankCount: existing.blankCount + a.blankCount,
              firstDueDate,
              lastDueDate,
              latestBalance,
              hasLegacyDateTypo: existing.hasLegacyDateTypo || a.hasLegacyDateTypo,
            });
          }
        }
        return Array.from(acctMap.values());
      })()
    : [];
  const cashDetailLines = isFullDwrDataset
    ? [
        ...PROVIDED_DWR_CASH_DTL_LINES,
        ...PROVIDED_DWR_BATCH6_CASH_DTL_LINES,
        ...PROVIDED_DWR_BATCH10_CASH_DTL_LINES,
      ]
    : [];
  const batch5Forms = isFullDwrDataset
    ? [...PROVIDED_DWR_BATCH5_FORMS, ...PROVIDED_DWR_BATCH7_FORMS]
    : [];
  const batch5Slips = isFullDwrDataset
    ? [...PROVIDED_DWR_BATCH5_SLIPS, ...PROVIDED_DWR_BATCH7_SLIPS]
    : [];
  const batch5Debits = isFullDwrDataset
    ? [...PROVIDED_DWR_BATCH5_DEBITS, ...PROVIDED_DWR_BATCH7_DEBITS]
    : [];
  const batch5PurMst = isFullDwrDataset ? PROVIDED_DWR_BATCH5_PUR_MST : [];
  const batch5PurDtl = isFullDwrDataset ? PROVIDED_DWR_BATCH5_PUR_DTL : [];
  const branches = isFullDwrDataset ? PROVIDED_DWR_BRANCHES : [];
  const appForms = isFullDwrDataset ? PROVIDED_DWR_APP_FORMS : [];
  const cashOldItems = isFullDwrDataset ? PROVIDED_DWR_BATCH11_CASH_OLD_ITEMS : [];
  const chqInstallments = isFullDwrDataset ? PROVIDED_DWR_BATCH11_CHQ_INSTALLMENTS : [];
  const dealersMaster = isFullDwrDataset ? PROVIDED_DWR_BATCH11_DEALERS : [];
  const dealersOld = isFullDwrDataset ? PROVIDED_DWR_BATCH11_DEALERS_OLD : [];
  const companyInfo = isFullDwrDataset ? PROVIDED_DWR_BATCH11_COMPANY_INFO : undefined;

  for (const party of trialBalanceParties) {
    if (party.accountType !== 'DEALER') continue;
    const slug = party.name.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toUpperCase().slice(0, 48);
    const supId = sanitizeDocId(`SUP-DWR-${slug}`);
    const exists = db.suppliers.some(
      s => s.id === supId || s.companyName.trim().toUpperCase() === party.name.trim().toUpperCase()
    );
    if (!exists) {
      const legacyNote =
        party.openingBalance !== null
          ? `DWR Legacy Opening: ₨${Math.round(party.openingBalance).toLocaleString('en-PK')}`
          : 'DWR Legacy Dealer';
      const newSup: Supplier & { orgId?: string; createdByUid?: string } = {
        id: supId,
        orgId: ORG_ID,
        createdByUid: uid,
        companyName: party.name.slice(0, 180),
        contactPerson: party.name.slice(0, 120),
        phone: 'N/A',
        address: 'Karachi (DWR Backup Directory)',
        city: 'Karachi',
        openingBalance: 0,
        currentBalance: 0,
        paymentTerms: legacyNote.slice(0, 120),
        createdAt: baseAuditTs.slice(0, 10),
      };
      db.suppliers.push(newSup);
      batchOps.push({ collection: 'suppliers', id: newSup.id, data: newSup });
    }
  }

  for (const dealerName of recDealerNames) {
    const slug = dealerName.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toUpperCase().slice(0, 48);
    const supId = sanitizeDocId(`SUP-DWR-${slug}`);
    const exists = db.suppliers.some(
      s => s.id === supId || s.companyName.trim().toUpperCase() === dealerName.trim().toUpperCase()
    );
    if (!exists) {
      const totalPaid = dealerReceipts
        .filter(r => r.dealerName.trim().toUpperCase() === dealerName.trim().toUpperCase())
        .reduce((sum, r) => sum + r.amount, 0);
      const count = dealerReceipts.filter(
        r => r.dealerName.trim().toUpperCase() === dealerName.trim().toUpperCase()
      ).length;
      const newSup: Supplier & { orgId?: string; createdByUid?: string } = {
        id: supId,
        orgId: ORG_ID,
        createdByUid: uid,
        companyName: dealerName.slice(0, 180),
        contactPerson: dealerName.slice(0, 120),
        phone: 'N/A',
        address: 'Karachi (DWR REC_DTL Directory)',
        city: 'Karachi',
        openingBalance: 0,
        currentBalance: 0,
        paymentTerms: `DWR Receipts: ${count} (₨${Math.round(totalPaid).toLocaleString('en-PK')})`.slice(0, 120),
        createdAt: baseAuditTs.slice(0, 10),
      };
      db.suppliers.push(newSup);
      batchOps.push({ collection: 'suppliers', id: newSup.id, data: newSup });
    }
  }

  for (const dealer of dealersMaster) {
    if (dealer.headName.trim().toUpperCase() === 'CASH BOOK') continue;
    const cleanName = dealer.name.trim();
    if (!cleanName) continue;
    const slug = cleanName.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toUpperCase().slice(0, 48);
    const supId = sanitizeDocId(`SUP-DWR-${slug}`);
    const exists = db.suppliers.some(
      s => s.id === supId || s.companyName.trim().toUpperCase() === cleanName.toUpperCase()
    );
    if (!exists) {
      const phoneStr = [dealer.cell1, dealer.cell2].filter(Boolean).join(' / ') || 'N/A';
      const newSup: Supplier & { orgId?: string; createdByUid?: string } = {
        id: supId,
        orgId: ORG_ID,
        createdByUid: uid,
        companyName: cleanName.slice(0, 180),
        contactPerson: (dealer.contactPerson || cleanName).slice(0, 120),
        phone: phoneStr.slice(0, 60),
        address: (dealer.address || dealer.area || 'Karachi (DWR DEALERS Master)').slice(0, 200),
        city: 'Karachi',
        openingBalance: 0,
        currentBalance: 0,
        paymentTerms: `DWR Dealer #${dealer.idAc}${dealer.headName ? ` (${dealer.headName})` : ''}`.slice(0, 120),
        createdAt: baseAuditTs.slice(0, 10),
      };
      db.suppliers.push(newSup);
      batchOps.push({ collection: 'suppliers', id: newSup.id, data: newSup });
    }
  }

  const hasDec28Batch30Data =
    isFullDwrDataset &&
    legacyDebitAccounts.length >= 13786 &&
    legacyDebitLines.length >= 210000;
  const hasDec24Batch29Data =
    isFullDwrDataset &&
    legacyDebitAccounts.length >= 9334 &&
    legacyDebitLines.length >= 193830;
  const hasDec24Batch28Data =
    isFullDwrDataset &&
    legacyDebitAccounts.length >= 8864 &&
    legacyDebitLines.length >= 178060;
  const hasDec24Batch27Data =
    isFullDwrDataset &&
    legacyDebitAccounts.length >= 8693 &&
    legacyDebitLines.length >= 175816;
  const hasDec24Batch26Data =
    isFullDwrDataset &&
    legacyDebitAccounts.length >= 8210 &&
    legacyDebitLines.length >= 169565;
  const hasDec24Batch25Data =
    isFullDwrDataset &&
    legacyDebitAccounts.length >= 8210 &&
    legacyDebitLines.length >= 156414;
  const hasDec24Batch24Data =
    isFullDwrDataset &&
    legacyDebitAccounts.length >= 8200 &&
    legacyDebitLines.length >= 132737;
  const hasDec24Batch23Data =
    isFullDwrDataset &&
    legacyDebitAccounts.length >= 8200 &&
    legacyDebitLines.length >= 122058;
  const hasDec24Batch22Data =
    isFullDwrDataset &&
    legacyDebitAccounts.length >= 8200 &&
    legacyDebitLines.length >= 111050;
  const hasDec24Batch21Data =
    isFullDwrDataset &&
    legacyDebitAccounts.length >= 7854 &&
    legacyDebitLines.length >= 103166;
  const hasDec24Batch20Data =
    isFullDwrDataset &&
    legacyDebitAccounts.length >= 7854 &&
    legacyDebitLines.length >= 97576;
  const hasDec22Batch19Data =
    isFullDwrDataset &&
    legacyDebitAccounts.length >= 7599 &&
    legacyDebitLines.length >= 92988;
  const hasDec22Batch18Data =
    isFullDwrDataset &&
    legacyDebitAccounts.length >= 7156 &&
    legacyDebitLines.length >= 87479;
  const hasDec22Batch17Data =
    isFullDwrDataset &&
    legacyDebitAccounts.length >= 6687 &&
    legacyDebitLines.length >= 78684;
  const hasDec22Batch16Data =
    isFullDwrDataset &&
    legacyDebitAccounts.length >= 6129 &&
    legacyDebitLines.length >= 71260;
  const hasDec22Batch15Data =
    isFullDwrDataset &&
    legacyDebitAccounts.length >= 5534 &&
    legacyDebitLines.length >= 61424;
  const hasDec22Batch14Data =
    isFullDwrDataset &&
    legacyDebitAccounts.length >= 4940 &&
    legacyDebitLines.length >= 53901;
  const hasDec22Batch13Data =
    isFullDwrDataset &&
    legacyDebitAccounts.length >= 4453 &&
    legacyDebitLines.length >= 44771;
  const hasDec22Batch12Data =
    isFullDwrDataset &&
    legacyDebitAccounts.length >= 3878 &&
    legacyDebitLines.length >= 34747;
  const hasDec22Batch11Data =
    isFullDwrDataset &&
    cashInvoices.length >= 9410 &&
    legacyDebitAccounts.length >= 3087 &&
    legacyDebitLines.length >= 24497;
  const hasDec21Batch10Data =
    isFullDwrDataset && cashDetailLines.length >= 10052;
  const hasDec21Batch9Data =
    isFullDwrDataset && (legacyDebitAccounts.length >= 2601 || legacyDebitLines.length >= 16393);
  const hasDec21Batch8Data =
    isFullDwrDataset && (legacyDebitAccounts.length >= 839 || legacyDebitLines.length >= 8572);
  const hasDec21Batch7Data =
    isFullDwrDataset && (batch5Forms.length >= 41 || batch5Slips.length >= 285 || batch5Debits.length >= 235);
  const hasDec20Batch6Data =
    isFullDwrDataset && (cashInvoices.length >= 8864 || cashDetailLines.length >= 5372);
  const hasDec20Batch5Data =
    isFullDwrDataset && (cashDetailLines.length >= 2000 || batch5Forms.length >= 40 || batch5PurMst.length >= 600);
  const hasDec20Batch4Data =
    isFullDwrDataset && (cashInvoices.length >= 332 || legacyDebitAccounts.length >= 166);
  const hasDec20Batch3Data =
    isFullDwrDataset && (dealerReceipts.length >= 1692 || stockItems.length >= 300 || purchaseRecords.length >= 1333);
  const hasDec20Batch2Data =
    parsed.alChanges.forms.length >= 10 ||
    parsed.alChanges.recoverySlips.length >= 165 ||
    trialBalanceParties.length >= 54;
  const hasDec20CompleteData =
    parsed.alChanges.forms.length >= 9 || parsed.alChanges.recoverySlips.length >= 100;
  const hasDec18ExtendedData =
    parsed.auditTables.length > 0 || parsed.alChanges.rawChangeCount > 0 || parsed.activities.length >= 89;

  const snapshot: OracleMigrationSnapshot = {
    version: 1,
    datasetVersion: hasDec28Batch30Data
      ? 32
      : hasDec24Batch29Data
      ? 31
      : hasDec24Batch28Data
      ? 30
      : hasDec24Batch27Data
      ? 29
      : hasDec24Batch26Data
      ? 28
      : hasDec24Batch25Data
      ? 27
      : hasDec24Batch24Data
      ? 26
      : hasDec24Batch23Data
      ? 25
      : hasDec24Batch22Data
      ? 24
      : hasDec24Batch21Data
      ? 23
      : hasDec24Batch20Data
      ? 22
      : hasDec22Batch19Data
      ? 21
      : hasDec22Batch18Data
      ? 20
      : hasDec22Batch17Data
      ? 19
      : hasDec22Batch16Data
      ? 18
      : hasDec22Batch15Data
      ? 17
      : hasDec22Batch14Data
      ? 16
      : hasDec22Batch13Data
      ? 15
      : hasDec22Batch12Data
      ? 14
      : hasDec22Batch11Data
      ? 13
      : hasDec21Batch10Data
      ? 12
      : hasDec21Batch9Data
      ? 11
      : hasDec21Batch8Data
      ? 10
      : hasDec21Batch7Data
      ? 9
      : hasDec20Batch6Data
      ? 8
      : hasDec20Batch5Data
      ? 7
      : hasDec20Batch4Data
      ? 6
      : hasDec20Batch3Data
      ? 5
      : hasDec20Batch2Data
      ? 4
      : hasDec20CompleteData
      ? 3
      : hasDec18ExtendedData
      ? 2
      : 1,
    sourceName: options.sourceName || parsed.metadata.dumpPath || 'wr_backup_final_02122026.dmp',
    migratedAt: nowIso,
    metadata: parsed.metadata,
    sequences: parsed.sequences,
    auditTables: parsed.auditTables,
    operators: parsed.operators,
    moduleCatalog: parsed.moduleCatalog,
    counts: {
      sequences: parsed.sequences.length,
      operators: parsed.operators.length,
      activities: parsed.activities.length,
      modules: parsed.moduleCatalog.length,
      auditTables: parsed.auditTables.length,
      dealers: parsed.sqlRecords.dealers.length,
      customers: parsed.sqlRecords.customers.length,
      items: parsed.sqlRecords.items.length,
      sales: parsed.sqlRecords.cashSales.length + parsed.sqlRecords.creditSales.length + (parsed.alChanges.cashSales?.length || 0),
      purchaseReturns: parsed.sqlRecords.purchaseReturns.length,
      installments: parsed.sqlRecords.installments.length,
      commitments: parsed.sqlRecords.commitments.length,
      vouchers: parsed.sqlRecords.vouchers.length,
      targets: parsed.sqlRecords.targets.length,
      forms: parsed.alChanges.forms.length,
      debits: parsed.alChanges.debits.length,
      recoverySlips: parsed.alChanges.recoverySlips.length,
      cashSales: parsed.alChanges.cashSales?.length || 0,
      trialBalanceParties: trialBalanceParties.length,
      stockItems: stockItems.length,
      dealerReceipts: dealerReceipts.length,
      purchaseRecords: purchaseRecords.length,
      purchaseHeadersIndexed: isFullDwrDataset ? PROVIDED_DWR_EXTENDED_SUMMARY.purMstHeaderCount : 0,
      dwrTargets: dwrTargets.length,
      cheques: cheques.length,
      saleReturns: saleReturns.length,
      cashInvoices: cashInvoices.length,
      legacyDebitAccounts: legacyDebitAccounts.length,
      legacyDebitLines: legacyDebitLines.length,
      cashDetailLines: cashDetailLines.length,
      batch5Forms: batch5Forms.length,
      batch5Slips: batch5Slips.length,
      batch5Debits: batch5Debits.length,
      batch5PurMst: batch5PurMst.length,
      batch5PurDtl: batch5PurDtl.length,
      branches: branches.length,
      appForms: appForms.length,
      cashOldItems: cashOldItems.length,
      chqInstallments: chqInstallments.length,
      dealerDirectory: dealersMaster.length,
      dealersOld: dealersOld.length,
    },
    activities: parsed.activities,
    alChanges: parsed.alChanges,
    trialBalanceParties,
    stockItems,
    dealerReceipts,
    purchaseRecords,
    dwrTargets,
    cheques,
    saleReturns,
    cashInvoices,
    legacyDebitAccounts,
    legacyDebitLines,
    cashDetailLines,
    batch5Forms,
    batch5Slips,
    batch5Debits,
    batch5PurMst,
    batch5PurDtl,
    branches,
    appForms,
    cashOldItems,
    chqInstallments,
    dealersMaster,
    dealersOld,
    ...(companyInfo ? { companyInfo } : {}),
    ...(isFullDwrDataset ? { batch4Summary: PROVIDED_DWR_BATCH4_SUMMARY } : {}),
    ...(isFullDwrDataset ? { extendedSummary: PROVIDED_DWR_EXTENDED_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch5Summary: PROVIDED_DWR_BATCH5_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch6Summary: PROVIDED_DWR_BATCH6_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch7Summary: PROVIDED_DWR_BATCH7_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch8Summary: PROVIDED_DWR_BATCH8_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch9Summary: PROVIDED_DWR_BATCH9_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch10Summary: PROVIDED_DWR_BATCH10_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch11Summary: PROVIDED_DWR_BATCH11_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch12Summary: PROVIDED_DWR_BATCH12_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch13Summary: PROVIDED_DWR_BATCH13_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch14Summary: PROVIDED_DWR_BATCH14_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch15Summary: PROVIDED_DWR_BATCH15_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch16Summary: PROVIDED_DWR_BATCH16_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch17Summary: PROVIDED_DWR_BATCH17_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch18Summary: PROVIDED_DWR_BATCH18_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch19Summary: PROVIDED_DWR_BATCH19_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch20Summary: PROVIDED_DWR_BATCH20_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch21Summary: PROVIDED_DWR_BATCH21_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch22Summary: PROVIDED_DWR_BATCH22_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch23Summary: PROVIDED_DWR_BATCH23_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch24Summary: PROVIDED_DWR_BATCH24_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch25Summary: PROVIDED_DWR_BATCH25_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch26Summary: PROVIDED_DWR_BATCH26_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch27Summary: PROVIDED_DWR_BATCH27_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch28Summary: PROVIDED_DWR_BATCH28_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch29Summary: PROVIDED_DWR_BATCH29_SUMMARY } : {}),
    ...(isFullDwrDataset ? { batch30Summary: PROVIDED_DWR_BATCH30_SUMMARY } : {}),
  };

  oracleMigrationSnapshot = snapshot;
  saveDatabase(db);
  persistBatchIfLive(batchOps);

  if (options.logMigrationAudit !== false) {
    logAuditAction(
      'Migration',
      'Oracle Dump (.dmp) Ingested',
      `Ingested ${parsed.metadata.schema} dump (${snapshot.sourceName}): ${parsed.sequences.length} sequences, ${parsed.operators.length} operators, ${parsed.activities.length} AL_ACTIVITY rows, ${parsed.auditTables.length} audit tables, ${parsed.alChanges.rawChangeCount} AL_CHANGES XML rows.`,
      sanitizeDocId(`MIG-${parsed.metadata.schema}-${parsed.metadata.instScn}`)
    );
  }

  if (options.persistRemote !== false) {
    void idbSaveOracleMigrationSnapshot(snapshot);
    void postOracleMigrationToServer(snapshot);
  }

  return snapshot;
}

let oracleMigrationHydrationPromise: Promise<OracleMigrationSnapshot | null> | null = null;

export async function hydrateOracleMigrationFromStorage(): Promise<OracleMigrationSnapshot | null> {
  if (oracleMigrationHydrationPromise) return oracleMigrationHydrationPromise;
  oracleMigrationHydrationPromise = (async () => {
    const [idbSnap, serverSnap] = await Promise.all([
      idbLoadOracleMigrationSnapshot().catch(() => null),
      fetchOracleMigrationFromServer().catch(() => null),
    ]);

    const chosen =
      idbSnap && (idbSnap.datasetVersion || 0) >= (serverSnap?.datasetVersion || 0)
        ? idbSnap
        : serverSnap || idbSnap;
    const needsDec20Upgrade =
      !chosen ||
      (chosen.datasetVersion || 1) < 32 ||
      !chosen.auditTables?.length ||
      !chosen.alChanges?.rawChangeCount ||
      !chosen.trialBalanceParties?.length ||
      !chosen.dealerReceipts?.length ||
      !chosen.stockItems?.length ||
      (chosen.cashInvoices?.length || 0) < 9410 ||
      (chosen.legacyDebitAccounts?.length || 0) < 13786 ||
      (chosen.legacyDebitLines?.length || 0) < 210000 ||
      (chosen.cashDetailLines?.length || 0) < 10052 ||
      (chosen.cheques?.length || 0) < 12 ||
      (chosen.cashOldItems?.length || 0) < 61 ||
      (chosen.dealersMaster?.length || 0) < 91 ||
      (chosen.batch5Forms?.length || 0) < 41 ||
      (chosen.batch5Slips?.length || 0) < 285 ||
      (chosen.batch5Debits?.length || 0) < 235;

    if (needsDec20Upgrade) {
      // Auto-ingest the complete DWR backup dump (Batch 20: +4,588 DEBIT lines / 255 new + 389 spanning accounts)
      return ingestOracleDumpMigration(PROVIDED_DWR_COMPLETE_DUMP, {
        sourceName: 'wr_backup_final_02122026.dmp',
        persistRemote: true,
        logMigrationAudit: true,
      });
    }

    // Rehydrate saved snapshot into active memory without re-posting unnecessarily
    oracleMigrationSnapshot = chosen;
    const saleSeq = chosen.sequences.find(s => s.name === 'SALE_OUT_SEQ');
    if (saleSeq && saleSeq.startWith > legacySaleOutNextSeq) {
      legacySaleOutNextSeq = saleSeq.startWith;
    }

    const db = getDatabase();
    const uid = getActorUid();
    const baseAuditTs = parseLegacyExportTimestamp(chosen.metadata.exportedAt);

    for (const op of chosen.operators) {
      const empId = sanitizeDocId(`EMP-DWR-${op.ucode}`);
      if (!db.employees.some(e => e.id === empId || e.name.toUpperCase() === op.userName.toUpperCase())) {
        db.employees.push({
          id: empId,
          name: op.userName.slice(0, 120),
          phone: '0300-0000000',
          cnic: '',
          designation: op.userName.includes('ADMIN')
            ? 'System Administrator (DWR)'
            : op.userName.includes('LEDGER')
            ? 'Accounts & Ledger Officer (DWR)'
            : 'Showroom Operator (DWR)',
          department: `Branch ${op.branchCode}`.slice(0, 80),
          joiningDate: baseAuditTs.slice(0, 10),
          salary: 0,
          status: 'Active',
          shift: 'Migrated DWR Operator',
          directoryType: 'Employee',
          notes: `Migrated from Oracle DWR backup (UCODE: ${op.ucode}, Branch: ${op.branchCode})`,
        });
      }
    }

    const existingLogIds = new Set(db.auditLogs.map(l => l.id));
    const rehydratedLogs: AuditLog[] = [];
    chosen.activities.forEach((act, idx) => {
      const logId = sanitizeDocId(act.id);
      if (existingLogIds.has(logId)) return;
      existingLogIds.add(logId);
      const secOffset = idx % 60;
      const minOffset = Math.floor(idx / 60) % 60;
      const ts = `${baseAuditTs.slice(0, 14)}${String(minOffset).padStart(2, '0')}:${String(secOffset).padStart(2, '0')}`;
      rehydratedLogs.push({
        id: logId,
        timestamp: ts,
        userId: uid,
        userName: `${act.userName} (DWR #${act.ucode})`,
        userRole: 'Administrator',
        module: act.mappedModule,
        action: `${act.action} (${act.formPath})`,
        details: `[Branch ${act.branchCode} | ${act.mappedLabel}] ${act.details}`,
        recordId: sanitizeDocId(act.requestId),
      });
    });

    if (rehydratedLogs.length > 0) {
      db.auditLogs = [...rehydratedLogs, ...db.auditLogs].slice(0, 1000);
    }

    // Ensure AL_CHANGES forms/slips and TRAIL_BAL_DUMMY dealers are also present in active ERP storage (idempotent)
    if (
      (chosen.alChanges &&
        (chosen.alChanges.forms.some(f => !db.installments.some(a => a.accountNumber === f.acno)) ||
          chosen.alChanges.recoverySlips.some(s => !db.vouchers.some(v => v.id === sanitizeDocId(`VCH-DWR-SLIP-${s.slip}-${s.srno}`))))) ||
      (chosen.trialBalanceParties || []).some(
        p => p.accountType === 'DEALER' && !db.suppliers.some(s => s.companyName.trim().toUpperCase() === p.name.trim().toUpperCase())
      ) ||
      (chosen.dealerReceipts || []).some(
        r => r.dealerName && !db.suppliers.some(s => s.companyName.trim().toUpperCase() === r.dealerName.trim().toUpperCase())
      )
    ) {
      ingestOracleDumpMigration(
        {
          metadata: chosen.metadata,
          sequences: chosen.sequences,
          tables: [],
          auditTables: chosen.auditTables || [],
          operators: chosen.operators,
          activities: chosen.activities,
          moduleCatalog: chosen.moduleCatalog,
          sqlRecords: {
            dealers: [], customers: [], items: [], cashSales: [], creditSales: [],
            purchaseReturns: [], installments: [], commitments: [], vouchers: [], targets: [],
          },
          alChanges: chosen.alChanges || { forms: [], debits: [], recoverySlips: [], rawChangeCount: 0 },
          byteLength: 0,
          lineCount: 0,
          parsedAt: chosen.migratedAt,
        },
        { sourceName: chosen.sourceName, persistRemote: false, logMigrationAudit: false }
      );
    }

    if (!idbSnap) {
      void idbSaveOracleMigrationSnapshot(chosen);
    }
    notifySubscribers();
    return chosen;
  })().finally(() => {
    oracleMigrationHydrationPromise = null;
  });
  return oracleMigrationHydrationPromise;
}

// ---------------- COMPREHENSIVE AUDIT & RECONCILIATION CHECK ----------------

export interface AuditDiscrepancy {
  area: 'Inventory' | 'Purchases' | 'Dealer Ledger' | 'Customer Ledger' | 'Accounting' | 'Oracle Migration';
  recordId: string;
  label: string;
  expected: number | string;
  actual: number | string;
  difference: number | string;
  message: string;
}

export interface ErpAuditReport {
  checkedAt: string;
  overallStatus: 'PASS' | 'DISCREPANCY_FOUND';
  scorePercent: number;
  inventory: {
    productsChecked: number;
    matchedCount: number;
    totalUnits: number;
    totalStockValue: number;
    ledgerReconciled: boolean;
  };
  purchases: {
    purchaseInvoicesChecked: number;
    purchaseReturnsChecked: number;
    matchedCount: number;
    totalPurchasesValue: number;
    totalReturnsValue: number;
  };
  dealerLedgers: {
    dealersChecked: number;
    matchedCount: number;
    totalPayables: number;
  };
  customerLedgers: {
    customersChecked: number;
    matchedCount: number;
    totalReceivables: number;
  };
  accounting: {
    vouchersChecked: number;
    balancedVouchersCount: number;
    trialBalanceDebits: number;
    trialBalanceCredits: number;
    trialBalanceMatched: boolean;
  };
  oracleMigration: {
    loaded: boolean;
    schema: string;
    exportedAt: string;
    sequencesVerified: number;
    operatorsVerified: number;
    activitiesInAuditLog: number;
    modulesReady: number;
    auditTablesVerified?: number;
    formsIngested?: number;
    recoverySlipsIngested?: number;
    debitsTracked?: number;
  };
  discrepancies: AuditDiscrepancy[];
}

export function runComprehensiveErpAuditCheck(): ErpAuditReport {
  const db = getDatabase();
  const discrepancies: AuditDiscrepancy[] = [];

  // 1. Inventory & Item Stock Ledger Audit
  let invMatched = 0;
  let totalUnits = 0;
  let totalStockValue = 0;
  for (const prod of db.products) {
    totalUnits += Math.round(Number(prod.stockQuantity) || 0);
    totalStockValue = roundMoney(totalStockValue + (Number(prod.stockQuantity) || 0) * (Number(prod.purchasePrice) || 0));
    const ledger = getItemStockLedger(prod.id);
    const hasLedgerOrOpening = prod.openingStock !== undefined || ledger.length > 0;
    const ledgerClosingQty = ledger.length > 0 ? ledger[ledger.length - 1].runningQty : 0;

    if (prod.stockQuantity < 0) {
      discrepancies.push({
        area: 'Inventory',
        recordId: prod.id,
        label: prod.name,
        expected: '>= 0',
        actual: prod.stockQuantity,
        difference: prod.stockQuantity,
        message: `Negative stock balance (${prod.stockQuantity}) detected on ${prod.name}.`,
      });
    } else if (hasLedgerOrOpening && ledgerClosingQty !== prod.stockQuantity) {
      discrepancies.push({
        area: 'Inventory',
        recordId: prod.id,
        label: prod.name,
        expected: ledgerClosingQty,
        actual: prod.stockQuantity,
        difference: prod.stockQuantity - ledgerClosingQty,
        message: `Item stock quantity (${prod.stockQuantity}) differs from Stock Ledger closing (${ledgerClosingQty}).`,
      });
    } else {
      invMatched += 1;
    }
  }

  // 2. Purchases & Purchase Returns Integrity
  let purchasesMatched = 0;
  let totalPurchasesValue = 0;
  for (const pur of db.purchases) {
    if (pur.status !== 'Draft') {
      totalPurchasesValue = roundMoney(totalPurchasesValue + pur.grandTotal);
    }
    const calcBal = roundMoney(pur.grandTotal - pur.paidAmount);
    const hasSupplier = db.suppliers.some(s => s.id === pur.supplierId);
    if (Math.abs(calcBal - pur.remainingBalance) >= 0.01) {
      discrepancies.push({
        area: 'Purchases',
        recordId: pur.id,
        label: pur.invoiceNumber,
        expected: calcBal,
        actual: pur.remainingBalance,
        difference: roundMoney(pur.remainingBalance - calcBal),
        message: `Purchase #${pur.invoiceNumber} remaining balance mismatch.`,
      });
    } else if (!hasSupplier) {
      discrepancies.push({
        area: 'Purchases',
        recordId: pur.id,
        label: pur.invoiceNumber,
        expected: pur.supplierId,
        actual: 'Missing Dealer',
        difference: 'Orphan',
        message: `Purchase #${pur.invoiceNumber} references missing dealer ${pur.supplierName}.`,
      });
    } else {
      purchasesMatched += 1;
    }
  }

  let totalReturnsValue = 0;
  for (const pr of db.purchaseReturns) {
    totalReturnsValue = roundMoney(totalReturnsValue + pr.grandTotal);
    const hasSupplier = db.suppliers.some(s => s.id === pr.supplierId);
    const itemsSum = roundMoney(pr.items.reduce((s, item) => s + item.total, 0));
    if (!hasSupplier) {
      discrepancies.push({
        area: 'Purchases',
        recordId: pr.id,
        label: pr.returnNumber,
        expected: pr.supplierName,
        actual: 'Missing Dealer',
        difference: 'Orphan',
        message: `Purchase Return #${pr.returnNumber} references missing dealer ${pr.supplierName}.`,
      });
    } else if (Math.abs(itemsSum - pr.grandTotal) >= 0.01) {
      discrepancies.push({
        area: 'Purchases',
        recordId: pr.id,
        label: pr.returnNumber,
        expected: itemsSum,
        actual: pr.grandTotal,
        difference: roundMoney(pr.grandTotal - itemsSum),
        message: `Purchase Return #${pr.returnNumber} items sum differs from grand total.`,
      });
    } else {
      purchasesMatched += 1;
    }
  }

  // 3. Dealer / Supplier Ledgers Audit
  let dealersMatched = 0;
  let totalPayables = 0;
  for (const supp of db.suppliers) {
    totalPayables = roundMoney(totalPayables + supp.currentBalance);
    const entries = getSupplierLedgerEntries(supp.id);
    const ledgerBal = entries.length > 0 ? entries[entries.length - 1].balance : roundMoney(supp.openingBalance);
    const currentBal = roundMoney(supp.currentBalance);
    if (Math.abs(ledgerBal - currentBal) >= 0.01) {
      discrepancies.push({
        area: 'Dealer Ledger',
        recordId: supp.id,
        label: supp.companyName,
        expected: ledgerBal,
        actual: currentBal,
        difference: roundMoney(currentBal - ledgerBal),
        message: `Dealer "${supp.companyName}" balance (${currentBal}) does not match ledger closing (${ledgerBal}).`,
      });
    } else {
      dealersMatched += 1;
    }
  }

  // 4. Customer Ledgers Audit
  let customersMatched = 0;
  let totalReceivables = 0;
  for (const cust of db.customers) {
    totalReceivables = roundMoney(totalReceivables + cust.currentBalance);
    const entries = getCustomerLedgerEntries(cust.id);
    const ledgerBal = entries.length > 0 ? entries[entries.length - 1].balance : roundMoney(cust.openingBalance);
    const currentBal = roundMoney(cust.currentBalance);
    if (Math.abs(ledgerBal - currentBal) >= 0.01) {
      discrepancies.push({
        area: 'Customer Ledger',
        recordId: cust.id,
        label: cust.name,
        expected: ledgerBal,
        actual: currentBal,
        difference: roundMoney(currentBal - ledgerBal),
        message: `Customer "${cust.name}" balance (${currentBal}) does not match ledger closing (${ledgerBal}).`,
      });
    } else {
      customersMatched += 1;
    }
  }

  // 5. Accounting Vouchers & Trial Balance Audit
  let balancedVouchersCount = 0;
  const activeVouchers = db.vouchers.filter(v => v.status !== 'Cancelled');
  for (const v of activeVouchers) {
    const dr = roundMoney(v.entries.reduce((s, e) => s + roundMoney(e.debit || 0), 0));
    const cr = roundMoney(v.entries.reduce((s, e) => s + roundMoney(e.credit || 0), 0));
    if (Math.abs(dr - cr) >= 0.01) {
      discrepancies.push({
        area: 'Accounting',
        recordId: v.id,
        label: v.voucherNumber,
        expected: dr,
        actual: cr,
        difference: roundMoney(dr - cr),
        message: `Voucher #${v.voucherNumber} is out of balance (Dr ${dr} vs Cr ${cr}).`,
      });
    } else {
      balancedVouchersCount += 1;
    }
  }

  const trial = getHeadWiseBalanceReport();
  if (!trial.isBalanced) {
    discrepancies.push({
      area: 'Accounting',
      recordId: 'TRIAL-BALANCE',
      label: 'Head-Wise Trial Balance',
      expected: trial.totalDebit,
      actual: trial.totalCredit,
      difference: roundMoney(trial.totalDebit - trial.totalCredit),
      message: `Trial Balance out of balance (Dr ${trial.totalDebit} vs Cr ${trial.totalCredit}).`,
    });
  }

  // 6. Oracle DWR Migration Completeness Audit
  const mig = oracleMigrationSnapshot;
  let sequencesVerified = 0;
  let operatorsVerified = 0;
  let activitiesInAuditLog = 0;
  let modulesReady = 0;

  if (!mig) {
    discrepancies.push({
      area: 'Oracle Migration',
      recordId: 'DWR-SNAPSHOT',
      label: 'Oracle Dump Snapshot',
      expected: 'Loaded (DWR)',
      actual: 'Not Loaded',
      difference: 'Missing',
      message: 'Oracle DWR backup snapshot has not been ingested into active ERP storage yet.',
    });
  } else {
    sequencesVerified = mig.sequences.length;
    modulesReady = mig.moduleCatalog.length;

    for (const op of mig.operators) {
      const exists = db.employees.some(
        e => e.id === sanitizeDocId(`EMP-DWR-${op.ucode}`) || e.name.toUpperCase() === op.userName.toUpperCase()
      );
      if (exists) {
        operatorsVerified += 1;
      } else {
        discrepancies.push({
          area: 'Oracle Migration',
          recordId: `OP-${op.ucode}`,
          label: op.userName,
          expected: 'Present in Staff Directory',
          actual: 'Missing',
          difference: 1,
          message: `Legacy DWR operator ${op.userName} (UCODE ${op.ucode}) missing from Staff Directory.`,
        });
      }
    }

    const logIdSet = new Set(db.auditLogs.map(l => l.id));
    for (const act of mig.activities) {
      if (logIdSet.has(sanitizeDocId(act.id))) {
        activitiesInAuditLog += 1;
      }
    }
    if (activitiesInAuditLog < mig.activities.length) {
      discrepancies.push({
        area: 'Oracle Migration',
        recordId: 'AL_ACTIVITY',
        label: 'AL_ACTIVITY Audit Stream',
        expected: mig.activities.length,
        actual: activitiesInAuditLog,
        difference: mig.activities.length - activitiesInAuditLog,
        message: `${mig.activities.length - activitiesInAuditLog} AL_ACTIVITY rows missing from active Audit Logs.`,
      });
    }
  }

  const formsIngested = (mig?.alChanges?.forms || []).filter(f =>
    db.installments.some(a => a.accountNumber === f.acno)
  ).length;
  const recoverySlipsIngested = (mig?.alChanges?.recoverySlips || []).filter(s =>
    db.vouchers.some(v => v.id === sanitizeDocId(`VCH-DWR-SLIP-${s.slip}-${s.srno}`))
  ).length;
  const debitsTracked = mig?.alChanges?.debits.length || 0;
  const auditTablesVerified = mig?.auditTables?.length || 0;

  if (mig?.alChanges && formsIngested < mig.alChanges.forms.length) {
    discrepancies.push({
      area: 'Oracle Migration',
      recordId: 'AL_CHANGES_FORM',
      label: 'DWR FORM Accounts',
      expected: mig.alChanges.forms.length,
      actual: formsIngested,
      difference: mig.alChanges.forms.length - formsIngested,
      message: `${mig.alChanges.forms.length - formsIngested} DWR FORM installment record(s) missing from active Installments.`,
    });
  }
  if (mig?.alChanges && recoverySlipsIngested < mig.alChanges.recoverySlips.length) {
    discrepancies.push({
      area: 'Oracle Migration',
      recordId: 'AL_CHANGES_SLIP_DTL',
      label: 'DWR SLIP_DTL Recovery Slips',
      expected: mig.alChanges.recoverySlips.length,
      actual: recoverySlipsIngested,
      difference: mig.alChanges.recoverySlips.length - recoverySlipsIngested,
      message: `${mig.alChanges.recoverySlips.length - recoverySlipsIngested} DWR recovery slip(s) missing from active Vouchers.`,
    });
  }

  const totalChecks =
    db.products.length +
    db.purchases.length +
    db.purchaseReturns.length +
    db.suppliers.length +
    db.customers.length +
    activeVouchers.length +
    1 + // Trial balance
    (mig ? mig.operators.length + 1 : 1);
  const passedChecks = Math.max(0, totalChecks - discrepancies.length);
  const scorePercent = totalChecks > 0 ? Math.round((passedChecks / totalChecks) * 1000) / 10 : 100;

  return {
    checkedAt: new Date().toISOString(),
    overallStatus: discrepancies.length === 0 ? 'PASS' : 'DISCREPANCY_FOUND',
    scorePercent,
    inventory: {
      productsChecked: db.products.length,
      matchedCount: invMatched,
      totalUnits,
      totalStockValue,
      ledgerReconciled: invMatched === db.products.length,
    },
    purchases: {
      purchaseInvoicesChecked: db.purchases.length,
      purchaseReturnsChecked: db.purchaseReturns.length,
      matchedCount: purchasesMatched,
      totalPurchasesValue,
      totalReturnsValue,
    },
    dealerLedgers: {
      dealersChecked: db.suppliers.length,
      matchedCount: dealersMatched,
      totalPayables,
    },
    customerLedgers: {
      customersChecked: db.customers.length,
      matchedCount: customersMatched,
      totalReceivables,
    },
    accounting: {
      vouchersChecked: activeVouchers.length,
      balancedVouchersCount,
      trialBalanceDebits: trial.totalDebit,
      trialBalanceCredits: trial.totalCredit,
      trialBalanceMatched: trial.isBalanced,
    },
    oracleMigration: {
      loaded: Boolean(mig),
      schema: mig?.metadata.schema || 'N/A',
      exportedAt: mig?.metadata.exportedAt || 'N/A',
      sequencesVerified,
      operatorsVerified,
      activitiesInAuditLog,
      modulesReady,
      auditTablesVerified,
      formsIngested,
      recoverySlipsIngested,
      debitsTracked,
    },
    discrepancies,
  };
}

// ---------------- FULL-MONTH DASHBOARD DIGEST & ACTIVITY STREAM ----------------

export function getCurrentCalendarMonthKey(now: Date = new Date()): string {
  return now.toISOString().slice(0, 7);
}

function extractMonthKeyFromDate(raw?: string): string {
  const clean = String(raw || '').trim();
  if (/^\d{4}-\d{2}/.test(clean)) {
    return clean.slice(0, 7);
  }
  return '';
}

function extractDatePart(raw?: string): string {
  const clean = String(raw || '').trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(clean)) {
    return clean.slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

export function getAvailableDashboardMonths(now: Date = new Date()): string[] {
  const db = getDatabase();
  const months = new Set<string>([getCurrentCalendarMonthKey(now)]);
  const collect = (raw?: string) => {
    const mk = extractMonthKeyFromDate(raw);
    if (mk) months.add(mk);
  };

  (db.sales || []).forEach(s => collect(s.date));
  (db.salesReturns || []).forEach(r => collect(r.date));
  (db.purchases || []).forEach(p => collect(p.date));
  (db.purchaseReturns || []).forEach(r => collect(r.date));
  (db.installments || []).forEach(i => collect(i.startDate));
  (db.vouchers || []).forEach(v => collect(v.date));
  (db.cheques || []).forEach(c => collect(c.issueDate || c.chequeDate));
  (db.stockAdjustments || []).forEach(a => collect(a.date));
  (db.stockTransfers || []).forEach(t => collect(t.date));
  (db.attendance || []).forEach(a => collect(a.date));
  (db.visitors || []).forEach(v => collect(v.entryDate));
  (db.auditLogs || []).forEach(l => collect(l.timestamp));
  (db.formSubmissions || []).forEach(f => collect(f.monthKey || f.date));

  return Array.from(months).sort((a, b) => b.localeCompare(a));
}

const DUPLICATE_AUDIT_ACTIONS = new Set<string>([
  'Post Sales Invoice',
  'Create Purchase Invoice',
  'Process Purchase Return',
  'Process Sales Return',
  'New Installment Account',
  'Receive Installment',
  'Receive Khata Payment',
  'Daily Shop Expense',
  'Post Voucher',
  'Stock Adjustment',
  'Damaged Stock Entry',
  'Stock Transfer',
  'New Cheque',
  'Update Cheque',
  'Clear Cheque',
  'Bounce Cheque',
  'Complete Sale Invoice Saved',
  'Partial Sale Invoice Saved',
  'Complete Wholesale Saved',
  'Partial Wholesale Saved',
  'Complete Installment Saved',
  'Partial Installment Saved',
]);

function mapAuditModuleToDashboardCategory(mod: string): {
  category: DashboardActivityCategory;
  targetModule: string;
} {
  const lower = String(mod || '').toLowerCase();
  if (lower.includes('sale') || lower.includes('pos')) {
    return { category: 'Sales & Wholesale', targetModule: 'pos' };
  }
  if (lower.includes('purchase') || lower.includes('supplier')) {
    return { category: 'Purchases & Vendors', targetModule: lower.includes('supplier') ? 'suppliers' : 'purchases' };
  }
  if (lower.includes('installment') || lower.includes('recovery') || lower.includes('khata') || lower.includes('customer')) {
    return { category: 'Installments & Recovery', targetModule: lower.includes('customer') || lower.includes('khata') ? 'customers' : 'installments' };
  }
  if (lower.includes('accounting') || lower.includes('cheque') || lower.includes('employee')) {
    return { category: 'Cash & Expenses', targetModule: lower.includes('cheque') ? 'cheques' : lower.includes('employee') ? 'attendance' : 'accounting' };
  }
  if (lower.includes('inventory')) {
    return { category: 'Catalog & Stock', targetModule: 'inventory' };
  }
  if (lower.includes('visitor')) return { category: 'System & Other', targetModule: 'visitors' };
  if (lower.includes('attendance')) return { category: 'System & Other', targetModule: 'attendance' };
  if (lower.includes('task')) return { category: 'System & Other', targetModule: 'tasks' };
  if (lower.includes('setting')) return { category: 'System & Other', targetModule: 'settings' };
  if (lower.includes('backup') || lower.includes('migration')) return { category: 'System & Other', targetModule: 'audit' };
  return { category: 'System & Other', targetModule: 'audit' };
}

export function getMonthlyDashboardDigest(monthKey: string): MonthlyDashboardDigest {
  const db = getDatabase();
  const scope = (monthKey || getCurrentCalendarMonthKey()).trim();
  const inScope = (raw?: string): boolean => {
    if (!scope || scope === 'all') return true;
    return extractMonthKeyFromDate(raw) === scope;
  };

  let cashSalesCount = 0;
  let cashSalesTotal = 0;
  let cashSalesPaid = 0;
  let wholesaleCount = 0;
  let wholesaleTotal = 0;
  let wholesalePaid = 0;
  let wholesaleCredit = 0;
  let salesReturnsCount = 0;
  let salesReturnsTotal = 0;
  let purchasesCount = 0;
  let purchasesTotal = 0;
  let purchasesPaid = 0;
  let purchasesCredit = 0;
  let purchaseReturnsCount = 0;
  let purchaseReturnsTotal = 0;
  let installmentsCreatedCount = 0;
  let installmentsTotalValue = 0;
  let installmentsDownPayment = 0;
  let installmentRecoveryCount = 0;
  let installmentRecoveryTotal = 0;
  let khataWasooliCount = 0;
  let khataWasooliTotal = 0;
  let vendorPaymentsCount = 0;
  let vendorPaymentsTotal = 0;
  let dailyExpensesCount = 0;
  let dailyExpensesTotal = 0;
  let catalogChangesCount = 0;
  let stockMovementsCount = 0;
  let formsCount = 0;
  let partialFormsCount = 0;
  let completeFormsCount = 0;

  const activities: DashboardActivityItem[] = [];

  // 1. Sales Invoices (Cash & Wholesale)
  for (const s of db.sales || []) {
    if (!inScope(s.date)) continue;
    const isWholesale = s.saleType === 'Wholesale' || s.saleType === 'Credit';
    if (isWholesale) {
      wholesaleCount += 1;
      wholesaleTotal = roundMoney(wholesaleTotal + (s.grandTotal || 0));
      wholesalePaid = roundMoney(wholesalePaid + (s.paidAmount || 0));
      wholesaleCredit = roundMoney(wholesaleCredit + (s.remainingBalance || 0));
    } else {
      cashSalesCount += 1;
      cashSalesTotal = roundMoney(cashSalesTotal + (s.grandTotal || 0));
      cashSalesPaid = roundMoney(cashSalesPaid + (s.paidAmount || 0));
    }
    const itemSummary = (s.items || []).map(i => `${i.productName} x${i.quantity}`).join(', ') || 'Sale Items';
    activities.push({
      id: `ACT-SALE-${s.id}`,
      date: s.date,
      timestamp: `${s.date} 23:59:00`,
      monthKey: extractMonthKeyFromDate(s.date) || scope,
      category: 'Sales & Wholesale',
      badgeLabel: isWholesale ? 'Wholesale Sale' : 'Cash Sale',
      targetModule: 'pos',
      refNumber: s.invoiceNumber,
      title: isWholesale ? `Wholesale Invoice #${s.invoiceNumber}` : `Cash Invoice #${s.invoiceNumber}`,
      partyOrItem: `${s.customerName} — ${itemSummary}`,
      details: `Paid ₨ ${(s.paidAmount || 0).toLocaleString()} • Balance ₨ ${(s.remainingBalance || 0).toLocaleString()} (${s.paymentMethod})`,
      amount: roundMoney(s.grandTotal || 0),
      direction: 'in',
      actor: s.salesPerson || 'Showroom User',
    });
  }

  // 2. Sales Returns
  for (const r of db.salesReturns || []) {
    if (!inScope(r.date)) continue;
    salesReturnsCount += 1;
    salesReturnsTotal = roundMoney(salesReturnsTotal + (r.grandTotal || 0));
    activities.push({
      id: `ACT-SRET-${r.id}`,
      date: r.date,
      timestamp: `${r.date} 23:58:00`,
      monthKey: extractMonthKeyFromDate(r.date) || scope,
      category: 'Sales & Wholesale',
      badgeLabel: 'Sale Return',
      targetModule: 'pos',
      refNumber: r.returnNumber,
      title: `Sales Return #${r.returnNumber}`,
      partyOrItem: `${r.customerName} (Inv #${r.originalInvoiceNo})`,
      details: `Refund: ${r.refundMethod}${r.remarks ? ` • ${r.remarks}` : ''}`,
      amount: roundMoney(r.grandTotal || 0),
      direction: 'out',
      actor: r.processedBy || 'Showroom User',
    });
  }

  // 3. Purchase Invoices
  for (const p of db.purchases || []) {
    if (!inScope(p.date)) continue;
    purchasesCount += 1;
    purchasesTotal = roundMoney(purchasesTotal + (p.grandTotal || 0));
    purchasesPaid = roundMoney(purchasesPaid + (p.paidAmount || 0));
    purchasesCredit = roundMoney(purchasesCredit + (p.remainingBalance || 0));
    const itemSummary = (p.items || []).map(i => `${i.productName} x${i.quantity}`).join(', ') || 'Stock Purchase';
    activities.push({
      id: `ACT-PUR-${p.id}`,
      date: p.date,
      timestamp: `${p.date} 23:57:00`,
      monthKey: extractMonthKeyFromDate(p.date) || scope,
      category: 'Purchases & Vendors',
      badgeLabel: 'Purchase Invoice',
      targetModule: 'purchases',
      refNumber: p.invoiceNumber,
      title: `Purchase Invoice #${p.invoiceNumber}`,
      partyOrItem: `${p.supplierName} — ${itemSummary}`,
      details: `Paid ₨ ${(p.paidAmount || 0).toLocaleString()} • Credit ₨ ${(p.remainingBalance || 0).toLocaleString()} (${p.paymentMethod})`,
      amount: roundMoney(p.grandTotal || 0),
      direction: 'out',
      actor: p.createdBy || 'Showroom User',
    });
  }

  // 4. Purchase Returns
  for (const pr of db.purchaseReturns || []) {
    if (!inScope(pr.date)) continue;
    purchaseReturnsCount += 1;
    purchaseReturnsTotal = roundMoney(purchaseReturnsTotal + (pr.grandTotal || 0));
    activities.push({
      id: `ACT-PRET-${pr.id}`,
      date: pr.date,
      timestamp: `${pr.date} 23:56:00`,
      monthKey: extractMonthKeyFromDate(pr.date) || scope,
      category: 'Purchases & Vendors',
      badgeLabel: 'Purchase Return',
      targetModule: 'purchases',
      refNumber: pr.returnNumber,
      title: `Purchase Return #${pr.returnNumber}`,
      partyOrItem: `${pr.supplierName} (Pur #${pr.originalPurchaseNo})`,
      details: `${pr.refundMethod}${pr.remarks ? ` • ${pr.remarks}` : ''}`,
      amount: roundMoney(pr.grandTotal || 0),
      direction: 'in',
      actor: pr.processedBy || 'Showroom User',
    });
  }

  // 5. Installment Plans Opened
  for (const inst of db.installments || []) {
    if (!inScope(inst.startDate)) continue;
    installmentsCreatedCount += 1;
    installmentsTotalValue = roundMoney(installmentsTotalValue + (inst.totalPayableWithDown || 0));
    installmentsDownPayment = roundMoney(installmentsDownPayment + (inst.downPayment || 0));
    activities.push({
      id: `ACT-INST-${inst.id}`,
      date: inst.startDate,
      timestamp: inst.updatedAt || `${inst.startDate} 23:55:00`,
      monthKey: extractMonthKeyFromDate(inst.startDate) || scope,
      category: 'Installments & Recovery',
      badgeLabel: 'Installment Plan',
      targetModule: 'installments',
      refNumber: inst.accountNumber,
      title: `Installment Plan #${inst.accountNumber}`,
      partyOrItem: `${inst.customerName} — ${inst.productName}`,
      details: `Advance ₨ ${(inst.downPayment || 0).toLocaleString()} • Monthly Qist ₨ ${(inst.monthlyInstallment || 0).toLocaleString()} x ${inst.durationMonths}m`,
      amount: roundMoney(inst.totalPayableWithDown || 0),
      direction: 'in',
      actor: inst.recoveryOfficerName || 'Showroom User',
    });
  }

  // 6. Vouchers (Qist Recovery, Khata Wasooli, Vendor Payments, Daily Expenses, Employee Khata, Journal/Contra)
  for (const v of db.vouchers || []) {
    if (v.status !== 'Posted' || !inScope(v.date)) continue;
    const isQist =
      v.voucherType === 'Receive Voucher' &&
      !v.id.startsWith('VCH-INST-') &&
      Boolean(
        v.sourceRef?.startsWith('INST-') ||
          v.voucherNumber.startsWith('RCT-') ||
          v.entries?.some(e => e.accountId === ACCOUNT_IDS.INSTALLMENT_RECEIVABLE && e.credit > 0)
      );
    const isAutoDocVoucher =
      Boolean(v.sourceRef) ||
      ['VCH-SALE-', 'VCH-PUR-', 'VCH-PRTN-', 'VCH-SRTN-', 'VCH-INST-', 'VCH-OP-'].some(prefix =>
        v.id.startsWith(prefix)
      ) ||
      ['SAL-', 'PUR-', 'PRTN-', 'SRTN-', 'INST-'].some(prefix => v.voucherNumber.startsWith(prefix));
    const isKhataWasooli =
      v.partyType === 'Customer' && v.voucherType === 'Receive Voucher' && !isQist && !isAutoDocVoucher;
    const isVendorPay = v.partyType === 'Supplier' && v.voucherType === 'Payment Voucher' && !isAutoDocVoucher;
    const isDailyExpense = v.voucherNumber.startsWith('EXP-') || v.partyType === 'Expense';

    if (isQist) {
      installmentRecoveryCount += 1;
      installmentRecoveryTotal = roundMoney(installmentRecoveryTotal + (v.amount || 0));
      activities.push({
        id: `ACT-VOUCH-${v.id}`,
        date: v.date,
        timestamp: `${v.date} 23:54:00`,
        monthKey: extractMonthKeyFromDate(v.date) || scope,
        category: 'Installments & Recovery',
        badgeLabel: 'Qist Received',
        targetModule: 'installments',
        refNumber: v.voucherNumber,
        title: `Installment Qist #${v.voucherNumber}`,
        partyOrItem: v.partyName || 'Installment Customer',
        details: `${v.narration} (${v.paymentMethod || 'Cash'})`,
        amount: roundMoney(v.amount || 0),
        direction: 'in',
        actor: v.createdBy || 'Showroom User',
      });
    } else if (isKhataWasooli) {
      khataWasooliCount += 1;
      khataWasooliTotal = roundMoney(khataWasooliTotal + (v.amount || 0));
      activities.push({
        id: `ACT-VOUCH-${v.id}`,
        date: v.date,
        timestamp: `${v.date} 23:53:00`,
        monthKey: extractMonthKeyFromDate(v.date) || scope,
        category: 'Installments & Recovery',
        badgeLabel: 'Khata Wasooli',
        targetModule: 'customers',
        refNumber: v.voucherNumber,
        title: `Khata Wasooli #${v.voucherNumber}`,
        partyOrItem: v.partyName || 'Customer / Dealer',
        details: `${v.narration} (${v.paymentMethod || 'Cash'})`,
        amount: roundMoney(v.amount || 0),
        direction: 'in',
        actor: v.createdBy || 'Showroom User',
      });
    } else if (isVendorPay) {
      vendorPaymentsCount += 1;
      vendorPaymentsTotal = roundMoney(vendorPaymentsTotal + (v.amount || 0));
      activities.push({
        id: `ACT-VOUCH-${v.id}`,
        date: v.date,
        timestamp: `${v.date} 23:52:00`,
        monthKey: extractMonthKeyFromDate(v.date) || scope,
        category: 'Purchases & Vendors',
        badgeLabel: 'Vendor Payment',
        targetModule: 'suppliers',
        refNumber: v.voucherNumber,
        title: `Vendor Payment #${v.voucherNumber}`,
        partyOrItem: v.partyName || 'Vendor / Supplier',
        details: `${v.narration} (${v.paymentMethod || 'Bank'})`,
        amount: roundMoney(v.amount || 0),
        direction: 'out',
        actor: v.createdBy || 'Showroom User',
      });
    } else if (isDailyExpense) {
      dailyExpensesCount += 1;
      dailyExpensesTotal = roundMoney(dailyExpensesTotal + (v.amount || 0));
      activities.push({
        id: `ACT-VOUCH-${v.id}`,
        date: v.date,
        timestamp: `${v.date} 23:51:00`,
        monthKey: extractMonthKeyFromDate(v.date) || scope,
        category: 'Cash & Expenses',
        badgeLabel: 'Daily Expense',
        targetModule: 'accounting',
        refNumber: v.voucherNumber,
        title: `Shop Expense #${v.voucherNumber}`,
        partyOrItem: v.partyName || 'Daily Shop Expense',
        details: `${v.narration} (${v.paymentMethod || 'Cash'})`,
        amount: roundMoney(v.amount || 0),
        direction: 'out',
        actor: v.createdBy || 'Showroom User',
      });
    } else if (!isAutoDocVoucher) {
      activities.push({
        id: `ACT-VOUCH-${v.id}`,
        date: v.date,
        timestamp: `${v.date} 23:50:00`,
        monthKey: extractMonthKeyFromDate(v.date) || scope,
        category: 'Cash & Expenses',
        badgeLabel: v.voucherType,
        targetModule: 'accounting',
        refNumber: v.voucherNumber,
        title: `${v.voucherType} #${v.voucherNumber}`,
        partyOrItem: v.partyName || 'General Ledger',
        details: v.narration,
        amount: roundMoney(v.amount || 0),
        direction: v.voucherType === 'Receive Voucher' ? 'in' : v.voucherType === 'Payment Voucher' ? 'out' : 'neutral',
        actor: v.createdBy || 'Showroom User',
      });
    }
  }

  // 7. Stock Adjustments & Transfers
  for (const adj of db.stockAdjustments || []) {
    if (!inScope(adj.date)) continue;
    stockMovementsCount += 1;
    activities.push({
      id: `ACT-ADJ-${adj.id}`,
      date: adj.date,
      timestamp: `${adj.date} 23:45:00`,
      monthKey: extractMonthKeyFromDate(adj.date) || scope,
      category: 'Catalog & Stock',
      badgeLabel: adj.adjustmentType,
      targetModule: 'inventory',
      refNumber: adj.id,
      title: `Stock ${adj.adjustmentType}: ${adj.productName}`,
      partyOrItem: `${adj.previousQty} → ${adj.newQty} units`,
      details: adj.reason,
      amount: 0,
      direction: 'neutral',
      actor: adj.adjustedBy || 'Showroom User',
    });
  }

  for (const tr of db.stockTransfers || []) {
    if (!inScope(tr.date)) continue;
    stockMovementsCount += 1;
    activities.push({
      id: `ACT-TRF-${tr.id}`,
      date: tr.date,
      timestamp: `${tr.date} 23:44:00`,
      monthKey: extractMonthKeyFromDate(tr.date) || scope,
      category: 'Catalog & Stock',
      badgeLabel: 'Stock Transfer',
      targetModule: 'inventory',
      refNumber: tr.transferNumber,
      title: `Transfer #${tr.transferNumber}: ${tr.productName} x${tr.quantity}`,
      partyOrItem: `${tr.fromWarehouseName} → ${tr.toWarehouseName}`,
      details: tr.notes || 'Warehouse stock movement',
      amount: 0,
      direction: 'neutral',
      actor: tr.transferredBy || 'Showroom User',
    });
  }

  // 8. Cheques
  for (const ch of db.cheques || []) {
    const chDate = ch.issueDate || ch.chequeDate;
    if (!inScope(chDate)) continue;
    activities.push({
      id: `ACT-CHQ-${ch.id}`,
      date: extractDatePart(chDate),
      timestamp: `${extractDatePart(chDate)} 23:43:00`,
      monthKey: extractMonthKeyFromDate(chDate) || scope,
      category: 'Cash & Expenses',
      badgeLabel: `Cheque (${ch.status})`,
      targetModule: 'cheques',
      refNumber: ch.chequeNumber,
      title: `${ch.type} Cheque #${ch.chequeNumber}`,
      partyOrItem: `${ch.partyName} (${ch.bankName})`,
      details: `Due ${ch.chequeDate} • Status: ${ch.status}`,
      amount: roundMoney(ch.amount || 0),
      direction: ch.type === 'Received' ? 'in' : 'out',
      actor: 'Showroom User',
    });
  }

  // 9. Form Submissions (summary counts + Partial/Manual drafts)
  for (const f of db.formSubmissions || []) {
    const fMonth = f.monthKey || extractMonthKeyFromDate(f.date);
    if (scope !== 'all' && fMonth !== scope) continue;
    formsCount += 1;
    if (f.completionStatus === 'Partial') partialFormsCount += 1;
    else completeFormsCount += 1;

    if (f.completionStatus === 'Partial' || !f.linkedRecordId) {
      activities.push({
        id: `ACT-FRM-${f.id}`,
        date: f.date,
        timestamp: f.submittedAt || `${f.date} 23:42:00`,
        monthKey: fMonth || scope,
        category: f.formType === 'Installment' ? 'Installments & Recovery' : 'Sales & Wholesale',
        badgeLabel: `${f.formType} (${f.completionStatus})`,
        targetModule: f.formType === 'Installment' ? 'installments' : 'pos',
        refNumber: f.refNumber,
        title: `${f.completionStatus} ${f.formType} #${f.refNumber}`,
        partyOrItem: `${f.customerName} — ${f.productSummary}`,
        details: f.missingFields.length > 0 ? `Missing: ${f.missingFields.join(', ')}` : (f.notes || 'Saved form entry'),
        amount: roundMoney(f.totalAmount || 0),
        direction: 'in',
        actor: f.createdBy || 'Showroom User',
      });
    }
  }

  // 10. All Remaining Software Activity via Audit Logs (Catalog, Customers, Suppliers, Staff, Visitors, Settings, Backup, etc.)
  for (const log of db.auditLogs || []) {
    if (!inScope(log.timestamp)) continue;
    if (log.module === 'Inventory' && ['Add Product', 'Update Product', 'Delete Product', 'Save Warehouse'].includes(log.action)) {
      catalogChangesCount += 1;
    }
    if (DUPLICATE_AUDIT_ACTIONS.has(log.action)) continue;
    const mapped = mapAuditModuleToDashboardCategory(log.module);
    activities.push({
      id: `ACT-LOG-${log.id}`,
      date: extractDatePart(log.timestamp),
      timestamp: log.timestamp,
      monthKey: extractMonthKeyFromDate(log.timestamp) || scope,
      category: mapped.category,
      badgeLabel: log.module,
      targetModule: mapped.targetModule,
      refNumber: log.recordId || log.id.slice(-8),
      title: log.action,
      partyOrItem: log.module,
      details: log.details,
      amount: 0,
      direction: 'neutral',
      actor: log.userName || 'System',
    });
  }

  activities.sort((a, b) => b.timestamp.localeCompare(a.timestamp) || b.date.localeCompare(a.date));

  return {
    monthKey: scope,
    summary: {
      cashSalesCount,
      cashSalesTotal,
      cashSalesPaid,
      wholesaleCount,
      wholesaleTotal,
      wholesalePaid,
      wholesaleCredit,
      salesReturnsCount,
      salesReturnsTotal,
      purchasesCount,
      purchasesTotal,
      purchasesPaid,
      purchasesCredit,
      purchaseReturnsCount,
      purchaseReturnsTotal,
      installmentsCreatedCount,
      installmentsTotalValue,
      installmentsDownPayment,
      installmentRecoveryCount,
      installmentRecoveryTotal,
      khataWasooliCount,
      khataWasooliTotal,
      vendorPaymentsCount,
      vendorPaymentsTotal,
      dailyExpensesCount,
      dailyExpensesTotal,
      catalogChangesCount,
      stockMovementsCount,
      formsCount,
      partialFormsCount,
      completeFormsCount,
      totalEventsCount: activities.length,
    },
    activities,
  };
}

export function getDailyDashboardTrend(options?: {
  mode?: 'rolling30' | 'month';
  monthKey?: string;
  referenceDate?: Date;
}): DailyDashboardTrendPoint[] {
  const db = getDatabase();
  const mode = options?.mode || 'rolling30';
  const ref = options?.referenceDate || new Date();
  const dates: string[] = [];

  if (mode === 'month' && options?.monthKey && /^\d{4}-\d{2}$/.test(options.monthKey)) {
    const [year, month] = options.monthKey.split('-').map(Number);
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    for (let day = 1; day <= daysInMonth; day++) {
      dates.push(`${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
    }
  } else {
    const endUtc = new Date(Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), ref.getUTCDate()));
    for (let i = 29; i >= 0; i--) {
      const d = new Date(endUtc.getTime() - i * 86400000);
      dates.push(d.toISOString().slice(0, 10));
    }
  }

  const byDate = new Map<string, DailyDashboardTrendPoint>();
  for (const dateStr of dates) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const utcDate = new Date(Date.UTC(y, m - 1, d));
    const dayLabel = utcDate.toLocaleString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
    byDate.set(dateStr, {
      date: dateStr,
      dayLabel,
      shortDay: String(d),
      dailySales: 0,
      cashSales: 0,
      wholesaleSales: 0,
      installmentCollections: 0,
      installmentQist: 0,
      installmentDownPayments: 0,
      salesCount: 0,
      collectionsCount: 0,
    });
  }

  for (const s of db.sales || []) {
    const pt = byDate.get(s.date);
    if (!pt) continue;
    const total = roundMoney(s.grandTotal || 0);
    pt.dailySales = roundMoney(pt.dailySales + total);
    pt.salesCount += 1;
    if (s.saleType === 'Wholesale' || s.saleType === 'Credit') {
      pt.wholesaleSales = roundMoney(pt.wholesaleSales + total);
    } else {
      pt.cashSales = roundMoney(pt.cashSales + total);
    }
  }

  for (const v of db.vouchers || []) {
    if (v.status !== 'Posted') continue;
    const isQist =
      v.voucherType === 'Receive Voucher' &&
      !v.id.startsWith('VCH-INST-') &&
      Boolean(
        v.sourceRef?.startsWith('INST-') ||
          v.voucherNumber.startsWith('RCT-') ||
          v.entries?.some(e => e.accountId === ACCOUNT_IDS.INSTALLMENT_RECEIVABLE && e.credit > 0)
      );
    if (!isQist) continue;
    const pt = byDate.get(v.date);
    if (!pt) continue;
    const amt = roundMoney(v.amount || 0);
    pt.installmentQist = roundMoney(pt.installmentQist + amt);
    pt.installmentCollections = roundMoney(pt.installmentCollections + amt);
    pt.collectionsCount += 1;
  }

  for (const inst of db.installments || []) {
    const dp = roundMoney(inst.downPayment || 0);
    if (dp <= 0) continue;
    const pt = byDate.get(inst.startDate);
    if (!pt) continue;
    pt.installmentDownPayments = roundMoney(pt.installmentDownPayments + dp);
    pt.installmentCollections = roundMoney(pt.installmentCollections + dp);
    pt.collectionsCount += 1;
  }

  return dates.map(d => byDate.get(d)!);
}

function diffDaysIso(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = fromIso.split('-').map(Number);
  const [ty, tm, td] = toIso.split('-').map(Number);
  if (!fy || !fm || !fd || !ty || !tm || !td) return 0;
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86400000);
}

export function getInstallmentAgingBreakdown(options?: {
  asOfDate?: string;
  monthKey?: string;
  referenceDate?: Date;
}): InstallmentAgingBreakdown {
  const db = getDatabase();
  const ref = options?.referenceDate || new Date();
  const asOfDate = (options?.asOfDate || ref.toISOString().slice(0, 10)).slice(0, 10);
  const monthKey = (options?.monthKey || asOfDate.slice(0, 7)).trim();

  const overdueItems: InstallmentAgingBucketItem[] = [];
  const dueTodayItems: InstallmentAgingBucketItem[] = [];
  const upcomingItems: InstallmentAgingBucketItem[] = [];

  const overdueAccounts = new Set<string>();
  const dueTodayAccounts = new Set<string>();
  const upcomingAccounts = new Set<string>();

  let activeAccountsCount = 0;
  let overdueAmount = 0;
  let dueTodayAmount = 0;
  let upcomingAmount = 0;

  for (const inst of db.installments || []) {
    if (
      inst.status === 'Completed' ||
      inst.status === 'Closed Early' ||
      roundMoney(inst.remainingBalance || 0) <= 0
    ) {
      continue;
    }
    activeAccountsCount += 1;

    for (const row of inst.schedule || []) {
      const rem = roundMoney(Number(row.remainingAmount || 0));
      if (row.status === 'Paid' || rem <= 0) continue;

      const due = String(row.dueDate || '').slice(0, 10);
      if (!due) continue;

      if (due < asOfDate) {
        overdueAmount = roundMoney(overdueAmount + rem);
        overdueAccounts.add(inst.id);
        overdueItems.push({
          accountId: inst.id,
          accountNumber: inst.accountNumber,
          customerName: inst.customerName,
          customerPhone: inst.customerPhone || '',
          productName: inst.productName,
          installmentNumber: row.installmentNumber,
          dueDate: due,
          amount: rem,
          bucket: 'overdue',
          daysDelta: Math.max(1, diffDaysIso(due, asOfDate)),
        });
      } else if (due === asOfDate) {
        dueTodayAmount = roundMoney(dueTodayAmount + rem);
        dueTodayAccounts.add(inst.id);
        dueTodayItems.push({
          accountId: inst.id,
          accountNumber: inst.accountNumber,
          customerName: inst.customerName,
          customerPhone: inst.customerPhone || '',
          productName: inst.productName,
          installmentNumber: row.installmentNumber,
          dueDate: due,
          amount: rem,
          bucket: 'dueToday',
          daysDelta: 0,
        });
      } else if (monthKey === 'all' || due.slice(0, 7) === monthKey) {
        upcomingAmount = roundMoney(upcomingAmount + rem);
        upcomingAccounts.add(inst.id);
        upcomingItems.push({
          accountId: inst.id,
          accountNumber: inst.accountNumber,
          customerName: inst.customerName,
          customerPhone: inst.customerPhone || '',
          productName: inst.productName,
          installmentNumber: row.installmentNumber,
          dueDate: due,
          amount: rem,
          bucket: 'upcoming',
          daysDelta: Math.max(1, diffDaysIso(asOfDate, due)),
        });
      }
    }
  }

  let collectedThisMonth = 0;
  let collectedThisMonthCount = 0;

  for (const v of db.vouchers || []) {
    if (v.status !== 'Posted') continue;
    if (monthKey !== 'all' && extractMonthKeyFromDate(v.date) !== monthKey) continue;
    const isQist =
      v.voucherType === 'Receive Voucher' &&
      !v.id.startsWith('VCH-INST-') &&
      Boolean(
        v.sourceRef?.startsWith('INST-') ||
          v.voucherNumber.startsWith('RCT-') ||
          v.voucherNumber.startsWith('SLIP-') ||
          v.entries?.some(e => e.accountId === ACCOUNT_IDS.INSTALLMENT_RECEIVABLE && e.credit > 0)
      );
    if (!isQist) continue;
    collectedThisMonth = roundMoney(collectedThisMonth + (v.amount || 0));
    collectedThisMonthCount += 1;
  }

  for (const inst of db.installments || []) {
    const dp = roundMoney(inst.downPayment || 0);
    if (dp <= 0) continue;
    if (monthKey !== 'all' && extractMonthKeyFromDate(inst.startDate) !== monthKey) continue;
    collectedThisMonth = roundMoney(collectedThisMonth + dp);
    collectedThisMonthCount += 1;
  }

  overdueItems.sort((a, b) => a.dueDate.localeCompare(b.dueDate) || b.amount - a.amount);
  dueTodayItems.sort((a, b) => b.amount - a.amount);
  upcomingItems.sort((a, b) => a.dueDate.localeCompare(b.dueDate) || b.amount - a.amount);

  return {
    asOfDate,
    monthKey,
    activeAccountsCount,
    overdue: {
      count: overdueItems.length,
      accountsCount: overdueAccounts.size,
      amount: overdueAmount,
      items: overdueItems,
    },
    dueToday: {
      count: dueTodayItems.length,
      accountsCount: dueTodayAccounts.size,
      amount: dueTodayAmount,
      items: dueTodayItems,
    },
    upcoming: {
      count: upcomingItems.length,
      accountsCount: upcomingAccounts.size,
      amount: upcomingAmount,
      items: upcomingItems,
    },
    collectedThisMonth,
    collectedThisMonthCount,
    totalScheduledPending: roundMoney(overdueAmount + dueTodayAmount + upcomingAmount),
    allItems: [...overdueItems, ...dueTodayItems, ...upcomingItems],
  };
}

export function getMonthlyCycleSummaryReport(options?: {
  mode?: 'rolling30' | 'month' | 'all';
  monthKey?: string;
  referenceDate?: Date;
}): MonthlyCycleSummaryReport {
  const db = getDatabase();
  const ref = options?.referenceDate || new Date();
  const mode = options?.mode || 'rolling30';
  const monthKey = (options?.monthKey || getCurrentCalendarMonthKey(ref)).trim();

  let startDate = '';
  let endDate = '';
  let periodLabel = 'All Months (Cumulative)';

  if (mode === 'rolling30') {
    const endUtc = new Date(Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), ref.getUTCDate()));
    const startUtc = new Date(endUtc.getTime() - 29 * 86400000);
    startDate = startUtc.toISOString().slice(0, 10);
    endDate = endUtc.toISOString().slice(0, 10);
    const startLbl = startUtc.toLocaleString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
    const endLbl = endUtc.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
    periodLabel = `Active 30-Day Cycle (${startLbl} – ${endLbl})`;
  } else if (mode === 'month' && monthKey !== 'all' && /^\d{4}-\d{2}$/.test(monthKey)) {
    const [year, month] = monthKey.split('-').map(Number);
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    endDate = `${year}-${String(month).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;
    const d = new Date(Date.UTC(year, month - 1, 1));
    periodLabel = `${d.toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })} (${monthKey})`;
  }

  const inRange = (raw?: string): boolean => {
    if (mode === 'all' || !startDate || !endDate) return true;
    const d = extractDatePart(raw);
    return d >= startDate && d <= endDate;
  };

  let salesCount = 0;
  let cashSalesTotal = 0;
  let wholesaleSalesTotal = 0;
  let paidOnSalesTotal = 0;
  let cogsTotal = 0;

  for (const s of db.sales || []) {
    if (s.status === 'Returned' || s.status === 'Cancelled' || !inRange(s.date)) continue;
    salesCount += 1;
    const total = roundMoney(s.grandTotal || 0);
    const paid = roundMoney(s.paidAmount || 0);
    paidOnSalesTotal = roundMoney(paidOnSalesTotal + paid);
    if (s.saleType === 'Wholesale' || s.saleType === 'Credit') {
      wholesaleSalesTotal = roundMoney(wholesaleSalesTotal + total);
    } else {
      cashSalesTotal = roundMoney(cashSalesTotal + total);
    }
    const itemCogs = (s.items || []).reduce((sum, i) => sum + Number(i.costPrice || 0) * Number(i.quantity || 0), 0);
    cogsTotal = roundMoney(cogsTotal + itemCogs);
  }

  let salesReturnsTotal = 0;
  for (const sr of db.salesReturns || []) {
    if (!inRange(sr.date)) continue;
    salesReturnsTotal = roundMoney(salesReturnsTotal + (sr.grandTotal || 0));
  }

  const grossSalesTotal = roundMoney(cashSalesTotal + wholesaleSalesTotal);
  const netSalesTotal = roundMoney(grossSalesTotal - salesReturnsTotal);
  const grossProfit = roundMoney(netSalesTotal - cogsTotal);

  let purchasesCount = 0;
  let purchasesTotal = 0;
  for (const p of db.purchases || []) {
    if (p.status === 'Returned' || !inRange(p.date)) continue;
    purchasesCount += 1;
    purchasesTotal = roundMoney(purchasesTotal + (p.grandTotal || 0));
  }

  let purchaseReturnsTotal = 0;
  for (const pr of db.purchaseReturns || []) {
    if (!inRange(pr.date)) continue;
    purchaseReturnsTotal = roundMoney(purchaseReturnsTotal + (pr.grandTotal || 0));
  }
  const netPurchasesTotal = roundMoney(purchasesTotal - purchaseReturnsTotal);

  let dailyExpensesCount = 0;
  let dailyExpensesTotal = 0;
  let otherExpensesTotal = 0;
  let recoveriesIn = 0;
  let vendorPaymentsOut = 0;

  for (const v of db.vouchers || []) {
    if (v.status !== 'Posted' || !inRange(v.date)) continue;
    const isDailyExp = v.voucherNumber.startsWith('EXP-') || v.partyType === 'Expense';
    if (isDailyExp) {
      dailyExpensesCount += 1;
      dailyExpensesTotal = roundMoney(dailyExpensesTotal + (v.amount || 0));
    } else {
      const expDebit = (v.entries || []).reduce((sum, e) => {
        if (e.accountId?.startsWith('ACC-5') && e.accountId !== ACCOUNT_IDS.COGS) {
          return sum + Math.max(0, (e.debit || 0) - (e.credit || 0));
        }
        return sum;
      }, 0);
      if (expDebit > 0) {
        otherExpensesTotal = roundMoney(otherExpensesTotal + expDebit);
      }
    }

    const isAutoDocVoucher =
      Boolean(v.sourceRef) ||
      ['VCH-SALE-', 'VCH-PUR-', 'VCH-PRTN-', 'VCH-SRTN-', 'VCH-INST-', 'VCH-OP-'].some(prefix =>
        v.id.startsWith(prefix)
      ) ||
      ['SAL-', 'PUR-', 'PRTN-', 'SRTN-', 'INST-'].some(prefix => v.voucherNumber.startsWith(prefix));
    const isQist =
      v.voucherType === 'Receive Voucher' &&
      !v.id.startsWith('VCH-INST-') &&
      Boolean(
        v.sourceRef?.startsWith('INST-') ||
          v.voucherNumber.startsWith('RCT-') ||
          v.voucherNumber.startsWith('SLIP-') ||
          v.entries?.some(e => e.accountId === ACCOUNT_IDS.INSTALLMENT_RECEIVABLE && e.credit > 0)
      );
    const isKhataWasooli =
      v.partyType === 'Customer' && v.voucherType === 'Receive Voucher' && !isQist && !isAutoDocVoucher;
    const isVendorPay = v.partyType === 'Supplier' && v.voucherType === 'Payment Voucher' && !isAutoDocVoucher;

    if (isQist || isKhataWasooli) {
      recoveriesIn = roundMoney(recoveriesIn + (v.amount || 0));
    } else if (isVendorPay) {
      vendorPaymentsOut = roundMoney(vendorPaymentsOut + (v.amount || 0));
    }
  }

  for (const inst of db.installments || []) {
    const dp = roundMoney(inst.downPayment || 0);
    if (dp > 0 && inRange(inst.startDate)) {
      recoveriesIn = roundMoney(recoveriesIn + dp);
    }
  }

  const operatingExpensesTotal = roundMoney(dailyExpensesTotal + otherExpensesTotal);
  const totalExpenses = roundMoney(cogsTotal + operatingExpensesTotal);
  const netProfit = roundMoney(grossProfit - operatingExpensesTotal);
  const netMarginPct = netSalesTotal > 0 ? roundMoney((netProfit / netSalesTotal) * 100) : 0;
  const collectionRatePct = netSalesTotal > 0 ? Math.min(100, Math.round((paidOnSalesTotal / netSalesTotal) * 100)) : 0;

  return {
    mode,
    monthKey,
    periodLabel,
    startDate,
    endDate,
    salesCount,
    cashSalesTotal,
    wholesaleSalesTotal,
    grossSalesTotal,
    salesReturnsTotal,
    netSalesTotal,
    paidOnSalesTotal,
    cogsTotal,
    grossProfit,
    purchasesCount,
    purchasesTotal,
    purchaseReturnsTotal,
    netPurchasesTotal,
    dailyExpensesCount,
    dailyExpensesTotal,
    otherExpensesTotal,
    operatingExpensesTotal,
    totalExpenses,
    netProfit,
    netMarginPct,
    recoveriesIn,
    vendorPaymentsOut,
    collectionRatePct,
  };
}

export async function syncPendingDwrDataToCloud(): Promise<{
  synced: boolean;
  count: number;
  message: string;
}> {
  if (!isCloudConnected()) {
    return {
      synced: false,
      count: 0,
      message: 'DWR records are saved safely in IndexedDB & Local Server. Sign in with Firebase Auth to mirror to Cloud Firestore.',
    };
  }
  const db = getDatabase();
  const snap = oracleMigrationSnapshot;
  if (!snap) {
    const ingested = ingestOracleDumpMigration(PROVIDED_DWR_COMPLETE_DUMP, {
      sourceName: 'wr_backup_final_02122026.dmp',
      persistRemote: true,
      logMigrationAudit: false,
    });
    return {
      synced: true,
      count: ingested.counts.activities + (ingested.counts.forms || 0) + (ingested.counts.recoverySlips || 0),
      message: 'DWR backup ingested and queued for Cloud Firestore synchronization.',
    };
  }

  const ops: BatchWriteOp[] = [];
  for (const emp of db.employees) {
    if (emp.id.startsWith('EMP-DWR-')) ops.push({ collection: 'employees', id: emp.id, data: emp });
  }
  for (const cust of db.customers) {
    if (cust.id.startsWith('CUST-DWR-')) ops.push({ collection: 'customers', id: cust.id, data: cust });
  }
  for (const sup of db.suppliers) {
    if (sup.id.startsWith('SUP-DWR-')) ops.push({ collection: 'suppliers', id: sup.id, data: sup });
  }
  for (const inst of db.installments) {
    if (inst.id.startsWith('L-') || inst.id.startsWith('IA-') || inst.id.startsWith('MO-') || inst.id.startsWith('INST-DWR-')) {
      ops.push({ collection: 'installments', id: inst.id, data: inst });
    }
  }
  for (const com of db.installmentCommitments) {
    if (com.id.startsWith('COM-DWR-')) ops.push({ collection: 'installmentCommitments', id: com.id, data: com });
  }
  for (const frm of db.formSubmissions) {
    if (frm.id.startsWith('FRM-DWR-')) ops.push({ collection: 'formSubmissions', id: frm.id, data: frm });
  }
  for (const vch of db.vouchers) {
    if (
      vch.id.includes('-DWR-') ||
      vch.id.startsWith('VCH-INST-L-') ||
      vch.id.startsWith('VCH-INST-IA-') ||
      vch.id.startsWith('VCH-INST-MO-')
    ) {
      ops.push({ collection: 'vouchers', id: vch.id, data: vch });
    }
  }
  for (const log of db.auditLogs) {
    if (log.id.startsWith('AUD-DWR-') || log.id.startsWith('DWR-ACT-')) {
      ops.push({ collection: 'auditLogs', id: log.id, data: log });
    }
  }

  if (ops.length === 0) {
    return {
      synced: true,
      count: 0,
      message: 'All DWR records are already present in active cloud storage.',
    };
  }

  await commitCloudBatch(ops);
  return {
    synced: true,
    count: ops.length,
    message: `Synced ${ops.length} DWR records to Cloud Firestore successfully.`,
  };
}

let dwrVaultHydrationPromise: Promise<boolean> | null = null;
let dwrVaultHydrated = false;

/**
 * Idempotently hydrates real extracted records from the full Oracle DWR dump
 * (server-side .erp-data/dwr-full-dump.json) into live ERP modules without
 * disturbing double-entry accounting balances (ACC-101..ACC-506).
 */
export async function hydrateDwrVaultIntoErpDatabase(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (dwrVaultHydrated) return true;
  if (dwrVaultHydrationPromise) return dwrVaultHydrationPromise;

  dwrVaultHydrationPromise = (async () => {
    const payload = await fetchDwrVaultBootstrap();
    if (!payload) return false;

    const db = getDatabase();
    let changed = false;

    // 1. Warehouses / Godowns (GODOWN + Branch 2)
    const existingWhIds = new Set(db.warehouses.map(w => w.id));
    for (const g of payload.godowns || []) {
      const whId = sanitizeDocId(`WH-DWR-${g.srno}-${g.brCode}`);
      if (!existingWhIds.has(whId)) {
        db.warehouses.push({
          id: whId,
          name: `${g.name} (Branch ${g.brCode})`,
          code: `GDN-${g.srno}-B${g.brCode}`,
          city: 'Karachi',
          address: `WR Electronics Branch ${g.brCode}`,
          isDefault: g.brCode === 1,
          active: true,
        });
        existingWhIds.add(whId);
        changed = true;
      }
    }
    if (!existingWhIds.has('WH-DWR-2-2')) {
      db.warehouses.push({
        id: 'WH-DWR-2-2',
        name: 'WR Electronics Branch 2',
        code: 'BR-2',
        city: 'Karachi',
        address: 'WR Electronics Branch 2 Showroom',
        isDefault: false,
        active: true,
      });
      changed = true;
    }

    // 2. Staff Operators (MUSER — password columns strictly excluded)
    const existingEmpIds = new Set(db.employees.map(e => e.id));
    const existingEmpNames = new Set(db.employees.map(e => e.name.trim().toUpperCase()));
    for (const op of payload.operators || []) {
      const empId = sanitizeDocId(`EMP-DWR-${op.ucode}`);
      const upperName = op.uname.trim().toUpperCase();
      if (!existingEmpIds.has(empId) && !existingEmpNames.has(upperName)) {
        db.employees.push({
          id: empId,
          name: op.uname,
          phone: '',
          cnic: '',
          designation: op.category && op.category !== 'Operator' ? op.category : `Showroom Operator (${op.brName})`,
          department: op.brName || `Branch ${op.brCode}`,
          joiningDate: '2026-01-01',
          salary: 0,
          status: 'Active',
          shift: 'Full Day',
          directoryType: 'Employee',
          notes: `Imported from DWR MUSER (UCODE: ${op.ucode}, Branch: ${op.brCode})`,
        });
        existingEmpIds.add(empId);
        existingEmpNames.add(upperName);
        changed = true;
      }
    }

    // 3. Full Master Product Catalog (all 1,816 ITEM records)
    const existingProdIds = new Set(db.products.map(p => p.id));
    const existingProdSkus = new Set(db.products.map(p => String(p.sku || '').toUpperCase()));
    for (const it of payload.items || []) {
      const prodId = sanitizeDocId(`PROD-DWR-${it.itcode}`);
      const sku = `DWR-${it.itemCode || it.itcode}`;
      if (existingProdIds.has(prodId) || existingProdSkus.has(sku.toUpperCase())) continue;
      const isVehicle = /MOTORCYCLE|BIKE|AUTO|SCOOT/i.test(it.category);
      const retailPrice = it.saleRate > 0 ? it.saleRate : 0;
      db.products.push({
        id: prodId,
        name: it.name,
        category: it.category || 'General',
        brand: it.brand || 'General',
        modelNumber: String(it.itemCode || it.itcode),
        sku,
        barcode: String(it.itcode),
        unit: 'Unit',
        purchasePrice: 0,
        retailPrice,
        minSalePrice: retailPrice,
        stockQuantity: 0,
        minStockLevel: 0,
        openingStock: it.stockInQty || 0,
        warrantyMonths: 12,
        hasSerialTracking: isVehicle || /MOBILE|FRIDGE|LED|AC|DEEP/i.test(it.category),
        warehouseId: it.brCode === 2 ? 'WH-DWR-2-2' : 'WH-DWR-1-1',
        warehouseName: it.brCode === 2 ? 'WR Electronics Branch 2' : 'SHOP (Branch 1)',
        description: `Imported from Oracle DWR ITEM master (ITCODE: ${it.itcode}, Cumulative Stock-In: ${it.stockInQty || 0} pcs)`,
      });
      existingProdIds.add(prodId);
      existingProdSkus.add(sku.toUpperCase());
      changed = true;
    }

    // 4. Customer directory & recent 2026 Installment contracts (FORM)
    const existingCustNames = new Set(db.customers.map(c => c.name.trim().toUpperCase()));
    const existingInstAcno = new Set(db.installments.map(i => i.accountNumber.trim().toUpperCase()));
    for (const f of payload.recentForms || []) {
      const acno = String(f.ACNO || '').trim();
      const cname = String(f.CNAME || '').trim();
      if (!acno || !cname) continue;
      const upperAcno = acno.toUpperCase();
      const phone = String(f.CMOBILE || '').trim();
      const cnic = String(f.CNEWNIC || '').trim();
      const addr = String(f.CRESADD || '').trim();
      const custId = sanitizeDocId(`CUST-DWR-FORM-${acno}`);
      if (!existingCustNames.has(cname.toUpperCase())) {
        db.customers.push({
          id: custId,
          name: cname,
          fatherName: f.CFNAME ? String(f.CFNAME) : undefined,
          phone,
          cnic,
          address: addr,
          city: 'Karachi',
          locationSector: f.SECTOR ? String(f.SECTOR) : undefined,
          openingBalance: 0,
          currentBalance: 0,
          creditLimit: 0,
          customerType: 'Installment',
          createdAt: String(f.DATE1 || '2026-01-01'),
          notes: `DWR FORM A/C #${acno}`,
        });
        existingCustNames.add(cname.toUpperCase());
        changed = true;
      }

      if (!existingInstAcno.has(upperAcno)) {
        const total = Math.max(0, Number(f.TOTAL || 0));
        const advance = Math.max(0, Number(f.ADVANCE || 0));
        const financed = Math.max(0, total - advance);
        const rawMonths = Number(f.NO_OF_MONTH || 12);
        const durationMonths = rawMonths >= 1 && rawMonths <= 60 ? Math.round(rawMonths) : 12;
        const monthly = Number(f.MONTHLY || 0) > 0 ? Math.round(Number(f.MONTHLY)) : Math.round(financed / Math.max(1, durationMonths));
        const bal = Number(f.BALANCE || 0) > 0 ? Number(f.BALANCE) : financed;
        const startDate = String(f.DATE1 || '2026-01-01').slice(0, 10);
        const firstDueDate = String(f.DUEDATE || startDate).slice(0, 10);
        const itemLabel = String(f.MIX_ITEM || f.CREMARKS || f.CATNAME || f.TYPE_FORM || 'Electronics Item').trim();
        const instId = sanitizeDocId(`INST-DWR-F-${acno}`);
        db.installments.push({
          id: instId,
          accountNumber: acno,
          customerId: custId,
          customerName: cname,
          customerFatherName: f.CFNAME ? String(f.CFNAME) : undefined,
          customerPhone: phone,
          customerCnic: cnic,
          customerAddress: addr,
          productId: f.ITCODE ? sanitizeDocId(`PROD-DWR-${f.ITCODE}`) : 'PROD-DWR-MIX',
          productName: itemLabel,
          productModel: String(f.MODEL || f.BRAND || ''),
          engineNumber: f.ENGNO ? String(f.ENGNO) : undefined,
          chassisNumber: f.CHNO ? String(f.CHNO) : undefined,
          registrationNumber: f.REGNO ? String(f.REGNO) : undefined,
          salesInvoiceNo: f.BILLNO ? String(f.BILLNO) : acno,
          cashPrice: total,
          installmentPrice: total,
          downPayment: advance,
          financedAmount: financed,
          markupPercentage: 0,
          markupAmount: 0,
          totalFinancedPayable: financed,
          totalPayableWithDown: total,
          durationMonths,
          monthlyInstallment: monthly,
          startDate,
          firstDueDate,
          guarantor1Name: f.G1NAME ? String(f.G1NAME) : undefined,
          guarantor1FatherName: f.G1FNAME ? String(f.G1FNAME) : undefined,
          guarantor1Phone: f.G1PHRES ? String(f.G1PHRES) : undefined,
          guarantor1Cnic: f.G1NIC ? String(f.G1NIC) : undefined,
          guarantor1Address: f.G1RESADD ? String(f.G1RESADD) : undefined,
          guarantor2Name: f.G2NAME ? String(f.G2NAME) : undefined,
          guarantor2Phone: f.G2PHRES ? String(f.G2PHRES) : undefined,
          guarantor2Cnic: f.G2NIC ? String(f.G2NIC) : undefined,
          locationSector: f.SECTOR ? String(f.SECTOR) : undefined,
          referenceName: f.REF_NAME ? String(f.REF_NAME) : undefined,
          recoveryOfficerId: 'EMP-DWR-1',
          recoveryOfficerName: String(f.USER_NAME || 'ADMIN-1'),
          totalReceived: Math.max(0, financed - bal),
          remainingBalance: Math.max(0, bal),
          status: bal <= 0 ? 'Completed' : 'Active',
          schedule: [],
          notes: f.COMMITMENT ? String(f.COMMITMENT) : `Imported from DWR FORM (Branch ${f.BR_CODE || 1})`,
          updatedAt: String(f.CURR_DT || startDate),
        });
        existingInstAcno.add(upperAcno);
        changed = true;
      }
    }

    // 4B. Self-heal any legacy placeholder phones/creditLimits on migrated customers, employees & installments
    const slipCustomersNeedingEnrich = db.customers.filter(c =>
      c.id.startsWith('CUST-DWR-SLIP-') && (
        !c.phone ||
        c.phone === '0300-0000000' ||
        c.creditLimit === 100000 ||
        !c.cnic
      )
    );
    if (slipCustomersNeedingEnrich.length > 0) {
      const acnos = slipCustomersNeedingEnrich.map(c => c.id.replace(/^CUST-DWR-SLIP-/, ''));
      const enriched = await enrichSlipAcNosFromVault(acnos);
      if (enriched) {
        for (const c of slipCustomersNeedingEnrich) {
          const acnoKey = c.id.replace(/^CUST-DWR-SLIP-/, '').toUpperCase();
          const f = enriched[acnoKey];
          if (f) {
            if (!c.phone || c.phone === '0300-0000000') {
              c.phone = f.cmobile || '';
              changed = true;
            }
            if (c.creditLimit === 100000 && f.total > 0) {
              c.creditLimit = f.total;
              changed = true;
            } else if (c.creditLimit === 100000 && f.total === 0) {
              c.creditLimit = 0;
              changed = true;
            }
            if (!c.cnic && f.cnewnic) {
              c.cnic = f.cnewnic;
              changed = true;
            }
            if (!c.fatherName && f.cfname) {
              c.fatherName = f.cfname;
              changed = true;
            }
            if ((!c.address || c.address === 'Migrated from DWR') && f.cresadd) {
              c.address = f.cresadd;
              changed = true;
            }
            if (!c.locationSector && f.sector) {
              c.locationSector = f.sector;
              changed = true;
            }
          } else {
            if (c.phone === '0300-0000000') {
              c.phone = '';
              changed = true;
            }
            if (c.creditLimit === 100000) {
              c.creditLimit = 0;
              changed = true;
            }
          }
        }
      }
    }

    for (const c of db.customers) {
      if (c.id.startsWith('CUST-DWR-') && c.phone === '0300-0000000') {
        c.phone = '';
        changed = true;
      }
    }
    for (const inst of db.installments) {
      if (inst.id.startsWith('INST-DWR-') && inst.customerPhone === '0300-0000000') {
        inst.customerPhone = '';
        changed = true;
      }
    }
    for (const emp of db.employees) {
      if (emp.id.startsWith('EMP-DWR-') && emp.phone === '0300-0000000') {
        emp.phone = '';
        changed = true;
      }
    }

    // 5. All 66 Installment Commitments (INST_CMT)
    const existingComIds = new Set(db.installmentCommitments.map(c => c.id));
    for (const cm of payload.commitments || []) {
      const cid = sanitizeDocId(`COM-DWR-CMT-${cm.srno}-${cm.acno}`);
      if (existingComIds.has(cid)) continue;
      db.installmentCommitments.push({
        id: cid,
        installmentAccountId: sanitizeDocId(`INST-DWR-F-${cm.acno}`),
        accountNumber: cm.acno,
        customerId: sanitizeDocId(`CUST-DWR-FORM-${cm.acno}`),
        customerName: cm.name || `A/C ${cm.acno}`,
        customerPhone: '',
        commitmentDate: cm.cdate || cm.vdate || '2026-01-01',
        promisedAmount: 0,
        status: 'Pending',
        officerName: cm.userName || 'ADMIN-1',
        remarks: cm.remarks,
        createdAt: cm.vdate || '2026-01-01',
      });
      existingComIds.add(cid);
      changed = true;
    }

    // 6. Recent 60 Purchase Consignments (PUR_DTL grouped by SRNO)
    const existingPurIds = new Set(db.purchases.map(p => p.id));
    for (const pv of payload.recentPurchases || []) {
      const pid = sanitizeDocId(`PUR-DWR-${pv.srno}`);
      if (existingPurIds.has(pid)) continue;
      db.purchases.push({
        id: pid,
        invoiceNumber: `DWR-PUR-${pv.srno}`,
        supplierId: 'SUP-DWR-VAULT',
        supplierName: `DWR Consignment (${pv.godown})`,
        date: '2026-11-30',
        items: pv.items.map(it => ({
          productId: sanitizeDocId(`PROD-DWR-${it.itcode}`),
          productName: it.itname,
          brand: it.brand,
          modelNumber: String(it.itcode),
          quantity: it.qty,
          purchasePrice: it.saleRate,
          total: it.saleRate * it.qty,
          serialNumbers: [it.serialNo, it.engNo].filter((x): x is string => Boolean(x)),
          unitDetails: (it.engNo || it.chNo || it.serialNo)
            ? [{ serialNumber: it.serialNo, engineNumber: it.engNo, chassisNumber: it.chNo }]
            : undefined,
        })),
        subTotal: pv.totalValue,
        discount: 0,
        tax: 0,
        freightCharges: 0,
        grandTotal: pv.totalValue,
        paidAmount: pv.totalValue,
        remainingBalance: 0,
        paymentMethod: 'Credit',
        status: 'Received',
        notes: `Imported from DWR PUR_DTL Voucher #${pv.srno} (${pv.items.length} line item(s))`,
        createdBy: 'DWR Import',
      });
      existingPurIds.add(pid);
      changed = true;
    }

    dwrVaultHydrated = true;
    if (changed) {
      saveDatabase(db);
    }
    return true;
  })().finally(() => {
    dwrVaultHydrationPromise = null;
  });

  return dwrVaultHydrationPromise;
}





