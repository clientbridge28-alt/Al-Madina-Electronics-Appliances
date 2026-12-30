import React, { useMemo, useState } from 'react';
import { Search, Download, X, ChevronDown, ChevronUp } from 'lucide-react';
import {
  OracleMigrationSnapshot,
  OracleDwrFormRecord,
  searchDwrClientRecords,
} from '../../services/oracleDumpMigration';
import { exportDwrMigrationWorkbook } from '../../services/excelService';

interface ClientInquiryFinderProps {
  migration: OracleMigrationSnapshot | null;
  currencySymbol?: string;
}

type InquiryTab = 'all' | 'forms' | 'slips' | 'debits' | 'cash' | 'cashBills' | 'cashItems' | 'b5Forms' | 'b5Slips' | 'purHeaders' | 'legacyDebits' | 'dealers' | 'stock' | 'receipts' | 'purchases';

function formatMoney(amount: number, sym = '₨'): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${sym}${safe.toLocaleString('en-PK')}`;
}

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>): void {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escapeCell).join(','), ...rows.map(r => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const ClientInquiryFinder: React.FC<ClientInquiryFinderProps> = ({
  migration,
  currencySymbol = '₨',
}) => {
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<InquiryTab>('all');
  const [expandedAcno, setExpandedAcno] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const totalForms = migration?.alChanges?.forms.length || 0;
  const totalSlips = migration?.alChanges?.recoverySlips.length || 0;
  const totalDebits = migration?.alChanges?.debits.length || 0;
  const totalActiveDebits = useMemo(
    () => (migration?.alChanges?.debits || []).filter(d => d.netActive).length,
    [migration]
  );
  const totalCash = migration?.alChanges?.cashSales?.length || 0;
  const totalParties = migration?.trialBalanceParties?.length || 0;
  const totalStockItems = migration?.stockItems?.length || 0;
  const totalDealerReceipts = migration?.dealerReceipts?.length || 0;
  const totalPurchaseRecords = migration?.purchaseRecords?.length || 0;
  const totalCashInvoices = migration?.cashInvoices?.length || 0;
  const totalLegacyDebitAccounts = migration?.legacyDebitAccounts?.length || 0;
  const totalCashDetailLines = migration?.cashDetailLines?.length || 0;
  const totalBatch5Forms = migration?.batch5Forms?.length || 0;
  const totalBatch5Slips = migration?.batch5Slips?.length || 0;
  const totalBatch5PurMst = migration?.batch5PurMst?.length || 0;
  const totalSlipCollected = useMemo(
    () => (migration?.alChanges?.recoverySlips || []).reduce((sum, s) => sum + (s.amount || 0), 0),
    [migration]
  );

  const results = useMemo(
    () => searchDwrClientRecords(migration, query, 200),
    [migration, query]
  );

  const handleExportSearchCsv = () => {
    const rows: Array<Array<string | number>> = [];
    if (activeTab === 'all' || activeTab === 'forms') {
      for (const f of results.forms) {
        rows.push([
          'FORM',
          f.acno,
          f.date1,
          f.cname,
          f.cfname || '',
          f.cmobile || '',
          f.mixItem,
          f.total,
          f.advance,
          f.cresadd,
          `Old:${f.oldAcc || '-'} Eng:${f.engNo || '-'} Ch:${f.chNo || '-'} ${f.commitment || ''}`.trim(),
        ]);
      }
    }
    if (activeTab === 'all' || activeTab === 'slips') {
      for (const s of results.slips) {
        rows.push([
          'SLIP_DTL',
          s.acno,
          s.date1,
          s.cname,
          '',
          '',
          s.remarks,
          s.amount,
          0,
          s.address,
          `Slip #${s.slip} SR#${s.srno} Collector:${s.refRcv || '-'}`,
        ]);
      }
    }
    if (activeTab === 'all' || activeTab === 'debits') {
      for (const d of results.debits) {
        rows.push([
          'DEBIT',
          d.acno,
          d.dudate,
          '',
          '',
          '',
          d.action,
          Math.round(d.monthly),
          0,
          '',
          d.netActive ? 'Active Schedule' : 'Deleted',
        ]);
      }
    }
    if (activeTab === 'all' || activeTab === 'cash') {
      for (const c of results.cashSales) {
        rows.push([
          'CASH_SALE',
          `CS-${c.srno}`,
          c.date1,
          c.cname,
          '',
          c.mobile,
          c.itemName,
          c.saleRate * c.qty,
          c.cashReceive,
          '',
          `${c.btype} ${c.remarks}`.trim(),
        ]);
      }
    }
    if (activeTab === 'all' || activeTab === 'dealers') {
      for (const p of results.trialBalanceParties) {
        rows.push([
          p.accountType === 'CASH' ? 'CASH_ACCT' : 'DEALER',
          p.name,
          '',
          p.name,
          '',
          '',
          `Legacy Opening: ${p.openingBalance ?? 'N/A'}`,
          p.openingBalance ?? 0,
          0,
          'Karachi',
          `DR:${p.debit} CR:${p.credit} RunningBal:${p.runningBalance}`,
        ]);
      }
    }
    if (activeTab === 'all' || activeTab === 'stock') {
      for (const item of results.stockItems) {
        rows.push([
          'STOCK_ITEM',
          String(item.itcode),
          '',
          '',
          '',
          '',
          item.name,
          item.saleRate ?? 0,
          0,
          '',
          `Bal:${item.bal ?? 'N/A'} Val:${item.stockValue ?? 'N/A'}`,
        ]);
      }
    }
    if (activeTab === 'all' || activeTab === 'receipts') {
      for (const r of results.dealerReceipts) {
        rows.push([
          'DEALER_REC',
          `REC-${r.srno}`,
          r.date,
          r.dealerName,
          '',
          '',
          r.narration || `Ref:${r.refInv || '-'}`,
          r.amount,
          0,
          `Branch ${r.brCode}`,
          `DealerID:${r.dealerId} Bill:${r.billNo ?? '-'} User:${r.userName}`,
        ]);
      }
    }
    if (activeTab === 'all' || activeTab === 'purchases') {
      for (const p of results.purchaseRecords) {
        rows.push([
          'PURCHASE',
          `PUR-${p.srno}`,
          p.date,
          p.salePerson || `Dealer ${p.dealerId || '-'}`,
          '',
          p.cellNo,
          p.itcode !== null ? `ITCODE ${p.itcode} (${p.godown})` : p.godown,
          p.saleRate ?? 0,
          p.qty,
          p.remarks,
          `Eng:${p.engNo || '-'} Ch:${p.chNo || '-'} Ser:${p.serialNo || '-'} ${p.commitment}`.trim(),
        ]);
      }
    }
    if (activeTab === 'all' || activeTab === 'cashBills') {
      for (const c of results.cashInvoices) {
        rows.push([
          'CASH_MST',
          c.billNo ? `Bill #${c.billNo}` : `SR#${c.srno}`,
          c.date,
          c.customerName,
          '',
          c.phone || c.cnicOrAlt,
          c.remarks || c.paymentMode,
          c.cashAmount ?? 0,
          c.otherAmount,
          c.address,
          `SR#${c.srno} Sales:${c.salesPerson || '-'} User:${c.userName} ${c.cnicOrAlt ? `Ref:${c.cnicOrAlt}` : ''}`.trim(),
        ]);
      }
    }
    if (activeTab === 'all' || activeTab === 'legacyDebits') {
      for (const a of results.legacyDebitAccounts) {
        rows.push([
          'DEBIT_ACCT',
          a.acno,
          `${a.firstDueDate}..${a.lastDueDate}`,
          '',
          '',
          '',
          `${a.paidCount}P / ${a.unpaidCount}U / ${a.blankCount}B (${a.totalMonths}m)`,
          a.monthly,
          a.latestBalance ?? 0,
          `Branch ${a.brCode}`,
          a.hasLegacyDateTypo ? '0223 typo normalized to 2023' : '',
        ]);
      }
      for (const l of results.anomalousLoops) {
        rows.push([
          'DEBIT_LOOP',
          l.acno,
          `${l.firstDueDate}..${l.lastDueDate}`,
          '',
          '',
          '',
          `${l.rowCount} anomalous rows`,
          l.monthly,
          0,
          `Branch ${l.brCode}`,
          l.note,
        ]);
      }
    }
    if (activeTab === 'all' || activeTab === 'cashItems') {
      for (const c of results.cashDetailLines) {
        rows.push([
          'CASH_DTL',
          `SR#${c.srno}`,
          c.date,
          '',
          '',
          '',
          c.itemName || `ITCODE ${c.itcode || '-'}`,
          Math.round((c.qty || 0) * (c.saleRate || 0)),
          c.saleRate,
          c.godown,
          `Qty:${c.qty} Eng:${c.engNo || '-'} Ch:${c.chNo || '-'} Reg:${c.regNo || '-'} Ser:${c.serialNo || '-'}`,
        ]);
      }
    }
    if (activeTab === 'all' || activeTab === 'b5Forms') {
      for (const f of results.batch5Forms) {
        rows.push([
          'FORM_B5',
          f.acno,
          f.date1,
          f.cname,
          f.cfname,
          f.cmobile,
          f.mixItem,
          f.total,
          f.advance,
          f.cresadd,
          `Old:${f.oldAcc || '-'} Sector:${f.sector || '-'} Eng:${f.engNo || '-'} Ch:${f.chNo || '-'} ${f.commitment || ''}`.trim(),
        ]);
      }
    }
    if (activeTab === 'all' || activeTab === 'b5Slips') {
      for (const s of results.batch5Slips) {
        rows.push([
          'SLIP_B5',
          s.acno,
          s.date1,
          s.cname,
          '',
          '',
          s.remarks,
          s.amount,
          0,
          s.address,
          `Slip #${s.slip} SR#${s.srno} Collector:${s.refRcv || '-'}`,
        ]);
      }
    }
    if (activeTab === 'all' || activeTab === 'purHeaders') {
      for (const p of results.batch5PurMst) {
        rows.push([
          'PUR_MST',
          `PUR#${p.srno}`,
          p.date,
          p.salePerson || `Dealer ${p.idAc || '-'}`,
          '',
          p.cellNo,
          p.remarks || `CO:${p.coRef || '-'}`,
          0,
          0,
          `Branch ${p.brCode}`,
          `Inv:${p.invoiceNo || '-'} DC:${p.dcNo || '-'} User:${p.userName} ${p.commitment || ''}`.trim(),
        ]);
      }
    }
    const slug = query.trim() ? query.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 24) : 'all';
    const file = `WR_Client_Inquiry_${slug}_${new Date().toISOString().slice(0, 10)}.csv`;
    downloadCsv(
      file,
      ['Type', 'A/C / Ref', 'Date', 'Customer', 'Father', 'Phone', 'Item / Remarks', 'Amount', 'Advance', 'Address', 'Details'],
      rows
    );
    setNotice(`Downloaded ${rows.length} matching records (${file}).`);
  };

  const handleExportAllExcel = () => {
    if (!migration) return;
    const file = exportDwrMigrationWorkbook(migration);
    setNotice(`Downloaded complete DWR workbook (${file}).`);
  };

  const showForms = (activeTab === 'all' || activeTab === 'forms') && results.forms.length > 0;
  const showSlips = (activeTab === 'all' || activeTab === 'slips') && results.slips.length > 0;
  const showDebits = (activeTab === 'all' || activeTab === 'debits') && results.debits.length > 0;
  const showCash = (activeTab === 'all' || activeTab === 'cash') && results.cashSales.length > 0;
  const showDealers = (activeTab === 'all' || activeTab === 'dealers') && results.trialBalanceParties.length > 0;
  const showStock = (activeTab === 'all' || activeTab === 'stock') && results.stockItems.length > 0;
  const showReceipts = (activeTab === 'all' || activeTab === 'receipts') && results.dealerReceipts.length > 0;
  const showPurchases = (activeTab === 'all' || activeTab === 'purchases') && results.purchaseRecords.length > 0;
  const showCashInvoices = (activeTab === 'all' || activeTab === 'cashBills') && results.cashInvoices.length > 0;
  const showLegacyDebits =
    (activeTab === 'all' || activeTab === 'legacyDebits') &&
    (results.legacyDebitAccounts.length > 0 || results.anomalousLoops.length > 0);
  const showCashItems = (activeTab === 'all' || activeTab === 'cashItems') && results.cashDetailLines.length > 0;
  const showB5Forms = (activeTab === 'all' || activeTab === 'b5Forms') && results.batch5Forms.length > 0;
  const showB5Slips = (activeTab === 'all' || activeTab === 'b5Slips') && results.batch5Slips.length > 0;
  const showPurHeaders = (activeTab === 'all' || activeTab === 'purHeaders') && results.batch5PurMst.length > 0;
  const visibleSlips = activeTab === 'all' && !query.trim() ? results.slips.slice(0, 12) : results.slips;
  const visibleDebits = activeTab === 'all' && !query.trim() ? results.debits.slice(0, 12) : results.debits;
  const visibleDealers = activeTab === 'all' && !query.trim() ? results.trialBalanceParties.slice(0, 12) : results.trialBalanceParties;
  const visibleStock = activeTab === 'all' && !query.trim() ? results.stockItems.slice(0, 12) : results.stockItems;
  const visibleReceipts = activeTab === 'all' && !query.trim() ? results.dealerReceipts.slice(0, 12) : results.dealerReceipts;
  const visiblePurchases = activeTab === 'all' && !query.trim() ? results.purchaseRecords.slice(0, 12) : results.purchaseRecords;
  const visibleCashInvoices = activeTab === 'all' && !query.trim() ? results.cashInvoices.slice(0, 12) : results.cashInvoices;
  const visibleLegacyDebits = activeTab === 'all' && !query.trim() ? results.legacyDebitAccounts.slice(0, 12) : results.legacyDebitAccounts;
  const visibleCashItems = activeTab === 'all' && !query.trim() ? results.cashDetailLines.slice(0, 12) : results.cashDetailLines;
  const visibleB5Forms = activeTab === 'all' && !query.trim() ? results.batch5Forms.slice(0, 12) : results.batch5Forms;
  const visibleB5Slips = activeTab === 'all' && !query.trim() ? results.batch5Slips.slice(0, 12) : results.batch5Slips;
  const visiblePurHeaders = activeTab === 'all' && !query.trim() ? results.batch5PurMst.slice(0, 12) : results.batch5PurMst;

  const renderFormDetail = (f: OracleDwrFormRecord) => (
    <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="space-y-1">
        <div className="font-semibold text-slate-900 dark:text-slate-100">Customer &amp; Account</div>
        <div>Father: {f.cfname || '—'}</div>
        <div>CNIC: <span className="font-mono tabular-nums">{f.cnewnic || '—'}</span></div>
        <div>Phone: <span className="font-mono tabular-nums">{f.cmobile || f.cphRes || '—'}</span></div>
        <div>Old A/C: <span className="font-mono tabular-nums">{f.oldAcc || '—'}</span></div>
        <div>Sector: {f.sector || '—'} · Branch {f.brCode}</div>
      </div>
      <div className="space-y-1">
        <div className="font-semibold text-slate-900 dark:text-slate-100">Item &amp; Plan</div>
        <div>{f.mixItem}</div>
        <div>Type: {f.typeForm || '—'} · Ref: {f.refName || '—'}</div>
        {(f.engNo || f.chNo) && (
          <div className="font-mono tabular-nums">
            Engine: {f.engNo || '—'} · Chassis: {f.chNo || '—'}
          </div>
        )}
        <div className="font-mono tabular-nums">
          Total {formatMoney(f.total, currencySymbol)} · Advance {formatMoney(f.advance, currencySymbol)} · {f.noOfMonth} mo
        </div>
        {f.commitment && <div>Commitment: {f.commitment}</div>}
      </div>
      <div className="space-y-1">
        <div className="font-semibold text-slate-900 dark:text-slate-100">Guarantors &amp; Address</div>
        <div>{f.cresadd || '—'}</div>
        <div>G1: {f.g1Name || '—'}{f.g1Phres ? ` (${f.g1Phres})` : ''}{f.g1Nic ? ` · ${f.g1Nic}` : ''}</div>
        <div>G2: {f.g2Name || '—'}{f.g2Phoff ? ` (${f.g2Phoff})` : ''}{f.g2Nic ? ` · ${f.g2Nic}` : ''}</div>
      </div>
    </div>
  );

  return (
    <section
      aria-label="Client Inquiry & DWR Record Finder"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Client Inquiry &amp; Record Finder
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono tabular-nums">
            <span>{totalForms} accounts</span>
            <span aria-hidden="true">·</span>
            <span>{totalSlips} recovery slips ({formatMoney(totalSlipCollected, currencySymbol)})</span>
            <span aria-hidden="true">·</span>
            <span>{totalActiveDebits}/{totalDebits} active schedules</span>
            {totalCash > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{totalCash} cash invoices</span>
              </>
            )}
            {totalParties > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{totalParties} dealers &amp; parties</span>
              </>
            )}
            {totalDealerReceipts > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{totalDealerReceipts.toLocaleString('en-PK')} dealer receipts</span>
              </>
            )}
            {totalStockItems > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{totalStockItems} catalog items</span>
              </>
            )}
            {totalPurchaseRecords > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{totalPurchaseRecords.toLocaleString('en-PK')} purchase lines</span>
              </>
            )}
            {totalCashInvoices > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{totalCashInvoices} cash bills</span>
              </>
            )}
            {totalLegacyDebitAccounts > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{totalLegacyDebitAccounts} legacy A/Cs</span>
              </>
            )}
            {totalCashDetailLines > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{totalCashDetailLines.toLocaleString('en-PK')} cash items</span>
              </>
            )}
            {totalBatch5Forms > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{totalBatch5Forms} Batch5 A/Cs</span>
              </>
            )}
            {totalBatch5Slips > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{totalBatch5Slips} Batch5 slips</span>
              </>
            )}
            {totalBatch5PurMst > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{totalBatch5PurMst} PUR headers</span>
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportSearchCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export Results CSV
          </button>
          <button
            type="button"
            onClick={handleExportAllExcel}
            disabled={!migration}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-slate-900 dark:bg-slate-100 dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            Export Full Excel
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <div className="relative flex-1 max-w-2xl">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
              placeholder="Type name, A/C (L-140, IA-675), item (HAIER, AUDIONIC), dealer (DANISH JUPITER), phone, engine/chassis, slip #..."
              className="w-full pl-9 pr-9 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
            />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto shrink-0">
          {(
            [
              { id: 'all', label: `All (${results.totalMatches})` },
              { id: 'forms', label: `Accounts (${results.forms.length})` },
              { id: 'slips', label: `Slips (${results.slips.length})` },
              { id: 'debits', label: `Schedules (${results.debits.length})` },
              ...(totalParties > 0 ? [{ id: 'dealers' as const, label: `Dealers (${results.trialBalanceParties.length})` }] : []),
              ...(totalDealerReceipts > 0 ? [{ id: 'receipts' as const, label: `Receipts (${results.dealerReceipts.length})` }] : []),
              ...(totalStockItems > 0 ? [{ id: 'stock' as const, label: `Stock (${results.stockItems.length})` }] : []),
              ...(totalPurchaseRecords > 0 ? [{ id: 'purchases' as const, label: `Purchases (${results.purchaseRecords.length})` }] : []),
              ...(totalCashInvoices > 0 ? [{ id: 'cashBills' as const, label: `Cash Bills (${query.trim() ? results.cashInvoices.length : totalCashInvoices})` }] : []),
              ...(totalCashDetailLines > 0 ? [{ id: 'cashItems' as const, label: `Cash Items (${query.trim() ? results.cashDetailLines.length : totalCashDetailLines})` }] : []),
              ...(totalBatch5Forms > 0 ? [{ id: 'b5Forms' as const, label: `Batch5 A/Cs (${results.batch5Forms.length})` }] : []),
              ...(totalBatch5Slips > 0 ? [{ id: 'b5Slips' as const, label: `Batch5 Slips (${results.batch5Slips.length})` }] : []),
              ...(totalBatch5PurMst > 0 ? [{ id: 'purHeaders' as const, label: `PUR Headers (${results.batch5PurMst.length})` }] : []),
              ...(totalLegacyDebitAccounts > 0 ? [{ id: 'legacyDebits' as const, label: `Legacy A/Cs (${query.trim() ? results.legacyDebitAccounts.length + results.anomalousLoops.length : totalLegacyDebitAccounts.toLocaleString('en-PK')})` }] : []),
              ...(totalCash > 0 ? [{ id: 'cash' as const, label: `Cash (${results.cashSales.length})` }] : []),
            ] as Array<{ id: InquiryTab; label: string }>
          ).map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div className="mt-3 text-xs text-slate-600 dark:text-slate-300 flex items-center justify-between gap-2 py-2 border-b border-slate-100 dark:border-slate-800">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 whitespace-nowrap"
          >
            Dismiss
          </button>
        </div>
      )}

      {!migration ? (
        <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
          Loading saved client records...
        </p>
      ) : results.totalMatches === 0 ? (
        <div className="py-8 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            No matching client records found for &ldquo;{query}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="mt-2 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            Reset search
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-5">
          {showForms && (
            <div>
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Installment Accounts ({results.forms.length})
              </h4>
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50">
                      <th className="py-2 px-3 font-medium">A/C #</th>
                      <th className="py-2 px-3 font-medium">Customer</th>
                      <th className="py-2 px-3 font-medium">Item</th>
                      <th className="py-2 px-3 font-medium">Phone</th>
                      <th className="py-2 px-3 font-medium text-right">Total</th>
                      <th className="py-2 px-3 font-medium text-right">Advance</th>
                      <th className="py-2 px-3 font-medium text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {results.forms.map(f => {
                      const isOpen = expandedAcno === f.acno;
                      return (
                        <React.Fragment key={f.acno}>
                          <tr className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                            <td className="py-2 px-3 font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                              {f.acno}
                              {f.oldAcc ? (
                                <span className="text-slate-400 font-normal"> · {f.oldAcc}</span>
                              ) : null}
                            </td>
                            <td className="py-2 px-3 text-slate-900 dark:text-slate-100">
                              <div className="font-medium">{f.cname}</div>
                              <div className="text-slate-500 dark:text-slate-400 truncate max-w-[220px]">
                                {f.sector || f.cresadd || f.cfname || '—'}
                              </div>
                            </td>
                            <td className="py-2 px-3 text-slate-700 dark:text-slate-300">
                              <div>{f.mixItem}</div>
                              {(f.engNo || f.chNo) && (
                                <div className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                                  ENG {f.engNo || '—'} / CH {f.chNo || '—'}
                                </div>
                              )}
                            </td>
                            <td className="py-2 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                              {f.cmobile || f.cphRes || '—'}
                            </td>
                            <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 whitespace-nowrap">
                              {formatMoney(f.total, currencySymbol)}
                            </td>
                            <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-600 dark:text-slate-300 whitespace-nowrap">
                              {formatMoney(f.advance, currencySymbol)}
                            </td>
                            <td className="py-2 px-3 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setExpandedAcno(isOpen ? null : f.acno)}
                                className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline font-medium"
                              >
                                {isOpen ? 'Hide' : 'View'}
                                {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                              </button>
                            </td>
                          </tr>
                          {isOpen && (
                            <tr>
                              <td colSpan={7} className="p-0">
                                {renderFormDetail(f)}
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {showSlips && (
            <div>
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Recovery Slips ({results.slips.length}
                {visibleSlips.length < results.slips.length ? `, showing latest ${visibleSlips.length} — type to filter or click Slips tab` : ''})
              </h4>
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg max-h-[360px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="py-2 px-3 font-medium">Slip / SR</th>
                      <th className="py-2 px-3 font-medium">A/C #</th>
                      <th className="py-2 px-3 font-medium">Date</th>
                      <th className="py-2 px-3 font-medium">Customer</th>
                      <th className="py-2 px-3 font-medium">Collector</th>
                      <th className="py-2 px-3 font-medium">Item / Remarks</th>
                      <th className="py-2 px-3 font-medium text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {visibleSlips.map(s => (
                      <tr key={`${s.slip}-${s.srno}`} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {s.slip} · #{s.srno}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {s.acno}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {s.date1}
                        </td>
                        <td className="py-2 px-3 text-slate-900 dark:text-slate-100">
                          <div className="font-medium">{s.cname}</div>
                          <div className="text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
                            {s.address || '—'}
                          </div>
                        </td>
                        <td className="py-2 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {s.refRcv || '—'}
                        </td>
                        <td className="py-2 px-3 text-slate-600 dark:text-slate-300 max-w-[240px] truncate">
                          {s.remarks || '—'}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                          {formatMoney(s.amount, currencySymbol)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {showDebits && (
            <div>
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Installment Schedules ({results.debits.length}
                {visibleDebits.length < results.debits.length ? `, showing ${visibleDebits.length} — open Schedules tab to see all` : ''})
              </h4>
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg max-h-[280px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="py-2 px-3 font-medium">A/C #</th>
                      <th className="py-2 px-3 font-medium">Due Date</th>
                      <th className="py-2 px-3 font-medium">Action</th>
                      <th className="py-2 px-3 font-medium">Status</th>
                      <th className="py-2 px-3 font-medium text-right">Monthly</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {visibleDebits.map((d, idx) => (
                      <tr key={`${d.acno}-${d.dudate}-${d.action}-${idx}`} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-2 px-3 font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {d.acno}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {d.dudate}
                        </td>
                        <td className="py-2 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {d.action}
                        </td>
                        <td className={`py-2 px-3 whitespace-nowrap font-medium ${d.netActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400 line-through'}`}>
                          {d.netActive ? 'Active' : 'Deleted'}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {formatMoney(d.monthly, currencySymbol)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {showCash && (
            <div>
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Cash Sales Invoices ({results.cashSales.length})
              </h4>
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="py-2 px-3 font-medium">SR #</th>
                      <th className="py-2 px-3 font-medium">Date</th>
                      <th className="py-2 px-3 font-medium">Customer</th>
                      <th className="py-2 px-3 font-medium">Item</th>
                      <th className="py-2 px-3 font-medium text-right">Qty</th>
                      <th className="py-2 px-3 font-medium text-right">Received</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {results.cashSales.map(c => (
                      <tr key={c.srno} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-900 dark:text-slate-100">{c.srno}</td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300">{c.date1}</td>
                        <td className="py-2 px-3 text-slate-900 dark:text-slate-100">{c.cname}</td>
                        <td className="py-2 px-3 text-slate-600 dark:text-slate-300">{c.itemName}</td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-600 dark:text-slate-300">{c.qty}</td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right font-medium text-slate-900 dark:text-slate-100">
                          {formatMoney(c.cashReceive, currencySymbol)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {showDealers && (
            <div>
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Dealers &amp; Legacy Trial Balance Parties ({results.trialBalanceParties.length}
                {visibleDealers.length < results.trialBalanceParties.length ? `, showing ${visibleDealers.length} — open Dealers tab to see all` : ''})
              </h4>
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg max-h-[320px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="py-2 px-3 font-medium">Party / Dealer</th>
                      <th className="py-2 px-3 font-medium">Type</th>
                      <th className="py-2 px-3 font-medium text-right">Legacy Opening</th>
                      <th className="py-2 px-3 font-medium text-right">Debit</th>
                      <th className="py-2 px-3 font-medium text-right">Credit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {visibleDealers.map(p => (
                      <tr key={p.name} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-2 px-3 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {p.name}
                        </td>
                        <td className="py-2 px-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {p.accountType === 'CASH' ? 'Cash Account' : 'Dealer'}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {p.openingBalance !== null ? formatMoney(p.openingBalance, currencySymbol) : '—'}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {p.debit > 0 ? formatMoney(p.debit, currencySymbol) : '—'}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {p.credit > 0 ? formatMoney(p.credit, currencySymbol) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {showReceipts && (
            <div>
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Dealer Receipts Register ({results.dealerReceipts.length}
                {visibleReceipts.length < results.dealerReceipts.length ? `, showing ${visibleReceipts.length} — open Receipts tab to see all` : ''})
              </h4>
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg max-h-[340px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="py-2 px-3 font-medium">SR #</th>
                      <th className="py-2 px-3 font-medium">Date</th>
                      <th className="py-2 px-3 font-medium">Dealer</th>
                      <th className="py-2 px-3 font-medium">Ref / Bill</th>
                      <th className="py-2 px-3 font-medium">Narration</th>
                      <th className="py-2 px-3 font-medium text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {visibleReceipts.map((r, idx) => (
                      <tr key={`${r.srno}-${r.dealerId}-${idx}`} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-2 px-3 font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {r.srno}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {r.date || '—'}
                        </td>
                        <td className="py-2 px-3 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {r.dealerName}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {r.refInv || '—'}{r.billNo !== null ? ` / ${r.billNo}` : ''}
                        </td>
                        <td className="py-2 px-3 text-slate-600 dark:text-slate-300 max-w-[260px] truncate">
                          {r.narration || '—'}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {formatMoney(r.amount, currencySymbol)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {showStock && (
            <div>
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Catalog Stock Items ({results.stockItems.length}
                {visibleStock.length < results.stockItems.length ? `, showing ${visibleStock.length} — open Stock tab to see all` : ''})
              </h4>
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg max-h-[320px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="py-2 px-3 font-medium">Code</th>
                      <th className="py-2 px-3 font-medium">Item Description</th>
                      <th className="py-2 px-3 font-medium text-right">Sale Rate</th>
                      <th className="py-2 px-3 font-medium text-right">Legacy Bal</th>
                      <th className="py-2 px-3 font-medium text-right">Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {visibleStock.map(item => (
                      <tr key={item.itcode} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-2 px-3 font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {item.itcode}
                        </td>
                        <td className="py-2 px-3 text-slate-900 dark:text-slate-100">
                          {item.name}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {item.saleRate !== null ? formatMoney(item.saleRate, currencySymbol) : '—'}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {item.bal !== null ? item.bal : '—'}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {item.stockValue !== null ? formatMoney(item.stockValue, currencySymbol) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {showPurchases && (
            <div>
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Purchase Vehicle &amp; Serial Lines ({results.purchaseRecords.length}
                {visiblePurchases.length < results.purchaseRecords.length ? `, showing ${visiblePurchases.length} — open Purchases tab to see all` : ''})
              </h4>
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg max-h-[340px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="py-2 px-3 font-medium">Inv / Line</th>
                      <th className="py-2 px-3 font-medium">Date</th>
                      <th className="py-2 px-3 font-medium">Item / Godown</th>
                      <th className="py-2 px-3 font-medium">Engine / Chassis / Serial</th>
                      <th className="py-2 px-3 font-medium">Notes / Contact</th>
                      <th className="py-2 px-3 font-medium text-right">Qty / Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {visiblePurchases.map((p, idx) => (
                      <tr key={`${p.srno}-${p.lineNo}-${idx}`} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-2 px-3 font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          #{p.srno}{p.lineNo > 0 ? ` · ${p.lineNo}` : ''}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {p.date || '—'}
                        </td>
                        <td className="py-2 px-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {p.itcode !== null ? `Code ${p.itcode}` : 'Header'} · {p.godown || '—'}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-900 dark:text-slate-100">
                          {p.engNo || p.chNo || p.serialNo
                            ? `${p.engNo ? `ENG ${p.engNo}` : ''}${p.chNo ? ` / CH ${p.chNo}` : ''}${p.serialNo ? ` SER ${p.serialNo}` : ''}`.trim()
                            : '—'}
                        </td>
                        <td className="py-2 px-3 text-slate-600 dark:text-slate-300 max-w-[240px] truncate">
                          {[p.remarks, p.commitment, p.cellNo, p.salePerson].filter(Boolean).join(' · ') || p.userName || '—'}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {p.qty > 0 ? `${p.qty}` : '—'}{p.saleRate !== null ? ` · ${formatMoney(p.saleRate, currencySymbol)}` : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {showCashInvoices && (
            <div>
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Cash Sale Invoices — CASH_MST ({query.trim() ? results.cashInvoices.length : totalCashInvoices}
                {visibleCashInvoices.length < (query.trim() ? results.cashInvoices.length : totalCashInvoices)
                  ? `, showing ${visibleCashInvoices.length}${!query.trim() ? ' — use search to filter all' : ''}`
                  : ''})
              </h4>
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg max-h-[340px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="py-2 px-3 font-medium">SR / Bill</th>
                      <th className="py-2 px-3 font-medium">Date</th>
                      <th className="py-2 px-3 font-medium">Customer</th>
                      <th className="py-2 px-3 font-medium">Phone / CNIC</th>
                      <th className="py-2 px-3 font-medium">Sales / Remarks</th>
                      <th className="py-2 px-3 font-medium text-right">Cash Amt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {visibleCashInvoices.map(c => (
                      <tr key={c.srno} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-2 px-3 font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          #{c.srno}{c.billNo ? ` · ${c.billNo}` : ''}{c.brCode === 2 ? ' · BR2' : ''}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {c.date}
                        </td>
                        <td className="py-2 px-3 text-slate-900 dark:text-slate-100">
                          <div className="font-medium">{c.customerName}</div>
                          {c.address && (
                            <div className="text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
                              {c.address}
                            </div>
                          )}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {[c.phone, c.cnicOrAlt].filter(Boolean).join(' · ') || '—'}
                        </td>
                        <td className="py-2 px-3 text-slate-600 dark:text-slate-300 max-w-[240px] truncate">
                          {[c.salesPerson, c.remarks].filter(Boolean).join(' · ') || c.paymentMode}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {c.cashAmount !== null ? formatMoney(c.cashAmount, currencySymbol) : '—'}
                          {c.otherAmount > 0 ? (
                            <span className="text-slate-500 font-normal"> (+{formatMoney(c.otherAmount, currencySymbol)})</span>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {showLegacyDebits && (
            <div>
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Legacy Installment Accounts — DEBIT ({query.trim() ? results.legacyDebitAccounts.length : totalLegacyDebitAccounts.toLocaleString('en-PK')} total accounts
                {visibleLegacyDebits.length < results.legacyDebitAccounts.length ? `, showing ${visibleLegacyDebits.length} — open Legacy A/Cs tab to see all` : ''})
              </h4>
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg max-h-[340px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="py-2 px-3 font-medium">A/C #</th>
                      <th className="py-2 px-3 font-medium">Schedule Range</th>
                      <th className="py-2 px-3 font-medium">Months</th>
                      <th className="py-2 px-3 font-medium">Paid / Unpaid</th>
                      <th className="py-2 px-3 font-medium text-right">Monthly</th>
                      <th className="py-2 px-3 font-medium text-right">Latest Bal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {visibleLegacyDebits.map(a => (
                      <tr key={a.acno} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-2 px-3 font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {a.acno}{a.brCode === 2 ? ' · BR2' : ''}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {a.firstDueDate} to {a.lastDueDate}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {a.totalMonths}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {a.paidCount} paid · {a.unpaidCount} unpaid{a.blankCount > 0 ? ` · ${a.blankCount} blank` : ''}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {formatMoney(a.monthly, currencySymbol)}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {a.latestBalance !== null ? formatMoney(a.latestBalance, currencySymbol) : '—'}
                        </td>
                      </tr>
                    ))}
                    {results.anomalousLoops.map(l => (
                      <tr key={`loop-${l.acno}`} className="bg-amber-50/50 dark:bg-amber-950/20">
                        <td className="py-2 px-3 font-mono tabular-nums font-medium text-amber-900 dark:text-amber-300 whitespace-nowrap">
                          {l.acno} (Loop)
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-amber-800 dark:text-amber-300 whitespace-nowrap">
                          {l.firstDueDate} to {l.lastDueDate}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-amber-800 dark:text-amber-300 whitespace-nowrap">
                          {l.rowCount.toLocaleString('en-PK')}
                        </td>
                        <td className="py-2 px-3 text-amber-800 dark:text-amber-300" colSpan={2}>
                          {l.note}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right text-amber-900 dark:text-amber-300 whitespace-nowrap">
                          {l.monthly}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {showCashItems && (
            <div>
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Cash Sale Line Items — CASH_DTL ({query.trim() ? results.cashDetailLines.length : totalCashDetailLines}
                {visibleCashItems.length < (query.trim() ? results.cashDetailLines.length : totalCashDetailLines)
                  ? `, showing ${visibleCashItems.length}${!query.trim() ? ' — use search to filter all' : ''}`
                  : ''})
              </h4>
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg max-h-[340px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="py-2 px-3 font-medium">SR #</th>
                      <th className="py-2 px-3 font-medium">Item / Code</th>
                      <th className="py-2 px-3 font-medium">Engine / Note</th>
                      <th className="py-2 px-3 font-medium">Chassis / Plate</th>
                      <th className="py-2 px-3 font-medium text-right">Qty</th>
                      <th className="py-2 px-3 font-medium text-right">Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {visibleCashItems.map((c, idx) => (
                      <tr key={`${c.srno}-${c.itcode}-${idx}`} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-2 px-3 font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          #{c.srno}
                        </td>
                        <td className="py-2 px-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {c.itemName || (c.itcode ? `Code ${c.itcode}` : 'Cash Item')}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300 max-w-[240px] truncate">
                          {c.engNo || '—'}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {[c.chNo, c.regNo].filter(Boolean).join(' · ') || '—'}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {c.qty}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {formatMoney(c.saleRate, currencySymbol)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {showB5Forms && (
            <div>
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Installment Accounts — Batch 5 ({results.batch5Forms.length}
                {visibleB5Forms.length < results.batch5Forms.length ? `, showing ${visibleB5Forms.length} — open Batch5 A/Cs tab to see all` : ''})
              </h4>
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg max-h-[340px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="py-2 px-3 font-medium">A/C #</th>
                      <th className="py-2 px-3 font-medium">Customer</th>
                      <th className="py-2 px-3 font-medium">Item</th>
                      <th className="py-2 px-3 font-medium">Phone</th>
                      <th className="py-2 px-3 font-medium text-right">Total</th>
                      <th className="py-2 px-3 font-medium text-right">Advance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {visibleB5Forms.map(f => (
                      <tr key={f.acno} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-2 px-3 font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {f.acno}{f.oldAcc ? <span className="text-slate-400 font-normal"> · {f.oldAcc}</span> : null}
                        </td>
                        <td className="py-2 px-3 text-slate-900 dark:text-slate-100">
                          <div className="font-medium">{f.cname || '—'}</div>
                          <div className="text-slate-500 dark:text-slate-400 truncate max-w-[200px]">{f.sector || f.cresadd || '—'}</div>
                        </td>
                        <td className="py-2 px-3 text-slate-700 dark:text-slate-300 max-w-[240px] truncate">
                          {f.mixItem || '—'}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {f.cmobile || '—'}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {formatMoney(f.total, currencySymbol)}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {formatMoney(f.advance, currencySymbol)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {showB5Slips && (
            <div>
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Recovery Slips — Batch 5 ({results.batch5Slips.length}
                {visibleB5Slips.length < results.batch5Slips.length ? `, showing ${visibleB5Slips.length} — open Batch5 Slips tab to see all` : ''})
              </h4>
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg max-h-[340px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="py-2 px-3 font-medium">Slip / SR</th>
                      <th className="py-2 px-3 font-medium">A/C #</th>
                      <th className="py-2 px-3 font-medium">Date</th>
                      <th className="py-2 px-3 font-medium">Customer</th>
                      <th className="py-2 px-3 font-medium">Collector</th>
                      <th className="py-2 px-3 font-medium">Remarks</th>
                      <th className="py-2 px-3 font-medium text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {visibleB5Slips.map((s, idx) => (
                      <tr key={`${s.slip}-${s.srno}-${idx}`} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {s.slip} · #{s.srno}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {s.acno}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {s.date1}
                        </td>
                        <td className="py-2 px-3 text-slate-900 dark:text-slate-100">{s.cname || '—'}</td>
                        <td className="py-2 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">{s.refRcv || '—'}</td>
                        <td className="py-2 px-3 text-slate-600 dark:text-slate-300 max-w-[220px] truncate">{s.remarks || '—'}</td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                          {formatMoney(s.amount, currencySymbol)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {showPurHeaders && (
            <div>
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Purchase Headers — PUR_MST ({results.batch5PurMst.length}
                {visiblePurHeaders.length < results.batch5PurMst.length ? `, showing ${visiblePurHeaders.length} — open PUR Headers tab to see all` : ''})
              </h4>
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg max-h-[340px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="py-2 px-3 font-medium">SR #</th>
                      <th className="py-2 px-3 font-medium">Date</th>
                      <th className="py-2 px-3 font-medium">Dealer ID</th>
                      <th className="py-2 px-3 font-medium">CO Ref</th>
                      <th className="py-2 px-3 font-medium">User</th>
                      <th className="py-2 px-3 font-medium text-right">Branch</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {visiblePurHeaders.map(p => (
                      <tr key={p.srno} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-2 px-3 font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          #{p.srno}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {p.date || '—'}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {p.idAc || '—'}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {p.coRef || '—'}
                        </td>
                        <td className="py-2 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {p.userName || '—'}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {p.brCode}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
