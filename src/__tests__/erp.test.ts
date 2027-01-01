import { beforeEach, describe, expect, it, vi } from 'vitest';

// Provide an isolated in-memory localStorage shim for Vitest Node execution
const memoryStorage = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (key: string) => (memoryStorage.has(key) ? memoryStorage.get(key)! : null),
    setItem: (key: string, val: string) => {
      memoryStorage.set(key, String(val));
    },
    removeItem: (key: string) => {
      memoryStorage.delete(key);
    },
    clear: () => {
      memoryStorage.clear();
    },
  },
  configurable: true,
});

import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as XLSX from 'xlsx';
import { POSReceiptPrintLayout } from '../components/pos/POSReceiptPrintLayout';
import {
  ACCOUNT_IDS,
  buildChequeClearanceVoucher,
  buildInstallmentCreationVoucher,
  buildInstallmentReceiptVoucher,
  buildPurchaseReturnVoucher,
  buildPurchaseVoucher,
  buildSalesReturnVoucher,
  buildSalesVoucher,
  sumVoucherSides,
} from '../services/accounting';
import {
  buildBackupWorkbook,
  buildDwrMigrationWorkbook,
  buildMonthlySummaryWorkbook,
  computeCanonicalSnapshotChecksum,
  computeSha256Hex,
  parseBackupWorkbookBuffer,
  validateCustomerImport,
  validateProductImport,
} from '../services/excelService';
import {
  getFirebaseConfig,
  getFirebaseMissingFields,
  getPublicFirebaseSummary,
  isFirebaseConfigured,
  resolveFirebaseConfig,
} from '../services/firebase';
import {
  buildCloudDocPayload,
} from '../services/firestoreSync';
import {
  adjustProductStock,
  applyCloudCollectionSnapshot,
  bounceChequeWithAccounting,
  clearChequeWithAccounting,
  clearCloudSession,
  clearToProductionEmpty,
  closeInstallmentAccountEarly,
  createInstallmentAccount,
  createPurchaseInvoice,
  createPurchaseReturn,
  createSalesInvoice,
  createSalesReturn,
  createStockTransfer,
  createVoucher,
  deleteCustomer,
  deleteFormSubmissionRecord,
  deleteProduct,
  deleteSupplier,
  deleteTask,
  ensureWholesaleCustomerFromSupplier,
  getAuditLogs,
  getAdminLoginAudits,
  getFormSubmissions,
  getSettings,
  logAuditAction,
  saveSettings,
  getBalanceSheetStatement,
  getBankBookEntries,
  getCashBookEntries,
  getCashFlowStatement,
  getChartOfAccounts,
  getCustomerById,
  getCustomers,
  getCustomerLedgerEntries,
  getDatabaseSnapshot,
  getEmployees,
  getGeneralLedgerEntries,
  getHeadWiseBalanceReport,
  getInstallmentAccounts,
  getInstallmentCommitments,
  getInstallmentReportsData,
  getInventoryReportsData,
  getItemStockLedger,
  getProductById,
  getPurchaseReturns,
  getSales,
  getSupplierById,
  getSuppliers,
  getSupplierLedgerEntries,
  getTasks,
  getUnpaidOverdueMonthsCount,
  getVouchers,
  getNextSaleSequenceRef,
  getOracleMigrationSnapshot,
  hydrateOracleMigrationFromStorage,
  ingestOracleDumpMigration,
  importDatabaseJSON,
  isDemoMode,
  receiveInstallmentPayment,
  submitMonthlyFormRecord,
  reconcileCheque,
  recordCustomerKhataPayment,
  recordDailyShopExpense,
  rescheduleInstallmentPlan,
  reverseVoucher,
  runComprehensiveErpAuditCheck,
  saveCheque,
  saveCustomer,
  saveInstallmentCommitment,
  saveProduct,
  saveSupplier,
  saveTask,
  saveWarehouse,
  getAvailableDashboardMonths,
  getCurrentCalendarMonthKey,
  getDailyDashboardTrend,
  getInstallmentAgingBreakdown,
  getMonthlyCycleSummaryReport,
  getMonthlyDashboardDigest,
  setActiveUser,
  setCloudSessionUser,
  updateCloudSessionUser,
  updateCommitmentStatus,
} from '../services/storage';
import {
  PROVIDED_DWR_BACKUP_DUMP,
  PROVIDED_DWR_COMPLETE_DUMP,
  parseOracleDumpContent,
  searchDwrClientRecords,
} from '../services/oracleDumpMigration';
import { buildInstallmentSchedule } from '../components/installments/InstallmentPlanBuilder';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  buildOpenFullAccessOwnerProfile,
  evaluatePasswordStrength,
  FIREBASE_AUTH_PERSISTENCE_MODE,
  mapFirebaseAuthError,
  resolveAuthenticatedProfile,
  resolveLoginMfaPolicy,
  validateRegistrationInput,
  withTimeout,
} from '../context/AuthContext';
import { computePresenceFromRaw } from '../services/presence';
import { computeEffectiveUserPresence, PRESENCE_STALE_MS } from '../components/admin/SuperAdminView';
import { buildFullOwnerPermissions, ERP_MODULE_DEFINITIONS, getDefaultPermissionsForRole, isOwnerEmail, OWNER_EMAIL, requiresMandatorySuperAdmin2FA } from '../types/rbac';
import type { ChequeRecord, Customer, InstallmentAccount, Product, Supplier } from '../types/erp';

function seedCleanFixtures(): { customer: Customer; supplier: Supplier; product: Product } {
  clearToProductionEmpty();

  const supplier: Supplier = {
    id: 'SUPP-TEST-1',
    companyName: 'Haier Pakistan Distributors',
    contactPerson: 'Tariq Mahmood',
    phone: '0300-1112233',
    address: 'Multan Road',
    city: 'Lahore',
    openingBalance: 0,
    currentBalance: 0,
    paymentTerms: '30 Days Credit',
    createdAt: '2026-11-01',
  };

  const customer: Customer = {
    id: 'CUST-TEST-1',
    name: 'Bilal Ahmed',
    phone: '0321-9988776',
    cnic: '35202-1234567-1',
    address: 'Model Town',
    city: 'Lahore',
    openingBalance: 0,
    currentBalance: 0,
    creditLimit: 500000,
    customerType: 'Credit',
    createdAt: '2026-11-01',
  };

  const product: Product = {
    id: 'PROD-TEST-1',
    name: 'Haier 1.5 Ton DC Inverter AC',
    category: 'Air Conditioners',
    brand: 'Haier',
    modelNumber: 'HSU-18HFT',
    sku: 'HAE-18HFT',
    barcode: '8964001122334',
    unit: 'Unit',
    purchasePrice: 50000,
    retailPrice: 70000,
    minSalePrice: 60000,
    stockQuantity: 0,
    minStockLevel: 2,
    warrantyMonths: 120,
    hasSerialTracking: false,
    serials: [],
  };

  saveSupplier(supplier);
  saveCustomer(customer);
  saveProduct(product);

  return { customer, supplier, product };
}

describe('Al-Madina Electronics ERP — Core Accounting, Inventory & RBAC Suite', () => {
  beforeEach(() => {
    memoryStorage.clear();
    clearCloudSession();
    clearToProductionEmpty();
  });

  it('1. Enforces balanced double-entry vouchers (Debits === Credits) across every transaction builder and posted store voucher', () => {
    const { customer, supplier, product } = seedCleanFixtures();

    // Builder-level checks
    const cashSaleVoucher = buildSalesVoucher(
      {
        id: 'INV-1001',
        invoiceNumber: 'INV-1001',
        customerId: customer.id,
        customerName: customer.name,
        customerPhone: customer.phone,
        saleType: 'Cash',
        date: '2026-11-10',
        items: [
          {
            productId: product.id,
            productName: product.name,
            brand: product.brand,
            modelNumber: product.modelNumber,
            quantity: 1,
            unitPrice: 70000,
            costPrice: 50000,
            discount: 0,
            total: 70000,
          },
        ],
        subTotal: 70000,
        discount: 0,
        tax: 0,
        grandTotal: 70000,
        paidAmount: 70000,
        changeAmount: 0,
        remainingBalance: 0,
        paymentMethod: 'Cash',
        status: 'Completed',
        salesPerson: 'Admin',
      },
      'Admin',
      'uid-1'
    );
    expect(sumVoucherSides(cashSaleVoucher.entries).isBalanced).toBe(true);

    const creditSaleVoucher = buildSalesVoucher(
      {
        id: 'INV-1002',
        invoiceNumber: 'INV-1002',
        customerId: customer.id,
        customerName: customer.name,
        customerPhone: customer.phone,
        saleType: 'Credit',
        date: '2026-11-10',
        items: [
          {
            productId: product.id,
            productName: product.name,
            brand: product.brand,
            modelNumber: product.modelNumber,
            quantity: 2,
            unitPrice: 70000,
            costPrice: 50000,
            discount: 0,
            total: 140000,
          },
        ],
        subTotal: 140000,
        discount: 0,
        tax: 0,
        grandTotal: 140000,
        paidAmount: 40000,
        changeAmount: 0,
        remainingBalance: 100000,
        paymentMethod: 'Bank Transfer',
        status: 'Completed',
        salesPerson: 'Admin',
      },
      'Admin',
      'uid-1'
    );
    expect(sumVoucherSides(creditSaleVoucher.entries).isBalanced).toBe(true);

    const salesReturnCash = buildSalesReturnVoucher(
      {
        id: 'SRTN-1001',
        returnNumber: 'SRTN-1001',
        originalInvoiceNo: 'INV-1001',
        customerId: customer.id,
        customerName: customer.name,
        date: '2026-11-11',
        items: [{ productId: product.id, productName: product.name, quantity: 1, unitPrice: 70000, total: 70000, reason: 'Defective' }],
        grandTotal: 70000,
        refundMethod: 'Cash',
        processedBy: 'Admin',
      },
      50000,
      'Admin',
      'uid-1'
    );
    expect(sumVoucherSides(salesReturnCash.entries).isBalanced).toBe(true);

    const salesReturnCreditNote = buildSalesReturnVoucher(
      {
        id: 'SRTN-1002',
        returnNumber: 'SRTN-1002',
        originalInvoiceNo: 'INV-1002',
        customerId: customer.id,
        customerName: customer.name,
        date: '2026-11-11',
        items: [{ productId: product.id, productName: product.name, quantity: 1, unitPrice: 70000, total: 70000, reason: 'Customer exchange' }],
        grandTotal: 70000,
        refundMethod: 'Credit Note',
        processedBy: 'Admin',
      },
      50000,
      'Admin',
      'uid-1'
    );
    expect(sumVoucherSides(salesReturnCreditNote.entries).isBalanced).toBe(true);

    const purchaseWithFreight = buildPurchaseVoucher(
      {
        id: 'PINV-2001',
        invoiceNumber: 'PINV-2001',
        supplierId: supplier.id,
        supplierName: supplier.companyName,
        date: '2026-11-05',
        items: [
          {
            productId: product.id,
            productName: product.name,
            brand: product.brand,
            modelNumber: product.modelNumber,
            quantity: 10,
            purchasePrice: 50000,
            total: 500000,
          },
        ],
        subTotal: 500000,
        discount: 0,
        tax: 0,
        freightCharges: 15000,
        grandTotal: 515000,
        paidAmount: 215000,
        remainingBalance: 300000,
        paymentMethod: 'Bank Transfer',
        status: 'Received',
        createdBy: 'Admin',
      },
      'Admin',
      'uid-1'
    );
    expect(sumVoucherSides(purchaseWithFreight.entries).isBalanced).toBe(true);

    const prtnDeductPayable = buildPurchaseReturnVoucher(
      {
        id: 'PRTN-2001',
        returnNumber: 'PRTN-2001',
        originalPurchaseNo: 'PINV-2001',
        supplierId: supplier.id,
        supplierName: supplier.companyName,
        date: '2026-11-06',
        items: [{ productId: product.id, productName: product.name, quantity: 2, purchasePrice: 50000, total: 100000, reason: 'Damaged' }],
        grandTotal: 100000,
        refundMethod: 'Deduct Payable',
        processedBy: 'Admin',
      },
      'Admin',
      'uid-1'
    );
    expect(sumVoucherSides(prtnDeductPayable.entries).isBalanced).toBe(true);

    const prtnBankRefund = buildPurchaseReturnVoucher(
      {
        id: 'PRTN-2002',
        returnNumber: 'PRTN-2002',
        originalPurchaseNo: 'PINV-2001',
        supplierId: supplier.id,
        supplierName: supplier.companyName,
        date: '2026-11-06',
        items: [{ productId: product.id, productName: product.name, quantity: 1, purchasePrice: 50000, total: 50000, reason: 'Excess' }],
        grandTotal: 50000,
        refundMethod: 'Bank Refund',
        processedBy: 'Admin',
      },
      'Admin',
      'uid-1'
    );
    expect(sumVoucherSides(prtnBankRefund.entries).isBalanced).toBe(true);

    // End-to-end store postings including installment creation, receipt, early closure & cheque clearing
    createPurchaseInvoice({
      invoiceNumber: 'PINV-STORE-1',
      supplierId: supplier.id,
      supplierName: supplier.companyName,
      date: '2026-11-02',
      items: [
        {
          productId: product.id,
          productName: product.name,
          brand: product.brand,
          modelNumber: product.modelNumber,
          quantity: 10,
          purchasePrice: 50000,
          total: 500000,
        },
      ],
      subTotal: 500000,
      discount: 0,
      tax: 0,
      freightCharges: 10000,
      grandTotal: 510000,
      paidAmount: 110000,
      remainingBalance: 400000,
      paymentMethod: 'Cash',
      status: 'Received',
    });

    const instAccount: Omit<InstallmentAccount, 'id' | 'totalReceived' | 'status' | 'remainingBalance'> = {
      accountNumber: 'INST-TEST-1',
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      customerCnic: customer.cnic,
      customerAddress: customer.address,
      productId: product.id,
      productName: product.name,
      productModel: product.modelNumber,
      salesInvoiceNo: 'INV-INST-1',
      cashPrice: 70000,
      downPayment: 20000,
      financedAmount: 50000,
      markupPercentage: 20,
      markupAmount: 10000,
      totalFinancedPayable: 60000,
      totalPayableWithDown: 80000,
      durationMonths: 6,
      monthlyInstallment: 10000,
      startDate: '2026-11-03',
      firstDueDate: '2026-12-03',
      guarantor1Name: 'Imran Khan',
      guarantor1Phone: '0301-7778889',
      guarantor1Cnic: '35202-7654321-1',
      guarantor1Relation: 'Brother',
      recoveryOfficerId: 'EMP-1',
      recoveryOfficerName: 'Kamran',
      schedule: Array.from({ length: 6 }, (_, i) => ({
        installmentNumber: i + 1,
        dueDate: `2027-0${i + 1}-03`,
        principalAmount: Math.round(50000 / 6),
        markupAmount: Math.round(10000 / 6),
        totalDue: 10000,
        paidAmount: 0,
        remainingAmount: 10000,
        status: 'Upcoming',
      })),
    };

    const instCreationVoucher = buildInstallmentCreationVoucher(
      { ...instAccount, id: 'INST-TEST-1', totalReceived: 20000, remainingBalance: 60000, status: 'Active' },
      'Admin',
      'uid-1'
    );
    expect(sumVoucherSides(instCreationVoucher.entries).isBalanced).toBe(true);

    const createdInst = createInstallmentAccount(instAccount);
    const instReceiptVoucher = buildInstallmentReceiptVoucher(createdInst, 'RCT-101', 5000, 'Cash', 'Admin', 'uid-1');
    expect(sumVoucherSides(instReceiptVoucher.entries).isBalanced).toBe(true);
    receiveInstallmentPayment(createdInst.id, 5000, 'Cash', 'First partial payment');
    closeInstallmentAccountEarly(createdInst.id, 50000, 'Bank', 'Early payoff');

    const cheque: ChequeRecord = {
      id: 'CHQ-TEST-1',
      chequeNumber: '998877',
      type: 'Received',
      bankName: 'Meezan Bank',
      partyName: customer.name,
      amount: 25000,
      issueDate: '2026-11-05',
      chequeDate: '2026-11-10',
      status: 'Deposited',
    };
    expect(sumVoucherSides(buildChequeClearanceVoucher(cheque, '2026-11-11', 'Admin', 'uid-1').entries).isBalanced).toBe(true);
    saveCheque(cheque);
    expect(clearChequeWithAccounting(cheque.id, '2026-11-11')).toBe(true);

    // Every posted voucher stored in the ledger must strictly balance
    const allVouchers = getVouchers();
    expect(allVouchers.length).toBeGreaterThanOrEqual(5);
    for (const v of allVouchers) {
      const totals = sumVoucherSides(v.entries);
      expect(totals.isBalanced).toBe(true);
      expect(totals.debit).toBe(totals.credit);
    }

    // Verify COA reflects net postings without NaN
    const accounts = getChartOfAccounts();
    const freightAcc = accounts.find(a => a.id === ACCOUNT_IDS.FREIGHT_EXPENSE);
    expect(freightAcc?.currentBalance).toBe(10000);
  });

  it('2. Tracks complete inventory lifecycle math (Purchase +10 -> Sale -3 -> Sales Return +1 -> Purchase Return -2 = 6 units & running stock ledger)', () => {
    const { customer, supplier, product } = seedCleanFixtures();

    createPurchaseInvoice({
      invoiceNumber: 'PINV-INV-1',
      supplierId: supplier.id,
      supplierName: supplier.companyName,
      date: '2026-11-01',
      items: [
        {
          productId: product.id,
          productName: product.name,
          brand: product.brand,
          modelNumber: product.modelNumber,
          quantity: 10,
          purchasePrice: 50000,
          total: 500000,
        },
      ],
      subTotal: 500000,
      discount: 0,
      tax: 0,
      freightCharges: 0,
      grandTotal: 500000,
      paidAmount: 500000,
      remainingBalance: 0,
      paymentMethod: 'Cash',
      status: 'Received',
    });
    expect(getProductById(product.id)?.stockQuantity).toBe(10);

    createSalesInvoice({
      invoiceNumber: 'INV-LIFE-1',
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      saleType: 'Cash',
      date: '2026-11-02',
      items: [
        {
          productId: product.id,
          productName: product.name,
          brand: product.brand,
          modelNumber: product.modelNumber,
          quantity: 3,
          unitPrice: 70000,
          costPrice: 50000,
          discount: 0,
          total: 210000,
        },
      ],
      subTotal: 210000,
      discount: 0,
      tax: 0,
      grandTotal: 210000,
      paidAmount: 210000,
      changeAmount: 0,
      remainingBalance: 0,
      paymentMethod: 'Cash',
      salesPerson: 'Cashier',
    });
    expect(getProductById(product.id)?.stockQuantity).toBe(7);

    createSalesReturn({
      returnNumber: 'SRTN-LIFE-1',
      originalInvoiceNo: 'INV-LIFE-1',
      customerId: customer.id,
      customerName: customer.name,
      date: '2026-11-03',
      items: [{ productId: product.id, productName: product.name, quantity: 1, unitPrice: 70000, total: 70000, reason: 'Box damaged' }],
      grandTotal: 70000,
      refundMethod: 'Cash',
    });
    expect(getProductById(product.id)?.stockQuantity).toBe(8);

    createPurchaseReturn({
      returnNumber: 'PRTN-LIFE-1',
      originalPurchaseNo: 'PINV-INV-1',
      supplierId: supplier.id,
      supplierName: supplier.companyName,
      date: '2026-11-04',
      items: [{ productId: product.id, productName: product.name, quantity: 2, purchasePrice: 50000, total: 100000, reason: 'Factory defect' }],
      grandTotal: 100000,
      refundMethod: 'Deduct Payable',
    });

    expect(getProductById(product.id)?.stockQuantity).toBe(6);

    const stockLedger = getItemStockLedger(product.id);
    expect(stockLedger).toHaveLength(4);
    expect(stockLedger.map(r => r.qtyIn - r.qtyOut)).toEqual([10, -3, 1, -2]);
    expect(stockLedger[stockLedger.length - 1].runningQty).toBe(6);
  });

  it('3. Updates customer and supplier balances & party ledger entries accurately across Credit Sales, Credit Notes & Debit Notes', () => {
    const { customer, supplier, product } = seedCleanFixtures();

    // Purchase 4 units @ 50,000 = 200,000; pay 50,000 -> Payable = 150,000
    createPurchaseInvoice({
      invoiceNumber: 'PINV-PARTY-1',
      supplierId: supplier.id,
      supplierName: supplier.companyName,
      date: '2026-11-02',
      items: [
        {
          productId: product.id,
          productName: product.name,
          brand: product.brand,
          modelNumber: product.modelNumber,
          quantity: 4,
          purchasePrice: 50000,
          total: 200000,
        },
      ],
      subTotal: 200000,
      discount: 0,
      tax: 0,
      freightCharges: 0,
      grandTotal: 200000,
      paidAmount: 50000,
      remainingBalance: 150000,
      paymentMethod: 'Cash',
      status: 'Received',
    });
    expect(getSupplierById(supplier.id)?.currentBalance).toBe(150000);

    // Purchase Return of 1 unit @ 50,000 with 'Deduct Payable' -> Payable = 100,000
    createPurchaseReturn({
      returnNumber: 'PRTN-PARTY-1',
      originalPurchaseNo: 'PINV-PARTY-1',
      supplierId: supplier.id,
      supplierName: supplier.companyName,
      date: '2026-11-03',
      items: [{ productId: product.id, productName: product.name, quantity: 1, purchasePrice: 50000, total: 50000, reason: 'Shortage' }],
      grandTotal: 50000,
      refundMethod: 'Deduct Payable',
    });
    expect(getSupplierById(supplier.id)?.currentBalance).toBe(100000);

    const supplierLedger = getSupplierLedgerEntries(supplier.id);
    expect(supplierLedger.some(e => e.voucherType === 'Purchase Return' && e.voucherNo === 'PRTN-PARTY-1' && e.debit === 50000)).toBe(true);

    // Credit Sale of 2 units @ 70,000 = 140,000; paid 40,000 -> Customer Receivable = 100,000
    createSalesInvoice({
      invoiceNumber: 'INV-PARTY-1',
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      saleType: 'Credit',
      date: '2026-11-04',
      items: [
        {
          productId: product.id,
          productName: product.name,
          brand: product.brand,
          modelNumber: product.modelNumber,
          quantity: 2,
          unitPrice: 70000,
          costPrice: 50000,
          discount: 0,
          total: 140000,
        },
      ],
      subTotal: 140000,
      discount: 0,
      tax: 0,
      grandTotal: 140000,
      paidAmount: 40000,
      changeAmount: 0,
      remainingBalance: 100000,
      paymentMethod: 'Cash',
      salesPerson: 'Manager',
    });
    expect(getCustomerById(customer.id)?.currentBalance).toBe(100000);

    // Sales Return of 1 unit @ 70,000 via 'Credit Note' -> Receivable = 30,000
    createSalesReturn({
      returnNumber: 'SRTN-PARTY-1',
      originalInvoiceNo: 'INV-PARTY-1',
      customerId: customer.id,
      customerName: customer.name,
      date: '2026-11-05',
      items: [{ productId: product.id, productName: product.name, quantity: 1, unitPrice: 70000, total: 70000, reason: 'Exchange' }],
      grandTotal: 70000,
      refundMethod: 'Credit Note',
    });
    expect(getCustomerById(customer.id)?.currentBalance).toBe(30000);

    const customerLedger = getCustomerLedgerEntries(customer.id);
    expect(customerLedger.some(e => e.voucherType === 'Sales Return' && e.voucherNo === 'SRTN-PARTY-1' && e.credit === 70000)).toBe(true);
  });

  it('4. Handles Installment schedule generation, partial installment payments, and early account closure', () => {
    const { customer, product } = seedCleanFixtures();

    const account = createInstallmentAccount({
      accountNumber: 'INST-SCH-1',
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      customerCnic: customer.cnic,
      customerAddress: customer.address,
      productId: product.id,
      productName: product.name,
      productModel: product.modelNumber,
      salesInvoiceNo: 'INV-INST-SCH',
      cashPrice: 70000,
      downPayment: 10000,
      financedAmount: 60000,
      markupPercentage: 20,
      markupAmount: 12000,
      totalFinancedPayable: 72000,
      totalPayableWithDown: 82000,
      durationMonths: 6,
      monthlyInstallment: 12000,
      startDate: '2026-11-01',
      firstDueDate: '2026-12-01',
      guarantor1Name: 'Zain Ali',
      guarantor1Phone: '0300-5554443',
      guarantor1Cnic: '35202-2223334-1',
      guarantor1Relation: 'Uncle',
      recoveryOfficerId: 'EMP-2',
      recoveryOfficerName: 'Salman',
      schedule: Array.from({ length: 6 }, (_, idx) => ({
        installmentNumber: idx + 1,
        dueDate: `2027-0${idx + 1}-01`,
        principalAmount: 10000,
        markupAmount: 2000,
        totalDue: 12000,
        paidAmount: 0,
        remainingAmount: 12000,
        status: 'Upcoming',
      })),
    });

    expect(account.remainingBalance).toBe(72000);
    expect(account.status).toBe('Active');
    expect(account.schedule).toHaveLength(6);

    // Pay partial PKR 5,000 toward 12,000 first installment
    const partialRes = receiveInstallmentPayment(account.id, 5000, 'Cash', 'Partial installment');
    expect(partialRes.updatedAccount.schedule[0].status).toBe('Partially Paid');
    expect(partialRes.updatedAccount.schedule[0].paidAmount).toBe(5000);
    expect(partialRes.updatedAccount.schedule[0].remainingAmount).toBe(7000);
    expect(partialRes.updatedAccount.remainingBalance).toBe(67000);

    // Close account early with negotiated settlement
    const closedRes = closeInstallmentAccountEarly(account.id, 60000, 'Bank', 'Settled early with markup waiver');
    expect(closedRes.updatedAccount.remainingBalance).toBe(0);
    expect(closedRes.updatedAccount.status).toBe('Closed Early');
    expect(closedRes.updatedAccount.schedule.every(s => s.status === 'Paid')).toBe(true);
    expect(getCustomerById(customer.id)?.currentBalance).toBe(0);
  });

  it('5. Enforces RBAC permission boundaries across roles and produces deterministic SHA-256 backup checksums', async () => {
    const cashierPerms = getDefaultPermissionsForRole('Cashier');
    const managerPerms = getDefaultPermissionsForRole('Manager');
    const ownerPerms = buildFullOwnerPermissions();

    // Cashier cannot view/manage Owner Admin, Settings, Audit, or Purchase Returns
    expect(cashierPerms.admin).toBeUndefined();
    expect(cashierPerms.settings).toBeUndefined();
    expect(cashierPerms.audit).toBeUndefined();
    expect(cashierPerms.pos).toContain('CREATE');
    expect(cashierPerms.pos).not.toContain('DELETE');

    // Manager can view/approve returns & inventory but cannot access Owner Super Admin DR
    expect(managerPerms.admin).toBeUndefined();
    expect(managerPerms.salesReturns).toContain('APPROVE');
    expect(managerPerms.purchaseReturns).toContain('APPROVE');

    // Owner has full matrix across all 21 modules & all 7 actions
    expect(ownerPerms.admin).toEqual(['VIEW', 'CREATE', 'EDIT', 'DELETE', 'EXPORT', 'APPROVE', 'MANAGE']);
    expect(Object.keys(ownerPerms)).toHaveLength(21);

    // Deterministic SHA-256 checksum
    const hashA = await computeSha256Hex('{"org":"al-madina-main","v":1}');
    const hashB = await computeSha256Hex('{"org":"al-madina-main","v":1}');
    const hashC = await computeSha256Hex('{"org":"al-madina-main","v":2}');
    expect(hashA).toBe(hashB);
    expect(hashA).not.toBe(hashC);
    expect(hashA.length).toBeGreaterThanOrEqual(8);
  });

  it('6. Validates Firebase project/database configuration and preserves real ERP records in Excel validators & snapshots', () => {
    const fbCfg = getFirebaseConfig();
    expect(isFirebaseConfigured()).toBe(true);
    expect(fbCfg.projectId).toBe('gen-lang-client-0548186480');
    expect(fbCfg.firestoreDatabaseId).toBe('ai-studio-perfectcodestudi-ce3ea4e0-4acf-4f2d-b4f8-2bf81e5e637b');
    expect(fbCfg.apiKey).not.toContain('"');
    expect(fbCfg.apiKey).not.toContain(',');

    // Clean production VITE_FIREBASE_* override for al-madina-electronics works WITHOUT VITE_FIREBASE_DATABASE_ID
    // and never inherits gen-lang-client-0548186480's custom firestoreDatabaseId
    const prodCfg = resolveFirebaseConfig({
      VITE_FIREBASE_API_KEY: 'AIzaTestProdKey123',
      VITE_FIREBASE_AUTH_DOMAIN: 'al-madina-electronics.firebaseapp.com',
      VITE_FIREBASE_PROJECT_ID: 'al-madina-electronics',
      VITE_FIREBASE_STORAGE_BUCKET: 'al-madina-electronics.firebasestorage.app',
      VITE_FIREBASE_MESSAGING_SENDER_ID: '1056981234846',
      VITE_FIREBASE_APP_ID: '1:1056981234846:web:test',
    });
    expect(prodCfg.projectId).toBe('al-madina-electronics');
    expect(prodCfg.authDomain).toBe('al-madina-electronics.firebaseapp.com');
    expect(prodCfg.apiKey).toBe('AIzaTestProdKey123');
    expect(prodCfg.storageBucket).toBe('al-madina-electronics.firebasestorage.app');
    expect(prodCfg.messagingSenderId).toBe('1056981234846');
    expect(prodCfg.appId).toBe('1:1056981234846:web:test');
    expect(prodCfg.firestoreDatabaseId).toBeUndefined();
    expect(prodCfg.oAuthClientId).toBeUndefined();

    // Bundled config containing projectId "al-madina-electronics" with empty Web SDK fields
    // merges cleanly with VITE_FIREBASE_* env vars even if VITE_FIREBASE_PROJECT_ID is omitted
    const emptyBundledMergedCfg = resolveFirebaseConfig(
      {
        VITE_FIREBASE_API_KEY: 'AIzaExternalKey999',
        VITE_FIREBASE_APP_ID: '1:1056981234846:web:merged',
        VITE_FIREBASE_MESSAGING_SENDER_ID: '1056981234846',
      },
      {
        projectId: 'al-madina-electronics',
        apiKey: '',
        authDomain: '',
        storageBucket: '',
        messagingSenderId: '',
        appId: '',
      }
    );
    expect(emptyBundledMergedCfg.projectId).toBe('al-madina-electronics');
    expect(emptyBundledMergedCfg.apiKey).toBe('AIzaExternalKey999');
    expect(emptyBundledMergedCfg.authDomain).toBe('al-madina-electronics.firebaseapp.com');
    expect(emptyBundledMergedCfg.storageBucket).toBe('al-madina-electronics.firebasestorage.app');
    expect(emptyBundledMergedCfg.appId).toBe('1:1056981234846:web:merged');
    expect(getFirebaseMissingFields(emptyBundledMergedCfg)).toEqual([]);

    // Empty bundled config + empty env explicitly reports all missing VITE_FIREBASE_* fields
    const unconfiguredCfg = resolveFirebaseConfig({}, { projectId: 'al-madina-electronics', apiKey: '', authDomain: '', appId: '' });
    expect(getFirebaseMissingFields(unconfiguredCfg)).toEqual(['VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_APP_ID']);

    // Malformed shell-style quoted/comma env vars fall back cleanly to firebase-applet-config.json
    const malformedFallbackCfg = resolveFirebaseConfig({
      VITE_FIREBASE_PROJECT_ID: '"al-madina-electronics",',
      VITE_FIREBASE_API_KEY: '"AIzaBroken",',
    });
    expect(malformedFallbackCfg.projectId).toBe('gen-lang-client-0548186480');

    // Clean production snapshot should have 0 fabricated records
    clearToProductionEmpty();
    const emptySnap = getDatabaseSnapshot();
    expect(emptySnap.customers).toHaveLength(0);
    expect(emptySnap.products).toHaveLength(0);
    expect(emptySnap.sales).toHaveLength(0);

    // Seed real records in production mode: verify memory snapshot has records and localStorage has ZERO production data
    const { customer, product } = seedCleanFixtures();
    expect(memoryStorage.size).toBe(0);
    const populatedSnap = getDatabaseSnapshot();
    expect(populatedSnap.customers).toHaveLength(1);
    expect(populatedSnap.customers[0].id).toBe(customer.id);
    expect(populatedSnap.products).toHaveLength(1);
    expect(populatedSnap.products[0].sku).toBe(product.sku);

    // Validate Excel row validation rejects invalid rows and preserves valid rows
    const custValidation = validateCustomerImport([
      { 'Full Name': 'Usman Raza', 'Mobile Phone': '0300-4455667', 'CNIC Number': '35202-9999999-1', 'Credit Limit': 150000 },
      { 'Full Name': '', 'Mobile Phone': '' },
    ]);
    expect(custValidation.validRows).toHaveLength(1);
    expect(custValidation.invalidRows).toHaveLength(1);
    expect(custValidation.validRows[0].data.name).toBe('Usman Raza');

    const prodValidation = validateProductImport([
      { 'Product Name': 'Dawlance Refrigerator', Category: 'Refrigerators', Brand: 'Dawlance', 'Cost Price': 95000, 'Retail Price': 115000, 'Stock Quantity': 5 },
      { 'Product Name': 'Broken Item', 'Cost Price': 0, 'Retail Price': 0 },
    ]);
    expect(prodValidation.validRows).toHaveLength(1);
    expect(prodValidation.invalidRows).toHaveLength(1);
    expect(prodValidation.validRows[0].data.retailPrice).toBe(115000);
  });

  it('7. Prevents duplicate invoices, SKUs, and Excel import rows while supporting full CRUD deletes', () => {
    const { customer, supplier, product } = seedCleanFixtures();

    // Duplicate SKU on new product ID is rejected
    expect(() =>
      saveProduct({
        ...product,
        id: 'PROD-DUPE-SKU',
        sku: 'hae-18hft',
      })
    ).toThrow(/Duplicate SKU/i);

    // Purchase invoice created once; duplicate invoiceNumber rejected cleanly without double-stocking
    createPurchaseInvoice({
      invoiceNumber: 'PINV-UNIQ-1',
      supplierId: supplier.id,
      supplierName: supplier.companyName,
      date: '2026-11-12',
      items: [
        {
          productId: product.id,
          productName: product.name,
          brand: product.brand,
          modelNumber: product.modelNumber,
          quantity: 5,
          purchasePrice: 50000,
          total: 250000,
        },
      ],
      subTotal: 250000,
      discount: 0,
      tax: 0,
      freightCharges: 0,
      grandTotal: 250000,
      paidAmount: 250000,
      remainingBalance: 0,
      paymentMethod: 'Cash',
      status: 'Received',
    });

    expect(() =>
      createPurchaseInvoice({
        invoiceNumber: 'PINV-UNIQ-1',
        supplierId: supplier.id,
        supplierName: supplier.companyName,
        date: '2026-11-12',
        items: [
          {
            productId: product.id,
            productName: product.name,
            brand: product.brand,
            modelNumber: product.modelNumber,
            quantity: 5,
            purchasePrice: 50000,
            total: 250000,
          },
        ],
        subTotal: 250000,
        discount: 0,
        tax: 0,
        freightCharges: 0,
        grandTotal: 250000,
        paidAmount: 250000,
        remainingBalance: 0,
        paymentMethod: 'Cash',
        status: 'Received',
      })
    ).toThrow(/Duplicate Purchase Invoice/i);
    expect(getProductById(product.id)?.stockQuantity).toBe(5);

    // Sales invoice created once; duplicate invoiceNumber rejected cleanly
    createSalesInvoice({
      invoiceNumber: 'INV-UNIQ-1',
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      saleType: 'Cash',
      date: '2026-11-12',
      items: [
        {
          productId: product.id,
          productName: product.name,
          brand: product.brand,
          modelNumber: product.modelNumber,
          quantity: 2,
          unitPrice: 70000,
          costPrice: 50000,
          discount: 0,
          total: 140000,
        },
      ],
      subTotal: 140000,
      discount: 0,
      tax: 0,
      grandTotal: 140000,
      paidAmount: 140000,
      changeAmount: 0,
      remainingBalance: 0,
      paymentMethod: 'Cash',
      salesPerson: 'Cashier',
    });

    expect(() =>
      createSalesInvoice({
        invoiceNumber: 'INV-UNIQ-1',
        customerId: customer.id,
        customerName: customer.name,
        customerPhone: customer.phone,
        saleType: 'Cash',
        date: '2026-11-12',
        items: [
          {
            productId: product.id,
            productName: product.name,
            brand: product.brand,
            modelNumber: product.modelNumber,
            quantity: 2,
            unitPrice: 70000,
            costPrice: 50000,
            discount: 0,
            total: 140000,
          },
        ],
        subTotal: 140000,
        discount: 0,
        tax: 0,
        grandTotal: 140000,
        paidAmount: 140000,
        changeAmount: 0,
        remainingBalance: 0,
        paymentMethod: 'Cash',
        salesPerson: 'Cashier',
      })
    ).toThrow(/Duplicate Sales Invoice/i);
    expect(getProductById(product.id)?.stockQuantity).toBe(3);

    // Excel duplicate row checks
    const dupCustCheck = validateCustomerImport([
      { 'Full Name': 'Ali One', 'Mobile Phone': '0300-8889990', 'CNIC Number': '35202-1111111-1' },
      { 'Full Name': 'Ali Duplicate', 'Mobile Phone': '0300-8889990', 'CNIC Number': '35202-2222222-2' },
    ]);
    expect(dupCustCheck.validRows).toHaveLength(1);
    expect(dupCustCheck.invalidRows).toHaveLength(1);
    expect(dupCustCheck.invalidRows[0].errors[0]).toMatch(/Duplicate Mobile Phone/i);

    const dupProdCheck = validateProductImport([
      { 'Product Name': 'Item A', SKU: 'SKU-DUP-1', 'Cost Price': 1000, 'Retail Price': 1500 },
      { 'Product Name': 'Item B', SKU: 'sku-dup-1', 'Cost Price': 2000, 'Retail Price': 2500 },
    ]);
    expect(dupProdCheck.validRows).toHaveLength(1);
    expect(dupProdCheck.invalidRows).toHaveLength(1);
    expect(dupProdCheck.invalidRows[0].errors[0]).toMatch(/Duplicate SKU/i);

    // Full CRUD deletes remove records cleanly
    saveTask({
      id: 'TSK-TEST-1',
      title: 'Check AC Inventory',
      description: 'Verify compressor tags',
      assignedTo: 'Floor Manager',
      assignedBy: 'Owner',
      category: 'Stock & Warehouse',
      priority: 'High',
      dueDate: '2026-11-20',
      progressPercent: 10,
      status: 'Pending',
      createdAt: '2026-11-12',
    });
    expect(getTasks().some(t => t.id === 'TSK-TEST-1')).toBe(true);
    deleteTask('TSK-TEST-1');
    expect(getTasks().some(t => t.id === 'TSK-TEST-1')).toBe(false);

    deleteCustomer(customer.id);
    expect(getCustomerById(customer.id)).toBeUndefined();
    deleteProduct(product.id);
    expect(getProductById(product.id)).toBeUndefined();
    deleteSupplier(supplier.id);
    expect(getSupplierById(supplier.id)).toBeUndefined();
  });

  it('8. Matches canonical SHA-256 checksums across .xlsx export/import round-trip and preserves newer records on recovery', async () => {
    const { customer, product } = seedCleanFixtures();
    const snapshot = getDatabaseSnapshot();
    const { wb, normalizedSnapshot, recordCount } = buildBackupWorkbook(snapshot);
    const exportedChecksum = await computeCanonicalSnapshotChecksum(normalizedSnapshot);

    const metaSheet = XLSX.utils.json_to_sheet([
      {
        exportedAt: '2026-11-15T10:00:00.000Z',
        recordCount,
        checksum: exportedChecksum,
        version: '2.6-enterprise',
        settingsJson: JSON.stringify(normalizedSnapshot.settings || {}),
      },
    ]);
    XLSX.utils.book_append_sheet(wb, metaSheet, '_BackupMeta');

    const xlsxArray = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
    const parsed = await parseBackupWorkbookBuffer(xlsxArray);

    expect(parsed.expectedChecksum).toBe(exportedChecksum);
    expect(parsed.checksum).toBe(exportedChecksum);
    expect(parsed.recordCount).toBe(recordCount);

    // Simulate newer edits occurring after backup snapshot was taken
    saveCustomer({
      ...customer,
      name: 'Bilal Ahmed (Newer Cloud Edit)',
      creditLimit: 900000,
    });
    const newerUpdatedAt = new Date(Date.now() + 60_000).toISOString();
    saveCustomer({
      ...getCustomerById(customer.id)!,
      updatedAt: newerUpdatedAt,
    } as Customer);

    // Delete product locally to verify recovery brings back missing record WITHOUT overwriting newer customer
    deleteProduct(product.id);
    expect(getProductById(product.id)).toBeUndefined();

    const restoredOk = importDatabaseJSON(JSON.stringify(parsed.snapshot));
    expect(restoredOk).toBe(true);
    expect(getProductById(product.id)?.sku).toBe(product.sku);
    expect(getCustomerById(customer.id)?.name).toBe('Bilal Ahmed (Newer Cloud Edit)');
    expect(getCustomerById(customer.id)?.creditLimit).toBe(900000);
  });

  it('9. Maps Firebase login errors clearly and disables demo mode fallback', () => {
    expect(isDemoMode()).toBe(false);
    expect(mapFirebaseAuthError({ code: 'auth/invalid-email' }, 'email')).toContain('Invalid Email');
    expect(mapFirebaseAuthError({ code: 'auth/wrong-password' }, 'email')).toContain('Wrong Password');
    expect(mapFirebaseAuthError({ code: 'auth/invalid-credential' }, 'email')).toContain('Wrong Password');
    expect(mapFirebaseAuthError({ code: 'auth/popup-closed-by-user' }, 'google')).toContain('Google Sign-In Failed');
    expect(mapFirebaseAuthError({ code: 'auth/network-request-failed' }, 'email')).toContain('Network Error');
    expect(mapFirebaseAuthError({ code: 'auth/configuration-missing' }, 'email')).toContain('Firebase Configuration Missing');

    // Stripped bundled config ({}) + stale gen-lang-client authDomain still locks to al-madina-electronics.firebaseapp.com
    const strippedProdCfg = resolveFirebaseConfig(
      {
        VITE_FIREBASE_PROJECT_ID: 'al-madina-electronics',
        VITE_FIREBASE_AUTH_DOMAIN: 'gen-lang-client-0548186480.firebaseapp.com',
        VITE_FIREBASE_API_KEY: 'AIzaProdOnlyKey',
        VITE_FIREBASE_APP_ID: '1:999:web:prod',
      },
      {}
    );
    expect(strippedProdCfg.projectId).toBe('al-madina-electronics');
    expect(strippedProdCfg.authDomain).toBe('al-madina-electronics.firebaseapp.com');
    expect(strippedProdCfg.storageBucket).toBe('al-madina-electronics.firebasestorage.app');
    expect(strippedProdCfg.firestoreDatabaseId).toBeUndefined();

    // Summary never exposes raw apiKey secret
    const summary = getPublicFirebaseSummary();
    expect(summary).not.toHaveProperty('apiKey');
    expect(typeof summary.apiKeyConfigured).toBe('boolean');
  });

  it('10. Rejects negative stock for non-Owners and allows explicit Owner negative stock override with audit note', () => {
    const { customer, product } = seedCleanFixtures();
    saveProduct({ ...product, stockQuantity: 2 });

    // Non-Owner cannot adjust or sell below 0 even if allowNegativeStock is passed
    setActiveUser({
      id: 'cashier-1',
      uid: 'cashier-1',
      name: 'Cashier Ali',
      email: 'cashier@almadina.pk',
      role: 'Cashier',
      phone: '0300-0000001',
      active: true,
      lastLogin: '2026-11-15',
    });

    expect(() => adjustProductStock(product.id, -5, 'Unauthorized reduction')).toThrow(/Insufficient stock/i);
    expect(() =>
      adjustProductStock(product.id, -5, 'Unauthorized override attempt', { allowNegativeStock: true })
    ).toThrow(/Insufficient stock/i);

    expect(() =>
      createSalesInvoice(
        {
          invoiceNumber: 'INV-NEG-FAIL',
          customerId: customer.id,
          customerName: customer.name,
          customerPhone: customer.phone,
          saleType: 'Cash',
          date: '2026-11-15',
          items: [
            {
              productId: product.id,
              productName: product.name,
              brand: product.brand,
              modelNumber: product.modelNumber,
              quantity: 5,
              unitPrice: 70000,
              costPrice: 50000,
              discount: 0,
              total: 350000,
            },
          ],
          subTotal: 350000,
          discount: 0,
          tax: 0,
          grandTotal: 350000,
          paidAmount: 350000,
          changeAmount: 0,
          remainingBalance: 0,
          paymentMethod: 'Cash',
          salesPerson: 'Cashier Ali',
        },
        { allowNegativeStock: true }
      )
    ).toThrow(/Insufficient stock/i);
    expect(getProductById(product.id)?.stockQuantity).toBe(2);

    // Owner override succeeds cleanly and records [Owner Negative Stock Override]
    setActiveUser({
      id: 'owner-1',
      uid: 'owner-1',
      name: 'WR Electronics Official',
      email: 'wrelectronicsofficial@gmail.com',
      role: 'Owner',
      phone: '0300-0000000',
      active: true,
      lastLogin: '2026-11-15',
    });

    const adj = adjustProductStock(product.id, -5, 'Owner count override', { allowNegativeStock: true });
    expect(adj?.newQty).toBe(-3);
    expect(getProductById(product.id)?.stockQuantity).toBe(-3);

    const sale = createSalesInvoice(
      {
        invoiceNumber: 'INV-NEG-OK',
        customerId: customer.id,
        customerName: customer.name,
        customerPhone: customer.phone,
        saleType: 'Cash',
        date: '2026-11-15',
        items: [
          {
            productId: product.id,
            productName: product.name,
            brand: product.brand,
            modelNumber: product.modelNumber,
            quantity: 2,
            unitPrice: 70000,
            costPrice: 50000,
            discount: 0,
            total: 140000,
          },
        ],
        subTotal: 140000,
        discount: 0,
        tax: 0,
        grandTotal: 140000,
        paidAmount: 140000,
        changeAmount: 0,
        remainingBalance: 0,
        paymentMethod: 'Cash',
        salesPerson: 'Owner Al-Madina',
      },
      { allowNegativeStock: true }
    );
    expect(sale.notes).toContain('[Owner Negative Stock Override]');
    expect(getProductById(product.id)?.stockQuantity).toBe(-5);
  });

  it('11. Supports double-entry voucher reversal and restores standalone customer/supplier balances', () => {
    const { customer, supplier, product } = seedCleanFixtures();
    saveProduct({ ...product, stockQuantity: 10 });

    // Credit sale leaves 100,000 customer receivable
    createSalesInvoice({
      invoiceNumber: 'INV-REV-1',
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      saleType: 'Credit',
      date: '2026-11-10',
      items: [
        {
          productId: product.id,
          productName: product.name,
          brand: product.brand,
          modelNumber: product.modelNumber,
          quantity: 2,
          unitPrice: 70000,
          costPrice: 50000,
          discount: 0,
          total: 140000,
        },
      ],
      subTotal: 140000,
      discount: 0,
      tax: 0,
      grandTotal: 140000,
      paidAmount: 40000,
      changeAmount: 0,
      remainingBalance: 100000,
      paymentMethod: 'Cash',
      salesPerson: 'Admin',
    });
    expect(getCustomerById(customer.id)?.currentBalance).toBe(100000);

    const cashBeforeReceipt = getChartOfAccounts().find(a => a.id === ACCOUNT_IDS.CASH)?.currentBalance || 0;

    // Standalone Receive Voucher for 25,000 reduces customer receivable to 75,000
    const rv = createVoucher({
      voucherNumber: 'RV-TEST-1',
      date: '2026-11-11',
      voucherType: 'Receive Voucher',
      partyId: customer.id,
      partyType: 'Customer',
      partyName: customer.name,
      paymentMethod: 'Cash',
      amount: 25000,
      narration: 'Cash recovery from customer',
      entries: [
        { accountId: ACCOUNT_IDS.CASH, accountName: 'Cash in Hand', debit: 25000, credit: 0 },
        { accountId: ACCOUNT_IDS.ACCOUNTS_RECEIVABLE, accountName: 'Accounts Receivable', debit: 0, credit: 25000 },
      ],
    });
    expect(getCustomerById(customer.id)?.currentBalance).toBe(75000);
    expect(getChartOfAccounts().find(a => a.id === ACCOUNT_IDS.CASH)?.currentBalance).toBe(cashBeforeReceipt + 25000);

    // Reverse the Receive Voucher: cancels original, restores Cash & Customer Balance back to 100,000
    const reversal = reverseVoucher(rv.id, 'Wrong customer selected');
    expect(sumVoucherSides(reversal.entries).isBalanced).toBe(true);
    expect(getVouchers().find(v => v.id === rv.id)?.status).toBe('Cancelled');
    expect(getVouchers().find(v => v.id === rv.id)?.reversedByVoucherId).toBe(reversal.id);
    expect(getCustomerById(customer.id)?.currentBalance).toBe(100000);
    expect(getChartOfAccounts().find(a => a.id === ACCOUNT_IDS.CASH)?.currentBalance).toBe(cashBeforeReceipt);
    expect(() => reverseVoucher(rv.id, 'Duplicate reversal')).toThrow(/already been reversed/i);

    // Standalone Supplier Payment Voucher + reversal
    createPurchaseInvoice({
      invoiceNumber: 'PINV-REV-1',
      supplierId: supplier.id,
      supplierName: supplier.companyName,
      date: '2026-11-10',
      items: [
        {
          productId: product.id,
          productName: product.name,
          brand: product.brand,
          modelNumber: product.modelNumber,
          quantity: 2,
          purchasePrice: 50000,
          total: 100000,
        },
      ],
      subTotal: 100000,
      discount: 0,
      tax: 0,
      freightCharges: 0,
      grandTotal: 100000,
      paidAmount: 0,
      remainingBalance: 100000,
      paymentMethod: 'Cash',
      status: 'Received',
    });
    expect(getSupplierById(supplier.id)?.currentBalance).toBe(100000);

    const pv = createVoucher({
      voucherNumber: 'PV-TEST-1',
      date: '2026-11-12',
      voucherType: 'Payment Voucher',
      partyId: supplier.id,
      partyType: 'Supplier',
      partyName: supplier.companyName,
      paymentMethod: 'Cash',
      amount: 40000,
      narration: 'Supplier installment payment',
      entries: [
        { accountId: ACCOUNT_IDS.ACCOUNTS_PAYABLE, accountName: 'Accounts Payable', debit: 40000, credit: 0 },
        { accountId: ACCOUNT_IDS.CASH, accountName: 'Cash in Hand', debit: 0, credit: 40000 },
      ],
    });
    expect(getSupplierById(supplier.id)?.currentBalance).toBe(60000);
    reverseVoucher(pv.id, 'Cheque issued instead');
    expect(getSupplierById(supplier.id)?.currentBalance).toBe(100000);
  });

  it('12. Builds chronological Customer & Supplier ledgers with standalone vouchers and bounced cheques matching balances', () => {
    const { customer, supplier, product } = seedCleanFixtures();
    saveProduct({ ...product, stockQuantity: 10 });

    createPurchaseInvoice({
      invoiceNumber: 'PINV-LED-1',
      supplierId: supplier.id,
      supplierName: supplier.companyName,
      date: '2026-11-02',
      items: [
        {
          productId: product.id,
          productName: product.name,
          brand: product.brand,
          modelNumber: product.modelNumber,
          quantity: 2,
          purchasePrice: 50000,
          total: 100000,
        },
      ],
      subTotal: 100000,
      discount: 0,
      tax: 0,
      freightCharges: 0,
      grandTotal: 100000,
      paidAmount: 20000,
      remainingBalance: 80000,
      paymentMethod: 'Bank Transfer',
      status: 'Received',
    });

    createVoucher({
      voucherNumber: 'PV-LED-1',
      date: '2026-11-05',
      voucherType: 'Payment Voucher',
      partyId: supplier.id,
      partyType: 'Supplier',
      partyName: supplier.companyName,
      paymentMethod: 'Bank',
      amount: 30000,
      narration: 'Mid-month supplier settlement',
      entries: [
        { accountId: ACCOUNT_IDS.ACCOUNTS_PAYABLE, accountName: 'Accounts Payable', debit: 30000, credit: 0 },
        { accountId: ACCOUNT_IDS.MEEZAN_BANK, accountName: 'Meezan Bank', debit: 0, credit: 30000 },
      ],
    });

    const suppLedger = getSupplierLedgerEntries(supplier.id);
    expect(suppLedger[suppLedger.length - 1].balance).toBe(getSupplierById(supplier.id)?.currentBalance);
    expect(suppLedger[suppLedger.length - 1].balance).toBe(50000);

    createSalesInvoice({
      invoiceNumber: 'INV-LED-1',
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      saleType: 'Credit',
      date: '2026-11-03',
      items: [
        {
          productId: product.id,
          productName: product.name,
          brand: product.brand,
          modelNumber: product.modelNumber,
          quantity: 1,
          unitPrice: 70000,
          costPrice: 50000,
          discount: 0,
          total: 70000,
        },
      ],
      subTotal: 70000,
      discount: 0,
      tax: 0,
      grandTotal: 70000,
      paidAmount: 10000,
      changeAmount: 0,
      remainingBalance: 60000,
      paymentMethod: 'Cash',
      salesPerson: 'Admin',
    });

    createVoucher({
      voucherNumber: 'RV-LED-1',
      date: '2026-11-06',
      voucherType: 'Receive Voucher',
      partyId: customer.id,
      partyType: 'Customer',
      partyName: customer.name,
      paymentMethod: 'Cash',
      amount: 15000,
      narration: 'Standalone cash recovery',
      entries: [
        { accountId: ACCOUNT_IDS.CASH, accountName: 'Cash in Hand', debit: 15000, credit: 0 },
        { accountId: ACCOUNT_IDS.ACCOUNTS_RECEIVABLE, accountName: 'Accounts Receivable', debit: 0, credit: 15000 },
      ],
    });

    const custLedger = getCustomerLedgerEntries(customer.id);
    expect(custLedger.map(r => r.date)).toEqual([...custLedger.map(r => r.date)].sort());
    expect(custLedger[custLedger.length - 1].balance).toBe(getCustomerById(customer.id)?.currentBalance);
    expect(custLedger[custLedger.length - 1].balance).toBe(45000);
  });

  it('13. Clears cheques to specific bank, supports reconciliation, and reverses cleared cheques on bounce', () => {
    const { customer } = seedCleanFixtures();
    saveCustomer({ ...customer, currentBalance: 50000 });

    const cheque: ChequeRecord = {
      id: 'CHQ-LIFE-1',
      chequeNumber: '445566',
      type: 'Received',
      bankName: 'Bank Alfalah',
      bankAccountId: ACCOUNT_IDS.ALFALAH_BANK,
      partyId: customer.id,
      partyType: 'Customer',
      partyName: customer.name,
      amount: 30000,
      issueDate: '2026-11-10',
      chequeDate: '2026-11-11',
      status: 'Deposited',
    };
    saveCheque(cheque);

    expect(clearChequeWithAccounting(cheque.id, '2026-11-12', ACCOUNT_IDS.ALFALAH_BANK)).toBe(true);
    expect(getCustomerById(customer.id)?.currentBalance).toBe(20000);
    expect(getChartOfAccounts().find(a => a.id === ACCOUNT_IDS.ALFALAH_BANK)?.currentBalance).toBe(30000);

    expect(reconcileCheque(cheque.id, '2026-11-13', true)).toBe(true);

    // Bounce after clearance reverses bank credit & restores customer receivable
    expect(bounceChequeWithAccounting(cheque.id, '2026-11-15', 'Insufficient funds')).toBe(true);
    expect(getCustomerById(customer.id)?.currentBalance).toBe(50000);
    expect(getChartOfAccounts().find(a => a.id === ACCOUNT_IDS.ALFALAH_BANK)?.currentBalance).toBe(0);
    expect(bounceChequeWithAccounting(cheque.id, '2026-11-16', 'Already bounced')).toBe(false);
  });

  it('14. Manages warehouses, stock transfers, damaged stock entries, and chronological item stock ledger', () => {
    const { supplier, product } = seedCleanFixtures();
    const whMain = saveWarehouse({ id: 'WH-MAIN', name: 'Main Showroom', code: 'MAIN', city: 'Lahore', address: 'Hall Road', isDefault: true, active: true });
    const whGodown = saveWarehouse({ id: 'WH-GODOWN', name: 'Godown #2', code: 'GDN2', city: 'Lahore', address: 'Peco Road', active: true });

    saveProduct({
      ...product,
      openingStock: 4,
      stockQuantity: 4,
      warehouseId: whMain.id,
      warehouseName: whMain.name,
    });

    createPurchaseInvoice({
      invoiceNumber: 'PINV-WH-1',
      supplierId: supplier.id,
      supplierName: supplier.companyName,
      date: '2026-11-05',
      items: [
        {
          productId: product.id,
          productName: product.name,
          brand: product.brand,
          modelNumber: product.modelNumber,
          quantity: 6,
          purchasePrice: 50000,
          total: 300000,
        },
      ],
      subTotal: 300000,
      discount: 0,
      tax: 0,
      freightCharges: 0,
      grandTotal: 300000,
      paidAmount: 300000,
      remainingBalance: 0,
      paymentMethod: 'Cash',
      status: 'Received',
    });

    expect(() =>
      createStockTransfer({
        transferNumber: 'STRF-BAD',
        date: '2026-11-06',
        productId: product.id,
        productName: product.name,
        quantity: 2,
        fromWarehouseId: whMain.id,
        fromWarehouseName: whMain.name,
        toWarehouseId: whMain.id,
        toWarehouseName: whMain.name,
      })
    ).toThrow(/must be different/i);

    const tr = createStockTransfer({
      transferNumber: 'STRF-1',
      date: '2026-11-06',
      productId: product.id,
      productName: product.name,
      quantity: 4,
      fromWarehouseId: whMain.id,
      fromWarehouseName: whMain.name,
      toWarehouseId: whGodown.id,
      toWarehouseName: whGodown.name,
    });
    expect(tr.quantity).toBe(4);
    expect(getProductById(product.id)?.warehouseId).toBe(whGodown.id);

    adjustProductStock(product.id, -2, 'Transit casing dent', { adjustmentType: 'Damaged' });
    expect(getProductById(product.id)?.stockQuantity).toBe(8);
    expect(getProductById(product.id)?.damagedQuantity).toBe(2);

    const ledger = getItemStockLedger(product.id);
    expect(ledger.map(r => r.type)).toEqual(['Opening Balance', 'Purchase In', 'Transfer Out', 'Damaged Out']);
    expect(ledger[ledger.length - 1].runningQty).toBe(8);
  });

  it('15. Reschedules installment plans while preserving paid installments and tracks customer commitments', () => {
    const { customer, product } = seedCleanFixtures();
    const account = createInstallmentAccount({
      accountNumber: 'INST-RES-1',
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      customerCnic: customer.cnic,
      customerAddress: customer.address,
      locationSector: 'Johar Town',
      mobile2: '0333-1122334',
      profession: 'Government Employee',
      referenceName: 'Haji Akram',
      slipNo: 'SLP-901',
      productId: product.id,
      productName: product.name,
      productModel: product.modelNumber,
      salesInvoiceNo: 'INV-RES-1',
      cashPrice: 70000,
      downPayment: 10000,
      financedAmount: 60000,
      markupPercentage: 20,
      markupAmount: 12000,
      totalFinancedPayable: 72000,
      totalPayableWithDown: 82000,
      durationMonths: 6,
      monthlyInstallment: 12000,
      startDate: '2026-11-01',
      firstDueDate: '2026-12-01',
      guarantor1Name: 'Zain Ali',
      guarantor1Phone: '0300-5554443',
      guarantor1Cnic: '35202-2223334-1',
      guarantor1Relation: 'Brother',
      guarantor2Name: 'Nadeem Tariq',
      guarantor2Phone: '0322-7776665',
      guarantor2Cnic: '35202-8889990-1',
      guarantor2Relation: 'Colleague',
      recoveryOfficerId: 'EMP-2',
      recoveryOfficerName: 'Salman',
      schedule: Array.from({ length: 6 }, (_, idx) => ({
        installmentNumber: idx + 1,
        dueDate: `2027-0${idx + 1}-01`,
        principalAmount: 10000,
        markupAmount: 2000,
        totalDue: 12000,
        paidAmount: 0,
        remainingAmount: 12000,
        status: 'Upcoming',
      })),
    });

    receiveInstallmentPayment(account.id, 12000, 'Cash', 'Paid installment #1');
    const rescheduled = rescheduleInstallmentPlan(account.id, 5, '2027-03-01', 'Salary cycle changed');
    expect(rescheduled.schedule).toHaveLength(6);
    expect(rescheduled.schedule[0].status).toBe('Paid');
    expect(rescheduled.schedule[1].dueDate).toBe('2027-03-01');
    expect(rescheduled.rescheduleHistory).toHaveLength(1);
    const pendingSum = rescheduled.schedule
      .filter(s => s.status !== 'Paid')
      .reduce((sum, s) => sum + s.remainingAmount, 0);
    expect(pendingSum).toBe(60000);

    const cmt = saveInstallmentCommitment({
      installmentAccountId: account.id,
      accountNumber: account.accountNumber,
      customerId: customer.id,
      customerName: account.customerName,
      customerPhone: account.customerPhone,
      commitmentDate: '2027-02-28',
      promisedAmount: 12000,
      officerName: 'Salman',
      remarks: 'Promised transfer before month end',
      status: 'Pending',
    });
    expect(getInstallmentCommitments()).toHaveLength(1);
    updateCommitmentStatus(cmt.id, 'Fulfilled');
    expect(getInstallmentCommitments()[0].status).toBe('Fulfilled');
  });

  it('16. Produces balanced Head-Wise Trial Balance, Balance Sheet, Cash Flow, Cash/Bank Books, and General Ledger', () => {
    const { customer, supplier, product } = seedCleanFixtures();
    saveProduct({ ...product, stockQuantity: 0 });

    createPurchaseInvoice({
      invoiceNumber: 'PINV-FS-1',
      supplierId: supplier.id,
      supplierName: supplier.companyName,
      date: '2026-11-01',
      items: [
        {
          productId: product.id,
          productName: product.name,
          brand: product.brand,
          modelNumber: product.modelNumber,
          quantity: 5,
          purchasePrice: 50000,
          total: 250000,
        },
      ],
      subTotal: 250000,
      discount: 0,
      tax: 0,
      freightCharges: 0,
      grandTotal: 250000,
      paidAmount: 100000,
      remainingBalance: 150000,
      paymentMethod: 'Bank Transfer',
      status: 'Received',
    });

    createSalesInvoice({
      invoiceNumber: 'INV-FS-1',
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      saleType: 'Cash',
      date: '2026-11-05',
      items: [
        {
          productId: product.id,
          productName: product.name,
          brand: product.brand,
          modelNumber: product.modelNumber,
          quantity: 2,
          unitPrice: 70000,
          costPrice: 50000,
          discount: 0,
          total: 140000,
        },
      ],
      subTotal: 140000,
      discount: 0,
      tax: 0,
      grandTotal: 140000,
      paidAmount: 140000,
      changeAmount: 0,
      remainingBalance: 0,
      paymentMethod: 'Cash',
      salesPerson: 'Admin',
    });

    const trial = getHeadWiseBalanceReport();
    expect(trial.isBalanced).toBe(true);
    expect(trial.totalDebit).toBe(trial.totalCredit);

    const bs = getBalanceSheetStatement();
    expect(bs.isBalanced).toBe(true);
    expect(bs.assetsTotal).toBe(bs.liabilitiesAndEquityTotal);
    expect(bs.netIncome).toBe(40000); // 140k revenue - 100k COGS

    const cf = getCashFlowStatement();
    expect(cf.operatingInflows).toBe(140000);
    expect(cf.operatingOutflows).toBe(100000);
    expect(cf.netOperatingCashFlow).toBe(40000);

    const cashBook = getCashBookEntries();
    expect(cashBook).toHaveLength(1);
    expect(cashBook[0].runningBalance).toBe(140000);

    const bankBook = getBankBookEntries(ACCOUNT_IDS.MEEZAN_BANK);
    expect(bankBook).toHaveLength(1);
    expect(bankBook[0].runningBalance).toBe(-100000);

    const gl = getGeneralLedgerEntries();
    expect(gl.length).toBeGreaterThanOrEqual(4);
  });

  it('17. Populates all 10 Inventory report datasets and all 20 Installment report datasets accurately', () => {
    const { customer, product } = seedCleanFixtures();
    saveWarehouse({ id: 'WH-1', name: 'Main Showroom', code: 'MAIN', city: 'Lahore', address: 'Hall Road', isDefault: true, active: true });

    saveProduct({
      ...product,
      openingStock: 2,
      stockQuantity: 1,
      reorderLevel: 3,
      wholesalePrice: 63000,
      warehouseId: 'WH-1',
      warehouseName: 'Main Showroom',
      damagedQuantity: 1,
      serials: [
        {
          serialNumber: 'SN-1001',
          productId: product.id,
          productName: product.name,
          condition: 'Brand New',
          purchaseCost: 50000,
          purchaseDate: '2026-11-01',
          status: 'In Stock',
          warrantyMonths: 120,
        },
      ],
    });

    saveProduct({
      ...product,
      id: 'PROD-OOS-1',
      name: 'Orient 18 Cu.Ft Fridge',
      sku: 'ORI-FR-18',
      stockQuantity: 0,
      minStockLevel: 2,
      reorderLevel: 2,
      serials: [],
    });

    const invReports = getInventoryReportsData();
    expect(invReports.stockValuation).toHaveLength(2);
    expect(invReports.brandWise).toHaveLength(1);
    expect(invReports.categoryWise).toHaveLength(1);
    expect(invReports.lowStockReorder).toHaveLength(2);
    expect(invReports.outOfStock).toHaveLength(1);
    expect(invReports.serializedUnits).toHaveLength(1);
    expect(invReports.damagedAndReturned).toHaveLength(1);
    expect(invReports.stockMovementSummary).toHaveLength(2);
    expect(invReports.warehouseWiseStock.length).toBeGreaterThanOrEqual(1);
    expect(invReports.marginAndPricingAnalysis).toHaveLength(2);

    const inst = createInstallmentAccount({
      accountNumber: 'INST-RPT-1',
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      customerCnic: customer.cnic,
      customerAddress: customer.address,
      locationSector: 'DHA Phase 5',
      productId: product.id,
      productName: product.name,
      productModel: product.modelNumber,
      salesInvoiceNo: 'INV-RPT-1',
      cashPrice: 70000,
      downPayment: 10000,
      financedAmount: 60000,
      markupPercentage: 20,
      markupAmount: 12000,
      totalFinancedPayable: 72000,
      totalPayableWithDown: 82000,
      durationMonths: 3,
      monthlyInstallment: 24000,
      startDate: '2026-11-01',
      firstDueDate: '2026-12-01',
      guarantor1Name: 'Zain Ali',
      guarantor1Phone: '0300-5554443',
      guarantor1Cnic: '35202-2223334-1',
      guarantor1Relation: 'Brother',
      guarantor2Name: 'Tariq Aziz',
      guarantor2Phone: '0321-4445556',
      guarantor2Cnic: '35202-3334445-1',
      guarantor2Relation: 'Neighbor',
      recoveryOfficerId: 'EMP-2',
      recoveryOfficerName: 'Salman',
      schedule: [
        { installmentNumber: 1, dueDate: '2026-12-01', principalAmount: 20000, markupAmount: 4000, totalDue: 24000, paidAmount: 0, remainingAmount: 24000, status: 'Overdue' },
        { installmentNumber: 2, dueDate: '2027-01-15', principalAmount: 20000, markupAmount: 4000, totalDue: 24000, paidAmount: 0, remainingAmount: 24000, status: 'Upcoming' },
        { installmentNumber: 3, dueDate: '2027-02-01', principalAmount: 20000, markupAmount: 4000, totalDue: 24000, paidAmount: 0, remainingAmount: 24000, status: 'Upcoming' },
      ],
    });
    expect(inst.accountNumber).toBe('INST-RPT-1');

    const instReports = getInstallmentReportsData('2027-01-15');
    expect(Object.keys(instReports)).toHaveLength(21);
    expect(instReports.activeAccounts).toHaveLength(1);
    expect(instReports.dueToday).toHaveLength(1);
    expect(instReports.upcomingDues).toHaveLength(2);
    expect(instReports.guarantorDirectory[0].guarantor2Name).toBe('Tariq Aziz');
    expect(instReports.sectorWiseDistribution[0].sector).toBe('DHA Phase 5');
    expect(instReports.officerAreaBreakdown[0].officerName).toBe('Salman');
    expect(instReports.agingBuckets.some(b => b.count > 0)).toBe(true);
    expect(instReports.riskExposureReport[0].riskTier).toBe('MEDIUM');
  });

  it('18. Strips disallowed id fields on settings and users_public Firestore payloads while keeping id on normal collections', () => {
    const settingsPayload = buildCloudDocPayload('settings', 'main', {
      id: 'main',
      showroomName: 'Al-Madina Electronics',
      ownerName: 'Owner',
      currency: 'PKR',
      printFormat: 'A4',
      notes: undefined,
    });
    expect('id' in settingsPayload).toBe(false);
    expect('notes' in settingsPayload).toBe(false);
    expect(settingsPayload.orgId).toBe('al-madina-main');

    const userPublicPayload = buildCloudDocPayload('users_public', 'uid-123', {
      id: 'uid-123',
      uid: 'uid-123',
      name: 'Salman',
      role: 'Cashier',
      active: true,
    });
    expect('id' in userPublicPayload).toBe(false);
    expect(userPublicPayload.uid).toBe('uid-123');
    expect(userPublicPayload.orgId).toBe('al-madina-main');

    const productPayload = buildCloudDocPayload('products', 'PROD 1', {
      name: 'Inverter AC',
    });
    expect(productPayload.id).toBe('PROD-1');
    expect(productPayload.orgId).toBe('al-madina-main');

    applyCloudCollectionSnapshot('settings', [{ id: 'main', showroomName: 'Al-Madina Showroom', ownerName: 'Owner', currency: 'PKR', printFormat: 'A4' }]);
    const hydratedSettings = getSettings() as unknown as Record<string, unknown>;
    expect('id' in hydratedSettings).toBe(false);
    expect(hydratedSettings.showroomName).toBe('Al-Madina Showroom');

    saveSettings({ ...getSettings(), showroomName: 'Al-Madina Updated' });
    const savedSettings = getSettings() as unknown as Record<string, unknown>;
    expect('id' in savedSettings).toBe(false);
    expect(savedSettings.showroomName).toBe('Al-Madina Updated');
  });

  it('19. Keeps settings intact regardless of snapshot arrival order and preserves integer stock quantities', () => {
    const accountsInput = [
      { id: 'ACC-201', orgId: 'al-madina-main', code: '2001', name: 'Accounts Payable', category: 'Liability' as const, subCategory: 'Current Liability', currentBalance: 0 },
      { id: 'ACC-101', orgId: 'al-madina-main', code: '1001', name: 'Cash in Hand', category: 'Asset' as const, subCategory: 'Cash', currentBalance: 5000 },
    ];
    const snapshotCopy = [...accountsInput];
    applyCloudCollectionSnapshot('accounts', snapshotCopy);
    expect(snapshotCopy[0].code).toBe('2001'); // caller array not mutated
    expect(getChartOfAccounts()[0].code).toBe('1001');

    applyCloudCollectionSnapshot('settings', [{
      showroomName: 'Al-Madina Flagship Showroom',
      ownerName: 'Tariq Khan',
      currency: 'PKR',
      printFormat: 'Thermal',
    }]);
    expect(getSettings().showroomName).toBe('Al-Madina Flagship Showroom');
    expect(getSettings().printFormat).toBe('Thermal');

    const { supplier, customer, product } = seedCleanFixtures();
    const pur = createPurchaseInvoice({
      invoiceNumber: 'PUR-INT-1',
      supplierId: supplier.id,
      supplierName: supplier.companyName,
      date: '2026-11-20',
      items: [{
        productId: product.id,
        productName: product.name,
        brand: product.brand,
        modelNumber: product.modelNumber,
        quantity: 4,
        purchasePrice: 50000,
        total: 200000,
      }],
      subTotal: 200000,
      discount: 0,
      tax: 0,
      freightCharges: 0,
      grandTotal: 200000,
      paidAmount: 200000,
      remainingBalance: 0,
      paymentMethod: 'Cash',
      status: 'Received',
    });
    expect(pur.invoiceNumber).toBe('PUR-INT-1');
    expect(Number.isInteger(getProductById(product.id)?.stockQuantity)).toBe(true);

    const sale = createSalesInvoice({
      invoiceNumber: 'INV-INT-1',
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      saleType: 'Cash',
      date: '2026-11-21',
      items: [{ productId: product.id, productName: product.name, brand: product.brand, modelNumber: product.modelNumber, quantity: 2, unitPrice: 70000, costPrice: 50000, discount: 0, total: 140000 }],
      subTotal: 140000,
      discount: 0,
      tax: 0,
      grandTotal: 140000,
      paidAmount: 140000,
      changeAmount: 0,
      remainingBalance: 0,
      paymentMethod: 'Cash',
      salesPerson: 'Admin',
    });
    createSalesReturn({
      returnNumber: 'SRTN-INT-1',
      originalInvoiceNo: sale.invoiceNumber,
      customerId: customer.id,
      customerName: customer.name,
      date: '2026-11-22',
      items: [{ productId: product.id, productName: product.name, quantity: 1, unitPrice: 70000, total: 70000, reason: 'Defective fan blade' }],
      grandTotal: 70000,
      refundMethod: 'Cash',
      remarks: 'Defective fan blade',
    });
    expect(getProductById(product.id)?.stockQuantity).toBe(3);
    expect(Number.isInteger(getProductById(product.id)?.stockQuantity)).toBe(true);
  });

  it('20. Renders POSReceiptPrintLayout cleanly for both A4 and Thermal formats and tracks user activity logs in descending order', () => {
    const { customer, supplier, product } = seedCleanFixtures();

    createPurchaseInvoice({
      invoiceNumber: 'PINV-PRT-1',
      supplierId: supplier.id,
      supplierName: supplier.companyName,
      date: '2026-11-24',
      items: [{
        productId: product.id,
        productName: product.name,
        brand: product.brand,
        modelNumber: product.modelNumber,
        quantity: 2,
        purchasePrice: 50000,
        total: 100000,
      }],
      subTotal: 100000,
      discount: 0,
      tax: 0,
      freightCharges: 0,
      grandTotal: 100000,
      paidAmount: 100000,
      remainingBalance: 0,
      paymentMethod: 'Cash',
      status: 'Received',
    });

    const invoice = createSalesInvoice({
      invoiceNumber: 'INV-PRT-99',
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      saleType: 'Cash',
      date: '2026-11-25',
      items: [{
        productId: product.id,
        productName: product.name,
        brand: product.brand,
        modelNumber: product.modelNumber,
        quantity: 1,
        unitPrice: 70000,
        costPrice: 50000,
        discount: 0,
        total: 70000,
        selectedSerial: 'SN-AC-9901',
      }],
      subTotal: 70000,
      discount: 2000,
      tax: 0,
      grandTotal: 68000,
      paidAmount: 68000,
      changeAmount: 0,
      remainingBalance: 0,
      paymentMethod: 'Cash',
      salesPerson: 'Cashier',
      notes: '1 Year Compressor Warranty Card Issued',
    });

    const settings = getSettings();
    const a4Html = renderToStaticMarkup(
      React.createElement(POSReceiptPrintLayout, {
        invoice,
        settings,
        format: 'A4',
      })
    );
    expect(a4Html).toContain('SALES INVOICE');
    expect(a4Html).toContain('INV-PRT-99');
    expect(a4Html).toContain('SN-AC-9901');
    expect(a4Html).toContain('68,000');
    expect(a4Html).toContain('1 Year Compressor Warranty Card Issued');

    const thermalHtml = renderToStaticMarkup(
      React.createElement(POSReceiptPrintLayout, {
        invoice,
        settings,
        format: 'Thermal',
      })
    );
    expect(thermalHtml).toContain('thermal-receipt-sheet');
    expect(thermalHtml).toContain('CASH SALE RECEIPT');
    expect(thermalHtml).toContain('INV-PRT-99');
    expect(thermalHtml).toContain('SN-AC-9901');
    expect(thermalHtml).toContain('68,000');

    logAuditAction('Settings', 'Update WooCommerce Configuration', 'Configured live store sync', 'WC-1');
    const logs = getAuditLogs();
    expect(logs.length).toBeGreaterThanOrEqual(3);
    expect(logs[0].action).toBe('Update WooCommerce Configuration');
    expect(logs[0].recordId).toBe('WC-1');
    expect(logs.some(l => l.module === 'Sales & POS' && l.action === 'Post Sales Invoice')).toBe(true);
  });

  it('21. Production startup resilience: strips ai-studio named DB for al-madina-electronics, enforces bounded withTimeout, and resolves canonical Owner immediately when Firestore doc fetch falls back', async () => {
    const prodConfig = resolveFirebaseConfig(
      {
        VITE_FIREBASE_PROJECT_ID: 'al-madina-electronics',
        VITE_FIREBASE_API_KEY: 'AIzaTestProdKey123456',
        VITE_FIREBASE_AUTH_DOMAIN: 'al-madina-electronics.firebaseapp.com',
        VITE_FIREBASE_STORAGE_BUCKET: 'al-madina-electronics.firebasestorage.app',
        VITE_FIREBASE_MESSAGING_SENDER_ID: '1056981234846',
        VITE_FIREBASE_APP_ID: '1:1056981234846:web:2b679f5ce8be8db980778f',
        VITE_FIREBASE_DATABASE_ID: 'ai-studio-06024cb3-013f-4fa5-ab6e-9173e6f63150',
      },
      {
        projectId: 'gen-lang-client-0907755479',
        firestoreDatabaseId: 'ai-studio-06024cb3-013f-4fa5-ab6e-9173e6f63150',
      }
    );
    expect(prodConfig.projectId).toBe('al-madina-electronics');
    expect(prodConfig.firestoreDatabaseId).toBeUndefined();

    const sameProjectWithBundledAiStudioDb = resolveFirebaseConfig(
      {
        VITE_FIREBASE_PROJECT_ID: 'al-madina-electronics',
        VITE_FIREBASE_API_KEY: 'AIzaTestProdKey123456',
      },
      {
        projectId: 'al-madina-electronics',
        firestoreDatabaseId: 'ai-studio-06024cb3-013f-4fa5-ab6e-9173e6f63150',
      }
    );
    expect(sameProjectWithBundledAiStudioDb.firestoreDatabaseId).toBeUndefined();

    await expect(withTimeout(Promise.resolve('fast-ok'), 500, 'timed out')).resolves.toBe('fast-ok');
    await expect(
      withTimeout(new Promise<string>(() => {}), 25, 'Firestore request timed out')
    ).rejects.toThrow('Firestore request timed out');

    const ownerFallback = resolveAuthenticatedProfile(
      {
        uid: 'owner-uid-1',
        email: 'wr.electronic.official@gmail.com',
        displayName: 'WR Electronics Official',
        phoneNumber: null,
        emailVerified: true,
      },
      null
    );
    expect(ownerFallback.allowed).toBe(true);
    if (ownerFallback.allowed) {
      expect(ownerFallback.profile.role).toBe('Owner');
      expect(ownerFallback.needsOwnerBootstrap).toBe(true);
    }

    const formerSecondaryOwner = resolveAuthenticatedProfile(
      {
        uid: 'legacy-uid-1',
        email: 'clientbridge28@gmail.com',
        displayName: 'Legacy User',
        phoneNumber: null,
        emailVerified: true,
      },
      null
    );
    expect(formerSecondaryOwner.allowed).toBe(true);
    if (formerSecondaryOwner.allowed) {
      expect(formerSecondaryOwner.profile.role).toBe('SalesStaff');
      expect(formerSecondaryOwner.needsOwnerBootstrap).toBe(false);
      expect(formerSecondaryOwner.needsStaffBootstrap).toBe(true);
      expect(formerSecondaryOwner.profile.permissions?.admin).toBeUndefined();
    }

    const anyGoogleUser = resolveAuthenticatedProfile(
      {
        uid: 'staff-uid-2',
        email: 'cashier@almadina.pk',
        displayName: 'Cashier',
        phoneNumber: null,
        emailVerified: true,
      },
      null
    );
    expect(anyGoogleUser.allowed).toBe(true);
    if (anyGoogleUser.allowed) {
      expect(anyGoogleUser.profile.role).toBe('SalesStaff');
      expect(anyGoogleUser.needsOwnerBootstrap).toBe(false);
      expect(anyGoogleUser.needsStaffBootstrap).toBe(true);
    }
  });

  it('22. Enforces wr.electronic.official@gmail.com as canonical Admin/Owner (with wrelectronicsofficial & wr.electronicsofficial aliases) and complete 21-module access', () => {
    expect(OWNER_EMAIL).toBe('wr.electronic.official@gmail.com');
    expect(isOwnerEmail('wr.electronic.official@gmail.com')).toBe(true);
    expect(isOwnerEmail('WR.Electronic.Official@gmail.com')).toBe(true);
    expect(isOwnerEmail('wrelectronicsofficial@gmail.com')).toBe(true);
    expect(isOwnerEmail('WRElectronicsOfficial@gmail.com')).toBe(true);
    expect(isOwnerEmail('wr.electronicsofficial@gmail.com')).toBe(true);
    expect(isOwnerEmail('clientbridge28@gmail.com')).toBe(false);
    expect(isOwnerEmail('cashier@almadina.pk')).toBe(false);

    const canonicalOwner = resolveAuthenticatedProfile(
      {
        uid: 'admin-uid-wr',
        email: 'wr.electronic.official@gmail.com',
        displayName: 'WR Electronics Official',
        phoneNumber: null,
        emailVerified: true,
      },
      null
    );
    expect(canonicalOwner.allowed).toBe(true);
    if (canonicalOwner.allowed) {
      expect(canonicalOwner.profile.role).toBe('Owner');
      expect(canonicalOwner.profile.email).toBe('wr.electronic.official@gmail.com');
      expect(canonicalOwner.needsOwnerBootstrap).toBe(true);
      for (const mod of ERP_MODULE_DEFINITIONS) {
        expect(canonicalOwner.profile.permissions?.[mod.key]).toEqual(
          expect.arrayContaining(['VIEW', 'CREATE', 'EDIT', 'DELETE', 'EXPORT', 'APPROVE', 'MANAGE'])
        );
      }
    }

    // Even if Firebase Auth returns emailVerified: false for a linked Google Admin account, Google Sign-In enters immediately
    const googleAdminUnverifiedFlag = resolveAuthenticatedProfile(
      {
        uid: 'admin-uid-wr-2',
        email: 'wr.electronicsofficial@gmail.com',
        displayName: 'WR Electronics Official',
        phoneNumber: null,
        emailVerified: false,
        providerData: [{ providerId: 'google.com' }],
      },
      null
    );
    expect(googleAdminUnverifiedFlag.allowed).toBe(true);
    if (googleAdminUnverifiedFlag.allowed) {
      expect(googleAdminUnverifiedFlag.profile.role).toBe('Owner');
      expect(googleAdminUnverifiedFlag.profile.emailVerified).toBe(true);
    }
  });

  it('23. Enforces mandatory 2FA for wr.electronic.official@gmail.com (and aliases) on SuperAdminView and stores/sorts AdminLoginAudit records with IP & timestamps', () => {
    expect(requiresMandatorySuperAdmin2FA('wr.electronic.official@gmail.com')).toBe(true);
    expect(requiresMandatorySuperAdmin2FA(' WR.Electronic.Official@gmail.com ')).toBe(true);
    expect(requiresMandatorySuperAdmin2FA('wrelectronicsofficial@gmail.com')).toBe(true);
    expect(requiresMandatorySuperAdmin2FA(' WRElectronicsOfficial@gmail.com ')).toBe(true);
    expect(requiresMandatorySuperAdmin2FA('wr.electronicsofficial@gmail.com')).toBe(true);
    expect(requiresMandatorySuperAdmin2FA('clientbridge28@gmail.com')).toBe(false);
    expect(requiresMandatorySuperAdmin2FA('cashier@almadina.pk')).toBe(false);
    expect(requiresMandatorySuperAdmin2FA(null)).toBe(false);

    const cloudAuditPayload = buildCloudDocPayload('adminLoginAudits', 'ADMAUDIT-100', {
      id: 'ADMAUDIT-100',
      uid: 'admin-uid-wr',
      email: 'wr.electronic.official@gmail.com',
      userName: 'Al-Madina Showroom Admin',
      role: 'Owner',
      eventType: 'ADMIN_2FA_PASSED',
      authMethod: '2FA Re-Auth',
      ipAddress: '203.0.113.45',
      status: 'Verified',
      details: 'Completed mandatory SuperAdminView 2FA verification.',
      timestamp: '2026-11-27T09:15:00.000Z',
    });
    expect(cloudAuditPayload.id).toBe('ADMAUDIT-100');
    expect(cloudAuditPayload.orgId).toBe('al-madina-main');
    expect(cloudAuditPayload.ipAddress).toBe('203.0.113.45');

    applyCloudCollectionSnapshot('adminLoginAudits', [
      {
        id: 'ADMAUDIT-OLD',
        orgId: 'al-madina-main',
        uid: 'admin-uid-wr',
        email: 'wrelectronicsofficial@gmail.com',
        userName: 'Al-Madina Showroom Admin',
        role: 'Owner',
        eventType: 'ADMIN_LOGIN_SUCCESS',
        authMethod: 'Email/Password',
        ipAddress: '198.51.100.12',
        status: 'Success',
        details: 'Signed in via Email/Password.',
        timestamp: '2026-11-27T08:00:00.000Z',
      },
      {
        id: 'ADMAUDIT-NEW',
        orgId: 'al-madina-main',
        uid: 'admin-uid-wr',
        email: 'wrelectronicsofficial@gmail.com',
        userName: 'Al-Madina Showroom Admin',
        role: 'Owner',
        eventType: 'ADMIN_2FA_PASSED',
        authMethod: '2FA Email OTP',
        ipAddress: '203.0.113.45',
        status: 'Verified',
        details: 'Verified 6-digit email OTP to unlock SuperAdminView.',
        timestamp: '2026-11-27T09:30:00.000Z',
      },
    ]);

    const sortedAudits = getAdminLoginAudits();
    expect(sortedAudits).toHaveLength(2);
    expect(sortedAudits[0].id).toBe('ADMAUDIT-NEW');
    expect(sortedAudits[0].ipAddress).toBe('203.0.113.45');
    expect(sortedAudits[0].eventType).toBe('ADMIN_2FA_PASSED');
    expect(sortedAudits[1].id).toBe('ADMAUDIT-OLD');
    expect(sortedAudits[1].ipAddress).toBe('198.51.100.12');
  });

  it('24. Allows Installment Account creation with optional/empty guarantors, sanitizes custom Account # voucher IDs, and counts N+ overdue unpaid months', () => {
    const { customer, product } = seedCleanFixtures();

    const account = createInstallmentAccount({
      accountNumber: '4B/102',
      customerId: customer.id,
      customerName: customer.name,
      customerFatherName: 'Mian Bashir',
      customerPhone: customer.phone,
      customerCnic: customer.cnic,
      customerAddress: customer.address,
      locationSector: 'Sector 4B',
      subArea: '4B',
      productId: product.id,
      productName: product.name,
      productModel: product.modelNumber,
      salesInvoiceNo: 'INV-4B-102',
      cashPrice: 120000,
      installmentPrice: 150000,
      downPayment: 30000,
      financedAmount: 90000,
      markupPercentage: 33.3,
      markupAmount: 30000,
      totalFinancedPayable: 120000,
      totalPayableWithDown: 150000,
      durationMonths: 12,
      monthlyInstallment: 10000,
      startDate: '2026-01-01',
      firstDueDate: '2026-02-01',
      // No guarantor1 or guarantor2 provided at all
      recoveryOfficerId: 'EMP-1',
      recoveryOfficerName: 'Kamran',
      schedule: [
        { installmentNumber: 1, dueDate: '2026-02-01', principalAmount: 7500, markupAmount: 2500, totalDue: 10000, paidAmount: 10000, remainingAmount: 0, status: 'Paid' },
        { installmentNumber: 2, dueDate: '2026-03-01', principalAmount: 7500, markupAmount: 2500, totalDue: 10000, paidAmount: 0, remainingAmount: 10000, status: 'Overdue' },
        { installmentNumber: 3, dueDate: '2026-04-01', principalAmount: 7500, markupAmount: 2500, totalDue: 10000, paidAmount: 0, remainingAmount: 10000, status: 'Upcoming' },
        { installmentNumber: 4, dueDate: '2026-05-01', principalAmount: 7500, markupAmount: 2500, totalDue: 10000, paidAmount: 0, remainingAmount: 10000, status: 'Upcoming' },
        { installmentNumber: 5, dueDate: '2026-12-01', principalAmount: 7500, markupAmount: 2500, totalDue: 10000, paidAmount: 0, remainingAmount: 10000, status: 'Upcoming' },
      ],
    });

    expect(account.id).toBe('4B-102');
    expect(account.accountNumber).toBe('4B/102');
    expect(account.customerFatherName).toBe('Mian Bashir');
    expect(account.subArea).toBe('4B');
    expect(account.guarantor1Name).toBe('');
    expect(getUnpaidOverdueMonthsCount(account, '2026-06-15')).toBe(3);

    const createdVoucher = getVouchers().find(v => v.sourceRef === account.id);
    expect(createdVoucher).toBeDefined();
    expect(createdVoucher!.id).toBe('VCH-INST-4B-102');
    expect(createdVoucher!.id.includes('/')).toBe(false);
    expect(sumVoucherSides(createdVoucher!.entries).isBalanced).toBe(true);
  });

  it('25. Records Credit (Udhar) Purchase Invoice with 0 paid and stores per-unit Engine, Chassis, and Registration numbers on SerialUnits', () => {
    const { supplier, product } = seedCleanFixtures();

    const pur = createPurchaseInvoice({
      invoiceNumber: 'PINV-BIKE-01',
      supplierId: supplier.id,
      supplierName: supplier.companyName,
      supplierPhone: supplier.phone,
      supplierAddress: supplier.address,
      date: '2026-11-28',
      items: [
        {
          productId: product.id,
          productName: 'Unique 70cc 2026',
          brand: 'Unique',
          modelNumber: 'UD-70',
          quantity: 2,
          purchasePrice: 115000,
          total: 230000,
          serialNumbers: ['BIKE-001', 'BIKE-002'],
          unitDetails: [
            { serialNumber: 'BIKE-001', engineNumber: 'ENG-111', chassisNumber: 'CHS-111', registrationNumber: 'LEA-26-101' },
            { serialNumber: 'BIKE-002', engineNumber: 'ENG-222', chassisNumber: 'CHS-222', registrationNumber: 'LEA-26-102' },
          ],
        },
      ],
      subTotal: 230000,
      discount: 0,
      tax: 0,
      freightCharges: 0,
      grandTotal: 230000,
      paidAmount: 0,
      remainingBalance: 230000,
      paymentMethod: 'Credit',
      status: 'Received',
    });

    expect(pur.remainingBalance).toBe(230000);
    expect(getSupplierById(supplier.id)?.currentBalance).toBe(230000);

    const updatedProd = getProductById(product.id)!;
    expect(updatedProd.stockQuantity).toBe(2);
    expect(updatedProd.serials).toHaveLength(2);
    expect(updatedProd.serials![0].engineNumber).toBe('ENG-111');
    expect(updatedProd.serials![0].chassisNumber).toBe('CHS-111');
    expect(updatedProd.serials![0].registrationNumber).toBe('LEA-26-101');
    expect(updatedProd.serials![1].engineNumber).toBe('ENG-222');

    const invReports = getInventoryReportsData();
    const firstUnitReport = invReports.serializedUnits.find(u => u.serialNumber === 'BIKE-001');
    expect(firstUnitReport?.engineNumber).toBe('ENG-111');
    expect(firstUnitReport?.registrationNumber).toBe('LEA-26-101');
  });

  it('26. Tracks Wholesale dealer Khata balance and partial lump-sum Wasooli payments into Cash in Hand & Accounts Receivable', () => {
    const { customer, supplier, product } = seedCleanFixtures();

    createPurchaseInvoice({
      invoiceNumber: 'PINV-WH-1',
      supplierId: supplier.id,
      supplierName: supplier.companyName,
      date: '2026-11-01',
      items: [
        {
          productId: product.id,
          productName: product.name,
          brand: product.brand,
          modelNumber: product.modelNumber,
          quantity: 5,
          purchasePrice: 50000,
          total: 250000,
        },
      ],
      subTotal: 250000,
      discount: 0,
      tax: 0,
      freightCharges: 0,
      grandTotal: 250000,
      paidAmount: 250000,
      remainingBalance: 0,
      paymentMethod: 'Cash',
      status: 'Received',
    });

    const wholesaleInv = createSalesInvoice({
      invoiceNumber: 'INV-WH-500',
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      saleType: 'Wholesale',
      date: '2026-11-29',
      items: [
        {
          productId: product.id,
          productName: product.name,
          brand: product.brand,
          modelNumber: product.modelNumber,
          quantity: 3,
          unitPrice: 60000,
          costPrice: 50000,
          discount: 0,
          total: 180000,
        },
      ],
      subTotal: 180000,
      discount: 0,
      tax: 0,
      grandTotal: 180000,
      paidAmount: 50000,
      changeAmount: 0,
      remainingBalance: 130000,
      paymentMethod: 'Cash',
      salesPerson: 'Owner',
    });

    expect(wholesaleInv.saleType).toBe('Wholesale');
    expect(getCustomerById(customer.id)?.currentBalance).toBe(130000);

    const cashBeforeWasooli = getChartOfAccounts().find(a => a.id === ACCOUNT_IDS.CASH)?.currentBalance || 0;
    const wasooli = recordCustomerKhataPayment({
      customerId: customer.id,
      amount: 30000,
      paymentMethod: 'Cash',
      date: '2026-11-30',
      notes: 'Partial dealer recovery',
    });

    expect(sumVoucherSides(wasooli.voucher.entries).isBalanced).toBe(true);
    expect(wasooli.updatedCustomer.currentBalance).toBe(100000);
    expect(getCustomerById(customer.id)?.currentBalance).toBe(100000);
    const cashAfterWasooli = getChartOfAccounts().find(a => a.id === ACCOUNT_IDS.CASH)?.currentBalance || 0;
    expect(cashAfterWasooli - cashBeforeWasooli).toBe(30000);
  });

  it('27. Deducts Cash in Hand and increases Daily Shop Expenses cleanly via recordDailyShopExpense', () => {
    seedCleanFixtures();
    const cashBefore = getChartOfAccounts().find(a => a.id === ACCOUNT_IDS.CASH)?.currentBalance || 0;

    const expVoucher = recordDailyShopExpense({
      expenseAccountId: ACCOUNT_IDS.DAILY_EXPENSES,
      amount: 1250,
      paymentMethod: 'Cash',
      date: '2026-11-30',
      description: 'Chai, Baraf & Petrol for showroom staff',
    });

    expect(sumVoucherSides(expVoucher.entries).isBalanced).toBe(true);
    expect(expVoucher.voucherType).toBe('Payment Voucher');

    const accounts = getChartOfAccounts();
    const cashAfter = accounts.find(a => a.id === ACCOUNT_IDS.CASH)?.currentBalance || 0;
    const dailyExpAcc = accounts.find(a => a.id === ACCOUNT_IDS.DAILY_EXPENSES);

    expect(cashBefore - cashAfter).toBe(1250);
    expect(dailyExpAcc?.currentBalance).toBe(1250);
  });

  it('28. Preserves cached ERP records on same-UID cloud user refreshes and clears only on UID switch or logout', () => {
    const baseUser = {
      id: 'UID-ADMIN-1',
      name: 'WR Electronics',
      email: 'wrelectronicsofficial@gmail.com',
      role: 'Owner' as const,
      phone: '0300-0000000',
      active: true,
      lastLogin: '2026-12-01T00:00:00.000Z',
    };

    setCloudSessionUser(baseUser);
    const { customer, product } = seedCleanFixtures();

    saveCustomer({
      ...customer,
      id: 'CUST-PERSIST-1',
      name: 'Imran Khan',
      fatherName: 'Sher Khan',
      locationSector: 'Surjani Town',
      subArea: '4B',
    });

    const created = createInstallmentAccount({
      accountNumber: 'ACC-4B-777',
      customerId: 'CUST-PERSIST-1',
      customerName: 'Imran Khan',
      customerFatherName: 'Sher Khan',
      customerPhone: '0300-7778899',
      customerCnic: '42101-7778899-1',
      customerAddress: 'House 12, Sector 4B, Surjani Town',
      locationSector: 'Surjani Town',
      subArea: '4B',
      productId: product.id,
      productName: 'Dawlance Fridge 9178',
      productModel: product.modelNumber,
      salesInvoiceNo: 'INV-4B-777',
      cashPrice: 120000,
      installmentPrice: 140000,
      downPayment: 20000,
      financedAmount: 100000,
      markupPercentage: 20,
      markupAmount: 20000,
      totalFinancedPayable: 120000,
      totalPayableWithDown: 140000,
      durationMonths: 12,
      monthlyInstallment: 10000,
      startDate: '2026-01-01',
      firstDueDate: '2026-02-01',
      recoveryOfficerId: 'EMP-1',
      recoveryOfficerName: 'Kamran',
      schedule: [
        { installmentNumber: 1, dueDate: '2026-02-01', principalAmount: 8333, markupAmount: 1667, totalDue: 10000, paidAmount: 0, remainingAmount: 10000, status: 'Upcoming' },
      ],
    });
    expect(created.accountNumber).toBe('ACC-4B-777');

    // Re-calling with same UID (profile snapshot refresh) must keep in-memory cache intact
    setCloudSessionUser({ ...baseUser, name: 'WR Electronics Updated' });
    expect(getInstallmentReportsData('2026-03-01').activeAccounts.length).toBe(1);
    expect(getCustomerById('CUST-PERSIST-1')?.subArea).toBe('4B');

    updateCloudSessionUser({ ...baseUser, name: 'WR Electronics Refreshed' });
    expect(getInstallmentReportsData('2026-03-01').activeAccounts.length).toBe(1);

    // Switching to another UID clears session cache cleanly
    setCloudSessionUser({ ...baseUser, id: 'UID-OTHER-2', email: 'other@example.com' });
    expect(getInstallmentReportsData('2026-03-01').activeAccounts.length).toBe(0);

    clearCloudSession();
    expect(getInstallmentReportsData('2026-03-01').activeAccounts.length).toBe(0);
  });

  it('29. Validates duplicate installment account numbers, optional blank guarantors, sub-area metadata, and 2/3/4/6/8-month overdue filtering', () => {
    const { customer, product } = seedCleanFixtures();
    saveCustomer({
      ...customer,
      locationSector: 'Surjani Town',
      subArea: '4B',
      fatherName: 'Haji Muhammad',
    });

    const schedule8Months = Array.from({ length: 8 }, (_, idx) => ({
      installmentNumber: idx + 1,
      dueDate: `2026-${String(idx + 1).padStart(2, '0')}-05`,
      principalAmount: 10000,
      markupAmount: 0,
      totalDue: 10000,
      paidAmount: 0,
      remainingAmount: 10000,
      status: 'Upcoming' as const,
    }));

    const inst = createInstallmentAccount({
      accountNumber: 'SURJ-4B-900',
      customerId: customer.id,
      customerName: customer.name,
      customerFatherName: 'Haji Muhammad',
      customerPhone: customer.phone,
      customerCnic: customer.cnic,
      customerAddress: customer.address,
      locationSector: 'Surjani Town',
      subArea: '4B',
      productId: product.id,
      productName: 'Unique 70cc Bike',
      productModel: 'UD-70',
      salesInvoiceNo: 'INV-4B-900',
      cashPrice: 110000,
      installmentPrice: 110000,
      downPayment: 30000,
      financedAmount: 80000,
      markupPercentage: 0,
      markupAmount: 0,
      totalFinancedPayable: 80000,
      totalPayableWithDown: 110000,
      durationMonths: 8,
      monthlyInstallment: 10000,
      startDate: '2026-01-05',
      firstDueDate: '2026-01-05',
      recoveryOfficerId: 'EMP-1',
      recoveryOfficerName: 'Kamran',
      schedule: schedule8Months,
    });

    expect(inst.subArea).toBe('4B');
    expect(inst.locationSector).toBe('Surjani Town');
    expect(inst.customerFatherName).toBe('Haji Muhammad');
    expect(inst.guarantor1Name).toBe('');

    expect(() =>
      createInstallmentAccount({
        ...inst,
        accountNumber: 'surj-4b-900',
      })
    ).toThrow(/already exists/i);

    expect(getUnpaidOverdueMonthsCount(inst, '2026-02-10')).toBe(2);
    expect(getUnpaidOverdueMonthsCount(inst, '2026-03-10')).toBe(3);
    expect(getUnpaidOverdueMonthsCount(inst, '2026-04-10')).toBe(4);
    expect(getUnpaidOverdueMonthsCount(inst, '2026-06-10')).toBe(6);
    expect(getUnpaidOverdueMonthsCount(inst, '2026-08-10')).toBe(8);

    // Even while account status is still 'Active', defaulterFollowUpList must flag it with overdue months & subArea
    const report = getInstallmentReportsData('2026-06-10');
    const row = report.defaulterFollowUpList.find(d => d.accountNumber === 'SURJ-4B-900');
    expect(row).toBeDefined();
    expect(row?.unpaidOverdueMonths).toBe(6);
    expect(row?.subArea).toBe('4B');
    expect(row?.fatherName).toBe('Haji Muhammad');
  });

  it('30. Accumulates multi-visit Wholesale and Credit invoices with partial Wasooli receipts in getCustomerLedgerEntries', () => {
    const { customer, supplier, product } = seedCleanFixtures();

    createPurchaseInvoice({
      invoiceNumber: 'PINV-LED-1',
      supplierId: supplier.id,
      supplierName: supplier.companyName,
      date: '2026-11-01',
      items: [
        {
          productId: product.id,
          productName: product.name,
          brand: product.brand,
          modelNumber: product.modelNumber,
          quantity: 10,
          purchasePrice: 50000,
          total: 500000,
        },
      ],
      subTotal: 500000,
      discount: 0,
      tax: 0,
      freightCharges: 0,
      grandTotal: 500000,
      paidAmount: 500000,
      remainingBalance: 0,
      paymentMethod: 'Cash',
      status: 'Received',
    });

    // Visit 1: Wholesale sale of 180,000 with 30,000 paid -> 150,000 remaining
    createSalesInvoice({
      invoiceNumber: 'INV-KHT-1',
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      saleType: 'Wholesale',
      date: '2026-11-10',
      items: [
        {
          productId: product.id,
          productName: product.name,
          brand: product.brand,
          modelNumber: product.modelNumber,
          quantity: 3,
          unitPrice: 60000,
          costPrice: 50000,
          discount: 0,
          total: 180000,
        },
      ],
      subTotal: 180000,
      discount: 0,
      tax: 0,
      grandTotal: 180000,
      paidAmount: 30000,
      changeAmount: 0,
      remainingBalance: 150000,
      paymentMethod: 'Cash',
      salesPerson: 'Owner',
    });

    // Visit 2: Credit sale of 120,000 with 0 paid -> cumulative balance 270,000
    createSalesInvoice({
      invoiceNumber: 'INV-KHT-2',
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      saleType: 'Credit',
      date: '2026-11-15',
      items: [
        {
          productId: product.id,
          productName: product.name,
          brand: product.brand,
          modelNumber: product.modelNumber,
          quantity: 2,
          unitPrice: 60000,
          costPrice: 50000,
          discount: 0,
          total: 120000,
        },
      ],
      subTotal: 120000,
      discount: 0,
      tax: 0,
      grandTotal: 120000,
      paidAmount: 0,
      changeAmount: 0,
      remainingBalance: 120000,
      paymentMethod: 'Cash',
      salesPerson: 'Owner',
    });

    // Partial Wasooli of 70,000 -> final running balance 200,000
    recordCustomerKhataPayment({
      customerId: customer.id,
      amount: 70000,
      paymentMethod: 'Cash',
      date: '2026-11-20',
      notes: 'Cash Wasooli at shop',
    });

    const ledger = getCustomerLedgerEntries(customer.id);
    expect(ledger.length).toBeGreaterThanOrEqual(4);
    expect(ledger[ledger.length - 1].balance).toBe(200000);
    expect(getCustomerById(customer.id)?.currentBalance).toBe(200000);
  });

  it('31. Eliminates automatic login persistence by enforcing inMemoryPersistence and zero browserLocalPersistence references', () => {
    expect(FIREBASE_AUTH_PERSISTENCE_MODE).toBe('inMemoryPersistence');
    const authSrc = readFileSync(resolve(process.cwd(), 'src/context/AuthContext.tsx'), 'utf8');
    expect(authSrc).toContain('inMemoryPersistence');
    expect(authSrc).not.toContain('browserLocalPersistence');
  });

  it('32. Enforces password complexity and registration input validation rules', () => {
    const weak = evaluatePasswordStrength('abc');
    expect(weak.valid).toBe(false);
    expect(weak.label).toBe('Weak');

    const missingSpecial = evaluatePasswordStrength('Pakixtan987');
    expect(missingSpecial.valid).toBe(false);
    expect(missingSpecial.hasUpper).toBe(true);
    expect(missingSpecial.hasLower).toBe(true);
    expect(missingSpecial.hasNumber).toBe(true);
    expect(missingSpecial.hasSpecial).toBe(false);

    const strong = evaluatePasswordStrength('Pakixtan987@.');
    expect(strong.valid).toBe(true);
    expect(strong.score).toBe(5);
    expect(strong.label).toBe('Strong');

    expect(
      validateRegistrationInput({
        fullName: 'A',
        email: 'staff@almadina.pk',
        password: 'StrongPassword1!',
        confirmPassword: 'StrongPassword1!',
      }).ok
    ).toBe(false);

    expect(
      validateRegistrationInput({
        fullName: 'Usman Tariq',
        email: 'invalid-email',
        password: 'StrongPassword1!',
        confirmPassword: 'StrongPassword1!',
      }).ok
    ).toBe(false);

    expect(
      validateRegistrationInput({
        fullName: 'Usman Tariq',
        email: 'usman@almadina.pk',
        password: 'StrongPassword1!',
        confirmPassword: 'MismatchPassword1!',
      }).ok
    ).toBe(false);

    expect(
      validateRegistrationInput({
        fullName: 'Usman Tariq',
        email: 'usman@almadina.pk',
        password: 'StrongPassword1!',
        confirmPassword: 'StrongPassword1!',
      }).ok
    ).toBe(true);
  });

  it('33. Rejects unverified, pending-approval, and suspended accounts while allowing approved staff in resolveAuthenticatedProfile', () => {
    const unverified = resolveAuthenticatedProfile(
      {
        uid: 'u-unverified',
        email: 'wr.electronic.official@gmail.com',
        displayName: 'WR Electronics Official',
        phoneNumber: null,
        emailVerified: false,
      },
      null
    );
    expect(unverified.allowed).toBe(false);
    if (!unverified.allowed) {
      expect(unverified.securityEventType).toBe('UNVERIFIED_EMAIL_LOGIN');
    }

    // Google OAuth users (google.com provider) with emailVerified=false enter immediately without verification block
    const googleStaffUnverifiedFlag = resolveAuthenticatedProfile(
      {
        uid: 'u-google-staff',
        email: 'newstaff@gmail.com',
        displayName: 'Google Staff',
        phoneNumber: null,
        emailVerified: false,
        providerData: [{ providerId: 'google.com' }],
      },
      null
    );
    expect(googleStaffUnverifiedFlag.allowed).toBe(true);
    if (googleStaffUnverifiedFlag.allowed) {
      expect(googleStaffUnverifiedFlag.profile.role).toBe('SalesStaff');
    }

    const pendingUser = resolveAuthenticatedProfile(
      {
        uid: 'u-pending',
        email: 'newstaff@almadina.pk',
        displayName: 'New Staff',
        phoneNumber: null,
        emailVerified: true,
      },
      {
        id: 'u-pending',
        uid: 'u-pending',
        orgId: 'al-madina-main',
        name: 'New Staff',
        email: 'newstaff@almadina.pk',
        role: 'Custom',
        customRoleName: 'Pending Approval',
        phone: '',
        active: false,
        suspended: false,
        pendingApproval: true,
        sessionVersion: 1,
        permissions: {},
        lastLogin: '2026-12-06T00:00:00.000Z',
      }
    );
    expect(pendingUser.allowed).toBe(false);
    if (!pendingUser.allowed) {
      expect(pendingUser.securityEventType).toBe('PENDING_APPROVAL_LOGIN');
    }

    const suspendedUser = resolveAuthenticatedProfile(
      {
        uid: 'u-suspended',
        email: 'suspended@almadina.pk',
        displayName: 'Suspended Staff',
        phoneNumber: null,
        emailVerified: true,
      },
      {
        id: 'u-suspended',
        uid: 'u-suspended',
        orgId: 'al-madina-main',
        name: 'Suspended Staff',
        email: 'suspended@almadina.pk',
        role: 'Cashier',
        phone: '',
        active: true,
        suspended: true,
        suspendedReason: 'Policy violation',
        sessionVersion: 2,
        permissions: getDefaultPermissionsForRole('Cashier'),
        lastLogin: '2026-12-06T00:00:00.000Z',
      }
    );
    expect(suspendedUser.allowed).toBe(false);
    if (!suspendedUser.allowed) {
      expect(suspendedUser.securityEventType).toBe('SUSPENDED_OR_INACTIVE_LOGIN');
    }

    const approvedStaff = resolveAuthenticatedProfile(
      {
        uid: 'u-active-staff',
        email: 'sales@almadina.pk',
        displayName: 'Bilal Sales',
        phoneNumber: null,
        emailVerified: true,
      },
      {
        id: 'u-active-staff',
        uid: 'u-active-staff',
        orgId: 'al-madina-main',
        name: 'Bilal Sales',
        email: 'sales@almadina.pk',
        role: 'SalesStaff',
        phone: '0300-1234567',
        active: true,
        suspended: false,
        sessionVersion: 1,
        permissions: getDefaultPermissionsForRole('SalesStaff'),
        lastLogin: '2026-12-06T00:00:00.000Z',
      }
    );
    expect(approvedStaff.allowed).toBe(true);
    if (approvedStaff.allowed) {
      expect(approvedStaff.profile.role).toBe('SalesStaff');
      expect(approvedStaff.needsOwnerBootstrap).toBe(false);
    }
  });

  it('34. Aggregates multi-tab RTDB presence accurately in computePresenceFromRaw', () => {
    const multiTab = computePresenceFromRaw('uid-1', {
      connections: {
        tabA: { connectedAt: 1700000000000 },
        tabB: { connectedAt: 1700000005000 },
      },
      lastOnline: 1700000005000,
      email: 'sales@almadina.pk',
      displayName: 'Sales Officer',
    });
    expect(multiTab.online).toBe(true);
    expect(multiTab.activeConnections).toBe(2);
    expect(multiTab.lastOnlineAt).toBe(new Date(1700000005000).toISOString());

    const oneTabLeft = computePresenceFromRaw('uid-1', {
      connections: {
        tabB: { connectedAt: 1700000005000 },
      },
      lastOnline: 1700000010000,
    });
    expect(oneTabLeft.online).toBe(true);
    expect(oneTabLeft.activeConnections).toBe(1);

    const offline = computePresenceFromRaw('uid-1', {
      connections: {},
      lastOnline: 1700000099000,
    });
    expect(offline.online).toBe(false);
    expect(offline.activeConnections).toBe(0);
    expect(offline.lastOnlineAt).toBe(new Date(1700000099000).toISOString());
  });

  it('35. Provides RBAC permission presets for Administrator, InventoryManager, and SalesStaff roles', () => {
    const adminPerms = getDefaultPermissionsForRole('Administrator');
    expect(adminPerms.dashboard).toContain('VIEW');
    expect(adminPerms.pos).toContain('CREATE');
    expect(adminPerms.admin).toEqual(['VIEW', 'EDIT']);
    expect(adminPerms.admin).not.toContain('MANAGE');

    const invPerms = getDefaultPermissionsForRole('InventoryManager');
    expect(invPerms.inventory).toEqual(expect.arrayContaining(['VIEW', 'CREATE', 'EDIT', 'EXPORT']));
    expect(invPerms.purchases).toContain('VIEW');

    const salesPerms = getDefaultPermissionsForRole('SalesStaff');
    expect(salesPerms.pos).toEqual(expect.arrayContaining(['VIEW', 'CREATE', 'EXPORT']));
    expect(salesPerms.customers).toEqual(expect.arrayContaining(['VIEW', 'CREATE', 'EDIT']));
    expect(salesPerms.accounting).toBeUndefined();
  });

  it('36. Allows immediate fast Google login entry by default while keeping optional per-user MFA and SuperAdmin 2FA', () => {
    // Canonical Admin enters directly without a pre-dashboard OTP loop (SuperAdminView still gates via mandatory 2FA)
    expect(
      resolveLoginMfaPolicy({
        isCanonicalOwner: true,
        backendReachable: true,
        smtpConfigured: true,
        profileMfaEnabled: true,
      })
    ).toBe(false);

    // Any Google user without explicit per-user MFA enters immediately (< 5 seconds)
    expect(
      resolveLoginMfaPolicy({
        isCanonicalOwner: false,
        backendReachable: true,
        smtpConfigured: true,
        profileMfaEnabled: false,
      })
    ).toBe(false);

    // If Admin explicitly enabled per-user MFA on a staff profile and backend is reachable, challenge runs
    expect(
      resolveLoginMfaPolicy({
        isCanonicalOwner: false,
        backendReachable: true,
        smtpConfigured: true,
        profileMfaEnabled: true,
      })
    ).toBe(true);

    // Offline static fallback never traps users in a blocking OTP loop
    expect(
      resolveLoginMfaPolicy({
        isCanonicalOwner: false,
        backendReachable: false,
        smtpConfigured: false,
        profileMfaEnabled: true,
      })
    ).toBe(false);

    // Verify App.tsx has no LoginModal gate and buildOpenFullAccessOwnerProfile grants complete 21-module access
    const appSrc = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf8');
    expect(appSrc).not.toContain('<LoginModal');

    const openOwner = buildOpenFullAccessOwnerProfile();
    expect(openOwner.role).toBe('Owner');
    expect(openOwner.active).toBe(true);
    for (const mod of ERP_MODULE_DEFINITIONS) {
      expect(openOwner.permissions?.[mod.key]).toEqual(
        expect.arrayContaining(['VIEW', 'CREATE', 'EDIT', 'DELETE', 'EXPORT', 'APPROVE', 'MANAGE'])
      );
    }

    const serverSrc = readFileSync(resolve(process.cwd(), 'server.ts'), 'utf8');
    expect(serverSrc).toContain("app.post('/api/presence/offline'");
  });

  it('37. Combines RTDB, active Firestore sessions, and heartbeat timestamps in computeEffectiveUserPresence', () => {
    const baseTime = Date.parse('2026-12-06T12:00:00.000Z');
    const freshTs = new Date(baseTime - 20_000).toISOString();
    const staleTs = new Date(baseTime - PRESENCE_STALE_MS - 5_000).toISOString();

    // Online via fresh Firestore heartbeat / session even if RTDB is disabled
    const onlineViaSession = computeEffectiveUserPresence(
      { lastSeen: freshTs, lastLogin: freshTs, presenceStatus: 'online' },
      null,
      [
        {
          id: 'SESS-1',
          orgId: 'al-madina-main',
          uid: 'u1',
          email: 'staff@gmail.com',
          userName: 'Staff User',
          role: 'SalesStaff',
          revoked: false,
          createdAt: freshTs,
          lastActiveAt: freshTs,
        },
      ],
      baseTime
    );
    expect(onlineViaSession.online).toBe(true);
    expect(onlineViaSession.activeConnections).toBe(1);
    expect(onlineViaSession.statusLabel).toBe('Online — Working Now');

    // Offline when session is closed/revoked and user doc marked offline
    const offlineSignedOut = computeEffectiveUserPresence(
      { lastSeen: freshTs, lastLogin: freshTs, presenceStatus: 'offline' },
      null,
      [
        {
          id: 'SESS-1',
          orgId: 'al-madina-main',
          uid: 'u1',
          email: 'staff@gmail.com',
          userName: 'Staff User',
          role: 'SalesStaff',
          revoked: true,
          createdAt: freshTs,
          lastActiveAt: freshTs,
        },
      ],
      baseTime
    );
    expect(offlineSignedOut.online).toBe(false);
    expect(offlineSignedOut.statusLabel).toBe('Offline — Closed / Signed Out');

    // Automatically transitions to Offline if browser crashed and heartbeat exceeded 90s stale threshold
    const offlineStale = computeEffectiveUserPresence(
      { lastSeen: staleTs, lastLogin: staleTs, presenceStatus: 'online' },
      null,
      [
        {
          id: 'SESS-2',
          orgId: 'al-madina-main',
          uid: 'u1',
          email: 'staff@gmail.com',
          userName: 'Staff User',
          role: 'SalesStaff',
          revoked: false,
          createdAt: staleTs,
          lastActiveAt: staleTs,
        },
      ],
      baseTime
    );
    expect(offlineStale.online).toBe(false);
    expect(offlineStale.activeConnections).toBe(0);
    expect(offlineStale.lastSeenAt).toBe(staleTs);
  });

  it('38. Supports partial and complete 3-form submissions with full-month tracking, zero localStorage, and clean navigation labels', () => {
    clearToProductionEmpty();

    // 1. Partial Sale Invoice (missing customer name, phone, items, amount) still saves cleanly
    const partialSale = submitMonthlyFormRecord({
      formType: 'Sale Invoice',
      refNumber: 'INV-PART-1',
      date: '2026-12-05',
      missingFields: ['Customer Name', 'Customer Phone', 'Product / Items', 'Amount'],
    });
    expect(partialSale.completionStatus).toBe('Partial');
    expect(partialSale.monthKey).toBe('2026-12');
    expect(partialSale.missingFields).toEqual(['Customer Name', 'Customer Phone', 'Product / Items', 'Amount']);
    expect(partialSale.totalAmount).toBe(0);

    // 2. Partial Wholesale form (only customer name + partial amount)
    const partialWholesale = submitMonthlyFormRecord({
      formType: 'Wholesale',
      refNumber: 'WHL-PART-2',
      date: '2026-12-10',
      customerName: 'Bilal Traders',
      totalAmount: 95000,
      paidAmount: 20000,
      missingFields: ['Customer Phone', 'Product / Items'],
    });
    expect(partialWholesale.completionStatus).toBe('Partial');
    expect(partialWholesale.balanceAmount).toBe(75000);

    // 3. Complete Installment form in same month & another form in previous month
    const completeInstallment = submitMonthlyFormRecord({
      formType: 'Installment',
      refNumber: 'INST-DEC-3',
      date: '2026-12-14',
      customerName: 'Tariq Mahmood',
      customerPhone: '0301-9988776',
      productSummary: 'Haier Inverter AC (12m)',
      itemCount: 1,
      totalAmount: 165000,
      paidAmount: 40000,
      balanceAmount: 125000,
      missingFields: [],
    });
    expect(completeInstallment.completionStatus).toBe('Complete');
    expect(completeInstallment.missingFields).toEqual([]);

    const prevMonthSale = submitMonthlyFormRecord({
      formType: 'Sale Invoice',
      refNumber: 'INV-NOV-1',
      date: '2026-11-28',
      customerName: 'Kashif',
      customerPhone: '0321-1112223',
      productSummary: 'Microwave Oven',
      itemCount: 1,
      totalAmount: 32000,
      paidAmount: 32000,
      missingFields: [],
    });

    // Month filter retains full-month forms accurately without touching localStorage
    const decForms = getFormSubmissions('2026-12');
    expect(decForms).toHaveLength(3);
    expect(getFormSubmissions('2026-11')).toHaveLength(1);
    expect(getFormSubmissions('all')).toHaveLength(4);
    expect(memoryStorage.size).toBe(0);

    // Deletion works cleanly
    deleteFormSubmissionRecord(prevMonthSale.id);
    expect(getFormSubmissions('all')).toHaveLength(3);

    // Verify doubled labels are removed and POSBillingView restricts form modes to Sale Invoice, Wholesale, Installment
    const sidebarSrc = readFileSync(resolve(process.cwd(), 'src/components/layout/Sidebar.tsx'), 'utf8');
    expect(sidebarSrc).not.toContain('Installments & Recovery');
    expect(sidebarSrc).not.toContain('Suppliers & Vendors');
    expect(sidebarSrc).not.toContain('Ledgers & Trial Balance');

    const posSrc = readFileSync(resolve(process.cwd(), 'src/components/pos/POSBillingView.tsx'), 'utf8');
    expect(posSrc).toContain("export type ThreeFormMode = 'Sale Invoice' | 'Wholesale' | 'Installment'");
    expect(posSrc).toContain('submitMonthlyFormRecord');

    const dashSrc = readFileSync(resolve(process.cwd(), 'src/components/dashboard/DashboardView.tsx'), 'utf8');
    expect(dashSrc).toContain('Monthly Submitted Forms');
  });

  it('39. Oracle Dump (.dmp) Migration parses DWR sequences, operators, AL_ACTIVITY & SQL rows cleanly', () => {
    clearToProductionEmpty();
    memoryStorage.clear();

    // 1. Parse embedded wr_backup_final_02122026.dmp
    const parsed = parseOracleDumpContent(PROVIDED_DWR_BACKUP_DUMP);
    expect(parsed.metadata.exportVersion).toBe('V11.02.00');
    expect(parsed.metadata.schema).toBe('DWR');
    expect(parsed.metadata.exportedAt).toContain('Dec 2 19:44:42 2026');
    expect(parsed.sequences.map(s => `${s.name}:${s.startWith}`)).toEqual(
      expect.arrayContaining([
        'SALE_OUT_SEQ:64075',
        'WR_ITEM_IMAGES_SEQ:1',
        'AL_ACTIVITY_SEQ:101',
        'AL_CHANGES_SEQ:297301',
      ])
    );
    expect(parsed.operators.map(o => o.userName)).toEqual(
      expect.arrayContaining(['ADMIN-1', 'NAQASH', 'WR LEDGER'])
    );
    expect(parsed.activities.length).toBe(58);
    expect(parsed.moduleCatalog.some(m => m.formPath === 'purchase_return.php' && m.targetRoute === 'purchases')).toBe(true);
    expect(parsed.moduleCatalog.some(m => m.formPath === 'cash_sale.php' && m.targetRoute === 'pos')).toBe(true);
    expect(parsed.moduleCatalog.some(m => m.formPath === 'installment_form.php' && m.targetRoute === 'installments')).toBe(true);

    // 2. Test binary ArrayBuffer decoding + SQL INSERT ingestion for items, dealers, sales, purchase_return, installments & JV
    const hybridDump = `${PROVIDED_DWR_BACKUP_DUMP}
\x00\x05\x02INSERT INTO "ITEMS" ("ITEM_ID","ITEM_NAME","CATEGORY","BRAND","PURCHASE_PRICE","SALE_PRICE","QTY") VALUES (501,'Haier DC Inverter 1.5 Ton','Air Conditioners','Haier',125000,155000,6);
INSERT INTO "ITEMS" ("ITEM_ID","ITEM_NAME","CATEGORY","BRAND","PURCHASE_PRICE","SALE_PRICE","QTY") VALUES (502,'Microwave Oven','Kitchen Appliances','Dawlance',24000,32000,4);
INSERT INTO "DEALERS" ("ID","DEALER_NAME","PHONE","CITY","OPENING_BALANCE") VALUES (101,'Dawlance Official Depot','0300-5551234','Lahore',45000);
INSERT INTO "CASH_SALE" ("INVOICE_NO","CUSTOMER_NAME","ITEM_NAME","SALE_DATE","GRAND_TOTAL","PAID_AMOUNT") VALUES ('DWR-64074','Bilal Traders','Haier DC Inverter 1.5 Ton','2026-12-02',155000,155000);
INSERT INTO "CREDIT_SALE" ("INVOICE_NO","CUSTOMER_NAME","ITEM_NAME","SALE_DATE","GRAND_TOTAL","PAID_AMOUNT") VALUES ('DWR-64075','Hamza Electronics','Microwave Oven','2026-12-02',32000,10000);
INSERT INTO "PURCHASE_RETURN" ("RETURN_NO","DEALER_NAME","ITEM_NAME","RETURN_DATE","GRAND_TOTAL") VALUES ('PR-901','Dawlance Official Depot','Microwave Oven','2026-12-02',28000);
INSERT INTO "INSTALLMENT" ("ACCOUNT_NO","CUSTOMER_NAME","ITEM_NAME","CASH_PRICE","ADVANCE","MONTHS") VALUES ('INST-DWR-88','Usman Ali','Gree AC 1.5 Ton',180000,30000,12);
INSERT INTO "INST_COMMETMENT" ("ID","ACCOUNT_NO","CUSTOMER_NAME","COMMITMENT_DATE","PROMISED_AMOUNT","OFFICER_NAME") VALUES (12,'INST-DWR-88','Usman Ali','2026-12-10',12500,'NAQASH');
INSERT INTO "JV" ("VOUCHER_NO","V_DATE","AMOUNT","NARRATION","USER_NAME") VALUES ('JV-204','2026-12-02',15000,'DWR opening petty cash adjustment','WR LEDGER');`;

    const bytes = new TextEncoder().encode(hybridDump);
    const snapshot = ingestOracleDumpMigration(bytes.buffer, {
      sourceName: 'wr_backup_final_02122026.dmp',
      persistRemote: false,
    });

    expect(snapshot.counts.activities).toBe(58);
    expect(snapshot.counts.items).toBe(2);
    expect(snapshot.counts.dealers).toBe(1);
    expect(snapshot.counts.sales).toBe(2);
    expect(snapshot.counts.purchaseReturns).toBe(1);
    expect(snapshot.counts.installments).toBe(1);
    expect(snapshot.counts.commitments).toBe(1);
    expect(snapshot.counts.vouchers).toBe(1);
    expect(getOracleMigrationSnapshot()?.metadata.schema).toBe('DWR');

    // Verify synced collections inside storage without localStorage usage
    expect(getEmployees().some(e => e.name === 'NAQASH')).toBe(true);
    expect(getEmployees().some(e => e.name === 'WR LEDGER')).toBe(true);
    expect(getSuppliers().some(s => s.companyName === 'Dawlance Official Depot')).toBe(true);
    expect(getSales().some(s => s.invoiceNumber === 'DWR-64074')).toBe(true);
    expect(getSales().some(s => s.invoiceNumber === 'DWR-64075')).toBe(true);
    expect(getPurchaseReturns().some(r => r.returnNumber === 'PR-901')).toBe(true);
    expect(getInstallmentAccounts().some(a => a.accountNumber === 'INST-DWR-88')).toBe(true);
    expect(getVouchers().some(v => v.voucherNumber === 'JV-204')).toBe(true);
    expect(getFormSubmissions('2026-12').some(f => f.refNumber === 'DWR-64074')).toBe(true);
    expect(getAuditLogs().length).toBeGreaterThanOrEqual(58);

    // 3. Comprehensive Audit Check across Inventory, Purchases & Returns, Dealer Ledgers, Customer Ledgers, Accounting & Oracle DWR
    const audit = runComprehensiveErpAuditCheck();
    expect(audit.overallStatus).toBe('PASS');
    expect(audit.scorePercent).toBe(100);
    expect(audit.discrepancies).toHaveLength(0);
    expect(audit.inventory.productsChecked).toBe(2);
    expect(audit.inventory.matchedCount).toBe(2);
    expect(audit.inventory.ledgerReconciled).toBe(true);
    expect(audit.inventory.totalUnits).toBe(7); // 6-1 (Haier) + 4-1-1 (Microwave) = 7
    expect(audit.purchases.purchaseReturnsChecked).toBe(1);
    expect(audit.purchases.matchedCount).toBe(1);
    expect(audit.purchases.totalReturnsValue).toBe(28000);
    expect(audit.dealerLedgers.dealersChecked).toBe(1);
    expect(audit.dealerLedgers.matchedCount).toBe(1);
    expect(audit.dealerLedgers.totalPayables).toBe(17000); // 45,000 opening - 28,000 purchase return
    expect(audit.customerLedgers.customersChecked).toBe(2);
    expect(audit.customerLedgers.matchedCount).toBe(2);
    expect(audit.customerLedgers.totalReceivables).toBe(22000); // 32,000 - 10,000 wholesale credit balance
    expect(audit.accounting.trialBalanceMatched).toBe(true);
    expect(audit.accounting.trialBalanceDebits).toBe(audit.accounting.trialBalanceCredits);
    expect(audit.oracleMigration.loaded).toBe(true);
    expect(audit.oracleMigration.sequencesVerified).toBe(4);
    expect(audit.oracleMigration.operatorsVerified).toBe(3);
    expect(audit.oracleMigration.activitiesInAuditLog).toBe(58);
    expect(audit.oracleMigration.modulesReady).toBe(25);

    // SALE_OUT_SEQ (64075) continues cleanly for new invoices
    expect(getNextSaleSequenceRef('INV-')).toBe('INV-64075');
    expect(getNextSaleSequenceRef('INV-')).toBe('INV-64076');
    expect(typeof hydrateOracleMigrationFromStorage).toBe('function');
    expect(memoryStorage.size).toBe(0);
  });

  it('40. Allows partial product creation with clean defaults and removes cost/stock/reorder/warranty/vehicle clutter from Product modal', () => {
    clearToProductionEmpty();
    memoryStorage.clear();

    // Saving a minimal / partial product (empty name, brand, model, sku, zero prices/stock) succeeds cleanly
    saveProduct({
      id: 'PROD-PARTIAL-1',
      name: '',
      category: 'Air Conditioners',
      brand: '',
      modelNumber: '',
      sku: '',
      barcode: '123456789012',
      unit: 'Unit',
      purchasePrice: 0,
      retailPrice: 0,
      minSalePrice: 0,
      openingStock: 0,
      stockQuantity: 0,
      minStockLevel: 0,
      warrantyMonths: 0,
      hasSerialTracking: false,
      serials: [],
    });

    const saved = getProductById('PROD-PARTIAL-1');
    expect(saved).toBeDefined();
    expect(saved?.name).toBe('Air Conditioners');
    expect(saved?.brand).toBe('General');
    expect(saved?.modelNumber).toBe('STD');
    expect(saved?.sku).toMatch(/^SKU-/);
    expect(saved?.stockQuantity).toBe(0);

    // Ensure InventoryView Product Add/Edit modal has removed clutter fields & allows partial submission
    const invSrc = readFileSync(resolve(process.cwd(), 'src/components/inventory/InventoryView.tsx'), 'utf8');
    expect(invSrc).not.toContain('Purchase Cost (₨) *');
    expect(invSrc).not.toContain('Wholesale Price (₨)');
    expect(invSrc).not.toContain('Retail Price (₨) *');
    expect(invSrc).not.toContain('Opening Stock<');
    expect(invSrc).not.toContain('Current Stock<');
    expect(invSrc).not.toContain('Reorder Level<');
    expect(invSrc).not.toContain('Warranty (Mo)<');
    expect(invSrc).not.toContain('Engine Number (Optional)');
    expect(invSrc).not.toContain('Chassis Number (Optional)');
    expect(invSrc).not.toContain('Registration # / Gaari No');
    expect(invSrc).toContain('onSubmit={handleSaveProduct} noValidate');
    expect(memoryStorage.size).toBe(0);
  });

  it('41. Executes end-to-end 5-step client workflow (Catalog -> Unlimited Purchase w/ Engine/Chassis -> Wholesale Vendor Khata -> Cash Invoice -> Multi-Item Installment Stock Deduction & Recovery) with 100% Audit Pass', () => {
    clearToProductionEmpty();
    memoryStorage.clear();

    // Step 1: Create catalog products ONLY (0 initial stock, 0 initial rates)
    saveProduct({
      id: 'PROD-BIKE-70',
      name: 'Honda CD-70 2026',
      category: 'Motorcycles',
      brand: 'Atlas Honda',
      modelNumber: 'CD70-2026',
      sku: 'SKU-CD70',
      barcode: '8964000000070',
      unit: 'Unit',
      purchasePrice: 0,
      retailPrice: 0,
      minSalePrice: 0,
      openingStock: 0,
      stockQuantity: 0,
      minStockLevel: 2,
      warrantyMonths: 12,
      hasSerialTracking: true,
      serials: [],
    });
    saveProduct({
      id: 'PROD-FAN-1',
      name: 'PakFan Deluxe 56"',
      category: 'Fans & Cooling',
      brand: 'PakFan',
      modelNumber: 'DLX-56',
      sku: 'SKU-FAN56',
      barcode: '8964000000056',
      unit: 'Piece',
      purchasePrice: 0,
      retailPrice: 0,
      minSalePrice: 0,
      openingStock: 0,
      stockQuantity: 0,
      minStockLevel: 20,
      warrantyMonths: 12,
      hasSerialTracking: false,
      serials: [],
    });
    saveProduct({
      id: 'PROD-FRIDGE-1',
      name: 'Dawlance 9191 Chrome',
      category: 'Refrigerators',
      brand: 'Dawlance',
      modelNumber: '9191-CHR',
      sku: 'SKU-FR9191',
      barcode: '8964000009191',
      unit: 'Unit',
      purchasePrice: 0,
      retailPrice: 0,
      minSalePrice: 0,
      openingStock: 0,
      stockQuantity: 0,
      minStockLevel: 2,
      warrantyMonths: 24,
      hasSerialTracking: false,
      serials: [],
    });

    // Step 2: Purchase Invoice on Credit (Udhaar) — 50 Bikes w/ Engine & Chassis + 1,000 Fans + 10 Fridges
    const vendor = {
      id: 'SUP-CLIENT-1',
      companyName: 'Lahore Bike & Fan Depot',
      contactPerson: 'Haji Akram',
      phone: '0300-4445566',
      address: 'Hall Road',
      city: 'Lahore',
      openingBalance: 0,
      currentBalance: 0,
      paymentTerms: 'Credit 30 Days',
      createdAt: '2026-12-15',
    };
    saveSupplier(vendor);

    const bikeDetails = Array.from({ length: 50 }, (_, idx) => ({
      serialNumber: `CD70-SN-${1001 + idx}`,
      engineNumber: `ENG-2026-${5001 + idx}`,
      chassisNumber: `CHS-2026-${8001 + idx}`,
      registrationNumber: idx === 0 ? 'LEA-26-7001' : '',
    }));

    const purchaseInv = createPurchaseInvoice({
      invoiceNumber: 'PUR-5001',
      supplierId: vendor.id,
      supplierName: vendor.companyName,
      supplierPhone: vendor.phone,
      date: '2026-12-15',
      items: [
        {
          productId: 'PROD-BIKE-70',
          productName: 'Honda CD-70 2026',
          brand: 'Atlas Honda',
          modelNumber: 'CD70-2026',
          quantity: 50,
          purchasePrice: 145000,
          total: 50 * 145000,
          serialNumbers: bikeDetails.map(d => d.serialNumber),
          unitDetails: bikeDetails,
        },
        {
          productId: 'PROD-FAN-1',
          productName: 'PakFan Deluxe 56"',
          brand: 'PakFan',
          modelNumber: 'DLX-56',
          quantity: 1000,
          purchasePrice: 5500,
          total: 1000 * 5500,
        },
        {
          productId: 'PROD-FRIDGE-1',
          productName: 'Dawlance 9191 Chrome',
          brand: 'Dawlance',
          modelNumber: '9191-CHR',
          quantity: 10,
          purchasePrice: 75000,
          total: 10 * 75000,
        },
      ],
      subTotal: 50 * 145000 + 1000 * 5500 + 10 * 75000,
      discount: 0,
      tax: 0,
      freightCharges: 0,
      grandTotal: 13500000,
      paidAmount: 0,
      remainingBalance: 13500000,
      paymentMethod: 'Credit',
      status: 'Received',
      notes: 'Bulk stock purchase on credit',
    });
    expect(purchaseInv.grandTotal).toBe(13500000);
    expect(getProductById('PROD-BIKE-70')?.stockQuantity).toBe(50);
    expect(getProductById('PROD-BIKE-70')?.serials).toHaveLength(50);
    expect(getProductById('PROD-BIKE-70')?.serials?.[0].engineNumber).toBe('ENG-2026-5001');
    expect(getProductById('PROD-BIKE-70')?.serials?.[0].chassisNumber).toBe('CHS-2026-8001');
    expect(getProductById('PROD-FAN-1')?.stockQuantity).toBe(1000);
    expect(getProductById('PROD-FRIDGE-1')?.stockQuantity).toBe(10);
    expect(getSupplierById(vendor.id)?.currentBalance).toBe(13500000);

    // Step 3: Wholesale Sale Invoices across visits linked to Vendor Khata + Wasooli
    const wholesaleKhataCust = ensureWholesaleCustomerFromSupplier(vendor);
    expect(wholesaleKhataCust.customerType).toBe('Wholesale');

    createSalesInvoice({
      invoiceNumber: 'INV-W-101',
      customerId: wholesaleKhataCust.id,
      customerName: wholesaleKhataCust.name,
      customerPhone: wholesaleKhataCust.phone,
      saleType: 'Wholesale',
      date: '2026-12-15',
      items: [
        {
          productId: 'PROD-FAN-1',
          productName: 'PakFan Deluxe 56"',
          brand: 'PakFan',
          modelNumber: 'DLX-56',
          quantity: 400,
          unitPrice: 6200,
          costPrice: 5500,
          discount: 0,
          total: 400 * 6200,
        },
      ],
      subTotal: 2480000,
      discount: 0,
      tax: 0,
      grandTotal: 2480000,
      paidAmount: 0,
      changeAmount: 0,
      remainingBalance: 2480000,
      paymentMethod: 'Cash',
      salesPerson: 'Owner',
    });

    createSalesInvoice({
      invoiceNumber: 'INV-W-102',
      customerId: wholesaleKhataCust.id,
      customerName: wholesaleKhataCust.name,
      customerPhone: wholesaleKhataCust.phone,
      saleType: 'Wholesale',
      date: '2026-12-16',
      items: [
        {
          productId: 'PROD-FAN-1',
          productName: 'PakFan Deluxe 56"',
          brand: 'PakFan',
          modelNumber: 'DLX-56',
          quantity: 100,
          unitPrice: 6300,
          costPrice: 5500,
          discount: 0,
          total: 100 * 6300,
        },
      ],
      subTotal: 630000,
      discount: 0,
      tax: 0,
      grandTotal: 630000,
      paidAmount: 130000,
      changeAmount: 0,
      remainingBalance: 500000,
      paymentMethod: 'Cash',
      salesPerson: 'Owner',
    });

    const wasooliRes = recordCustomerKhataPayment({
      customerId: wholesaleKhataCust.id,
      amount: 980000,
      paymentMethod: 'Cash',
      notes: 'Wholesale khata recovery',
    });
    expect(wasooliRes.updatedCustomer.currentBalance).toBe(2000000); // 2,480,000 + 500,000 - 980,000
    expect(getProductById('PROD-FAN-1')?.stockQuantity).toBe(500);

    // Step 4: Walk-in Cash Invoice with editable rate on zero-catalog-rate item
    createSalesInvoice({
      invoiceNumber: 'INV-C-103',
      customerId: 'CUST-WALKIN',
      customerName: 'Walk-in Cash Buyer',
      customerPhone: '0321-7778889',
      saleType: 'Cash',
      date: '2026-12-16',
      items: [
        {
          productId: 'PROD-FAN-1',
          productName: 'PakFan Deluxe 56"',
          brand: 'PakFan',
          modelNumber: 'DLX-56',
          quantity: 50,
          unitPrice: 6500,
          costPrice: 5500,
          discount: 0,
          total: 50 * 6500,
        },
      ],
      subTotal: 325000,
      discount: 0,
      tax: 0,
      grandTotal: 325000,
      paidAmount: 325000,
      changeAmount: 0,
      remainingBalance: 0,
      paymentMethod: 'Cash',
      salesPerson: 'Owner',
    });
    expect(getProductById('PROD-FAN-1')?.stockQuantity).toBe(450);

    // Step 5: Unified Multi-Item Installment (1 Bike w/ Engine/Chassis + 5 Fridges + 10 Fans) + Auto Stock Deduction + Schedule + Recovery
    const instCust = {
      id: 'CUST-INST-MULTI',
      name: 'Salman Raza',
      phone: '0345-8881122',
      cnic: '35202-1112223-1',
      address: 'Model Town, Lahore',
      city: 'Lahore',
      openingBalance: 0,
      currentBalance: 0,
      creditLimit: 1000000,
      customerType: 'Installment' as const,
      createdAt: '2026-12-16',
    };
    saveCustomer(instCust);

    const cashTotal = 158000 + 5 * 82000 + 10 * 6500; // 158k + 410k + 65k = 633,000
    const advance = 100000;
    const totalPayment = 700000; // Custom Total Payment
    const totalFinancedPayable = totalPayment - advance; // 600,000
    const financedPrincipal = cashTotal - advance; // 533,000
    const markupAmt = totalFinancedPayable - financedPrincipal; // 67,000
    const built = buildInstallmentSchedule(totalFinancedPayable, financedPrincipal, markupAmt, 12, '2026-12-16');

    expect(built.monthlyInstallment).toBe(50000);
    expect(built.schedule).toHaveLength(12);
    expect(built.schedule.reduce((s, r) => s + r.totalDue, 0)).toBe(600000);

    const instAccount = createInstallmentAccount(
      {
        accountNumber: 'INST-MULTI-01',
        customerId: instCust.id,
        customerName: instCust.name,
        customerPhone: instCust.phone,
        customerCnic: instCust.cnic,
        customerAddress: instCust.address,
        productId: 'PROD-BIKE-70',
        productName: 'Honda CD-70 2026 x1, Dawlance 9191 Chrome x5, PakFan Deluxe 56" x10',
        productModel: 'CD70-2026',
        productSerial: 'CD70-SN-1001',
        engineNumber: 'ENG-2026-5001',
        chassisNumber: 'CHS-2026-8001',
        items: [
          {
            productId: 'PROD-BIKE-70',
            productName: 'Honda CD-70 2026',
            modelNumber: 'CD70-2026',
            quantity: 1,
            unitPrice: 158000,
            costPrice: 145000,
            total: 158000,
            selectedSerial: 'CD70-SN-1001',
            engineNumber: 'ENG-2026-5001',
            chassisNumber: 'CHS-2026-8001',
          },
          {
            productId: 'PROD-FRIDGE-1',
            productName: 'Dawlance 9191 Chrome',
            modelNumber: '9191-CHR',
            quantity: 5,
            unitPrice: 82000,
            costPrice: 75000,
            total: 410000,
          },
          {
            productId: 'PROD-FAN-1',
            productName: 'PakFan Deluxe 56"',
            modelNumber: 'DLX-56',
            quantity: 10,
            unitPrice: 6500,
            costPrice: 5500,
            total: 65000,
          },
        ],
        stockDeducted: true,
        salesInvoiceNo: 'INV-INST-101',
        cashPrice: cashTotal,
        installmentPrice: totalPayment,
        downPayment: advance,
        financedAmount: financedPrincipal,
        markupPercentage: Number(((markupAmt / financedPrincipal) * 100).toFixed(1)),
        markupAmount: markupAmt,
        totalFinancedPayable,
        totalPayableWithDown: totalPayment,
        durationMonths: 12,
        monthlyInstallment: built.monthlyInstallment,
        startDate: '2026-12-16',
        firstDueDate: built.firstDueDate,
        recoveryOfficerId: 'EMP-04',
        recoveryOfficerName: 'Shahid Mehmood',
        schedule: built.schedule,
      },
      { deductStock: true }
    );

    // Stock deducted for all 3 products & bike serial marked Sold
    expect(getProductById('PROD-BIKE-70')?.stockQuantity).toBe(49);
    expect(getProductById('PROD-BIKE-70')?.serials?.[0].status).toBe('Sold');
    expect(getProductById('PROD-FRIDGE-1')?.stockQuantity).toBe(5);
    expect(getProductById('PROD-FAN-1')?.stockQuantity).toBe(440);
    expect(getItemStockLedger('PROD-FRIDGE-1').some(r => r.type === 'Installment Out' && r.qtyOut === 5)).toBe(true);

    // Monthly installment payment deducts cleanly from remaining balance
    const recovery = receiveInstallmentPayment(instAccount.id, 50000, 'Cash', '1st Qist collected');
    expect(recovery.updatedAccount.remainingBalance).toBe(550000);
    expect(recovery.updatedAccount.schedule[0].status).toBe('Paid');

    // Full ERP Audit Check across Inventory, Purchases, Dealer & Customer Ledgers, and Accounting must have 0 operational discrepancies
    const audit = runComprehensiveErpAuditCheck();
    const coreDiscrepancies = audit.discrepancies.filter(d => d.area !== 'Oracle Migration');
    expect(coreDiscrepancies).toEqual([]);
    expect(audit.inventory.matchedCount).toBe(3);
    expect(audit.purchases.matchedCount).toBe(1);
    expect(audit.dealerLedgers.matchedCount).toBe(1);
    expect(audit.customerLedgers.matchedCount).toBe(2);
    expect(audit.accounting.trialBalanceMatched).toBe(true);
    expect(audit.accounting.trialBalanceDebits).toBe(audit.accounting.trialBalanceCredits);
    expect(memoryStorage.size).toBe(0);
  });

  it('42. Full-month dashboard captures all software activity with 1-month isolation and 30-day sales/installment trend data', () => {
    clearToProductionEmpty();
    memoryStorage.clear();

    // 1. Seed a catalog item, supplier, and customer
    saveProduct({
      id: 'PROD-DASH-AC',
      name: 'Gree Inverter 1.5 Ton',
      category: 'Air Conditioners',
      brand: 'Gree',
      modelNumber: 'GS-18PITH',
      sku: 'GREE-18',
      barcode: '88800018',
      unit: 'Piece',
      purchasePrice: 0,
      retailPrice: 0,
      minSalePrice: 0,
      stockQuantity: 0,
      minStockLevel: 2,
      warrantyMonths: 12,
      hasSerialTracking: false,
    });

    const supp = {
      id: 'SUP-DASH-1',
      companyName: 'Gree Pakistan Depot',
      contactPerson: 'Sajid',
      phone: '0300-5551122',
      address: 'Hall Road, Lahore',
      city: 'Lahore',
      openingBalance: 0,
      currentBalance: 0,
      paymentTerms: 'Credit',
      createdAt: '2026-12-01',
    };
    saveSupplier(supp);

    const cust = {
      id: 'CUST-DASH-1',
      name: 'Zain Electronics',
      phone: '0321-4445566',
      cnic: '35202-7778889-1',
      address: 'Hall Road, Lahore',
      city: 'Lahore',
      openingBalance: 0,
      currentBalance: 0,
      creditLimit: 2000000,
      customerType: 'Wholesale' as const,
      createdAt: '2026-12-01',
    };
    saveCustomer(cust);

    // 2. Previous month (2026-11) Cash Sale must stay archived separately from 2026-12
    createPurchaseInvoice({
      invoiceNumber: 'PUR-NOV-1',
      supplierId: supp.id,
      supplierName: supp.companyName,
      date: '2026-11-20',
      items: [
        {
          productId: 'PROD-DASH-AC',
          productName: 'Gree Inverter 1.5 Ton',
          brand: 'Gree',
          modelNumber: 'GS-18PITH',
          quantity: 10,
          purchasePrice: 120000,
          total: 1200000,
        },
      ],
      subTotal: 1200000,
      discount: 0,
      tax: 0,
      freightCharges: 0,
      grandTotal: 1200000,
      paidAmount: 0,
      remainingBalance: 1200000,
      paymentMethod: 'Credit',
      status: 'Received',
    });

    createSalesInvoice({
      invoiceNumber: 'INV-NOV-1',
      customerId: 'CUST-WALKIN',
      customerName: 'Nov Cash Buyer',
      customerPhone: '0300-1111111',
      saleType: 'Cash',
      date: '2026-11-25',
      items: [
        {
          productId: 'PROD-DASH-AC',
          productName: 'Gree Inverter 1.5 Ton',
          brand: 'Gree',
          modelNumber: 'GS-18PITH',
          quantity: 1,
          unitPrice: 145000,
          costPrice: 120000,
          discount: 0,
          total: 145000,
        },
      ],
      subTotal: 145000,
      discount: 0,
      tax: 0,
      grandTotal: 145000,
      paidAmount: 145000,
      changeAmount: 0,
      remainingBalance: 0,
      paymentMethod: 'Cash',
      salesPerson: 'Owner',
    });

    // 3. Current month (2026-12) full operational cycle across all modules
    createSalesInvoice({
      invoiceNumber: 'INV-DEC-CASH',
      customerId: 'CUST-WALKIN',
      customerName: 'Walk-in Dec Buyer',
      customerPhone: '0300-2222222',
      saleType: 'Cash',
      date: '2026-12-10',
      items: [
        {
          productId: 'PROD-DASH-AC',
          productName: 'Gree Inverter 1.5 Ton',
          brand: 'Gree',
          modelNumber: 'GS-18PITH',
          quantity: 1,
          unitPrice: 150000,
          costPrice: 120000,
          discount: 0,
          total: 150000,
        },
      ],
      subTotal: 150000,
      discount: 0,
      tax: 0,
      grandTotal: 150000,
      paidAmount: 150000,
      changeAmount: 0,
      remainingBalance: 0,
      paymentMethod: 'Cash',
      salesPerson: 'Owner',
    });

    createSalesInvoice({
      invoiceNumber: 'INV-DEC-WHL',
      customerId: cust.id,
      customerName: cust.name,
      customerPhone: cust.phone,
      saleType: 'Wholesale',
      date: '2026-12-12',
      items: [
        {
          productId: 'PROD-DASH-AC',
          productName: 'Gree Inverter 1.5 Ton',
          brand: 'Gree',
          modelNumber: 'GS-18PITH',
          quantity: 2,
          unitPrice: 140000,
          costPrice: 120000,
          discount: 0,
          total: 280000,
        },
      ],
      subTotal: 280000,
      discount: 0,
      tax: 0,
      grandTotal: 280000,
      paidAmount: 80000,
      changeAmount: 0,
      remainingBalance: 200000,
      paymentMethod: 'Cash',
      salesPerson: 'Owner',
    });

    recordCustomerKhataPayment({
      customerId: cust.id,
      amount: 50000,
      paymentMethod: 'Cash',
      date: '2026-12-14',
      notes: 'Dec Khata Wasooli',
    });

    createVoucher({
      voucherNumber: 'PV-DEC-SUP',
      voucherType: 'Payment Voucher',
      date: '2026-12-14',
      partyType: 'Supplier',
      partyId: supp.id,
      partyName: supp.companyName,
      amount: 300000,
      paymentMethod: 'Bank',
      narration: 'Dec supplier partial payment',
      entries: [
        { accountId: 'ACC-201', accountName: 'Accounts Payable', debit: 300000, credit: 0 },
        { accountId: 'ACC-102', accountName: 'Meezan Bank', debit: 0, credit: 300000 },
      ],
    });

    recordDailyShopExpense({
      amount: 1200,
      paymentMethod: 'Cash',
      date: '2026-12-15',
      description: 'Chai & showroom cleaning',
    });

    const builtPlan = buildInstallmentSchedule(150000, 130000, 20000, 10, '2026-12-15');
    const instAcc = createInstallmentAccount(
      {
        accountNumber: 'INST-DEC-1',
        salesInvoiceNo: 'INV-INST-DEC-1',
        customerId: cust.id,
        customerName: cust.name,
        customerPhone: cust.phone,
        customerCnic: cust.cnic,
        customerAddress: cust.address,
        productId: 'PROD-DASH-AC',
        productName: 'Gree Inverter 1.5 Ton',
        productModel: 'GS-18PITH',
        cashPrice: 170000,
        installmentPrice: 190000,
        downPayment: 40000,
        financedAmount: 130000,
        markupPercentage: 15.4,
        markupAmount: 20000,
        totalFinancedPayable: 150000,
        totalPayableWithDown: 190000,
        durationMonths: 10,
        monthlyInstallment: builtPlan.monthlyInstallment,
        startDate: '2026-12-15',
        firstDueDate: builtPlan.firstDueDate,
        recoveryOfficerId: 'EMP-04',
        recoveryOfficerName: 'Shahid',
        schedule: builtPlan.schedule,
      },
      { deductStock: true }
    );
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-20T12:00:00Z'));
      receiveInstallmentPayment(instAcc.id, 15000, 'Cash', '1st Qist collected');
    } finally {
      vi.useRealTimers();
    }

    // Verify December digest aggregates everything cleanly & excludes November sales/purchases
    const decDigest = getMonthlyDashboardDigest('2026-12');
    expect(decDigest.summary.cashSalesCount).toBe(1);
    expect(decDigest.summary.cashSalesTotal).toBe(150000);
    expect(decDigest.summary.wholesaleCount).toBe(1);
    expect(decDigest.summary.wholesaleTotal).toBe(280000);
    expect(decDigest.summary.purchasesCount).toBe(0);
    expect(decDigest.summary.khataWasooliTotal).toBe(50000);
    expect(decDigest.summary.vendorPaymentsTotal).toBe(300000);
    expect(decDigest.summary.dailyExpensesTotal).toBe(1200);
    expect(decDigest.summary.installmentsCreatedCount).toBe(1);
    expect(decDigest.summary.installmentsDownPayment).toBe(40000);
    expect(decDigest.summary.installmentRecoveryTotal).toBe(15000);
    expect(decDigest.activities.some(a => a.badgeLabel === 'Cash Sale')).toBe(true);
    expect(decDigest.activities.some(a => a.badgeLabel === 'Wholesale Sale')).toBe(true);
    expect(decDigest.activities.some(a => a.badgeLabel === 'Vendor Payment')).toBe(true);
    expect(decDigest.activities.some(a => a.badgeLabel === 'Daily Expense')).toBe(true);
    expect(decDigest.activities.some(a => a.badgeLabel === 'Installment Plan')).toBe(true);
    expect(decDigest.activities.some(a => a.badgeLabel === 'Qist Received')).toBe(true);
    expect(decDigest.activities.some(a => a.refNumber === 'INV-NOV-1')).toBe(false);

    // Verify November archive remains intact & accessible
    const novDigest = getMonthlyDashboardDigest('2026-11');
    expect(novDigest.summary.purchasesCount).toBe(1);
    expect(novDigest.summary.purchasesTotal).toBe(1200000);
    expect(novDigest.summary.cashSalesCount).toBe(1);
    expect(novDigest.summary.cashSalesTotal).toBe(145000);
    expect(getAvailableDashboardMonths(new Date('2026-12-16T00:00:00Z'))).toEqual(
      expect.arrayContaining(['2026-12', '2026-11'])
    );
    expect(getCurrentCalendarMonthKey(new Date('2027-01-01T00:05:00Z'))).toBe('2027-01');

    // Verify 30-day trend graph data returns 30 days & captures daily sales + installment collections
    const trend30 = getDailyDashboardTrend({
      mode: 'rolling30',
      referenceDate: new Date(),
    });
    expect(trend30).toHaveLength(30);
    const dec10 = trend30.find(p => p.date === '2026-12-10');
    const dec12 = trend30.find(p => p.date === '2026-12-12');
    const dec15 = trend30.find(p => p.date === '2026-12-15');
    expect(dec10?.dailySales).toBe(150000);
    expect(dec12?.wholesaleSales).toBe(280000);
    expect(dec15?.installmentDownPayments).toBe(40000);
    const totalInstallmentCollections30 = trend30.reduce((s, p) => s + p.installmentCollections, 0);
    expect(totalInstallmentCollections30).toBe(55000); // 40,000 down payment + 15,000 Qist

    // Verify Dashboard UI contains Activity Feed, 30-Day Recharts AreaChart, and Monthly Submitted Forms
    const dashSrc = readFileSync(resolve(process.cwd(), 'src/components/dashboard/DashboardView.tsx'), 'utf8');
    expect(dashSrc).toContain('Live Software Activity Feed');
    expect(dashSrc).toContain('30-Day Cycle: Daily Sales &amp; Installment Collections');
    expect(dashSrc).toContain('<AreaChart');
    expect(dashSrc).toContain('Monthly Submitted Forms');
    expect(memoryStorage.size).toBe(0);
  });

  it('43. Parses all 89 AL_ACTIVITY, 102 AL_AUDIT_SETUP, 342 AL_CHANGES XML rows & 54 TRAIL_BAL_DUMMY parties with 100% ERP ledger parity', () => {
    clearToProductionEmpty();
    memoryStorage.clear();

    // Parse bundled PROVIDED_DWR_COMPLETE_DUMP directly (CI/GitHub-safe, no dependency on git-ignored public/assets/aistudio/)
    const parsedRaw = parseOracleDumpContent(PROVIDED_DWR_COMPLETE_DUMP);
    expect(parsedRaw.activities).toHaveLength(89);
    expect(parsedRaw.auditTables).toHaveLength(102);
    expect(parsedRaw.auditTables.filter(t => t.status === 'UNSUPPORTED').map(t => t.tableName)).toEqual(['VRF']);
    expect(parsedRaw.alChanges.forms).toHaveLength(10);
    expect(parsedRaw.alChanges.recoverySlips).toHaveLength(165);
    expect(parsedRaw.alChanges.recoverySlips.reduce((s, r) => s + r.amount, 0)).toBe(864500);
    expect(parsedRaw.alChanges.debits).toHaveLength(167);
    expect(parsedRaw.alChanges.debits.filter(d => d.netActive)).toHaveLength(101);
    expect(parsedRaw.alChanges.debits.filter(d => d.acno === 'IA-675' && d.netActive)).toHaveLength(22);
    expect(parsedRaw.alChanges.rawChangeCount).toBe(342);
    expect(parsedRaw.alChanges.recoverySlips.some(s => s.remarks === 'LED"32" SMART GOLD')).toBe(true);

    // Verify typo year sanitization on MO-1707 (2645-11-09 -> 2026-11-11 with originalDate preserved)
    const jhanZaib = parsedRaw.alChanges.recoverySlips.find(s => s.acno === 'MO-1707' && s.srno === '170733');
    expect(jhanZaib?.date1).toBe('2026-11-11');
    expect(jhanZaib?.originalDate).toBe('2645-11-09');
    expect(jhanZaib?.remarks).toContain('2645-11-09');

    // Verify collector normalization OUTEROUTER -> OUTER
    expect(parsedRaw.alChanges.recoverySlips.some(s => s.refRcv === 'OUTEROUTER')).toBe(false);

    // Ingest into active ERP storage
    const snapshot = ingestOracleDumpMigration(PROVIDED_DWR_COMPLETE_DUMP, {
      sourceName: 'wr_backup_final_02122026.dmp',
      persistRemote: false,
    });
    expect(snapshot.datasetVersion).toBe(32);
    expect(snapshot.counts.activities).toBe(89);
    expect(snapshot.counts.auditTables).toBe(102);
    expect(snapshot.counts.forms).toBe(10);
    expect(snapshot.counts.recoverySlips).toBe(165);
    expect(snapshot.counts.debits).toBe(167);
    expect(snapshot.counts.trialBalanceParties).toBe(54);
    expect(snapshot.trialBalanceParties).toHaveLength(54);
    expect(snapshot.counts.dealerReceipts).toBe(1692);
    expect(snapshot.dealerReceipts).toHaveLength(1692);
    expect(snapshot.counts.stockItems).toBe(301);
    expect(snapshot.stockItems).toHaveLength(301);
    expect(snapshot.counts.purchaseRecords).toBe(1367);
    expect(snapshot.counts.purchaseHeadersIndexed).toBe(4360);
    expect(snapshot.counts.dwrTargets).toBe(16);
    expect(snapshot.counts.cheques).toBe(12);
    expect(snapshot.counts.saleReturns).toBe(1);
    expect(snapshot.counts.cashInvoices).toBe(9410);
    expect(snapshot.cashInvoices).toHaveLength(9410);
    expect(snapshot.counts.legacyDebitAccounts).toBe(20639);
    expect(snapshot.legacyDebitAccounts).toHaveLength(20639);
    expect(new Set(snapshot.legacyDebitAccounts!.map(a => a.acno)).size).toBe(20639);
    expect(snapshot.counts.legacyDebitLines).toBe(225568);
    expect(snapshot.legacyDebitLines).toHaveLength(225568);
    expect(snapshot.counts.cashOldItems).toBe(61);
    expect(snapshot.counts.chqInstallments).toBe(3);
    expect(snapshot.counts.dealerDirectory).toBe(91);
    expect(snapshot.counts.dealersOld).toBe(12);
    expect(snapshot.companyInfo?.name).toBe('WR ELECTRONICS');
    expect(snapshot.companyInfo?.dbnNumber).toBe(62);
    expect(snapshot.batch4Summary?.cashTotalAmount).toBe(7080750);
    expect(snapshot.batch4Summary?.anomalousLoops[0]?.acno).toBe('G-269');
    expect(snapshot.batch4Summary?.anomalousLoops[0]?.rowCount).toBe(4318);
    expect(snapshot.counts.cashDetailLines).toBe(10052);
    expect(snapshot.cashDetailLines).toHaveLength(10052);
    expect(snapshot.counts.batch5Forms).toBe(41);
    expect(snapshot.batch5Forms).toHaveLength(41);
    expect(snapshot.counts.batch5Slips).toBe(285);
    expect(snapshot.batch5Slips).toHaveLength(285);
    expect(snapshot.counts.batch5Debits).toBe(235);
    expect(snapshot.counts.batch5PurMst).toBe(671);
    expect(snapshot.counts.batch5PurDtl).toBe(51);
    expect(snapshot.counts.branches).toBe(2);
    expect(snapshot.counts.appForms).toBe(79);
    expect(snapshot.batch5Summary?.duplicateFilesSkipped).toBe(2);
    expect(snapshot.batch5Summary?.redactedSecurityRecords.muserRowsSkipped).toBe(18);
    expect(snapshot.batch6Summary?.cashMstCount).toBe(8532);
    expect(snapshot.batch6Summary?.cashMstOverlapBatch4).toBe(0);
    expect(snapshot.batch6Summary?.cashMstTotalCash).toBe(157840234.25);
    expect(snapshot.batch6Summary?.cashDtlLineCount).toBe(3326);
    expect(snapshot.batch6Summary?.cashDtlOverlapBatch5).toBe(0);
    expect(snapshot.batch6Summary?.cashDtlTotalSaleValue).toBe(81781207);
    expect(snapshot.batch7Summary?.newFormsCount).toBe(1);
    expect(snapshot.batch7Summary?.newSlipsCount).toBe(70);
    expect(snapshot.batch7Summary?.newSlipsTotalAmount).toBe(351800);
    expect(snapshot.batch7Summary?.newDebitsCount).toBe(11);
    expect(snapshot.batch7Summary?.deletedLegacyDebitsOmitted).toBe(10);
    expect(snapshot.batch8Summary?.legacyDebitAccountCount).toBe(673);
    expect(snapshot.batch8Summary?.legacyDebitLineCount).toBe(6865);
    expect(snapshot.batch8Summary?.br2AccountCount).toBe(60);
    expect(snapshot.batch8Summary?.duplicatesSkipped).toBe(0);
    expect(snapshot.batch8Summary?.truncatedBoundaryRowsSkipped).toBe(2);
    expect(snapshot.batch9Summary?.legacyDebitLineCount).toBe(7821);
    expect(snapshot.batch9Summary?.brandNewAccountCount).toBe(1762);
    expect(snapshot.batch9Summary?.spanningBatch8AccountCount).toBe(20);
    expect(snapshot.batch9Summary?.duplicatesSkippedBatch8).toBe(23);
    expect(snapshot.batch9Summary?.duplicatesSkippedInternal).toBe(57);
    expect(snapshot.batch9Summary?.truncatedBoundaryRowsSkipped).toBe(2);
    expect(snapshot.batch9Summary?.mergedTotalLegacyAccounts).toBe(2601);
    expect(snapshot.batch9Summary?.mergedTotalLegacyLines).toBe(16393);
    expect(snapshot.batch10Summary?.cashDtlParsedTotal).toBe(10053);
    expect(snapshot.batch10Summary?.cashDtlNewLineCount).toBe(4680);
    expect(snapshot.batch10Summary?.cashDtlGapLines909To6282).toBe(4675);
    expect(snapshot.batch10Summary?.cashDtlRecoveredPriorLines).toBe(5);
    expect(snapshot.batch10Summary?.cashDtlMatchedExisting).toBe(5372);
    expect(snapshot.batch10Summary?.cashDtlSkippedNullSrno).toBe(1);
    expect(snapshot.batch10Summary?.cashDtlUnmatchedExisting).toBe(0);
    expect(snapshot.batch10Summary?.mergedTotalCashDtlLines).toBe(10052);
    expect(snapshot.batch10Summary?.cashDtlTotalQty).toBe(5107);
    expect(snapshot.batch10Summary?.cashDtlTotalSaleValue).toBe(77143166);
    expect(snapshot.batch10Summary?.duplicateTablesSkipped.alChangesNewRows).toBe(0);
    expect(snapshot.batch10Summary?.duplicateTablesSkipped.cashMstNewRows).toBe(0);
    expect(snapshot.batch10Summary?.redactedSecurityRecords.muserDeleteRowsRedacted).toBe(9);
    expect(snapshot.batch10Summary?.redactedSecurityRecords.appParametersRowsRedacted).toBe(8);
    expect(snapshot.batch10Summary?.redactedSecurityRecords.sensitivePatternsDetected).toBe(0);
    expect(snapshot.batch11Summary?.cashMstNewCount).toBe(546);
    expect(snapshot.batch11Summary?.cashMstGap8648To8871).toBe(224);
    expect(snapshot.batch11Summary?.cashMstTail9205To9528).toBe(322);
    expect(snapshot.batch11Summary?.cashMstNewTotalAmount).toBe(12499660);
    expect(snapshot.batch11Summary?.cashMstCenturyTyposFixed).toBe(25);
    expect(snapshot.batch11Summary?.cashMstSeamRow8871Recovered).toBe(true);
    expect(snapshot.batch11Summary?.cashOldItemCount).toBe(61);
    expect(snapshot.batch11Summary?.newChequesCount).toBe(2);
    expect(snapshot.batch11Summary?.chqInstallmentsCount).toBe(3);
    expect(snapshot.batch11Summary?.dealersCount).toBe(91);
    expect(snapshot.batch11Summary?.dealersOldCount).toBe(12);
    expect(snapshot.batch11Summary?.dbnNumber).toBe(62);
    expect(snapshot.batch11Summary?.debitNewLineCount).toBe(8104);
    expect(snapshot.batch11Summary?.debitNewAccountCount).toBe(486);
    expect(snapshot.batch11Summary?.debitSkippedNullAcnoLines).toBe(13);
    expect(snapshot.batch11Summary?.debitDuplicateLinesSkipped).toBe(0);
    expect(snapshot.batch11Summary?.debitAnomalousLoopAccounts).toBe(0);
    expect(snapshot.batch11Summary?.debitNegativeExponentFixApplied).toBe(1120);
    expect(snapshot.batch11Summary?.redactedSecurityRecords.appParametersRowsRedacted).toBe(8);
    expect(snapshot.batch11Summary?.redactedSecurityRecords.operatorDeleteRefsRedacted).toBe(9);
    expect(snapshot.batch11Summary?.sensitivePatternsDetected).toBe(0);
    // Batch 12 summary assertions (Dec 22 DEBIT continuation dumps)
    expect(snapshot.batch12Summary?.debitRawParsedLines).toBe(10250);
    expect(snapshot.batch12Summary?.debitNewLineCount).toBe(10250);
    expect(snapshot.batch12Summary?.debitDuplicateLinesSkipped).toBe(0);
    expect(snapshot.batch12Summary?.debitAccountEntriesCount).toBe(808);
    expect(snapshot.batch12Summary?.debitBrandNewAccountCount).toBe(791);
    expect(snapshot.batch12Summary?.debitSpanningAccountCount).toBe(17);
    expect(snapshot.batch12Summary?.debitPaidLineCount).toBe(7681);
    expect(snapshot.batch12Summary?.debitUnpaidLineCount).toBe(1562);
    expect(snapshot.batch12Summary?.debitBlankLineCount).toBe(1007);
    expect(snapshot.batch12Summary?.debitNullDueDateLineCount).toBe(146);
    expect(snapshot.batch12Summary?.debitCenturyTyposFixed).toBe(18);
    expect(snapshot.batch12Summary?.debitAnomalousLoopAccounts).toBe(0);
    expect(snapshot.batch12Summary?.sensitivePatternsDetected).toBe(0);
    // Batch 13 summary assertions (Dec 22 4:31PM & 4:35PM DEBIT continuation dumps)
    expect(snapshot.batch13Summary?.debitRawParsedLines).toBe(10024);
    expect(snapshot.batch13Summary?.debitNewLineCount).toBe(10024);
    expect(snapshot.batch13Summary?.debitDuplicateLinesSkipped).toBe(0);
    expect(snapshot.batch13Summary?.debitAccountEntriesCount).toBe(1017);
    expect(snapshot.batch13Summary?.debitBrandNewAccountCount).toBe(575);
    expect(snapshot.batch13Summary?.debitSpanningAccountCount).toBe(442);
    expect(snapshot.batch13Summary?.debitPaidLineCount).toBe(8590);
    expect(snapshot.batch13Summary?.debitUnpaidLineCount).toBe(1404);
    expect(snapshot.batch13Summary?.debitBlankLineCount).toBe(30);
    expect(snapshot.batch13Summary?.debitNullDueDateLineCount).toBe(0);
    expect(snapshot.batch13Summary?.debitCenturyTyposFixed).toBe(17);
    expect(snapshot.batch13Summary?.debitAnomalousLoopAccounts).toBe(0);
    expect(snapshot.batch13Summary?.sensitivePatternsDetected).toBe(0);
    // Batch 14 summary assertions (Dec 22 4:42PM & 4:43PM DEBIT continuation dumps)
    expect(snapshot.batch14Summary?.debitRawParsedLines).toBe(9130);
    expect(snapshot.batch14Summary?.debitNewLineCount).toBe(9130);
    expect(snapshot.batch14Summary?.debitDuplicateLinesSkipped).toBe(0);
    expect(snapshot.batch14Summary?.debitAccountEntriesCount).toBe(815);
    expect(snapshot.batch14Summary?.debitBrandNewAccountCount).toBe(487);
    expect(snapshot.batch14Summary?.debitSpanningAccountCount).toBe(328);
    expect(snapshot.batch14Summary?.debitPaidLineCount).toBe(7693);
    expect(snapshot.batch14Summary?.debitUnpaidLineCount).toBe(1363);
    expect(snapshot.batch14Summary?.debitBlankLineCount).toBe(74);
    expect(snapshot.batch14Summary?.debitNullDueDateLineCount).toBe(0);
    expect(snapshot.batch14Summary?.debitCenturyTyposFixed).toBe(5);
    expect(snapshot.batch14Summary?.debitAnomalousLoopAccounts).toBe(0);
    expect(snapshot.batch14Summary?.sensitivePatternsDetected).toBe(0);
    // Batch 15 summary assertions (Dec 22 4:48PM & 4:49PM DEBIT continuation dumps)
    expect(snapshot.batch15Summary?.debitRawParsedLines).toBe(7523);
    expect(snapshot.batch15Summary?.debitNewLineCount).toBe(7523);
    expect(snapshot.batch15Summary?.debitDuplicateLinesSkipped).toBe(0);
    expect(snapshot.batch15Summary?.debitAccountEntriesCount).toBe(999);
    expect(snapshot.batch15Summary?.debitBrandNewAccountCount).toBe(594);
    expect(snapshot.batch15Summary?.debitSpanningAccountCount).toBe(405);
    expect(snapshot.batch15Summary?.debitPaidLineCount).toBe(5977);
    expect(snapshot.batch15Summary?.debitUnpaidLineCount).toBe(1426);
    expect(snapshot.batch15Summary?.debitBlankLineCount).toBe(120);
    expect(snapshot.batch15Summary?.debitNullDueDateLineCount).toBe(0);
    expect(snapshot.batch15Summary?.debitCenturyTyposFixed).toBe(0);
    expect(snapshot.batch15Summary?.debitAnomalousLoopAccounts).toBe(0);
    expect(snapshot.batch15Summary?.sensitivePatternsDetected).toBe(0);
    // Batch 16 summary assertions (Dec 22 4:56PM & 4:58PM DEBIT continuation dumps)
    expect(snapshot.batch16Summary?.debitRawParsedLines).toBe(9836);
    expect(snapshot.batch16Summary?.debitNewLineCount).toBe(9836);
    expect(snapshot.batch16Summary?.debitDuplicateLinesSkipped).toBe(0);
    expect(snapshot.batch16Summary?.debitAccountEntriesCount).toBe(1065);
    expect(snapshot.batch16Summary?.debitBrandNewAccountCount).toBe(595);
    expect(snapshot.batch16Summary?.debitSpanningAccountCount).toBe(470);
    expect(snapshot.batch16Summary?.debitPaidLineCount).toBe(7524);
    expect(snapshot.batch16Summary?.debitUnpaidLineCount).toBe(1463);
    expect(snapshot.batch16Summary?.debitBlankLineCount).toBe(849);
    expect(snapshot.batch16Summary?.debitNullDueDateLineCount).toBe(0);
    expect(snapshot.batch16Summary?.debitCenturyTyposFixed).toBe(0);
    expect(snapshot.batch16Summary?.debitLegacyDateTypoAccounts).toEqual(['E-214']);
    expect(snapshot.batch16Summary?.debitAnomalousLoopAccounts).toBe(0);
    expect(snapshot.batch16Summary?.sensitivePatternsDetected).toBe(0);
    // Batch 17 summary assertions (Dec 22 5:04PM, 5:05PM & 5:06PM DEBIT continuation dumps)
    expect(snapshot.batch17Summary?.debitRawParsedLines).toBe(7424);
    expect(snapshot.batch17Summary?.debitNewLineCount).toBe(7424);
    expect(snapshot.batch17Summary?.debitDuplicateLinesSkipped).toBe(0);
    expect(snapshot.batch17Summary?.debitAccountEntriesCount).toBe(743);
    expect(snapshot.batch17Summary?.debitBrandNewAccountCount).toBe(558);
    expect(snapshot.batch17Summary?.debitSpanningAccountCount).toBe(185);
    expect(snapshot.batch17Summary?.debitPaidLineCount).toBe(5917);
    expect(snapshot.batch17Summary?.debitUnpaidLineCount).toBe(1137);
    expect(snapshot.batch17Summary?.debitBlankLineCount).toBe(370);
    expect(snapshot.batch17Summary?.debitNullDueDateLineCount).toBe(0);
    expect(snapshot.batch17Summary?.debitCenturyTyposFixed).toBe(27);
    expect(snapshot.batch17Summary?.debitLegacyDateTypoAccounts).toEqual(['X-349', 'X-354']);
    expect(snapshot.batch17Summary?.debitAnomalousLoopAccounts).toBe(0);
    expect(snapshot.batch17Summary?.sensitivePatternsDetected).toBe(0);
    // Batch 18 summary assertions (Dec 22 6:08PM & 6:10PM DEBIT continuation dumps)
    expect(snapshot.batch18Summary?.debitRawParsedLines).toBe(8795);
    expect(snapshot.batch18Summary?.debitNewLineCount).toBe(8795);
    expect(snapshot.batch18Summary?.debitDuplicateLinesSkipped).toBe(0);
    expect(snapshot.batch18Summary?.debitAccountEntriesCount).toBe(469);
    expect(snapshot.batch18Summary?.debitBrandNewAccountCount).toBe(469);
    expect(snapshot.batch18Summary?.debitSpanningAccountCount).toBe(0);
    expect(snapshot.batch18Summary?.debitPaidLineCount).toBe(5202);
    expect(snapshot.batch18Summary?.debitUnpaidLineCount).toBe(1175);
    expect(snapshot.batch18Summary?.debitBlankLineCount).toBe(2418);
    expect(snapshot.batch18Summary?.debitNullDueDateLineCount).toBe(0);
    expect(snapshot.batch18Summary?.debitCenturyTyposFixed).toBe(0);
    expect(snapshot.batch18Summary?.debitLegacyDateTypoAccounts).toEqual([]);
    expect(snapshot.batch18Summary?.debitAnomalousLoopAccounts).toBe(0);
    expect(snapshot.batch18Summary?.sensitivePatternsDetected).toBe(0);
    // Batch 19 summary assertions (Dec 22 6:15PM & 6:17PM DEBIT continuation dumps)
    expect(snapshot.batch19Summary?.debitRawParsedLines).toBe(5509);
    expect(snapshot.batch19Summary?.debitNewLineCount).toBe(5509);
    expect(snapshot.batch19Summary?.debitDuplicateLinesSkipped).toBe(0);
    expect(snapshot.batch19Summary?.debitAccountEntriesCount).toBe(576);
    expect(snapshot.batch19Summary?.debitBrandNewAccountCount).toBe(443);
    expect(snapshot.batch19Summary?.debitSpanningAccountCount).toBe(133);
    expect(snapshot.batch19Summary?.debitPaidLineCount).toBe(4733);
    expect(snapshot.batch19Summary?.debitUnpaidLineCount).toBe(776);
    expect(snapshot.batch19Summary?.debitBlankLineCount).toBe(0);
    expect(snapshot.batch19Summary?.debitNullDueDateLineCount).toBe(0);
    expect(snapshot.batch19Summary?.debitCenturyTyposFixed).toBe(0);
    expect(snapshot.batch19Summary?.debitLegacyDateTypoAccounts).toEqual([]);
    expect(snapshot.batch19Summary?.debitAnomalousLoopAccounts).toBe(0);
    expect(snapshot.batch19Summary?.sensitivePatternsDetected).toBe(0);
    // Batch 20 summary assertions (Dec 24 5:54PM & 5:58PM DEBIT continuation dumps)
    expect(snapshot.batch20Summary?.debitRawParsedLines).toBe(4588);
    expect(snapshot.batch20Summary?.debitNewLineCount).toBe(4588);
    expect(snapshot.batch20Summary?.debitDuplicateLinesSkipped).toBe(0);
    expect(snapshot.batch20Summary?.debitAccountEntriesCount).toBe(644);
    expect(snapshot.batch20Summary?.debitBrandNewAccountCount).toBe(255);
    expect(snapshot.batch20Summary?.debitSpanningAccountCount).toBe(389);
    expect(snapshot.batch20Summary?.debitPaidLineCount).toBe(2661);
    expect(snapshot.batch20Summary?.debitUnpaidLineCount).toBe(469);
    expect(snapshot.batch20Summary?.debitBlankLineCount).toBe(1458);
    expect(snapshot.batch20Summary?.debitNullDueDateLineCount).toBe(0);
    expect(snapshot.batch20Summary?.debitCenturyTyposFixed).toBe(0);
    expect(snapshot.batch20Summary?.debitLegacyDateTypoAccounts).toEqual([]);
    expect(snapshot.batch20Summary?.debitAnomalousLoopAccounts).toBe(0);
    expect(snapshot.batch20Summary?.sensitivePatternsDetected).toBe(0);
    // Batch 21 summary assertions (Dec 24 7:05PM & 7:06PM DEBIT continuation dumps)
    expect(snapshot.batch21Summary?.debitRawParsedLines).toBe(5590);
    expect(snapshot.batch21Summary?.debitNewLineCount).toBe(5590);
    expect(snapshot.batch21Summary?.debitDuplicateLinesSkipped).toBe(0);
    expect(snapshot.batch21Summary?.debitAccountEntriesCount).toBe(1);
    expect(snapshot.batch21Summary?.debitBrandNewAccountCount).toBe(0);
    expect(snapshot.batch21Summary?.debitSpanningAccountCount).toBe(1);
    expect(snapshot.batch21Summary?.debitPaidLineCount).toBe(0);
    expect(snapshot.batch21Summary?.debitUnpaidLineCount).toBe(0);
    expect(snapshot.batch21Summary?.debitBlankLineCount).toBe(5590);
    expect(snapshot.batch21Summary?.debitNullDueDateLineCount).toBe(0);
    expect(snapshot.batch21Summary?.debitCenturyTyposFixed).toBe(0);
    expect(snapshot.batch21Summary?.debitLegacyDateTypoAccounts).toEqual([]);
    expect(snapshot.batch21Summary?.debitAnomalousLoopAccounts).toBe(0);
    expect(snapshot.batch21Summary?.sensitivePatternsDetected).toBe(0);
    // Batch 22 summary assertions (Dec 24 7:14PM & 7:16PM DEBIT continuation dumps)
    expect(snapshot.batch22Summary?.debitRawParsedLines).toBe(7884);
    expect(snapshot.batch22Summary?.debitNewLineCount).toBe(7884);
    expect(snapshot.batch22Summary?.debitDuplicateLinesSkipped).toBe(0);
    expect(snapshot.batch22Summary?.debitAccountEntriesCount).toBe(346);
    expect(snapshot.batch22Summary?.debitBrandNewAccountCount).toBe(346);
    expect(snapshot.batch22Summary?.debitSpanningAccountCount).toBe(0);
    expect(snapshot.batch22Summary?.debitPaidLineCount).toBe(4291);
    expect(snapshot.batch22Summary?.debitUnpaidLineCount).toBe(553);
    expect(snapshot.batch22Summary?.debitBlankLineCount).toBe(3040);
    expect(snapshot.batch22Summary?.debitNullDueDateLineCount).toBe(0);
    expect(snapshot.batch22Summary?.debitCenturyTyposFixed).toBe(0);
    expect(snapshot.batch22Summary?.debitLegacyDateTypoAccounts).toEqual([]);
    expect(snapshot.batch22Summary?.debitAnomalousLoopAccounts).toBe(0);
    expect(snapshot.batch22Summary?.sensitivePatternsDetected).toBe(0);
    // Batch 23 summary assertions (Dec 24 7:28PM & 7:31PM DEBIT continuation dumps)
    expect(snapshot.batch23Summary?.debitRawParsedLines).toBe(11008);
    expect(snapshot.batch23Summary?.debitNewLineCount).toBe(11008);
    expect(snapshot.batch23Summary?.debitDuplicateLinesSkipped).toBe(0);
    expect(snapshot.batch23Summary?.debitAccountEntriesCount).toBe(3);
    expect(snapshot.batch23Summary?.debitBrandNewAccountCount).toBe(0);
    expect(snapshot.batch23Summary?.debitSpanningAccountCount).toBe(3);
    expect(snapshot.batch23Summary?.debitPaidLineCount).toBe(2);
    expect(snapshot.batch23Summary?.debitUnpaidLineCount).toBe(0);
    expect(snapshot.batch23Summary?.debitBlankLineCount).toBe(11006);
    expect(snapshot.batch23Summary?.debitNullDueDateLineCount).toBe(0);
    expect(snapshot.batch23Summary?.debitCenturyTyposFixed).toBe(0);
    expect(snapshot.batch23Summary?.debitLegacyDateTypoAccounts).toEqual([]);
    expect(snapshot.batch23Summary?.debitAnomalousLoopAccounts).toBe(0);
    expect(snapshot.batch23Summary?.sensitivePatternsDetected).toBe(0);
    // Batch 24 summary assertions (Dec 24 7:42PM DEBIT continuation dump)
    expect(snapshot.batch24Summary?.debitRawParsedLines).toBe(10679);
    expect(snapshot.batch24Summary?.debitNewLineCount).toBe(10679);
    expect(snapshot.batch24Summary?.debitDuplicateLinesSkipped).toBe(0);
    expect(snapshot.batch24Summary?.debitAccountEntriesCount).toBe(1);
    expect(snapshot.batch24Summary?.debitBrandNewAccountCount).toBe(0);
    expect(snapshot.batch24Summary?.debitSpanningAccountCount).toBe(1);
    expect(snapshot.batch24Summary?.debitPaidLineCount).toBe(0);
    expect(snapshot.batch24Summary?.debitUnpaidLineCount).toBe(0);
    expect(snapshot.batch24Summary?.debitBlankLineCount).toBe(10679);
    expect(snapshot.batch24Summary?.debitNullDueDateLineCount).toBe(0);
    expect(snapshot.batch24Summary?.debitCenturyTyposFixed).toBe(0);
    expect(snapshot.batch24Summary?.debitLegacyDateTypoAccounts).toEqual([]);
    expect(snapshot.batch24Summary?.debitAnomalousLoopAccounts).toBe(0);
    expect(snapshot.batch24Summary?.sensitivePatternsDetected).toBe(0);
    // Batch 25 summary assertions (Dec 24 8:09PM & 8:11PM DEBIT continuation dumps)
    expect(snapshot.batch25Summary?.debitRawParsedLines).toBe(23677);
    expect(snapshot.batch25Summary?.debitNewLineCount).toBe(23677);
    expect(snapshot.batch25Summary?.debitDuplicateLinesSkipped).toBe(0);
    expect(snapshot.batch25Summary?.debitAccountEntriesCount).toBe(11);
    expect(snapshot.batch25Summary?.debitBrandNewAccountCount).toBe(10);
    expect(snapshot.batch25Summary?.debitSpanningAccountCount).toBe(1);
    expect(snapshot.batch25Summary?.debitPaidLineCount).toBe(156);
    expect(snapshot.batch25Summary?.debitUnpaidLineCount).toBe(25);
    expect(snapshot.batch25Summary?.debitBlankLineCount).toBe(23496);
    expect(snapshot.batch25Summary?.debitNullDueDateLineCount).toBe(0);
    expect(snapshot.batch25Summary?.debitCenturyTyposFixed).toBe(0);
    expect(snapshot.batch25Summary?.debitLegacyDateTypoAccounts).toEqual([]);
    expect(snapshot.batch25Summary?.debitAnomalousLoopAccounts).toBe(0);
    expect(snapshot.batch25Summary?.sensitivePatternsDetected).toBe(0);
    // Batch 26 summary assertions (Dec 24 8:18PM DEBIT continuation dump)
    expect(snapshot.batch26Summary?.debitRawParsedLines).toBe(13151);
    expect(snapshot.batch26Summary?.debitNewLineCount).toBe(13151);
    expect(snapshot.batch26Summary?.debitDuplicateLinesSkipped).toBe(0);
    expect(snapshot.batch26Summary?.debitAccountEntriesCount).toBe(1);
    expect(snapshot.batch26Summary?.debitBrandNewAccountCount).toBe(0);
    expect(snapshot.batch26Summary?.debitSpanningAccountCount).toBe(1);
    expect(snapshot.batch26Summary?.debitPaidLineCount).toBe(0);
    expect(snapshot.batch26Summary?.debitUnpaidLineCount).toBe(0);
    expect(snapshot.batch26Summary?.debitBlankLineCount).toBe(13151);
    expect(snapshot.batch26Summary?.debitNullDueDateLineCount).toBe(0);
    expect(snapshot.batch26Summary?.debitCenturyTyposFixed).toBe(0);
    expect(snapshot.batch26Summary?.debitLegacyDateTypoAccounts).toEqual([]);
    expect(snapshot.batch26Summary?.debitAnomalousLoopAccounts).toBe(0);
    expect(snapshot.batch26Summary?.sensitivePatternsDetected).toBe(0);
    // Batch 27 summary assertions (Dec 24 8:24PM + 8:26PM DEBIT continuation dumps)
    expect(snapshot.batch27Summary?.debitRawParsedLines).toBe(6251);
    expect(snapshot.batch27Summary?.debitNewLineCount).toBe(6251);
    expect(snapshot.batch27Summary?.debitDuplicateLinesSkipped).toBe(0);
    expect(snapshot.batch27Summary?.debitAccountEntriesCount).toBe(497);
    expect(snapshot.batch27Summary?.debitBrandNewAccountCount).toBe(483);
    expect(snapshot.batch27Summary?.debitSpanningAccountCount).toBe(14);
    expect(snapshot.batch27Summary?.debitPaidLineCount).toBe(5025);
    expect(snapshot.batch27Summary?.debitUnpaidLineCount).toBe(787);
    expect(snapshot.batch27Summary?.debitBlankLineCount).toBe(439);
    expect(snapshot.batch27Summary?.debitNullDueDateLineCount).toBe(0);
    expect(snapshot.batch27Summary?.debitCenturyTyposFixed).toBe(0);
    expect(snapshot.batch27Summary?.debitLegacyDateTypoAccounts).toEqual([]);
    expect(snapshot.batch27Summary?.debitAnomalousLoopAccounts).toBe(0);
    expect(snapshot.batch27Summary?.sensitivePatternsDetected).toBe(0);
    // Batch 28 summary assertions (Dec 24 9:10PM DEBIT continuation dump)
    expect(snapshot.batch28Summary?.debitRawParsedLines).toBe(2244);
    expect(snapshot.batch28Summary?.debitNewLineCount).toBe(2244);
    expect(snapshot.batch28Summary?.debitDuplicateLinesSkipped).toBe(0);
    expect(snapshot.batch28Summary?.debitAccountEntriesCount).toBe(200);
    expect(snapshot.batch28Summary?.debitBrandNewAccountCount).toBe(171);
    expect(snapshot.batch28Summary?.debitSpanningAccountCount).toBe(29);
    expect(snapshot.batch28Summary?.debitPaidLineCount).toBe(1900);
    expect(snapshot.batch28Summary?.debitUnpaidLineCount).toBe(344);
    expect(snapshot.batch28Summary?.debitBlankLineCount).toBe(0);
    expect(snapshot.batch28Summary?.debitNullDueDateLineCount).toBe(0);
    expect(snapshot.batch28Summary?.debitCenturyTyposFixed).toBe(0);
    expect(snapshot.batch28Summary?.debitLegacyDateTypoAccounts).toEqual([]);
    expect(snapshot.batch28Summary?.debitAnomalousLoopAccounts).toBe(0);
    expect(snapshot.batch28Summary?.sensitivePatternsDetected).toBe(0);
    // Batch 29 summary assertions (Dec 24 9:21PM + 9:24PM DEBIT continuation dumps)
    expect(snapshot.batch29Summary?.debitRawParsedLines).toBe(15770);
    expect(snapshot.batch29Summary?.debitNewLineCount).toBe(15770);
    expect(snapshot.batch29Summary?.debitDuplicateLinesSkipped).toBe(0);
    expect(snapshot.batch29Summary?.debitAccountEntriesCount).toBe(474);
    expect(snapshot.batch29Summary?.debitBrandNewAccountCount).toBe(470);
    expect(snapshot.batch29Summary?.debitSpanningAccountCount).toBe(4);
    expect(snapshot.batch29Summary?.debitPaidLineCount).toBe(4456);
    expect(snapshot.batch29Summary?.debitUnpaidLineCount).toBe(527);
    expect(snapshot.batch29Summary?.debitBlankLineCount).toBe(10787);
    expect(snapshot.batch29Summary?.debitNullDueDateLineCount).toBe(0);
    expect(snapshot.batch29Summary?.debitCenturyTyposFixed).toBe(0);
    expect(snapshot.batch29Summary?.debitLegacyDateTypoAccounts).toEqual([]);
    expect(snapshot.batch29Summary?.debitAnomalousLoopAccounts).toBe(2);
    expect(snapshot.batch29Summary?.sensitivePatternsDetected).toBe(0);
    // Batch 30 summary assertions (Dec 28 2:03 AM DEBIT master continuation dump)
    expect(snapshot.batch30Summary?.debitRawParsedLines).toBe(533768);
    expect(snapshot.batch30Summary?.debitNewLineCount).toBe(31738);
    expect(snapshot.batch30Summary?.debitDuplicateLinesSkipped).toBe(0);
    expect(snapshot.batch30Summary?.debitAccountEntriesCount).toBe(13786);
    expect(snapshot.batch30Summary?.debitBrandNewAccountCount).toBe(13251);
    expect(snapshot.batch30Summary?.debitSpanningAccountCount).toBe(535);
    expect(snapshot.batch30Summary?.debitPaidLineCount).toBe(96177);
    expect(snapshot.batch30Summary?.debitUnpaidLineCount).toBe(18921);
    expect(snapshot.batch30Summary?.debitBlankLineCount).toBe(418666);
    expect(snapshot.batch30Summary?.debitNullDueDateLineCount).toBe(0);
    expect(snapshot.batch30Summary?.debitCenturyTyposFixed).toBe(0);
    expect(snapshot.batch30Summary?.debitLegacyDateTypoAccounts).toEqual([]);
    expect(snapshot.batch30Summary?.debitAnomalousLoopAccounts).toBe(39);
    expect(snapshot.batch30Summary?.sensitivePatternsDetected).toBe(0);
    // Seam fix recovery for SRNO 8685 & completed 2nd line on SRNO 4240
    expect(snapshot.cashDetailLines?.some(l => l.srno === '8685' && l.itcode === '1288' && l.saleRate === 90000)).toBe(true);
    expect(snapshot.cashDetailLines?.some(l => l.srno === '8685' && l.itcode === '1288' && l.saleRate === 0)).toBe(false);
    const srno4240 = snapshot.cashDetailLines?.filter(l => l.srno === '4240') || [];
    expect(srno4240.some(l => l.itcode === '547')).toBe(true);
    expect(srno4240.some(l => l.itcode === '1057' && l.saleRate === 130000)).toBe(true);
    const b5Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch5Dataset.ts'), 'utf8');
    expect(b5Src).not.toContain('<PSD>');
    expect(b5Src).not.toContain('ACCT/ORACLE1@XE');
    expect(b5Src).not.toContain('158.220.84.99');
    const b6Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch6Dataset.ts'), 'utf8');
    expect(b6Src).not.toContain('<PSD>');
    expect(b6Src).not.toContain('ACCT/ORACLE1@XE');
    expect(b6Src).not.toContain('158.220.84.99');
    const b7Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch7Dataset.ts'), 'utf8');
    expect(b7Src).not.toContain('<PSD>');
    expect(b7Src).not.toContain('ACCT/ORACLE1@XE');
    expect(b7Src).not.toContain('158.220.84.99');
    const b8Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch8Dataset.ts'), 'utf8');
    expect(b8Src).not.toContain('<PSD>');
    expect(b8Src).not.toContain('ACCT/ORACLE1@XE');
    expect(b8Src).not.toContain('158.220.84.99');
    const b9Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch9Dataset.ts'), 'utf8');
    expect(b9Src).not.toContain('<PSD>');
    expect(b9Src).not.toContain('ACCT/ORACLE1@XE');
    expect(b9Src).not.toContain('158.220.84.99');
    const b10Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch10Dataset.ts'), 'utf8');
    expect(b10Src).not.toContain('<PSD>');
    expect(b10Src).not.toContain('<PWD>');
    expect(b10Src).not.toContain('ORACLE1');
    expect(b10Src).not.toContain('158.220.84.99');
    expect(b10Src).not.toContain('ACCT/');
    expect(b10Src).not.toContain('MUSER DELETE');
    const b11Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch11Dataset.ts'), 'utf8');
    expect(b11Src).not.toContain('<PSD>');
    expect(b11Src).not.toContain('<PWD>');
    expect(b11Src).not.toContain('ORACLE1');
    expect(b11Src).not.toContain('158.220.84.99');
    expect(b11Src).not.toContain('ACCT/');
    expect(b11Src.toUpperCase()).not.toContain('MUSER');
    const b12Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch12Dataset.ts'), 'utf8');
    expect(b12Src).not.toContain('<PSD>');
    expect(b12Src).not.toContain('<PWD>');
    expect(b12Src).not.toContain('ORACLE1');
    expect(b12Src).not.toContain('158.220.84.99');
    expect(b12Src).not.toContain('ACCT/');
    expect(b12Src.toUpperCase()).not.toContain('MUSER');
    const b13Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch13Dataset.ts'), 'utf8');
    expect(b13Src).not.toContain('<PSD>');
    expect(b13Src).not.toContain('<PWD>');
    expect(b13Src).not.toContain('ORACLE1');
    expect(b13Src).not.toContain('158.220.84.99');
    expect(b13Src).not.toContain('ACCT/');
    expect(b13Src.toUpperCase()).not.toContain('MUSER');
    const b14Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch14Dataset.ts'), 'utf8');
    expect(b14Src).not.toContain('<PSD>');
    expect(b14Src).not.toContain('<PWD>');
    expect(b14Src).not.toContain('ORACLE1');
    expect(b14Src).not.toContain('158.220.84.99');
    expect(b14Src).not.toContain('ACCT/');
    expect(b14Src.toUpperCase()).not.toContain('MUSER');
    const b15Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch15Dataset.ts'), 'utf8');
    expect(b15Src).not.toContain('<PSD>');
    expect(b15Src).not.toContain('<PWD>');
    expect(b15Src).not.toContain('ORACLE1');
    expect(b15Src).not.toContain('158.220.84.99');
    expect(b15Src).not.toContain('ACCT/');
    expect(b15Src.toUpperCase()).not.toContain('MUSER');
    const b16Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch16Dataset.ts'), 'utf8');
    expect(b16Src).not.toContain('<PSD>');
    expect(b16Src).not.toContain('<PWD>');
    expect(b16Src).not.toContain('ORACLE1');
    expect(b16Src).not.toContain('158.220.84.99');
    expect(b16Src).not.toContain('ACCT/');
    expect(b16Src.toUpperCase()).not.toContain('MUSER');
    const b17Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch17Dataset.ts'), 'utf8');
    expect(b17Src).not.toContain('<PSD>');
    expect(b17Src).not.toContain('<PWD>');
    expect(b17Src).not.toContain('ORACLE1');
    expect(b17Src).not.toContain('158.220.84.99');
    expect(b17Src).not.toContain('ACCT/');
    expect(b17Src.toUpperCase()).not.toContain('MUSER');
    const b18Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch18Dataset.ts'), 'utf8');
    expect(b18Src).not.toContain('<PSD>');
    expect(b18Src).not.toContain('<PWD>');
    expect(b18Src).not.toContain('ORACLE1');
    expect(b18Src).not.toContain('158.220.84.99');
    expect(b18Src).not.toContain('ACCT/');
    expect(b18Src.toUpperCase()).not.toContain('MUSER');
    const b19Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch19Dataset.ts'), 'utf8');
    expect(b19Src).not.toContain('<PSD>');
    expect(b19Src).not.toContain('<PWD>');
    expect(b19Src).not.toContain('ORACLE1');
    expect(b19Src).not.toContain('158.220.84.99');
    expect(b19Src).not.toContain('ACCT/');
    expect(b19Src.toUpperCase()).not.toContain('MUSER');
    const b20Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch20Dataset.ts'), 'utf8');
    expect(b20Src).not.toContain('<PSD>');
    expect(b20Src).not.toContain('<PWD>');
    expect(b20Src).not.toContain('ORACLE1');
    expect(b20Src).not.toContain('158.220.84.99');
    expect(b20Src).not.toContain('ACCT/');
    expect(b20Src.toUpperCase()).not.toContain('MUSER');
    const b21Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch21Dataset.ts'), 'utf8');
    expect(b21Src).not.toContain('<PSD>');
    expect(b21Src).not.toContain('<PWD>');
    expect(b21Src).not.toContain('ORACLE1');
    expect(b21Src).not.toContain('158.220.84.99');
    expect(b21Src).not.toContain('ACCT/');
    expect(b21Src.toUpperCase()).not.toContain('MUSER');
    const b22Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch22Dataset.ts'), 'utf8');
    expect(b22Src).not.toContain('<PSD>');
    expect(b22Src).not.toContain('<PWD>');
    expect(b22Src).not.toContain('ORACLE1');
    expect(b22Src).not.toContain('158.220.84.99');
    expect(b22Src).not.toContain('ACCT/');
    expect(b22Src.toUpperCase()).not.toContain('MUSER');
    const b23Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch23Dataset.ts'), 'utf8');
    expect(b23Src).not.toContain('<PSD>');
    expect(b23Src).not.toContain('<PWD>');
    expect(b23Src).not.toContain('ORACLE1');
    expect(b23Src).not.toContain('158.220.84.99');
    expect(b23Src).not.toContain('ACCT/');
    expect(b23Src.toUpperCase()).not.toContain('MUSER');
    const b24Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch24Dataset.ts'), 'utf8');
    expect(b24Src).not.toContain('<PSD>');
    expect(b24Src).not.toContain('<PWD>');
    expect(b24Src).not.toContain('ORACLE1');
    expect(b24Src).not.toContain('158.220.84.99');
    expect(b24Src).not.toContain('ACCT/');
    expect(b24Src.toUpperCase()).not.toContain('MUSER');
    const b25Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch25Dataset.ts'), 'utf8');
    expect(b25Src).not.toContain('<PSD>');
    expect(b25Src).not.toContain('<PWD>');
    expect(b25Src).not.toContain('ORACLE1');
    expect(b25Src).not.toContain('158.220.84.99');
    expect(b25Src).not.toContain('ACCT/');
    expect(b25Src.toUpperCase()).not.toContain('MUSER');
    const b26Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch26Dataset.ts'), 'utf8');
    expect(b26Src).not.toContain('<PSD>');
    expect(b26Src).not.toContain('<PWD>');
    expect(b26Src).not.toContain('ORACLE1');
    expect(b26Src).not.toContain('158.220.84.99');
    expect(b26Src).not.toContain('ACCT/');
    expect(b26Src.toUpperCase()).not.toContain('MUSER');
    const b27Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch27Dataset.ts'), 'utf8');
    expect(b27Src).not.toContain('<PSD>');
    expect(b27Src).not.toContain('<PWD>');
    expect(b27Src).not.toContain('ORACLE1');
    expect(b27Src).not.toContain('158.220.84.99');
    expect(b27Src).not.toContain('ACCT/');
    expect(b27Src.toUpperCase()).not.toContain('MUSER');
    const b28Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch28Dataset.ts'), 'utf8');
    expect(b28Src).not.toContain('<PSD>');
    expect(b28Src).not.toContain('<PWD>');
    expect(b28Src).not.toContain('ORACLE1');
    expect(b28Src).not.toContain('158.220.84.99');
    expect(b28Src).not.toContain('ACCT/');
    expect(b28Src.toUpperCase()).not.toContain('MUSER');
    const b29Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch29Dataset.ts'), 'utf8');
    expect(b29Src).not.toContain('<PSD>');
    expect(b29Src).not.toContain('<PWD>');
    expect(b29Src).not.toContain('ORACLE1');
    expect(b29Src).not.toContain('158.220.84.99');
    expect(b29Src).not.toContain('ACCT/');
    expect(b29Src.toUpperCase()).not.toContain('MUSER');
    const b30Src = readFileSync(resolve(process.cwd(), 'src/services/dwrBatch30Dataset.ts'), 'utf8');
    expect(b30Src).not.toContain('<PSD>');
    expect(b30Src).not.toContain('<PWD>');
    expect(b30Src).not.toContain('ORACLE1');
    expect(b30Src).not.toContain('158.220.84.99');
    expect(b30Src).not.toContain('ACCT/');
    expect(b30Src.toUpperCase()).not.toContain('MUSER');
    // 53 TRAIL_BAL_DUMMY dealers + 7 REC_DTL dealers + 32 DEALERS master entries = 92 unique SUP-DWR-* suppliers
    expect(getSuppliers().filter(s => s.id.startsWith('SUP-DWR-'))).toHaveLength(92);
    // Verify SRNO 1468 boundary splice & no itcode 538/938 collision
    const rec1468 = snapshot.dealerReceipts?.find(r => r.srno === 1468);
    expect(rec1468?.dealerName).toBe('DANISH JUPITER');
    expect(rec1468?.amount).toBe(75000);
    expect(snapshot.stockItems?.find(i => i.itcode === 538)?.name).toBe('WASHING MASHEEN PAK ROYAL 777');
    expect(snapshot.stockItems?.find(i => i.itcode === 938)?.name).toBe('SOUND SYSTEM XTREME TOUR 200');

    // Verify all 10 FORM installment accounts, ENG/CH numbers, OLD_ACC merges & commitments
    const installments = getInstallmentAccounts();
    expect(installments.map(a => a.accountNumber)).toEqual(
      expect.arrayContaining(['IA-674', 'IA-675', 'IA-676', 'L-140', 'L-147', 'L-148', 'L-149', 'L-152', 'MO-1761', 'MO-1762'])
    );
    const hassnain = installments.find(a => a.accountNumber === 'L-140');
    expect(hassnain?.customerName).toBe('M. HASSNAIN');
    expect(hassnain?.guarantor1Name).toBe('SHUJAAT');

    const noman = installments.find(a => a.accountNumber === 'IA-676');
    expect(noman?.customerName).toBe('NOMAN');
    expect(Number.isInteger(noman?.durationMonths)).toBe(true);
    expect(noman?.guarantor1Name).toBe('FIZAN AHMED');
    expect(noman?.guarantor2Name).toBe('MHABOB ARRHMAN');

    const amir = installments.find(a => a.accountNumber === 'IA-675');
    expect(amir?.notes).toContain('AK-222-AH-448');
    expect(amir?.notes).toContain('2650924');
    expect(amir?.notes).toContain('3651148');
    expect(amir?.schedule).toHaveLength(22);

    const shakeel = installments.find(a => a.accountNumber === 'L-148');
    expect(shakeel?.schedule).toHaveLength(9);

    const commitments = getInstallmentCommitments();
    expect(commitments.some(c => c.accountNumber === 'L-147')).toBe(true);
    expect(commitments.some(c => c.accountNumber === 'L-149')).toBe(true);
    expect(commitments.some(c => c.accountNumber === 'IA-674')).toBe(true);
    expect(commitments.some(c => c.accountNumber === 'L-152')).toBe(true);

    // 165 recovery slip vouchers posted + unique customer accounts created
    expect(getVouchers().filter(v => v.id.startsWith('VCH-DWR-SLIP-'))).toHaveLength(165);
    expect(getCustomers().filter(c => c.id.startsWith('CUST-DWR-FORM-'))).toHaveLength(10);
    expect(getAuditLogs().length).toBeGreaterThanOrEqual(89);

    // Verify 100% Audit Check PASS & zero discrepancies
    const audit = runComprehensiveErpAuditCheck();
    expect(audit.overallStatus).toBe('PASS');
    expect(audit.scorePercent).toBe(100);
    expect(audit.discrepancies).toEqual([]);
    expect(audit.oracleMigration.activitiesInAuditLog).toBe(89);
    expect(audit.oracleMigration.auditTablesVerified).toBe(102);
    expect(audit.oracleMigration.formsIngested).toBe(10);
    expect(audit.oracleMigration.recoverySlipsIngested).toBe(165);
    expect(audit.oracleMigration.debitsTracked).toBe(167);
    expect(memoryStorage.size).toBe(0);
  });

  it('44. Computes Installment Aging Breakdown, 30-Day Monthly Summary Report, and Multi-Sheet DWR/Summary Exports accurately', () => {
    clearToProductionEmpty();
    memoryStorage.clear();

    const { customer, supplier, product } = seedCleanFixtures();
    saveProduct({
      ...product,
      id: 'PROD-SUM-1',
      name: 'Dawlance 1.5T Inverter',
      sku: 'DAW-INV-18',
      barcode: 'BC-SUM-1',
      purchasePrice: 100000,
      retailPrice: 140000,
      stockQuantity: 10,
    });

    // Purchase + Sales in December 2026
    createPurchaseInvoice({
      invoiceNumber: 'PUR-DEC-100',
      supplierId: supplier.id,
      supplierName: supplier.companyName,
      date: '2026-12-05',
      items: [{
        productId: 'PROD-SUM-1',
        productName: 'Dawlance 1.5T Inverter',
        brand: 'Dawlance',
        modelNumber: 'INV-18',
        quantity: 4,
        purchasePrice: 100000,
        total: 400000,
      }],
      subTotal: 400000,
      discount: 0,
      tax: 0,
      freightCharges: 0,
      grandTotal: 400000,
      paidAmount: 400000,
      remainingBalance: 0,
      paymentMethod: 'Cash',
      status: 'Received',
    });

    createSalesInvoice({
      invoiceNumber: 'INV-DEC-200',
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      saleType: 'Cash',
      date: '2026-12-10',
      items: [{
        productId: 'PROD-SUM-1',
        productName: 'Dawlance 1.5T Inverter',
        brand: 'Dawlance',
        modelNumber: 'INV-18',
        quantity: 2,
        unitPrice: 140000,
        costPrice: 100000,
        discount: 0,
        total: 280000,
      }],
      subTotal: 280000,
      discount: 0,
      tax: 0,
      grandTotal: 280000,
      paidAmount: 280000,
      changeAmount: 0,
      remainingBalance: 0,
      paymentMethod: 'Cash',
      salesPerson: 'Admin',
    });

    recordDailyShopExpense({
      amount: 5000,
      paymentMethod: 'Cash',
      date: '2026-12-12',
      description: 'Showroom Tea & Electricity Bill',
    });

    // Installment account with Overdue (Dec 10), Due Today (Dec 18), Upcoming in Dec (Dec 25), and Next Month (Jan 10)
    const inst = createInstallmentAccount({
      accountNumber: 'AGING-DEC-1',
      salesInvoiceNo: 'INV-AGING-1',
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      customerCnic: customer.cnic,
      customerAddress: customer.address,
      productId: 'PROD-SUM-1',
      productName: 'Dawlance 1.5T Inverter',
      productModel: 'INV-18',
      cashPrice: 140000,
      installmentPrice: 160000,
      downPayment: 40000,
      financedAmount: 100000,
      markupPercentage: 20,
      markupAmount: 20000,
      totalFinancedPayable: 120000,
      totalPayableWithDown: 160000,
      durationMonths: 4,
      monthlyInstallment: 30000,
      startDate: '2026-12-01',
      firstDueDate: '2026-12-10',
      recoveryOfficerId: 'EMP-1',
      recoveryOfficerName: 'Kamran',
      schedule: [
        { installmentNumber: 1, dueDate: '2026-12-10', principalAmount: 25000, markupAmount: 5000, totalDue: 30000, paidAmount: 0, remainingAmount: 30000, status: 'Overdue' },
        { installmentNumber: 2, dueDate: '2026-12-18', principalAmount: 25000, markupAmount: 5000, totalDue: 30000, paidAmount: 0, remainingAmount: 30000, status: 'Upcoming' },
        { installmentNumber: 3, dueDate: '2026-12-25', principalAmount: 25000, markupAmount: 5000, totalDue: 30000, paidAmount: 0, remainingAmount: 30000, status: 'Upcoming' },
        { installmentNumber: 4, dueDate: '2027-01-10', principalAmount: 25000, markupAmount: 5000, totalDue: 30000, paidAmount: 0, remainingAmount: 30000, status: 'Upcoming' },
      ],
    });
    expect(inst.accountNumber).toBe('AGING-DEC-1');

    const aging = getInstallmentAgingBreakdown({
      asOfDate: '2026-12-18',
      monthKey: '2026-12',
    });
    expect(aging.overdue.count).toBe(1);
    expect(aging.overdue.amount).toBe(30000);
    expect(aging.overdue.items[0].daysDelta).toBe(8);
    expect(aging.dueToday.count).toBe(1);
    expect(aging.dueToday.amount).toBe(30000);
    expect(aging.upcoming.count).toBe(1); // Only Dec 25, excludes Jan 10 from current month!
    expect(aging.upcoming.amount).toBe(30000);
    expect(aging.collectedThisMonth).toBe(40000); // Down payment in Dec
    expect(aging.totalScheduledPending).toBe(90000);

    // Verify 30-day cycle Monthly Summary Report aggregation
    const summary30 = getMonthlyCycleSummaryReport({
      mode: 'rolling30',
      monthKey: '2026-12',
      referenceDate: new Date('2026-12-18T12:00:00Z'),
    });
    expect(summary30.netSalesTotal).toBe(280000);
    expect(summary30.cogsTotal).toBe(200000);
    expect(summary30.dailyExpensesTotal).toBe(5000);
    expect(summary30.totalExpenses).toBe(205000); // COGS 200k + Shop Expense 5k
    expect(summary30.netProfit).toBe(75000); // 280k - 205k
    expect(summary30.purchasesTotal).toBe(400000);
    expect(summary30.recoveriesIn).toBe(40000);

    // Verify Excel workbooks build cleanly for Monthly Summary + DWR Saved Records
    const summaryWb = buildMonthlySummaryWorkbook(summary30, aging);
    expect(summaryWb.SheetNames).toEqual(['Monthly_Summary', 'Aging_Summary', 'Installment_Schedule']);
    const summaryRows = XLSX.utils.sheet_to_json(summaryWb.Sheets['Monthly_Summary']) as Array<{ Metric: string; Value: any }>;
    expect(summaryRows.find(r => r.Metric === 'Net Profit (PKR)')?.Value).toBe(75000);

    const mig = ingestOracleDumpMigration(PROVIDED_DWR_COMPLETE_DUMP, {
      sourceName: 'wr_backup_final_02122026.dmp',
      persistRemote: false,
    });
    const dwrWb = buildDwrMigrationWorkbook(mig);
    expect(dwrWb.SheetNames).toEqual([
      'DWR_FORM_Accounts',
      'DWR_SLIP_DTL_Recoveries',
      'DWR_DEBIT_Schedules',
      'DWR_TRAIL_BAL_Dealers',
      'DWR_STOCK_Items',
      'DWR_REC_DealerReceipts',
      'DWR_PUR_Vehicles',
      'DWR_TARGETS',
      'DWR_SCH_Cheques',
      'DWR_CASH_MST_Invoices',
      'DWR_DEBIT_Accounts',
      'DWR_CASH_DTL_Items',
      'DWR_FORM_Batch5',
      'DWR_SLIP_DTL_Batch5',
      'DWR_PUR_MST_Headers',
      'DWR_BRANCHES',
      'DWR_CASH_OLD_ITEM',
      'DWR_CHQ_INSTALLMENT',
      'DWR_DEALERS',
      'DWR_DEALERS_OLD',
      'DWR_AL_ACTIVITY',
      'DWR_AL_AUDIT_SETUP',
    ]);
    const formRows = XLSX.utils.sheet_to_json(dwrWb.Sheets['DWR_FORM_Accounts']) as Array<Record<string, any>>;
    expect(formRows).toHaveLength(10);
    expect(formRows.some(r => r['A/C #'] === 'IA-676')).toBe(true);
    expect(formRows.some(r => r['A/C #'] === 'L-140')).toBe(true);
    expect(formRows.some(r => r['A/C #'] === 'IA-675' && r['Engine #'] === '2650924')).toBe(true);
    const dealerRows = XLSX.utils.sheet_to_json(dwrWb.Sheets['DWR_TRAIL_BAL_Dealers']) as Array<Record<string, any>>;
    expect(dealerRows).toHaveLength(54);
    const stockRows = XLSX.utils.sheet_to_json(dwrWb.Sheets['DWR_STOCK_Items']) as Array<Record<string, any>>;
    expect(stockRows).toHaveLength(301);
    const recRows = XLSX.utils.sheet_to_json(dwrWb.Sheets['DWR_REC_DealerReceipts']) as Array<Record<string, any>>;
    expect(recRows).toHaveLength(1692);
    const purRows = XLSX.utils.sheet_to_json(dwrWb.Sheets['DWR_PUR_Vehicles']) as Array<Record<string, any>>;
    expect(purRows).toHaveLength(1367);
    const cashInvRows = XLSX.utils.sheet_to_json(dwrWb.Sheets['DWR_CASH_MST_Invoices']) as Array<Record<string, any>>;
    expect(cashInvRows).toHaveLength(9410);
    const legacyDebitRows = XLSX.utils.sheet_to_json(dwrWb.Sheets['DWR_DEBIT_Accounts']) as Array<Record<string, any>>;
    expect(legacyDebitRows).toHaveLength(20640); // 20,639 unique accounts + 1 G-269 loop summary
    expect(XLSX.utils.sheet_to_json(dwrWb.Sheets['DWR_CASH_DTL_Items'])).toHaveLength(10052);
    expect(XLSX.utils.sheet_to_json(dwrWb.Sheets['DWR_FORM_Batch5'])).toHaveLength(41);
    expect(XLSX.utils.sheet_to_json(dwrWb.Sheets['DWR_SLIP_DTL_Batch5'])).toHaveLength(285);
    expect(XLSX.utils.sheet_to_json(dwrWb.Sheets['DWR_PUR_MST_Headers'])).toHaveLength(671);
    expect(XLSX.utils.sheet_to_json(dwrWb.Sheets['DWR_BRANCHES'])).toHaveLength(2);
    expect(XLSX.utils.sheet_to_json(dwrWb.Sheets['DWR_SCH_Cheques'])).toHaveLength(12);
    expect(XLSX.utils.sheet_to_json(dwrWb.Sheets['DWR_CASH_OLD_ITEM'])).toHaveLength(61);
    expect(XLSX.utils.sheet_to_json(dwrWb.Sheets['DWR_CHQ_INSTALLMENT'])).toHaveLength(3);
    expect(XLSX.utils.sheet_to_json(dwrWb.Sheets['DWR_DEALERS'])).toHaveLength(91);
    expect(XLSX.utils.sheet_to_json(dwrWb.Sheets['DWR_DEALERS_OLD'])).toHaveLength(12);

    // Verify DashboardView & AuditBackupView controls + absence of forbidden window.open/alert
    const dashSrc = readFileSync(resolve(process.cwd(), 'src/components/dashboard/DashboardView.tsx'), 'utf8');
    expect(dashSrc).toContain('Installment Aging Breakdown');
    expect(dashSrc).toContain('Monthly Summary Report');
    expect(dashSrc).toContain('monthly-summary-print-sheet');
    expect(dashSrc).toContain('Export All DWR (.xlsx)');
    expect(dashSrc).toContain('ClientInquiryFinder');
    expect(dashSrc).not.toContain('window.open(');
    expect(dashSrc).not.toContain('window.alert(');

    const auditSrc = readFileSync(resolve(process.cwd(), 'src/components/audit/AuditBackupView.tsx'), 'utf8');
    expect(auditSrc).toContain('Export DWR (.xlsx)');
    expect(memoryStorage.size).toBe(0);
  });

  it('45. Supports instant Client Inquiry search, SLIP_DTL UPDATE/DELETE reconciliation, and additive CASH_MST/CASH_DTL future dumps', () => {
    clearToProductionEmpty();
    memoryStorage.clear();

    const baseSnap = ingestOracleDumpMigration(PROVIDED_DWR_COMPLETE_DUMP, {
      sourceName: 'wr_backup_final_02122026.dmp',
      persistRemote: false,
    });

    // Search by engine number, old A/C, and customer name
    const byEng = searchDwrClientRecords(baseSnap, '769851');
    expect(byEng.forms.map(f => f.acno)).toEqual(['IA-674']);

    const byOldAcc = searchDwrClientRecords(baseSnap, 'AK-222-AH-448');
    expect(byOldAcc.forms.map(f => f.acno)).toEqual(['IA-675']);

    const byName = searchDwrClientRecords(baseSnap, 'AJAB GUL');
    expect(byName.forms.some(f => f.acno === 'L-147')).toBe(true);

    const byL140 = searchDwrClientRecords(baseSnap, 'L-140');
    expect(byL140.forms.map(f => f.cname)).toEqual(['M. HASSNAIN']);

    const byBurhan = searchDwrClientRecords(baseSnap, 'BURHAN ABAAS');
    expect(byBurhan.slips.some(s => s.srno === '170697' && s.amount === 1500)).toBe(true);

    const byAudionic = searchDwrClientRecords(baseSnap, 'AUDIONIC');
    expect(byAudionic.trialBalanceParties.map(p => p.name)).toEqual(
      expect.arrayContaining(['AUDIONIC', 'DISTRIBUTER AUDIONIC'])
    );

    const byPel = searchDwrClientRecords(baseSnap, 'PEL COMPONY');
    expect(byPel.trialBalanceParties[0]?.openingBalance).toBe(-451034548);

    // Search Batch 3 tables: stock items, dealer receipts, and purchase engine/chassis/contact
    const byHaierWm = searchDwrClientRecords(baseSnap, 'HAIER 80-1217');
    expect(byHaierWm.stockItems.some(i => i.itcode === 1219)).toBe(true);

    const byDanish = searchDwrClientRecords(baseSnap, 'DANISH JUPITER', 2000);
    expect(byDanish.dealerReceipts.length).toBeGreaterThanOrEqual(797);

    const byPurEng = searchDwrClientRecords(baseSnap, '732796');
    expect(byPurEng.purchaseRecords.some(p => p.srno === 4075 && p.chNo === '739080')).toBe(true);

    const byShoaib = searchDwrClientRecords(baseSnap, '0311 4602710');
    expect(byShoaib.purchaseRecords.some(p => p.remarks === 'SHOAIB HASSAN' && p.commitment === 'KTL-8398')).toBe(true);

    // Search Batch 4 tables: CASH_MST invoices, legacy DEBIT accounts, and G-269 loop summary
    const byTanweer = searchDwrClientRecords(baseSnap, 'TANWEER ALAM');
    expect(byTanweer.cashInvoices.some(c => c.srno === 8889 && c.cnicOrAlt === '36302-8683397-1')).toBe(true);
    const byCnic = searchDwrClientRecords(baseSnap, '36302-8683397-1');
    expect(byCnic.cashInvoices.some(c => c.phone === '0318 2484620')).toBe(true);
    const byLegacyAc = searchDwrClientRecords(baseSnap, 'MM-894');
    expect(byLegacyAc.legacyDebitAccounts.some(a => a.acno === 'MM-894' && a.paidCount === 2)).toBe(true);
    const byI622 = searchDwrClientRecords(baseSnap, 'I-622');
    expect(byI622.legacyDebitAccounts.some(a => a.acno === 'I-622' && a.totalMonths === 19)).toBe(true);
    const byAg25 = searchDwrClientRecords(baseSnap, 'AG-25');
    expect(byAg25.legacyDebitAccounts.some(a => a.acno === 'AG-25' && a.paidCount === 8)).toBe(true);
    const byG269 = searchDwrClientRecords(baseSnap, 'G-269');
    expect(byG269.anomalousLoops.some(l => l.acno === 'G-269' && l.rowCount === 4318)).toBe(true);

    // Search Batch 5 tables: CASH_DTL items, Batch 5 FORM, Batch 5 SLIP_DTL, and PUR_MST headers
    const byKgw = searchDwrClientRecords(baseSnap, 'KGW-0977');
    expect(byKgw.cashDetailLines.some(c => c.srno === '4681' && c.engNo === '131246443')).toBe(true);
    const byAqeel = searchDwrClientRecords(baseSnap, 'AQEEL AHMED');
    expect(byAqeel.batch5Forms.some(f => f.acno === 'AK-431' && f.total === 70000)).toBe(true);
    const byZiman = searchDwrClientRecords(baseSnap, 'ZIMAN SIDIQUI');
    expect(byZiman.batch5Slips.some(s => s.srno === '171761' && s.amount === 8000)).toBe(true);
    const byPur1011 = searchDwrClientRecords(baseSnap, '1011');
    expect(byPur1011.batch5PurMst.some(p => p.srno === '858' && p.coRef === '1011')).toBe(true);

    // Search Batch 6 records: CASH_MST invoices (BR1 & BR2, historical 2019..2026) and CASH_DTL continuation
    const byAsifQasmi = searchDwrClientRecords(baseSnap, 'SYED ASIF QASMI');
    expect(byAsifQasmi.cashInvoices.some(c => c.srno === 6740 && c.billNo === '6150' && c.cashAmount === 15500)).toBe(true);
    const byBill9734 = searchDwrClientRecords(baseSnap, '9734');
    expect(byBill9734.cashInvoices.some(c => c.srno === 8646 && c.customerName === 'ZAHIR SAHAB' && c.userName === 'NAQACH')).toBe(true);
    const byBr2 = searchDwrClientRecords(baseSnap, 'KAMRAN SIDEQUI br2');
    expect(byBr2.cashInvoices.some(c => c.srno === 1511 && c.brCode === 2 && c.cashAmount === 63000)).toBe(true);
    const byPel2200 = searchDwrClientRecords(baseSnap, 'FRIDGE PEL 2200GD');
    expect(byPel2200.cashDetailLines.some(c => c.srno === '4247' && c.saleRate === 16000)).toBe(true);

    // Search Batch 7 records: new FORM MO-1763 and new SLIP_DTL rows (with decoded XML entities)
    const byNazeer = searchDwrClientRecords(baseSnap, 'MO-1763');
    expect(byNazeer.batch5Forms.some(f => f.acno === 'MO-1763' && f.cname === 'NAZEER' && f.total === 42000)).toBe(true);
    const byTcl40 = searchDwrClientRecords(baseSnap, '40S51K');
    expect(byTcl40.batch5Slips.some(s => s.srno === '172108' && s.remarks === 'LED TCL 40" 40S51K')).toBe(true);

    // Search Batch 8 records: legacy DEBIT accounts (BR1 & BR2, merged with Batch 30 continuation)
    const byI1487 = searchDwrClientRecords(baseSnap, 'I-1487');
    expect(byI1487.legacyDebitAccounts.some(a => a.acno === 'I-1487' && a.totalMonths === 20 && a.paidCount === 10)).toBe(true);
    const byK1Br2 = searchDwrClientRecords(baseSnap, 'K-1 br2');
    expect(byK1Br2.legacyDebitAccounts.some(a => a.acno === 'K-1' && a.brCode === 2 && a.unpaidCount === 42)).toBe(true);
    const byMo1122 = searchDwrClientRecords(baseSnap, 'MO-1122');
    expect(byMo1122.legacyDebitAccounts.some(a => a.acno === 'MO-1122' && a.monthly === 3500 && a.totalMonths === 10)).toBe(true);
    // Search Batch 9 records: merged spanning account + new BR1 & BR2 accounts
    const byAi605 = searchDwrClientRecords(baseSnap, 'AI-605');
    expect(byAi605.legacyDebitAccounts.some(a => a.acno === 'AI-605' && a.totalMonths === 10 && a.paidCount === 9)).toBe(true);
    const byAj733 = searchDwrClientRecords(baseSnap, 'AJ-733');
    expect(byAj733.legacyDebitAccounts.some(a => a.acno === 'AJ-733' && a.totalMonths === 9 && a.unpaidCount === 1)).toBe(true);
    const byK219Br2 = searchDwrClientRecords(baseSnap, 'K-219 br2');
    expect(byK219Br2.legacyDebitAccounts.some(a => a.acno === 'K-219' && a.brCode === 2 && a.totalMonths === 22)).toBe(true);
    // Search Batch 10 records: gap CASH_DTL lines (SRNO 909..6282) + seam-patched SRNO 8685
    const byB10Eng = searchDwrClientRecords(baseSnap, '2527981');
    expect(byB10Eng.cashDetailLines.some(c => c.srno === '6175' && c.chNo === '3528695' && c.saleRate === 122500)).toBe(true);
    const byB10Srno4240 = searchDwrClientRecords(baseSnap, '4240');
    expect(byB10Srno4240.cashDetailLines.some(c => c.srno === '4240' && c.itcode === '1057' && c.saleRate === 130000)).toBe(true);
    const bySeam8685 = searchDwrClientRecords(baseSnap, '8685');
    expect(bySeam8685.cashDetailLines.some(c => c.srno === '8685' && c.itcode === '1288' && c.saleRate === 90000)).toBe(true);
    // Search Batch 11 records: new CASH_MST (8648..8871 & 9205..9528), DEBIT (U/V/Q/R/S/A/B/C/D), CASH_OLD_ITEM, CHQ_INSTALLMENT, DEALERS, DEALERS_OLD
    const byB11Seam8871 = searchDwrClientRecords(baseSnap, 'M. ASIM');
    expect(byB11Seam8871.cashInvoices.some(c => c.srno === 8871 && c.cashAmount === 115500 && c.billNo === '9105')).toBe(true);
    const byB11Tail9527 = searchDwrClientRecords(baseSnap, 'FAIAD ARHMAN');
    expect(byB11Tail9527.cashInvoices.some(c => c.srno === 9527 && c.cashAmount === 72500 && c.date === '2026-11-11')).toBe(true);
    const byB11Debit = searchDwrClientRecords(baseSnap, 'U-273');
    expect(byB11Debit.legacyDebitAccounts.some(a => a.acno === 'U-273' && a.monthly === 1000 && a.latestBalance === -999.9)).toBe(true);
    const byB11OldItem = searchDwrClientRecords(baseSnap, '7281 old item');
    expect(byB11OldItem.cashOldItems?.some(c => c.srno === 7281 && c.itcode === 1337 && c.rate === 2500)).toBe(true);
    const byB11ChqInst = searchDwrClientRecords(baseSnap, '26247328367');
    expect(byB11ChqInst.chqInstallments?.some(c => c.acno === 'A-1' && c.amount === 5000)).toBe(true);
    const byB11Dealer = searchDwrClientRecords(baseSnap, 'MERAIJ TRADERS');
    expect(byB11Dealer.dealersMaster?.some(d => d.idAc === '3' && d.cell1 === '0345 8570701')).toBe(true);
    const byB11OldDealer = searchDwrClientRecords(baseSnap, 'HR TRADERS old dealer');
    expect(byB11OldDealer.dealersOld?.some(d => d.brCode === 4 && d.name === 'NEHAL MALIK (MTC)')).toBe(true);
    // Search Batch 12 records: spanning C-43 merge, century-typo-fixed B-34, A-212, U-189, C-162, U-132, plus Batch 11 C-425 negative exponent fix
    const byB11C425 = searchDwrClientRecords(baseSnap, 'C-425');
    expect(byB11C425.legacyDebitAccounts.some(a => a.acno === 'C-425' && a.latestBalance === -3699.9)).toBe(true);
    const byB12C43 = searchDwrClientRecords(baseSnap, 'C-43');
    expect(byB12C43.legacyDebitAccounts.some(a => a.acno === 'C-43' && a.totalMonths === 20 && a.paidCount === 20 && a.latestBalance === 0.1)).toBe(true);
    const byB12B34 = searchDwrClientRecords(baseSnap, 'B-34');
    expect(byB12B34.legacyDebitAccounts.some(a => a.acno === 'B-34' && a.totalMonths === 27 && a.paidCount === 26 && a.firstDueDate === '2015-08-11' && a.lastDueDate === '2017-10-11' && a.latestBalance === -99.9 && a.hasLegacyDateTypo === true)).toBe(true);
    const byB12A212 = searchDwrClientRecords(baseSnap, 'A-212');
    expect(byB12A212.legacyDebitAccounts.some(a => a.acno === 'A-212' && a.totalMonths === 20 && a.hasLegacyDateTypo === true)).toBe(true);
    const byB12U189 = searchDwrClientRecords(baseSnap, 'U-189');
    expect(byB12U189.legacyDebitAccounts.some(a => a.acno === 'U-189' && a.totalMonths === 10 && a.latestBalance === -499.9)).toBe(true);
    const byB12C162 = searchDwrClientRecords(baseSnap, 'C-162');
    expect(byB12C162.legacyDebitAccounts.some(a => a.acno === 'C-162' && a.totalMonths === 22 && a.paidCount === 21 && a.latestBalance === -2999.9)).toBe(true);
    const byB12U132 = searchDwrClientRecords(baseSnap, 'U-132');
    expect(byB12U132.legacyDebitAccounts.some(a => a.acno === 'U-132' && a.totalMonths === 1000 && a.latestBalance === -119099.9)).toBe(true);
    // Batch 13 spanning & brand-new account checks
    const byB13C163 = searchDwrClientRecords(baseSnap, 'C-163');
    expect(byB13C163.legacyDebitAccounts.some(a => a.acno === 'C-163' && a.totalMonths === 25 && a.latestBalance === -3899.9)).toBe(true);
    const byB13U58 = searchDwrClientRecords(baseSnap, 'U-58');
    expect(byB13U58.legacyDebitAccounts.some(a => a.acno === 'U-58' && a.totalMonths === 13 && a.firstDueDate === '2017-10-07' && a.lastDueDate === '2018-10-07' && a.latestBalance === -99.9 && a.hasLegacyDateTypo === true)).toBe(true);
    const byB13D112 = searchDwrClientRecords(baseSnap, 'D-112');
    expect(byB13D112.legacyDebitAccounts.some(a => a.acno === 'D-112' && a.totalMonths === 18 && a.blankCount === 18 && a.latestBalance === null)).toBe(true);
    const byB13U254A = searchDwrClientRecords(baseSnap, 'U-254/A');
    expect(byB13U254A.legacyDebitAccounts.some(a => a.acno === 'U-254/A' && a.totalMonths === 16 && a.latestBalance === -6000)).toBe(true);
    const byB13S325 = searchDwrClientRecords(baseSnap, 'S-325');
    expect(byB13S325.legacyDebitAccounts.some(a => a.acno === 'S-325' && a.totalMonths === 9 && a.latestBalance === -1299.9)).toBe(true);
    const byB13C210 = searchDwrClientRecords(baseSnap, 'C-210');
    expect(byB13C210.legacyDebitAccounts.some(a => a.acno === 'C-210' && a.totalMonths === 26 && a.latestBalance === -10299.9)).toBe(true);
    // Batch 14 brand-new & spanning account checks
    const byB14D162 = searchDwrClientRecords(baseSnap, 'D-162');
    expect(byB14D162.legacyDebitAccounts.some(a => a.acno === 'D-162' && a.totalMonths === 24 && a.latestBalance === -50199.9)).toBe(true);
    const byB14E1 = searchDwrClientRecords(baseSnap, 'E-1');
    expect(byB14E1.legacyDebitAccounts.some(a => a.acno === 'E-1' && a.totalMonths === 22 && a.latestBalance === -24199.9)).toBe(true);
    const byB14V85 = searchDwrClientRecords(baseSnap, 'V-85');
    expect(byB14V85.legacyDebitAccounts.some(a => a.acno === 'V-85' && a.totalMonths === 9 && a.latestBalance === -2999.9)).toBe(true);
    const byB14V279 = searchDwrClientRecords(baseSnap, 'V-279');
    expect(byB14V279.legacyDebitAccounts.some(a => a.acno === 'V-279' && a.totalMonths === 10 && a.latestBalance === -6090.81)).toBe(true);
    const byB14C398 = searchDwrClientRecords(baseSnap, 'C-398');
    expect(byB14C398.legacyDebitAccounts.some(a => a.acno === 'C-398' && a.totalMonths === 24 && a.latestBalance === -999.9)).toBe(true);
    // Batch 15 brand-new & multi-year schedule account checks
    const byB15V282 = searchDwrClientRecords(baseSnap, 'V-282');
    expect(byB15V282.legacyDebitAccounts.some(a => a.acno === 'V-282' && a.totalMonths === 8 && a.latestBalance === -499.9)).toBe(true);
    const byB15V371 = searchDwrClientRecords(baseSnap, 'V-371');
    expect(byB15V371.legacyDebitAccounts.some(a => a.acno === 'V-371' && a.totalMonths === 162 && a.lastDueDate === '2031-11-30' && a.latestBalance === -270376.44)).toBe(true);
    const byB15W380 = searchDwrClientRecords(baseSnap, 'W-380');
    expect(byB15W380.legacyDebitAccounts.some(a => a.acno === 'W-380' && a.totalMonths === 68 && a.latestBalance === -62999.9)).toBe(true);
    const byB15E128 = searchDwrClientRecords(baseSnap, 'E-128');
    expect(byB15E128.legacyDebitAccounts.some(a => a.acno === 'E-128' && a.totalMonths === 22 && a.paidCount === 22 && a.latestBalance === 0.1)).toBe(true);
    const byB15A1 = searchDwrClientRecords(baseSnap, 'A-1', 2000);
    expect(byB15A1.legacyDebitAccounts.some(a => a.acno === 'A-1' && a.totalMonths === 12 && a.firstDueDate === '2013-10-02' && a.latestBalance === -43799.9)).toBe(true);
    // Batch 16 brand-new & spanning multi-year schedule account checks
    const byB16A8 = searchDwrClientRecords(baseSnap, 'A-8', 2000);
    expect(byB16A8.legacyDebitAccounts.some(a => a.acno === 'A-8' && a.totalMonths === 15 && a.firstDueDate === '2013-11-12' && a.latestBalance === -7499.9)).toBe(true);
    const byB16W450 = searchDwrClientRecords(baseSnap, 'W-450');
    expect(byB16W450.legacyDebitAccounts.some(a => a.acno === 'W-450' && a.totalMonths === 42 && a.paidCount === 42 && a.latestBalance === 0.1)).toBe(true);
    const byB16X1 = searchDwrClientRecords(baseSnap, 'X-1', 2000);
    expect(byB16X1.legacyDebitAccounts.some(a => a.acno === 'X-1' && a.totalMonths === 9 && a.latestBalance === -1299.9)).toBe(true);
    const byB16X238 = searchDwrClientRecords(baseSnap, 'X-238');
    expect(byB16X238.legacyDebitAccounts.some(a => a.acno === 'X-238' && a.totalMonths === 90 && a.lastDueDate === '2026-10-07' && a.latestBalance === -80999.9)).toBe(true);
    const byB16X252 = searchDwrClientRecords(baseSnap, 'X-252');
    expect(byB16X252.legacyDebitAccounts.some(a => a.acno === 'X-252' && a.totalMonths === 8 && a.lastDueDate === '2020-01-10' && a.latestBalance === -8000)).toBe(true);
    const byB16F1 = searchDwrClientRecords(baseSnap, 'F-1', 2000);
    expect(byB16F1.legacyDebitAccounts.some(a => a.acno === 'F-1' && a.totalMonths === 22 && a.paidCount === 21 && a.unpaidCount === 1 && a.latestBalance === -2699.9)).toBe(true);
    const byB16AA1 = searchDwrClientRecords(baseSnap, 'AA-1');
    expect(byB16AA1.legacyDebitAccounts.some(a => a.acno === 'AA-1' && a.totalMonths === 10 && a.paidCount === 9 && a.unpaidCount === 1 && a.latestBalance === -599.9)).toBe(true);
    // Batch 17 century-typo, blank-schedule, multi-year & tail account checks
    const byB17X349 = searchDwrClientRecords(baseSnap, 'X-349');
    expect(byB17X349.legacyDebitAccounts.some(a => a.acno === 'X-349' && a.totalMonths === 9 && a.firstDueDate === '2019-06-08' && a.lastDueDate === '2020-02-08' && a.latestBalance === -999.9 && a.hasLegacyDateTypo === true)).toBe(true);
    const byB17X354 = searchDwrClientRecords(baseSnap, 'X-354');
    expect(byB17X354.legacyDebitAccounts.some(a => a.acno === 'X-354' && a.totalMonths === 18 && a.paidCount === 18 && a.firstDueDate === '2019-06-09' && a.lastDueDate === '2020-11-09' && a.latestBalance === 0.1 && a.hasLegacyDateTypo === true)).toBe(true);
    const byB17X361 = searchDwrClientRecords(baseSnap, 'X-361');
    expect(byB17X361.legacyDebitAccounts.some(a => a.acno === 'X-361' && a.totalMonths === 10 && a.blankCount === 10 && a.latestBalance === null)).toBe(true);
    const byB17AA7 = searchDwrClientRecords(baseSnap, 'AA-7');
    expect(byB17AA7.legacyDebitAccounts.some(a => a.acno === 'AA-7' && a.totalMonths === 450 && a.paidCount === 90 && a.blankCount === 360 && a.lastDueDate === '2056-10-15' && a.latestBalance === 36000.1)).toBe(true);
    const byB17AA9 = searchDwrClientRecords(baseSnap, 'AA-9');
    expect(byB17AA9.legacyDebitAccounts.some(a => a.acno === 'AA-9' && a.totalMonths === 69 && a.paidCount === 69 && a.lastDueDate === '2025-02-16' && a.latestBalance === 0.1)).toBe(true);
    const byB17Y1 = searchDwrClientRecords(baseSnap, 'Y-1', 2000);
    expect(byB17Y1.legacyDebitAccounts.some(a => a.acno === 'Y-1' && a.totalMonths === 10 && a.latestBalance === -2499.9)).toBe(true);
    const byB17Y211 = searchDwrClientRecords(baseSnap, 'Y-211');
    expect(byB17Y211.legacyDebitAccounts.some(a => a.acno === 'Y-211' && a.totalMonths === 11 && a.paidCount === 5 && a.unpaidCount === 6 && a.lastDueDate === '2020-07-20' && a.latestBalance === -12499.9)).toBe(true);
    // Batch 18 head, long-horizon schedule, high-month & tail account checks (G-93 spans into B19; G-4 spans into B20)
    const byB18Y213 = searchDwrClientRecords(baseSnap, 'Y-213');
    expect(byB18Y213.legacyDebitAccounts.some(a => a.acno === 'Y-213' && a.totalMonths === 6 && a.paidCount === 4 && a.unpaidCount === 2 && a.firstDueDate === '2019-09-21' && a.lastDueDate === '2020-02-21' && a.latestBalance === -1999.9)).toBe(true);
    const byB18Z108 = searchDwrClientRecords(baseSnap, 'Z-108');
    expect(byB18Z108.legacyDebitAccounts.some(a => a.acno === 'Z-108' && a.monthly === 8.8 && a.totalMonths === 2500 && a.unpaidCount === 82 && a.blankCount === 2418 && a.firstDueDate === '2020-01-31' && a.lastDueDate === '2228-04-30' && a.latestBalance === -721.5)).toBe(true);
    const byB18G4 = searchDwrClientRecords(baseSnap, 'G-4', 2000);
    expect(byB18G4.legacyDebitAccounts.some(a => a.acno === 'G-4' && a.totalMonths === 75 && a.paidCount === 75 && a.lastDueDate === '2026-02-06' && a.latestBalance === 0.1)).toBe(true);
    const byB18F237 = searchDwrClientRecords(baseSnap, 'F-237');
    expect(byB18F237.legacyDebitAccounts.some(a => a.acno === 'F-237' && a.totalMonths === 53 && a.paidCount === 43 && a.unpaidCount === 10 && a.lastDueDate === '2024-03-15' && a.latestBalance === -9999.9)).toBe(true);
    const byB18F200 = searchDwrClientRecords(baseSnap, 'F-200');
    expect(byB18F200.legacyDebitAccounts.some(a => a.acno === 'F-200' && a.totalMonths === 38 && a.paidCount === 37 && a.unpaidCount === 1 && a.lastDueDate === '2022-11-02' && a.latestBalance === -1999.9)).toBe(true);
    const byB18G93 = searchDwrClientRecords(baseSnap, 'G-93');
    expect(byB18G93.legacyDebitAccounts.some(a => a.acno === 'G-93' && a.totalMonths === 21 && a.paidCount === 20 && a.unpaidCount === 1 && a.firstDueDate === '2020-02-27' && a.lastDueDate === '2021-11-27' && a.latestBalance === -699.9)).toBe(true);
    // Batch 19 high-month, new boundary & tail account checks
    const byB19G156 = searchDwrClientRecords(baseSnap, 'G-156');
    expect(byB19G156.legacyDebitAccounts.some(a => a.acno === 'G-156' && a.totalMonths === 27 && a.paidCount === 27 && a.lastDueDate === '2022-07-19' && a.latestBalance === 0.1)).toBe(true);
    const byB19G165 = searchDwrClientRecords(baseSnap, 'G-165');
    expect(byB19G165.legacyDebitAccounts.some(a => a.acno === 'G-165' && a.monthly === 17000 && a.totalMonths === 2 && a.paidCount === 2 && a.latestBalance === 0.1)).toBe(true);
    const byB19AA100 = searchDwrClientRecords(baseSnap, 'AA-100');
    expect(byB19AA100.legacyDebitAccounts.some(a => a.acno === 'AA-100' && a.totalMonths === 7 && a.paidCount === 6 && a.unpaidCount === 1 && a.latestBalance === -499.9)).toBe(true);
    const byB19AA156 = searchDwrClientRecords(baseSnap, 'AA-156');
    expect(byB19AA156.legacyDebitAccounts.some(a => a.acno === 'AA-156' && a.totalMonths === 8 && a.paidCount === 7 && a.unpaidCount === 1 && a.firstDueDate === '2020-07-06' && a.lastDueDate === '2021-03-06' && a.latestBalance === -799.9)).toBe(true);
    const byB19Z363 = searchDwrClientRecords(baseSnap, 'Z-363');
    expect(byB19Z363.legacyDebitAccounts.some(a => a.acno === 'Z-363' && a.totalMonths === 6 && a.paidCount === 4 && a.unpaidCount === 2 && a.latestBalance === -5499.9)).toBe(true);
    // Batch 20 leading-space trimmed, hyphenated-suffix, long-horizon & tail account checks
    const byB20AA157 = searchDwrClientRecords(baseSnap, 'AA-157');
    expect(byB20AA157.legacyDebitAccounts.some(a => a.acno === 'AA-157' && a.monthly === 14000 && a.totalMonths === 2 && a.paidCount === 1 && a.unpaidCount === 1 && a.latestBalance === -2999.9)).toBe(true);
    const byB20AA231 = searchDwrClientRecords(baseSnap, 'AA-231');
    expect(byB20AA231.legacyDebitAccounts.some(a => a.acno === 'AA-231' && a.monthly === 2875 && a.totalMonths === 8 && a.blankCount === 8 && a.firstDueDate === '2020-07-21' && a.lastDueDate === '2021-02-21' && a.latestBalance === null)).toBe(true);
    const byB20X217A = searchDwrClientRecords(baseSnap, 'X-217-A');
    expect(byB20X217A.legacyDebitAccounts.some(a => a.acno === 'X-217-A' && a.totalMonths === 28 && a.paidCount === 22 && a.unpaidCount === 6 && a.lastDueDate === '2021-08-03' && a.latestBalance === -10999.9)).toBe(true);
    const byB20AA212A = searchDwrClientRecords(baseSnap, 'AA-212-A');
    expect(byB20AA212A.legacyDebitAccounts.some(a => a.acno === 'AA-212-A' && a.monthly === 4125 && a.totalMonths === 16 && a.paidCount === 14 && a.unpaidCount === 2 && a.latestBalance === -4199.9)).toBe(true);
    const byB20G268 = searchDwrClientRecords(baseSnap, 'G-268');
    expect(byB20G268.legacyDebitAccounts.some(a => a.acno === 'G-268' && a.monthly === 3050 && a.totalMonths === 20 && a.paidCount === 20 && a.lastDueDate === '2022-03-12' && a.latestBalance === 0.1)).toBe(true);
    const byB20G269 = searchDwrClientRecords(baseSnap, 'G-269');
    expect(byB20G269.legacyDebitAccounts.some(a => a.acno === 'G-269' && a.monthly === 3.73 && a.totalMonths === 10635 && a.paidCount === 75 && a.blankCount === 10560 && a.firstDueDate === '2020-08-13' && a.lastDueDate === '3270-07-13' && a.latestBalance === 56720.1)).toBe(true);
    // Batch 22/23 head, seam-spanning, top-month & long-horizon account checks
    const byB22G270 = searchDwrClientRecords(baseSnap, 'G-270');
    expect(byB22G270.legacyDebitAccounts.some(a => a.acno === 'G-270' && a.monthly === 2935 && a.totalMonths === 19 && a.paidCount === 15 && a.unpaidCount === 4 && a.firstDueDate === '2020-08-15' && a.lastDueDate === '2022-03-15' && a.latestBalance === -9699.9)).toBe(true);
    const byB22G324 = searchDwrClientRecords(baseSnap, 'G-324');
    expect(byB22G324.legacyDebitAccounts.some(a => a.acno === 'G-324' && a.monthly === 2986.363636 && a.totalMonths === 21 && a.paidCount === 19 && a.unpaidCount === 2 && a.firstDueDate === '2020-09-09' && a.lastDueDate === '2022-06-09' && a.latestBalance === -3199.9)).toBe(true);
    const byB22AB161 = searchDwrClientRecords(baseSnap, 'AB-161');
    expect(byB22AB161.legacyDebitAccounts.some(a => a.acno === 'AB-161' && a.monthly === 1000 && a.totalMonths === 32 && a.paidCount === 32 && a.lastDueDate === '2023-05-09' && a.latestBalance === 0.1)).toBe(true);
    const byB22H57 = searchDwrClientRecords(baseSnap, 'H-57');
    expect(byB22H57.legacyDebitAccounts.some(a => a.acno === 'H-57' && a.totalMonths === 27 && a.paidCount === 27 && a.lastDueDate === '2022-12-23' && a.latestBalance === 0.1)).toBe(true);
    const byB22G334 = searchDwrClientRecords(baseSnap, 'G-334');
    expect(byB22G334.legacyDebitAccounts.some(a => a.acno === 'G-334' && a.monthly === 3000 && a.totalMonths === 26 && a.paidCount === 19 && a.unpaidCount === 7 && a.latestBalance === -19500)).toBe(true);
    const byB22H58 = searchDwrClientRecords(baseSnap, 'H-58');
    expect(byB22H58.legacyDebitAccounts.some(a => a.acno === 'H-58' && a.monthly === 1 && a.totalMonths === 41067 && a.paidCount === 73 && a.blankCount === 40994 && a.firstDueDate === '2020-10-24' && a.lastDueDate === '5520-09-24' && a.latestBalance === 41927.1)).toBe(true);
    // Batch 25 brand-new account spot-checks (including dotted A.C-1, hyphenated AB-197-A, and runaway AC-3)
    const byB25H59 = searchDwrClientRecords(baseSnap, 'H-59');
    expect(byB25H59.legacyDebitAccounts.some(a => a.acno === 'H-59' && a.monthly === 2938.095238 && a.totalMonths === 21 && a.paidCount === 14 && a.unpaidCount === 7 && a.firstDueDate === '2020-10-24' && a.lastDueDate === '2022-06-24' && a.latestBalance === -19199.9)).toBe(true);
    const byB25AB197A = searchDwrClientRecords(baseSnap, 'AB-197-A');
    expect(byB25AB197A.legacyDebitAccounts.some(a => a.acno === 'AB-197-A' && a.monthly === 500 && a.totalMonths === 9 && a.paidCount === 9 && a.latestBalance === 0.1)).toBe(true);
    const byB25AC1 = searchDwrClientRecords(baseSnap, 'A.C-1');
    expect(byB25AC1.legacyDebitAccounts.some(a => a.acno === 'A.C-1' && a.monthly === 1000 && a.totalMonths === 8 && a.blankCount === 8 && a.latestBalance === null)).toBe(true);
    const byB25AC3 = searchDwrClientRecords(baseSnap, 'AC-3');
    expect(byB25AC3.legacyDebitAccounts.some(a => a.acno === 'AC-3' && a.monthly === 1 && a.totalMonths === 18498 && a.paidCount === 73 && a.blankCount === 18425 && a.firstDueDate === '2020-10-26' && a.lastDueDate === '3562-05-26' && a.latestBalance === 18427.1)).toBe(true);
    // Batch 27 brand-new & spanning account spot-checks (including sub-unit 0.1 balance via 0xc0 decoding)
    const byB27AC4 = searchDwrClientRecords(baseSnap, 'AC-4');
    expect(byB27AC4.legacyDebitAccounts.some(a => a.acno === 'AC-4' && a.monthly === 5200 && a.totalMonths === 10 && a.paidCount === 10 && a.latestBalance === 0.1)).toBe(true);
    const byB27AC290 = searchDwrClientRecords(baseSnap, 'AC-290');
    expect(byB27AC290.legacyDebitAccounts.some(a => a.acno === 'AC-290' && a.monthly === 4500 && a.totalMonths === 1 && a.paidCount === 1 && a.latestBalance === 0.1)).toBe(true);
    const byB27H240 = searchDwrClientRecords(baseSnap, 'H-240');
    expect(byB27H240.legacyDebitAccounts.some(a => a.acno === 'H-240' && a.monthly === 2952.380952 && a.totalMonths === 20 && a.paidCount === 9 && a.unpaidCount === 11 && a.firstDueDate === '2021-02-13' && a.lastDueDate === '2022-10-13' && a.latestBalance === -31999.9)).toBe(true);
    const byB27G285 = searchDwrClientRecords(baseSnap, 'G-285');
    expect(byB27G285.legacyDebitAccounts.some(a => a.acno === 'G-285' && a.totalMonths === 19 && a.paidCount === 12 && a.unpaidCount === 7 && a.firstDueDate === '2020-08-27' && a.lastDueDate === '2022-02-27' && a.latestBalance === -18999.9)).toBe(true);
    // Batch 28 brand-new account spot-checks
    const byB28AC296 = searchDwrClientRecords(baseSnap, 'AC-296');
    expect(byB28AC296.legacyDebitAccounts.some(a => a.acno === 'AC-296' && a.monthly === 4500 && a.totalMonths === 12 && a.paidCount === 11 && a.unpaidCount === 1 && a.latestBalance === -2999.9)).toBe(true);
    const byB28H241 = searchDwrClientRecords(baseSnap, 'H-241');
    expect(byB28H241.legacyDebitAccounts.some(a => a.acno === 'H-241' && a.monthly === 3000 && a.totalMonths === 22 && a.paidCount === 21 && a.unpaidCount === 1 && a.latestBalance === -2999.9)).toBe(true);
    const byB28H312 = searchDwrClientRecords(baseSnap, 'H-312');
    expect(byB28H312.legacyDebitAccounts.some(a => a.acno === 'H-312' && a.monthly === 2945.833333 && a.totalMonths === 24 && a.paidCount === 15 && a.unpaidCount === 9 && a.latestBalance === -24699.9)).toBe(true);
    // Batch 29 brand-new, spanning, unusual-format & runaway-loop spot-checks
    const byB29H346 = searchDwrClientRecords(baseSnap, 'H-346');
    expect(byB29H346.legacyDebitAccounts.some(a => a.acno === 'H-346' && a.monthly === 23.9 && a.totalMonths === 3000 && a.paidCount === 67 && a.blankCount === 2933 && a.firstDueDate === '2021-04-29' && a.lastDueDate === '2271-03-29' && a.latestBalance === 72398.8)).toBe(true);
    const byB29I32 = searchDwrClientRecords(baseSnap, 'I-32');
    expect(byB29I32.legacyDebitAccounts.some(a => a.acno === 'I-32' && a.monthly === 1 && a.totalMonths === 31935 && a.paidCount === 65 && a.blankCount === 31870 && a.firstDueDate === '2021-06-06' && a.lastDueDate === '5854-09-06' && a.latestBalance === 34935.1)).toBe(true);
    const byB29AC365A = searchDwrClientRecords(baseSnap, 'AC-365/A');
    expect(byB29AC365A.legacyDebitAccounts.some(a => a.acno === 'AC-365/A' && a.monthly === 3500 && a.totalMonths === 1 && a.paidCount === 1 && a.latestBalance === 0.1)).toBe(true);
    const byB29I25 = searchDwrClientRecords(baseSnap, 'I -25');
    expect(byB29I25.legacyDebitAccounts.some(a => a.acno === 'I -25' && a.monthly === 3050 && a.totalMonths === 14 && a.blankCount === 14 && a.latestBalance === null)).toBe(true);
    const byB29H314 = searchDwrClientRecords(baseSnap, 'H-314');
    expect(byB29H314.legacyDebitAccounts.some(a => a.acno === 'H-314' && a.monthly === 2954.545455 && a.totalMonths === 21 && a.paidCount === 14 && a.unpaidCount === 7 && a.firstDueDate === '2021-04-07' && a.lastDueDate === '2023-01-07' && a.latestBalance === -20499.9)).toBe(true);
    // Batch 30 brand-new, spanning, and inquiry spot-checks
    const byB30Ia629 = searchDwrClientRecords(baseSnap, 'IA-629');
    expect(byB30Ia629.legacyDebitAccounts.some(a => a.acno === 'IA-629' && a.totalMonths === 11 && a.unpaidCount === 1 && a.blankCount === 10 && a.lastDueDate === '2027-09-01')).toBe(true);
    const byB30Ak315 = searchDwrClientRecords(baseSnap, 'AK-315');
    expect(byB30Ak315.legacyDebitAccounts.some(a => a.acno === 'AK-315' && a.totalMonths === 10 && a.unpaidCount === 1 && a.blankCount === 9 && a.latestBalance === -6999.9)).toBe(true);

    // Re-ingesting a future additive dump with SLIP_DTL UPDATE/DELETE + CASH_MST/CASH_DTL
    const futureBatch = `
SLIP_DTL INSERT <ROW><ACNO>M</ACNO><CNAME>DRAFT</CNAME><DATE1>2026-11-15 00:00:00</DATE1><SLIP>199999</SLIP><AMOUNT>1000</AMOUNT><SRNO>171005</SRNO><BR_CODE>1</BR_CODE></ROW>
SLIP_DTL DELETE <ROW><ACNO>M</ACNO><CNAME>DRAFT</CNAME><DATE1>2026-11-15 00:00:00</DATE1><SLIP>199999</SLIP><AMOUNT>1000</AMOUNT><SRNO>171005</SRNO><BR_CODE>1</BR_CODE></ROW>
SLIP_DTL INSERT <ROW><ACNO>AI-1444</ACNO><CNAME>ALEEM U DIN</CNAME><DATE1>2026-11-16 00:00:00</DATE1><SLIP>199500</SLIP><AMOUNT>2500</AMOUNT><SRNO>171006</SRNO><BR_CODE>1</BR_CODE><REF_RCV>PENDING</REF_RCV></ROW>
SLIP_DTL UPDATE <ROW><ACNO>AI-1444</ACNO><CNAME>ALEEM U DIN</CNAME><DATE1>2026-11-16 00:00:00</DATE1><SLIP>199500</SLIP><AMOUNT>2500</AMOUNT><SRNO>171006</SRNO><BR_CODE>1</BR_CODE><REF_RCV>OUTER</REF_RCV></ROW>
CASH_MST INSERT <ROW><SRNO>9509</SRNO><DATE1>2026-11-16 00:00:00</DATE1><CNAME>CASH BUYER</CNAME><CMOBILE>03001234567</CMOBILE><CASH_RECEIVE>45000</CASH_RECEIVE><BTYPE>CASH</BTYPE><BR_CODE>1</BR_CODE></ROW>
CASH_DTL INSERT <ROW><SRNO>9509</SRNO><ITCODE>FAN-101</ITCODE><ITEM_NAME>Khurshid Fan AC/DC</ITEM_NAME><CR_QTY>3</CR_QTY><SALE_RATE>15000</SALE_RATE><BR_CODE>1</BR_CODE></ROW>
`;
    const futureParsed = parseOracleDumpContent(futureBatch);
    expect(futureParsed.alChanges.recoverySlips).toHaveLength(1);
    expect(futureParsed.alChanges.recoverySlips[0].srno).toBe('171006');
    expect(futureParsed.alChanges.recoverySlips[0].refRcv).toBe('OUTER');
    expect(futureParsed.alChanges.cashSales).toHaveLength(1);
    expect(futureParsed.alChanges.cashSales?.[0].itemName).toBe('Khurshid Fan AC/DC');

    ingestOracleDumpMigration(futureParsed, {
      sourceName: 'future_batch.dmp',
      persistRemote: false,
    });

    // Additive slip should keep ERP ledger balanced (166 total recovery slips)
    expect(getVouchers().filter(v => v.id.startsWith('VCH-DWR-SLIP-'))).toHaveLength(166);
    const audit = runComprehensiveErpAuditCheck();
    expect(audit.overallStatus).toBe('PASS');
    expect(audit.discrepancies).toEqual([]);
  });
});




