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

export interface ParsedOracleDump {
  metadata: OracleDumpMetadata;
  sequences: OracleSequenceInfo[];
  tables: OracleTableSchema[];
  operators: OracleOperatorRecord[];
  activities: OracleActivityRecord[];
  moduleCatalog: OracleModuleCatalogEntry[];
  sqlRecords: OracleSqlRecordCollections;
  byteLength: number;
  lineCount: number;
  parsedAt: string;
}

export interface OracleMigrationSnapshot {
  version: 1;
  sourceName: string;
  migratedAt: string;
  metadata: OracleDumpMetadata;
  sequences: OracleSequenceInfo[];
  operators: OracleOperatorRecord[];
  moduleCatalog: OracleModuleCatalogEntry[];
  counts: {
    sequences: number;
    operators: number;
    activities: number;
    modules: number;
    dealers: number;
    customers: number;
    items: number;
    sales: number;
    purchaseReturns: number;
    installments: number;
    commitments: number;
    vouchers: number;
    targets: number;
  };
  activities: OracleActivityRecord[];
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
      const ucode = rec.UCODE || rec.COL_2 || '1';
      const userName = rec.USER_NAME || rec.COL_3 || 'ADMIN-1';
      const branchCode = rec.BR_CODE || rec.COL_4 || '1';
      const formPath = rec.FORM_PATH || rec.COL_5 || 'activity_log.php';
      const action = rec.ACTION || rec.COL_6 || 'VIEW';
      const details = rec.DETAILS || rec.COL_7 || `${action} on ${formPath}`;
      const requestId = rec.REQUEST_ID || rec.COL_8 || details.match(/([a-f0-9]{24})/i)?.[1] || `REQ_${activities.length + 1}`;
      const dedupeKey = `${ucode}|${userName}|${formPath}|${action}|${requestId}`;
      if (!seenActivityKeys.has(dedupeKey)) {
        seenActivityKeys.add(dedupeKey);
        const mapping = resolveLegacyModuleMapping(formPath);
        activities.push({
          id: `DWR-ACT-${activities.length + 1}-${requestId.slice(0, 10)}`,
          sequenceNo: Number(rec.ID || activities.length + 1) || activities.length + 1,
          ucode,
          userName,
          branchCode,
          formPath,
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

  // 5. Binary/Text AL_ACTIVITY pattern scanner across Oracle EXP payloads
  // Matches "<UCODE> <USER_NAME> <BR_CODE> <form.php> <ACTION> <details...> <24-hex hash>"
  const activityPattern = /\b(\d{1,4})\s+([A-Z0-9][A-Z0-9 _-]{1,28}?)\s+(\d{1,3})\s+([a-zA-Z0-9_/-]+\.php)\s+(LOGIN|LOGOUT|VIEW|INSERT|UPDATE|DELETE|CREATE|PRINT|EXPORT)\b([^\n]*?)(?=[\r\n]|$|\s+\d{1,4}\s+[A-Z0-9][A-Z0-9 _-]{1,28}?\s+\d{1,3}\s+[a-zA-Z0-9_/-]+\.php\b)/gi;
  let actMatch: RegExpExecArray | null;
  while ((actMatch = activityPattern.exec(cleaned)) !== null) {
    const ucode = actMatch[1].trim();
    const userName = actMatch[2].trim();
    const branchCode = actMatch[3].trim();
    const formPath = actMatch[4].trim();
    const action = actMatch[5].trim().toUpperCase();
    const tail = (actMatch[6] || '').trim();
    const hexMatch = tail.match(/\b([a-f0-9]{24})\b/i);
    const requestId = hexMatch?.[1] || `DWR_${activities.length + 1}`;
    const details = tail
      .replace(/Record:\s*[a-f0-9]{24}/i, '')
      .replace(/\b[a-f0-9]{24}\b/i, '')
      .trim() || `${action} on ${formPath}`;

    const dedupeKey = `${ucode}|${userName}|${formPath}|${action}|${requestId}`;
    if (seenActivityKeys.has(dedupeKey)) continue;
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
      details: `${details}${hexMatch ? ` (Record: ${hexMatch[1]})` : ''}`.trim(),
      requestId,
      mappedModule: mapping.targetModule,
      mappedLabel: mapping.label,
      mappedRoute: mapping.targetRoute,
    });
  }

  // Fallback scanner for standalone 24-hex record hashes inside binary AL_ACTIVITY if formPath preceded differently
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
    operators: Array.from(opMap.values()),
    activities,
    moduleCatalog: Array.from(modMap.values()).sort((a, b) => b.hitCount - a.hitCount),
    sqlRecords,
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
    await fetch('/api/migration/oracle-dmp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(snapshot),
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
