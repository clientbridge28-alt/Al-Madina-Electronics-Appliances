import React, { useState, useEffect, useRef } from 'react';
import {
  Download, Search, CheckCircle2, AlertTriangle, Database,
  FileSpreadsheet, Globe, ShieldCheck, Upload, ArrowUpRight, FileCode2, Users, RefreshCw
} from 'lucide-react';
import {
  getAuditLogs, exportDatabaseJSON, getDatabaseSnapshot,
  getBackupRecords, addBackupRecord, logAuditAction, subscribeToDatabase,
  getOracleMigrationSnapshot, ingestOracleDumpMigration,
  runComprehensiveErpAuditCheck, syncPendingDwrDataToCloud, type ErpAuditReport
} from '../../services/storage';
import {
  PROVIDED_DWR_COMPLETE_DUMP,
  parseOracleDumpContent,
  type ParsedOracleDump
} from '../../services/oracleDumpMigration';
import {
  computeCanonicalSnapshotChecksum,
  exportCollectionToCSV,
  exportFullWorkbookBackup,
  exportDwrMigrationWorkbook,
} from '../../services/excelService';
import { pushBackupToWordPress } from '../../services/wordpressService';
import { ORG_ID, type BackupRecord } from '../../types/rbac';
import { useAuth } from '../../context/AuthContext';

interface AuditBackupViewProps {
  onNavigate?: (module: string) => void;
}

export const AuditBackupView: React.FC<AuditBackupViewProps> = ({ onNavigate }) => {
  const { staffUser, isOwner } = useAuth();
  const [dbTick, setDbTick] = useState(0);
  useEffect(() => subscribeToDatabase(() => setDbTick(t => t + 1)), []);

  const logs = getAuditLogs();
  const backups = getBackupRecords();
  const migrationSnapshot = getOracleMigrationSnapshot();

  const [searchQuery, setSearchQuery] = useState('');
  const [scheduleType, setScheduleType] = useState<BackupRecord['type']>('Manual');
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Comprehensive ERP Audit & Balance Check state
  const [auditReport, setAuditReport] = useState<ErpAuditReport>(() => runComprehensiveErpAuditCheck());
  useEffect(() => {
    setAuditReport(runComprehensiveErpAuditCheck());
  }, [dbTick]);

  // Oracle Dump (.dmp) Migration Utility state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [rawDumpInput, setRawDumpInput] = useState('');
  const [selectedFileName, setSelectedFileName] = useState('');
  const [pendingPreview, setPendingPreview] = useState<ParsedOracleDump | null>(null);
  const [migrationTab, setMigrationTab] = useState<'dwrRecords' | 'modules' | 'tables' | 'sequences' | 'activities'>('dwrRecords');
  const [dwrSearch, setDwrSearch] = useState('');
  const [dwrRecordFilter, setDwrRecordFilter] = useState<'all' | 'forms' | 'slips' | 'debits'>('all');

  const handleFullExcelBackup = async () => {
    setBusy(true);
    try {
      const snapshot = getDatabaseSnapshot();
      const result = await exportFullWorkbookBackup(snapshot, 'AlMadina_ERP_FullBackup');
      const rec: BackupRecord = {
        id: `BKP-XLSX-${Date.now()}`,
        orgId: ORG_ID,
        type: scheduleType,
        format: 'XLSX',
        recordCount: result.recordCount,
        checksum: result.checksum,
        status: 'Success',
        createdAt: new Date().toISOString(),
        createdBy: staffUser?.email || staffUser?.name || 'Owner',
        notes: `${scheduleType} multi-sheet workbook (${result.fileName})`,
      };
      addBackupRecord(rec);
      logAuditAction('Backup', 'Full Excel Workbook Export', `Exported ${result.recordCount} records (${result.fileName}), SHA-256: ${result.checksum.slice(0, 12)}...`);
      setStatusMsg({
        type: 'success',
        text: `Full multi-sheet Excel backup exported (${result.recordCount} records, SHA-256: ${result.checksum.slice(0, 16)}...).`,
      });
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err?.message || 'Excel backup export failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadJsonSnapshot = async () => {
    try {
      const snapshot = getDatabaseSnapshot();
      const dataStr = exportDatabaseJSON();
      const checksum = await computeCanonicalSnapshotChecksum(snapshot);
      const recordCount = Object.values(snapshot).reduce<number>(
        (s, v) => s + (Array.isArray(v) ? v.length : 0),
        0
      );
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      link.href = url;
      link.download = `AlMadina_ERP_Backup_${timestamp}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      addBackupRecord({
        id: `BKP-JSON-${Date.now()}`,
        orgId: ORG_ID,
        type: scheduleType,
        format: 'JSON',
        recordCount,
        checksum,
        status: 'Success',
        createdAt: new Date().toISOString(),
        createdBy: staffUser?.email || staffUser?.name || 'Owner',
        notes: `${scheduleType} JSON snapshot`,
      });
      logAuditAction('Backup', 'JSON Snapshot Export', `Exported JSON snapshot (${recordCount} records)`);
      setStatusMsg({ type: 'success', text: `JSON snapshot exported (${recordCount} records, SHA-256: ${checksum.slice(0, 16)}...).` });
    } catch {
      setStatusMsg({ type: 'error', text: 'Failed to generate JSON snapshot.' });
    }
  };

  const handleCsvArchive = () => {
    const snap = getDatabaseSnapshot();
    exportCollectionToCSV(snap.sales || [], 'Archive_Sales');
    exportCollectionToCSV(snap.products || [], 'Archive_Inventory');
    exportCollectionToCSV(snap.vouchers || [], 'Archive_Vouchers');
    setStatusMsg({ type: 'success', text: 'CSV archives exported for Sales, Inventory, and Vouchers.' });
  };

  const handleWordPressSecondaryBackup = async () => {
    setBusy(true);
    try {
      const snapshot = getDatabaseSnapshot();
      const checksum = await computeCanonicalSnapshotChecksum(snapshot);
      const recordCount = Object.values(snapshot).reduce<number>(
        (s, v) => s + (Array.isArray(v) ? v.length : 0),
        0
      );
      const backupId = `BKP-WP-${Date.now()}`;
      const res = await pushBackupToWordPress({
        backupId,
        checksum,
        recordCount,
        summary: {
          showroomName: snapshot.settings?.showroomName,
          customers: snapshot.customers?.length || 0,
          products: snapshot.products?.length || 0,
          sales: snapshot.sales?.length || 0,
          installments: snapshot.installments?.length || 0,
          vouchers: snapshot.vouchers?.length || 0,
        },
      });
      addBackupRecord({
        id: backupId,
        orgId: ORG_ID,
        type: scheduleType,
        format: 'WordPressMirror',
        recordCount,
        checksum,
        wpStatus: res.success ? 'Archived' : 'Failed',
        wpRef: res.wpRef,
        status: res.success ? 'Success' : 'Failed',
        createdAt: new Date().toISOString(),
        createdBy: staffUser?.email || 'Owner',
        notes: res.message || (res.success ? `Mirrored to WordPress (${res.wpRef})` : 'WordPress mirror failed'),
      });
      if (res.success) {
        setStatusMsg({ type: 'success', text: `Secondary backup mirrored to WordPress (${res.wpRef}).` });
      } else {
        setStatusMsg({ type: 'error', text: `WordPress backup failed: ${res.message || 'Configure WP_SITE_URL and WP credentials in Settings / Server Env.'}` });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleOracleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const buffer = await file.arrayBuffer();
      const parsed = parseOracleDumpContent(buffer);
      setSelectedFileName(file.name);
      setPendingPreview(parsed);
      const ingested = ingestOracleDumpMigration(parsed, {
        sourceName: file.name,
        persistRemote: true,
        logMigrationAudit: true,
      });
      setStatusMsg({
        type: 'success',
        text: `Oracle dump "${file.name}" parsed & ingested: ${ingested.counts.sequences} sequences, ${ingested.counts.operators} operators, ${ingested.counts.activities} AL_ACTIVITY rows, and ${ingested.counts.sales + ingested.counts.dealers + ingested.counts.items + ingested.counts.purchaseReturns + ingested.counts.installments} SQL records.`,
      });
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err?.message || 'Could not parse Oracle .dmp file.' });
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleIngestProvidedDwrDump = () => {
    setBusy(true);
    try {
      const parsed = parseOracleDumpContent(PROVIDED_DWR_COMPLETE_DUMP);
      setSelectedFileName('wr_backup_final_02122026.dmp');
      setPendingPreview(parsed);
      const ingested = ingestOracleDumpMigration(parsed, {
        sourceName: 'wr_backup_final_02122026.dmp',
        persistRemote: true,
        logMigrationAudit: true,
      });
      const report = runComprehensiveErpAuditCheck();
      setAuditReport(report);
      setStatusMsg({
        type: report.overallStatus === 'PASS' ? 'success' : 'error',
        text: `Ingested DWR backup (${ingested.metadata.exportedAt}): ${ingested.counts.activities} AL_ACTIVITY rows, ${ingested.counts.auditTables || 0} tracked tables, ${ingested.counts.forms || 0} FORM accounts, ${ingested.counts.recoverySlips || 0} SLIP_DTL slips & ${ingested.counts.debits || 0} DEBIT rows. Audit: ${report.overallStatus} (${report.scorePercent}%).`,
      });
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err?.message || 'Failed to ingest DWR backup dump.' });
    } finally {
      setBusy(false);
    }
  };

  const handleRunComprehensiveAudit = (syncOracleFirst: boolean) => {
    setBusy(true);
    try {
      if (syncOracleFirst) {
        const parsed = parseOracleDumpContent(PROVIDED_DWR_COMPLETE_DUMP);
        setSelectedFileName('wr_backup_final_02122026.dmp');
        setPendingPreview(parsed);
        ingestOracleDumpMigration(parsed, {
          sourceName: 'wr_backup_final_02122026.dmp',
          persistRemote: true,
          logMigrationAudit: true,
        });
      }
      const report = runComprehensiveErpAuditCheck();
      setAuditReport(report);
      logAuditAction(
        'Audit',
        syncOracleFirst ? 'DWR Migration & Comprehensive Balance Audit' : 'Comprehensive Cross-Module Audit Check',
        `Status: ${report.overallStatus} (${report.scorePercent}%). Inventory: ${report.inventory.matchedCount}/${report.inventory.productsChecked}, Purchases/Returns: ${report.purchases.matchedCount}/${report.purchases.purchaseInvoicesChecked + report.purchases.purchaseReturnsChecked}, Dealers: ${report.dealerLedgers.matchedCount}/${report.dealerLedgers.dealersChecked}, Customers: ${report.customerLedgers.matchedCount}/${report.customerLedgers.customersChecked}, Discrepancies: ${report.discrepancies.length}.`
      );
      setStatusMsg({
        type: report.overallStatus === 'PASS' ? 'success' : 'error',
        text:
          report.overallStatus === 'PASS'
            ? `Audit PASS (${report.scorePercent}% matched): Inventory, Purchases, Dealer Ledgers, Trial Balance & Oracle DWR records (${report.oracleMigration.sequencesVerified} sequences, ${report.oracleMigration.activitiesInAuditLog} AL_ACTIVITY rows) reconciled with 0 discrepancies.`
            : `Audit detected ${report.discrepancies.length} discrepancy(ies). Review details below.`,
      });
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err?.message || 'Audit check failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleParseAndIngestPastedText = () => {
    if (!rawDumpInput.trim()) {
      setStatusMsg({ type: 'error', text: 'Paste Oracle .dmp or SQL export content first.' });
      return;
    }
    setBusy(true);
    try {
      const parsed = parseOracleDumpContent(rawDumpInput);
      setPendingPreview(parsed);
      const ingested = ingestOracleDumpMigration(parsed, {
        sourceName: selectedFileName || 'Pasted Oracle Dump',
        persistRemote: true,
        logMigrationAudit: true,
      });
      const report = runComprehensiveErpAuditCheck();
      setAuditReport(report);
      setStatusMsg({
        type: report.overallStatus === 'PASS' ? 'success' : 'error',
        text: `Parsed & ingested pasted Oracle dump (${ingested.metadata.schema}): ${ingested.counts.sequences} sequences, ${ingested.counts.operators} operators, ${ingested.counts.activities} AL_ACTIVITY records. Audit: ${report.overallStatus}.`,
      });
      setShowPasteBox(false);
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err?.message || 'Could not parse pasted dump content.' });
    } finally {
      setBusy(false);
    }
  };

  const handleExportDwrExcel = () => {
    const snap = activeMigration;
    if (!snap) {
      setStatusMsg({ type: 'error', text: 'Ingest or load the DWR Oracle dump first before exporting.' });
      return;
    }
    const file = exportDwrMigrationWorkbook(snap);
    logAuditAction('Backup', 'Export DWR Migration Workbook', `Exported DWR Oracle records workbook (${file})`);
    setStatusMsg({
      type: 'success',
      text: `All DWR client records exported cleanly to Excel (${file}).`,
    });
  };

  const handleSyncDwrCloud = async () => {
    setBusy(true);
    try {
      const res = await syncPendingDwrDataToCloud();
      setStatusMsg({ type: res.synced ? 'success' : 'info', text: res.message });
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err?.message || 'Could not sync DWR records to cloud.' });
    } finally {
      setBusy(false);
    }
  };

  const filteredLogs = logs.filter(l =>
    l.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    l.module.toLowerCase().includes(searchQuery.toLowerCase()) ||
    l.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
    l.details.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeMigration = migrationSnapshot;
  const activeSequences = pendingPreview?.sequences || activeMigration?.sequences || [];
  const activeOperators = pendingPreview?.operators || activeMigration?.operators || [];
  const activeModules = pendingPreview?.moduleCatalog || activeMigration?.moduleCatalog || [];
  const activeActivities = pendingPreview?.activities || activeMigration?.activities || [];
  const activeAuditTables = pendingPreview?.auditTables || activeMigration?.auditTables || [];
  const activeAlChanges = pendingPreview?.alChanges || activeMigration?.alChanges || {
    forms: [],
    debits: [],
    recoverySlips: [],
    rawChangeCount: 0,
  };

  const dwrQuery = dwrSearch.trim().toLowerCase();
  const filteredForms = activeAlChanges.forms.filter(f =>
    !dwrQuery ||
    f.acno.toLowerCase().includes(dwrQuery) ||
    f.cname.toLowerCase().includes(dwrQuery) ||
    f.cmobile.toLowerCase().includes(dwrQuery) ||
    f.mixItem.toLowerCase().includes(dwrQuery) ||
    f.sector.toLowerCase().includes(dwrQuery) ||
    f.refName.toLowerCase().includes(dwrQuery) ||
    (f.commitment || '').toLowerCase().includes(dwrQuery)
  );
  const filteredSlips = activeAlChanges.recoverySlips.filter(s =>
    !dwrQuery ||
    s.acno.toLowerCase().includes(dwrQuery) ||
    s.cname.toLowerCase().includes(dwrQuery) ||
    s.slip.toLowerCase().includes(dwrQuery) ||
    s.srno.toLowerCase().includes(dwrQuery) ||
    s.refRcv.toLowerCase().includes(dwrQuery) ||
    s.remarks.toLowerCase().includes(dwrQuery) ||
    s.address.toLowerCase().includes(dwrQuery)
  );
  const filteredDebits = activeAlChanges.debits.filter(d =>
    !dwrQuery ||
    d.acno.toLowerCase().includes(dwrQuery) ||
    d.dudate.toLowerCase().includes(dwrQuery) ||
    d.action.toLowerCase().includes(dwrQuery)
  );
  const filteredAuditTables = activeAuditTables.filter(t =>
    !dwrQuery ||
    t.tableName.toLowerCase().includes(dwrQuery) ||
    t.status.toLowerCase().includes(dwrQuery)
  );
  const filteredActivities = activeActivities.filter(act =>
    !dwrQuery ||
    act.userName.toLowerCase().includes(dwrQuery) ||
    act.formPath.toLowerCase().includes(dwrQuery) ||
    act.action.toLowerCase().includes(dwrQuery) ||
    act.requestId.toLowerCase().includes(dwrQuery)
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-black text-slate-900 tracking-tight">
          Enterprise Security, Audit Trail & Cloud Vault
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Multi-sheet Excel backups (.xlsx), Oracle .dmp data migration, SHA-256 verification &amp; immutable audit trail
        </p>
      </div>

      {statusMsg && (
        <div className={`p-4 rounded-2xl flex items-center gap-3 text-xs font-bold ${
          statusMsg.type === 'success'
            ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
            : statusMsg.type === 'error'
            ? 'bg-rose-50 text-rose-900 border border-rose-200'
            : 'bg-blue-50 text-blue-900 border border-blue-200'
        }`}>
          {statusMsg.type === 'success' ? <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" /> : <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Enterprise Backup Vault */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 p-6 text-white shadow-xl space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-700/60 pb-5">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-blue-600/30 text-blue-400 border border-blue-500/30 flex items-center justify-center">
              <Database className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-wide uppercase">
                Enterprise Cloud Vault & Backup
              </h3>
              <p className="text-xs text-slate-400">SHA-256 integrity-verified exports across all showroom ledgers</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={scheduleType}
              onChange={e => setScheduleType(e.target.value as any)}
              className="rounded-xl border border-slate-600 bg-slate-800 px-3 py-2 text-xs font-semibold text-white"
            >
              <option value="Manual">Manual Backup</option>
              <option value="ScheduledDaily">Daily Schedule Tag</option>
              <option value="ScheduledWeekly">Weekly Schedule Tag</option>
              <option value="ScheduledMonthly">Monthly Schedule Tag</option>
            </select>

            <button
              disabled={busy}
              onClick={handleFullExcelBackup}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white shadow-md transition whitespace-nowrap disabled:opacity-50"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>Full Excel Workbook (.xlsx)</span>
            </button>

            <button
              disabled={busy}
              onClick={handleDownloadJsonSnapshot}
              className="flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 px-4 py-2.5 text-xs font-bold text-white transition whitespace-nowrap disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              <span>JSON Snapshot</span>
            </button>

            <button
              onClick={handleCsvArchive}
              className="flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800 hover:bg-slate-700 px-3.5 py-2.5 text-xs font-bold text-slate-200 transition whitespace-nowrap"
            >
              <span>CSV Archive</span>
            </button>

            <button
              disabled={busy}
              onClick={handleWordPressSecondaryBackup}
              className="flex items-center gap-1.5 rounded-xl border border-purple-500/50 bg-purple-900/40 hover:bg-purple-800/60 px-3.5 py-2.5 text-xs font-bold text-purple-200 transition whitespace-nowrap disabled:opacity-50"
            >
              <Globe className="h-4 w-4" />
              <span>Mirror to WordPress</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50 space-y-1">
            <span className="font-bold text-blue-400 uppercase tracking-wider text-[10px] block">Cloud Persistence</span>
            <p className="text-slate-300 font-medium">Google Cloud Firestore Database</p>
            <p className="text-[11px] text-slate-400">All customer ledgers, invoices &amp; inventory synchronized</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50 space-y-1">
            <span className="font-bold text-emerald-400 uppercase tracking-wider text-[10px] block">Last Backup Status</span>
            <p className="text-slate-200 font-semibold">
              {backups[0]
                ? `${backups[0].status} • ${backups[0].format} (${backups[0].recordCount} records)`
                : 'No backups recorded yet'}
            </p>
            <p className="text-[11px] text-slate-400 font-mono truncate">
              {backups[0]
                ? `${backups[0].createdAt?.slice(0, 19).replace('T', ' ')} • SHA-256 ${backups[0].checksum?.slice(0, 12)}...`
                : isOwner
                ? 'Run Excel/JSON backup above or restore in Super Admin'
                : 'Restricted to Showroom Owner'}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50 space-y-1">
            <span className="font-bold text-purple-400 uppercase tracking-wider text-[10px] block">Backup Ledger</span>
            <p className="text-slate-300 font-medium">{backups.length} Recorded Snapshots</p>
            <p className="text-[11px] text-slate-400">{logs.length} Immutable Audit Trail entries</p>
          </div>
        </div>
      </div>

      {/* Comprehensive Cross-Module Audit & Balance Reconciliation */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${
              auditReport.overallStatus === 'PASS'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-rose-50 text-rose-700 border-rose-200'
            }`}>
              {auditReport.overallStatus === 'PASS' ? <CheckCircle2 className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="text-sm font-bold text-slate-900">
                  Comprehensive Inventory, Purchases &amp; Dealer Ledger Audit Check
                </h3>
                <span className={`px-2 py-0.5 rounded font-bold text-[10px] uppercase tracking-wider tabular-nums ${
                  auditReport.overallStatus === 'PASS'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}>
                  {auditReport.overallStatus === 'PASS'
                    ? `100% MATCHED (${auditReport.scorePercent}%)`
                    : `${auditReport.discrepancies.length} DISCREPANCY`}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                Last verified {auditReport.checkedAt.slice(0, 19).replace('T', ' ')} UTC • Cross-checks Stock Ledgers, Purchase &amp; Return Balances, Dealer/Customer Ledgers, Trial Balance &amp; Oracle DWR Migration
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleRunComprehensiveAudit(false)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 transition whitespace-nowrap disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Run Audit Check</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleRunComprehensiveAudit(true)}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white transition whitespace-nowrap disabled:opacity-50"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Ingest DWR Dump &amp; Verify 100%</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 bg-slate-50/40 text-xs">
          <div className="p-4 space-y-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Inventory Stock</span>
            <p className="text-sm font-bold text-slate-900 tabular-nums">
              {auditReport.inventory.matchedCount} / {auditReport.inventory.productsChecked} Reconciled
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {auditReport.inventory.totalUnits.toLocaleString()} units • Rs {auditReport.inventory.totalStockValue.toLocaleString()}
            </p>
          </div>
          <div className="p-4 space-y-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Purchases &amp; Returns</span>
            <p className="text-sm font-bold text-slate-900 tabular-nums">
              {auditReport.purchases.matchedCount} / {auditReport.purchases.purchaseInvoicesChecked + auditReport.purchases.purchaseReturnsChecked} Verified
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              Pur Rs {auditReport.purchases.totalPurchasesValue.toLocaleString()} • Ret Rs {auditReport.purchases.totalReturnsValue.toLocaleString()}
            </p>
          </div>
          <div className="p-4 space-y-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Dealer Ledgers</span>
            <p className="text-sm font-bold text-slate-900 tabular-nums">
              {auditReport.dealerLedgers.matchedCount} / {auditReport.dealerLedgers.dealersChecked} Matched
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              Payable: Rs {auditReport.dealerLedgers.totalPayables.toLocaleString()}
            </p>
          </div>
          <div className="p-4 space-y-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Customer &amp; Trial Balance</span>
            <p className="text-sm font-bold text-slate-900 tabular-nums">
              {auditReport.customerLedgers.matchedCount} / {auditReport.customerLedgers.customersChecked} Cust • {auditReport.accounting.trialBalanceMatched ? 'Dr=Cr OK' : 'Mismatch'}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {auditReport.accounting.balancedVouchersCount}/{auditReport.accounting.vouchersChecked} vouchers • Dr Rs {auditReport.accounting.trialBalanceDebits.toLocaleString()}
            </p>
          </div>
          <div className="p-4 space-y-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Oracle DWR Parity</span>
            <p className="text-sm font-bold text-emerald-700 tabular-nums">
              {auditReport.oracleMigration.loaded ? `${auditReport.oracleMigration.schema} Active` : 'Pending Sync'}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {auditReport.oracleMigration.sequencesVerified} seq • {auditReport.oracleMigration.operatorsVerified} ops • {auditReport.oracleMigration.activitiesInAuditLog} logs
            </p>
          </div>
        </div>

        {auditReport.discrepancies.length > 0 ? (
          <div className="overflow-x-auto border-t border-rose-100 bg-rose-50/30">
            <table className="w-full text-left text-xs">
              <thead className="bg-rose-50 border-b border-rose-200 text-rose-800 font-bold uppercase text-[10px]">
                <tr>
                  <th className="py-2 px-4">Area</th>
                  <th className="py-2 px-4">Record</th>
                  <th className="py-2 px-4 text-right">Expected</th>
                  <th className="py-2 px-4 text-right">Actual</th>
                  <th className="py-2 px-4">Finding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rose-100">
                {auditReport.discrepancies.map((d, idx) => (
                  <tr key={`${d.recordId}-${idx}`}>
                    <td className="py-2 px-4 font-bold text-rose-900 whitespace-nowrap">{d.area}</td>
                    <td className="py-2 px-4 font-mono text-[11px] text-slate-800 whitespace-nowrap">{d.label}</td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-700">{String(d.expected)}</td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums text-rose-800 font-semibold">{String(d.actual)}</td>
                    <td className="py-2 px-4 text-slate-700">{d.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-5 py-2.5 border-t border-emerald-100 bg-emerald-50/40 flex items-center justify-between text-xs text-emerald-900">
            <span className="font-semibold flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              All active ERP balances, stock ledgers, dealer accounts, and migrated Oracle DWR records match with 0 discrepancies.
            </span>
            <span className="font-mono text-[11px] text-emerald-700 tabular-nums">
              {auditReport.oracleMigration.modulesReady} legacy modules mapped
            </span>
          </div>
        )}
      </div>

      {/* Oracle Dump (.dmp) Automated Data Migration Utility */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center justify-center shrink-0">
              <FileCode2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Oracle Dump (.dmp) Migration Utility (Legacy DWR / Backcat)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Parses Oracle EXPORT:V11.02.00 dumps (<span className="font-mono">AL_ACTIVITY</span>, sequences, <span className="font-mono">purchase_return</span>, <span className="font-mono">cash_sale</span>, <span className="font-mono">dealers</span>, <span className="font-mono">installment_form</span>) into live ERP storage.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".dmp,.sql,.txt"
              onChange={handleOracleFileSelected}
              className="hidden"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-bold text-white transition whitespace-nowrap disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Upload &amp; Ingest .dmp / .sql</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleIngestProvidedDwrDump}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 px-3.5 py-2 text-xs font-bold text-emerald-800 transition whitespace-nowrap disabled:opacity-50"
            >
              <Database className="h-3.5 w-3.5" />
              <span>Re-Ingest wr_backup_final_02122026.dmp</span>
            </button>
            <button
              type="button"
              onClick={handleExportDwrExcel}
              disabled={!activeMigration || busy}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white transition whitespace-nowrap disabled:opacity-50"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>Export DWR (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={handleSyncDwrCloud}
              disabled={busy}
              className="rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 px-3 py-2 text-xs font-bold text-blue-800 transition whitespace-nowrap disabled:opacity-50"
            >
              Sync DWR Cloud
            </button>
            <button
              type="button"
              onClick={() => setShowPasteBox(v => !v)}
              className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 transition whitespace-nowrap"
            >
              {showPasteBox ? 'Hide Paste Box' : 'Paste Raw Dump'}
            </button>
          </div>
        </div>

        {showPasteBox && (
          <div className="p-4 bg-slate-50 border-b border-slate-200 space-y-3">
            <textarea
              value={rawDumpInput}
              onChange={e => setRawDumpInput(e.target.value)}
              rows={5}
              placeholder="Paste Oracle EXPORT:V11.02.00 dump or SQL INSERT statements here..."
              className="w-full rounded-xl border border-slate-300 bg-white p-3 font-mono text-[11px] text-slate-800 focus:outline-none focus:border-indigo-600"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleParseAndIngestPastedText}
                disabled={busy}
                className="rounded-xl bg-slate-900 hover:bg-slate-800 px-4 py-2 text-xs font-bold text-white whitespace-nowrap disabled:opacity-50"
              >
                Parse &amp; Ingest Pasted Data
              </button>
            </div>
          </div>
        )}

        {/* Active Migration Summary KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100 border-b border-slate-100 bg-slate-50/40 text-xs">
          <div className="p-4">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Schema &amp; Export</span>
            <p className="text-sm font-bold text-slate-900 mt-1 tabular-nums">
              {activeMigration ? `${activeMigration.metadata.schema} • ${activeMigration.metadata.exportVersion}` : 'Pending Hydration'}
            </p>
            <p className="text-[11px] text-slate-500 font-mono truncate mt-0.5">
              {activeMigration?.metadata.exportedAt || 'Wed Dec 2 19:44:42 2026'}
            </p>
          </div>
          <div className="p-4">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Sequences Synced</span>
            <p className="text-sm font-bold text-slate-900 mt-1 tabular-nums">
              {activeSequences.length} Oracle Sequences
            </p>
            <p className="text-[11px] text-slate-500 font-mono mt-0.5 tabular-nums">
              SALE_OUT_SEQ #{activeSequences.find(s => s.name === 'SALE_OUT_SEQ')?.startWith?.toLocaleString() || '64,075'}
            </p>
          </div>
          <div className="p-4">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Legacy Operators</span>
            <p className="text-sm font-bold text-slate-900 mt-1 tabular-nums">
              {activeOperators.length} DWR Staff Accounts
            </p>
            <p className="text-[11px] text-slate-500 truncate mt-0.5">
              {activeOperators.map(o => o.userName).join(', ') || 'ADMIN-1, NAQASH, WR LEDGER'}
            </p>
          </div>
          <div className="p-4">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Ingested Records</span>
            <p className="text-sm font-bold text-emerald-700 mt-1 tabular-nums">
              {activeActivities.length} Activity • {activeAlChanges.rawChangeCount} XML Rows
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              {activeAlChanges.forms.length} Forms • {activeAlChanges.recoverySlips.length} Slips • {activeAuditTables.length} Tables
            </p>
          </div>
        </div>

        {/* Sub-navigation Tabs & Unified DWR Search */}
        <div className="px-4 pt-3 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-4 overflow-x-auto">
            <button
              type="button"
              onClick={() => setMigrationTab('dwrRecords')}
              className={`pb-2.5 font-bold border-b-2 transition whitespace-nowrap ${
                migrationTab === 'dwrRecords' ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              DWR Client Records ({activeAlChanges.rawChangeCount})
            </button>
            <button
              type="button"
              onClick={() => setMigrationTab('modules')}
              className={`pb-2.5 font-bold border-b-2 transition whitespace-nowrap ${
                migrationTab === 'modules' ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Legacy Modules ({activeModules.length})
            </button>
            <button
              type="button"
              onClick={() => setMigrationTab('tables')}
              className={`pb-2.5 font-bold border-b-2 transition whitespace-nowrap ${
                migrationTab === 'tables' ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Tracked Tables ({activeAuditTables.length})
            </button>
            <button
              type="button"
              onClick={() => setMigrationTab('sequences')}
              className={`pb-2.5 font-bold border-b-2 transition whitespace-nowrap ${
                migrationTab === 'sequences' ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Sequences &amp; Operators ({activeSequences.length + activeOperators.length})
            </button>
            <button
              type="button"
              onClick={() => setMigrationTab('activities')}
              className={`pb-2.5 font-bold border-b-2 transition whitespace-nowrap ${
                migrationTab === 'activities' ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              AL_ACTIVITY Stream ({activeActivities.length})
            </button>
          </div>

          <div className="relative pb-2 lg:w-72">
            <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={dwrSearch}
              onChange={e => setDwrSearch(e.target.value)}
              placeholder="Search A/C #, Slip #, Name, Item..."
              className="w-full rounded-xl border border-slate-200 pl-8 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-600"
            />
          </div>
        </div>

        {migrationTab === 'dwrRecords' && (
          <div className="divide-y divide-slate-100">
            <div className="px-4 py-2.5 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                {([
                  ['all', `All Records (${filteredForms.length + filteredSlips.length + filteredDebits.length})`],
                  ['forms', `Installment Forms (${filteredForms.length})`],
                  ['slips', `Recovery Slips (${filteredSlips.length})`],
                  ['debits', `Debit Schedules (${filteredDebits.length})`],
                ] as const).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setDwrRecordFilter(key)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition whitespace-nowrap ${
                      dwrRecordFilter === key
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {onNavigate && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('installments')}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700"
                  >
                    <span>Open Installments</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('customers')}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700"
                  >
                    <span>Open Customers</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>

            {(dwrRecordFilter === 'all' || dwrRecordFilter === 'forms') && (
              <div className="overflow-x-auto max-h-72">
                <div className="px-4 py-2 bg-indigo-50/50 border-b border-indigo-100 text-[11px] font-bold text-indigo-900 uppercase tracking-wider">
                  DWR Installment Forms ({filteredForms.length})
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="py-2 px-4">A/C #</th>
                      <th className="py-2 px-4">Customer &amp; Mobile</th>
                      <th className="py-2 px-4">Item / Sector</th>
                      <th className="py-2 px-4 text-right">Total</th>
                      <th className="py-2 px-4 text-right">Advance</th>
                      <th className="py-2 px-4 text-right">Months</th>
                      <th className="py-2 px-4">Guarantors / Commitment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredForms.map(f => (
                      <tr key={f.acno} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-mono font-bold text-indigo-700 whitespace-nowrap">
                          {f.acno}
                          {f.oldAcc && <span className="block text-[10px] text-slate-400">Old: {f.oldAcc}</span>}
                        </td>
                        <td className="py-2.5 px-4">
                          <p className="font-bold text-slate-900">{f.cname} {f.cfname ? `S/O ${f.cfname}` : ''}</p>
                          <p className="text-[11px] text-slate-500 font-mono">{f.cmobile} {f.cnewnic ? `• NIC ${f.cnewnic}` : ''}</p>
                          <p className="text-[11px] text-slate-500 truncate max-w-xs">{f.cresadd}</p>
                        </td>
                        <td className="py-2.5 px-4">
                          <p className="font-semibold text-slate-800">{f.mixItem}</p>
                          <p className="text-[11px] text-slate-500">{f.typeForm} • {f.sector} • Ref: {f.refName || '-'}</p>
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">Rs {f.total.toLocaleString()}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700">Rs {f.advance.toLocaleString()}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">{f.noOfMonth}m</td>
                        <td className="py-2.5 px-4 text-[11px] text-slate-600 max-w-xs">
                          {f.g1Name && <p>G1: {f.g1Name} ({f.g1Phres || '-'})</p>}
                          {f.g2Name && <p>G2: {f.g2Name} ({f.g2Phoff || '-'})</p>}
                          {f.commitment && <p className="text-amber-800 font-semibold">{f.commitment}</p>}
                        </td>
                      </tr>
                    ))}
                    {filteredForms.length === 0 && (
                      <tr><td colSpan={7} className="p-4 text-center text-slate-400">No matching DWR FORM records.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {(dwrRecordFilter === 'all' || dwrRecordFilter === 'slips') && (
              <div className="overflow-x-auto max-h-80">
                <div className="px-4 py-2 bg-emerald-50/50 border-b border-emerald-100 text-[11px] font-bold text-emerald-900 uppercase tracking-wider">
                  DWR Recovery Slips — SLIP_DTL ({filteredSlips.length})
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] sticky top-0">
                    <tr>
                      <th className="py-2 px-4">Slip # / SR#</th>
                      <th className="py-2 px-4">A/C #</th>
                      <th className="py-2 px-4">Date</th>
                      <th className="py-2 px-4">Customer &amp; Address</th>
                      <th className="py-2 px-4 text-right">Amount</th>
                      <th className="py-2 px-4">Collector</th>
                      <th className="py-2 px-4">Item / Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSlips.map(s => (
                      <tr key={`${s.slip}-${s.srno}`} className="hover:bg-slate-50/70">
                        <td className="py-2 px-4 font-mono whitespace-nowrap">
                          <span className="font-bold text-slate-900">{s.slip}</span>
                          <span className="block text-[10px] text-slate-400">SR {s.srno}</span>
                        </td>
                        <td className="py-2 px-4 font-mono font-bold text-indigo-700 whitespace-nowrap">{s.acno}</td>
                        <td className="py-2 px-4 font-mono text-slate-600 whitespace-nowrap">{s.date1}</td>
                        <td className="py-2 px-4">
                          <p className="font-semibold text-slate-900">{s.cname}</p>
                          <p className="text-[11px] text-slate-500 truncate max-w-xs">{s.address}</p>
                        </td>
                        <td className="py-2 px-4 text-right font-mono font-bold tabular-nums text-emerald-700 whitespace-nowrap">
                          Rs {s.amount.toLocaleString()}
                        </td>
                        <td className="py-2 px-4 font-semibold text-slate-700 whitespace-nowrap">{s.refRcv || '-'}</td>
                        <td className="py-2 px-4 text-[11px] text-slate-600 max-w-xs">{s.remarks}</td>
                      </tr>
                    ))}
                    {filteredSlips.length === 0 && (
                      <tr><td colSpan={7} className="p-4 text-center text-slate-400">No matching recovery slips.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {(dwrRecordFilter === 'all' || dwrRecordFilter === 'debits') && (
              <div className="overflow-x-auto max-h-72">
                <div className="px-4 py-2 bg-amber-50/50 border-b border-amber-100 text-[11px] font-bold text-amber-900 uppercase tracking-wider">
                  DWR Installment Debit Schedules — DEBIT ({filteredDebits.length} rows)
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] sticky top-0">
                    <tr>
                      <th className="py-2 px-4">A/C #</th>
                      <th className="py-2 px-4">Due Date</th>
                      <th className="py-2 px-4 text-right">Monthly Amount</th>
                      <th className="py-2 px-4">Action</th>
                      <th className="py-2 px-4">Net Schedule Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredDebits.map((d, i) => (
                      <tr key={`${d.acno}-${d.dudate}-${d.action}-${i}`} className="hover:bg-slate-50/70">
                        <td className="py-2 px-4 font-mono font-bold text-slate-900">{d.acno}</td>
                        <td className="py-2 px-4 font-mono text-slate-600">{d.dudate}</td>
                        <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-800">
                          Rs {Math.round(d.monthly).toLocaleString()}
                        </td>
                        <td className="py-2 px-4 font-mono text-[11px] font-bold">{d.action}</td>
                        <td className="py-2 px-4">
                          <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                            d.netActive ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                          }`}>
                            {d.netActive ? 'Active Schedule' : 'Deleted in DWR'}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {filteredDebits.length === 0 && (
                      <tr><td colSpan={5} className="p-4 text-center text-slate-400">No matching debit rows.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {migrationTab === 'tables' && (
          <div className="overflow-x-auto max-h-72">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] sticky top-0">
                <tr>
                  <th className="py-2.5 px-4">Oracle Table Name</th>
                  <th className="py-2.5 px-4">Audit Status</th>
                  <th className="py-2.5 px-4">Tracking Mode Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAuditTables.map(t => (
                  <tr key={t.tableName} className="hover:bg-slate-50/70">
                    <td className="py-2 px-4 font-mono font-bold text-slate-900">{t.tableName}</td>
                    <td className="py-2 px-4">
                      <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                        t.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>{t.status}</span>
                    </td>
                    <td className="py-2 px-4 text-slate-600">{t.details}</td>
                  </tr>
                ))}
                {filteredAuditTables.length === 0 && (
                  <tr><td colSpan={3} className="p-6 text-center text-slate-400">No AL_AUDIT_SETUP entries loaded.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {migrationTab === 'modules' && (
          <div className="overflow-x-auto max-h-72">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] sticky top-0">
                <tr>
                  <th className="py-2.5 px-4">Legacy DWR Script</th>
                  <th className="py-2.5 px-4">Workflow Description</th>
                  <th className="py-2.5 px-4">Active ERP Module</th>
                  <th className="py-2.5 px-4 text-right">Dump Hits</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeModules.map(mod => (
                  <tr key={mod.formPath} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-mono text-[11px] font-semibold text-slate-900 whitespace-nowrap">{mod.formPath}</td>
                    <td className="py-2.5 px-4 text-slate-700">{mod.label}</td>
                    <td className="py-2.5 px-4 font-medium text-indigo-700 whitespace-nowrap">{mod.targetModule}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">{mod.hitCount}</td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      {onNavigate ? (
                        <button
                          type="button"
                          onClick={() => onNavigate(mod.targetRoute)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 whitespace-nowrap"
                        >
                          <span>Open</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      ) : (
                        <span className="text-[11px] font-semibold text-emerald-700">{mod.status}</span>
                      )}
                    </td>
                  </tr>
                ))}
                {activeModules.length === 0 && (
                  <tr><td colSpan={5} className="p-6 text-center text-slate-400">No Oracle dump modules parsed yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {migrationTab === 'sequences' && (
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-100 text-xs">
            <div className="p-4 space-y-2.5">
              <h4 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">Oracle Sequences</h4>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {activeSequences.map(seq => (
                  <div key={seq.name} className="px-3 py-2 flex items-center justify-between bg-white">
                    <span className="font-mono font-semibold text-slate-900">{seq.name}</span>
                    <span className="font-mono text-slate-600 tabular-nums">
                      START WITH {seq.startWith.toLocaleString()} (INC {seq.incrementBy})
                    </span>
                  </div>
                ))}
                {activeSequences.length === 0 && (
                  <p className="p-4 text-center text-slate-400">No sequences detected.</p>
                )}
              </div>
            </div>
            <div className="p-4 space-y-2.5">
              <h4 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-indigo-600" />
                <span>DWR Operators Synced to Staff Directory</span>
              </h4>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {activeOperators.map(op => (
                  <div key={`${op.ucode}-${op.userName}`} className="px-3 py-2 flex items-center justify-between bg-white">
                    <div>
                      <p className="font-bold text-slate-900">{op.userName}</p>
                      <p className="text-[11px] text-slate-500 font-mono">UCODE {op.ucode} • Branch {op.branchCode}</p>
                    </div>
                    <span className="font-mono text-slate-700 tabular-nums">{op.eventCount} events</span>
                  </div>
                ))}
                {activeOperators.length === 0 && (
                  <p className="p-4 text-center text-slate-400">No operators detected.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {migrationTab === 'activities' && (
          <div className="overflow-x-auto max-h-72">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] sticky top-0">
                <tr>
                  <th className="py-2.5 px-4">#</th>
                  <th className="py-2.5 px-4">Operator</th>
                  <th className="py-2.5 px-4">Branch</th>
                  <th className="py-2.5 px-4">Form Path</th>
                  <th className="py-2.5 px-4">Action</th>
                  <th className="py-2.5 px-4 font-mono">Request Hash</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredActivities.map(act => (
                  <tr key={act.id} className="hover:bg-slate-50/70">
                    <td className="py-2 px-4 font-mono tabular-nums text-slate-500">{act.sequenceNo}</td>
                    <td className="py-2 px-4 font-semibold text-slate-900 whitespace-nowrap">{act.userName} ({act.ucode})</td>
                    <td className="py-2 px-4 font-mono tabular-nums text-slate-600">{act.branchCode}</td>
                    <td className="py-2 px-4 font-mono text-[11px] text-indigo-700 whitespace-nowrap">{act.formPath}</td>
                    <td className="py-2 px-4 font-semibold text-slate-800 whitespace-nowrap">{act.action}</td>
                    <td className="py-2 px-4 font-mono text-[11px] text-slate-500">{act.requestId}</td>
                  </tr>
                ))}
                {filteredActivities.length === 0 && (
                  <tr><td colSpan={6} className="p-6 text-center text-slate-400">No AL_ACTIVITY rows loaded.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Backup History Table */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-900">Backup Integrity History</h3>
          </div>
          <span className="text-xs text-slate-400 tabular-nums">{backups.length} backups logged</span>
        </div>
        <div className="overflow-x-auto max-h-64">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
              <tr>
                <th className="p-3">Timestamp</th>
                <th className="p-3">Type &amp; Format</th>
                <th className="p-3 text-center">Records</th>
                <th className="p-3 font-mono">SHA-256 Checksum</th>
                <th className="p-3">Status</th>
                <th className="p-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {backups.map(b => (
                <tr key={b.id} className="hover:bg-slate-50/70">
                  <td className="p-3 font-mono text-[11px] text-slate-500">{b.createdAt?.slice(0, 19).replace('T', ' ')}</td>
                  <td className="p-3 font-semibold text-slate-900">{b.type} ({b.format})</td>
                  <td className="p-3 text-center font-mono tabular-nums">{b.recordCount}</td>
                  <td className="p-3 font-mono text-[11px] text-slate-600">{b.checksum?.slice(0, 18)}...</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                      b.status === 'Failed' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                    }`}>{b.status}</span>
                  </td>
                  <td className="p-3 text-slate-600">{b.notes}</td>
                </tr>
              ))}
              {backups.length === 0 && (
                <tr><td colSpan={6} className="p-6 text-center text-slate-400">No backup exports recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Trail Log Table */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search audit trail by action or user..."
              className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-1.5 text-xs focus:outline-none focus:border-blue-600"
            />
          </div>
          <span className="text-xs text-slate-400 font-medium tabular-nums">
            Showing {filteredLogs.length} activity records
          </span>
        </div>

        <div className="overflow-x-auto max-h-96">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px] sticky top-0">
              <tr>
                <th className="py-3 px-4 font-mono">Timestamp</th>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Module</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {filteredLogs.map(log => (
                <tr key={log.id} className="hover:bg-slate-50/60 transition text-slate-700">
                  <td className="py-3 px-4 text-slate-500 text-[11px] whitespace-nowrap">{log.timestamp}</td>
                  <td className="py-3 px-4 font-sans font-bold text-slate-900 whitespace-nowrap">{log.userName}</td>
                  <td className="py-3 px-4 font-sans whitespace-nowrap">
                    <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      {log.userRole}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-sans font-semibold text-slate-800 whitespace-nowrap">{log.module}</td>
                  <td className="py-3 px-4 font-sans font-semibold text-emerald-800 whitespace-nowrap">{log.action}</td>
                  <td className="py-3 px-4 font-sans text-slate-600 text-[11px] truncate max-w-md">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
