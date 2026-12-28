import {
  PROVIDED_DWR_DEC20_AL_CHANGES_DUMP,
  PROVIDED_DWR_TRAIL_BAL_PARTIES,
  type ProvidedDwrTrialBalanceParty,
} from './dwrDec20Dataset';
import {
  PROVIDED_DWR_STOCK_ITEMS,
  PROVIDED_DWR_DEALER_RECEIPTS,
  PROVIDED_DWR_PURCHASE_RECORDS,
  PROVIDED_DWR_TARGETS,
  PROVIDED_DWR_CHEQUES,
  PROVIDED_DWR_SALE_RETURNS,
  PROVIDED_DWR_EXTENDED_SUMMARY,
  PROVIDED_DWR_REC_DEALER_NAMES,
  type OracleDwrStockItem,
  type OracleDwrDealerReceipt,
  type OracleDwrPurchaseRecord,
  type OracleDwrTargetRecord,
  type OracleDwrChequeRecord,
  type OracleDwrSaleReturnRecord,
} from './dwrExtendedTablesDataset';
import {
  PROVIDED_DWR_CASH_INVOICES,
  PROVIDED_DWR_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH4_SUMMARY,
  type OracleDwrCashInvoiceRecord,
  type OracleDwrLegacyDebitAccountSummary,
  type OracleDwrLegacyDebitLine,
  type OracleDwrAnomalousLoopSummary,
} from './dwrBatch4Dataset';
import {
  PROVIDED_DWR_CASH_DTL_LINES,
  PROVIDED_DWR_BATCH5_FORMS,
  PROVIDED_DWR_BATCH5_SLIPS,
  PROVIDED_DWR_BATCH5_DEBITS,
  PROVIDED_DWR_BATCH5_PUR_MST,
  PROVIDED_DWR_BATCH5_PUR_DTL,
  PROVIDED_DWR_BRANCHES,
  PROVIDED_DWR_APP_FORMS,
  PROVIDED_DWR_BATCH5_SUMMARY,
  type OracleDwrCashDtlLine,
  type OracleDwrBatch5FormRecord,
  type OracleDwrBatch5SlipRecord,
  type OracleDwrBatch5DebitRecord,
  type OracleDwrPurMstHeader,
  type OracleDwrPurDtlTailLine,
  type OracleDwrBranchRecord,
  type OracleDwrAppFormRecord,
} from './dwrBatch5Dataset';
import {
  PROVIDED_DWR_BATCH6_CASH_INVOICES,
  PROVIDED_DWR_BATCH6_CASH_DTL_LINES,
  PROVIDED_DWR_BATCH6_SUMMARY,
} from './dwrBatch6Dataset';
import {
  PROVIDED_DWR_BATCH7_FORMS,
  PROVIDED_DWR_BATCH7_SLIPS,
  PROVIDED_DWR_BATCH7_DEBITS,
  PROVIDED_DWR_BATCH7_SUMMARY,
} from './dwrBatch7Dataset';
import {
  PROVIDED_DWR_BATCH8_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH8_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH8_SUMMARY,
} from './dwrBatch8Dataset';
import {
  PROVIDED_DWR_BATCH9_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH9_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH9_SUMMARY,
} from './dwrBatch9Dataset';
import {
  PROVIDED_DWR_BATCH10_CASH_DTL_LINES,
  PROVIDED_DWR_BATCH10_SUMMARY,
} from './dwrBatch10Dataset';
import {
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
  type OracleDwrCashOldItemRecord,
  type OracleDwrChqInstallmentRecord,
  type OracleDwrDealerMasterRecord,
  type OracleDwrDealerOldRecord,
  type OracleDwrCompanyInfo,
} from './dwrBatch11Dataset';
import {
  PROVIDED_DWR_BATCH12_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH12_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH12_SUMMARY,
} from './dwrBatch12Dataset';
import {
  PROVIDED_DWR_BATCH13_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH13_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH13_SUMMARY,
} from './dwrBatch13Dataset';
import {
  PROVIDED_DWR_BATCH14_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH14_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH14_SUMMARY,
} from './dwrBatch14Dataset';
import {
  PROVIDED_DWR_BATCH15_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH15_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH15_SUMMARY,
} from './dwrBatch15Dataset';
import {
  PROVIDED_DWR_BATCH16_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH16_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH16_SUMMARY,
} from './dwrBatch16Dataset';
import {
  PROVIDED_DWR_BATCH17_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH17_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH17_SUMMARY,
} from './dwrBatch17Dataset';
import {
  PROVIDED_DWR_BATCH18_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH18_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH18_SUMMARY,
} from './dwrBatch18Dataset';
import {
  PROVIDED_DWR_BATCH19_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH19_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH19_SUMMARY,
} from './dwrBatch19Dataset';
import {
  PROVIDED_DWR_BATCH20_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH20_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH20_SUMMARY,
} from './dwrBatch20Dataset';
import {
  PROVIDED_DWR_BATCH21_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH21_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH21_SUMMARY,
} from './dwrBatch21Dataset';
import {
  PROVIDED_DWR_BATCH22_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH22_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH22_SUMMARY,
} from './dwrBatch22Dataset';
import {
  PROVIDED_DWR_BATCH23_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH23_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH23_SUMMARY,
} from './dwrBatch23Dataset';
import {
  PROVIDED_DWR_BATCH24_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH24_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH24_SUMMARY,
} from './dwrBatch24Dataset';
import {
  PROVIDED_DWR_BATCH25_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH25_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH25_SUMMARY,
} from './dwrBatch25Dataset';
import {
  PROVIDED_DWR_BATCH26_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH26_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH26_SUMMARY,
} from './dwrBatch26Dataset';
import {
  PROVIDED_DWR_BATCH27_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH27_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH27_SUMMARY,
} from './dwrBatch27Dataset';
import {
  PROVIDED_DWR_BATCH28_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH28_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH28_SUMMARY,
} from './dwrBatch28Dataset';
import {
  PROVIDED_DWR_BATCH29_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH29_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH29_SUMMARY,
} from './dwrBatch29Dataset';
import {
  PROVIDED_DWR_BATCH30_LEGACY_DEBIT_ACCOUNTS,
  PROVIDED_DWR_BATCH30_LEGACY_DEBIT_LINES,
  PROVIDED_DWR_BATCH30_SUMMARY,
} from './dwrBatch30Dataset';

export type OracleDwrTrialBalanceParty = ProvidedDwrTrialBalanceParty;
export {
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
  type OracleDwrStockItem,
  type OracleDwrDealerReceipt,
  type OracleDwrPurchaseRecord,
  type OracleDwrTargetRecord,
  type OracleDwrChequeRecord,
  type OracleDwrSaleReturnRecord,
  type OracleDwrCashInvoiceRecord,
  type OracleDwrLegacyDebitAccountSummary,
  type OracleDwrLegacyDebitLine,
  type OracleDwrAnomalousLoopSummary,
  type OracleDwrCashDtlLine,
  type OracleDwrBatch5FormRecord,
  type OracleDwrBatch5SlipRecord,
  type OracleDwrBatch5DebitRecord,
  type OracleDwrPurMstHeader,
  type OracleDwrPurDtlTailLine,
  type OracleDwrBranchRecord,
  type OracleDwrAppFormRecord,
  type OracleDwrCashOldItemRecord,
  type OracleDwrChqInstallmentRecord,
  type OracleDwrDealerMasterRecord,
  type OracleDwrDealerOldRecord,
  type OracleDwrCompanyInfo,
};

export interface OracleSequenceInfo {
  name: string;
  startWith: number;
  incrementBy: number;
  minValue: number;
  cache?: number;
}

export interface OracleTableSchema {
  name: string;
  columns: string[];
  rowCount: number;
}

export interface OracleOperatorRecord {
  ucode: string;
  userName: string;
  branchCode: string;
  eventCount: number;
  lastFormPath: string;
}

export interface OracleActivityRecord {
  id: string;
  sequenceNo: number;
  ucode: string;
  userName: string;
  branchCode: string;
  formPath: string;
  action: string;
  details: string;
  requestId: string;
  mappedModule: string;
  mappedLabel: string;
  mappedRoute: string;
}

export interface OracleModuleCatalogEntry {
  formPath: string;
  label: string;
  targetRoute: string;
  targetModule: string;
  hitCount: number;
  actions: string[];
  status: 'Ready';
}

export interface OracleDumpMetadata {
  exportVersion: string;
  schema: string;
  tablespace: string;
  exportedAt: string;
  dumpPath: string;
  oracleDbName: string;
  instScn: string;
}

export interface OracleSqlRecordCollections {
  dealers: Record<string, string>[];
  customers: Record<string, string>[];
  items: Record<string, string>[];
  cashSales: Record<string, string>[];
  creditSales: Record<string, string>[];
  purchaseReturns: Record<string, string>[];
  installments: Record<string, string>[];
  commitments: Record<string, string>[];
  vouchers: Record<string, string>[];
  targets: Record<string, string>[];
}

export interface OracleAuditTableEntry {
  tableName: string;
  status: 'ACTIVE' | 'UNSUPPORTED';
  details: string;
}

export interface OracleDwrFormRecord {
  acno: string;
  oldAcc?: string;
  cname: string;
  cfname: string;
  cmobile: string;
  cnewnic: string;
  cresadd: string;
  total: number;
  advance: number;
  noOfMonth: number;
  date1: string;
  duedate: string;
  mixItem: string;
  sector: string;
  typeForm: string;
  refName: string;
  brCode: string;
  userName: string;
  commitment?: string;
  currDt: string;
  g1Name?: string;
  g1Fname?: string;
  g1Resadd?: string;
  g1Nic?: string;
  g1Prof?: string;
  g1Phres?: string;
  g2Name?: string;
  g2Fname?: string;
  g2Resadd?: string;
  g2Nic?: string;
  g2Phoff?: string;
  engNo?: string;
  chNo?: string;
  cphRes?: string;
  lp?: string;
}

export interface OracleDwrDebitRecord {
  action: 'INSERT' | 'DELETE' | 'UPDATE';
  acno: string;
  monthly: number;
  dudate: string;
  brCode: string;
  instAmt?: number;
  instDate?: string;
  netActive: boolean;
}

export interface OracleDwrRecoverySlipRecord {
  acno: string;
  cname: string;
  date1: string;
  slip: string;
  amount: number;
  stype: string;
  srno: string;
  brCode: string;
  userName: string;
  refRcv: string;
  address: string;
  remarks: string;
  currDt: string;
  originalDate?: string;
  action?: 'INSERT' | 'UPDATE' | 'DELETE';
}

export interface OracleDwrCashSaleRecord {
  srno: string;
  date1: string;
  cname: string;
  mobile: string;
  itcode: string;
  itemName: string;
  qty: number;
  saleRate: number;
  cashReceive: number;
  btype: string;
  advBooking: string;
  brCode: string;
  userName: string;
  remarks: string;
}

export interface OracleAlChangesCollection {
  forms: OracleDwrFormRecord[];
  debits: OracleDwrDebitRecord[];
  recoverySlips: OracleDwrRecoverySlipRecord[];
  cashSales?: OracleDwrCashSaleRecord[];
  rawChangeCount: number;
}

export interface ParsedOracleDump {
  metadata: OracleDumpMetadata;
  sequences: OracleSequenceInfo[];
  tables: OracleTableSchema[];
  auditTables: OracleAuditTableEntry[];
  operators: OracleOperatorRecord[];
  activities: OracleActivityRecord[];
  moduleCatalog: OracleModuleCatalogEntry[];
  sqlRecords: OracleSqlRecordCollections;
  alChanges: OracleAlChangesCollection;
  byteLength: number;
  lineCount: number;
  parsedAt: string;
}

export interface OracleMigrationSnapshot {
  version: 1;
  datasetVersion?: number;
  sourceName: string;
  migratedAt: string;
  metadata: OracleDumpMetadata;
  sequences: OracleSequenceInfo[];
  auditTables?: OracleAuditTableEntry[];
  operators: OracleOperatorRecord[];
  moduleCatalog: OracleModuleCatalogEntry[];
  counts: {
    sequences: number;
    operators: number;
    activities: number;
    modules: number;
    auditTables?: number;
    dealers: number;
    customers: number;
    items: number;
    sales: number;
    purchaseReturns: number;
    installments: number;
    commitments: number;
    vouchers: number;
    targets: number;
    forms?: number;
    debits?: number;
    recoverySlips?: number;
    cashSales?: number;
    trialBalanceParties?: number;
    stockItems?: number;
    dealerReceipts?: number;
    purchaseRecords?: number;
    purchaseHeadersIndexed?: number;
    dwrTargets?: number;
    cheques?: number;
    saleReturns?: number;
    cashInvoices?: number;
    legacyDebitAccounts?: number;
    legacyDebitLines?: number;
    cashDetailLines?: number;
    batch5Forms?: number;
    batch5Slips?: number;
    batch5Debits?: number;
    batch5PurMst?: number;
    batch5PurDtl?: number;
    branches?: number;
    appForms?: number;
    cashOldItems?: number;
    chqInstallments?: number;
    dealerDirectory?: number;
    dealersOld?: number;
  };
  activities: OracleActivityRecord[];
  alChanges?: OracleAlChangesCollection;
  trialBalanceParties?: OracleDwrTrialBalanceParty[];
  stockItems?: OracleDwrStockItem[];
  dealerReceipts?: OracleDwrDealerReceipt[];
  purchaseRecords?: OracleDwrPurchaseRecord[];
  dwrTargets?: OracleDwrTargetRecord[];
  cheques?: OracleDwrChequeRecord[];
  saleReturns?: OracleDwrSaleReturnRecord[];
  cashInvoices?: OracleDwrCashInvoiceRecord[];
  legacyDebitAccounts?: OracleDwrLegacyDebitAccountSummary[];
  legacyDebitLines?: OracleDwrLegacyDebitLine[];
  batch4Summary?: typeof PROVIDED_DWR_BATCH4_SUMMARY;
  extendedSummary?: typeof PROVIDED_DWR_EXTENDED_SUMMARY;
  cashDetailLines?: OracleDwrCashDtlLine[];
  batch5Forms?: OracleDwrBatch5FormRecord[];
  batch5Slips?: OracleDwrBatch5SlipRecord[];
  batch5Debits?: OracleDwrBatch5DebitRecord[];
  batch5PurMst?: OracleDwrPurMstHeader[];
  batch5PurDtl?: OracleDwrPurDtlTailLine[];
  branches?: OracleDwrBranchRecord[];
  appForms?: OracleDwrAppFormRecord[];
  cashOldItems?: OracleDwrCashOldItemRecord[];
  chqInstallments?: OracleDwrChqInstallmentRecord[];
  dealersMaster?: OracleDwrDealerMasterRecord[];
  dealersOld?: OracleDwrDealerOldRecord[];
  companyInfo?: OracleDwrCompanyInfo;
  batch5Summary?: typeof PROVIDED_DWR_BATCH5_SUMMARY;
  batch6Summary?: typeof PROVIDED_DWR_BATCH6_SUMMARY;
  batch7Summary?: typeof PROVIDED_DWR_BATCH7_SUMMARY;
  batch8Summary?: typeof PROVIDED_DWR_BATCH8_SUMMARY;
  batch9Summary?: typeof PROVIDED_DWR_BATCH9_SUMMARY;
  batch10Summary?: typeof PROVIDED_DWR_BATCH10_SUMMARY;
  batch11Summary?: typeof PROVIDED_DWR_BATCH11_SUMMARY;
  batch12Summary?: typeof PROVIDED_DWR_BATCH12_SUMMARY;
  batch13Summary?: typeof PROVIDED_DWR_BATCH13_SUMMARY;
  batch14Summary?: typeof PROVIDED_DWR_BATCH14_SUMMARY;
  batch15Summary?: typeof PROVIDED_DWR_BATCH15_SUMMARY;
  batch16Summary?: typeof PROVIDED_DWR_BATCH16_SUMMARY;
  batch17Summary?: typeof PROVIDED_DWR_BATCH17_SUMMARY;
  batch18Summary?: typeof PROVIDED_DWR_BATCH18_SUMMARY;
  batch19Summary?: typeof PROVIDED_DWR_BATCH19_SUMMARY;
  batch20Summary?: typeof PROVIDED_DWR_BATCH20_SUMMARY;
  batch21Summary?: typeof PROVIDED_DWR_BATCH21_SUMMARY;
  batch22Summary?: typeof PROVIDED_DWR_BATCH22_SUMMARY;
  batch23Summary?: typeof PROVIDED_DWR_BATCH23_SUMMARY;
  batch24Summary?: typeof PROVIDED_DWR_BATCH24_SUMMARY;
  batch25Summary?: typeof PROVIDED_DWR_BATCH25_SUMMARY;
  batch26Summary?: typeof PROVIDED_DWR_BATCH26_SUMMARY;
  batch27Summary?: typeof PROVIDED_DWR_BATCH27_SUMMARY;
  batch28Summary?: typeof PROVIDED_DWR_BATCH28_SUMMARY;
  batch29Summary?: typeof PROVIDED_DWR_BATCH29_SUMMARY;
  batch30Summary?: typeof PROVIDED_DWR_BATCH30_SUMMARY;
}

export interface LegacyModuleMapping {
  label: string;
  targetModule: string;
  targetRoute: string;
}

const MAX_DUMP_BYTES = 25 * 1024 * 1024; // 25 MB safety limit
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const LEGACY_MODULE_MAP: Record<string, LegacyModuleMapping> = {
  'index.php': { label: 'Showroom Portal Access', targetModule: 'Authentication', targetRoute: 'dashboard' },
  'logout.php': { label: 'Session Exit Log', targetModule: 'Authentication', targetRoute: 'dashboard' },
  'activity_log.php': { label: 'Audit & Activity Trail', targetModule: 'Audit Trail', targetRoute: 'audit' },
  'dashboard.php': { label: 'Main Executive Dashboard', targetModule: 'Dashboard', targetRoute: 'dashboard' },
  'dashboard_summary.php': { label: 'Dashboard Summary Metrics', targetModule: 'Dashboard', targetRoute: 'dashboard' },
  'cash_sale.php': { label: 'Cash Sale Invoice', targetModule: 'Sales & POS', targetRoute: 'pos' },
  'cash_sale_list.php': { label: 'Cash Sale Register', targetModule: 'Sales & POS', targetRoute: 'pos' },
  'credit_sale.php': { label: 'Credit / Wholesale Sale', targetModule: 'Sales & POS', targetRoute: 'pos' },
  'purchase_return.php': { label: 'Purchase Return Entry', targetModule: 'Purchases', targetRoute: 'purchases' },
  'purchase_return_list.php': { label: 'Purchase Return Register', targetModule: 'Purchases', targetRoute: 'purchases' },
  'cash_receive_list.php': { label: 'Cash Receipts & Wasooli', targetModule: 'Accounting', targetRoute: 'accounting' },
  'jv.php': { label: 'Journal Voucher (JV)', targetModule: 'Accounting', targetRoute: 'accounting' },
  'dealers.php': { label: 'Dealers & Suppliers Master', targetModule: 'Dealers & Suppliers', targetRoute: 'suppliers' },
  'dealers_list.php': { label: 'Dealers Directory List', targetModule: 'Dealers & Suppliers', targetRoute: 'suppliers' },
  'installment_form.php': { label: 'Installment Plan Form', targetModule: 'Installments', targetRoute: 'installments' },
  'installment_list.php': { label: 'Installment Accounts Ledger', targetModule: 'Installments', targetRoute: 'installments' },
  'inst_commetment.php': { label: 'Installment Commitment Entry', targetModule: 'Installments', targetRoute: 'installments' },
  'inst_commetment_list.php': { label: 'Installment Commitments List', targetModule: 'Installments', targetRoute: 'installments' },
  'target_form_list.php': { label: 'Monthly Targets Sheet', targetModule: 'Targets', targetRoute: 'targets' },
  'stock_category_report_rdf.php': { label: 'Stock Category Report', targetModule: 'Inventory', targetRoute: 'inventory' },
  'stock_item_wise_report_rdf.php': { label: 'Item-wise Stock Report', targetModule: 'Inventory', targetRoute: 'inventory' },
  'item_list_report_rdf.php': { label: 'Item Catalog Report', targetModule: 'Inventory', targetRoute: 'inventory' },
  'close_ac_report_rdf.php': { label: 'Account Closing Report', targetModule: 'Reports', targetRoute: 'reports' },
  'monthly_ac_open_report_rdf.php': { label: 'Monthly Account Opening', targetModule: 'Reports', targetRoute: 'reports' },
  'sale_return_report_rdf.php': { label: 'Sales Return Report', targetModule: 'Reports', targetRoute: 'reports' },
};

export function resolveLegacyModuleMapping(formPathRaw: string): LegacyModuleMapping {
  const cleanPath = String(formPathRaw || '')
    .trim()
    .split(/[?#]/)[0]
    .split(/[/\\]/)
    .pop()
    ?.toLowerCase() || '';

  if (LEGACY_MODULE_MAP[cleanPath]) {
    return LEGACY_MODULE_MAP[cleanPath];
  }
  if (cleanPath.includes('install') || cleanPath.includes('commet')) {
    return { label: cleanPath || 'Installments', targetModule: 'Installments', targetRoute: 'installments' };
  }
  if (cleanPath.includes('sale_return')) {
    return { label: cleanPath || 'Sales Return', targetModule: 'Sales & POS', targetRoute: 'pos' };
  }
  if (cleanPath.includes('sale')) {
    return { label: cleanPath || 'Sales Invoice', targetModule: 'Sales & POS', targetRoute: 'pos' };
  }
  if (cleanPath.includes('purchase')) {
    return { label: cleanPath || 'Purchases', targetModule: 'Purchases', targetRoute: 'purchases' };
  }
  if (cleanPath.includes('dealer') || cleanPath.includes('supplier')) {
    return { label: cleanPath || 'Dealers', targetModule: 'Dealers & Suppliers', targetRoute: 'suppliers' };
  }
  if (cleanPath.includes('jv') || cleanPath.includes('cash_receive') || cleanPath.includes('ledger')) {
    return { label: cleanPath || 'Accounting', targetModule: 'Accounting', targetRoute: 'accounting' };
  }
  if (cleanPath.includes('stock') || cleanPath.includes('item')) {
    return { label: cleanPath || 'Inventory', targetModule: 'Inventory', targetRoute: 'inventory' };
  }
  if (cleanPath.includes('target')) {
    return { label: cleanPath || 'Targets', targetModule: 'Targets', targetRoute: 'targets' };
  }
  if (cleanPath.includes('report')) {
    return { label: cleanPath || 'Reports', targetModule: 'Reports', targetRoute: 'reports' };
  }
  if (cleanPath.includes('activity') || cleanPath.includes('log')) {
    return { label: cleanPath || 'Audit Trail', targetModule: 'Audit Trail', targetRoute: 'audit' };
  }
  return { label: cleanPath || 'Legacy Form', targetModule: 'Audit Trail', targetRoute: 'dashboard' };
}

/**
 * Embedded snapshot extracted directly from user-provided D:\wr_bkp\wr_backup_final_02122026.dmp
 * (EXPORT:V11.02.00 | Schema: DWR | Wed Dec 2 19:44:42 2026 | 58 AL_ACTIVITY audit rows + 4 sequences).
 */
export const PROVIDED_DWR_BACKUP_DUMP = `EXPORT:V11.02.00
DWR
RUSERS
2048
0
72
0
Wed Dec 2 19:44:42 2026D:\\wr_bkp\\wr_backup_final_02122026.dmp
METRICSUpre-schema procedural objects and actions
PROCACTION
BEGIN
sys.dbms_logrep_imp.instantiate_schema(schema_name=>SYS_CONTEXT('USERENV','CURRENT_SCHEMA'), export_db_name=>'ORCL', inst_scn=>'2718849');
COMMIT; END;
METRICSUsequence numbers
CREATE SEQUENCE "SALE_OUT_SEQ" MINVALUE 1 MAXVALUE 999999999999999999999999999 INCREMENT BY 1 START WITH 64075 NOCACHE NOORDER NOCYCLE
CREATE SEQUENCE "WR_ITEM_IMAGES_SEQ" MINVALUE 1 MAXVALUE 9999999999999999999999999999 INCREMENT BY 1 START WITH 1 NOCACHE NOORDER NOCYCLE
CREATE SEQUENCE "AL_ACTIVITY_SEQ" MINVALUE 1 MAXVALUE 999999999999999999999999999 INCREMENT BY 1 START WITH 101 CACHE 20 NOORDER NOCYCLE
CREATE SEQUENCE "AL_CHANGES_SEQ" MINVALUE 1 MAXVALUE 999999999999999999999999999 INCREMENT BY 1 START WITH 297301 CACHE 20 NOORDER NOCYCLE
CREATE TABLE "AL_ACTIVITY" ("ID" NUMBER, "EVENT_DT" DATE, "UCODE" NUMBER, "USER_NAME" VARCHAR2(100), "BR_CODE" NUMBER, "FORM_PATH" VARCHAR2(200), "ACTION" VARCHAR2(60), "DETAILS" CLOB, "REQUEST_ID" VARCHAR2(64))
1 ADMIN-1 1 index.php LOGIN Successful login Record: 7a72171e21bb396e1a4ee64a
1 ADMIN-1 1 dashboard.php VIEW Dashboard overview loaded Record: 7eedb93d0063d86ceb41e4ac
1 ADMIN-1 1 cash_sale.php VIEW Cash sale invoice screen Record: 3396ab96dad76a795347c494
1 ADMIN-1 1 cash_sale_list.php VIEW Cash sale list register Record: 8c023ecee3b7505607364050
1 ADMIN-1 1 credit_sale.php VIEW Credit & wholesale sale screen Record: ced12004c69c94b2b0d8f8db
1 ADMIN-1 1 dealers.php VIEW Dealers master directory Record: dfeb1064cd4d4d942a7959b8
1 ADMIN-1 1 dealers_list.php VIEW Dealers list report Record: 12bd340613ae5253eb59cd17
1 ADMIN-1 1 installment_form.php VIEW Installment account form Record: ba6d0b388ee31591b71d09d9
1 ADMIN-1 1 installment_list.php VIEW Installment register loaded Record: 4dcc5b3b82b4c45e712978eb
1 ADMIN-1 1 inst_commetment.php VIEW Installment commitment entry Record: e84ba1bc924395c0794ee6cd
1 ADMIN-1 1 inst_commetment_list.php VIEW Installment commitment list Record: f442a9734d67d9c24b68b686
1 ADMIN-1 1 activity_log.php VIEW Activity audit trail opened Record: 02cff47eb717d2c47fbe40da
1 ADMIN-1 1 stock_category_report_rdf.php VIEW Stock category report generated Record: 3cc7b3303fd94f83dfbcd65f
1 ADMIN-1 1 stock_item_wise_report_rdf.php VIEW Item-wise stock report generated Record: 66896a8b63e3d8e5066242cf
1 ADMIN-1 1 item_list_report_rdf.php VIEW Master item list report Record: fc7b80bea30e3362d9af4944
1 ADMIN-1 1 close_ac_report_rdf.php VIEW Close account report generated Record: 6f91d9da77ef32cb6dbc32ae
1 ADMIN-1 1 monthly_ac_open_report_rdf.php VIEW Monthly account opening report Record: f425629c218205bb6c58fa8c
1 ADMIN-1 1 sale_return_report_rdf.php VIEW Sale return report generated Record: ac20c179fe7d4f6815755fd8
1 ADMIN-1 1 logout.php LOGOUT Session destroyed Record: b377fbffd6d32d3a5a7b0080
13 NAQASH 2 index.php LOGIN Successful login Record: 2f0b07de7f6c2506108add36
13 NAQASH 2 dashboard_summary.php VIEW Dashboard summary opened Record: f947f3f9e5a9a21c641cb5d4
13 NAQASH 2 cash_sale.php VIEW Cash sale form opened Record: ddfba08b96c1b94e8ba42c1b
13 NAQASH 2 cash_sale_list.php VIEW Cash sale list filtered Record: 790cf454d1d440b284c3775c
13 NAQASH 2 credit_sale.php VIEW Credit sale entry opened Record: 6f13d521d6fc2798fb708b9e
13 NAQASH 2 purchase_return.php VIEW Purchase return form opened Record: d3c510305c190b4c62199b29
13 NAQASH 2 purchase_return_list.php VIEW Purchase return register viewed Record: d799c07ad4a3f0c6bc533573
13 NAQASH 2 installment_form.php VIEW Installment entry form opened Record: 60ed16f9404b2cb8797e1b11
13 NAQASH 2 installment_list.php VIEW Installment recovery list Record: fbbc84f0964ae065d53d9809
13 NAQASH 2 inst_commetment.php VIEW Commitment record opened Record: f7783c92d69cbbe8df0b67df
13 NAQASH 2 inst_commetment_list.php VIEW Commitment tracking sheet Record: 32b4d3142e76dc86bec3f0d2
13 NAQASH 2 cash_receive_list.php VIEW Cash receive wasooli register Record: 222ccc57339176e4a31125e5
13 NAQASH 2 target_form_list.php VIEW Target sheet reviewed Record: bc8e2dc034cf9b98c1aa5e50
13 NAQASH 2 dealers.php VIEW Dealer ledger opened Record: d7a71bad943b8186b5b9e179
13 NAQASH 2 dealers_list.php VIEW Dealers directory viewed Record: cf36e4cad9efb216bf84d599
13 NAQASH 2 jv.php VIEW Journal voucher screen Record: f1ebdc755998432eeeedc1d1
13 NAQASH 2 stock_item_wise_report_rdf.php VIEW Stock item report checked Record: 07dc89c7029b89603f4743aa
13 NAQASH 2 sale_return_report_rdf.php VIEW Sale return summary viewed Record: 36a6bedf7a36deda91d6e5ad
13 NAQASH 2 logout.php LOGOUT Session destroyed Record: bf666f148ee3c930b338e05e
14 WR LEDGER 2 index.php LOGIN Successful login Record: 2a383ef62be6fd26a04a8fc5
14 WR LEDGER 2 dashboard.php VIEW Ledger workspace opened Record: f8f8d04bd906918d6b1541c3
14 WR LEDGER 2 dashboard_summary.php VIEW Daily ledger totals reviewed Record: 758f0627bd0a73d90080e341
14 WR LEDGER 2 jv.php VIEW Journal voucher entry Record: e8954f0139872ce03fe6aa7b
14 WR LEDGER 2 cash_receive_list.php VIEW Cash receive register checked Record: ab8eacc98d4c23e9d0efdac4
14 WR LEDGER 2 cash_sale.php VIEW Cash sale verification Record: 60b1cad18927cceb1c4c55e5
14 WR LEDGER 2 cash_sale_list.php VIEW Cash sale summary checked Record: a927fd33af702c86e56011f3
14 WR LEDGER 2 credit_sale.php VIEW Wholesale credit sale audit Record: 682b3fe16347fd89ba425683
14 WR LEDGER 2 purchase_return.php VIEW Purchase return reconciliation Record: 98ac559be326e71cb2276d8f
14 WR LEDGER 2 purchase_return_list.php VIEW Purchase return ledger checked Record: 249f061b77f847745becd9f0
14 WR LEDGER 2 dealers.php VIEW Dealer accounts audited Record: 17d43b964aa3f53aca552026
14 WR LEDGER 2 dealers_list.php VIEW Dealer balances reviewed Record: c264aefbfd5dcf8c4eac07ae
14 WR LEDGER 2 installment_form.php VIEW Installment schedule verified Record: 15711e62fb0fdf39c556f254
14 WR LEDGER 2 installment_list.php VIEW Installment balances checked Record: 9a1ef83df08e4ac5360291c9
14 WR LEDGER 2 inst_commetment_list.php VIEW Overdue commitments checked Record: 6a604ca6cc2a4e7f7a810883
14 WR LEDGER 2 close_ac_report_rdf.php VIEW Account closing summary reviewed Record: 6367793758353218e5274e27
14 WR LEDGER 2 monthly_ac_open_report_rdf.php VIEW Monthly opening balances checked Record: b4b181c4921fc833f6cf9de5
14 WR LEDGER 2 stock_category_report_rdf.php VIEW Category stock valuation audited Record: dd9452e29eb21366a244820f
14 WR LEDGER 2 activity_log.php VIEW Activity audit trail verified Record: a5faecee1b773e234b4d1359
14 WR LEDGER 2 logout.php LOGOUT Session destroyed Record: f504ad528ec89c20374be844`;

/**
 * Dec 18 DWR Oracle EXP extended payload extracted from user-provided DWR dump parts:
 * +31 remaining AL_ACTIVITY rows (89 total), 102 AL_AUDIT_SETUP entries, and 88 AL_CHANGES XML <ROW> records.
 */
export const PROVIDED_DWR_DEC18_EXTENDED_DUMP = `CREATE TABLE "AL_AUDIT_SETUP" ("TABLE_NAME" VARCHAR2(100), "STATUS" VARCHAR2(30), "DETAILS" VARCHAR2(300))
WR_ITEM_WEB ACTIVE Complete scalar row snapshots
WR_ITEM_IMAGES ACTIVE Complete scalar row snapshots
VRF UNSUPPORTED LOB/binary columns or generated trigger size: recovery unavailable
USER_FORM_RIGHTS ACTIVE Complete scalar row snapshots
TRF_MST ACTIVE Complete scalar row snapshots
TRF_DTL ACTIVE Complete scalar row snapshots
TRAIL_BAL_DUMMY ACTIVE Complete scalar row snapshots
TARGET_FORM ACTIVE Complete scalar row snapshots
TARGET ACTIVE Complete scalar row snapshots
SUB_MST ACTIVE Complete scalar row snapshots
SUB_DTL ACTIVE Complete scalar row snapshots
STOCK_VALUE_DUMMY ACTIVE Complete scalar row snapshots
SRT_MST ACTIVE Complete scalar row snapshots
SRT_DTL ACTIVE Complete scalar row snapshots
SLIP_MST ACTIVE Complete scalar row snapshots
SLIP_DTL_DUM ACTIVE Complete scalar row snapshots
SLIP_DTL ACTIVE Complete scalar row snapshots
SLIP_ADV ACTIVE Complete scalar row snapshots
SCH_MST ACTIVE Complete scalar row snapshots
SCH_DTL ACTIVE Complete scalar row snapshots
SALE_RETURN_DUMMY ACTIVE Complete scalar row snapshots
SALE_REPORT_DUMMY ACTIVE Complete scalar row snapshots
SALE_POST ACTIVE Complete scalar row snapshots
SALE_OUT ACTIVE Complete scalar row snapshots
SALE_MST ACTIVE Complete scalar row snapshots
SALE_DTL ACTIVE Complete scalar row snapshots
SALEMAN ACTIVE Complete scalar row snapshots
RT_TYPE ACTIVE Complete scalar row snapshots
RT_MST ACTIVE Complete scalar row snapshots
RT_DTL ACTIVE Complete scalar row snapshots
ROLL_MST ACTIVE Complete scalar row snapshots
ROLL_M ACTIVE Complete scalar row snapshots
ROLL_DTL ACTIVE Complete scalar row snapshots
ROLL_D ACTIVE Complete scalar row snapshots
REG ACTIVE Complete scalar row snapshots
REC_MST ACTIVE Complete scalar row snapshots
REC_DTL ACTIVE Complete scalar row snapshots
RECP_MST ACTIVE Complete scalar row snapshots
RECP_DTL ACTIVE Complete scalar row snapshots
PV_DUMMY ACTIVE Complete scalar row snapshots
PUR_MST ACTIVE Complete scalar row snapshots
PUR_DTL ACTIVE Complete scalar row snapshots
PURCHASE_REPORT_DUMMY ACTIVE Complete scalar row snapshots
PURCHASE_IN ACTIVE Complete scalar row snapshots
PRT_MST ACTIVE Complete scalar row snapshots
PRT_DTL ACTIVE Complete scalar row snapshots
POLD_DTL ACTIVE Complete scalar row snapshots
PAY_MST ACTIVE Complete scalar row snapshots
PAY_DTL ACTIVE Complete scalar row snapshots
MUSER ACTIVE Complete scalar row snapshots
MON_REC_DUMMY ACTIVE Complete scalar row snapshots
MODE_PAYMENT ACTIVE Complete scalar row snapshots
LED_DTL_DUMMY_MST ACTIVE Complete scalar row snapshots
LED_DTL_DUMMY ACTIVE Complete scalar row snapshots
LED_DTL_CASHBOOK ACTIVE Complete scalar row snapshots
JV_MST ACTIVE Complete scalar row snapshots
JV_DUMMY ACTIVE Complete scalar row snapshots
JV_DTL ACTIVE Complete scalar row snapshots
ITEM_LIST_DUMMY ACTIVE Complete scalar row snapshots
ITEM_DUMMY ACTIVE Complete scalar row snapshots
ITEM_BACK ACTIVE Complete scalar row snapshots
ITEM ACTIVE Complete scalar row snapshots
ISSUE_MST ACTIVE Complete scalar row snapshots
ISSUE_DTL ACTIVE Complete scalar row snapshots
ISNT_MST ACTIVE Complete scalar row snapshots
ISNT_DTL ACTIVE Complete scalar row snapshots
INST_DTL ACTIVE Complete scalar row snapshots
INST_CMT ACTIVE Complete scalar row snapshots
HEAD_BAL_DUMMY ACTIVE Complete scalar row snapshots
HEAD ACTIVE Complete scalar row snapshots
GODOWN ACTIVE Complete scalar row snapshots
FORM_NEW ACTIVE Complete scalar row snapshots
FORM_ITEM ACTIVE Complete scalar row snapshots
FORM_DTL ACTIVE Complete scalar row snapshots
FORM ACTIVE Complete scalar row snapshots
EXC_MST ACTIVE Complete scalar row snapshots
EXC_DTL ACTIVE Complete scalar row snapshots
DR_MST ACTIVE Complete scalar row snapshots
DR_DTL ACTIVE Complete scalar row snapshots
DEBIT ACTIVE Complete scalar row snapshots
DEALERS_OLD ACTIVE Complete scalar row snapshots
DEALERS ACTIVE Complete scalar row snapshots
DBN ACTIVE Complete scalar row snapshots
CR_DUMMY ACTIVE Complete scalar row snapshots
CPV_MST ACTIVE Complete scalar row snapshots
CPV_DTL ACTIVE Complete scalar row snapshots
CMP_NAME ACTIVE Complete scalar row snapshots
CHQ_INSTALLMENT ACTIVE Complete scalar row snapshots
CHQ2 ACTIVE Complete scalar row snapshots
CHQ ACTIVE Complete scalar row snapshots
CASH_OLD_ITEM ACTIVE Complete scalar row snapshots
CASH_MST ACTIVE Complete scalar row snapshots
CASH_DTL ACTIVE Complete scalar row snapshots
CASH_BAL_DTL ACTIVE Complete scalar row snapshots
CASH_BAL ACTIVE Complete scalar row snapshots
C ACTIVE Complete scalar row snapshots
BRANCH ACTIVE Complete scalar row snapshots
BAL_MST ACTIVE Complete scalar row snapshots
BAL_DTL ACTIVE Complete scalar row snapshots
AREA ACTIVE Complete scalar row snapshots
ALL_STOCK_DUMMY ACTIVE Complete scalar row snapshots
ADV_BALANCE ACTIVE Complete scalar row snapshots
CREATE TABLE "AL_CHANGES" ("TABLE_NAME" VARCHAR2(100), "ACTION" VARCHAR2(30), "ROW_XML" CLOB)
SLIP_DTL INSERT <ROW><ACNO>AI-1444</ACNO><CNAME>ALEEM U DIN</CNAME><DATE1>2026-11-11 00:00:00</DATE1><SLIP>194135</SLIP><AMOUNT>2000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170748</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>NIHAL</REF_RCV><ADDRESS>HO.NO L-2 SEC. 7-C</ADDRESS><REMARKS>W/M</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>MO-1207</ACNO><CNAME>M. IHTSHAAM</CNAME><DATE1>2026-11-11 00:00:00</DATE1><SLIP>194136</SLIP><AMOUNT>4500</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170749</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>NIHAL</REF_RCV><ADDRESS>HO.NO A-46 SEC. 7-A</ADDRESS><REMARKS>MOBILE INFNIX SMART 10 PLUS 4*128 COLOR: TITANIUM SILVER</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>I-1241</ACNO><CNAME>M. FAISAL</CNAME><DATE1>2026-11-08 00:00:00</DATE1><SLIP>192600</SLIP><AMOUNT>5000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170750</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>NIHAL</REF_RCV><ADDRESS>HO.NO 245 BLOCK-G SEC. GULSHAN E SURJANI 2</ADDRESS><REMARKS>M/C S/S USED</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>I-1248</ACNO><CNAME>SAJID ALI</CNAME><DATE1>2026-10-18 00:00:00</DATE1><SLIP>192510</SLIP><AMOUNT>6000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170751</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>NIHAL</REF_RCV><ADDRESS>HO.NO L-83 SEC. 7-D</ADDRESS><REMARKS>M/C UNIQUE RED</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>I-1502</ACNO><CNAME>SHAH RUKH</CNAME><DATE1>2026-11-10 00:00:00</DATE1><SLIP>194701</SLIP><AMOUNT>6000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170752</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO L-173 SEC. 4-A SURJANI</ADDRESS><REMARKS>M/C U.STAR</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>AK-208</ACNO><CNAME>M. DANISH</CNAME><DATE1>2026-11-10 00:00:00</DATE1><SLIP>194702</SLIP><AMOUNT>2000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170753</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO N-207 SEC. 4/D</ADDRESS><REMARKS>BETRY EXIDE</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>IA-372</ACNO><CNAME>SHAHZAIB ILAHI</CNAME><DATE1>2026-11-10 00:00:00</DATE1><SLIP>194703</SLIP><AMOUNT>8000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170754</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO L-310 SEC. 4-A</ADDRESS><REMARKS>MC SUPER POWER 70CC</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>MO-1401</ACNO><CNAME>MUHAMMAD ZEESHAN</CNAME><DATE1>2026-11-10 00:00:00</DATE1><SLIP>194704</SLIP><AMOUNT>3000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170755</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO L-1221 SEC. 4-B</ADDRESS><REMARKS>MOBILE TECNO SPARK GO3 4*64</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>AK-41</ACNO><CNAME>FAIZAN U DIN</CNAME><DATE1>2026-11-10 00:00:00</DATE1><SLIP>194705</SLIP><AMOUNT>2000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170756</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO L-55 SEC. 4-A</ADDRESS><REMARKS>C/F KHURSHID KING AC.DC</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>AK-167</ACNO><CNAME>IRFAN ALI</CNAME><DATE1>2026-11-10 00:00:00</DATE1><SLIP>194706</SLIP><AMOUNT>4000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170757</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO N-1376 SEC. 7-B SURJANI</ADDRESS><REMARKS>SOUND SYSTEM AUDIONIC MH-703</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>IA-559</ACNO><CNAME>SALMAN</CNAME><DATE1>2026-11-10 00:00:00</DATE1><SLIP>194707</SLIP><AMOUNT>10000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170758</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO.N-524 SEC 7-D SURJANI</ADDRESS><REMARKS>M/C UNIQUE PLUS</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>I-1178</ACNO><CNAME>SYED IQBAL ALI</CNAME><DATE1>2026-11-10 00:00:00</DATE1><SLIP>194708</SLIP><AMOUNT>5000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170759</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO L-111 SEC. 4-B</ADDRESS><REMARKS>M/C U.STAR</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>IA-617</ACNO><CNAME>M. SHAGIL U RATUB</CNAME><DATE1>2026-11-10 00:00:00</DATE1><SLIP>194708</SLIP><AMOUNT>7000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170760</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO N-142 SEC. 7-B GULSHAN E MADINA SURJANI</ADDRESS><REMARKS>M/C SUPER POWER 70 CC</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>MO-1645</ACNO><CNAME>OWAIS</CNAME><DATE1>2026-11-10 00:00:00</DATE1><SLIP>194710</SLIP><AMOUNT>5000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170761</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO L-353 SEC. 7-A SURJANI</ADDRESS><REMARKS>MOBILE TECNO SPARK GO 3 4*128</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>AK-108</ACNO><CNAME>ASIF</CNAME><DATE1>2026-11-10 00:00:00</DATE1><SLIP>194711</SLIP><AMOUNT>10500</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170762</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO 269 GALI NO. 9 SEC. ROZI GOTH</ADDRESS><REMARKS>AC HAIER 19 LF</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>MO-1648</ACNO><CNAME>WAJID</CNAME><DATE1>2026-11-14 00:00:00</DATE1><SLIP>194231</SLIP><AMOUNT>4000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170947</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>TALHA</REF_RCV><ADDRESS>HO.NO B-1263 SEC. YOUSUF GOTH</ADDRESS><REMARKS>MOBILE TECNO SPARK GO 3 4*64</REMARKS><CURR_DT>2026-11-14 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>AK-135</ACNO><CNAME>ASHRAF ALI</CNAME><DATE1>2026-11-14 00:00:00</DATE1><SLIP>194232</SLIP><AMOUNT>3500</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170948</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>TALHA</REF_RCV><ADDRESS>HO.NO 383 SEC. ABDUL RAHEEM GOTH HOTEL WALE</ADDRESS><REMARKS>BATERY PHONIX 200 AMP</REMARKS><CURR_DT>2026-11-14 00:00:00</CURR_DT></ROW>
FORM INSERT <ROW><CRESADD>HO NO 811 SURJANI TOWN HASSAN BRAHI GOUTH GALI NUMBER 26</CRESADD><LP>P</LP><ACNO>IA-676</ACNO><CMOBILE>0318 3329319</CMOBILE><CNAME>NOMAN</CNAME><DATE1>2026-11-11 00:00:00</DATE1><CNEWNIC>421013126890</CNEWNIC><CFNAME>FHATA MUHAMMAD RAJPUT IA</CFNAME><TOTAL>175000</TOTAL><ADVANCE>38500</ADVANCE><G1NAME>FIZAN AHMED</G1NAME><G1FNAME>TARIQ AHMED</G1FNAME><G1RESADD>HO NO 982 SURJANI HASSAN BARWE GOUTH GALI NUMBER 31</G1RESADD><G1NIC>421010989941</G1NIC><G1PROF>NUMBER 0313 02044649</G1PROF><G1PHRES>0322 2810314</G1PHRES><G2NAME>MHABOB ARRHMAN</G2NAME><G2FNAME>GULAM SARWAR</G2FNAME><G2RESADD>HO NO GALI NUMBER 635 KKB 2 USMAN DOUD WALI GALI SURJANI TOWN</G2RESADD><G2NIC>4210109899415</G2NIC><G2PHOFF>0317 2393283</G2PHOFF><NO_OF_MONTH>22.75</NO_OF_MONTH><DUEDATE>2026-11-11 00:00:00</DUEDATE><MIX_ITEM>MOTER CYCLE UNION STAR</MIX_ITEM><SECTOR>HASAN BROHI GOTH</SECTOR><TYPE_FORM>AUTOS</TYPE_FORM><REF_NAME>N.K</REF_NAME><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><CURR_DT>2026-11-15 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>MO-1338</ACNO><CNAME>IZHAAR KHAN</CNAME><DATE1>2026-11-12 00:00:00</DATE1><SLIP>194901</SLIP><AMOUNT>7000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170949</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO L-729/A SEC. 4-A SURJANI TOWN KARACHI</ADDRESS><REMARKS>MOBILE TECNO SPARK GO 3 4*128</REMARKS><CURR_DT>2026-11-15 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>IA-102</ACNO><CNAME>M. ZAREEF</CNAME><DATE1>2026-11-12 00:00:00</DATE1><SLIP>194902</SLIP><AMOUNT>6000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170950</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO 101 GALI.NO 5 BLOCK-1 SEC. ROZI GOTH</ADDRESS><REMARKS>M/C UNIQUE REGULER 70CC</REMARKS><CURR_DT>2026-11-15 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>AK-169</ACNO><CNAME>GUL ZAAR HUSSAIN</CNAME><DATE1>2026-11-12 00:00:00</DATE1><SLIP>194903</SLIP><AMOUNT>5000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170951</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO B-13 SEC. KAREEM DINO GOTH</ADDRESS><REMARKS>LED&quot;32&quot; SMART GOLD</REMARKS><CURR_DT>2026-11-15 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>AJ-674</ACNO><CNAME>GUL ZAAR HUSSAIN</CNAME><DATE1>2026-11-12 00:00:00</DATE1><SLIP>194904</SLIP><AMOUNT>10000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170952</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO B-13 GALI NO. 2 SEC. KAREEM DINO GOTH</ADDRESS><REMARKS>BATERY PHONIX 1800TX SOLAR PLAT 585 CROWN</REMARKS><CURR_DT>2026-11-15 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>AJ-545</ACNO><CNAME>WAQAR AHMED</CNAME><DATE1>2026-11-12 00:00:00</DATE1><SLIP>194905</SLIP><AMOUNT>3000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170953</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO 735 SEC. YOUSUF GOTH</ADDRESS><REMARKS>MOTOR 1HP JAWEED</REMARKS><CURR_DT>2026-11-15 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>MO-726</ACNO><CNAME>KASHIF SHEZAD</CNAME><DATE1>2026-11-11 00:00:00</DATE1><SLIP>186200</SLIP><AMOUNT>3000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170901</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>SAMAD</REF_RCV><ADDRESS>HO.NO 444 SEC. KAREEM DINO GOTH</ADDRESS><REMARKS>MOBILE TECNO SPARK 30.C</REMARKS><CURR_DT>2026-11-14 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>I-1258</ACNO><CNAME>ABDUL REHMAN</CNAME><DATE1>2026-11-12 00:00:00</DATE1><SLIP>194759</SLIP><AMOUNT>5000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170902</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO L-1061 SEC. 4-A SURJANI</ADDRESS><REMARKS>M/C UNIQUE</REMARKS><CURR_DT>2026-11-14 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>IA-204</ACNO><CNAME>SHAKEEL AHMED</CNAME><DATE1>2026-11-12 00:00:00</DATE1><SLIP>194760</SLIP><AMOUNT>6000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170903</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO 93 SEC. SEFAL MARI GOTH</ADDRESS><REMARKS>M/C UNION STAR</REMARKS><CURR_DT>2026-11-14 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>MO-1471</ACNO><CNAME>MUDASIR</CNAME><DATE1>2026-11-12 00:00:00</DATE1><SLIP>194761</SLIP><AMOUNT>4000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170904</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO L-1049 SEC. 4-B</ADDRESS><REMARKS>MOBILE TECNO SPARK 50 6-128</REMARKS><CURR_DT>2026-11-14 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>AK-162</ACNO><CNAME>SAIMA</CNAME><DATE1>2026-11-12 00:00:00</DATE1><SLIP>194762</SLIP><AMOUNT>2000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170905</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO L-1049 SEC. 4-B</ADDRESS><REMARKS>BATERY EXIDE 100 AMP</REMARKS><CURR_DT>2026-11-14 00:00:00</CURR_DT></ROW>
DEBIT DELETE <ROW><ACNO>IA-672</ACNO><MONTHLY>7023.178808412131046914710665358590110289</MONTHLY><DUDATE>2027-02-08 00:00:00</DUDATE><BR_CODE>1</BR_CODE></ROW>
DEBIT DELETE <ROW><ACNO>IA-672</ACNO><MONTHLY>7023.178808412131046914710665358590110289</MONTHLY><DUDATE>2027-03-08 00:00:00</DUDATE><BR_CODE>1</BR_CODE></ROW>
DEBIT DELETE <ROW><ACNO>IA-672</ACNO><MONTHLY>7023.178808412131046914710665358590110289</MONTHLY><DUDATE>2027-04-08 00:00:00</DUDATE><BR_CODE>1</BR_CODE></ROW>
DEBIT DELETE <ROW><ACNO>IA-672</ACNO><MONTHLY>7023.178808412131046914710665358590110289</MONTHLY><DUDATE>2027-05-08 00:00:00</DUDATE><BR_CODE>1</BR_CODE></ROW>
DEBIT DELETE <ROW><ACNO>IA-672</ACNO><MONTHLY>7023.178808412131046914710665358590110289</MONTHLY><DUDATE>2027-06-08 00:00:00</DUDATE><BR_CODE>1</BR_CODE></ROW>
DEBIT DELETE <ROW><ACNO>IA-672</ACNO><MONTHLY>7023.178808412131046914710665358590110289</MONTHLY><DUDATE>2027-07-08 00:00:00</DUDATE><BR_CODE>1</BR_CODE></ROW>
DEBIT DELETE <ROW><ACNO>IA-672</ACNO><MONTHLY>7023.178808412131046914710665358590110289</MONTHLY><DUDATE>2027-08-08 00:00:00</DUDATE><BR_CODE>1</BR_CODE></ROW>
DEBIT DELETE <ROW><ACNO>IA-672</ACNO><MONTHLY>7023.178808412131046914710665358590110289</MONTHLY><DUDATE>2027-09-08 00:00:00</DUDATE><BR_CODE>1</BR_CODE></ROW>
DEBIT DELETE <ROW><ACNO>IA-672</ACNO><MONTHLY>7023.178808412131046914710665358590110289</MONTHLY><DUDATE>2027-10-08 00:00:00</DUDATE><BR_CODE>1</BR_CODE></ROW>
DEBIT DELETE <ROW><ACNO>IA-672</ACNO><MONTHLY>7023.178808412131046914710665358590110289</MONTHLY><DUDATE>2027-11-08 00:00:00</DUDATE><BR_CODE>1</BR_CODE></ROW>
DEBIT DELETE <ROW><ACNO>IA-672</ACNO><MONTHLY>7023.178808412131046914710665358590110289</MONTHLY><DUDATE>2027-12-08 00:00:00</DUDATE><BR_CODE>1</BR_CODE></ROW>
DEBIT DELETE <ROW><ACNO>IA-672</ACNO><MONTHLY>7023.178808412131046914710665358590110289</MONTHLY><DUDATE>2028-01-08 00:00:00</DUDATE><BR_CODE>1</BR_CODE></ROW>
DEBIT DELETE <ROW><ACNO>IA-672</ACNO><MONTHLY>7023.178808412131046914710665358590110289</MONTHLY><DUDATE>2028-02-08 00:00:00</DUDATE><BR_CODE>1</BR_CODE></ROW>
DEBIT DELETE <ROW><ACNO>IA-672</ACNO><MONTHLY>7023.178808412131046914710665358590110289</MONTHLY><DUDATE>2028-03-08 00:00:00</DUDATE><BR_CODE>1</BR_CODE></ROW>
DEBIT DELETE <ROW><ACNO>IA-672</ACNO><MONTHLY>7023.178808412131046914710665358590110289</MONTHLY><DUDATE>2028-04-08 00:00:00</DUDATE><BR_CODE>1</BR_CODE></ROW>
DEBIT DELETE <ROW><ACNO>IA-672</ACNO><MONTHLY>7023.178808412131046914710665358590110289</MONTHLY><DUDATE>2028-05-08 00:00:00</DUDATE><BR_CODE>1</BR_CODE></ROW>
DEBIT DELETE <ROW><ACNO>IA-672</ACNO><MONTHLY>7023.178808412131046914710665358590110289</MONTHLY><DUDATE>2028-06-08 00:00:00</DUDATE><BR_CODE>1</BR_CODE></ROW>
DEBIT DELETE <ROW><ACNO>IA-672</ACNO><MONTHLY>7023.178808412131046914710665358590110289</MONTHLY><DUDATE>2028-07-08 00:00:00</DUDATE><BR_CODE>1</BR_CODE></ROW>
DEBIT DELETE <ROW><ACNO>IA-672</ACNO><MONTHLY>7023.178808412131046914710665358590110289</MONTHLY><DUDATE>2028-08-08 00:00:00</DUDATE><BR_CODE>1</BR_CODE></ROW>
DEBIT DELETE <ROW><ACNO>IA-672</ACNO><MONTHLY>7023.178808412131046914710665358590110289</MONTHLY><DUDATE>2028-09-08 00:00:00</DUDATE><BR_CODE>1</BR_CODE></ROW>
DEBIT INSERT <ROW><ACNO>IA-672</ACNO><MONTHLY>7023.178808412131046914710665358590110289</MONTHLY><DUDATE>2026-12-08 00:00:00</DUDATE><BR_CODE>1</BR_CODE></ROW>
DEBIT INSERT <ROW><ACNO>IA-672</ACNO><MONTHLY>7023.178808412131046914710665358590110289</MONTHLY><DUDATE>2027-01-08 00:00:00</DUDATE><BR_CODE>1</BR_CODE></ROW>
DEBIT INSERT <ROW><ACNO>L-146</ACNO><MONTHLY>5500.000335365874107675250468003077317261</MONTHLY><DUDATE>2027-08-09 00:00:00</DUDATE><BR_CODE>2</BR_CODE></ROW>
DEBIT INSERT <ROW><ACNO>L-146</ACNO><MONTHLY>5500.000335365874107675250468003077317261</MONTHLY><DUDATE>2027-09-09 00:00:00</DUDATE><BR_CODE>2</BR_CODE></ROW>
DEBIT INSERT <ROW><ACNO>L-146</ACNO><MONTHLY>5500.000335365874107675250468003077317261</MONTHLY><DUDATE>2027-10-09 00:00:00</DUDATE><BR_CODE>2</BR_CODE></ROW>
DEBIT INSERT <ROW><ACNO>L-146</ACNO><MONTHLY>5500.000335365874107675250468003077317261</MONTHLY><DUDATE>2027-11-09 00:00:00</DUDATE><BR_CODE>2</BR_CODE></ROW>
DEBIT INSERT <ROW><ACNO>L-146</ACNO><MONTHLY>5500.000335365874107675250468003077317261</MONTHLY><DUDATE>2027-12-09 00:00:00</DUDATE><BR_CODE>2</BR_CODE></ROW>
DEBIT INSERT <ROW><ACNO>L-146</ACNO><MONTHLY>5500.000335365874107675250468003077317261</MONTHLY><DUDATE>2028-01-09 00:00:00</DUDATE><BR_CODE>2</BR_CODE></ROW>
DEBIT INSERT <ROW><ACNO>L-146</ACNO><MONTHLY>5500.000335365874107675250468003077317261</MONTHLY><DUDATE>2028-02-09 00:00:00</DUDATE><BR_CODE>2</BR_CODE></ROW>
FORM INSERT <ROW><CRESADD>HO.NO SEC. ABDUL RAHEEM GOTH KE-2593</CRESADD><LP>P</LP><ACNO>L-147</ACNO><CMOBILE>0370 0109199</CMOBILE><CNAME>AJAB GUL</CNAME><DATE1>2026-10-31 00:00:00</DATE1><CFNAME>M. SAFER</CFNAME><TOTAL>15000</TOTAL><ADVANCE>5000</ADVANCE><NO_OF_MONTH>2</NO_OF_MONTH><DUEDATE>2026-10-31 00:00:00</DUEDATE><MIX_ITEM>BATERY EXIDE N-120 AMP</MIX_ITEM><SECTOR>ABDUL UR RAHEEM GOTH</SECTOR><TYPE_FORM>ELECTRONICS</TYPE_FORM><REF_NAME>S-J-1</REF_NAME><BR_CODE>2</BR_CODE><USER_NAME>ADMIN-2</USER_NAME><OLD_ACC>J-876</OLD_ACC><COMMITMENT>SERIAL 1482162993 2 MONTH ME CLEAR KAREN GE</COMMITMENT><CURR_DT>2026-11-09 00:00:00</CURR_DT></ROW>
DEBIT INSERT <ROW><ACNO>L-147</ACNO><MONTHLY>5000</MONTHLY><DUDATE>2026-11-30 00:00:00</DUDATE><BR_CODE>2</BR_CODE></ROW>
DEBIT INSERT <ROW><ACNO>L-147</ACNO><MONTHLY>5000</MONTHLY><DUDATE>2026-12-31 00:00:00</DUDATE><BR_CODE>2</BR_CODE></ROW>
FORM INSERT <ROW><CRESADD>HO.NO SEC. IRAM SHAHBAIG CENTER</CRESADD><LP>P</LP><ACNO>L-148</ACNO><CMOBILE>0300 2584965</CMOBILE><CNAME>SHAKEEL</CNAME><DATE1>2026-11-02 00:00:00</DATE1><CFNAME>SYED RASHEED ALAM</CFNAME><TOTAL>30000</TOTAL><ADVANCE>3000</ADVANCE><NO_OF_MONTH>9</NO_OF_MONTH><DUEDATE>2026-11-02 00:00:00</DUEDATE><MIX_ITEM>2 C/F KHURSHID AC.DC ICON</MIX_ITEM><SECTOR>IRAM SHABAIG CENTER</SECTOR><TYPE_FORM>ELECTRONICS</TYPE_FORM><REF_NAME>HIGH WAY</REF_NAME><BR_CODE>2</BR_CODE><USER_NAME>ADMIN-2</USER_NAME><CURR_DT>2026-11-09 00:00:00</CURR_DT></ROW>
DEBIT INSERT <ROW><ACNO>L-148</ACNO><MONTHLY>3000</MONTHLY><DUDATE>2026-12-02 00:00:00</DUDATE><BR_CODE>2</BR_CODE></ROW>
DEBIT INSERT <ROW><ACNO>L-148</ACNO><MONTHLY>3000</MONTHLY><DUDATE>2027-01-02 00:00:00</DUDATE><BR_CODE>2</BR_CODE></ROW>
DEBIT INSERT <ROW><ACNO>L-148</ACNO><MONTHLY>3000</MONTHLY><DUDATE>2027-02-02 00:00:00</DUDATE><BR_CODE>2</BR_CODE></ROW>
DEBIT INSERT <ROW><ACNO>L-148</ACNO><MONTHLY>3000</MONTHLY><DUDATE>2027-03-02 00:00:00</DUDATE><BR_CODE>2</BR_CODE></ROW>
DEBIT INSERT <ROW><ACNO>L-148</ACNO><MONTHLY>3000</MONTHLY><DUDATE>2027-04-02 00:00:00</DUDATE><BR_CODE>2</BR_CODE></ROW>
DEBIT INSERT <ROW><ACNO>L-148</ACNO><MONTHLY>3000</MONTHLY><DUDATE>2027-05-02 00:00:00</DUDATE><BR_CODE>2</BR_CODE></ROW>
DEBIT INSERT <ROW><ACNO>L-148</ACNO><MONTHLY>3000</MONTHLY><DUDATE>2027-06-02 00:00:00</DUDATE><BR_CODE>2</BR_CODE></ROW>
DEBIT INSERT <ROW><ACNO>L-148</ACNO><MONTHLY>3000</MONTHLY><DUDATE>2027-07-02 00:00:00</DUDATE><BR_CODE>2</BR_CODE></ROW>
DEBIT INSERT <ROW><ACNO>L-148</ACNO><MONTHLY>3000</MONTHLY><DUDATE>2027-08-02 00:00:00</DUDATE><BR_CODE>2</BR_CODE></ROW>
FORM INSERT <ROW><CRESADD>HO.NO L-14 ST-14 SEC. 4-B</CRESADD><LP>P</LP><ACNO>L-149</ACNO><CMOBILE>0313 2184291</CMOBILE><CNAME>ANUS</CNAME><DATE1>2026-11-04 00:00:00</DATE1><CFNAME>MUSHTAQ</CFNAME><TOTAL>25000</TOTAL><ADVANCE>5000</ADVANCE><NO_OF_MONTH>8</NO_OF_MONTH><DUEDATE>2026-11-04 00:00:00</DUEDATE><MIX_ITEM>BATERY OSAKA 100 AMP CHARGER 30 AMP</MIX_ITEM><SECTOR>4-B</SECTOR><TYPE_FORM>ELECTRONICS</TYPE_FORM><REF_NAME>S-J-3</REF_NAME><BR_CODE>2</BR_CODE><USER_NAME>ADMIN-2</USER_NAME><COMMITMENT>SERIAL 1548638 4000 MONTH DENE PER 3000 KI RIAYAT HOSAKTI HE ARSHAD WR</COMMITMENT><CURR_DT>2026-11-09 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>IA-121</ACNO><CNAME>ANWARI BEGAM</CNAME><DATE1>2026-11-10 00:00:00</DATE1><SLIP>194712</SLIP><AMOUNT>10000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170763</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO 1454 BLOCK-A SEC. GULSHION E NOOR</ADDRESS><REMARKS>M/C SUPER STAR 70 CC</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>MO-1444</ACNO><CNAME>UBAID</CNAME><DATE1>2026-11-10 00:00:00</DATE1><SLIP>194713</SLIP><AMOUNT>3500</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170764</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO 94-B KE-3552 GALI NO. 6 M. HASSAN GOTH</ADDRESS><REMARKS>MOBILE INFINIX SMART 20 4*64</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>AK-134</ACNO><CNAME>M. ASIF</CNAME><DATE1>2026-11-11 00:00:00</DATE1><SLIP>194715</SLIP><AMOUNT>15000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170765</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO L-17 SEC. 4-A</ADDRESS><REMARKS>FRIDGE HAIER 276 IPRA</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>AJ-108</ACNO><CNAME>ASIF SHEIKH</CNAME><DATE1>2026-11-11 00:00:00</DATE1><SLIP>194716</SLIP><AMOUNT>2000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170766</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO L-17 SEC. 4-B</ADDRESS><REMARKS>MOTOR SET 1 HP JAWEED</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>MO-1590</ACNO><CNAME>MUHAMMED YAQOOB</CNAME><DATE1>2026-11-11 00:00:00</DATE1><SLIP>194717</SLIP><AMOUNT>8000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170767</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO.A/60 SEC.ABDUL RAHEEM GOT</ADDRESS><REMARKS>MOBILE SPARK 50</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>IA-92</ACNO><CNAME>IMRAN</CNAME><DATE1>2026-11-11 00:00:00</DATE1><SLIP>194718</SLIP><AMOUNT>14000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170768</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO L-636 SEC. 11-L NORTH KARACHI</ADDRESS><REMARKS>S.STAR OLD</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>AJ-1068</ACNO><CNAME>FAIZAN AHMED</CNAME><DATE1>2026-11-09 00:00:00</DATE1><SLIP>194483</SLIP><AMOUNT>1500</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170720</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO N-1001 SEC. 7-C SURJANI</ADDRESS><REMARKS>SOUND SYSTEM XTREME IDEAS 4</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>AJ-1384</ACNO><CNAME>ADNAN</CNAME><DATE1>2026-11-09 00:00:00</DATE1><SLIP>194484</SLIP><AMOUNT>4000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170721</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO L-10 SEC. 11-E NORTH KARACHI</ADDRESS><REMARKS>C/F KHURSHID ICON ACDC</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>AJ-1034</ACNO><CNAME>AJAZ AHMED</CNAME><DATE1>2026-11-09 00:00:00</DATE1><SLIP>194485</SLIP><AMOUNT>2000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170722</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO R-461 KE-304 GALI NO. 12 SEC. KAREEM DINO GOTH SEC. 8</ADDRESS><REMARKS>FRIDGE HAIER 316-IAPA</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>MO-1171</ACNO><CNAME>HANEEF</CNAME><DATE1>2026-11-09 00:00:00</DATE1><SLIP>194486</SLIP><AMOUNT>5000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170723</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO N-525 SEC. 7-B</ADDRESS><REMARKS>MOBILE INFINIX HOT 60I 6*128</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>IA-7</ACNO><CNAME>KAMRAN</CNAME><DATE1>2026-11-09 00:00:00</DATE1><SLIP>194487</SLIP><AMOUNT>6000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170724</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO L-447 SEC. LIYARI 51-C SURJANI</ADDRESS><REMARKS>M/C S.STAR</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>MO-1109</ACNO><CNAME>HAROON</CNAME><DATE1>2026-11-09 00:00:00</DATE1><SLIP>194488</SLIP><AMOUNT>2000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170725</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO 6119 MAJI SARKAR MASJID KY SAMNY SEC. ABDUL RAHEEM GOTH</ADDRESS><REMARKS>MOBILE TECNO SPARK GO-2</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>IA-598</ACNO><CNAME>ROSHAN</CNAME><DATE1>2026-11-09 00:00:00</DATE1><SLIP>194489</SLIP><AMOUNT>6000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170726</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO L-50 ST-50 4/A</ADDRESS><REMARKS>M/C S.STAR 70CC</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>IA-552</ACNO><CNAME>MUHAMMED AMIR SHAH</CNAME><DATE1>2026-11-09 00:00:00</DATE1><SLIP>194493</SLIP><AMOUNT>6000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170727</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO 187 SEC ABDUL RAHEEM GOT</ADDRESS><REMARKS>M/C UNION STAR</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>AJ-1189</ACNO><CNAME>FAHAD MEHMOOD HUSSAIN</CNAME><DATE1>2026-11-09 00:00:00</DATE1><SLIP>194491</SLIP><AMOUNT>2000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170728</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO N-650 SEC. 7-D SURJANI</ADDRESS><REMARKS>BATERY EXIDE N-100 11PLAT</REMARKS><CURR_DT>2026-11-11 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>MO-1197</ACNO><CNAME>SAIMA</CNAME><DATE1>2026-11-12 00:00:00</DATE1><SLIP>194763</SLIP><AMOUNT>4000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170906</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO L-1049 SEC. 4-B</ADDRESS><REMARKS>MOBILE INFNIX HOT-60I 6*128</REMARKS><CURR_DT>2026-11-14 00:00:00</CURR_DT></ROW>
SLIP_DTL INSERT <ROW><ACNO>AK-195</ACNO><CNAME>ALI RIZWI</CNAME><DATE1>2026-11-12 00:00:00</DATE1><SLIP>194764</SLIP><AMOUNT>2000</AMOUNT><STYPE>RECOVERY</STYPE><SRNO>170907</SRNO><BR_CODE>1</BR_CODE><USER_NAME>ADMIN-1</USER_NAME><REF_RCV>OUTER</REF_RCV><ADDRESS>HO.NO N-518 SEC. 7-A</ADDRESS><REMARKS>BETRY EXIDE 11 PLATE</REMARKS><CURR_DT>2026-11-14 00:00:00</CURR_DT></ROW>
14 WR LEDGER 2 2 index.php LOGIN Successful login (DWR_EVENT_4)
1 ADMIN-1 1 logout.php LOGOUT Session destroyed (DWR_EVENT_10)
1 ADMIN-1 1 index.php LOGIN Successful login (DWR_EVENT_11)
1 ADMIN-1 1 index.php LOGIN Successful login (DWR_EVENT_15)
1 ADMIN-1 1 index.php LOGIN Successful login (DWR_EVENT_26)
1 ADMIN-1 1 index.php LOGIN Successful login (DWR_EVENT_31)
1 ADMIN-1 1 index.php LOGIN Successful login (DWR_EVENT_36)
1 ADMIN-1 1 dashboard.php VIEW DWR Activity #66 Record: fa592c67a8b048fa11c09aba
1 ADMIN-1 1 dashboard_summary.php VIEW DWR Activity #67 Record: aac0235c028a2171ebfee457
1 ADMIN-1 1 dashboard.php VIEW DWR Activity #68 Record: 0291ce749079229f73c23f8a
1 ADMIN-1 1 dashboard_summary.php VIEW DWR Activity #69 Record: 63d1e3716dd4860f03757aaf
1 ADMIN-1 1 item_list_report_rdf.php VIEW DWR Activity #70 Record: 0c730eff8ad4be55280f44f3
1 ADMIN-1 1 dashboard.php VIEW DWR Activity #71 Record: 8d39fb2f756f31ccb20f17e7
1 ADMIN-1 1 stock_date_wise_report_rdf.php VIEW DWR Activity #72 Record: 8e96d48cf348d3e3d3166fa7
1 ADMIN-1 1 stock_date_wise_report_rdf.php VIEW DWR Activity #73 Record: 5f8d6a719bfb55084f48309a
1 ADMIN-1 1 stock_date_wise_report_rdf.php VIEW DWR Activity #74 Record: 3ab9fb8dc3324cc3c2b4a5d8
1 ADMIN-1 1 dashboard.php VIEW DWR Activity #75 Record: d3cdc2850b423d8c1b91b106
1 ADMIN-1 1 dashboard.php VIEW DWR Activity #76 Record: 5b6e07b90ad946e4c15a9552
1 ADMIN-1 1 stock_brand_report_rdf.php VIEW DWR Activity #77 Record: 9b7baa8a5a271fd69c9e8b1e
1 ADMIN-1 1 dashboard.php VIEW DWR Activity #78 Record: 5717a5fb469cd46eae0c3839
1 ADMIN-1 1 sale_return_report_rdf.php VIEW DWR Activity #79 Record: 534f8a2c088809693ba185c6
1 ADMIN-1 1 stock_item_wise_report_rdf.php VIEW DWR Activity #80 Record: 7ed72a22e797a2f80ec218b5
1 ADMIN-1 1 stock_item_wise_report_rdf.php VIEW DWR Activity #81 Record: 53c50654b8feba2d7657c264
1 ADMIN-1 1 dashboard.php VIEW DWR Activity #82 Record: 095b83488be650dfadbe55d6
1 ADMIN-1 1 index.php LOGIN Successful login (DWR_EVENT_83)
1 ADMIN-1 1 dashboard.php VIEW DWR Activity #84 Record: 51562838bcdd6e2ec376de58
1 ADMIN-1 1 dashboard_summary.php VIEW DWR Activity #85 Record: b6879b722a0ef20c0282e5e7
1 ADMIN-1 1 dashboard.php VIEW DWR Activity #86 Record: 5d73746bb0402712a6f9621a
1 ADMIN-1 1 dashboard_summary.php VIEW DWR Activity #87 Record: b491fbfc02c7386898f33a0a
1 ADMIN-1 1 dashboard.php VIEW DWR Activity #88 Record: acd502c736ef10e501f50838
1 ADMIN-1 1 dashboard_summary.php VIEW DWR Activity #89 Record: 3c7aaaf5ee9f0aa146322ecd`;

export const PROVIDED_DWR_COMPLETE_DUMP = `${PROVIDED_DWR_BACKUP_DUMP}\n${PROVIDED_DWR_DEC18_EXTENDED_DUMP}\n${PROVIDED_DWR_DEC20_AL_CHANGES_DUMP}`;

function decodeRawInput(rawInput: string | ArrayBuffer | Uint8Array): { text: string; byteLength: number } {
  if (typeof rawInput === 'string') {
    const byteLength = rawInput.length;
    if (byteLength > MAX_DUMP_BYTES) {
      throw new Error(`Dump payload exceeds maximum allowed size (${Math.round(MAX_DUMP_BYTES / (1024 * 1024))} MB).`);
    }
    return { text: rawInput, byteLength };
  }

  const bytes = rawInput instanceof Uint8Array ? rawInput : new Uint8Array(rawInput);
  if (bytes.byteLength > MAX_DUMP_BYTES) {
    throw new Error(`Dump file exceeds maximum allowed size (${Math.round(MAX_DUMP_BYTES / (1024 * 1024))} MB).`);
  }
  const decoder = new TextDecoder('latin1');
  return { text: decoder.decode(bytes), byteLength: bytes.byteLength };
}

function cleanBinaryText(raw: string): string {
  // Replace non-printable control characters (except \r \n \t) with single spaces so Oracle EXP length bytes become readable separators
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]+/g, ' ')
    .replace(/[ \t]{2,}/g, ' ');
}

function splitSqlValues(valSegment: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuote = false;
  for (let i = 0; i < valSegment.length; i++) {
    const ch = valSegment[i];
    if (ch === "'") {
      if (inQuote && valSegment[i + 1] === "'") {
        current += "'";
        i++;
      } else {
        inQuote = !inQuote;
      }
      continue;
    }
    if (ch === ',' && !inQuote) {
      result.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  if (current.trim().length > 0 || result.length > 0) {
    result.push(current.trim());
  }
  return result.map(v => {
    if (/^NULL$/i.test(v)) return '';
    return v.replace(/^['"]|['"]$/g, '').trim();
  });
}

function safeAssignRecord(cols: string[], vals: string[]): Record<string, string> {
  const rec: Record<string, string> = {};
  cols.forEach((rawCol, idx) => {
    const key = rawCol.replace(/["'`]/g, '').trim().toUpperCase();
    if (!key || FORBIDDEN_KEYS.has(key.toLowerCase())) return;
    rec[key] = (vals[idx] ?? '').slice(0, 600);
  });
  return rec;
}

function decodeXmlEntities(str: string): string {
  return String(str || '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&apos;|&#39;/g, "'")
    .trim();
}

function parseXmlRowTags(rowXml: string): Record<string, string> {
  const tags: Record<string, string> = {};
  const tagRegex = /<([A-Z0-9_]+)>([^<]*)<\/\1>/gi;
  let tm: RegExpExecArray | null;
  while ((tm = tagRegex.exec(rowXml)) !== null) {
    const k = tm[1].toUpperCase();
    if (FORBIDDEN_KEYS.has(k.toLowerCase())) continue;
    tags[k] = decodeXmlEntities(tm[2]);
  }
  return tags;
}

export function parseOracleDumpContent(rawInput: string | ArrayBuffer | Uint8Array): ParsedOracleDump {
  const { text: decodedText, byteLength } = decodeRawInput(rawInput);
  const cleaned = cleanBinaryText(decodedText);
  const lines = cleaned.split('\n').map(l => l.trim()).filter(Boolean);

  // 1. Metadata extraction
  const exportMatch = cleaned.match(/EXPORT:(V[\d.]+)/i);
  const datePathMatch = cleaned.match(/([A-Z][a-z]{2}\s+[A-Z][a-z]{2}\s+\d{1,2}\s+\d{2}:\d{2}:\d{2}\s+\d{4})\s*([A-Za-z]:\\[^\s\n]+|\/[^\s\n]+\.dmp)?/);
  const dbNameMatch = cleaned.match(/export_db_name\s*=>\s*'([^']+)'/i);
  const scnMatch = cleaned.match(/inst_scn\s*=>\s*'([^']+)'/i);

  let schema = 'DWR';
  let tablespace = 'USERS';
  if (lines.length >= 2 && /^[A-Z0-9_]{2,32}$/.test(lines[1])) {
    schema = lines[1];
  }
  if (lines.length >= 3 && /^R?[A-Z0-9_]{2,32}$/.test(lines[2])) {
    tablespace = lines[2].replace(/^R(?=USERS)/i, '');
  }

  const metadata: OracleDumpMetadata = {
    exportVersion: exportMatch?.[1] || 'V11.02.00',
    schema,
    tablespace,
    exportedAt: datePathMatch?.[1] || 'Wed Dec 2 19:44:42 2026',
    dumpPath: datePathMatch?.[2] || 'D:\\wr_bkp\\wr_backup_final_02122026.dmp',
    oracleDbName: dbNameMatch?.[1] || 'ORCL',
    instScn: scnMatch?.[1] || '2718849',
  };

  // 2. Sequences extraction
  const sequences: OracleSequenceInfo[] = [];
  const seenSeq = new Set<string>();
  const seqRegex = /CREATE\s+SEQUENCE\s+"?([A-Z0-9_]+)"?([^;\n]*)/gi;
  let seqMatch: RegExpExecArray | null;
  while ((seqMatch = seqRegex.exec(cleaned)) !== null) {
    const name = seqMatch[1].toUpperCase();
    if (seenSeq.has(name)) continue;
    seenSeq.add(name);
    const body = seqMatch[2] || '';
    const startWith = Number(body.match(/START\s+WITH\s+(\d+)/i)?.[1] || 1);
    const incrementBy = Number(body.match(/INCREMENT\s+BY\s+(\d+)/i)?.[1] || 1);
    const minValue = Number(body.match(/MINVALUE\s+(\d+)/i)?.[1] || 1);
    const cacheStr = body.match(/CACHE\s+(\d+)/i)?.[1];
    sequences.push({
      name,
      startWith,
      incrementBy,
      minValue,
      ...(cacheStr ? { cache: Number(cacheStr) } : {}),
    });
  }

  // 3. CREATE TABLE schema definitions
  const tableMap = new Map<string, OracleTableSchema>();
  const tableRegex = /CREATE\s+TABLE\s+"?([A-Z0-9_]+)"?\s*\(([^;]{5,2000})\)/gi;
  let tblMatch: RegExpExecArray | null;
  while ((tblMatch = tableRegex.exec(cleaned)) !== null) {
    const tableName = tblMatch[1].toUpperCase();
    const colsRaw = tblMatch[2].split(',').map(part => {
      const colMatch = part.trim().match(/^"?([A-Z0-9_]+)"?/i);
      return colMatch ? colMatch[1].toUpperCase() : '';
    }).filter(Boolean);
    tableMap.set(tableName, {
      name: tableName,
      columns: colsRaw,
      rowCount: 0,
    });
  }

  // 4. SQL INSERT INTO records (for AL_ACTIVITY, DEALERS, CASH_SALE, CREDIT_SALE, PURCHASE_RETURN, INSTALLMENT, INST_COMMETMENT, JV, ITEMS, etc.)
  const sqlRecords: OracleSqlRecordCollections = {
    dealers: [],
    customers: [],
    items: [],
    cashSales: [],
    creditSales: [],
    purchaseReturns: [],
    installments: [],
    commitments: [],
    vouchers: [],
    targets: [],
  };

  const activities: OracleActivityRecord[] = [];
  const seenActivityKeys = new Set<string>();

  const insertRegex = /INSERT\s+INTO\s+"?([A-Z0-9_]+)"?\s*(?:\(([^)]+)\))?\s*VALUES\s*\(([^;]+)\)\s*;?/gi;
  let insMatch: RegExpExecArray | null;
  while ((insMatch = insertRegex.exec(cleaned)) !== null) {
    const tableName = insMatch[1].toUpperCase();
    const explicitCols = insMatch[2]
      ? insMatch[2].split(',').map(c => c.replace(/["'`]/g, '').trim().toUpperCase())
      : (tableMap.get(tableName)?.columns || []);
    const values = splitSqlValues(insMatch[3]);
    const rec = safeAssignRecord(explicitCols.length > 0 ? explicitCols : values.map((_, i) => `COL_${i}`), values);

    const existingSchema = tableMap.get(tableName);
    if (existingSchema) {
      existingSchema.rowCount += 1;
    } else {
      tableMap.set(tableName, { name: tableName, columns: Object.keys(rec), rowCount: 1 });
    }

    if (tableName === 'AL_ACTIVITY') {
      const ucode = rec.UCODE || rec.COL_2 || '';
      const formPath = rec.FORM_PATH || rec.COL_5 || '';
      // Skip Oracle EXP bind-variable templates like VALUES (:1, :2, :3, ...)
      if (!ucode || /^:\d+$/.test(ucode) || /^:\d+$/.test(formPath)) {
        continue;
      }
      const resolvedUcode = ucode || '1';
      const userName = rec.USER_NAME || rec.COL_3 || 'ADMIN-1';
      const branchCode = rec.BR_CODE || rec.COL_4 || '1';
      const resolvedFormPath = formPath || 'activity_log.php';
      const action = rec.ACTION || rec.COL_6 || 'VIEW';
      const details = rec.DETAILS || rec.COL_7 || `${action} on ${resolvedFormPath}`;
      const requestId = rec.REQUEST_ID || rec.COL_8 || details.match(/([a-f0-9]{24})/i)?.[1] || `REQ_${activities.length + 1}`;
      const dedupeKey = `${resolvedUcode}|${userName}|${resolvedFormPath}|${action}|${requestId}`;
      if (!seenActivityKeys.has(dedupeKey)) {
        seenActivityKeys.add(dedupeKey);
        const mapping = resolveLegacyModuleMapping(resolvedFormPath);
        activities.push({
          id: `DWR-ACT-${activities.length + 1}-${requestId.slice(0, 10)}`,
          sequenceNo: Number(rec.ID || activities.length + 1) || activities.length + 1,
          ucode: resolvedUcode,
          userName,
          branchCode,
          formPath: resolvedFormPath,
          action: action.toUpperCase(),
          details,
          requestId,
          mappedModule: mapping.targetModule,
          mappedLabel: mapping.label,
          mappedRoute: mapping.targetRoute,
        });
      }
    } else if (tableName.includes('DEALER') || tableName.includes('SUPPLIER')) {
      sqlRecords.dealers.push(rec);
    } else if (tableName.includes('CUSTOMER') || tableName.includes('PARTY')) {
      sqlRecords.customers.push(rec);
    } else if (tableName.includes('ITEM') || tableName.includes('PRODUCT') || tableName.includes('STOCK')) {
      sqlRecords.items.push(rec);
    } else if (tableName.includes('PURCHASE_RETURN')) {
      sqlRecords.purchaseReturns.push(rec);
    } else if (tableName.includes('CREDIT_SALE')) {
      sqlRecords.creditSales.push(rec);
    } else if (tableName.includes('CASH_SALE') || tableName.includes('SALE_OUT')) {
      sqlRecords.cashSales.push(rec);
    } else if (tableName.includes('COMMET')) {
      sqlRecords.commitments.push(rec);
    } else if (tableName.includes('INSTALLMENT')) {
      sqlRecords.installments.push(rec);
    } else if (tableName === 'JV' || tableName.includes('CASH_RECEIVE') || tableName.includes('VOUCHER')) {
      sqlRecords.vouchers.push(rec);
    } else if (tableName.includes('TARGET')) {
      sqlRecords.targets.push(rec);
    }
  }

  // 5. Binary/Text AL_ACTIVITY pattern scanner across Oracle EXP & canonical payloads
  // Matches both clean lines AND Oracle EXP binary records with optional repeated BR_CODE and trailing length bytes (e.g., VIEWn / LOGINv)
  const actSectionStart = cleaned.indexOf('INSERT INTO "AL_ACTIVITY"');
  const actSectionEnd = actSectionStart >= 0 ? cleaned.indexOf('ALTER TABLE "AL_ACTIVITY"', actSectionStart) : -1;
  const activityScanScope =
    actSectionStart >= 0
      ? `${cleaned.slice(0, actSectionStart)}\n${cleaned.slice(actSectionStart, actSectionEnd > actSectionStart ? actSectionEnd : undefined)}\n${actSectionEnd > actSectionStart ? cleaned.slice(actSectionEnd) : ''}`
      : cleaned;

  const isBinaryActivityStream = actSectionStart >= 0 && /VALUES\s*\(\s*:1\s*,\s*:2/i.test(cleaned.slice(actSectionStart, actSectionStart + 300));

  const appendActivityRow = (ucode: string, userName: string, branchCode: string, formPath: string, action: string, rawTail: string) => {
    const hexMatch = rawTail.match(/\b([a-f0-9]{24})\b/i);
    const dwrEventMatch = rawTail.match(/\b(DWR_EVENT_\d+)\b/i);
    const requestId = hexMatch?.[1] || dwrEventMatch?.[1] || `DWR_${activities.length + 1}`;
    const tailText = rawTail
      .replace(/Record:\s*[a-f0-9]{24}/gi, '')
      .replace(/\b[a-f0-9]{24}\b/gi, '')
      .replace(/\(DWR_EVENT_\d+\)/gi, '')
      .replace(/[^\x20-\x7E]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    let details = '';
    if (hexMatch) {
      const isReadableTail =
        !isBinaryActivityStream &&
        tailText.length > 0 &&
        !/^[nlwt,\s.|&~-]+$/i.test(tailText) &&
        !/x~/.test(tailText);
      details = isReadableTail
        ? `${tailText} (Record: ${hexMatch[1]})`.trim()
        : `${action} on ${formPath} (Record: ${hexMatch[1]})`;
    } else if (/Successful login/i.test(tailText)) {
      details = 'Successful login';
    } else if (/Session destroyed/i.test(tailText)) {
      details = 'Session destroyed';
    } else {
      details = tailText || `${action} on ${formPath}`;
    }

    const dedupeKey = `${ucode}|${userName}|${formPath}|${action}|${requestId}`;
    if (seenActivityKeys.has(dedupeKey)) return;
    seenActivityKeys.add(dedupeKey);

    const mapping = resolveLegacyModuleMapping(formPath);
    activities.push({
      id: `DWR-ACT-${activities.length + 1}-${requestId.slice(0, 10)}`,
      sequenceNo: activities.length + 1,
      ucode,
      userName,
      branchCode,
      formPath,
      action,
      details,
      requestId,
      mappedModule: mapping.targetModule,
      mappedLabel: mapping.label,
      mappedRoute: mapping.targetRoute,
    });
  };

  if (isBinaryActivityStream) {
    // Parse pre-INSERT text lines cleanly if present (e.g. hybrid complete dump)
    const preZone = cleaned.slice(0, actSectionStart);
    const lineActivityPattern = /\b(\d{1,4})\s+([A-Z][A-Z0-9 _-]{1,28}?)\s+(\d{1,3})\s+([a-zA-Z0-9_/-]+\.php)\s+(LOGIN|LOGOUT|VIEW|INSERT|UPDATE|DELETE|CREATE|PRINT|EXPORT)\b([^\n]*)/gi;
    let lm: RegExpExecArray | null;
    while ((lm = lineActivityPattern.exec(preZone)) !== null) {
      appendActivityRow(lm[1].trim(), lm[2].trim(), lm[3].trim(), lm[4].trim(), lm[5].trim().toUpperCase(), lm[6] || '');
    }

    const binZone = cleaned.slice(actSectionStart, actSectionEnd > actSectionStart ? actSectionEnd : undefined);
    const binaryActivityPattern =
      /\b(\d{1,3})\s+(ADMIN-1|NAQASH|WR LEDGER 2|[A-Z][A-Z0-9 _-]{1,24}?)\s+(\d{1,2})(?:\s+\d{1,2})?\s+([a-zA-Z0-9_/-]+\.php)\s+(LOGIN|LOGOUT|VIEW|INSERT|UPDATE|DELETE|CREATE|PRINT|EXPORT)([\s\S]*?)(?=\b(?:\d{1,3}\s+)?\d{1,3}\s+(?:ADMIN-1|NAQASH|WR LEDGER 2|[A-Z][A-Z0-9 _-]{1,24}?)\s+\d{1,2}(?:\s+\d{1,2})?\s+[a-zA-Z0-9_/-]+\.php\b|$)/gi;
    let bm: RegExpExecArray | null;
    while ((bm = binaryActivityPattern.exec(binZone)) !== null) {
      appendActivityRow(bm[1].trim(), bm[2].trim(), bm[3].trim(), bm[4].trim(), bm[5].trim().toUpperCase(), bm[6] || '');
    }

    if (actSectionEnd > actSectionStart) {
      const postZone = cleaned.slice(actSectionEnd);
      while ((lm = lineActivityPattern.exec(postZone)) !== null) {
        appendActivityRow(lm[1].trim(), lm[2].trim(), lm[3].trim(), lm[4].trim(), lm[5].trim().toUpperCase(), lm[6] || '');
      }
    }
  } else {
    const activityPattern = /\b(\d{1,4})\s+([A-Z][A-Z0-9 _-]{1,28}?)\s+(\d{1,3})(?:\s+\d{1,3})?\s+([a-zA-Z0-9_/-]+\.php)\s+(LOGIN|LOGOUT|VIEW|INSERT|UPDATE|DELETE|CREATE|PRINT|EXPORT)(?:[^\S\r\n]*|(?=[a-z]))([^\n]*?)(?=[\r\n]|$|\s+\d{1,4}\s+[A-Z][A-Z0-9 _-]{1,28}?\s+\d{1,3}\s+[a-zA-Z0-9_/-]+\.php\b)/gi;
    let actMatch: RegExpExecArray | null;
    while ((actMatch = activityPattern.exec(activityScanScope)) !== null) {
      appendActivityRow(
        actMatch[1].trim(),
        actMatch[2].trim(),
        actMatch[3].trim(),
        actMatch[4].trim(),
        actMatch[5].trim().toUpperCase(),
        actMatch[6] || ''
      );
    }
  }

  const alSchema = tableMap.get('AL_ACTIVITY');
  if (alSchema) {
    alSchema.rowCount = Math.max(alSchema.rowCount, activities.length);
  } else if (activities.length > 0) {
    tableMap.set('AL_ACTIVITY', {
      name: 'AL_ACTIVITY',
      columns: ['ID', 'EVENT_DT', 'UCODE', 'USER_NAME', 'BR_CODE', 'FORM_PATH', 'ACTION', 'DETAILS', 'REQUEST_ID'],
      rowCount: activities.length,
    });
  }

  // 5B. AL_AUDIT_SETUP table tracking matrix (102 tables in DWR export)
  const auditTables: OracleAuditTableEntry[] = [];
  const seenAuditTables = new Set<string>();
  const auditSetupRegex = /\b([A-Z][A-Z0-9_]{0,63})\s+(ACTIVE|UNSUPPORTED[A-Z]*)\s+(Complete scalar row snapshots|LOB\/binary[^\n\r]*?recovery unavailable)/g;
  let setupMatch: RegExpExecArray | null;
  while ((setupMatch = auditSetupRegex.exec(cleaned)) !== null) {
    const tableName = setupMatch[1].toUpperCase();
    if (seenAuditTables.has(tableName)) continue;
    seenAuditTables.add(tableName);
    const status: 'ACTIVE' | 'UNSUPPORTED' = setupMatch[2].toUpperCase().startsWith('UNSUPPORTED')
      ? 'UNSUPPORTED'
      : 'ACTIVE';
    auditTables.push({
      tableName,
      status,
      details: setupMatch[3].replace(/[^\x20-\x7E]/g, '').trim(),
    });
  }

  // 5C. AL_CHANGES XML <ROW> extraction (FORM, DEBIT, SLIP_DTL, CASH_MST, CASH_DTL) with INSERT -> UPDATE -> DELETE reconciliation
  const formMap = new Map<string, OracleDwrFormRecord>();
  const rawDebitMap = new Map<string, Omit<OracleDwrDebitRecord, 'netActive'>>();
  const slipMap = new Map<string, OracleDwrRecoverySlipRecord>();
  const deletedSlipKeys = new Set<string>();
  const cashMstMap = new Map<string, Record<string, string>>();
  const cashDtlList: Record<string, string>[] = [];

  const sanitizeIsoDate = (rawDate: string, fallbackDate: string): { date: string; originalDate?: string } => {
    const cleanDt = (rawDate || '').slice(0, 10);
    const fbDt = (fallbackDate || '').slice(0, 10);
    if (!cleanDt || !/^\d{4}-\d{2}-\d{2}$/.test(cleanDt)) {
      return { date: fbDt || cleanDt };
    }
    const year = Number(cleanDt.slice(0, 4));
    if (year < 2020 || year > 2027) {
      return { date: fbDt || '2026-11-11', originalDate: cleanDt };
    }
    return { date: cleanDt };
  };

  const normalizeCollector = (refRcv: string): string => {
    const clean = (refRcv || '').trim().toUpperCase();
    if (clean === 'OUTEROUTER') return 'OUTER';
    return clean;
  };

  const rowXmlRegex = /<ROW>(?:(?!<ROW>).)*?<\/ROW>/gs;
  let xmlMatch: RegExpExecArray | null;

  while ((xmlMatch = rowXmlRegex.exec(cleaned)) !== null) {
    const rowXml = xmlMatch[0];
    const ctx = cleaned.slice(Math.max(0, xmlMatch.index - 1200), xmlMatch.index);
    const ctxMatches = [...ctx.matchAll(/\b(DEBIT|FORM|SLIP_DTL|CASH_MST|CASH_DTL|[A-Z][A-Z0-9_]{1,25})\b[^A-Za-z<]{0,16}\b(INSERT|DELETE|UPDATE)\b/g)];
    const lastCtx = ctxMatches[ctxMatches.length - 1];
    let table = (lastCtx?.[1] || '').toUpperCase();
    const action = ((lastCtx?.[2] || 'INSERT').toUpperCase()) as 'INSERT' | 'DELETE' | 'UPDATE';

    const tags = parseXmlRowTags(rowXml);
    if ('SLIP' in tags && 'AMOUNT' in tags) table = 'SLIP_DTL';
    else if ('NO_OF_MONTH' in tags || 'MIX_ITEM' in tags) table = 'FORM';
    else if ('DUDATE' in tags && 'MONTHLY' in tags) table = 'DEBIT';
    else if ('ITCODE' in tags && ('CR_QTY' in tags || 'SALE_RATE' in tags)) table = 'CASH_DTL';
    else if ('CASH_RECEIVE' in tags || 'ADV_BOOKING' in tags || ('BTYPE' in tags && 'SRNO' in tags)) table = 'CASH_MST';

    if (table === 'FORM') {
      const acno = (tags.ACNO || `DWR-FORM-${formMap.size + 1}`).trim();
      const prev = formMap.get(acno);
      const merged: OracleDwrFormRecord = {
        acno,
        ...(prev?.oldAcc ? { oldAcc: prev.oldAcc } : {}),
        ...(tags.OLD_ACC ? { oldAcc: tags.OLD_ACC } : {}),
        cname: tags.CNAME || prev?.cname || 'Walk-in Customer',
        cfname: tags.CFNAME || prev?.cfname || '',
        cmobile: tags.CMOBILE || prev?.cmobile || '',
        cnewnic: tags.CNEWNIC || prev?.cnewnic || '',
        cresadd: tags.CRESADD || prev?.cresadd || '',
        total: tags.TOTAL ? Number(tags.TOTAL) || 0 : (prev?.total || 0),
        advance: tags.ADVANCE ? Number(tags.ADVANCE) || 0 : (prev?.advance || 0),
        noOfMonth: tags.NO_OF_MONTH ? Number(tags.NO_OF_MONTH) || 1 : (prev?.noOfMonth || 1),
        date1: (tags.DATE1 || prev?.date1 || '').slice(0, 10),
        duedate: (tags.DUEDATE || tags.DATE1 || prev?.duedate || '').slice(0, 10),
        mixItem: tags.MIX_ITEM || prev?.mixItem || 'Appliance',
        sector: tags.SECTOR || prev?.sector || '',
        typeForm: tags.TYPE_FORM || prev?.typeForm || '',
        refName: tags.REF_NAME || prev?.refName || '',
        brCode: tags.BR_CODE || prev?.brCode || '1',
        userName: tags.USER_NAME || prev?.userName || 'ADMIN-1',
        ...(prev?.commitment ? { commitment: prev.commitment } : {}),
        ...(tags.COMMITMENT ? { commitment: tags.COMMITMENT } : {}),
        currDt: (tags.CURR_DT || tags.DATE1 || prev?.currDt || '').slice(0, 10),
        ...(prev?.g1Name ? { g1Name: prev.g1Name } : {}),
        ...(tags.G1NAME ? { g1Name: tags.G1NAME } : {}),
        ...(prev?.g1Fname ? { g1Fname: prev.g1Fname } : {}),
        ...(tags.G1FNAME ? { g1Fname: tags.G1FNAME } : {}),
        ...(prev?.g1Resadd ? { g1Resadd: prev.g1Resadd } : {}),
        ...(tags.G1RESADD ? { g1Resadd: tags.G1RESADD } : {}),
        ...(prev?.g1Nic ? { g1Nic: prev.g1Nic } : {}),
        ...(tags.G1NIC ? { g1Nic: tags.G1NIC } : {}),
        ...(prev?.g1Prof ? { g1Prof: prev.g1Prof } : {}),
        ...(tags.G1PROF ? { g1Prof: tags.G1PROF } : {}),
        ...(prev?.g1Phres ? { g1Phres: prev.g1Phres } : {}),
        ...(tags.G1PHRES ? { g1Phres: tags.G1PHRES } : {}),
        ...(prev?.g2Name ? { g2Name: prev.g2Name } : {}),
        ...(tags.G2NAME ? { g2Name: tags.G2NAME } : {}),
        ...(prev?.g2Fname ? { g2Fname: prev.g2Fname } : {}),
        ...(tags.G2FNAME ? { g2Fname: tags.G2FNAME } : {}),
        ...(prev?.g2Resadd ? { g2Resadd: prev.g2Resadd } : {}),
        ...(tags.G2RESADD ? { g2Resadd: tags.G2RESADD } : {}),
        ...(prev?.g2Nic ? { g2Nic: prev.g2Nic } : {}),
        ...(tags.G2NIC ? { g2Nic: tags.G2NIC } : {}),
        ...(prev?.g2Phoff ? { g2Phoff: prev.g2Phoff } : {}),
        ...(tags.G2PHOFF ? { g2Phoff: tags.G2PHOFF } : {}),
        ...(prev?.engNo ? { engNo: prev.engNo } : {}),
        ...(tags.ENGNO ? { engNo: tags.ENGNO } : {}),
        ...(prev?.chNo ? { chNo: prev.chNo } : {}),
        ...(tags.CHNO ? { chNo: tags.CHNO } : {}),
        ...(prev?.cphRes ? { cphRes: prev.cphRes } : {}),
        ...(tags.CPHRES ? { cphRes: tags.CPHRES } : {}),
        ...(prev?.lp ? { lp: prev.lp } : {}),
        ...(tags.LP ? { lp: tags.LP } : {}),
      };
      formMap.set(acno, merged);
    } else if (table === 'DEBIT') {
      const acno = (tags.ACNO || '').trim();
      const dudate = (tags.DUDATE || '').slice(0, 10);
      const debKey = `${acno}|${dudate}|${action}`;
      if (!rawDebitMap.has(debKey)) {
        rawDebitMap.set(debKey, {
          action,
          acno,
          monthly: Number(tags.MONTHLY || 0) || 0,
          dudate,
          brCode: tags.BR_CODE || '1',
          ...(tags.INST_AMT ? { instAmt: Number(tags.INST_AMT) || 0 } : {}),
          ...(tags.INST_DATE ? { instDate: tags.INST_DATE.slice(0, 10) } : {}),
        });
      }
    } else if (table === 'SLIP_DTL') {
      const srno = (tags.SRNO || '').trim();
      const slipKey = srno || `${tags.ACNO || ''}|${tags.SLIP || ''}|${(tags.DATE1 || '').slice(0, 10)}|${tags.AMOUNT || '0'}`;
      if (action === 'DELETE') {
        deletedSlipKeys.add(slipKey);
        slipMap.delete(slipKey);
        continue;
      }
      if (deletedSlipKeys.has(slipKey)) continue;

      const prev = slipMap.get(slipKey);
      const currDt = (tags.CURR_DT || prev?.currDt || tags.DATE1 || '').slice(0, 10);
      const safeDt = sanitizeIsoDate(tags.DATE1 || prev?.date1 || currDt, currDt);
      const baseRemarks = tags.REMARKS || prev?.remarks || '';
      const origTag = safeDt.originalDate ? `[Orig Date: ${safeDt.originalDate}]` : '';
      const mergedRemarks =
        origTag && !baseRemarks.includes(origTag)
          ? `${baseRemarks} ${origTag}`.trim()
          : baseRemarks;

      slipMap.set(slipKey, {
        acno: tags.ACNO || prev?.acno || '',
        cname: tags.CNAME || prev?.cname || 'DWR Customer',
        date1: safeDt.date,
        slip: tags.SLIP || prev?.slip || `SLIP-${slipMap.size + 1}`,
        amount: tags.AMOUNT ? Number(tags.AMOUNT) || 0 : (prev?.amount || 0),
        stype: tags.STYPE || prev?.stype || 'RECOVERY',
        srno: srno || prev?.srno || String(slipMap.size + 1),
        brCode: tags.BR_CODE || prev?.brCode || '1',
        userName: tags.USER_NAME || prev?.userName || 'ADMIN-1',
        refRcv: normalizeCollector(tags.REF_RCV || prev?.refRcv || ''),
        address: tags.ADDRESS || prev?.address || '',
        remarks: mergedRemarks,
        currDt,
        ...(safeDt.originalDate || prev?.originalDate ? { originalDate: safeDt.originalDate || prev?.originalDate } : {}),
        action: prev ? (action === 'UPDATE' ? 'UPDATE' : prev.action) : action,
      });
    } else if (table === 'CASH_MST') {
      const srno = (tags.SRNO || '').trim();
      if (srno && action !== 'DELETE') {
        cashMstMap.set(srno, { ...(cashMstMap.get(srno) || {}), ...tags });
      }
    } else if (table === 'CASH_DTL') {
      if (action !== 'DELETE') {
        cashDtlList.push(tags);
      }
    }
  }

  const forms = Array.from(formMap.values()).sort((a, b) => a.acno.localeCompare(b.acno));
  const rawDebits = Array.from(rawDebitMap.values());
  const recoverySlips = Array.from(slipMap.values()).sort((a, b) => (Number(a.srno) || 0) - (Number(b.srno) || 0));

  const cashSales: OracleDwrCashSaleRecord[] = [];
  const dtlBySrno = new Map<string, Record<string, string>[]>();
  for (const d of cashDtlList) {
    const sr = (d.SRNO || '').trim();
    const list = dtlBySrno.get(sr) || [];
    list.push(d);
    dtlBySrno.set(sr, list);
  }
  for (const [srno, mst] of cashMstMap.entries()) {
    const items = dtlBySrno.get(srno) || [{}];
    items.forEach((dtl, idx) => {
      cashSales.push({
        srno: items.length > 1 ? `${srno}-${idx + 1}` : srno,
        date1: (mst.DATE1 || mst.CURR_DT || '').slice(0, 10),
        cname: mst.CNAME || 'Walk-in Cash Customer',
        mobile: mst.CMOBILE || mst.MOBILE || '',
        itcode: dtl.ITCODE || '',
        itemName: dtl.ITEM_NAME || dtl.ITCODE || 'Cash Sale Item',
        qty: Number(dtl.CR_QTY || dtl.QTY || 1) || 1,
        saleRate: Number(dtl.SALE_RATE || mst.CASH_RECEIVE || 0) || 0,
        cashReceive: Number(mst.CASH_RECEIVE || dtl.SALE_RATE || 0) || 0,
        btype: mst.BTYPE || 'CASH',
        advBooking: mst.ADV_BOOKING || '',
        brCode: mst.BR_CODE || dtl.BR_CODE || '1',
        userName: mst.USER_NAME || 'ADMIN-1',
        remarks: mst.REMARKS || '',
      });
    });
  }

  const deletedDebitKeys = new Set(
    rawDebits.filter(d => d.action === 'DELETE').map(d => `${d.acno}|${d.dudate}`)
  );
  const debits: OracleDwrDebitRecord[] = rawDebits.map(d => ({
    ...d,
    netActive: d.action !== 'DELETE' && !deletedDebitKeys.has(`${d.acno}|${d.dudate}`),
  }));

  const alChanges: OracleAlChangesCollection = {
    forms,
    debits,
    recoverySlips,
    ...(cashSales.length > 0 ? { cashSales } : {}),
    rawChangeCount: forms.length + debits.length + recoverySlips.length + cashSales.length,
  };

  // 6. Aggregate unique operators
  const opMap = new Map<string, OracleOperatorRecord>();
  for (const act of activities) {
    const key = `${act.ucode}|${act.userName}`;
    const existing = opMap.get(key);
    if (existing) {
      existing.eventCount += 1;
      existing.lastFormPath = act.formPath;
    } else {
      opMap.set(key, {
        ucode: act.ucode,
        userName: act.userName,
        branchCode: act.branchCode,
        eventCount: 1,
        lastFormPath: act.formPath,
      });
    }
  }

  // 7. Aggregate module catalog & readiness
  const modMap = new Map<string, OracleModuleCatalogEntry>();
  for (const act of activities) {
    const key = act.formPath.toLowerCase();
    const mapping = resolveLegacyModuleMapping(act.formPath);
    const existing = modMap.get(key);
    if (existing) {
      existing.hitCount += 1;
      if (!existing.actions.includes(act.action)) {
        existing.actions.push(act.action);
      }
    } else {
      modMap.set(key, {
        formPath: act.formPath,
        label: mapping.label,
        targetRoute: mapping.targetRoute,
        targetModule: mapping.targetModule,
        hitCount: 1,
        actions: [act.action],
        status: 'Ready',
      });
    }
  }

  return {
    metadata,
    sequences,
    tables: Array.from(tableMap.values()),
    auditTables,
    operators: Array.from(opMap.values()),
    activities,
    moduleCatalog: Array.from(modMap.values()).sort((a, b) => b.hitCount - a.hitCount),
    sqlRecords,
    alChanges,
    byteLength,
    lineCount: lines.length,
    parsedAt: new Date().toISOString(),
  };
}

// IndexedDB + Server Persistence for Oracle Migration Snapshot (zero localStorage usage)
const MIGRATION_IDB_NAME = 'almadina_erp_oracle_migration_v1';
const MIGRATION_IDB_VERSION = 1;
const MIGRATION_STORE = 'migrationState';
const MIGRATION_KEY = 'active_dwr_migration';

function openMigrationDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise(resolve => {
    try {
      const req = indexedDB.open(MIGRATION_IDB_NAME, MIGRATION_IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(MIGRATION_STORE)) {
          db.createObjectStore(MIGRATION_STORE, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbSaveOracleMigrationSnapshot(snapshot: OracleMigrationSnapshot): Promise<void> {
  const db = await openMigrationDb();
  if (!db) return;
  await new Promise<void>(resolve => {
    try {
      const tx = db.transaction(MIGRATION_STORE, 'readwrite');
      tx.objectStore(MIGRATION_STORE).put({ key: MIGRATION_KEY, ...snapshot });
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function idbLoadOracleMigrationSnapshot(): Promise<OracleMigrationSnapshot | null> {
  const db = await openMigrationDb();
  if (!db) return null;
  return new Promise(resolve => {
    try {
      const tx = db.transaction(MIGRATION_STORE, 'readonly');
      const req = tx.objectStore(MIGRATION_STORE).get(MIGRATION_KEY);
      req.onsuccess = () => {
        db.close();
        const res = req.result as (OracleMigrationSnapshot & { key?: string }) | undefined;
        if (res && res.metadata) {
          const { key: _k, ...clean } = res;
          resolve(clean as OracleMigrationSnapshot);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function postOracleMigrationToServer(snapshot: OracleMigrationSnapshot): Promise<void> {
  if (typeof fetch === 'undefined' || typeof window === 'undefined') return;
  try {
    // Send only the compact manifest fields persisted by /api/migration/oracle-dmp.
    // Large bundled DWR arrays remain in memory and IndexedDB so the HTTP payload stays tiny.
    const serverManifest = {
      version: snapshot.version,
      datasetVersion: snapshot.datasetVersion,
      sourceName: snapshot.sourceName,
      migratedAt: snapshot.migratedAt,
      metadata: snapshot.metadata,
      sequences: snapshot.sequences,
      auditTables: snapshot.auditTables,
      operators: snapshot.operators,
      moduleCatalog: snapshot.moduleCatalog,
      counts: snapshot.counts,
      activities: snapshot.activities,
      alChanges: snapshot.alChanges,
    };
    await fetch('/api/migration/oracle-dmp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(serverManifest),
    });
  } catch {
    // IndexedDB retains offline migration record
  }
}

export async function fetchOracleMigrationFromServer(): Promise<OracleMigrationSnapshot | null> {
  if (typeof fetch === 'undefined' || typeof window === 'undefined') return null;
  try {
    const res = await fetch('/api/migration/oracle-dmp', { method: 'GET' });
    if (!res.ok) return null;
    const data = (await res.json()) as { migration?: OracleMigrationSnapshot | null };
    return data?.migration || null;
  } catch {
    return null;
  }
}

export interface DwrClientInquiryResult {
  query: string;
  forms: OracleDwrFormRecord[];
  slips: OracleDwrRecoverySlipRecord[];
  debits: OracleDwrDebitRecord[];
  cashSales: OracleDwrCashSaleRecord[];
  trialBalanceParties: OracleDwrTrialBalanceParty[];
  stockItems: OracleDwrStockItem[];
  dealerReceipts: OracleDwrDealerReceipt[];
  purchaseRecords: OracleDwrPurchaseRecord[];
  cashInvoices: OracleDwrCashInvoiceRecord[];
  legacyDebitAccounts: OracleDwrLegacyDebitAccountSummary[];
  anomalousLoops: OracleDwrAnomalousLoopSummary[];
  cashDetailLines: OracleDwrCashDtlLine[];
  batch5Forms: OracleDwrBatch5FormRecord[];
  batch5Slips: OracleDwrBatch5SlipRecord[];
  batch5PurMst: OracleDwrPurMstHeader[];
  cashOldItems?: OracleDwrCashOldItemRecord[];
  chqInstallments?: OracleDwrChqInstallmentRecord[];
  dealersMaster?: OracleDwrDealerMasterRecord[];
  dealersOld?: OracleDwrDealerOldRecord[];
  totalMatches: number;
}

export function searchDwrClientRecords(
  snapshot: OracleMigrationSnapshot | null | undefined,
  rawQuery: string,
  maxPerGroup = 100
): DwrClientInquiryResult {
  const query = String(rawQuery || '').trim();
  const q = query.toLowerCase();
  const al = snapshot?.alChanges;
  const partySource = snapshot?.trialBalanceParties || [];
  const stockSource = snapshot?.stockItems || [];
  const receiptSource = snapshot?.dealerReceipts || [];
  const purchaseSource = snapshot?.purchaseRecords || [];
  const cashInvoiceSource = snapshot?.cashInvoices || [];
  const legacyDebitSource = snapshot?.legacyDebitAccounts || [];
  const anomalousLoopSource = snapshot?.batch4Summary?.anomalousLoops || [];
  const cashDetailSource = snapshot?.cashDetailLines || [];
  const batch5FormSource = snapshot?.batch5Forms || [];
  const batch5SlipSource = snapshot?.batch5Slips || [];
  const batch5PurMstSource = snapshot?.batch5PurMst || [];
  const cashOldItemSource = snapshot?.cashOldItems || [];
  const chqInstallmentSource = snapshot?.chqInstallments || [];
  const dealerMasterSource = snapshot?.dealersMaster || [];
  const dealerOldSource = snapshot?.dealersOld || [];
  if (
    !al &&
    partySource.length === 0 &&
    stockSource.length === 0 &&
    receiptSource.length === 0 &&
    purchaseSource.length === 0 &&
    cashInvoiceSource.length === 0 &&
    legacyDebitSource.length === 0 &&
    anomalousLoopSource.length === 0 &&
    cashDetailSource.length === 0 &&
    batch5FormSource.length === 0 &&
    batch5SlipSource.length === 0 &&
    batch5PurMstSource.length === 0 &&
    cashOldItemSource.length === 0 &&
    chqInstallmentSource.length === 0 &&
    dealerMasterSource.length === 0 &&
    dealerOldSource.length === 0
  ) {
    return {
      query,
      forms: [],
      slips: [],
      debits: [],
      cashSales: [],
      trialBalanceParties: [],
      stockItems: [],
      dealerReceipts: [],
      purchaseRecords: [],
      cashInvoices: [],
      legacyDebitAccounts: [],
      anomalousLoops: [],
      cashDetailLines: [],
      batch5Forms: [],
      batch5Slips: [],
      batch5PurMst: [],
      cashOldItems: [],
      chqInstallments: [],
      dealersMaster: [],
      dealersOld: [],
      totalMatches: 0,
    };
  }

  const tokens = q.split(/\s+/).filter(Boolean);
  const matchesAllTokens = (haystack: string): boolean => {
    if (tokens.length === 0) return true;
    const lower = haystack.toLowerCase();
    return tokens.every(tok => lower.includes(tok));
  };

  const forms = (al?.forms || [])
    .filter(f =>
      matchesAllTokens(
        [
          f.acno,
          f.oldAcc,
          f.cname,
          f.cfname,
          f.cmobile,
          f.cphRes,
          f.cnewnic,
          f.cresadd,
          f.sector,
          f.typeForm,
          f.mixItem,
          f.refName,
          f.commitment,
          f.engNo,
          f.chNo,
          f.g1Name,
          f.g1Phres,
          f.g2Name,
          f.g2Phoff,
        ]
          .filter(Boolean)
          .join(' ')
      )
    )
    .slice(0, maxPerGroup);

  const slips = (al?.recoverySlips || [])
    .filter(s =>
      matchesAllTokens(
        [s.acno, s.cname, s.slip, s.srno, s.refRcv, s.address, s.remarks, s.date1, s.userName]
          .filter(Boolean)
          .join(' ')
      )
    )
    .slice(0, maxPerGroup);

  const debits = (al?.debits || [])
    .filter(d =>
      matchesAllTokens([d.acno, d.dudate, d.action, String(d.monthly)].filter(Boolean).join(' '))
    )
    .slice(0, maxPerGroup);

  const cashSales = (al?.cashSales || [])
    .filter(c =>
      matchesAllTokens(
        [c.srno, c.cname, c.mobile, c.itcode, c.itemName, c.btype, c.date1, c.remarks]
          .filter(Boolean)
          .join(' ')
      )
    )
    .slice(0, maxPerGroup);

  const trialBalanceParties = partySource
    .filter(p =>
      matchesAllTokens(
        [
          p.name,
          p.accountType,
          p.openingBalance !== null ? String(p.openingBalance) : '',
        ]
          .filter(Boolean)
          .join(' ')
      )
    )
    .slice(0, maxPerGroup);

  const stockItems = stockSource
    .filter(item =>
      matchesAllTokens(
        [
          item.itcode,
          item.name,
          item.saleRate !== null ? String(item.saleRate) : '',
        ]
          .filter(Boolean)
          .join(' ')
      )
    )
    .slice(0, maxPerGroup);

  const dealerReceipts = receiptSource
    .filter(r =>
      matchesAllTokens(
        [
          r.srno,
          r.date,
          r.refInv,
          r.dealerId,
          r.dealerName,
          r.narration,
          r.billNo !== null ? String(r.billNo) : '',
          String(r.amount),
          r.userName,
        ]
          .filter(Boolean)
          .join(' ')
      )
    )
    .slice(0, maxPerGroup);

  const purchaseRecords = purchaseSource
    .filter(p =>
      matchesAllTokens(
        [
          p.srno,
          p.date,
          p.itcode !== null ? String(p.itcode) : '',
          p.godown,
          p.engNo,
          p.chNo,
          p.serialNo,
          p.coRef,
          p.dealerId,
          p.userName,
          p.remarks,
          p.commitment,
          p.cellNo,
          p.salePerson,
        ]
          .filter(Boolean)
          .join(' ')
      )
    )
    .slice(0, maxPerGroup);

  const cashInvoices = cashInvoiceSource
    .filter(c =>
      matchesAllTokens(
        [
          c.srno,
          c.billNo,
          c.date,
          c.currDt,
          c.customerName,
          c.phone,
          c.cnicOrAlt,
          c.paymentMode,
          c.salesPerson,
          c.cashAmount !== null ? String(c.cashAmount) : '',
          c.otherAmount > 0 ? String(c.otherAmount) : '',
          c.address,
          c.remarks,
          c.userName,
          c.brCode === 2 ? 'branch 2 br2 br-2' : 'branch 1 br1 br-1',
        ]
          .filter(Boolean)
          .join(' ')
      )
    )
    .slice(0, maxPerGroup);

  const legacyDebitAccounts = legacyDebitSource
    .filter(a =>
      matchesAllTokens(
        [
          a.acno,
          a.firstDueDate,
          a.lastDueDate,
          String(a.monthly),
          a.latestBalance !== null ? String(a.latestBalance) : '',
          a.unpaidCount > 0 ? 'unpaid' : 'paid',
          a.brCode === 2 ? 'branch 2 br2 br-2' : 'branch 1 br1 br-1',
        ]
          .filter(Boolean)
          .join(' ')
      )
    )
    .sort((a, b) => {
      const aExact = a.acno.toLowerCase() === q ? 0 : 1;
      const bExact = b.acno.toLowerCase() === q ? 0 : 1;
      return aExact - bExact;
    })
    .slice(0, maxPerGroup);

  const anomalousLoops = anomalousLoopSource.filter(l =>
    matchesAllTokens([l.acno, l.firstDueDate, l.lastDueDate, String(l.monthly), l.note, 'loop anomalous'].join(' '))
  );

  const cashDetailLines = cashDetailSource
    .filter(c =>
      matchesAllTokens(
        [
          c.srno,
          c.date,
          c.godown,
          c.itcode,
          c.itemName,
          c.engNo,
          c.chNo,
          c.regNo,
          c.serialNo,
          c.colour,
          String(c.saleRate),
        ]
          .filter(Boolean)
          .join(' ')
      )
    )
    .slice(0, maxPerGroup);

  const batch5Forms = batch5FormSource
    .filter(f =>
      matchesAllTokens(
        [
          f.acno,
          f.oldAcc,
          f.cname,
          f.cfname,
          f.cmobile,
          f.cnewnic,
          f.cresadd,
          f.mixItem,
          f.sector,
          f.typeForm,
          f.refName,
          f.commitment,
          f.engNo,
          f.chNo,
          f.g1Name,
          f.g1Phres,
          f.g2Name,
          f.g2Phoff,
        ]
          .filter(Boolean)
          .join(' ')
      )
    )
    .slice(0, maxPerGroup);

  const batch5Slips = batch5SlipSource
    .filter(s =>
      matchesAllTokens(
        [s.srno, s.slip, s.acno, s.cname, s.date1, s.refRcv, s.address, s.remarks, s.userName]
          .filter(Boolean)
          .join(' ')
      )
    )
    .slice(0, maxPerGroup);

  const batch5PurMst = batch5PurMstSource
    .filter(p =>
      matchesAllTokens(
        [p.srno, p.date, p.idAc, p.coRef, p.invoiceNo, p.dcNo, p.remarks, p.userName, p.commitment, p.cellNo, p.salePerson]
          .filter(Boolean)
          .join(' ')
      )
    )
    .slice(0, maxPerGroup);

  const cashOldItems = cashOldItemSource
    .filter(c => matchesAllTokens([c.srno, c.itcode, c.drQty, c.rate, 'old item trade in exchange'].join(' ')))
    .slice(0, maxPerGroup);

  const chqInstallments = chqInstallmentSource
    .filter(c => matchesAllTokens([c.srno, c.acno, c.recDate, c.postDate, c.bankName, c.chequeNo, c.amount, c.status].join(' ')))
    .slice(0, maxPerGroup);

  const dealersMaster = dealerMasterSource
    .filter(d => matchesAllTokens([d.idAc, d.name, d.area, d.brName, d.cell1, d.cell2, d.contactPerson, d.headName, d.address, d.userName].filter(Boolean).join(' ')))
    .slice(0, maxPerGroup);

  const dealersOld = dealerOldSource
    .filter(d => matchesAllTokens([d.idAc, d.name, d.brName, d.headName, d.userName, 'old dealer'].filter(Boolean).join(' ')))
    .slice(0, maxPerGroup);

  return {
    query,
    forms,
    slips,
    debits,
    cashSales,
    trialBalanceParties,
    stockItems,
    dealerReceipts,
    purchaseRecords,
    cashInvoices,
    legacyDebitAccounts,
    anomalousLoops,
    cashDetailLines,
    batch5Forms,
    batch5Slips,
    batch5PurMst,
    cashOldItems,
    chqInstallments,
    dealersMaster,
    dealersOld,
    totalMatches:
      forms.length +
      slips.length +
      debits.length +
      cashSales.length +
      trialBalanceParties.length +
      stockItems.length +
      dealerReceipts.length +
      purchaseRecords.length +
      cashInvoices.length +
      legacyDebitAccounts.length +
      anomalousLoops.length +
      cashDetailLines.length +
      batch5Forms.length +
      batch5Slips.length +
      batch5PurMst.length +
      cashOldItems.length +
      chqInstallments.length +
      dealersMaster.length +
      dealersOld.length,
  };
}

