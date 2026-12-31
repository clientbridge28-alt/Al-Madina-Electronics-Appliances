import React, { useState, useMemo, useEffect } from 'react';
import { 
  Users, Plus, Search, Phone, FileText, 
  Calendar, CreditCard, X, Printer, ArrowRight,
  FileSpreadsheet, Upload, Download, Wallet, CheckCircle2, AlertCircle, Edit3
} from 'lucide-react';
import { 
  getCustomers, saveCustomer, getSales, recordCustomerKhataPayment,
  getInstallmentAccounts, getCustomerLedgerEntries, getSettings, subscribeToDatabase 
} from '../../services/storage';
import { Customer } from '../../types/erp';
import { Badge } from '../common/Badge';
import { 
  exportCustomersToExcel, 
  downloadCustomerImportTemplate, 
  processCustomerExcelBuffer 
} from '../../services/excelService';
import { ExcelImportModal } from '../common/ExcelImportModal';
import { VaultCustomersArchivePanel } from '../common/VaultCustomersArchivePanel';
import { DWR_FULL_DUMP_STATIC_SUMMARY } from '../../services/dwrFullDumpSummary';

export const CustomersView: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>(getCustomers());
  const [viewMode, setViewMode] = useState<'archive' | 'active'>('archive');
  const [, setDbTick] = useState(0);

  useEffect(() => {
    return subscribeToDatabase(() => {
      setCustomers([...getCustomers()]);
      setDbTick(t => t + 1);
    });
  }, []);

  const sales = getSales();
  const installments = getInstallmentAccounts();
  const settings = getSettings();

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | 'Retail' | 'Wholesale' | 'Installment' | 'Credit'>('All');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [profileTab, setProfileTab] = useState<'Overview' | 'Sales' | 'Installments' | 'Ledger'>('Overview');

  // Khata Wasooli Modal
  const [wasooliCustomer, setWasooliCustomer] = useState<Customer | null>(null);
  const [wasooliAmount, setWasooliAmount] = useState<string>('');
  const [wasooliMethod, setWasooliMethod] = useState<'Cash' | 'Bank' | 'Cheque'>('Cash');
  const [wasooliNotes, setWasooliNotes] = useState('');
  const [wasooliError, setWasooliError] = useState<string | null>(null);

  // New Customer Form
  const [name, setName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [cnic, setCnic] = useState('');
  const [address, setAddress] = useState('');
  const [locationSector, setLocationSector] = useState('');
  const [subArea, setSubArea] = useState('');
  const [city, setCity] = useState('Lahore');
  const [creditLimit, setCreditLimit] = useState(0);
  const [customerType, setCustomerType] = useState<'Retail' | 'Wholesale' | 'Installment' | 'Credit'>('Retail');

  const filteredCustomers = useMemo(() => {
    return customers.filter(c => {
      const matchType = typeFilter === 'All' || c.customerType === typeFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchQuery = !q ||
        c.name.toLowerCase().includes(q) ||
        (c.fatherName || '').toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        c.cnic.includes(q) ||
        c.id.toLowerCase().includes(q) ||
        (c.locationSector || '').toLowerCase().includes(q) ||
        (c.subArea || '').toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q);
      return matchType && matchQuery;
    });
  }, [customers, typeFilter, searchQuery]);

  const totalReceivables = useMemo(() => 
    customers.reduce((sum, c) => sum + c.currentBalance, 0), [customers]);

  const openAddCustomerModal = () => {
    setEditingCustomer(null);
    setName('');
    setFatherName('');
    setPhone('');
    setWhatsapp('');
    setCnic('');
    setAddress('');
    setLocationSector('');
    setSubArea('');
    setCity(settings.city || 'Karachi');
    setCreditLimit(0);
    setCustomerType('Retail');
    setShowAddModal(true);
  };

  const openEditCustomerModal = (cust: Customer) => {
    setEditingCustomer(cust);
    setName(cust.name || '');
    setFatherName(cust.fatherName || '');
    setPhone(cust.phone || '');
    setWhatsapp(cust.whatsapp || cust.phone || '');
    setCnic(cust.cnic || '');
    setAddress(cust.address || '');
    setLocationSector(cust.locationSector || '');
    setSubArea(cust.subArea || '');
    setCity(cust.city || settings.city || 'Karachi');
    setCreditLimit(Number(cust.creditLimit ?? 0));
    setCustomerType(cust.customerType || 'Retail');
    setShowAddModal(true);
  };

  const handleSaveCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    const suffix = Date.now().toString().slice(-4);
    const resolvedName = name.trim() || fatherName.trim() || phone.trim() || `Walk-in Customer ${suffix}`;
    const resolvedPhone = phone.trim() || whatsapp.trim();

    const savedCust: Customer = {
      ...(editingCustomer || {}),
      id: editingCustomer ? editingCustomer.id : `CUST-${suffix}`,
      name: resolvedName,
      fatherName: fatherName.trim(),
      phone: resolvedPhone,
      whatsapp: whatsapp.trim() || resolvedPhone,
      cnic: cnic.trim(),
      address: address.trim(),
      city: city.trim() || settings.city || 'Karachi',
      locationSector: locationSector.trim(),
      subArea: subArea.trim(),
      openingBalance: editingCustomer ? editingCustomer.openingBalance : 0,
      currentBalance: editingCustomer ? editingCustomer.currentBalance : 0,
      creditLimit: Number(creditLimit) || 0,
      customerType,
      createdAt: editingCustomer ? editingCustomer.createdAt : new Date().toISOString().split('T')[0]
    };

    saveCustomer(savedCust);
    setCustomers(getCustomers());
    if (selectedCustomer?.id === savedCust.id) {
      setSelectedCustomer(savedCust);
    }
    setEditingCustomer(null);
    setShowAddModal(false);
    setNotice({
      type: 'success',
      text: editingCustomer
        ? `Updated customer profile for ${savedCust.name}.`
        : `Registered new customer ${savedCust.name}.`,
    });
    setName('');
    setFatherName('');
    setPhone('');
    setWhatsapp('');
    setCnic('');
    setAddress('');
    setLocationSector('');
    setSubArea('');
  };

  const openWasooliModal = (cust: Customer) => {
    setWasooliCustomer(cust);
    setWasooliAmount('');
    setWasooliMethod('Cash');
    setWasooliNotes('');
    setWasooliError(null);
  };

  const handleConfirmWasooli = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wasooliCustomer) return;
    setWasooliError(null);
    const amt = Number(wasooliAmount);
    if (!amt || amt <= 0) {
      setWasooliError('Please enter a valid Wasooli amount greater than 0.');
      return;
    }
    try {
      const res = recordCustomerKhataPayment({
        customerId: wasooliCustomer.id,
        amount: amt,
        paymentMethod: wasooliMethod,
        notes: wasooliNotes.trim() || undefined,
      });
      const updatedList = [...getCustomers()];
      setCustomers(updatedList);
      if (selectedCustomer?.id === wasooliCustomer.id) {
        setSelectedCustomer(res.updatedCustomer);
      }
      setWasooliCustomer(null);
      setNotice({
        type: 'success',
        text: `Wasooli #${res.voucher.voucherNumber} received (₨ ${amt.toLocaleString()} via ${wasooliMethod}) from ${wasooliCustomer.name}. Remaining Khata: ₨ ${res.updatedCustomer.currentBalance.toLocaleString()}.`,
      });
    } catch (err: any) {
      setWasooliError(err?.message || 'Could not record Wasooli payment.');
    }
  };

  // Profile data for selected customer
  const customerSales = selectedCustomer ? sales.filter(s => s.customerId === selectedCustomer.id) : [];
  const customerInstallments = selectedCustomer ? installments.filter(i => i.customerId === selectedCustomer.id) : [];
  const customerLedger = selectedCustomer ? getCustomerLedgerEntries(selectedCustomer.id) : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">
            Customer Directory & Ledgers
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Profiles, credit limits, CNIC verification, purchase history & account statements
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => exportCustomersToExcel(filteredCustomers)}
            className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-700 shadow-2xs transition active:scale-98"
            title="Export filtered customer list to Microsoft Excel (.xlsx)"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            <span>Export Excel</span>
          </button>

          <button
            onClick={() => setShowImportModal(true)}
            className="flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100/80 px-3.5 py-2.5 text-xs font-bold text-emerald-800 shadow-2xs transition active:scale-98"
            title="Upload completed customer spreadsheet"
          >
            <Upload className="h-4 w-4 text-emerald-700" />
            <span>Import Excel</span>
          </button>

          <button
            onClick={openAddCustomerModal}
            className="flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition active:scale-98"
          >
            <Plus className="h-4 w-4" />
            <span>Add New Customer</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Full Backup Accounts</span>
          <p className="text-2xl font-black text-blue-700 font-mono mt-1">
            {(
              DWR_FULL_DUMP_STATIC_SUMMARY.tableCounts.FORM +
              DWR_FULL_DUMP_STATIC_SUMMARY.tableCounts.FORM_NEW
            ).toLocaleString()}
          </p>
          <p className="text-xs text-slate-400 mt-0.5">
            {DWR_FULL_DUMP_STATIC_SUMMARY.tableCounts.FORM.toLocaleString()} FORM + {DWR_FULL_DUMP_STATIC_SUMMARY.tableCounts.FORM_NEW.toLocaleString()} FORM_NEW
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">DEBIT Ledger Accounts</span>
          <p className="text-2xl font-black text-emerald-700 font-mono mt-1">
            {DWR_FULL_DUMP_STATIC_SUMMARY.tableCounts.DEBIT.toLocaleString()}
          </p>
          <p className="text-xs text-slate-400 mt-0.5">Joined by A/C # (225,568 lines)</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Showroom ERP</span>
          <p className="text-2xl font-black text-slate-900 font-mono mt-1">{customers.length}</p>
          <p className="text-xs text-slate-400 mt-0.5">Editable Khata &amp; live profiles</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active ERP Balance Due</span>
          <p className="text-2xl font-black text-slate-900 font-mono mt-1">
            ₨ {totalReceivables.toLocaleString()}
          </p>
          <p className="text-xs text-slate-400 mt-0.5">{installments.length} live installment plans</p>
        </div>
      </div>

      {/* View Mode Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setViewMode('archive')}
          className={`px-4 py-2 rounded-xl text-xs font-bold border transition ${
            viewMode === 'archive'
              ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          All Backup Accounts (
          {(
            DWR_FULL_DUMP_STATIC_SUMMARY.tableCounts.FORM +
            DWR_FULL_DUMP_STATIC_SUMMARY.tableCounts.FORM_NEW
          ).toLocaleString()}
          )
        </button>
        <button
          onClick={() => setViewMode('active')}
          className={`px-4 py-2 rounded-xl text-xs font-bold border transition ${
            viewMode === 'active'
              ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          Active Showroom ERP ({customers.length})
        </button>
      </div>

      {notice && (
        <div className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
          notice.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-900' : 'bg-emerald-50 border-emerald-200 text-emerald-900'
        }`}>
          <div className="flex items-center gap-2">
            {notice.type === 'error' ? <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" /> : <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />}
            <span>{notice.text}</span>
          </div>
          <button onClick={() => setNotice(null)} className="text-slate-400 hover:text-slate-700"><X className="h-4 w-4" /></button>
        </div>
      )}

      {viewMode === 'archive' ? (
        <VaultCustomersArchivePanel mode="customers" />
      ) : (
        <>
      {/* Filter & Search */}
      <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-semibold text-slate-600">
          {(['All', 'Retail', 'Wholesale', 'Installment', 'Credit'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setTypeFilter(tab)}
              className={`px-3 py-1.5 rounded-xl transition shrink-0 ${
                typeFilter === tab ? 'bg-blue-600 text-white shadow-2xs' : 'bg-slate-100 hover:bg-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search name, CNIC, phone, sector, sub-area (4B)..."
            className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-1.5 text-xs focus:outline-none focus:border-blue-600"
          />
        </div>
      </div>

      {/* Customers Table */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Customer ID</th>
                <th className="py-3 px-4">Full Name & Father Name</th>
                <th className="py-3 px-4">Phone / WhatsApp</th>
                <th className="py-3 px-4 font-mono">CNIC Number</th>
                <th className="py-3 px-4">Address</th>
                <th className="py-3 px-4 text-right">Balance Due</th>
                <th className="py-3 px-4 text-center">Type</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCustomers.map(c => (
                <tr key={c.id} className="hover:bg-slate-50/60 transition">
                  <td className="py-3.5 px-4 font-mono font-bold text-blue-700">{c.id}</td>
                  <td className="py-3.5 px-4">
                    <p className="font-bold text-slate-900">{c.name}</p>
                    {c.fatherName && <p className="text-[10px] text-slate-400">S/O {c.fatherName}</p>}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-600">
                    <p>{c.phone || '—'}</p>
                    {c.whatsapp && c.whatsapp !== c.phone && <p className="text-[10px] text-emerald-600">WA: {c.whatsapp}</p>}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-600">{c.cnic || '—'}</td>
                  <td className="py-3.5 px-4 text-slate-500 truncate max-w-xs">
                    {c.address}, {c.city}
                    {(c.locationSector || c.subArea) && (
                      <span className="block text-[10px] font-semibold text-indigo-700">
                        {[c.locationSector, c.subArea].filter(Boolean).join(' / ')}
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold">
                    <span className={c.currentBalance > 0 ? 'text-rose-700' : 'text-slate-700'}>
                      ₨ {c.currentBalance.toLocaleString()}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <Badge
                      variant={
                        c.customerType === 'Wholesale'
                          ? 'success'
                          : c.customerType === 'Installment'
                          ? 'purple'
                          : c.customerType === 'Credit'
                          ? 'warning'
                          : 'neutral'
                      }
                      size="sm"
                    >
                      {c.customerType}
                    </Badge>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-1.5">
                    <button
                      onClick={() => openEditCustomerModal(c)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold text-[11px]"
                      title="Edit Customer Details"
                    >
                      <Edit3 className="h-3 w-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() => openWasooliModal(c)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold text-[11px] transition ${
                        c.currentBalance > 0
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs'
                          : 'border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                      }`}
                      title="Receive Khata Payment (Wasooli)"
                    >
                      <Wallet className="h-3 w-3" />
                      <span>Wasooli</span>
                    </button>
                    <button
                      onClick={() => { setSelectedCustomer(c); setProfileTab('Overview'); }}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-[11px]"
                    >
                      View Profile
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}

      {/* Add Customer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                {editingCustomer ? `Edit Customer (${editingCustomer.name})` : 'Register New Customer'}
              </h3>
              <button onClick={() => { setShowAddModal(false); setEditingCustomer(null); }} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomer} noValidate className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="e.g. Chaudhry Tariq (optional)"
                    className="w-full rounded-xl border border-slate-200 p-2.5 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Father / Husband Name</label>
                  <input
                    type="text"
                    value={fatherName}
                    onChange={e => setFatherName(e.target.value)}
                    placeholder="e.g. Mian Bashir Ahmad"
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Mobile Phone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="0300-1234567 (optional)"
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">WhatsApp Number</label>
                  <input
                    type="text"
                    value={whatsapp}
                    onChange={e => setWhatsapp(e.target.value)}
                    placeholder="0300-1234567"
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">CNIC Number</label>
                  <input
                    type="text"
                    value={cnic}
                    onChange={e => setCnic(e.target.value)}
                    placeholder="35202-1234567-1 (optional)"
                    className="w-full rounded-xl border border-slate-200 p-2.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Customer Type</label>
                  <select
                    value={customerType}
                    onChange={e => setCustomerType(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5"
                  >
                    <option value="Retail">Retail Walk-in</option>
                    <option value="Wholesale">Wholesale Dealer</option>
                    <option value="Installment">Installment Buyer</option>
                    <option value="Credit">Credit / Khata Account</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Area / Sector</label>
                  <input
                    type="text"
                    value={locationSector}
                    onChange={e => setLocationSector(e.target.value)}
                    placeholder="e.g. Surjani Town"
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Sub-Area / Block</label>
                  <input
                    type="text"
                    value={subArea}
                    onChange={e => setSubArea(e.target.value)}
                    placeholder="e.g. 4B, 4A, 4D"
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Complete Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  placeholder="Street, House #, Sector / Area (optional)"
                  className="w-full rounded-xl border border-slate-200 p-2.5"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={e => setCity(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Approved Credit Limit (₨)</label>
                  <input
                    type="number"
                    value={creditLimit}
                    onChange={e => setCreditLimit(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 p-2.5 font-mono"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => { setShowAddModal(false); setEditingCustomer(null); }}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-blue-600 py-2.5 font-bold text-white hover:bg-blue-700 shadow-sm"
                >
                  {editingCustomer ? 'Save Customer Changes' : 'Save Customer Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customer 360° Profile Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-3xl rounded-2xl bg-white p-6 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg">
                  {selectedCustomer.name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">{selectedCustomer.name}</h3>
                  <p className="text-xs text-slate-500">
                    ID: {selectedCustomer.id} • CNIC: {selectedCustomer.cnic || '—'} • Type: {selectedCustomer.customerType}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => openWasooliModal(selectedCustomer)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white shadow-2xs"
                >
                  <Wallet className="h-3.5 w-3.5" />
                  <span>Receive Khata (Wasooli)</span>
                </button>
                <button onClick={() => setSelectedCustomer(null)} className="text-slate-400 hover:text-slate-600">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Profile Navigation Tabs */}
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2 text-xs font-semibold">
              {(['Overview', 'Sales', 'Installments', 'Ledger'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setProfileTab(tab)}
                  className={`px-3 py-1.5 rounded-lg transition ${
                    profileTab === tab ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Tab Contents */}
            {profileTab === 'Overview' && (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Phone & WhatsApp</span>
                    <p className="font-semibold text-slate-900 text-sm mt-0.5">{selectedCustomer.phone || '—'}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Current Ledger Balance</span>
                    <p className="font-mono font-bold text-rose-700 text-sm mt-0.5">₨ {selectedCustomer.currentBalance.toLocaleString()}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Residential Address</span>
                    <p className="font-medium text-slate-800 mt-0.5">{selectedCustomer.address}, {selectedCustomer.city}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Approved Credit Limit</span>
                    <p className="font-mono font-semibold text-slate-800 mt-0.5">₨ {selectedCustomer.creditLimit.toLocaleString()}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Waldiyat (Father Name)</span>
                    <p className="font-medium text-slate-800 mt-0.5">{selectedCustomer.fatherName || '—'}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Area / Block Range</span>
                    <p className="font-medium text-slate-800 mt-0.5">
                      {[selectedCustomer.locationSector, selectedCustomer.subArea].filter(Boolean).join(' / ') || '—'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {profileTab === 'Sales' && (
              <div className="space-y-2 text-xs">
                {customerSales.length === 0 ? (
                  <p className="text-center py-8 text-slate-400">No purchase invoices found for this customer.</p>
                ) : (
                  customerSales.map(s => (
                    <div key={s.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                      <div>
                        <p className="font-bold text-slate-900">Invoice #{s.invoiceNumber} ({s.date})</p>
                        <p className="text-[11px] text-slate-500">
                          {s.items.map(i => `${i.productName} (x${i.quantity})`).join(', ')}
                        </p>
                      </div>
                      <div className="text-right font-mono">
                        <span className="font-bold text-slate-900 text-sm">₨ {s.grandTotal.toLocaleString()}</span>
                        <p className="text-[10px] text-slate-400">{s.paymentMethod} • {s.saleType}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {profileTab === 'Installments' && (
              <div className="space-y-2 text-xs">
                {customerInstallments.length === 0 ? (
                  <p className="text-center py-8 text-slate-400">No active installment accounts for this customer.</p>
                ) : (
                  customerInstallments.map(inst => (
                    <div key={inst.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                      <div>
                        <p className="font-bold text-slate-900">A/C #{inst.accountNumber} — {inst.productName}</p>
                        <p className="text-[11px] text-slate-500">Monthly: ₨ {inst.monthlyInstallment.toLocaleString()} • Status: {inst.status}</p>
                      </div>
                      <div className="text-right font-mono">
                        <span className="text-rose-700 font-bold">Bal: ₨ {inst.remainingBalance.toLocaleString()}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {profileTab === 'Ledger' && (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">Customer Account Statement</span>
                  <button onClick={() => window.print()} className="flex items-center gap-1 text-blue-600 hover:underline">
                    <Printer className="h-3.5 w-3.5" /> Print Statement
                  </button>
                </div>
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 font-bold uppercase text-[10px] text-slate-500">
                      <tr>
                        <th className="py-2 px-3">Date</th>
                        <th className="py-2 px-3">Voucher #</th>
                        <th className="py-2 px-3">Description</th>
                        <th className="py-2 px-3 text-right">Debit</th>
                        <th className="py-2 px-3 text-right">Credit</th>
                        <th className="py-2 px-3 text-right">Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {customerLedger.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="py-2 px-3 font-sans text-slate-600">{row.date}</td>
                          <td className="py-2 px-3 font-bold text-blue-700">{row.voucherNo}</td>
                          <td className="py-2 px-3 font-sans text-slate-800 truncate max-w-xs">{row.description}</td>
                          <td className="py-2 px-3 text-right text-slate-900">{row.debit > 0 ? row.debit.toLocaleString() : '—'}</td>
                          <td className="py-2 px-3 text-right text-emerald-700">{row.credit > 0 ? row.credit.toLocaleString() : '—'}</td>
                          <td className="py-2 px-3 text-right font-bold text-slate-900">₨ {row.balance.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Receive Khata Payment (Wasooli) Modal */}
      {wasooliCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">Receive Khata Payment (Wasooli)</h3>
              </div>
              <button onClick={() => setWasooliCustomer(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Customer / Dealer:</span>
                <span className="font-bold text-slate-900">{wasooliCustomer.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Phone:</span>
                <span className="font-mono text-slate-700">{wasooliCustomer.phone || '—'}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-200">
                <span className="font-semibold text-slate-700">Current Khata Balance Due:</span>
                <span className="font-mono font-bold text-rose-700">₨ {wasooliCustomer.currentBalance.toLocaleString()}</span>
              </div>
            </div>

            {wasooliError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                <span>{wasooliError}</span>
              </div>
            )}

            <form onSubmit={handleConfirmWasooli} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Amount Received (₨) *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={wasooliAmount}
                  onChange={e => setWasooliAmount(e.target.value)}
                  placeholder="Enter partial or full lump-sum amount..."
                  className="w-full rounded-xl border border-slate-200 p-2.5 font-mono font-bold text-sm focus:outline-none focus:border-emerald-600"
                />
                {wasooliCustomer.currentBalance > 0 && (
                  <button
                    type="button"
                    onClick={() => setWasooliAmount(String(wasooliCustomer.currentBalance))}
                    className="mt-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                  >
                    Fill Full Balance (₨ {wasooliCustomer.currentBalance.toLocaleString()})
                  </button>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payment Mode *</label>
                <select
                  value={wasooliMethod}
                  onChange={e => setWasooliMethod(e.target.value as any)}
                  className="w-full rounded-xl border border-slate-200 bg-white p-2.5"
                >
                  <option value="Cash">Cash Drawer (Cash in Hand)</option>
                  <option value="Bank">Meezan Bank Online / Transfer</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes / Reference</label>
                <input
                  type="text"
                  value={wasooliNotes}
                  onChange={e => setWasooliNotes(e.target.value)}
                  placeholder="e.g. Wholesale dealer partial khata payment"
                  className="w-full rounded-xl border border-slate-200 p-2.5"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setWasooliCustomer(null)}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 py-2.5 font-bold text-white shadow-sm"
                >
                  Confirm & Post Wasooli
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Excel Import Modal */}
      <ExcelImportModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        entityName="Customers"
        onDownloadTemplate={downloadCustomerImportTemplate}
        onProcessFile={processCustomerExcelBuffer}
        onCommitImport={(validRows: Customer[]) => {
          validRows.forEach(c => saveCustomer(c));
          setCustomers(getCustomers());
        }}
      />
    </div>
  );
};
