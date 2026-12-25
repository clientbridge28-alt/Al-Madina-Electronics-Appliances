import * as XLSX from 'xlsx';
import { Customer, Supplier, Product, SalesInvoice, PurchaseInvoice, InstallmentAccount } from '../types/erp';

// ---------------- EXPORT UTILITIES ----------------

export function exportToXLSX<T>(data: T[], fileName: string, sheetName: string = 'Sheet1') {
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, `${fileName}_${new Date().toISOString().split('T')[0]}.xlsx`);
}

// Pre-formatted exporters for ERP modules
export function exportCustomersToExcel(customers: Customer[]) {
  const formatted = customers.map(c => ({
    'Customer ID': c.id,
    'Full Name': c.name,
    'Father Name': c.fatherName || '',
    'Mobile Phone': c.phone,
    'WhatsApp': c.whatsapp || '',
    'CNIC Number': c.cnic,
    'Address': c.address,
    'Sector / Area': c.locationSector || '',
    'Sub-Area / Block': c.subArea || '',
    'City': c.city,
    'Customer Type': c.customerType,
    'Current Balance (PKR)': c.currentBalance,
    'Credit Limit (PKR)': c.creditLimit,
    'Registration Date': c.createdAt
  }));
  exportToXLSX(formatted, 'Customers_Directory', 'Customers');
}

export function exportProductsToExcel(products: Product[]) {
  const formatted = products.map(p => ({
    'SKU': p.sku,
    'Product Name': p.name,
    'Category': p.category,
    'Brand': p.brand,
    'Model Number': p.modelNumber,
    'Barcode': p.barcode,
    'Warehouse': p.warehouseName || 'Main Showroom',
    'Unit': p.unit,
    'Cost Price (PKR)': p.purchasePrice,
    'Wholesale Price (PKR)': p.wholesalePrice ?? p.minSalePrice ?? p.retailPrice,
    'Retail Price (PKR)': p.retailPrice,
    'Current Stock': p.stockQuantity,
    'Damaged Qty': p.damagedQuantity || 0,
    'Reorder Level': p.reorderLevel ?? p.minStockLevel,
    'Total Valuation (PKR)': p.purchasePrice * p.stockQuantity,
    'Warranty (Months)': p.warrantyMonths,
    'Serial Tracking': p.hasSerialTracking ? 'YES' : 'NO'
  }));
  exportToXLSX(formatted, 'Products_Inventory', 'Products');
}

export function exportSuppliersToExcel(suppliers: Supplier[]) {
  const formatted = suppliers.map(s => ({
    'Supplier ID': s.id,
    'Company Name': s.companyName,
    'Contact Person': s.contactPerson,
    'Phone': s.phone,
    'Email': s.email || '',
    'Address': s.address,
    'NTN Number': s.ntn || '',
    'Current Payable (PKR)': s.currentBalance,
    'Payment Terms': s.paymentTerms
  }));
  exportToXLSX(formatted, 'Suppliers_Directory', 'Suppliers');
}

export function exportSalesToExcel(sales: SalesInvoice[]) {
  const formatted = sales.map(s => ({
    'Invoice #': s.invoiceNumber,
    'Date': s.date,
    'Customer Name': s.customerName,
    'Customer Phone': s.customerPhone,
    'Sale Type': s.saleType,
    'Payment Method': s.paymentMethod,
    'Subtotal (PKR)': s.subTotal,
    'Discount (PKR)': s.discount,
    'Grand Total (PKR)': s.grandTotal,
    'Paid Amount (PKR)': s.paidAmount,
    'Remaining Due (PKR)': s.remainingBalance,
    'Salesperson': s.salesPerson,
    'Status': s.status
  }));
  exportToXLSX(formatted, 'Sales_Invoices', 'Sales');
}

export function exportInstallmentsToExcel(installments: InstallmentAccount[]) {
  const today = new Date().toISOString().split('T')[0];
  const formatted = installments.map(i => {
    const overdueMonths =
      i.status === 'Completed' || i.status === 'Closed Early' || i.remainingBalance <= 0
        ? 0
        : (i.schedule || []).filter(
            s => s.status !== 'Paid' && Number(s.remainingAmount || 0) > 0 && (s.status === 'Overdue' || s.dueDate <= today)
          ).length;

    return {
      'Account #': i.accountNumber,
      'Slip No': i.slipNo || '',
      'Customer Name': i.customerName,
      'Father Name': i.customerFatherName || '',
      'Phone': i.customerPhone,
      'Mobile 2': i.mobile2 || '',
      'Sector / Area': i.locationSector || '',
      'Sub-Area / Block': i.subArea || '',
      'CNIC': i.customerCnic,
      'Product Financed': i.productName,
      'Installment Price (PKR)': i.cashPrice,
      'Down Payment (PKR)': i.downPayment,
      'Markup (%)': i.markupPercentage,
      'Monthly Installment (PKR)': i.monthlyInstallment,
      'Total Financed (PKR)': i.totalFinancedPayable,
      'Total Received (PKR)': i.totalReceived,
      'Remaining Balance (PKR)': i.remainingBalance,
      'Pending Overdue Months': overdueMonths,
      'Tenure (Months)': i.durationMonths,
      'Guarantor 1': i.guarantor1Name,
      'Guarantor 2': i.guarantor2Name || '',
      'Recovery Officer': i.recoveryOfficerName,
      'Commitment Date': i.commitmentDate || '',
      'Status': i.status
    };
  });
  exportToXLSX(formatted, 'Installment_Portfolio', 'Installments');
}

// ---------------- TEMPLATE GENERATORS FOR IMPORT ----------------

export function downloadCustomerImportTemplate() {
  const sample = [
    {
      'Full Name': 'Muhammad Ahmad',
      'Father Name': 'Bashir Ahmad',
      'Mobile Phone': '0300-1234567',
      'WhatsApp': '0300-1234567',
      'CNIC Number': '35202-1234567-1',
      'Address': 'House # 12, Street 4, Gulberg',
      'City': 'Lahore',
      'Customer Type': 'Retail',
      'Opening Balance': 0,
      'Credit Limit': 200000
    }
  ];
  exportToXLSX(sample, 'Customer_Import_Template', 'Template');
}

export function downloadProductImportTemplate() {
  const sample = [
    {
      'Product Name': 'Haier 1.5 Ton DC Inverter',
      'Category': 'Air Conditioners',
      'Brand': 'Haier',
      'Model Number': 'HSU-18HFT',
      'SKU': 'HAE-AC-18',
      'Barcode': '8964001122334',
      'Cost Price': 135000,
      'Retail Price': 160000,
      'Stock Quantity': 10,
      'Min Stock Level': 3,
      'Warranty Months': 120,
      'Has Serial Tracking': 'YES'
    }
  ];
  exportToXLSX(sample, 'Product_Import_Template', 'Template');
}

export function downloadSupplierImportTemplate() {
  const sample = [
    {
      'Company Name': 'Dawlance Electronics Hub',
      'Contact Person': 'Tariq Butt',
      'Phone': '0321-4455667',
      'Email': 'info@dawlance.com',
      'Address': 'Multan Road Hub, Lahore',
      'NTN Number': '1234567-8',
      'Opening Balance': 0,
      'Payment Terms': '30 Days Credit'
    }
  ];
  exportToXLSX(sample, 'Supplier_Import_Template', 'Template');
}

// ---------------- IMPORT PARSERS & VALIDATORS ----------------

export interface ParsedImportRow<T> {
  rowNumber: number;
  data: T;
  isValid: boolean;
  errors: string[];
}

export interface ImportValidationResult<T> {
  validRows: ParsedImportRow<T>[];
  invalidRows: ParsedImportRow<T>[];
  totalRows: number;
}

export async function parseExcelFile(file: File): Promise<any[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  return XLSX.utils.sheet_to_json(worksheet);
}

export function validateCustomerImport(rawRows: any[], existingCustomers: Customer[] = []): ImportValidationResult<Partial<Customer>> {
  const validRows: ParsedImportRow<Partial<Customer>>[] = [];
  const invalidRows: ParsedImportRow<Partial<Customer>>[] = [];
  const seenPhones = new Set(existingCustomers.map(c => String(c.phone || '').trim()).filter(Boolean));
  const seenCnics = new Set(
    existingCustomers.map(c => String(c.cnic || '').trim()).filter(cnic => cnic && cnic !== '35202-0000000-0')
  );

  rawRows.forEach((row, idx) => {
    const errors: string[] = [];
    const name = String(row['Full Name'] || row['name'] || '').trim();
    const phone = String(row['Mobile Phone'] || row['phone'] || '').trim();
    const cnic = String(row['CNIC Number'] || row['cnic'] || '').trim();

    if (!name) errors.push('Customer Full Name is required');
    if (!phone) errors.push('Mobile Phone is required');
    if (phone && seenPhones.has(phone)) {
      errors.push(`Duplicate Mobile Phone (${phone})`);
    }
    if (cnic && cnic !== '35202-0000000-0' && seenCnics.has(cnic)) {
      errors.push(`Duplicate CNIC (${cnic})`);
    }

    const customerData: Partial<Customer> = {
      name,
      fatherName: String(row['Father Name'] || '').trim(),
      phone,
      whatsapp: String(row['WhatsApp'] || phone).trim(),
      cnic: cnic || '35202-0000000-0',
      address: String(row['Address'] || 'Lahore').trim(),
      city: String(row['City'] || 'Lahore').trim(),
      customerType: (row['Customer Type'] === 'Installment' || row['Customer Type'] === 'Credit') ? row['Customer Type'] : 'Retail',
      openingBalance: Number(row['Opening Balance']) || 0,
      currentBalance: Number(row['Opening Balance']) || 0,
      creditLimit: Number(row['Credit Limit']) || 200000,
      createdAt: new Date().toISOString().split('T')[0]
    };

    const rowObj: ParsedImportRow<Partial<Customer>> = {
      rowNumber: idx + 2, // 1-based, skipping header
      data: customerData,
      isValid: errors.length === 0,
      errors
    };

    if (errors.length === 0) {
      if (phone) seenPhones.add(phone);
      if (cnic && cnic !== '35202-0000000-0') seenCnics.add(cnic);
      validRows.push(rowObj);
    } else {
      invalidRows.push(rowObj);
    }
  });

  return { validRows, invalidRows, totalRows: rawRows.length };
}

export function validateProductImport(rawRows: any[], existingProducts: Product[] = []): ImportValidationResult<Partial<Product>> {
  const validRows: ParsedImportRow<Partial<Product>>[] = [];
  const invalidRows: ParsedImportRow<Partial<Product>>[] = [];
  const seenSkus = new Set(existingProducts.map(p => String(p.sku || '').trim().toLowerCase()).filter(Boolean));

  rawRows.forEach((row, idx) => {
    const errors: string[] = [];
    const name = String(row['Product Name'] || row['name'] || '').trim();
    const category = String(row['Category'] || 'Electronics').trim();
    const brand = String(row['Brand'] || 'General').trim();
    const cost = Number(row['Cost Price'] || row['purchasePrice']) || 0;
    const retail = Number(row['Retail Price'] || row['retailPrice']) || 0;
    const sku = String(row['SKU'] || `SKU-${Date.now().toString().slice(-4)}-${idx}`).trim();

    if (!name) errors.push('Product Name is required');
    if (cost <= 0) errors.push('Cost Price must be greater than 0');
    if (retail <= 0) errors.push('Retail Price must be greater than 0');
    if (sku && seenSkus.has(sku.toLowerCase())) {
      errors.push(`Duplicate SKU (${sku})`);
    }

    const productData: Partial<Product> = {
      name,
      category,
      brand,
      modelNumber: String(row['Model Number'] || 'STD').trim(),
      sku,
      barcode: String(row['Barcode'] || `${Math.floor(100000000000 + Math.random() * 900000000000)}`).trim(),
      unit: 'Unit',
      purchasePrice: cost,
      retailPrice: retail,
      minSalePrice: cost * 1.05,
      stockQuantity: Number(row['Stock Quantity']) || 0,
      minStockLevel: Number(row['Min Stock Level']) || 3,
      warrantyMonths: Number(row['Warranty Months']) || 12,
      hasSerialTracking: String(row['Has Serial Tracking']).toUpperCase() === 'YES',
      serials: []
    };

    const rowObj: ParsedImportRow<Partial<Product>> = {
      rowNumber: idx + 2,
      data: productData,
      isValid: errors.length === 0,
      errors
    };

    if (errors.length === 0) {
      if (sku) seenSkus.add(sku.toLowerCase());
      validRows.push(rowObj);
    } else {
      invalidRows.push(rowObj);
    }
  });

  return { validRows, invalidRows, totalRows: rawRows.length };
}

export function processCustomerExcelBuffer(buffer: ArrayBuffer) {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.SheetNames[0];
  const rawRows: any[] = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheet]);
  const validation = validateCustomerImport(rawRows);

  const errors: { row: number; column: string; message: string; rawValue?: any }[] = [];
  validation.invalidRows.forEach(r => {
    r.errors.forEach(err => {
      errors.push({ row: r.rowNumber, column: 'Customer Info', message: err });
    });
  });

  const fullCustomers: Customer[] = validation.validRows.map((r, i) => ({
    id: `CUST-${Date.now().toString().slice(-4)}-${i}`,
    name: r.data.name || 'Unknown',
    fatherName: r.data.fatherName || '',
    phone: r.data.phone || '',
    whatsapp: r.data.whatsapp || r.data.phone || '',
    cnic: r.data.cnic || '35202-0000000-0',
    address: r.data.address || '',
    city: r.data.city || 'Lahore',
    openingBalance: r.data.openingBalance || 0,
    currentBalance: r.data.currentBalance || 0,
    creditLimit: r.data.creditLimit || 200000,
    customerType: r.data.customerType || 'Retail',
    createdAt: r.data.createdAt || new Date().toISOString().split('T')[0]
  }));

  return {
    success: errors.length === 0,
    validRows: fullCustomers,
    errors,
    totalRows: rawRows.length
  };
}

export function processProductExcelBuffer(buffer: ArrayBuffer) {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.SheetNames[0];
  const rawRows: any[] = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheet]);
  const validation = validateProductImport(rawRows);

  const errors: { row: number; column: string; message: string; rawValue?: any }[] = [];
  validation.invalidRows.forEach(r => {
    r.errors.forEach(err => {
      errors.push({ row: r.rowNumber, column: 'Product Info', message: err });
    });
  });

  const fullProducts: Product[] = validation.validRows.map((r, i) => ({
    id: `PROD-${Date.now().toString().slice(-4)}-${i}`,
    name: r.data.name || 'Unnamed Product',
    category: r.data.category || 'General',
    brand: r.data.brand || 'General',
    modelNumber: r.data.modelNumber || 'STD',
    sku: r.data.sku || `SKU-${Date.now().toString().slice(-4)}-${i}`,
    barcode: r.data.barcode || `${Math.floor(100000000000 + Math.random() * 900000000000)}`,
    unit: 'Unit',
    purchasePrice: r.data.purchasePrice || 0,
    retailPrice: r.data.retailPrice || 0,
    minSalePrice: r.data.minSalePrice || (r.data.purchasePrice || 0) * 1.05,
    stockQuantity: r.data.stockQuantity || 0,
    minStockLevel: r.data.minStockLevel || 3,
    warrantyMonths: r.data.warrantyMonths || 12,
    hasSerialTracking: r.data.hasSerialTracking ?? false,
    serials: []
  }));

  return {
    success: errors.length === 0,
    validRows: fullProducts,
    errors,
    totalRows: rawRows.length
  };
}

// ---------------- FULL ERP WORKBOOK BACKUP & DISASTER RECOVERY ----------------

const BACKUP_SHEET_COLLECTIONS = [
  'customers',
  'suppliers',
  'employees',
  'products',
  'warehouses',
  'stockTransfers',
  'stockAdjustments',
  'purchases',
  'purchaseReturns',
  'sales',
  'salesReturns',
  'installments',
  'installmentCommitments',
  'accounts',
  'vouchers',
  'cheques',
  'targets',
  'tasks',
  'attendance',
  'visitors',
  'auditLogs',
] as const;

export function sortKeysDeep(value: any): any {
  if (Array.isArray(value)) {
    return value.map(sortKeysDeep);
  }
  if (value && typeof value === 'object') {
    const sorted: Record<string, any> = {};
    for (const key of Object.keys(value).sort()) {
      if (value[key] !== undefined) {
        sorted[key] = sortKeysDeep(value[key]);
      }
    }
    return sorted;
  }
  return value;
}

export function normalizeSnapshotForChecksum(snapshot: Record<string, any>): Record<string, any> {
  const normalized: Record<string, any> = {
    settings: snapshot?.settings || {},
  };
  for (const key of BACKUP_SHEET_COLLECTIONS) {
    normalized[key] = Array.isArray(snapshot?.[key]) ? snapshot[key] : [];
  }
  return sortKeysDeep(normalized);
}

export async function computeCanonicalSnapshotChecksum(snapshot: Record<string, any>): Promise<string> {
  return computeSha256Hex(JSON.stringify(normalizeSnapshotForChecksum(snapshot)));
}

export async function computeSha256Hex(input: string): Promise<string> {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoder = new TextEncoder();
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', encoder.encode(input));
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }
  // Node / test fallback using node:crypto if WebCrypto is missing, else deterministic FNV/Murmur hash
  if (typeof globalThis !== 'undefined' && (globalThis as any).crypto?.subtle) {
    const encoder = new TextEncoder();
    const hashBuffer = await (globalThis as any).crypto.subtle.digest('SHA-256', encoder.encode(input));
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export function buildBackupWorkbook(snapshot: Record<string, any>): {
  wb: XLSX.WorkBook;
  normalizedSnapshot: Record<string, any>;
  recordCount: number;
} {
  const wb = XLSX.utils.book_new();
  let recordCount = 0;

  for (const key of BACKUP_SHEET_COLLECTIONS) {
    const rows = Array.isArray(snapshot[key]) ? snapshot[key] : [];
    recordCount += rows.length;
    const flattened = rows.map((row: any) => {
      const out: Record<string, any> = {};
      for (const [k, v] of Object.entries(row || {})) {
        if (v === undefined) continue;
        out[k] = typeof v === 'object' && v !== null ? JSON.stringify(sortKeysDeep(v)) : v;
      }
      return out;
    });
    const ws = XLSX.utils.json_to_sheet(flattened.length > 0 ? flattened : [{ _empty: true }]);
    XLSX.utils.book_append_sheet(wb, ws, key.slice(0, 31));
  }

  return {
    wb,
    normalizedSnapshot: normalizeSnapshotForChecksum(snapshot),
    recordCount,
  };
}

export async function exportFullWorkbookBackup(snapshot: Record<string, any>, prefix = 'WR_Electronics_ERP_Backup'): Promise<{
  fileName: string;
  checksum: string;
  recordCount: number;
}> {
  const { wb, normalizedSnapshot, recordCount } = buildBackupWorkbook(snapshot);
  const checksum = await computeCanonicalSnapshotChecksum(normalizedSnapshot);
  const metaSheet = XLSX.utils.json_to_sheet([
    {
      exportedAt: new Date().toISOString(),
      recordCount,
      checksum,
      version: '2.6-enterprise',
      settingsJson: JSON.stringify(normalizedSnapshot.settings || {}),
    },
  ]);
  XLSX.utils.book_append_sheet(wb, metaSheet, '_BackupMeta');

  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const fileName = `${prefix}_${stamp}.xlsx`;
  XLSX.writeFile(wb, fileName);

  return { fileName, checksum, recordCount };
}

export function exportCollectionToCSV(rows: any[], fileName: string): void {
  const ws = XLSX.utils.json_to_sheet(rows.length > 0 ? rows : [{ _empty: true }]);
  const csv = XLSX.utils.sheet_to_csv(ws);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${fileName}_${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function parseBackupWorkbookBuffer(buffer: ArrayBuffer): Promise<{
  snapshot: Record<string, any>;
  checksum: string;
  expectedChecksum?: string;
  recordCount: number;
}> {
  const wb = XLSX.read(buffer, { type: 'array' });
  const rawSnapshot: Record<string, any> = {};
  let expectedChecksum: string | undefined;
  let recordCount = 0;

  for (const sheetName of wb.SheetNames) {
    const rawRows: any[] = XLSX.utils.sheet_to_json(wb.Sheets[sheetName]);
    if (sheetName === '_BackupMeta') {
      const meta = rawRows[0];
      if (meta?.checksum) expectedChecksum = String(meta.checksum);
      if (meta?.settingsJson) {
        try {
          rawSnapshot.settings = JSON.parse(meta.settingsJson);
        } catch {
          // ignore
        }
      }
      continue;
    }

    const parsedRows = rawRows
      .filter(r => !r._empty)
      .map(r => {
        const obj: Record<string, any> = {};
        for (const [k, v] of Object.entries(r)) {
          if (typeof v === 'string' && (v.startsWith('[') || v.startsWith('{'))) {
            try {
              obj[k] = JSON.parse(v);
              continue;
            } catch {
              // keep string
            }
          }
          obj[k] = v;
        }
        return obj;
      });

    rawSnapshot[sheetName] = parsedRows;
    recordCount += parsedRows.length;
  }

  const snapshot = normalizeSnapshotForChecksum(rawSnapshot);
  const checksum = await computeCanonicalSnapshotChecksum(snapshot);
  return { snapshot, checksum, expectedChecksum, recordCount };
}

export async function parseBackupWorkbookForRestore(file: File): Promise<{
  snapshot: Record<string, any>;
  checksum: string;
  expectedChecksum?: string;
  recordCount: number;
}> {
  const buffer = await file.arrayBuffer();
  return parseBackupWorkbookBuffer(buffer);
}

// ---------------- MONTHLY SUMMARY & DWR DATA EXPORTS ----------------

import type {
  InstallmentAgingBreakdown,
  MonthlyCycleSummaryReport,
} from '../types/erp';
import type { OracleMigrationSnapshot } from './oracleDumpMigration';

export function buildMonthlySummaryWorkbook(
  report: MonthlyCycleSummaryReport,
  aging?: InstallmentAgingBreakdown
): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();
  const summaryRows = [
    { Metric: 'Report Period', Value: report.periodLabel },
    { Metric: 'Start Date', Value: report.startDate || 'All Time' },
    { Metric: 'End Date', Value: report.endDate || 'All Time' },
    { Metric: 'Total Sales Invoices', Value: report.salesCount },
    { Metric: 'Cash / Retail Sales (PKR)', Value: report.cashSalesTotal },
    { Metric: 'Wholesale / Credit Sales (PKR)', Value: report.wholesaleSalesTotal },
    { Metric: 'Gross Sales (PKR)', Value: report.grossSalesTotal },
    { Metric: 'Sales Returns (PKR)', Value: report.salesReturnsTotal },
    { Metric: 'Net Sales (PKR)', Value: report.netSalesTotal },
    { Metric: 'Cost of Goods Sold - COGS (PKR)', Value: report.cogsTotal },
    { Metric: 'Gross Profit (PKR)', Value: report.grossProfit },
    { Metric: 'Daily Shop Expenses (PKR)', Value: report.dailyExpensesTotal },
    { Metric: 'Other Operating Expenses (PKR)', Value: report.otherExpensesTotal },
    { Metric: 'Total Expenses [COGS + Operating] (PKR)', Value: report.totalExpenses },
    { Metric: 'Net Profit (PKR)', Value: report.netProfit },
    { Metric: 'Net Margin (%)', Value: report.netMarginPct },
    { Metric: 'Stock Purchases (PKR)', Value: report.purchasesTotal },
    { Metric: 'Purchase Returns (PKR)', Value: report.purchaseReturnsTotal },
    { Metric: 'Installment & Khata Recoveries In (PKR)', Value: report.recoveriesIn },
    { Metric: 'Vendor Payments Out (PKR)', Value: report.vendorPaymentsOut },
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), 'Monthly_Summary');

  if (aging) {
    const agingSummary = [
      { Bucket: 'Overdue (Prior to Today)', Count: aging.overdue.count, Accounts: aging.overdue.accountsCount, 'Amount (PKR)': aging.overdue.amount },
      { Bucket: 'Due Today', Count: aging.dueToday.count, Accounts: aging.dueToday.accountsCount, 'Amount (PKR)': aging.dueToday.amount },
      { Bucket: 'Upcoming (Current Month)', Count: aging.upcoming.count, Accounts: aging.upcoming.accountsCount, 'Amount (PKR)': aging.upcoming.amount },
      { Bucket: 'Collected This Month', Count: aging.collectedThisMonthCount, Accounts: aging.activeAccountsCount, 'Amount (PKR)': aging.collectedThisMonth },
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(agingSummary), 'Aging_Summary');

    const agingRows = aging.allItems.map(item => ({
      'Bucket': item.bucket.toUpperCase(),
      'A/C #': item.accountNumber,
      'Customer': item.customerName,
      'Phone': item.customerPhone,
      'Product': item.productName,
      'Qist #': item.installmentNumber,
      'Due Date': item.dueDate,
      'Amount (PKR)': item.amount,
      'Days Delta': item.daysDelta,
    }));
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(agingRows.length > 0 ? agingRows : [{ Status: 'No Pending Dues in Cycle' }]),
      'Installment_Schedule'
    );
  }

  return wb;
}

export function exportMonthlySummaryWorkbook(
  report: MonthlyCycleSummaryReport,
  aging?: InstallmentAgingBreakdown
): string {
  const wb = buildMonthlySummaryWorkbook(report, aging);
  const stamp = new Date().toISOString().slice(0, 10);
  const fileName = `WR_Monthly_Summary_${report.monthKey}_${stamp}.xlsx`;
  XLSX.writeFile(wb, fileName);
  return fileName;
}

export function exportMonthlySummaryToCSV(report: MonthlyCycleSummaryReport): void {
  const rows = [
    {
      Period: report.periodLabel,
      Sales_Count: report.salesCount,
      Cash_Sales_PKR: report.cashSalesTotal,
      Wholesale_Sales_PKR: report.wholesaleSalesTotal,
      Sales_Returns_PKR: report.salesReturnsTotal,
      Net_Sales_PKR: report.netSalesTotal,
      COGS_PKR: report.cogsTotal,
      Daily_Expenses_PKR: report.dailyExpensesTotal,
      Operating_Expenses_PKR: report.operatingExpensesTotal,
      Total_Expenses_PKR: report.totalExpenses,
      Net_Profit_PKR: report.netProfit,
      Net_Margin_Pct: report.netMarginPct,
      Purchases_PKR: report.purchasesTotal,
      Recoveries_In_PKR: report.recoveriesIn,
    },
  ];
  exportCollectionToCSV(rows, `WR_Monthly_Summary_${report.monthKey}`);
}

export function buildDwrMigrationWorkbook(migration: OracleMigrationSnapshot): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();

  const formsRows = (migration.alChanges?.forms || []).map(f => ({
    'A/C #': f.acno,
    'Old A/C': f.oldAcc || '',
    'Form Date': f.date1,
    'Type': f.typeForm,
    'Customer': f.cname,
    'Father Name': f.cfname || '',
    'Mobile': f.cmobile,
    'NIC': f.cnewnic,
    'Address': f.cresadd,
    'Item': f.mixItem,
    'Engine #': f.engNo || '',
    'Chassis #': f.chNo || '',
    'Total (PKR)': f.total,
    'Advance (PKR)': f.advance,
    'Monthly (PKR)': f.noOfMonth > 0 ? Math.round((f.total - f.advance) / f.noOfMonth) : 0,
    'Months': f.noOfMonth,
    'Sector': f.sector,
    'Guarantor 1': f.g1Name,
    'Guarantor 1 Phone': f.g1Phres,
    'Guarantor 2': f.g2Name,
    'Guarantor 2 Phone': f.g2Phoff,
    'Commitment': f.commitment,
    'Ref Officer': f.refName,
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(formsRows.length > 0 ? formsRows : [{ _empty: true }]),
    'DWR_FORM_Accounts'
  );

  const slipRows = (migration.alChanges?.recoverySlips || []).map(s => ({
    'Slip #': s.slip,
    'SR #': s.srno,
    'A/C #': s.acno,
    'Date': s.date1,
    'Orig Date': s.originalDate || '',
    'Customer': s.cname,
    'Address': s.address,
    'Amount (PKR)': s.amount,
    'Collector': s.refRcv,
    'Remarks / Item': s.remarks,
    'DWR User': s.userName,
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(slipRows.length > 0 ? slipRows : [{ _empty: true }]),
    'DWR_SLIP_DTL_Recoveries'
  );

  const debitRows = (migration.alChanges?.debits || []).map(d => ({
    'A/C #': d.acno,
    'Due Date': d.dudate,
    'Monthly (PKR)': d.monthly,
    'Action': d.action,
    'Active Schedule': d.netActive ? 'YES' : 'DELETED',
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(debitRows.length > 0 ? debitRows : [{ _empty: true }]),
    'DWR_DEBIT_Schedules'
  );

  const cashRows = (migration.alChanges?.cashSales || []).map(c => ({
    'SR #': c.srno,
    'Date': c.date1,
    'Customer': c.cname,
    'Mobile': c.mobile,
    'Item Code': c.itcode,
    'Item': c.itemName,
    'Qty': c.qty,
    'Rate (PKR)': c.saleRate,
    'Received (PKR)': c.cashReceive,
    'Type': c.btype,
    'Remarks': c.remarks,
  }));
  if (cashRows.length > 0) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(cashRows), 'DWR_CASH_Sales');
  }

  const partyRows = (migration.trialBalanceParties || []).map(p => ({
    'Party / Dealer Name': p.name,
    'Type': p.accountType,
    'Legacy Opening (PKR)': p.openingBalance ?? '',
    'Legacy Debit (PKR)': p.debit,
    'Legacy Credit (PKR)': p.credit,
    'Running Balance (PKR)': p.runningBalance,
  }));
  if (partyRows.length > 0) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(partyRows), 'DWR_TRAIL_BAL_Dealers');
  }

  const stockRows = (migration.stockItems || []).map(item => ({
    'Item Code': item.itcode,
    'Item Description': item.name,
    'Sale Rate (PKR)': item.saleRate ?? '',
    'Legacy Balance': item.bal ?? '',
    'Stock Value (PKR)': item.stockValue ?? '',
  }));
  if (stockRows.length > 0) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(stockRows), 'DWR_STOCK_Items');
  }

  const receiptRows = (migration.dealerReceipts || []).map(r => ({
    'SR #': r.srno,
    'Date': r.date,
    'Ref Inv': r.refInv,
    'Dealer ID': r.dealerId,
    'Dealer Name': r.dealerName,
    'Amount (PKR)': r.amount,
    'Narration': r.narration,
    'Bill #': r.billNo ?? '',
    'User': r.userName,
    'Branch': r.brCode,
  }));
  if (receiptRows.length > 0) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(receiptRows), 'DWR_REC_DealerReceipts');
  }

  const purchaseRows = (migration.purchaseRecords || []).map(p => ({
    'Invoice SR #': p.srno,
    'Date': p.date,
    'Line #': p.lineNo,
    'Item Code': p.itcode ?? '',
    'Godown': p.godown,
    'Qty': p.qty,
    'Sale Rate (PKR)': p.saleRate ?? '',
    'Engine #': p.engNo,
    'Chassis #': p.chNo,
    'Serial #': p.serialNo,
    'Dealer ID': p.dealerId,
    'CO Ref': p.coRef,
    'User': p.userName,
    'Remarks': p.remarks,
    'Commitment': p.commitment,
    'Cell #': p.cellNo,
    'Sales Person': p.salePerson,
  }));
  if (purchaseRows.length > 0) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(purchaseRows), 'DWR_PUR_Vehicles');
  }

  const targetRows = (migration.dwrTargets || []).map(t => ({
    'SR #': t.srno,
    'Type': t.stype,
    'Branch': t.brCode,
    'Month': t.monthCode,
    'Target (PKR)': t.targetAmount,
  }));
  if (targetRows.length > 0) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(targetRows), 'DWR_TARGETS');
  }

  const chequeRows = (migration.cheques || []).map(c => ({
    'SR #': c.srno,
    'Cheque Date': c.chequeDate,
    'Cheque #': c.chequeNo,
    'Status': c.status,
    'Amount (PKR)': c.amount,
    'Dealer ID': c.dealerId,
    'Category': c.category,
  }));
  if (chequeRows.length > 0) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(chequeRows), 'DWR_SCH_Cheques');
  }

  const cashInvoiceRows = (migration.cashInvoices || []).map(c => ({
    'SR #': c.srno,
    'Bill #': c.billNo,
    'Date': c.date,
    'Entry Date': c.currDt,
    'Customer': c.customerName,
    'Phone': c.phone,
    'CNIC / Alt': c.cnicOrAlt,
    'Mode': c.paymentMode,
    'Sales Person': c.salesPerson,
    'Cash Amount (PKR)': c.cashAmount ?? '',
    'Other / Exchange (PKR)': c.otherAmount,
    'Address': c.address,
    'Remarks': c.remarks,
    'User': c.userName,
    'Branch': c.brCode,
  }));
  if (cashInvoiceRows.length > 0) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(cashInvoiceRows), 'DWR_CASH_MST_Invoices');
  }

  const legacyDebitRows = (migration.legacyDebitAccounts || []).map(a => ({
    'A/C #': a.acno,
    'Monthly (PKR)': a.monthly,
    'Total Months': a.totalMonths,
    'Paid': a.paidCount,
    'Unpaid': a.unpaidCount,
    'Blank': a.blankCount,
    'First Due Date': a.firstDueDate,
    'Last Due Date': a.lastDueDate,
    'Latest Balance': a.latestBalance ?? '',
    'Branch': a.brCode,
    'Legacy Date Typo Fixed': a.hasLegacyDateTypo ? 'YES (0223->2023)' : 'NO',
  }));
  for (const loop of migration.batch4Summary?.anomalousLoops || []) {
    legacyDebitRows.push({
      'A/C #': `${loop.acno} (LOOP SUMMARY)`,
      'Monthly (PKR)': loop.monthly,
      'Total Months': loop.rowCount,
      'Paid': 0,
      'Unpaid': 0,
      'Blank': loop.rowCount,
      'First Due Date': loop.firstDueDate,
      'Last Due Date': loop.lastDueDate,
      'Latest Balance': '',
      'Branch': loop.brCode,
      'Legacy Date Typo Fixed': loop.note,
    });
  }
  if (legacyDebitRows.length > 0) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(legacyDebitRows), 'DWR_DEBIT_Accounts');
  }

  const cashDtlRows = (migration.cashDetailLines || []).map(c => ({
    'SR #': c.srno,
    'Date': c.date,
    'Godown': c.godown,
    'Item Code': c.itcode,
    'Item Name': c.itemName,
    'Qty': c.qty,
    'Sale Rate (PKR)': c.saleRate,
    'Line Value (PKR)': Math.round((c.qty || 0) * (c.saleRate || 0)),
    'Engine / Exchange Note': c.engNo,
    'Chassis / Status': c.chNo,
    'Reg No (Plate)': c.regNo,
    'Serial No': c.serialNo,
    'Colour': c.colour,
    'Branch': c.brCode,
    'Source Batch': c.sourceBatch,
  }));
  if (cashDtlRows.length > 0) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(cashDtlRows), 'DWR_CASH_DTL_Items');
  }

  const b5FormRows = (migration.batch5Forms || []).map(f => ({
    'A/C #': f.acno,
    'Old A/C': f.oldAcc,
    'Customer': f.cname,
    'Father': f.cfname,
    'Mobile': f.cmobile,
    'CNIC': f.cnewnic,
    'Address': f.cresadd,
    'Sector': f.sector,
    'Type': f.typeForm,
    'Item': f.mixItem,
    'Total (PKR)': f.total,
    'Advance (PKR)': f.advance,
    'Months': f.noOfMonth,
    'Date': f.date1,
    'Due Date': f.duedate,
    'Ref': f.refName,
    'Engine No': f.engNo,
    'Chassis No': f.chNo,
    'G1 Name': f.g1Name,
    'G1 Phone': f.g1Phres,
    'G2 Name': f.g2Name,
    'G2 Phone': f.g2Phoff,
    'Commitment': f.commitment,
    'Branch': f.brCode,
    'User': f.userName,
    'Last Action': f.lastAction,
  }));
  if (b5FormRows.length > 0) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(b5FormRows), 'DWR_FORM_Batch5');
  }

  const b5SlipRows = (migration.batch5Slips || []).map(s => ({
    'SR #': s.srno,
    'Slip #': s.slip,
    'A/C #': s.acno,
    'Customer': s.cname,
    'Date': s.date1,
    'Amount (PKR)': s.amount,
    'Type': s.stype,
    'Collector': s.refRcv,
    'Address': s.address,
    'Remarks': s.remarks,
    'Branch': s.brCode,
    'User': s.userName,
  }));
  if (b5SlipRows.length > 0) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(b5SlipRows), 'DWR_SLIP_DTL_Batch5');
  }

  const purMstRows = (migration.batch5PurMst || []).map(p => ({
    'SR #': p.srno,
    'Date': p.date,
    'Dealer ID': p.idAc,
    'CO Ref': p.coRef,
    'Invoice No': p.invoiceNo,
    'DC No': p.dcNo,
    'Remarks': p.remarks,
    'Commitment': p.commitment,
    'Cell No': p.cellNo,
    'Sales Person': p.salePerson,
    'Branch': p.brCode,
    'User': p.userName,
  }));
  if (purMstRows.length > 0) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(purMstRows), 'DWR_PUR_MST_Headers');
  }

  const branchRows = (migration.branches || []).map(b => ({
    'Branch Code': b.brCode,
    'Branch Name': b.name,
    'Address': b.address,
    'Phone 1': b.phone1,
    'Phone 2': b.phone2,
  }));
  if (branchRows.length > 0) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(branchRows), 'DWR_BRANCHES');
  }

  const cashOldItemRows = (migration.cashOldItems || []).map(c => ({
    'SR #': c.srno,
    'Item Code': c.itcode,
    'Qty': c.drQty,
    'Rate (PKR)': c.rate,
    'Value (PKR)': Math.round((c.drQty || 0) * (c.rate || 0) * 100) / 100,
  }));
  if (cashOldItemRows.length > 0) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(cashOldItemRows), 'DWR_CASH_OLD_ITEM');
  }

  const chqInstRows = (migration.chqInstallments || []).map(c => ({
    'SR #': c.srno,
    'A/C #': c.acno,
    'Received Date': c.recDate,
    'Post Date': c.postDate,
    'Bank / Channel': c.bankName,
    'Cheque / Ref #': c.chequeNo,
    'Amount (PKR)': c.amount,
    'Status': c.status,
    'Branch': c.brCode,
  }));
  if (chqInstRows.length > 0) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(chqInstRows), 'DWR_CHQ_INSTALLMENT');
  }

  const dealerRows = (migration.dealersMaster || []).map(d => ({
    'Dealer ID': d.idAc,
    'Name': d.name,
    'Group': d.headName,
    'Contact Person': d.contactPerson,
    'Phone 1': d.cell1,
    'Phone 2': d.cell2,
    'Address': d.address,
    'Area': d.area,
    'Branch Code': d.brCode,
    'Branch Name': d.brName,
    'User': d.userName,
  }));
  if (dealerRows.length > 0) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(dealerRows), 'DWR_DEALERS');
  }

  const dealerOldRows = (migration.dealersOld || []).map(d => ({
    'Dealer ID': d.idAc,
    'Name': d.name,
    'Group': d.headName,
    'Branch Code': d.brCode,
    'Branch Name': d.brName,
    'User': d.userName,
  }));
  if (dealerOldRows.length > 0) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(dealerOldRows), 'DWR_DEALERS_OLD');
  }

  const actRows = (migration.activities || []).map(a => ({
    'Seq #': a.sequenceNo,
    'UCODE': a.ucode,
    'Operator': a.userName,
    'Branch': a.branchCode,
    'Form Path': a.formPath,
    'Action': a.action,
    'Module': a.mappedModule,
    'Request Hash': a.requestId,
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(actRows.length > 0 ? actRows : [{ _empty: true }]),
    'DWR_AL_ACTIVITY'
  );

  const auditRows = (migration.auditTables || []).map(t => ({
    'Table Name': t.tableName,
    'Status': t.status,
    'Details': t.details,
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(auditRows.length > 0 ? auditRows : [{ _empty: true }]),
    'DWR_AL_AUDIT_SETUP'
  );

  return wb;
}

export function exportDwrMigrationWorkbook(migration: OracleMigrationSnapshot): string {
  const wb = buildDwrMigrationWorkbook(migration);
  const stamp = new Date().toISOString().slice(0, 10);
  const fileName = `WR_DWR_Saved_Records_${stamp}.xlsx`;
  XLSX.writeFile(wb, fileName);
  return fileName;
}


