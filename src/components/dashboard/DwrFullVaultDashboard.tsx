import React, { useEffect, useMemo, useState } from 'react';
import {
  Database, Search, Download, ChevronLeft, ChevronRight, X, Eye,
  BarChart3, Package, Users, FileText, Truck, RotateCcw, CreditCard,
  Building2, CheckCircle2, Filter, Layers,
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, AreaChart, Area, XAxis, YAxis,
  Tooltip, CartesianGrid,
} from 'recharts';
import {
  DWR_FULL_DUMP_STATIC_SUMMARY,
  fetchDwrVaultSummary,
  fetchDwrVaultTable,
  getDwrVaultExportUrl,
  type DwrVaultSummary,
  type DwrVaultTableName,
  type DwrVaultTablePage,
} from '../../services/dwrFullDumpSummary';

interface DwrFullVaultDashboardProps {
  currencySymbol?: string;
  onNavigate?: (module: string) => void;
}

interface TableColumnDef {
  key: string;
  label: string;
  align?: 'left' | 'right';
  money?: boolean;
}

interface TableMetaDef {
  name: DwrVaultTableName;
  label: string;
  shortDesc: string;
  columns: TableColumnDef[];
}

const TABLE_DEFS: TableMetaDef[] = [
  {
    name: 'FORM',
    label: 'Installment Forms',
    shortDesc: 'Complete customer hire-purchase contracts (Electronics & Autos)',
    columns: [
      { key: 'ACNO', label: 'A/C #' },
      { key: 'DATE1', label: 'Date' },
      { key: 'CNAME', label: 'Customer Name' },
      { key: 'CFNAME', label: 'Father Name' },
      { key: 'CMOBILE', label: 'Mobile' },
      { key: 'MIX_ITEM', label: 'Item / Model' },
      { key: 'SECTOR', label: 'Sector' },
      { key: 'TOTAL', label: 'Total', align: 'right', money: true },
      { key: 'ADVANCE', label: 'Advance', align: 'right', money: true },
      { key: 'BR_CODE', label: 'BR' },
    ],
  },
  {
    name: 'FORM_NEW',
    label: 'Autos Forms (2015–18)',
    shortDesc: 'Motorcycle & auto installment agreements',
    columns: [
      { key: 'ACNO', label: 'A/C #' },
      { key: 'DATE1', label: 'Date' },
      { key: 'CNAME', label: 'Customer Name' },
      { key: 'CMOBILE', label: 'Mobile' },
      { key: 'CREMARKS', label: 'Vehicle / Remarks' },
      { key: 'ENGNO', label: 'Engine #' },
      { key: 'CHNO', label: 'Chassis #' },
      { key: 'TOTAL', label: 'Total', align: 'right', money: true },
      { key: 'ADVANCE', label: 'Advance', align: 'right', money: true },
    ],
  },
  {
    name: 'DEBIT',
    label: 'Installment Schedules (DEBIT)',
    shortDesc: '20,639 customer installment schedule ledger accounts (225,568 payment lines)',
    columns: [
      { key: 'ACNO', label: 'A/C #' },
      { key: 'FIRST_DUE_DATE', label: 'First Due' },
      { key: 'LAST_DUE_DATE', label: 'Last Due' },
      { key: 'TOTAL_MONTHS', label: 'Total Months', align: 'right' },
      { key: 'PAID_COUNT', label: 'Paid', align: 'right' },
      { key: 'UNPAID_COUNT', label: 'Unpaid', align: 'right' },
      { key: 'STATUS', label: 'Status' },
      { key: 'MONTHLY', label: 'Monthly', align: 'right', money: true },
      { key: 'LATEST_BALANCE', label: 'Balance', align: 'right', money: true },
      { key: 'BR_CODE', label: 'BR' },
    ],
  },
  {
    name: 'ITEM',
    label: 'Product Catalog',
    shortDesc: 'Master electronics, appliance & bike catalog',
    columns: [
      { key: 'ITCODE', label: 'Code' },
      { key: 'ITNAME', label: 'Product Name' },
      { key: 'CATAGORY', label: 'Category' },
      { key: 'BRAND', label: 'Brand' },
      { key: 'RATE', label: 'Rate', align: 'right', money: true },
      { key: 'BR_CODE', label: 'BR' },
      { key: 'USER_NAME', label: 'Added By' },
    ],
  },
  {
    name: 'PUR_DTL',
    label: 'Purchase Lines',
    shortDesc: 'Purchase consignments with engine, chassis & serial numbers',
    columns: [
      { key: 'SRNO', label: 'Voucher #' },
      { key: 'ITCODE', label: 'Code' },
      { key: 'ITNAME', label: 'Item Name' },
      { key: 'BRAND', label: 'Brand' },
      { key: 'GODOWN', label: 'Godown' },
      { key: 'DR_QTY', label: 'Qty', align: 'right' },
      { key: 'SALE_RATE', label: 'Sale Rate', align: 'right', money: true },
      { key: 'ENG_NO', label: 'Engine #' },
      { key: 'CH_NO', label: 'Chassis #' },
      { key: 'SERIAL_NO', label: 'Serial #' },
    ],
  },
  {
    name: 'PURCHASE_IN',
    label: 'Stock-In Log',
    shortDesc: 'Cumulative stock-in voucher records',
    columns: [
      { key: 'IN_SRNO', label: 'In SR #' },
      { key: 'SRNO', label: 'Voucher #' },
      { key: 'ITCODE', label: 'Code' },
      { key: 'ITNAME', label: 'Item Name' },
      { key: 'CATAGORY', label: 'Category' },
      { key: 'IN_QTY', label: 'Qty', align: 'right' },
      { key: 'STYPE', label: 'Type' },
      { key: 'BR_CODE', label: 'BR' },
    ],
  },
  {
    name: 'PRT_MST',
    label: 'Purchase Returns',
    shortDesc: 'Purchase return master vouchers (2002–2026)',
    columns: [
      { key: 'SRNO', label: 'Return #' },
      { key: 'DT', label: 'Date' },
      { key: 'ID_AC', label: 'Party A/C' },
      { key: 'PBALANCE', label: 'Party Bal', align: 'right', money: true },
      { key: 'BR_CODE', label: 'BR' },
      { key: 'USER_NAME', label: 'By' },
      { key: 'CURR_DT', label: 'Entry Date' },
    ],
  },
  {
    name: 'PRT_DTL',
    label: 'Return Items',
    shortDesc: 'Purchase return item & serial detail lines',
    columns: [
      { key: 'SRNO', label: 'Return #' },
      { key: 'DT', label: 'Date' },
      { key: 'ITCODE', label: 'Code' },
      { key: 'ITNAME', label: 'Item Name' },
      { key: 'CR_QTY', label: 'Qty', align: 'right' },
      { key: 'SALE_RATE', label: 'Rate', align: 'right', money: true },
      { key: 'ENGNO', label: 'Engine #' },
      { key: 'CHNO', label: 'Chassis #' },
      { key: 'SERIAL_NO', label: 'Serial #' },
    ],
  },
  {
    name: 'FORM_ITEM',
    label: 'Form Items',
    shortDesc: 'Line items attached to installment forms',
    columns: [
      { key: 'ACNO', label: 'A/C #' },
      { key: 'DT', label: 'Date' },
      { key: 'CNAME', label: 'Customer' },
      { key: 'ITCODE', label: 'Code' },
      { key: 'ITNAME', label: 'Item Name' },
      { key: 'CR_QTY', label: 'Qty', align: 'right' },
      { key: 'ENGNO', label: 'Engine #' },
      { key: 'CHNO', label: 'Chassis #' },
    ],
  },
  {
    name: 'INST_DTL',
    label: 'Installment Details',
    shortDesc: 'Itemized bike & appliance installment details',
    columns: [
      { key: 'SRNO', label: 'SR #' },
      { key: 'ACNO', label: 'A/C #' },
      { key: 'ITCODE', label: 'Code' },
      { key: 'ITNAME', label: 'Item Name' },
      { key: 'QTY', label: 'Qty', align: 'right' },
      { key: 'ENGNO', label: 'Engine #' },
      { key: 'CHNO', label: 'Chassis #' },
      { key: 'REGNO', label: 'Reg #' },
    ],
  },
  {
    name: 'INST_CMT',
    label: 'Commitments',
    shortDesc: 'Recovery follow-up remarks & promise dates',
    columns: [
      { key: 'SRNO', label: 'SR #' },
      { key: 'ACNO', label: 'A/C #' },
      { key: 'VDATE', label: 'Visit Date' },
      { key: 'CDATE', label: 'Commit Date' },
      { key: 'NAME', label: 'Customer' },
      { key: 'REMARKS', label: 'Remarks' },
      { key: 'USER_NAME', label: 'Officer' },
    ],
  },
  {
    name: 'PAY_MST',
    label: 'Payment Headers',
    shortDesc: 'Supplier payment voucher headers',
    columns: [
      { key: 'SRNO', label: 'Voucher #' },
      { key: 'REF_INV', label: 'Ref Inv' },
      { key: 'DT', label: 'Date' },
      { key: 'BR_CODE', label: 'BR' },
      { key: 'USER_NAME', label: 'By' },
    ],
  },
  {
    name: 'PAY_DTL',
    label: 'Payment Lines',
    shortDesc: 'Supplier payment voucher debit lines',
    columns: [
      { key: 'SRNO', label: 'Voucher #' },
      { key: 'ID_AC', label: 'A/C ID' },
      { key: 'ID_NAME', label: 'Party Name' },
      { key: 'NERRATION', label: 'Narration' },
      { key: 'DEBIT', label: 'Debit', align: 'right', money: true },
    ],
  },
  {
    name: 'MON_REC_DUMMY',
    label: 'Official Totals',
    shortDesc: 'Official DWR summary totals',
    columns: [
      { key: 'STYPE', label: 'Summary Type' },
      { key: 'TOT_AMT', label: 'Total Amount', align: 'right', money: true },
    ],
  },
  {
    name: 'MUSER',
    label: 'Operators',
    shortDesc: 'Showroom software operators (passwords excluded)',
    columns: [
      { key: 'UCODE', label: 'Code' },
      { key: 'UNAME', label: 'Operator Name' },
      { key: 'BR_CODE', label: 'BR' },
      { key: 'BR_NAME', label: 'Branch Name' },
      { key: 'CATAGORY', label: 'Role' },
    ],
  },
  {
    name: 'GODOWN',
    label: 'Warehouses',
    shortDesc: 'Godown & showroom storage locations',
    columns: [
      { key: 'SRNO', label: 'SR #' },
      { key: 'GDN_NAME', label: 'Godown Name' },
      { key: 'BR_CODE', label: 'BR' },
    ],
  },
  {
    name: 'ITEM_BACK',
    label: 'Item Backup',
    shortDesc: 'Archived product catalog snapshot rows',
    columns: [
      { key: 'ITCODE', label: 'Code' },
      { key: 'ITNAME', label: 'Item Name' },
      { key: 'CATAGORY', label: 'Category' },
      { key: 'BRAND', label: 'Brand' },
      { key: 'BR_CODE', label: 'BR' },
    ],
  },
  {
    name: 'ITEM_DUMMY',
    label: 'Item Ledger Row',
    shortDesc: 'Legacy item dummy row',
    columns: [
      { key: 'TYPE', label: 'Type' },
      { key: 'SRNO', label: 'SR #' },
      { key: 'DT', label: 'Date' },
      { key: 'DR_QTY', label: 'DR Qty', align: 'right' },
      { key: 'CR_QTY', label: 'CR Qty', align: 'right' },
      { key: 'CURR_STK', label: 'Curr Stock', align: 'right' },
    ],
  },
];

function formatCompactMoney(val: number, sym = '₨'): string {
  const n = Number(val) || 0;
  if (Math.abs(n) >= 1_000_000_000) return `${sym} ${(n / 1_000_000_000).toFixed(2)}B`;
  if (Math.abs(n) >= 1_000_000) return `${sym} ${(n / 1_000_000).toFixed(2)}M`;
  return `${sym} ${Math.round(n).toLocaleString('en-PK')}`;
}

function formatFullMoney(val: number, sym = '₨'): string {
  const n = Number(val);
  if (!Number.isFinite(n)) return '—';
  return `${sym} ${Math.round(n).toLocaleString('en-PK')}`;
}

export const DwrFullVaultDashboard: React.FC<DwrFullVaultDashboardProps> = ({
  currencySymbol = '₨',
  onNavigate,
}) => {
  const [summary, setSummary] = useState<DwrVaultSummary>(DWR_FULL_DUMP_STATIC_SUMMARY);
  const [activeTable, setActiveTable] = useState<DwrVaultTableName>('FORM');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('all');
  const [branchFilter, setBranchFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [tableData, setTableData] = useState<DwrVaultTablePage | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedRow, setSelectedRow] = useState<Record<string, any> | null>(null);

  useEffect(() => {
    let active = true;
    fetchDwrVaultSummary().then(s => {
      if (active && s) setSummary(s);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchDwrVaultTable({
      table: activeTable,
      q: debouncedSearch,
      page,
      limit,
      year: yearFilter,
      branch: branchFilter,
      category: categoryFilter,
    }).then(res => {
      if (active) {
        setTableData(res);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [activeTable, debouncedSearch, page, limit, yearFilter, branchFilter, categoryFilter]);

  const activeMeta = useMemo(
    () => TABLE_DEFS.find(t => t.name === activeTable) || TABLE_DEFS[0],
    [activeTable]
  );

  const handleSelectTable = (tbl: DwrVaultTableName) => {
    setActiveTable(tbl);
    setPage(1);
    setYearFilter('all');
    setBranchFilter('all');
    setCategoryFilter('all');
  };

  const maxCategoryCount = useMemo(
    () => Math.max(1, ...(summary.topCategories || []).map(c => c.count)),
    [summary.topCategories]
  );

  const chartMonthly = useMemo(
    () =>
      (summary.monthlyTrend || []).map(m => ({
        label: (m.month || '').slice(2),
        fullLabel: m.month || '',
        contractMillions: Math.round((m.contractValue / 1_000_000) * 100) / 100,
        advanceMillions: Math.round((m.advanceTotal / 1_000_000) * 100) / 100,
        formCount: m.formCount,
        returnCount: m.returnCount,
      })),
    [summary.monthlyTrend]
  );

  const chartYearly = useMemo(
    () =>
      (summary.yearlyTrend || [])
        .filter(y => (y.year || '') >= '2017')
        .map(y => ({
          year: y.year || '',
          forms: y.formCount,
          returns: y.returnCount,
          contractMillions: Math.round((y.contractValue / 1_000_000) * 10) / 10,
        })),
    [summary.yearlyTrend]
  );

  const exportUrl = useMemo(
    () =>
      getDwrVaultExportUrl(activeTable, {
        q: debouncedSearch,
        year: yearFilter,
        branch: branchFilter,
        category: categoryFilter,
      }),
    [activeTable, debouncedSearch, yearFilter, branchFilter, categoryFilter]
  );

  const fin = summary.financials;
  const counts = summary.tableCounts;

  return (
    <section
      aria-label="Complete WR Electronics DWR Backup Dashboard"
      className="space-y-5"
    >
      {/* Executive Header */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-blue-950 text-white p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Database className="h-5 w-5 text-emerald-400 shrink-0" />
              <h3 className="text-base sm:text-lg font-black tracking-tight">
                WR Electronics — Complete Backup Data Live
              </h3>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-bold">
                <CheckCircle2 className="h-3 w-3" />
                {summary.totalRecords.toLocaleString('en-PK')} Records Loaded
              </span>
            </div>
            <p className="text-xs text-slate-300">
              Source: <span className="font-mono text-white">{summary.sourceFile}</span> · All 17 tables imported ({summary.dateRange.min} to {summary.dateRange.max}) · Branch 1 ({(summary.branches['1'] || 0).toLocaleString()}) &amp; Branch 2 ({(summary.branches['2'] || 0).toLocaleString()})
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {onNavigate && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('inventory')}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold border border-white/15 transition whitespace-nowrap"
                >
                  Open {counts.ITEM.toLocaleString()} Products
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('installments')}
                  className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold transition whitespace-nowrap"
                >
                  Open Installments
                </button>
              </>
            )}
            <a
              href={exportUrl}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export {activeTable} CSV</span>
            </a>
          </div>
        </div>
      </div>

      {/* 8 Real Business KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase">
            <span>Total Contracts (FORM)</span>
            <FileText className="h-4 w-4 text-blue-600 shrink-0" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 font-mono tabular-nums">
            {formatCompactMoney(fin.totalContractValue, currencySymbol)}
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums">
            {counts.FORM.toLocaleString('en-PK')} accounts · Autos: {counts.FORM_NEW.toLocaleString()}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-emerald-200 p-4 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-emerald-700 uppercase">
            <span>Official Recovery</span>
            <CreditCard className="h-4 w-4 text-emerald-600 shrink-0" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-emerald-800 font-mono tabular-nums">
            {formatCompactMoney(fin.monRecRecovery, currencySymbol)}
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums">
            Full: {formatFullMoney(fin.monRecRecovery, currencySymbol)}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase">
            <span>Total Advance Received</span>
            <Building2 className="h-4 w-4 text-indigo-600 shrink-0" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-indigo-900 font-mono tabular-nums">
            {formatCompactMoney(fin.totalAdvanceValue, currencySymbol)}
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums">
            Summary Adv: {formatCompactMoney(fin.monRecAdvance, currencySymbol)}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase">
            <span>Official Cash Sale</span>
            <BarChart3 className="h-4 w-4 text-cyan-600 shrink-0" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-cyan-900 font-mono tabular-nums">
            {formatCompactMoney(fin.monRecCashSale, currencySymbol)}
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums">
            Full: {formatFullMoney(fin.monRecCashSale, currencySymbol)}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-blue-200 p-4 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-blue-700 uppercase">
            <span>2026 Contracts</span>
            <Users className="h-4 w-4 text-blue-600 shrink-0" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-blue-900 font-mono tabular-nums">
            {fin.year2026Forms.toLocaleString('en-PK')}
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums">
            Value {formatCompactMoney(fin.year2026ContractValue, currencySymbol)} · Adv {formatCompactMoney(fin.year2026Advance, currencySymbol)}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase">
            <span>Master Catalog (ITEM)</span>
            <Package className="h-4 w-4 text-purple-600 shrink-0" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 font-mono tabular-nums">
            {counts.ITEM.toLocaleString('en-PK')}
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums">
            {counts.PURCHASE_IN.toLocaleString('en-PK')} cumulative stock-in rows
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase">
            <span>Purchases (PUR_DTL)</span>
            <Truck className="h-4 w-4 text-amber-600 shrink-0" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 font-mono tabular-nums">
            {counts.PUR_DTL.toLocaleString('en-PK')}
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums">
            {fin.purchaseUniqueVouchers.toLocaleString()} vouchers · Est. {formatCompactMoney(fin.purchaseDetailValue, currencySymbol)}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase">
            <span>Returns (PRT_MST/DTL)</span>
            <RotateCcw className="h-4 w-4 text-rose-600 shrink-0" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-rose-800 font-mono tabular-nums">
            {counts.PRT_MST.toLocaleString('en-PK')}
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums">
            {counts.PRT_DTL.toLocaleString()} lines · 2026: {fin.year2026Returns.toLocaleString()} returns
          </p>
        </div>
      </div>

      {/* Charts Row: Monthly 2025-2026 + 10-Year Trend + Category Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-5 rounded-2xl bg-white border border-slate-200 p-4 shadow-2xs space-y-3">
          <div>
            <h4 className="text-sm font-black text-slate-900">
              Monthly Contracts &amp; Advances (2025–2026)
            </h4>
            <p className="text-[11px] text-slate-500">
              Total contract value vs down payments in Millions ({currencySymbol})
            </p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartMonthly} margin={{ top: 5, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748b' }} interval={2} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip
                  formatter={(value: any, name: any) => [
                    `${currencySymbol} ${Number(value).toFixed(2)}M`,
                    name === 'contractMillions' ? 'Contract Value' : 'Advance',
                  ]}
                  labelFormatter={(l: any) => `Month: 20${l}`}
                />
                <Area
                  type="monotone"
                  dataKey="contractMillions"
                  stroke="#2563eb"
                  fill="#dbeafe"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="advanceMillions"
                  stroke="#10b981"
                  fill="#d1fae5"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-4 rounded-2xl bg-white border border-slate-200 p-4 shadow-2xs space-y-3">
          <div>
            <h4 className="text-sm font-black text-slate-900">
              10-Year Business Growth (2017–2026)
            </h4>
            <p className="text-[11px] text-slate-500">
              Annual installment contracts vs purchase returns
            </p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartYearly} margin={{ top: 5, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="year" tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="forms" name="Contracts (FORM)" fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar dataKey="returns" name="Returns (PRT_MST)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-3 rounded-2xl bg-white border border-slate-200 p-4 shadow-2xs space-y-2.5">
          <div>
            <h4 className="text-sm font-black text-slate-900">
              Top Product Categories
            </h4>
            <p className="text-[11px] text-slate-500">
              From {counts.ITEM.toLocaleString()} master ITEM products
            </p>
          </div>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {(summary.topCategories || []).slice(0, 10).map(cat => (
              <div key={cat.name} className="space-y-0.5 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-700 truncate">{cat.name}</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums shrink-0">{cat.count}</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-blue-600"
                    style={{ width: `${Math.max(4, Math.round((cat.count / maxCategoryCount) * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Serial / Asset Tracking Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 flex items-center justify-between">
          <span className="text-slate-600 font-semibold">Purchase Engine #s</span>
          <span className="font-mono font-black text-slate-900">{summary.serials.purchaseEngineNos.toLocaleString()}</span>
        </div>
        <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 flex items-center justify-between">
          <span className="text-slate-600 font-semibold">Purchase Chassis #s</span>
          <span className="font-mono font-black text-slate-900">{summary.serials.purchaseChassisNos.toLocaleString()}</span>
        </div>
        <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 flex items-center justify-between">
          <span className="text-slate-600 font-semibold">Serial Numbers Logged</span>
          <span className="font-mono font-black text-slate-900">
            {(summary.serials.purchaseSerialNos + summary.serials.returnSerialNos).toLocaleString()}
          </span>
        </div>
        <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 flex items-center justify-between">
          <span className="text-slate-600 font-semibold">Commitments / Staff</span>
          <span className="font-mono font-black text-slate-900">
            {counts.INST_CMT} / {counts.MUSER}
          </span>
        </div>
      </div>

      {/* Full Interactive 17-Table Data Explorer */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-blue-600 shrink-0" />
              <h4 className="text-sm font-black text-slate-900">
                All Backup Data Explorer — {activeMeta.label} ({activeMeta.name})
              </h4>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">{activeMeta.shortDesc}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
                placeholder="Search name, ACNO, mobile, CNIC, engine#, item..."
                className="rounded-xl border border-slate-200 pl-8 pr-8 py-1.5 w-64 sm:w-72 focus:outline-none focus:border-blue-600"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-700"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {tableData?.facets?.years && tableData.facets.years.length > 0 && (
              <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1">
                <Filter className="h-3 w-3 text-slate-500" />
                <select
                  value={yearFilter}
                  onChange={e => { setYearFilter(e.target.value); setPage(1); }}
                  className="bg-transparent font-semibold text-slate-700 focus:outline-none"
                  aria-label="Filter by Year"
                >
                  <option value="all">All Years</option>
                  {tableData.facets.years.map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            )}

            {tableData?.facets?.branches && tableData.facets.branches.length > 1 && (
              <select
                value={branchFilter}
                onChange={e => { setBranchFilter(e.target.value); setPage(1); }}
                className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-semibold text-slate-700 focus:outline-none"
                aria-label="Filter by Branch"
              >
                <option value="all">All Branches</option>
                {tableData.facets.branches.map(b => (
                  <option key={b} value={b}>Branch {b}</option>
                ))}
              </select>
            )}

            {tableData?.facets?.categories && tableData.facets.categories.length > 1 && (
              <select
                value={categoryFilter}
                onChange={e => { setCategoryFilter(e.target.value); setPage(1); }}
                className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-semibold text-slate-700 focus:outline-none max-w-44"
                aria-label="Filter by Category"
              >
                <option value="all">All Categories</option>
                {tableData.facets.categories.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* 17-Table Tab Selector */}
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex gap-1.5 overflow-x-auto text-[11px]">
          {TABLE_DEFS.map(t => {
            const cnt = counts[t.name] || 0;
            const active = t.name === activeTable;
            return (
              <button
                key={t.name}
                type="button"
                onClick={() => handleSelectTable(t.name)}
                className={`px-2.5 py-1.5 rounded-lg font-bold transition whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  active
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>{t.label}</span>
                <span className={`font-mono text-[10px] ${active ? 'text-emerald-300' : 'text-slate-400'}`}>
                  {cnt.toLocaleString('en-PK')}
                </span>
              </button>
            );
          })}
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
              <tr>
                {activeMeta.columns.map(col => (
                  <th
                    key={col.key}
                    className={`py-2.5 px-3 whitespace-nowrap ${col.align === 'right' ? 'text-right' : ''}`}
                  >
                    {col.label}
                  </th>
                ))}
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={activeMeta.columns.length + 1} className="py-8 text-center text-slate-500">
                    Loading {activeMeta.label}...
                  </td>
                </tr>
              ) : !tableData || tableData.rows.length === 0 ? (
                <tr>
                  <td colSpan={activeMeta.columns.length + 1} className="py-8 text-center text-slate-500">
                    {tableData === null
                      ? 'Server vault API unavailable. Open with backend server running to browse all 94,547 rows.'
                      : 'No matching records found.'}
                  </td>
                </tr>
              ) : (
                tableData.rows.map((row, idx) => (
                  <tr
                    key={`${activeTable}-${page}-${idx}`}
                    onClick={() => setSelectedRow(row)}
                    className="hover:bg-blue-50/50 cursor-pointer transition"
                  >
                    {activeMeta.columns.map(col => {
                      const rawVal = row[col.key];
                      const display = col.money
                        ? (rawVal !== undefined && rawVal !== null && Number(rawVal) !== 0
                            ? formatFullMoney(Number(rawVal), currencySymbol)
                            : '—')
                        : rawVal !== undefined && rawVal !== null && rawVal !== ''
                        ? String(rawVal)
                        : '—';
                      return (
                        <td
                          key={col.key}
                          className={`py-2 px-3 whitespace-nowrap max-w-52 truncate ${
                            col.align === 'right' ? 'text-right font-mono tabular-nums font-semibold' : 'text-slate-700'
                          }`}
                          title={display}
                        >
                          {display}
                        </td>
                      );
                    })}
                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          setSelectedRow(row);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-[10px] font-bold text-slate-700"
                      >
                        <Eye className="h-3 w-3" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="text-slate-600 tabular-nums">
            {tableData
              ? `Showing ${tableData.rows.length > 0 ? (tableData.page - 1) * tableData.limit + 1 : 0}–${(tableData.page - 1) * tableData.limit + tableData.rows.length} of ${tableData.filteredRows.toLocaleString('en-PK')} matching rows (Total table: ${tableData.totalRows.toLocaleString('en-PK')})`
              : 'Ready'}
          </div>
          <div className="flex items-center gap-2">
            <select
              value={limit}
              onChange={e => { setLimit(Number(e.target.value)); setPage(1); }}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-semibold text-slate-700"
              aria-label="Rows per page"
            >
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
              <option value={100}>100 / page</option>
            </select>
            <button
              type="button"
              disabled={!tableData || tableData.page <= 1}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Prev</span>
            </button>
            <span className="font-mono font-bold text-slate-800 px-1 tabular-nums">
              {tableData ? `${tableData.page} / ${tableData.totalPages}` : '1 / 1'}
            </span>
            <button
              type="button"
              disabled={!tableData || tableData.page >= tableData.totalPages}
              onClick={() => setPage(p => p + 1)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 disabled:opacity-40"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Row Detail Modal */}
      {selectedRow && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs no-print"
          onClick={() => setSelectedRow(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[85vh] overflow-hidden rounded-2xl bg-white shadow-2xl flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h4 className="text-sm font-black text-slate-900">
                  {activeMeta.label} ({activeTable}) — Full Record Details
                </h4>
                <p className="text-[11px] text-slate-500">
                  {selectedRow.ACNO ? `A/C: ${selectedRow.ACNO}` : selectedRow.ITCODE ? `ITCODE: ${selectedRow.ITCODE}` : selectedRow.SRNO ? `SRNO: ${selectedRow.SRNO}` : 'Complete row fields'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRow(null)}
                className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-600"
                aria-label="Close detail modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {Object.entries(selectedRow)
                .filter(([k, v]) => k !== 'PSD' && k !== 'OTP_YN' && v !== undefined && v !== null && v !== '')
                .map(([k, v]) => (
                  <div key={k} className="rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2">
                    <div className="text-[10px] font-bold uppercase text-slate-400">{k}</div>
                    <div className="font-semibold text-slate-900 break-words mt-0.5">{String(v)}</div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
