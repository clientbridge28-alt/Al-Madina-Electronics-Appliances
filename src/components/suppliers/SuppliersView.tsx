import React, { useState, useMemo, useEffect } from 'react';
import { Truck, Plus, Search, Phone, FileText, X, Printer, DollarSign, Edit3, CheckCircle, AlertCircle } from 'lucide-react';
import { getSuppliers, saveSupplier, getSupplierLedgerEntries, createVoucher, subscribeToDatabase } from '../../services/storage';
import { Supplier } from '../../types/erp';
import { Badge } from '../common/Badge';

export const SuppliersView: React.FC = () => {
  const [suppliers, setSuppliers] = useState<Supplier[]>(getSuppliers());

  useEffect(() => {
    return subscribeToDatabase(() => {
      setSuppliers([...getSuppliers()]);
    });
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [payingSupplier, setPayingSupplier] = useState<Supplier | null>(null);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [payError, setPayError] = useState<string | null>(null);

  // New / Edit Supplier Form
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Lahore');
  const [ntn, setNtn] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('30 Days Credit');

  // Supplier Pay Form
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payMethod, setPayMethod] = useState<'Cash' | 'Bank' | 'Cheque'>('Bank');
  const [payNarration, setPayNarration] = useState('');

  const totalPayables = useMemo(() => 
    suppliers.reduce((sum, s) => sum + s.currentBalance, 0), [suppliers]);

  const openAddSupplierModal = () => {
    setEditingSupplier(null);
    setCompanyName('');
    setContactPerson('');
    setPhone('');
    setEmail('');
    setAddress('');
    setCity('Lahore');
    setNtn('');
    setPaymentTerms('30 Days Credit');
    setShowAddModal(true);
  };

  const openEditSupplierModal = (s: Supplier) => {
    setEditingSupplier(s);
    setCompanyName(s.companyName);
    setContactPerson(s.contactPerson || '');
    setPhone(s.phone || '');
    setEmail(s.email || '');
    setAddress(s.address || '');
    setCity(s.city || 'Lahore');
    setNtn(s.ntn || '');
    setPaymentTerms(s.paymentTerms || '30 Days Credit');
    setShowAddModal(true);
  };

  const handleSaveSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    const suffix = Date.now().toString().slice(-4);
    const resolvedCompany = companyName.trim() || contactPerson.trim() || phone.trim() || `Dealer ${suffix}`;
    const resolvedPhone = phone.trim() || '0300-0000000';

    const payload: Supplier = {
      ...(editingSupplier || {}),
      id: editingSupplier ? editingSupplier.id : `SUP-${suffix}`,
      companyName: resolvedCompany,
      contactPerson: contactPerson.trim(),
      phone: resolvedPhone,
      email: email.trim(),
      address: address.trim(),
      city: city.trim() || 'Lahore',
      ntn: ntn.trim(),
      openingBalance: editingSupplier ? editingSupplier.openingBalance : 0,
      currentBalance: editingSupplier ? editingSupplier.currentBalance : 0,
      paymentTerms: paymentTerms.trim() || '30 Days Credit',
      createdAt: editingSupplier ? editingSupplier.createdAt : new Date().toISOString().split('T')[0]
    };

    saveSupplier(payload);
    const updatedList = getSuppliers();
    setSuppliers(updatedList);
    if (selectedSupplier?.id === payload.id) {
      setSelectedSupplier(updatedList.find(s => s.id === payload.id) || payload);
    }
    setNotice({
      type: 'success',
      text: editingSupplier
        ? `Updated supplier account: ${payload.companyName}`
        : `Registered new supplier: ${payload.companyName}`,
    });
    setEditingSupplier(null);
    setShowAddModal(false);
  };

  const openPaySupplierModal = (s: Supplier) => {
    setPayError(null);
    setPayingSupplier(s);
    setPayAmount(s.currentBalance > 0 ? s.currentBalance : 0);
    setPayMethod('Bank');
    setPayNarration('');
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingSupplier) return;
    if (!payAmount || payAmount <= 0) {
      setPayError('Please enter a valid payment amount greater than 0.');
      return;
    }

    createVoucher({
      voucherNumber: `PV-${Date.now().toString().slice(-4)}`,
      voucherType: 'Payment Voucher',
      date: new Date().toISOString().split('T')[0],
      partyType: 'Supplier',
      partyId: payingSupplier.id,
      partyName: payingSupplier.companyName,
      amount: payAmount,
      paymentMethod: payMethod,
      narration: payNarration.trim() || `Payment to ${payingSupplier.companyName} via ${payMethod}`,
      entries: [
        {
          accountId: 'ACC-201',
          accountName: 'Accounts Payable (Distributors & Suppliers)',
          debit: payAmount,
          credit: 0
        },
        {
          accountId: payMethod === 'Cash' ? 'ACC-101' : 'ACC-102',
          accountName: payMethod === 'Cash' ? 'Cash in Hand (Showroom Drawer)' : 'Meezan Bank - Current A/C',
          debit: 0,
          credit: payAmount
        }
      ]
    });

    const refreshed = [...getSuppliers()];
    setSuppliers(refreshed);
    if (selectedSupplier?.id === payingSupplier.id) {
      setSelectedSupplier(refreshed.find(s => s.id === payingSupplier.id) || null);
    }
    setNotice({
      type: 'success',
      text: `Recorded ₨ ${payAmount.toLocaleString()} ${payMethod} payment to ${payingSupplier.companyName}.`,
    });
    setPayingSupplier(null);
    setPayAmount(0);
    setPayNarration('');
    setPayError(null);
  };

  const filteredSuppliers = suppliers.filter(s =>
    s.companyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.contactPerson.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.phone.includes(searchQuery)
  );

  const supplierLedger = selectedCustomerLedger(selectedSupplier?.id);

  function selectedCustomerLedger(suppId?: string) {
    if (!suppId) return [];
    return getSupplierLedgerEntries(suppId);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">
            Suppliers & Vendor Accounts
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Distributors, wholesale terms, company NTN & accounts payable statements
          </p>
        </div>

        <button
          onClick={openAddSupplierModal}
          className="flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition active:scale-98 shrink-0 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Supplier</span>
        </button>
      </div>

      {notice && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
            notice.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === 'error' ? (
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
            )}
            <span className="font-medium">{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-slate-400 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Registered Suppliers</span>
          <p className="text-2xl font-black text-slate-900 font-mono mt-1">{suppliers.length}</p>
          <p className="text-xs text-slate-400 mt-0.5">Official manufacturer distributors</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Outstanding Payables</span>
          <p className="text-2xl font-black text-rose-700 font-mono mt-1">
            ₨ {totalPayables.toLocaleString()}
          </p>
          <p className="text-xs text-rose-600 mt-0.5 font-medium">Creditor obligations across all brands</p>
        </div>
      </div>

      {/* Search */}
      <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-2xs flex items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search suppliers by name or phone..."
            className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-1.5 text-xs focus:outline-none focus:border-blue-600"
          />
        </div>
        <span className="text-xs text-slate-400 font-medium">
          Showing {filteredSuppliers.length} suppliers
        </span>
      </div>

      {/* Suppliers Table */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Supplier ID</th>
                <th className="py-3 px-4">Company Name</th>
                <th className="py-3 px-4">Contact Person</th>
                <th className="py-3 px-4">Phone / WhatsApp</th>
                <th className="py-3 px-4 font-mono">NTN</th>
                <th className="py-3 px-4">Payment Terms</th>
                <th className="py-3 px-4 text-right">Payable Balance</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSuppliers.map(s => (
                <tr key={s.id} className="hover:bg-slate-50/60 transition">
                  <td className="py-3.5 px-4 font-mono font-bold text-blue-700">{s.id}</td>
                  <td className="py-3.5 px-4 font-bold text-slate-900">{s.companyName}</td>
                  <td className="py-3.5 px-4 text-slate-700">{s.contactPerson}</td>
                  <td className="py-3.5 px-4 font-mono text-slate-600">{s.phone}</td>
                  <td className="py-3.5 px-4 font-mono text-slate-500">{s.ntn || '—'}</td>
                  <td className="py-3.5 px-4 text-slate-500">{s.paymentTerms}</td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-rose-700">
                    ₨ {s.currentBalance.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => openEditSupplierModal(s)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold text-[11px]"
                        title="Edit Supplier Phone & Address"
                      >
                        <Edit3 className="h-3 w-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => openPaySupplierModal(s)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 font-semibold text-[11px] whitespace-nowrap"
                      >
                        Pay Vendor
                      </button>
                      <button
                        onClick={() => setSelectedSupplier(s)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-[11px] whitespace-nowrap"
                      >
                        Ledger
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Supplier Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {editingSupplier ? `Edit Supplier (${editingSupplier.companyName})` : 'Add New Supplier / Distributor'}
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveSupplier} noValidate className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Company / Brand Name</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={e => setCompanyName(e.target.value)}
                  placeholder="e.g. Kenwood Home Appliances Ltd (optional)"
                  className="w-full rounded-xl border border-slate-200 p-2.5 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Contact Person &amp; Title</label>
                <input
                  type="text"
                  value={contactPerson}
                  onChange={e => setContactPerson(e.target.value)}
                  placeholder="e.g. Mian Waqar (Area Sales Mgr)"
                  className="w-full rounded-xl border border-slate-200 p-2.5"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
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
                  <label className="block text-slate-700 font-semibold mb-1">NTN Number</label>
                  <input
                    type="text"
                    value={ntn}
                    onChange={e => setNtn(e.target.value)}
                    placeholder="1234567-8"
                    className="w-full rounded-xl border border-slate-200 p-2.5 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Warehouse / Depot Address</label>
                  <input
                    type="text"
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                    placeholder="e.g. Multan Road Hub, Lahore"
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={e => setCity(e.target.value)}
                    placeholder="Lahore"
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Payment Terms</label>
                <input
                  type="text"
                  value={paymentTerms}
                  onChange={e => setPaymentTerms(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-2.5"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-blue-600 py-2.5 font-bold text-white hover:bg-blue-700 shadow-sm"
                >
                  Save Supplier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pay Supplier Modal */}
      {payingSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Record Vendor Payment Voucher</h3>
              <button
                type="button"
                onClick={() => { setPayingSupplier(null); setPayError(null); }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between gap-2">
              <div>
                <p className="font-bold text-slate-900">{payingSupplier.companyName}</p>
                <p className="text-rose-700 font-mono font-bold tabular-nums mt-1">
                  Outstanding Balance: ₨ {payingSupplier.currentBalance.toLocaleString()}
                </p>
              </div>
              {payingSupplier.currentBalance > 0 && (
                <button
                  type="button"
                  onClick={() => { setPayAmount(payingSupplier.currentBalance); setPayError(null); }}
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-slate-700 whitespace-nowrap"
                >
                  Fill Full Balance
                </button>
              )}
            </div>

            {payError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                <span>{payError}</span>
              </div>
            )}

            <form onSubmit={handleRecordPayment} noValidate className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Payment Amount (₨)</label>
                <input
                  type="number"
                  min={1}
                  value={payAmount || ''}
                  onChange={e => { setPayAmount(Number(e.target.value)); if (payError) setPayError(null); }}
                  placeholder="Enter amount paid to vendor"
                  className="w-full rounded-xl border border-slate-200 p-2.5 font-mono text-sm font-bold tabular-nums"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Payment Account</label>
                <select
                  value={payMethod}
                  onChange={e => setPayMethod(e.target.value as 'Cash' | 'Bank' | 'Cheque')}
                  className="w-full rounded-xl border border-slate-200 bg-white p-2.5"
                >
                  <option value="Bank">Meezan Bank - Current A/C (Online Transfer)</option>
                  <option value="Cash">Cash Drawer</option>
                  <option value="Cheque">Bank Cheque (Meezan Bank)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Narration / Cheque Ref</label>
                <input
                  type="text"
                  value={payNarration}
                  onChange={e => setPayNarration(e.target.value)}
                  placeholder="e.g. Paid online transfer ref # 99281"
                  className="w-full rounded-xl border border-slate-200 p-2.5"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { setPayingSupplier(null); setPayError(null); }}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-emerald-600 py-2.5 font-bold text-white hover:bg-emerald-700 shadow-sm"
                >
                  Post Payment Voucher
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Supplier Ledger Modal */}
      {selectedSupplier && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-3xl rounded-2xl bg-white p-6 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Supplier Ledger: {selectedSupplier.companyName}
                </h3>
                <p className="text-xs text-slate-500 font-mono">
                  NTN: {selectedSupplier.ntn || 'N/A'} • Payable Balance: ₨ {selectedSupplier.currentBalance.toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openPaySupplierModal(selectedSupplier)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs whitespace-nowrap"
                >
                  Pay Vendor
                </button>
                <button onClick={() => setSelectedSupplier(null)} className="text-slate-400 hover:text-slate-600">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Voucher #</th>
                    <th className="py-2.5 px-3">Description</th>
                    <th className="py-2.5 px-3 text-right">Debit (Paid)</th>
                    <th className="py-2.5 px-3 text-right">Credit (Purchased)</th>
                    <th className="py-2.5 px-3 text-right">Balance Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {supplierLedger.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50">
                      <td className="py-2.5 px-3 font-sans text-slate-600">{row.date}</td>
                      <td className="py-2.5 px-3 font-bold text-blue-700">{row.voucherNo}</td>
                      <td className="py-2.5 px-3 font-sans text-slate-800">{row.description}</td>
                      <td className="py-2.5 px-3 text-right text-emerald-700">{row.debit > 0 ? `₨ ${row.debit.toLocaleString()}` : '—'}</td>
                      <td className="py-2.5 px-3 text-right text-slate-900">{row.credit > 0 ? `₨ ${row.credit.toLocaleString()}` : '—'}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-rose-700">₨ {row.balance.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
