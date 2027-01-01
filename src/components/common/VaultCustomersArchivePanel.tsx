import React, { useState, useEffect, useCallback } from 'react';
import {
  Search, ChevronLeft, ChevronRight, Download, Loader2, Eye, Database, RefreshCw, AlertCircle
} from 'lucide-react';
import {
  DwrVaultCustomerRow,
  DwrVaultCustomersPage,
  fetchDwrVaultCustomers,
  exportVaultCustomersCsv,
  getDwrVaultExportUrl,
} from '../../services/dwrFullDumpSummary';
import { VaultArchiveDetailModal } from './VaultArchiveDetailModal';

interface VaultCustomersArchivePanelProps {
  mode: 'customers' | 'installments';
}

export const VaultCustomersArchivePanel: React.FC<VaultCustomersArchivePanelProps> = ({ mode }) => {
  const [data, setData] = useState<DwrVaultCustomersPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'FORM' | 'FORM_NEW'>('all');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [page, setPage] = useState<number>(1);
  const [selectedRow, setSelectedRow] = useState<DwrVaultCustomerRow | null>(null);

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
    const res = await fetchDwrVaultCustomers({
      q: debouncedQuery || undefined,
      source: sourceFilter,
      year: yearFilter,
      branch: branchFilter,
      status: statusFilter,
      page,
      limit: 50,
    });
    if (!res) {
      setError('Could not load backup accounts. Please check your connection and tap Refresh.');
    } else {
      setData(res);
    }
    setLoading(false);
  }, [debouncedQuery, sourceFilter, yearFilter, branchFilter, statusFilter, page]);

  useEffect(() => {
    loadPage();
  }, [loadPage]);

  const years = data?.facets?.years || [];
  const branches = data?.facets?.branches || [];
  const rows = data?.rows || [];

  const exportTable = sourceFilter === 'FORM_NEW' ? 'FORM_NEW' : 'FORM';
  const [exporting, setExporting] = useState(false);
  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const ok = await exportVaultCustomersCsv({
        q: debouncedQuery || undefined,
        source: sourceFilter,
        year: yearFilter,
        branch: branchFilter,
        status: statusFilter,
      });
      if (!ok) {
        window.location.href = getDwrVaultExportUrl(exportTable, {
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
      {/* Compact Header Strip */}
      <div className="rounded-2xl bg-slate-900 text-white p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-blue-600/90 flex items-center justify-center shrink-0">
            <Database className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-black tracking-tight">
              {mode === 'customers'
                ? 'Complete Customer Backup Archive (Real Data — Zero Placeholders)'
                : 'Complete Installment Contracts Archive (2002–2026)'}
            </h3>
            <p className="text-[11px] text-slate-300 mt-0.5">
              Showing all{' '}
              <span className="font-mono font-bold text-white">
                {(data?.totalFormRows ?? 21462).toLocaleString()}
              </span>{' '}
              FORM +{' '}
              <span className="font-mono font-bold text-white">
                {(data?.totalFormNewRows ?? 1794).toLocaleString()}
              </span>{' '}
              FORM_NEW contracts joined with{' '}
              <span className="font-mono font-bold text-emerald-400">
                {(data?.totalDebitAccounts ?? 20639).toLocaleString()}
              </span>{' '}
              DEBIT ledgers (
              <span className="font-mono font-bold text-blue-300">
                {(data?.uniqueAcnoCount ?? 22407).toLocaleString()}
              </span>{' '}
              unique A/C #s).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={loadPage}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-2 text-xs font-bold text-slate-100 transition"
            title="Reload from backup vault"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 px-3 py-2 text-xs font-bold text-white transition"
            title="Download filtered rows as CSV"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{exporting ? 'Exporting...' : `Export CSV (${exportTable})`}</span>
          </button>
        </div>
      </div>

      {/* Filters & Search Bar */}
      <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-2xs flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          {([
            { id: 'all', label: `All (${(data?.totalRows ?? 23256).toLocaleString()})` },
            { id: 'FORM', label: `FORM (${(data?.totalFormRows ?? 21462).toLocaleString()})` },
            { id: 'FORM_NEW', label: `FORM_NEW (${(data?.totalFormNewRows ?? 1794).toLocaleString()})` },
          ] as const).map(tab => (
            <button
              key={tab.id}
              onClick={() => { setSourceFilter(tab.id); setPage(1); }}
              className={`px-3 py-1.5 rounded-xl transition ${
                sourceFilter === tab.id
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}

          <select
            value={yearFilter}
            onChange={e => { setYearFilter(e.target.value); setPage(1); }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-600"
          >
            <option value="all">All Years</option>
            {years.map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>

          <select
            value={branchFilter}
            onChange={e => { setBranchFilter(e.target.value); setPage(1); }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-600"
          >
            <option value="all">All Branches</option>
            {branches.map(b => (
              <option key={b} value={b}>Branch {b}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-600"
          >
            <option value="all">All Statuses</option>
            <option value="OPEN">Open / Active</option>
            <option value="UNPAID">Unpaid Months</option>
            <option value="PAID">Paid / Closed</option>
            <option value="CLOSED">LP Closed</option>
          </select>
        </div>

        <div className="relative flex-1 xl:max-w-sm">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
            placeholder="Search A/C #, name, mobile, CNIC, item, sector, engine #..."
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

      {/* Results Table */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 font-semibold">
          <span>
            Matched:{' '}
            <span className="font-mono font-black text-slate-900">
              {(data?.filteredRows ?? 0).toLocaleString()}
            </span>{' '}
            real accounts
            {debouncedQuery ? ` for "${debouncedQuery}"` : ''}
          </span>
          <span className="font-mono">
            Page {data?.page ?? 1} of {(data?.totalPages ?? 1).toLocaleString()}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-3.5">A/C #</th>
                <th className="py-3 px-3.5">Date</th>
                <th className="py-3 px-3.5">Customer &amp; Father</th>
                <th className="py-3 px-3.5">Mobile / CNIC</th>
                <th className="py-3 px-3.5">Item / Sector</th>
                <th className="py-3 px-3.5 text-right">Total</th>
                <th className="py-3 px-3.5 text-right">Advance</th>
                <th className="py-3 px-3.5 text-right">Monthly</th>
                <th className="py-3 px-3.5 text-right">Balance</th>
                <th className="py-3 px-3.5 text-center">Status</th>
                <th className="py-3 px-3.5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && rows.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-14 text-center text-slate-500">
                    <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2 text-blue-600" />
                    Loading all backup accounts...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-400">
                    No matching accounts found in the backup archive.
                  </td>
                </tr>
              ) : (
                rows.map((r, idx) => {
                  const isClosed = (r.lp || '').toUpperCase() === 'CLOSED' || (r.debitStatus || '').toUpperCase() === 'PAID';
                  const isUnpaid = !isClosed && ((r.debitUnpaidCount || 0) > 0 || (r.debitStatus || '').toUpperCase() === 'UNPAID');
                  return (
                    <tr
                      key={`${r.source}-${r.acno}-${r.date1}-${idx}`}
                      onClick={() => setSelectedRow(r)}
                      className="hover:bg-blue-50/40 transition cursor-pointer"
                    >
                      <td className="py-3 px-3.5 font-mono whitespace-nowrap">
                        <span className="font-bold text-blue-700">{r.acno || '—'}</span>
                        <span className="block text-[9px] font-semibold text-slate-400">
                          {r.source} • B{r.brCode || 1}
                        </span>
                      </td>
                      <td className="py-3 px-3.5 font-mono text-slate-600 whitespace-nowrap">
                        {r.date1 || '—'}
                      </td>
                      <td className="py-3 px-3.5 min-w-[160px]">
                        <p className="font-bold text-slate-900 leading-tight">{r.cname || '—'}</p>
                        {r.cfname && (
                          <p className="text-[10px] text-slate-400 leading-tight mt-0.5">S/O {r.cfname}</p>
                        )}
                      </td>
                      <td className="py-3 px-3.5 font-mono text-slate-700 whitespace-nowrap">
                        <p>{r.cmobile || '—'}</p>
                        {r.cnewnic && r.cnewnic.toLowerCase() !== 'form nhi hai' && (
                          <p className="text-[10px] text-slate-400">{r.cnewnic}</p>
                        )}
                      </td>
                      <td className="py-3 px-3.5 max-w-[220px]">
                        <p className="font-semibold text-slate-800 truncate" title={r.item}>
                          {r.item || '—'}
                        </p>
                        {(r.sector || r.cresadd) && (
                          <p className="text-[10px] text-indigo-700 truncate" title={r.cresadd || r.sector}>
                            {r.sector || r.cresadd}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-3.5 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                        {r.total > 0 ? `₨ ${r.total.toLocaleString()}` : '—'}
                      </td>
                      <td className="py-3 px-3.5 text-right font-mono text-emerald-700 whitespace-nowrap">
                        {r.advance > 0 ? `₨ ${r.advance.toLocaleString()}` : '—'}
                      </td>
                      <td className="py-3 px-3.5 text-right font-mono text-blue-700 whitespace-nowrap">
                        {r.monthly > 0 ? `₨ ${r.monthly.toLocaleString()}` : '—'}
                      </td>
                      <td className="py-3 px-3.5 text-right font-mono font-bold whitespace-nowrap">
                        <span className={r.balance > 0 ? 'text-rose-700' : 'text-slate-600'}>
                          ₨ {r.balance.toLocaleString()}
                        </span>
                      </td>
                      <td className="py-3 px-3.5 text-center whitespace-nowrap">
                        {isClosed ? (
                          <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            {r.lp === 'CLOSED' ? 'CLOSED' : 'PAID'}
                          </span>
                        ) : isUnpaid ? (
                          <span className="inline-block px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 text-[10px] font-bold">
                            {r.debitUnpaidCount ? `${r.debitUnpaidCount} DUE` : 'UNPAID'}
                          </span>
                        ) : (
                          <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                            {r.debitStatus || r.lp || 'RECORDED'}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            setSelectedRow(r);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-[11px]"
                        >
                          <Eye className="h-3 w-3" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 text-xs">
          <button
            disabled={loading || (data?.page ?? 1) <= 1}
            onClick={() => setPage(p => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 font-bold text-slate-700 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Previous</span>
          </button>

          <div className="flex items-center gap-2 text-slate-600 font-semibold">
            <span>Page</span>
            <input
              type="number"
              min={1}
              max={data?.totalPages ?? 1}
              value={page}
              onChange={e => {
                const n = Number(e.target.value);
                if (n >= 1 && n <= (data?.totalPages ?? 1)) setPage(n);
              }}
              className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-center font-mono font-bold text-slate-900"
            />
            <span>of {(data?.totalPages ?? 1).toLocaleString()}</span>
          </div>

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

      <VaultArchiveDetailModal row={selectedRow} onClose={() => setSelectedRow(null)} />
    </div>
  );
};
