import React, { useState, useEffect, useCallback } from 'react';
import {
  Search, ChevronLeft, ChevronRight, Download, Loader2, RefreshCw, AlertCircle, BookOpen
} from 'lucide-react';
import {
  DwrVaultTablePage,
  fetchDwrVaultTable,
  exportVaultDebitCsv,
  getDwrVaultExportUrl,
} from '../../services/dwrFullDumpSummary';

export const VaultDebitLedgerPanel: React.FC = () => {
  const [data, setData] = useState<DwrVaultTablePage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [yearFilter, setYearFilter] = useState('all');
  const [branchFilter, setBranchFilter] = useState('all');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setPage(1);
    }, 220);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadPage = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await fetchDwrVaultTable({
      table: 'DEBIT',
      q: debouncedQuery || undefined,
      year: yearFilter,
      branch: branchFilter,
      page,
      limit: 50,
    });
    if (!res) {
      setError('Could not load DEBIT ledgers. Please check your connection and tap Refresh.');
    } else {
      setData(res);
    }
    setLoading(false);
  }, [debouncedQuery, yearFilter, branchFilter, page]);

  useEffect(() => {
    loadPage();
  }, [loadPage]);

  const rows = data?.rows || [];
  const years = data?.facets?.years || [];
  const branches = data?.facets?.branches || [];
  const [exporting, setExporting] = useState(false);
  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const ok = await exportVaultDebitCsv({
        q: debouncedQuery || undefined,
        year: yearFilter,
        branch: branchFilter,
      });
      if (!ok) {
        window.location.href = getDwrVaultExportUrl('DEBIT', {
          q: debouncedQuery || undefined,
          year: yearFilter,
          branch: branchFilter,
        });
      }
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-slate-900 text-white p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-emerald-600/90 flex items-center justify-center shrink-0">
            <BookOpen className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-black tracking-tight">
              DEBIT Installment Ledger History (20,639 Unique Accounts)
            </h3>
            <p className="text-[11px] text-slate-300 mt-0.5">
              Aggregated from 225,568 monthly recovery ledger lines across Branch 1 &amp; Branch 2.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={loadPage}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-2 text-xs font-bold text-slate-100 transition"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 px-3 py-2 text-xs font-bold text-white transition"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{exporting ? 'Exporting...' : 'Export CSV (DEBIT)'}</span>
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <select
            value={yearFilter}
            onChange={e => { setYearFilter(e.target.value); setPage(1); }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700"
          >
            <option value="all">All Years</option>
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <select
            value={branchFilter}
            onChange={e => { setBranchFilter(e.target.value); setPage(1); }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700"
          >
            <option value="all">All Branches</option>
            {branches.map(b => <option key={b} value={b}>Branch {b}</option>)}
          </select>
        </div>
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
            placeholder="Search A/C # or status (PAID / UNPAID)..."
            className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2 text-xs focus:outline-none focus:border-blue-600"
          />
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="rounded-2xl bg-white border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between text-[11px] text-slate-600 font-semibold">
          <span>
            Matched: <span className="font-mono font-black text-slate-900">{(data?.filteredRows ?? 0).toLocaleString()}</span> DEBIT accounts
          </span>
          <span className="font-mono">Page {data?.page ?? 1} of {(data?.totalPages ?? 1).toLocaleString()}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">A/C #</th>
                <th className="py-3 px-4">Branch</th>
                <th className="py-3 px-4 text-right">Monthly</th>
                <th className="py-3 px-4 text-center">Months</th>
                <th className="py-3 px-4 text-center">Paid</th>
                <th className="py-3 px-4 text-center">Unpaid</th>
                <th className="py-3 px-4">First Due</th>
                <th className="py-3 px-4">Last Due</th>
                <th className="py-3 px-4 text-right">Latest Balance</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {loading && rows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-500 font-sans">
                    <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2 text-blue-600" />
                    Loading DEBIT ledgers...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400 font-sans">
                    No matching DEBIT ledger records found.
                  </td>
                </tr>
              ) : (
                rows.map((r, idx) => {
                  const st = String(r.STATUS || '').toUpperCase();
                  return (
                    <tr key={`${r.ACNO}-${idx}`} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-bold text-blue-700">{r.ACNO || '—'}</td>
                      <td className="py-3 px-4 text-slate-600 font-sans">Branch {r.BR_CODE || 1}</td>
                      <td className="py-3 px-4 text-right text-slate-900">
                        ₨ {Math.round(Number(r.MONTHLY || 0)).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-center text-slate-700">{r.TOTAL_MONTHS ?? 0}</td>
                      <td className="py-3 px-4 text-center font-bold text-emerald-700">{r.PAID_COUNT ?? 0}</td>
                      <td className="py-3 px-4 text-center font-bold text-rose-700">{r.UNPAID_COUNT ?? 0}</td>
                      <td className="py-3 px-4 text-slate-600">{r.FIRST_DUE_DATE || '—'}</td>
                      <td className="py-3 px-4 text-slate-600">{r.LAST_DUE_DATE || '—'}</td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900">
                        ₨ {Math.round(Number(r.LATEST_BALANCE || 0)).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-center font-sans">
                        <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          st === 'PAID'
                            ? 'bg-emerald-100 text-emerald-800'
                            : st === 'UNPAID'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}>
                          {st || 'UNKNOWN'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 text-xs">
          <button
            disabled={loading || (data?.page ?? 1) <= 1}
            onClick={() => setPage(p => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 font-bold text-slate-700 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Previous</span>
          </button>
          <span className="font-mono font-semibold text-slate-600">
            Page {data?.page ?? 1} / {(data?.totalPages ?? 1).toLocaleString()}
          </span>
          <button
            disabled={loading || (data?.page ?? 1) >= (data?.totalPages ?? 1)}
            onClick={() => setPage(p => Math.min(data?.totalPages ?? 1, p + 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 font-bold text-slate-700 disabled:opacity-40"
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
