/**
 * Compact verified summary metrics extracted from the uploaded Oracle 11g DWR
 * backup dump (wr_backup_final_02122026.dmp | Paste_December_25__2026_-_6_31PM_5a6cc5c7).
 *
 * All 94,547 full rows across all 17 tables are stored server-side in
 * .erp-data/dwr-full-dump.json and served via /api/dwr-vault/* with instant
 * search, filtering, pagination, and CSV export. Zero passwords (MUSER.PSD)
 * are stored or exposed anywhere.
 */

export type DwrVaultTableName =
  | 'FORM'
  | 'FORM_NEW'
  | 'ITEM'
  | 'PUR_DTL'
  | 'PURCHASE_IN'
  | 'PRT_MST'
  | 'PRT_DTL'
  | 'FORM_ITEM'
  | 'INST_DTL'
  | 'INST_CMT'
  | 'PAY_MST'
  | 'PAY_DTL'
  | 'MON_REC_DUMMY'
  | 'MUSER'
  | 'GODOWN'
  | 'ITEM_BACK'
  | 'ITEM_DUMMY'
  | 'DEBIT';

export interface DwrVaultTrendPoint {
  year?: string;
  month?: string;
  formCount: number;
  contractValue: number;
  advanceTotal: number;
  returnCount: number;
}

export interface DwrVaultNamedCount {
  name: string;
  count: number;
}

export interface DwrVaultSummary {
  sourceFile: string;
  uploadedAsset: string;
  extractedAt: string;
  dateRange: { min: string; max: string };
  tableCounts: Record<DwrVaultTableName, number>;
  totalRecords: number;
  financials: {
    totalContractValue: number;
    totalAdvanceValue: number;
    totalBalanceValue: number;
    purchaseDetailValue: number;
    purchaseUniqueVouchers: number;
    monRecAdvance: number;
    monRecRecovery: number;
    monRecCashSale: number;
    monRecDealersReceived: number;
    year2026Forms: number;
    year2026ContractValue: number;
    year2026Advance: number;
    year2026Returns: number;
  };
  serials: {
    purchaseEngineNos: number;
    purchaseChassisNos: number;
    purchaseSerialNos: number;
    returnEngineNos: number;
    returnChassisNos: number;
    returnSerialNos: number;
  };
  branches: Record<string, number>;
  formTypes: Record<string, number>;
  topSectors: DwrVaultNamedCount[];
  topCategories: DwrVaultNamedCount[];
  topBrands: DwrVaultNamedCount[];
  yearlyTrend: DwrVaultTrendPoint[];
  monthlyTrend: DwrVaultTrendPoint[];
  monRecDummy: Array<Record<string, any>>;
  godowns: Array<Record<string, any>>;
  operators: Array<Record<string, any>>;
}

export interface DwrVaultTablePage {
  table: DwrVaultTableName;
  totalRows: number;
  filteredRows: number;
  page: number;
  limit: number;
  totalPages: number;
  rows: Array<Record<string, any>>;
  facets?: {
    years?: string[];
    branches?: string[];
    categories?: string[];
  };
}

export interface DwrVaultBootstrapPayload {
  items: Array<{
    itcode: number;
    name: string;
    category: string;
    brand: string;
    itemCode: string;
    saleRate: number;
    stockInQty: number;
    brCode: number;
  }>;
  godowns: Array<{ srno: number; name: string; brCode: number }>;
  operators: Array<{ ucode: number; uname: string; brCode: number; brName: string; category: string }>;
  commitments: Array<{
    srno: number;
    acno: string;
    vdate: string;
    cdate: string;
    remarks: string;
    name: string;
    brCode: number;
    userName: string;
  }>;
  recentForms: Array<Record<string, any>>;
  recentReturns: Array<Record<string, any>>;
  recentPurchases: Array<{
    srno: number;
    godown: string;
    items: Array<{
      itcode: number;
      itname: string;
      brand: string;
      category: string;
      qty: number;
      saleRate: number;
      engNo?: string;
      chNo?: string;
      serialNo?: string;
    }>;
    totalValue: number;
  }>;
}

export interface DwrVaultCustomerRow {
  source: 'FORM' | 'FORM_NEW';
  acno: string;
  cname: string;
  cfname: string;
  cmobile: string;
  cnewnic: string;
  cresadd: string;
  sector: string;
  typeForm: string;
  item: string;
  brand: string;
  catname: string;
  model: string;
  engno: string;
  chno: string;
  regno: string;
  date1: string;
  duedate: string;
  brCode: number;
  total: number;
  advance: number;
  monthly: number;
  noOfMonth: number;
  balance: number;
  lp: string;
  userName: string;
  refName: string;
  oldAcc: string;
  commitment: string;
  g1Name: string;
  g1Fname: string;
  g1Phone: string;
  g1Cnic: string;
  g1Address: string;
  g2Name: string;
  g2Phone: string;
  g2Cnic: string;
  debitStatus?: string;
  debitTotalMonths?: number;
  debitPaidCount?: number;
  debitUnpaidCount?: number;
  debitLatestBalance?: number;
  debitLastDueDate?: string;
}

export interface DwrVaultCustomersPage {
  totalRows: number;
  totalFormRows: number;
  totalFormNewRows: number;
  totalDebitAccounts: number;
  uniqueAcnoCount: number;
  filteredRows: number;
  page: number;
  limit: number;
  totalPages: number;
  rows: DwrVaultCustomerRow[];
  facets: {
    years: string[];
    branches: string[];
    categories: string[];
  };
}

export interface DwrVaultSlipEnrichment {
  acno: string;
  cname: string;
  cfname: string;
  cmobile: string;
  cnewnic: string;
  cresadd: string;
  sector: string;
  total: number;
  advance: number;
  monthly: number;
  item: string;
  date1: string;
  brCode: number;
}

export const DWR_FULL_DUMP_STATIC_SUMMARY: DwrVaultSummary = {
  "sourceFile": "wr_backup_final_02122026.dmp",
  "uploadedAsset": "Paste_December_25__2026_-_6_31PM_5a6cc5c7",
  "extractedAt": "2026-12-25T13:36:00Z",
  "dateRange": {
    "min": "2002-04-29",
    "max": "2026-12-14"
  },
  "tableCounts": {
    "GODOWN": 1,
    "MUSER": 6,
    "MON_REC_DUMMY": 4,
    "ITEM_DUMMY": 1,
    "PAY_MST": 7,
    "PAY_DTL": 5,
    "INST_CMT": 66,
    "INST_DTL": 269,
    "ITEM_BACK": 18,
    "ITEM": 1816,
    "FORM_ITEM": 524,
    "FORM_NEW": 1794,
    "PRT_MST": 4206,
    "PRT_DTL": 10118,
    "PURCHASE_IN": 39506,
    "PUR_DTL": 14744,
    "FORM": 21462,
    "DEBIT": 20639
  },
  "totalRecords": 115186,
  "financials": {
    "totalContractValue": 1198360190,
    "totalAdvanceValue": 241109610,
    "totalBalanceValue": 957285580,
    "purchaseDetailValue": 169442942,
    "purchaseUniqueVouchers": 3966,
    "monRecAdvance": 28878560,
    "monRecRecovery": 84529443,
    "monRecCashSale": 14221756,
    "monRecDealersReceived": 0,
    "year2026Forms": 3070,
    "year2026ContractValue": 244985000,
    "year2026Advance": 52893700,
    "year2026Returns": 750
  },
  "serials": {
    "purchaseEngineNos": 2883,
    "purchaseChassisNos": 2833,
    "purchaseSerialNos": 446,
    "returnEngineNos": 2187,
    "returnChassisNos": 2111,
    "returnSerialNos": 518
  },
  "branches": {
    "1": 19672,
    "2": 1790
  },
  "formTypes": {
    "ELECTRONICS": 15109,
    "OTHER": 2667,
    "AUTOS": 3686
  },
  "topSectors": [
    {
      "name": "4-B",
      "count": 3210
    },
    {
      "name": "4-A",
      "count": 1990
    },
    {
      "name": "4-D",
      "count": 1948
    },
    {
      "name": "7-B",
      "count": 1431
    },
    {
      "name": "7-D",
      "count": 1094
    },
    {
      "name": "7-C",
      "count": 1015
    },
    {
      "name": "7-A",
      "count": 908
    },
    {
      "name": "YOSUF GOTH",
      "count": 794
    },
    {
      "name": "KHUDA KI BASTI",
      "count": 602
    },
    {
      "name": "ABDUL UR RAHEEM GOTH",
      "count": 531
    },
    {
      "name": "5-D",
      "count": 516
    },
    {
      "name": "ROZI GOTH",
      "count": 397
    },
    {
      "name": "GULSHAN E SURJANI",
      "count": 357
    },
    {
      "name": "SEEFAL MARI GOTH",
      "count": 266
    },
    {
      "name": "4-C",
      "count": 264
    }
  ],
  "topCategories": [
    {
      "name": "FRIDGE",
      "count": 475
    },
    {
      "name": "SOUND SYSTEM",
      "count": 192
    },
    {
      "name": "WASHING MACHINE",
      "count": 166
    },
    {
      "name": "MOBILE",
      "count": 157
    },
    {
      "name": "JUICER BLENDER",
      "count": 129
    },
    {
      "name": "CELING FANS",
      "count": 68
    },
    {
      "name": "LED",
      "count": 64
    },
    {
      "name": "MOTORCYCLE",
      "count": 60
    },
    {
      "name": "OVEN",
      "count": 45
    },
    {
      "name": "IRON",
      "count": 40
    },
    {
      "name": "FOOD FACTORY",
      "count": 40
    },
    {
      "name": "DEEP FRIZER",
      "count": 37
    },
    {
      "name": "PEDISTAL FAN",
      "count": 28
    },
    {
      "name": "SPLIT",
      "count": 27
    },
    {
      "name": "SOLAR PLAT",
      "count": 21
    },
    {
      "name": "SEWING MACHINE",
      "count": 20
    },
    {
      "name": "HOPE",
      "count": 19
    },
    {
      "name": "GANURETOR",
      "count": 18
    },
    {
      "name": "ROOM COOLER",
      "count": 18
    },
    {
      "name": "PUMP SET",
      "count": 16
    }
  ],
  "topBrands": [
    {
      "name": "HAIER",
      "count": 228
    },
    {
      "name": "ORIENT",
      "count": 146
    },
    {
      "name": "PEL",
      "count": 121
    },
    {
      "name": "XTREME",
      "count": 106
    },
    {
      "name": "DAWLANCE",
      "count": 104
    },
    {
      "name": "ANEX",
      "count": 95
    },
    {
      "name": "AUDIONIC",
      "count": 86
    },
    {
      "name": "WEST POINT",
      "count": 74
    },
    {
      "name": "CHINA",
      "count": 64
    },
    {
      "name": "NATIONAL",
      "count": 49
    },
    {
      "name": "INFINIX",
      "count": 40
    },
    {
      "name": "TECNO",
      "count": 36
    },
    {
      "name": "KENWOOD",
      "count": 20
    },
    {
      "name": "SAMSUNG",
      "count": 19
    },
    {
      "name": "SPELL",
      "count": 16
    }
  ],
  "yearlyTrend": [
    {
      "year": "2015",
      "formCount": 151,
      "contractValue": 8705200,
      "advanceTotal": 1346700,
      "returnCount": 0
    },
    {
      "year": "2016",
      "formCount": 361,
      "contractValue": 17682000,
      "advanceTotal": 2732000,
      "returnCount": 0
    },
    {
      "year": "2017",
      "formCount": 1188,
      "contractValue": 44621600,
      "advanceTotal": 7225900,
      "returnCount": 2
    },
    {
      "year": "2018",
      "formCount": 1341,
      "contractValue": 52279800,
      "advanceTotal": 8628900,
      "returnCount": 53
    },
    {
      "year": "2019",
      "formCount": 1307,
      "contractValue": 52452950,
      "advanceTotal": 9027500,
      "returnCount": 340
    },
    {
      "year": "2020",
      "formCount": 1558,
      "contractValue": 65744700,
      "advanceTotal": 13183350,
      "returnCount": 324
    },
    {
      "year": "2021",
      "formCount": 2082,
      "contractValue": 92605300,
      "advanceTotal": 19177550,
      "returnCount": 431
    },
    {
      "year": "2022",
      "formCount": 2194,
      "contractValue": 104145500,
      "advanceTotal": 21077200,
      "returnCount": 630
    },
    {
      "year": "2023",
      "formCount": 2064,
      "contractValue": 111109300,
      "advanceTotal": 21913800,
      "returnCount": 732
    },
    {
      "year": "2024",
      "formCount": 2654,
      "contractValue": 154322880,
      "advanceTotal": 32335560,
      "returnCount": 542
    },
    {
      "year": "2025",
      "formCount": 3275,
      "contractValue": 238714360,
      "advanceTotal": 49722800,
      "returnCount": 399
    },
    {
      "year": "2026",
      "formCount": 3070,
      "contractValue": 244985000,
      "advanceTotal": 52893700,
      "returnCount": 750
    }
  ],
  "monthlyTrend": [
    {
      "month": "2025-01",
      "formCount": 189,
      "contractValue": 13284500,
      "advanceTotal": 2681400,
      "returnCount": 48
    },
    {
      "month": "2025-02",
      "formCount": 219,
      "contractValue": 13695000,
      "advanceTotal": 2734100,
      "returnCount": 48
    },
    {
      "month": "2025-03",
      "formCount": 323,
      "contractValue": 23448100,
      "advanceTotal": 4921800,
      "returnCount": 42
    },
    {
      "month": "2025-04",
      "formCount": 327,
      "contractValue": 20198500,
      "advanceTotal": 4034300,
      "returnCount": 40
    },
    {
      "month": "2025-05",
      "formCount": 369,
      "contractValue": 25334900,
      "advanceTotal": 5580300,
      "returnCount": 43
    },
    {
      "month": "2025-06",
      "formCount": 442,
      "contractValue": 35660500,
      "advanceTotal": 7942800,
      "returnCount": 29
    },
    {
      "month": "2025-07",
      "formCount": 285,
      "contractValue": 21365400,
      "advanceTotal": 4414000,
      "returnCount": 30
    },
    {
      "month": "2025-08",
      "formCount": 250,
      "contractValue": 18804360,
      "advanceTotal": 4045400,
      "returnCount": 24
    },
    {
      "month": "2025-09",
      "formCount": 237,
      "contractValue": 18494800,
      "advanceTotal": 3678700,
      "returnCount": 19
    },
    {
      "month": "2025-10",
      "formCount": 226,
      "contractValue": 15150500,
      "advanceTotal": 2974500,
      "returnCount": 27
    },
    {
      "month": "2025-11",
      "formCount": 186,
      "contractValue": 14595800,
      "advanceTotal": 2988200,
      "returnCount": 23
    },
    {
      "month": "2025-12",
      "formCount": 222,
      "contractValue": 18682000,
      "advanceTotal": 3727300,
      "returnCount": 26
    },
    {
      "month": "2026-01",
      "formCount": 211,
      "contractValue": 17159500,
      "advanceTotal": 3840500,
      "returnCount": 72
    },
    {
      "month": "2026-02",
      "formCount": 257,
      "contractValue": 20358000,
      "advanceTotal": 4103100,
      "returnCount": 67
    },
    {
      "month": "2026-03",
      "formCount": 358,
      "contractValue": 31257000,
      "advanceTotal": 6905000,
      "returnCount": 84
    },
    {
      "month": "2026-04",
      "formCount": 337,
      "contractValue": 24430800,
      "advanceTotal": 5185000,
      "returnCount": 97
    },
    {
      "month": "2026-05",
      "formCount": 545,
      "contractValue": 43952700,
      "advanceTotal": 9789600,
      "returnCount": 117
    },
    {
      "month": "2026-06",
      "formCount": 336,
      "contractValue": 27477000,
      "advanceTotal": 5784100,
      "returnCount": 87
    },
    {
      "month": "2026-07",
      "formCount": 257,
      "contractValue": 20991000,
      "advanceTotal": 4702500,
      "returnCount": 46
    },
    {
      "month": "2026-08",
      "formCount": 236,
      "contractValue": 18157000,
      "advanceTotal": 3721000,
      "returnCount": 56
    },
    {
      "month": "2026-09",
      "formCount": 210,
      "contractValue": 15436000,
      "advanceTotal": 3262500,
      "returnCount": 75
    },
    {
      "month": "2026-10",
      "formCount": 212,
      "contractValue": 17040000,
      "advanceTotal": 3775900,
      "returnCount": 48
    },
    {
      "month": "2026-11",
      "formCount": 109,
      "contractValue": 8656000,
      "advanceTotal": 1814500,
      "returnCount": 1
    },
    {
      "month": "2026-12",
      "formCount": 2,
      "contractValue": 70000,
      "advanceTotal": 10000,
      "returnCount": 0
    }
  ],
  "monRecDummy": [
    {
      "STYPE": "ADVANCE",
      "TOT_AMT": 28878560
    },
    {
      "STYPE": "RECOVERY",
      "TOT_AMT": 84529443
    },
    {
      "STYPE": "CASH SALE",
      "TOT_AMT": 14221756
    },
    {
      "STYPE": "DEALERS RECEIVED"
    }
  ],
  "godowns": [
    {
      "SRNO": 1,
      "GDN_NAME": "SHOP",
      "BR_CODE": 1
    }
  ],
  "operators": [
    {
      "UCODE": 1,
      "UNAME": "ADMIN-1",
      "BR_CODE": 1,
      "BR_NAME": "WR ELECTRONICS",
      "CATAGORY": "ADMINISTRATOR"
    },
    {
      "UCODE": 3,
      "UNAME": "ADMIN-2",
      "BR_CODE": 2,
      "BR_NAME": "WR ELECTRONICS 2"
    },
    {
      "UCODE": 11,
      "UNAME": "WR LEDGER 1",
      "BR_CODE": 1,
      "BR_NAME": "WR ELECTRONICS"
    },
    {
      "UCODE": 12,
      "UNAME": "NAQACH",
      "BR_CODE": 1,
      "BR_NAME": "WR ELECTRONICS"
    },
    {
      "UCODE": 13,
      "UNAME": "NAQASH",
      "BR_CODE": 2,
      "BR_NAME": "WR ELECTRONICS 2"
    },
    {
      "UCODE": 14,
      "UNAME": "WR LEDGER 2",
      "BR_CODE": 2,
      "BR_NAME": "WR ELECTRONICS 2"
    }
  ]
};

export async function fetchDwrVaultSummary(): Promise<DwrVaultSummary | null> {
  try {
    const res = await fetch('/api/dwr-vault/summary');
    if (!res.ok) return null;
    const data = await res.json();
    return (data?.summary as DwrVaultSummary) || null;
  } catch {
    return null;
  }
}

export async function fetchDwrVaultTable(params: {
  table: DwrVaultTableName;
  q?: string;
  page?: number;
  limit?: number;
  year?: string;
  branch?: string;
  category?: string;
}): Promise<DwrVaultTablePage | null> {
  try {
    const sp = new URLSearchParams();
    if (params.q) sp.set('q', params.q);
    if (params.page) sp.set('page', String(params.page));
    if (params.limit) sp.set('limit', String(params.limit));
    if (params.year && params.year !== 'all') sp.set('year', params.year);
    if (params.branch && params.branch !== 'all') sp.set('branch', params.branch);
    if (params.category && params.category !== 'all') sp.set('category', params.category);
    const res = await fetch(`/api/dwr-vault/table/${encodeURIComponent(params.table)}?${sp.toString()}`);
    if (!res.ok) return null;
    return (await res.json()) as DwrVaultTablePage;
  } catch {
    return null;
  }
}

export async function fetchDwrVaultBootstrap(): Promise<DwrVaultBootstrapPayload | null> {
  try {
    const res = await fetch('/api/dwr-vault/bootstrap-erp');
    if (!res.ok) return null;
    return (await res.json()) as DwrVaultBootstrapPayload;
  } catch {
    return null;
  }
}

export async function fetchDwrVaultCustomers(params: {
  q?: string;
  source?: 'all' | 'FORM' | 'FORM_NEW';
  year?: string;
  branch?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<DwrVaultCustomersPage | null> {
  try {
    const sp = new URLSearchParams();
    if (params.q) sp.set('q', params.q);
    if (params.source && params.source !== 'all') sp.set('source', params.source);
    if (params.year && params.year !== 'all') sp.set('year', params.year);
    if (params.branch && params.branch !== 'all') sp.set('branch', params.branch);
    if (params.status && params.status !== 'all') sp.set('status', params.status);
    if (params.page) sp.set('page', String(params.page));
    if (params.limit) sp.set('limit', String(params.limit));
    const res = await fetch(`/api/dwr-vault/customers?${sp.toString()}`);
    if (!res.ok) return null;
    return (await res.json()) as DwrVaultCustomersPage;
  } catch {
    return null;
  }
}

export async function enrichSlipAcNosFromVault(
  acnos: string[]
): Promise<Record<string, DwrVaultSlipEnrichment> | null> {
  if (!acnos.length) return {};
  try {
    const res = await fetch('/api/dwr-vault/enrich-slips', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ acnos }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return (data?.records as Record<string, DwrVaultSlipEnrichment>) || {};
  } catch {
    return null;
  }
}

export function getDwrVaultExportUrl(table: DwrVaultTableName, params?: {
  q?: string;
  year?: string;
  branch?: string;
  category?: string;
}): string {
  const sp = new URLSearchParams();
  if (params?.q) sp.set('q', params.q);
  if (params?.year && params.year !== 'all') sp.set('year', params.year);
  if (params?.branch && params?.branch !== 'all') sp.set('branch', params.branch);
  if (params?.category && params?.category !== 'all') sp.set('category', params.category);
  const qs = sp.toString();
  return `/api/dwr-vault/export/${encodeURIComponent(table)}${qs ? `?${qs}` : ''}`;
}
