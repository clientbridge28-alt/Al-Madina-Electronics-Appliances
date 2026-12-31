import React from 'react';
import { X, Phone, MapPin, ShieldCheck, Calendar, FileText, Hash, User } from 'lucide-react';
import { DwrVaultCustomerRow } from '../../services/dwrFullDumpSummary';

interface VaultArchiveDetailModalProps {
  row: DwrVaultCustomerRow | null;
  onClose: () => void;
}

const fmtPkr = (n?: number) => {
  const val = Number(n || 0);
  return val > 0 ? `₨ ${val.toLocaleString()}` : '₨ 0';
};

export const VaultArchiveDetailModal: React.FC<VaultArchiveDetailModalProps> = ({ row, onClose }) => {
  if (!row) return null;

  const isClosed = (row.lp || '').toUpperCase() === 'CLOSED' || (row.debitStatus || '').toUpperCase() === 'PAID';
  const hasUnpaid = (row.debitUnpaidCount || 0) > 0 || (row.debitStatus || '').toUpperCase() === 'UNPAID';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="w-full max-w-3xl rounded-2xl bg-white shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 bg-slate-900 text-white shrink-0">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-black px-2.5 py-0.5 rounded-lg bg-blue-600 text-white">
                A/C #{row.acno || '—'}
              </span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-slate-800 text-slate-200">
                {row.source}
              </span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-slate-800 text-slate-200">
                Branch {row.brCode || 1}
              </span>
              {isClosed && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-emerald-600 text-white">
                  {row.lp === 'CLOSED' ? 'CLOSED' : 'PAID'}
                </span>
              )}
              {!isClosed && hasUnpaid && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-rose-600 text-white">
                  UNPAID ({row.debitUnpaidCount || 0} mo)
                </span>
              )}
            </div>
            <h3 className="text-lg font-black mt-2 tracking-tight">{row.cname || 'Unnamed Account'}</h3>
            {row.cfname && (
              <p className="text-xs text-slate-300 mt-0.5">S/O, D/O: {row.cfname}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            aria-label="Close account details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs">
          {/* Financial Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] font-bold uppercase text-slate-500">Contract Total</span>
              <p className="text-base font-black font-mono text-slate-900 mt-0.5">{fmtPkr(row.total)}</p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
              <span className="text-[10px] font-bold uppercase text-emerald-700">Advance Paid</span>
              <p className="text-base font-black font-mono text-emerald-800 mt-0.5">{fmtPkr(row.advance)}</p>
            </div>
            <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200">
              <span className="text-[10px] font-bold uppercase text-blue-700">Monthly Installment</span>
              <p className="text-base font-black font-mono text-blue-800 mt-0.5">{fmtPkr(row.monthly)}</p>
              {row.noOfMonth > 0 && (
                <p className="text-[10px] text-blue-600 mt-0.5">{row.noOfMonth} months</p>
              )}
            </div>
            <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200">
              <span className="text-[10px] font-bold uppercase text-rose-700">Latest Balance</span>
              <p className="text-base font-black font-mono text-rose-800 mt-0.5">{fmtPkr(row.balance)}</p>
            </div>
          </div>

          {/* DEBIT Ledger Summary */}
          {row.debitStatus && (
            <div className="p-3.5 rounded-xl bg-slate-900 text-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-blue-400 shrink-0" />
                <span className="font-bold">DEBIT Ledger History:</span>
                <span className="font-mono text-emerald-400 font-bold">{row.debitPaidCount || 0} Paid</span>
                <span className="text-slate-500">•</span>
                <span className="font-mono text-rose-400 font-bold">{row.debitUnpaidCount || 0} Unpaid</span>
                <span className="text-slate-500">•</span>
                <span className="font-mono text-slate-300">{row.debitTotalMonths || 0} Total Months</span>
              </div>
              {row.debitLastDueDate && (
                <span className="text-[11px] font-mono text-slate-300">
                  Last Due: {row.debitLastDueDate}
                </span>
              )}
            </div>
          )}

          {/* Customer Contact & Address */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 space-y-2.5">
              <h4 className="font-bold text-slate-800 flex items-center gap-1.5 text-xs uppercase tracking-wider">
                <User className="h-3.5 w-3.5 text-blue-600" /> Customer Information
              </h4>
              <div className="space-y-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Mobile:</span>
                  <span className="font-mono font-bold text-slate-900 flex items-center gap-1">
                    <Phone className="h-3 w-3 text-slate-400" />
                    {row.cmobile || '—'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">CNIC:</span>
                  <span className="font-mono font-semibold text-slate-800">{row.cnewnic || '—'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Sector / Area:</span>
                  <span className="font-semibold text-indigo-700">{row.sector || '—'}</span>
                </div>
                <div className="flex items-start justify-between gap-2 pt-1 border-t border-slate-100">
                  <span className="text-slate-500 shrink-0 flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-slate-400" /> Address:
                  </span>
                  <span className="text-right text-slate-800">{row.cresadd || '—'}</span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 space-y-2.5">
              <h4 className="font-bold text-slate-800 flex items-center gap-1.5 text-xs uppercase tracking-wider">
                <Hash className="h-3.5 w-3.5 text-emerald-600" /> Item &amp; Contract Details
              </h4>
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-slate-500 shrink-0">Product:</span>
                  <span className="font-bold text-slate-900 text-right">{row.item || '—'}</span>
                </div>
                {(row.brand || row.catname || row.model) && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Category / Brand:</span>
                    <span className="text-slate-800 text-right">
                      {[row.catname, row.brand, row.model].filter(Boolean).join(' • ')}
                    </span>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-slate-400" /> Date / Due:
                  </span>
                  <span className="font-mono text-slate-800">
                    {row.date1 || '—'}{row.duedate && row.duedate !== row.date1 ? ` → ${row.duedate}` : ''}
                  </span>
                </div>
                {(row.engno || row.chno || row.regno) && (
                  <div className="pt-1 border-t border-slate-100 space-y-1 font-mono text-[11px]">
                    {row.engno && <div className="flex justify-between"><span className="text-slate-500">Engine #:</span><span className="font-bold text-slate-900">{row.engno}</span></div>}
                    {row.chno && <div className="flex justify-between"><span className="text-slate-500">Chassis #:</span><span className="font-bold text-slate-900">{row.chno}</span></div>}
                    {row.regno && <div className="flex justify-between"><span className="text-slate-500">Reg #:</span><span className="font-bold text-slate-900">{row.regno}</span></div>}
                  </div>
                )}
                <div className="flex justify-between gap-2 pt-1 border-t border-slate-100">
                  <span className="text-slate-500">Operator / Ref:</span>
                  <span className="text-slate-700 text-right">
                    {[row.userName, row.refName].filter(Boolean).join(' • ') || '—'}
                  </span>
                </div>
                {row.oldAcc && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Old A/C #:</span>
                    <span className="font-mono font-bold text-amber-700">{row.oldAcc}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Guarantors */}
          {(row.g1Name || row.g2Name) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {row.g1Name && (
                <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200 space-y-1">
                  <h4 className="font-bold text-amber-900 flex items-center gap-1.5 text-[11px] uppercase">
                    <ShieldCheck className="h-3.5 w-3.5 text-amber-700" /> Guarantor 1
                  </h4>
                  <p className="font-bold text-slate-900">{row.g1Name}{row.g1Fname ? ` S/O ${row.g1Fname}` : ''}</p>
                  {row.g1Phone && <p className="font-mono text-slate-700">Phone: {row.g1Phone}</p>}
                  {row.g1Cnic && <p className="font-mono text-slate-700">CNIC: {row.g1Cnic}</p>}
                  {row.g1Address && <p className="text-slate-600">{row.g1Address}</p>}
                </div>
              )}
              {row.g2Name && (
                <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200 space-y-1">
                  <h4 className="font-bold text-amber-900 flex items-center gap-1.5 text-[11px] uppercase">
                    <ShieldCheck className="h-3.5 w-3.5 text-amber-700" /> Guarantor 2
                  </h4>
                  <p className="font-bold text-slate-900">{row.g2Name}</p>
                  {row.g2Phone && <p className="font-mono text-slate-700">Phone: {row.g2Phone}</p>}
                  {row.g2Cnic && <p className="font-mono text-slate-700">CNIC: {row.g2Cnic}</p>}
                </div>
              )}
            </div>
          )}

          {row.commitment && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] font-bold uppercase text-slate-500">Remarks / Commitment</span>
              <p className="text-slate-800 mt-0.5">{row.commitment}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
