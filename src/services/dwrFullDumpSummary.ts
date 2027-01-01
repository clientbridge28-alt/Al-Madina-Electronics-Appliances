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

type CustomerTuple = (string | number)[];
type DebitTuple = (string | number)[];

interface StaticCustomersCache {
  totalFormRows: number;
  totalFormNewRows: number;
  totalDebitAccounts: number;
  uniqueAcnoCount: number;
  rows: DwrVaultCustomerRow[];
  searchIndex: string[];
  formByAcno: Map<string, DwrVaultCustomerRow>;
  facets: { years: string[]; branches: string[]; categories: string[] };
}

interface StaticDebitCache {
  totalRows: number;
  rows: Array<Record<string, any>>;
  searchIndex: string[];
  facets: { years: string[]; branches: string[]; categories: string[] };
}

let vaultApiMode: 'unknown' | 'server' | 'static' = 'unknown';
let staticCustomersPromise: Promise<StaticCustomersCache | null> | null = null;
let staticDebitPromise: Promise<StaticDebitCache | null> | null = null;

function getStaticVaultUrl(filename: string): string {
  const base = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';
  const normalized = base.endsWith('/') ? base : `${base}/`;
  return `${normalized}dwr-vault/${filename}`;
}

function isJsonResponse(res: Response): boolean {
  if (!res.ok) return false;
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  return ct.includes('application/json');
}

function tupleToCustomerRow(t: CustomerTuple): DwrVaultCustomerRow {
  const s = (idx: number) => (t[idx] !== undefined && t[idx] !== null ? String(t[idx]) : '');
  const n = (idx: number) => (t[idx] !== undefined && t[idx] !== null ? Number(t[idx]) : 0);
  const debitStatus = s(37);
  return {
    source: n(0) === 1 ? 'FORM_NEW' : 'FORM',
    acno: s(1),
    cname: s(2),
    cfname: s(3),
    cmobile: s(4),
    cnewnic: s(5),
    cresadd: s(6),
    sector: s(7),
    typeForm: s(8),
    item: s(9),
    brand: s(10),
    catname: s(11),
    model: s(12),
    engno: s(13),
    chno: s(14),
    regno: s(15),
    date1: s(16),
    duedate: s(17),
    brCode: n(18) || 1,
    total: n(19),
    advance: n(20),
    monthly: n(21),
    noOfMonth: n(22),
    balance: n(23),
    lp: s(24),
    userName: s(25),
    refName: s(26),
    oldAcc: s(27),
    commitment: s(28),
    g1Name: s(29),
    g1Fname: s(30),
    g1Phone: s(31),
    g1Cnic: s(32),
    g1Address: s(33),
    g2Name: s(34),
    g2Phone: s(35),
    g2Cnic: s(36),
    debitStatus: debitStatus || undefined,
    debitTotalMonths: debitStatus ? n(38) : undefined,
    debitPaidCount: debitStatus ? n(39) : undefined,
    debitUnpaidCount: debitStatus ? n(40) : undefined,
    debitLatestBalance: debitStatus ? n(41) : undefined,
    debitLastDueDate: debitStatus ? (s(42) || undefined) : undefined,
  };
}

async function loadStaticCustomers(): Promise<StaticCustomersCache | null> {
  if (!staticCustomersPromise) {
    staticCustomersPromise = (async () => {
      try {
        const res = await fetch(getStaticVaultUrl('customers.json'));
        if (!isJsonResponse(res)) return null;
        const json = await res.json();
        const tuples: CustomerTuple[] = Array.isArray(json?.rows) ? json.rows : [];
        const rows: DwrVaultCustomerRow[] = new Array(tuples.length);
        const searchIndex: string[] = new Array(tuples.length);
        const formByAcno = new Map<string, DwrVaultCustomerRow>();
        const yrSet = new Set<string>();
        const brSet = new Set<string>();
        const catSet = new Set<string>();

        for (let i = 0; i < tuples.length; i++) {
          const r = tupleToCustomerRow(tuples[i]);
          rows[i] = r;
          if (r.source === 'FORM' && r.acno) {
            const key = r.acno.toUpperCase();
            if (!formByAcno.has(key)) formByAcno.set(key, r);
          }
          if (r.date1.length >= 4 && /^\d{4}/.test(r.date1) && r.date1.slice(0, 4) <= '2026') {
            yrSet.add(r.date1.slice(0, 4));
          }
          brSet.add(String(r.brCode || 1));
          if (r.catname && r.catname.length <= 40) catSet.add(r.catname.toUpperCase());
          searchIndex[i] = [
            r.acno, r.cname, r.cfname, r.cmobile, r.cnewnic, r.cresadd, r.sector,
            r.item, r.brand, r.model, r.engno, r.chno, r.regno, r.g1Name, r.g1Phone,
            r.refName, r.oldAcc, r.userName, r.debitStatus,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
        }

        return {
          totalFormRows: Number(json?.totalFormRows || rows.length),
          totalFormNewRows: Number(json?.totalFormNewRows || 0),
          totalDebitAccounts: Number(json?.totalDebitAccounts || 0),
          uniqueAcnoCount: Number(json?.uniqueAcnoCount || rows.length),
          rows,
          searchIndex,
          formByAcno,
          facets: {
            years: Array.from(yrSet).sort((a, b) => (a < b ? 1 : a > b ? -1 : 0)).slice(0, 25),
            branches: Array.from(brSet).sort(),
            categories: Array.from(catSet).sort().slice(0, 60),
          },
        };
      } catch {
        staticCustomersPromise = null;
        return null;
      }
    })();
  }
  return staticCustomersPromise;
}

async function loadStaticDebit(): Promise<StaticDebitCache | null> {
  if (!staticDebitPromise) {
    staticDebitPromise = (async () => {
      try {
        const res = await fetch(getStaticVaultUrl('debit.json'));
        if (!isJsonResponse(res)) return null;
        const json = await res.json();
        const tuples: DebitTuple[] = Array.isArray(json?.rows) ? json.rows : [];
        const rows: Array<Record<string, any>> = new Array(tuples.length);
        const searchIndex: string[] = new Array(tuples.length);
        const yrSet = new Set<string>();
        const brSet = new Set<string>();

        for (let i = 0; i < tuples.length; i++) {
          const t = tuples[i];
          const rec = {
            ACNO: String(t[0] || ''),
            BR_CODE: Number(t[1] || 1),
            MONTHLY: Number(t[2] || 0),
            TOTAL_MONTHS: Number(t[3] || 0),
            PAID_COUNT: Number(t[4] || 0),
            UNPAID_COUNT: Number(t[5] || 0),
            BLANK_COUNT: Number(t[6] || 0),
            FIRST_DUE_DATE: String(t[7] || ''),
            LAST_DUE_DATE: String(t[8] || ''),
            LATEST_BALANCE: Number(t[9] || 0),
            DATE1: String(t[10] || ''),
            STATUS: String(t[11] || ''),
          };
          rows[i] = rec;
          if (rec.DATE1.length >= 4 && /^\d{4}/.test(rec.DATE1) && rec.DATE1.slice(0, 4) <= '2026') {
            yrSet.add(rec.DATE1.slice(0, 4));
          }
          brSet.add(String(rec.BR_CODE));
          searchIndex[i] = `${rec.ACNO} ${rec.STATUS} ${rec.FIRST_DUE_DATE} ${rec.LAST_DUE_DATE}`.toLowerCase();
        }

        return {
          totalRows: Number(json?.totalRows || rows.length),
          rows,
          searchIndex,
          facets: {
            years: Array.from(yrSet).sort((a, b) => (a < b ? 1 : a > b ? -1 : 0)).slice(0, 25),
            branches: Array.from(brSet).sort(),
            categories: [],
          },
        };
      } catch {
        staticDebitPromise = null;
        return null;
      }
    })();
  }
  return staticDebitPromise;
}

function filterStaticCustomers(
  cache: StaticCustomersCache,
  params: { q?: string; source?: string; year?: string; branch?: string; status?: string }
): DwrVaultCustomerRow[] {
  const q = (params.q || '').trim().toLowerCase();
  const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
  const source = (params.source || 'all').trim().toUpperCase();
  const year = (params.year || 'all').trim();
  const branch = (params.branch || 'all').trim();
  const status = (params.status || 'all').trim().toUpperCase();

  if (
    tokens.length === 0 &&
    (source === 'ALL' || !source) &&
    (year === 'all' || !year) &&
    (branch === 'all' || !branch) &&
    (status === 'ALL' || !status)
  ) {
    return cache.rows;
  }

  const out: DwrVaultCustomerRow[] = [];
  for (let i = 0; i < cache.rows.length; i++) {
    const r = cache.rows[i];
    if (source && source !== 'ALL' && r.source !== source) continue;
    if (year && year !== 'all' && !r.date1.startsWith(year)) continue;
    if (branch && branch !== 'all' && String(r.brCode) !== branch) continue;
    if (status && status !== 'ALL') {
      const debSt = (r.debitStatus || '').toUpperCase();
      const lpSt = (r.lp || '').toUpperCase();
      if (status === 'PAID' && debSt !== 'PAID' && lpSt !== 'CLOSED') continue;
      if (status === 'UNPAID' && debSt !== 'UNPAID' && !(r.debitUnpaidCount && r.debitUnpaidCount > 0)) continue;
      if (status === 'CLOSED' && lpSt !== 'CLOSED') continue;
      if (status === 'OPEN' && (debSt === 'PAID' || lpSt === 'CLOSED')) continue;
    }
    if (tokens.length > 0) {
      const hay = cache.searchIndex[i] || '';
      let ok = true;
      for (const tok of tokens) {
        if (!hay.includes(tok)) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
    }
    out.push(r);
  }
  return out;
}

export async function fetchDwrVaultSummary(): Promise<DwrVaultSummary | null> {
  if (vaultApiMode !== 'static') {
    try {
      const res = await fetch('/api/dwr-vault/summary');
      if (isJsonResponse(res)) {
        vaultApiMode = 'server';
        const data = await res.json();
        return (data?.summary as DwrVaultSummary) || DWR_FULL_DUMP_STATIC_SUMMARY;
      }
      vaultApiMode = 'static';
    } catch {
      vaultApiMode = 'static';
    }
  }
  return DWR_FULL_DUMP_STATIC_SUMMARY;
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
  if (vaultApiMode !== 'static') {
    try {
      const sp = new URLSearchParams();
      if (params.q) sp.set('q', params.q);
      if (params.page) sp.set('page', String(params.page));
      if (params.limit) sp.set('limit', String(params.limit));
      if (params.year && params.year !== 'all') sp.set('year', params.year);
      if (params.branch && params.branch !== 'all') sp.set('branch', params.branch);
      if (params.category && params.category !== 'all') sp.set('category', params.category);
      const res = await fetch(`/api/dwr-vault/table/${encodeURIComponent(params.table)}?${sp.toString()}`);
      if (isJsonResponse(res)) {
        vaultApiMode = 'server';
        return (await res.json()) as DwrVaultTablePage;
      }
      vaultApiMode = 'static';
    } catch {
      vaultApiMode = 'static';
    }
  }

  const page = Math.max(1, Math.floor(Number(params.page) || 1));
  const limit = Math.min(200, Math.max(10, Math.floor(Number(params.limit) || 50)));

  if (params.table === 'DEBIT') {
    const cache = await loadStaticDebit();
    if (!cache) return null;
    const q = (params.q || '').trim().toLowerCase();
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    const year = params.year && params.year !== 'all' ? params.year.trim() : '';
    const branch = params.branch && params.branch !== 'all' ? params.branch.trim() : '';

    const matched = !tokens.length && !year && !branch
      ? cache.rows
      : cache.rows.filter((r, i) => {
          if (year && !String(r.DATE1 || '').startsWith(year)) return false;
          if (branch && String(r.BR_CODE || '') !== branch) return false;
          if (tokens.length > 0) {
            const hay = cache.searchIndex[i] || '';
            for (const tok of tokens) {
              if (!hay.includes(tok)) return false;
            }
          }
          return true;
        });

    const totalPages = Math.max(1, Math.ceil(matched.length / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;
    return {
      table: 'DEBIT',
      totalRows: cache.totalRows,
      filteredRows: matched.length,
      page: safePage,
      limit,
      totalPages,
      rows: matched.slice(start, start + limit),
      facets: cache.facets,
    };
  }

  if (params.table === 'FORM' || params.table === 'FORM_NEW') {
    const cache = await loadStaticCustomers();
    if (!cache) return null;
    const matched = filterStaticCustomers(cache, {
      q: params.q,
      source: params.table,
      year: params.year,
      branch: params.branch,
    });
    const totalPages = Math.max(1, Math.ceil(matched.length / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;
    const rows = matched.slice(start, start + limit).map(r => ({
      ACNO: r.acno,
      CNAME: r.cname,
      CFNAME: r.cfname,
      CMOBILE: r.cmobile,
      CNEWNIC: r.cnewnic,
      CRESADD: r.cresadd,
      SECTOR: r.sector,
      MIX_ITEM: r.item,
      BRAND: r.brand,
      CATNAME: r.catname,
      MODEL: r.model,
      ENGNO: r.engno,
      CHNO: r.chno,
      REGNO: r.regno,
      DATE1: r.date1,
      DUEDATE: r.duedate,
      BR_CODE: r.brCode,
      TOTAL: r.total,
      ADVANCE: r.advance,
      MONTHLY: r.monthly,
      NO_OF_MONTH: r.noOfMonth,
      BALANCE: r.balance,
      LP: r.lp,
      USER_NAME: r.userName,
      G1NAME: r.g1Name,
      G1PHRES: r.g1Phone,
    }));
    return {
      table: params.table,
      totalRows: params.table === 'FORM' ? cache.totalFormRows : cache.totalFormNewRows,
      filteredRows: matched.length,
      page: safePage,
      limit,
      totalPages,
      rows,
      facets: cache.facets,
    };
  }

  return null;
}

export async function fetchDwrVaultBootstrap(): Promise<DwrVaultBootstrapPayload | null> {
  if (vaultApiMode === 'static') return null;
  try {
    const res = await fetch('/api/dwr-vault/bootstrap-erp');
    if (isJsonResponse(res)) {
      vaultApiMode = 'server';
      return (await res.json()) as DwrVaultBootstrapPayload;
    }
    vaultApiMode = 'static';
    return null;
  } catch {
    vaultApiMode = 'static';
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
  if (vaultApiMode !== 'static') {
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
      if (isJsonResponse(res)) {
        vaultApiMode = 'server';
        return (await res.json()) as DwrVaultCustomersPage;
      }
      vaultApiMode = 'static';
    } catch {
      vaultApiMode = 'static';
    }
  }

  const cache = await loadStaticCustomers();
  if (!cache) return null;
  const page = Math.max(1, Math.floor(Number(params.page) || 1));
  const limit = Math.min(200, Math.max(10, Math.floor(Number(params.limit) || 50)));
  const matched = filterStaticCustomers(cache, params);
  const totalPages = Math.max(1, Math.ceil(matched.length / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;

  return {
    totalRows: cache.rows.length,
    totalFormRows: cache.totalFormRows,
    totalFormNewRows: cache.totalFormNewRows,
    totalDebitAccounts: cache.totalDebitAccounts,
    uniqueAcnoCount: cache.uniqueAcnoCount,
    filteredRows: matched.length,
    page: safePage,
    limit,
    totalPages,
    rows: matched.slice(start, start + limit),
    facets: cache.facets,
  };
}

export async function enrichSlipAcNosFromVault(
  acnos: string[]
): Promise<Record<string, DwrVaultSlipEnrichment> | null> {
  if (!acnos.length) return {};
  if (vaultApiMode !== 'static') {
    try {
      const res = await fetch('/api/dwr-vault/enrich-slips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ acnos }),
      });
      if (isJsonResponse(res)) {
        vaultApiMode = 'server';
        const data = await res.json();
        return (data?.records as Record<string, DwrVaultSlipEnrichment>) || {};
      }
      vaultApiMode = 'static';
    } catch {
      vaultApiMode = 'static';
    }
  }

  const cache = await loadStaticCustomers();
  if (!cache) return null;
  const records: Record<string, DwrVaultSlipEnrichment> = {};
  for (const acno of acnos) {
    const key = acno.trim().toUpperCase();
    const f = cache.formByAcno.get(key);
    if (!f) continue;
    records[key] = {
      acno: f.acno,
      cname: f.cname,
      cfname: f.cfname,
      cmobile: f.cmobile,
      cnewnic: f.cnewnic,
      cresadd: f.cresadd,
      sector: f.sector,
      total: f.total,
      advance: f.advance,
      monthly: f.monthly,
      item: f.item,
      date1: f.date1,
      brCode: f.brCode,
    };
  }
  return records;
}

function escapeCsvCell(val: unknown): string {
  const s = val === undefined || val === null ? '' : String(val);
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function triggerCsvDownload(filename: string, csvText: string): void {
  if (typeof window === 'undefined') return;
  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function exportVaultCustomersCsv(params: {
  q?: string;
  source?: 'all' | 'FORM' | 'FORM_NEW';
  year?: string;
  branch?: string;
  status?: string;
}): Promise<boolean> {
  const cache = await loadStaticCustomers();
  if (cache) {
    const rows = filterStaticCustomers(cache, params);
    const headers = [
      'SOURCE', 'ACNO', 'DATE', 'BRANCH', 'NAME', 'FATHER_NAME', 'MOBILE', 'CNIC',
      'SECTOR', 'ADDRESS', 'ITEM', 'BRAND', 'TOTAL', 'ADVANCE', 'MONTHLY', 'BALANCE',
      'STATUS', 'DEBIT_PAID', 'DEBIT_UNPAID', 'G1_NAME', 'G1_PHONE', 'ENGNO', 'CHNO',
    ];
    const lines = [headers.join(',')];
    for (const r of rows) {
      lines.push(
        [
          r.source, r.acno, r.date1, r.brCode, r.cname, r.cfname, r.cmobile, r.cnewnic,
          r.sector, r.cresadd, r.item, r.brand, r.total, r.advance, r.monthly, r.balance,
          r.debitStatus || r.lp, r.debitPaidCount ?? '', r.debitUnpaidCount ?? '',
          r.g1Name, r.g1Phone, r.engno, r.chno,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }
    const label = params.source && params.source !== 'all' ? params.source : 'ALL_ACCOUNTS';
    triggerCsvDownload(`WR_Electronics_${label}_${rows.length}.csv`, lines.join('\n'));
    return true;
  }
  return false;
}

export async function exportVaultDebitCsv(params: {
  q?: string;
  year?: string;
  branch?: string;
}): Promise<boolean> {
  const cache = await loadStaticDebit();
  if (cache) {
    const q = (params.q || '').trim().toLowerCase();
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    const year = params.year && params.year !== 'all' ? params.year.trim() : '';
    const branch = params.branch && params.branch !== 'all' ? params.branch.trim() : '';
    const rows = !tokens.length && !year && !branch
      ? cache.rows
      : cache.rows.filter((r, i) => {
          if (year && !String(r.DATE1 || '').startsWith(year)) return false;
          if (branch && String(r.BR_CODE || '') !== branch) return false;
          if (tokens.length > 0) {
            const hay = cache.searchIndex[i] || '';
            for (const tok of tokens) {
              if (!hay.includes(tok)) return false;
            }
          }
          return true;
        });
    const headers = [
      'ACNO', 'BR_CODE', 'MONTHLY', 'TOTAL_MONTHS', 'PAID_COUNT', 'UNPAID_COUNT',
      'BLANK_COUNT', 'FIRST_DUE_DATE', 'LAST_DUE_DATE', 'LATEST_BALANCE', 'DATE1', 'STATUS',
    ];
    const lines = [headers.join(',')];
    for (const r of rows) {
      lines.push(headers.map(h => escapeCsvCell(r[h])).join(','));
    }
    triggerCsvDownload(`WR_Electronics_DEBIT_${rows.length}.csv`, lines.join('\n'));
    return true;
  }
  return false;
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
  if (params?.branch && params.branch !== 'all') sp.set('branch', params.branch);
  if (params?.category && params.category !== 'all') sp.set('category', params.category);
  const qs = sp.toString();
  return `/api/dwr-vault/export/${encodeURIComponent(table)}${qs ? `?${qs}` : ''}`;
}
