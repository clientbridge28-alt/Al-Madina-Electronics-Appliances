import React, { useState, useEffect } from 'react';
import { 
  FileInput, Plus, Search, Truck, Calendar, 
  CheckCircle, ArrowUpRight, DollarSign, X, Trash2, Printer, RotateCcw, AlertCircle,
  Phone, MapPin, ChevronDown, ChevronUp, Edit3
} from 'lucide-react';
import { 
  getPurchases, getPurchaseReturns, getSuppliers, getProducts, saveSupplier,
  createPurchaseInvoice, createPurchaseReturn, getSettings, getActiveUser, subscribeToDatabase 
} from '../../services/storage';
import { PurchaseInvoice, PurchaseItem, PurchaseReturnItem, PurchaseUnitDetail, Supplier } from '../../types/erp';
import { Badge } from '../common/Badge';

export const PurchasesView: React.FC = () => {
  const [, setDbTick] = useState(0);
  useEffect(() => subscribeToDatabase(() => setDbTick(t => t + 1)), []);

  const purchases = getPurchases();
  const purchaseReturns = getPurchaseReturns();
  const suppliers = getSuppliers();
  const products = getProducts();
  const settings = getSettings();

  const [activeTab, setActiveTab] = useState<'purchases' | 'returns'>('purchases');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [showQuickSupplierModal, setShowQuickSupplierModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<PurchaseInvoice | null>(null);
  const [notice, setNotice] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [expandedUnitRows, setExpandedUnitRows] = useState<Record<number, boolean>>({});
  const [unitRowLimits, setUnitRowLimits] = useState<Record<number, number>>({});
  const [bulkUnitsRaw, setBulkUnitsRaw] = useState<Record<number, string>>({});

  // Quick Supplier Form (Add or Edit)
  const [editingQuickSupplier, setEditingQuickSupplier] = useState<Supplier | null>(null);
  const [quickSuppCompany, setQuickSuppCompany] = useState('');
  const [quickSuppContact, setQuickSuppContact] = useState('');
  const [quickSuppPhone, setQuickSuppPhone] = useState('');
  const [quickSuppCity, setQuickSuppCity] = useState('Lahore');
  const [quickSuppAddress, setQuickSuppAddress] = useState('');

  // Purchase Return state
  const [returnPurchaseId, setReturnPurchaseId] = useState('');
  const [returnMethod, setReturnMethod] = useState<'Deduct Payable' | 'Cash Refund' | 'Bank Refund'>('Deduct Payable');
  const [returnRemarks, setReturnRemarks] = useState('');
  const [returnItems, setReturnItems] = useState<PurchaseReturnItem[]>([]);

  // Form state
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id || '');
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [warehouse, setWarehouse] = useState('Main Showroom Floor');
  const [freightCharges, setFreightCharges] = useState(0);
  const [paidAmount, setPaidAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'Bank Transfer' | 'Cheque' | 'Credit'>('Credit');
  const [notes, setNotes] = useState('');

  // Items
  const [items, setItems] = useState<PurchaseItem[]>([
    {
      productId: products[0]?.id || '',
      productName: products[0]?.name || '',
      brand: products[0]?.brand || '',
      modelNumber: products[0]?.modelNumber || '',
      quantity: 1,
      purchasePrice: products[0]?.purchasePrice || 0,
      total: products[0]?.purchasePrice || 0,
      serialNumbers: [],
      unitDetails: [],
    }
  ]);

  useEffect(() => {
    if (!supplierId && suppliers.length > 0) {
      setSupplierId(suppliers[0].id);
    }
  }, [suppliers.length, supplierId]);

  useEffect(() => {
    if (products.length > 0 && items.length === 1 && !items[0].productId) {
      const p = products[0];
      const q = Math.max(1, items[0].quantity || 1);
      setItems([
        {
          productId: p.id,
          productName: p.name,
          brand: p.brand,
          modelNumber: p.modelNumber,
          quantity: q,
          purchasePrice: p.purchasePrice,
          total: p.purchasePrice * q,
          serialNumbers: [],
          unitDetails: [],
        },
      ]);
    }
  }, [products.length, items]);

  // Calculations
  const subTotal = items.reduce((sum, i) => sum + i.total, 0);
  const grandTotal = subTotal + Number(freightCharges || 0);
  const effectivePaidAmount = paymentMethod === 'Credit' ? 0 : Math.min(grandTotal, Math.max(0, Number(paidAmount || 0)));
  const remainingBalance = Math.max(0, grandTotal - effectivePaidAmount);
  const selectedSupplierObj = suppliers.find(s => s.id === supplierId) || null;

  const resizeUnitDetails = (existing: PurchaseUnitDetail[] | undefined, count: number): PurchaseUnitDetail[] => {
    const safeCount = Math.max(1, Math.round(count || 1));
    const current = existing ? [...existing] : [];
    while (current.length < safeCount) {
      current.push({ serialNumber: '', engineNumber: '', chassisNumber: '', registrationNumber: '' });
    }
    return current.slice(0, safeCount);
  };

  const handleAddItemRow = () => {
    if (products.length === 0) return;
    const p = products[0];
    setItems([
      ...items,
      {
        productId: p.id,
        productName: p.name,
        brand: p.brand,
        modelNumber: p.modelNumber,
        quantity: 1,
        purchasePrice: p.purchasePrice,
        total: p.purchasePrice,
        serialNumbers: [],
        unitDetails: [{ serialNumber: '', engineNumber: '', chassisNumber: '', registrationNumber: '' }],
      }
    ]);
  };

  const handleUpdateItem = (index: number, field: string, val: any) => {
    setItems(prev => {
      const copy = [...prev];
      const target = { ...copy[index] };

      if (field === 'productId') {
        const prod = products.find(p => p.id === val);
        if (prod) {
          target.productId = prod.id;
          target.productName = prod.name;
          target.brand = prod.brand;
          target.modelNumber = prod.modelNumber;
          target.purchasePrice = prod.purchasePrice;
          target.total = prod.purchasePrice * Math.max(1, target.quantity || 1);
          const isVehicleOrTracked =
            /bike|motorcycle|70cc|125cc|150cc|unique|honda|cd|scooter|vehicle/i.test(
              `${prod.category} ${prod.name} ${prod.brand}`
            );
          if (isVehicleOrTracked) {
            setExpandedUnitRows(prevRows => ({ ...prevRows, [index]: true }));
          }
        }
      } else if (field === 'quantity') {
        const parsed = Math.max(0, Math.round(Number(val) || 0));
        target.quantity = parsed;
        target.total = Math.max(1, parsed) * target.purchasePrice;
      } else if (field === 'purchasePrice') {
        const p = Math.max(0, Number(val) || 0);
        target.purchasePrice = p;
        target.total = p * Math.max(1, target.quantity || 1);
      } else if (field === 'serialsRaw') {
        const parsed = (val as string).split(',').map(s => s.trim()).filter(Boolean);
        target.serialNumbers = parsed;
        const resized = resizeUnitDetails(target.unitDetails, Math.max(target.quantity, parsed.length));
        parsed.forEach((sn, i) => {
          if (resized[i]) resized[i] = { ...resized[i], serialNumber: sn };
        });
        target.unitDetails = resized;
      }

      copy[index] = target;
      return copy;
    });
  };

  const handleApplyBulkUnits = (itemIdx: number, rawText: string) => {
    setBulkUnitsRaw(prev => ({ ...prev, [itemIdx]: rawText }));
    const lines = rawText
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    setItems(prev => {
      const copy = [...prev];
      const target = { ...copy[itemIdx] };
      const parsedDetails: PurchaseUnitDetail[] = lines.map((line, idx) => {
        const parts = line.split(/[,\t|/]+/).map(s => s.trim());
        const engineNumber = parts[0] || '';
        const chassisNumber = parts[1] || '';
        const registrationNumber = parts[2] || '';
        const serialNumber = parts[3] || engineNumber || chassisNumber || `UNIT-${idx + 1}`;
        return { serialNumber, engineNumber, chassisNumber, registrationNumber };
      });
      target.unitDetails = parsedDetails;
      target.serialNumbers = parsedDetails.map(d => (d.serialNumber || '').trim()).filter(Boolean);
      if (parsedDetails.length > target.quantity) {
        target.quantity = parsedDetails.length;
        target.total = target.quantity * target.purchasePrice;
      }
      copy[itemIdx] = target;
      return copy;
    });
  };

  const handleUpdateUnitDetail = (
    itemIdx: number,
    unitIdx: number,
    field: keyof PurchaseUnitDetail,
    val: string
  ) => {
    setItems(prev => {
      const copy = [...prev];
      const target = { ...copy[itemIdx] };
      const requiredLen = Math.max(unitIdx + 1, Math.min(Math.max(1, target.quantity), Math.max(unitIdx + 1, target.unitDetails?.length || 1)));
      const details = resizeUnitDetails(target.unitDetails, requiredLen);
      details[unitIdx] = { ...details[unitIdx], [field]: val };
      target.unitDetails = details;
      target.serialNumbers = details
        .map(d => (d.serialNumber || d.engineNumber || d.chassisNumber || '').trim())
        .filter(Boolean);
      copy[itemIdx] = target;
      return copy;
    });
  };

  const handleRemoveRow = (index: number) => {
    if (items.length <= 1) return;
    setItems(items.filter((_, i) => i !== index));
  };

  const openQuickSupplierAdd = () => {
    setEditingQuickSupplier(null);
    setQuickSuppCompany('');
    setQuickSuppContact('');
    setQuickSuppPhone('');
    setQuickSuppCity(settings.city || 'Lahore');
    setQuickSuppAddress('');
    setShowQuickSupplierModal(true);
  };

  const openQuickSupplierEdit = (supp: Supplier) => {
    setEditingQuickSupplier(supp);
    setQuickSuppCompany(supp.companyName);
    setQuickSuppContact(supp.contactPerson || '');
    setQuickSuppPhone(supp.phone || '');
    setQuickSuppCity(supp.city || 'Lahore');
    setQuickSuppAddress(supp.address || '');
    setShowQuickSupplierModal(true);
  };

  const handleCreateQuickSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCompany = quickSuppCompany.trim() || quickSuppContact.trim() || `Vendor ${Date.now().toString().slice(-4)}`;
    const cleanPhone = quickSuppPhone.trim() || 'N/A';
    const savedSupp: Supplier = {
      ...(editingQuickSupplier || {}),
      id: editingQuickSupplier ? editingQuickSupplier.id : `SUPP-${Date.now().toString().slice(-4)}`,
      companyName: cleanCompany,
      contactPerson: quickSuppContact.trim() || cleanCompany,
      phone: cleanPhone,
      address: quickSuppAddress.trim() || quickSuppCity.trim() || 'Lahore',
      city: quickSuppCity.trim() || 'Lahore',
      openingBalance: editingQuickSupplier ? editingQuickSupplier.openingBalance : 0,
      currentBalance: editingQuickSupplier ? editingQuickSupplier.currentBalance : 0,
      paymentTerms: editingQuickSupplier ? editingQuickSupplier.paymentTerms : 'Credit / 30 Days',
      createdAt: editingQuickSupplier ? editingQuickSupplier.createdAt : new Date().toISOString().split('T')[0],
    };
    saveSupplier(savedSupp);
    setSupplierId(savedSupp.id);
    setEditingQuickSupplier(null);
    setShowQuickSupplierModal(false);
    setQuickSuppCompany('');
    setQuickSuppContact('');
    setQuickSuppPhone('');
    setQuickSuppAddress('');
  };

  const handleSavePurchase = (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    let supp = suppliers.find(s => s.id === supplierId);
    if (!supp) {
      if (suppliers.length > 0) {
        supp = suppliers[0];
      } else {
        const autoSupp: Supplier = {
          id: `SUPP-${Date.now().toString().slice(-4)}`,
          companyName: 'General Vendor',
          contactPerson: 'General Vendor',
          phone: 'N/A',
          address: settings.city || 'Lahore',
          city: settings.city || 'Lahore',
          openingBalance: 0,
          currentBalance: 0,
          paymentTerms: 'Cash / Credit',
          createdAt: new Date().toISOString().split('T')[0],
        };
        saveSupplier(autoSupp);
        supp = autoSupp;
      }
    }

    const validRows = items.filter(it => Boolean(it.productId));
    if (validRows.length === 0) {
      setModalError('Please add at least one product from your Catalog first.');
      return;
    }

    const invNum = `${settings.purchasePrefix}${Date.now().toString().slice(-4)}`;
    const safeDate = invoiceDate || new Date().toISOString().split('T')[0];

    try {
      const sanitizedItems: PurchaseItem[] = validRows.map(it => {
        const safeQty = Math.max(1, Math.round(Number(it.quantity) || 1));
        const safeCost = Math.max(0, Number(it.purchasePrice) || 0);
        const cleanDetails = (it.unitDetails || [])
          .slice(0, safeQty)
          .filter(
            u =>
              Boolean(u.serialNumber?.trim()) ||
              Boolean(u.engineNumber?.trim()) ||
              Boolean(u.chassisNumber?.trim()) ||
              Boolean(u.registrationNumber?.trim())
          );
        const cleanSerials = cleanDetails.length > 0
          ? cleanDetails.map(d => (d.serialNumber || d.engineNumber || d.chassisNumber || '').trim()).filter(Boolean)
          : (it.serialNumbers || []);
        return {
          ...it,
          quantity: safeQty,
          purchasePrice: safeCost,
          total: safeQty * safeCost,
          serialNumbers: cleanSerials,
          ...(cleanDetails.length > 0 ? { unitDetails: cleanDetails } : {}),
        };
      });

      const computedSubTotal = sanitizedItems.reduce((sum, i) => sum + i.total, 0);
      const computedGrandTotal = computedSubTotal + Number(freightCharges || 0);
      const computedPaid = paymentMethod === 'Credit' ? 0 : Math.min(computedGrandTotal, Math.max(0, Number(paidAmount || 0)));
      const computedBal = Math.max(0, computedGrandTotal - computedPaid);

      createPurchaseInvoice({
        invoiceNumber: invNum,
        supplierId: supp.id,
        supplierName: supp.companyName,
        supplierPhone: supp.phone,
        supplierAddress: supp.address,
        date: safeDate,
        items: sanitizedItems,
        subTotal: computedSubTotal,
        discount: 0,
        tax: 0,
        freightCharges: Number(freightCharges || 0),
        grandTotal: computedGrandTotal,
        paidAmount: computedPaid,
        remainingBalance: computedBal,
        paymentMethod,
        status: 'Received',
        notes
      });

      setShowCreateModal(false);
      setPaidAmount(0);
      setFreightCharges(0);
      setNotes('');
      setExpandedUnitRows({});
      setUnitRowLimits({});
      setBulkUnitsRaw({});
      setNotice({
        type: 'success',
        text: `Purchase Invoice #${invNum} posted (${paymentMethod === 'Credit' || computedBal > 0 ? `Vendor Payable: ₨ ${computedBal.toLocaleString()}` : 'Paid in Full'}). Stock & vendor ledger updated.`,
      });
    } catch (err: any) {
      setModalError(err?.message || 'Could not post purchase invoice.');
    }
  };

  const handleOpenReturnModal = (preset?: PurchaseInvoice) => {
    const target = preset || purchases.find(p => p.status !== 'Returned');
    if (target) {
      setReturnPurchaseId(target.id);
      setReturnItems(
        target.items.map(i => ({
          productId: i.productId,
          productName: i.productName,
          quantity: i.quantity,
          purchasePrice: i.purchasePrice,
          total: i.quantity * i.purchasePrice,
          serialNumber: i.serialNumbers?.[0],
          reason: 'Defective / Vendor return',
        }))
      );
      setReturnMethod(target.remainingBalance > 0 ? 'Deduct Payable' : 'Bank Refund');
    } else {
      setReturnPurchaseId('');
      setReturnItems([]);
    }
    setReturnRemarks('');
    setShowReturnModal(true);
  };

  const handleSelectReturnPurchase = (id: string) => {
    setReturnPurchaseId(id);
    const pur = purchases.find(p => p.id === id);
    if (pur) {
      setReturnItems(
        pur.items.map(i => ({
          productId: i.productId,
          productName: i.productName,
          quantity: i.quantity,
          purchasePrice: i.purchasePrice,
          total: i.quantity * i.purchasePrice,
          serialNumber: i.serialNumbers?.[0],
          reason: 'Defective / Vendor return',
        }))
      );
    }
  };

  const handleSubmitPurchaseReturn = (e: React.FormEvent) => {
    e.preventDefault();
    const orig = purchases.find(p => p.id === returnPurchaseId);
    const validItems = returnItems.filter(i => i.quantity > 0);
    if (!orig || validItems.length === 0) {
      setNotice({ type: 'error', text: 'Select a valid purchase invoice and at least one item to return.' });
      return;
    }
    const total = validItems.reduce((sum, i) => sum + i.total, 0);
    try {
      const created = createPurchaseReturn({
        returnNumber: `PRTN-${Date.now().toString().slice(-5)}`,
        originalPurchaseNo: orig.invoiceNumber,
        supplierId: orig.supplierId,
        supplierName: orig.supplierName,
        date: new Date().toISOString().split('T')[0],
        items: validItems,
        grandTotal: total,
        refundMethod: returnMethod,
        remarks: returnRemarks,
      });
      setShowReturnModal(false);
      setActiveTab('returns');
      setNotice({ type: 'success', text: `Purchase Return #${created.returnNumber} recorded (PKR ${created.grandTotal.toLocaleString()}). Stock & payable updated.` });
    } catch (err: any) {
      setNotice({ type: 'error', text: err?.message || 'Could not record purchase return.' });
    }
  };

  const filteredPurchases = purchases.filter(p => 
    p.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.supplierName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">
            Purchase Invoices & Consignments
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Record supplier orders, stock intake, landed freight, purchase returns & payable balances
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => handleOpenReturnModal()}
            className="flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 px-3.5 py-2.5 text-xs font-bold text-amber-900 transition"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Purchase Return</span>
          </button>

          <button
            onClick={() => {
              if (!supplierId && suppliers.length > 0) {
                setSupplierId(suppliers[0].id);
              }
              if (products.length > 0 && items.length === 1 && !items[0].productId) {
                const p = products[0];
                setItems([
                  {
                    productId: p.id,
                    productName: p.name,
                    brand: p.brand,
                    modelNumber: p.modelNumber,
                    quantity: 5,
                    purchasePrice: p.purchasePrice,
                    total: p.purchasePrice * 5,
                    serialNumbers: [],
                    unitDetails: Array.from({ length: 5 }, () => ({
                      serialNumber: '',
                      engineNumber: '',
                      chassisNumber: '',
                      registrationNumber: '',
                    })),
                  },
                ]);
              }
              setShowCreateModal(true);
            }}
            className="flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition active:scale-98"
          >
            <Plus className="h-4 w-4" />
            <span>Create Purchase Invoice</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
          notice.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-900' : 'bg-emerald-50 border-emerald-200 text-emerald-900'
        }`}>
          <div className="flex items-center gap-2">
            {notice.type === 'error' ? <AlertCircle className="h-4 w-4 text-rose-600" /> : <CheckCircle className="h-4 w-4 text-emerald-600" />}
            <span>{notice.text}</span>
          </div>
          <button onClick={() => setNotice(null)} className="text-slate-400 hover:text-slate-700"><X className="h-4 w-4" /></button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2">
        <button
          onClick={() => setActiveTab('purchases')}
          className={`px-4 py-2 rounded-xl text-xs font-bold ${
            activeTab === 'purchases' ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-700'
          }`}
        >
          Purchase Consignments ({purchases.length})
        </button>
        <button
          onClick={() => setActiveTab('returns')}
          className={`px-4 py-2 rounded-xl text-xs font-bold ${
            activeTab === 'returns' ? 'bg-amber-600 text-white' : 'bg-white border border-slate-200 text-slate-700'
          }`}
        >
          Purchase Returns / Debit Notes ({purchaseReturns.length})
        </button>
      </div>

      {activeTab === 'returns' ? (
        <div className="rounded-2xl bg-white border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
                <tr>
                  <th className="py-3 px-4">Return #</th>
                  <th className="py-3 px-4">Original Purchase</th>
                  <th className="py-3 px-4">Supplier</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Items</th>
                  <th className="py-3 px-4">Settlement</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {purchaseReturns.map(r => (
                  <tr key={r.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-mono font-bold text-amber-700">{r.returnNumber}</td>
                    <td className="py-3 px-4 font-mono text-blue-700">{r.originalPurchaseNo}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{r.supplierName}</td>
                    <td className="py-3 px-4 text-slate-500">{r.date}</td>
                    <td className="py-3 px-4 text-slate-600">{r.items.map(i => `${i.productName} (x${i.quantity})`).join(', ')}</td>
                    <td className="py-3 px-4"><span className="px-2 py-0.5 rounded bg-slate-100 font-semibold">{r.refundMethod}</span></td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-amber-800">₨ {r.grandTotal.toLocaleString()}</td>
                  </tr>
                ))}
                {purchaseReturns.length === 0 && (
                  <tr><td colSpan={7} className="p-8 text-center text-slate-400">No purchase returns recorded yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <>

      {/* Purchases List */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by invoice # or supplier..."
              className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2 text-xs focus:outline-none focus:border-blue-600"
            />
          </div>
          <span className="text-xs text-slate-400 font-medium">
            Total Invoices: {filteredPurchases.length}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Supplier</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Items Summary</th>
                <th className="py-3 px-4 text-right">Grand Total</th>
                <th className="py-3 px-4 text-right">Paid Amount</th>
                <th className="py-3 px-4 text-right">Balance Due</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPurchases.map(p => (
                <tr key={p.id} className="hover:bg-slate-50/60 transition">
                  <td className="py-3.5 px-4 font-mono font-bold text-blue-700">{p.invoiceNumber}</td>
                  <td className="py-3.5 px-4 font-semibold text-slate-900">{p.supplierName}</td>
                  <td className="py-3.5 px-4 text-slate-500">{p.date}</td>
                  <td className="py-3.5 px-4 text-slate-600">
                    {p.items.map(i => `${i.productName} (x${i.quantity})`).join(', ')}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                    ₨ {p.grandTotal.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-emerald-700 font-semibold">
                    ₨ {p.paidAmount.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-rose-700">
                    ₨ {p.remainingBalance.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <Badge variant={p.status === 'Received' ? 'success' : 'neutral'} size="sm">
                      {p.status}
                    </Badge>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => setSelectedInvoice(p)}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium text-[11px]"
                    >
                      View Slip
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

      {/* Create Purchase Invoice Modal (NextERP Screenshot style) */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-4xl rounded-2xl bg-white p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Create Purchase Invoice</h3>
                <p className="text-xs text-slate-400">Cash / Credit (Udhar) Consignment Intake & Per-Unit Vehicle / Serial Tracking</p>
              </div>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            {modalError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleSavePurchase} noValidate className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-700 font-semibold">Vendor / Supplier</label>
                    <div className="flex items-center gap-2">
                      {selectedSupplierObj && (
                        <button
                          type="button"
                          onClick={() => openQuickSupplierEdit(selectedSupplierObj)}
                          className="inline-flex items-center gap-1 text-indigo-700 hover:underline font-bold text-[11px]"
                        >
                          <Edit3 className="h-3 w-3" />
                          <span>Edit Info</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={openQuickSupplierAdd}
                        className="text-blue-600 hover:underline font-bold text-[11px]"
                      >
                        + Quick Vendor
                      </button>
                    </div>
                  </div>
                  <select
                    value={supplierId}
                    onChange={e => setSupplierId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 focus:outline-none focus:border-blue-600"
                  >
                    <option value="">{suppliers.length === 0 ? 'General Vendor (Auto)' : 'Select Vendor...'}</option>
                    {suppliers.map(s => (
                      <option key={s.id} value={s.id}>{s.companyName}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Invoice Date</label>
                  <input
                    type="date"
                    value={invoiceDate}
                    onChange={e => setInvoiceDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-2.5 focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Target Warehouse</label>
                  <input
                    type="text"
                    value={warehouse}
                    onChange={e => setWarehouse(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-2.5 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              {/* Selected Supplier Phone & Address Strip */}
              {selectedSupplierObj && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-700">
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Phone className="h-3.5 w-3.5 text-blue-600" />
                      {selectedSupplierObj.phone || 'No phone'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-500" />
                      {selectedSupplierObj.address}{selectedSupplierObj.city ? `, ${selectedSupplierObj.city}` : ''}
                    </span>
                  </div>
                  <span className="font-mono font-bold text-rose-700">
                    Current Payable: ₨ {selectedSupplierObj.currentBalance.toLocaleString()}
                  </span>
                </div>
              )}

              {/* Items Line Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">Consignment Items</span>
                  <button
                    type="button"
                    onClick={handleAddItemRow}
                    className="flex items-center gap-1 text-blue-600 hover:text-blue-800 font-bold text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Item Line
                  </button>
                </div>

                <div className="p-3 space-y-3">
                  {items.map((item, idx) => {
                    const isUnitsExpanded = Boolean(expandedUnitRows[idx]);
                    const safeQty = Math.max(1, item.quantity || 1);
                    const rowLimit = Math.min(safeQty, unitRowLimits[idx] || 25);
                    const unitRows = isUnitsExpanded ? resizeUnitDetails(item.unitDetails, rowLimit) : [];

                    return (
                    <div key={idx} className="p-3 rounded-xl bg-slate-50/60 border border-slate-200 space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                        <div className="sm:col-span-2">
                          <label className="block text-[10px] text-slate-500 font-bold uppercase mb-0.5">Product</label>
                          <select
                            value={item.productId}
                            onChange={e => handleUpdateItem(idx, 'productId', e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs"
                          >
                            <option value="">{products.length === 0 ? 'No products found' : 'Select Product...'}</option>
                            {products.map(p => (
                              <option key={p.id} value={p.id}>{p.brand} - {p.name}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] text-slate-500 font-bold uppercase mb-0.5">Quantity (No Limit)</label>
                          <input
                            type="number"
                            min={1}
                            value={item.quantity === 0 ? '' : item.quantity}
                            placeholder="1, 50, 1000..."
                            onChange={e => handleUpdateItem(idx, 'quantity', e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs font-mono font-bold tabular-nums"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] text-slate-500 font-bold uppercase mb-0.5">Purchase Rate (₨)</label>
                          <input
                            type="number"
                            min={0}
                            value={item.purchasePrice || ''}
                            placeholder="0"
                            onChange={e => handleUpdateItem(idx, 'purchasePrice', e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs font-mono font-bold tabular-nums"
                          />
                        </div>
                      </div>

                      {/* Quick serials input + Per-Unit Vehicle/Serial Toggle */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/50">
                        <input
                          type="text"
                          placeholder="Quick Serials (comma-separated, optional)"
                          onChange={e => handleUpdateItem(idx, 'serialsRaw', e.target.value)}
                          className="flex-1 min-w-[200px] rounded-lg border border-slate-200 bg-white p-1.5 text-xs font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => setExpandedUnitRows(prev => ({ ...prev, [idx]: !prev[idx] }))}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1.5 text-[11px] font-bold text-indigo-800 whitespace-nowrap"
                        >
                          {isUnitsExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                          <span>Engine / Chassis / Reg # ({safeQty} units)</span>
                        </button>
                        <span className="font-mono font-bold text-slate-900 text-xs shrink-0 tabular-nums">
                          Total: ₨ {item.total.toLocaleString()}
                        </span>
                        {items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveRow(idx)}
                            className="p-1 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      {/* Expandable Per-Unit Engine, Chassis, Reg #, Serial Table + Bulk Paste */}
                      {isUnitsExpanded && (
                        <div className="mt-2 rounded-xl border border-indigo-200 bg-white p-3 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold uppercase text-indigo-800">
                            <span>Motorcycles / Serialized Units — Engine # &amp; Chassis # ({unitRows.length} of {safeQty} shown)</span>
                            {rowLimit < safeQty && (
                              <button
                                type="button"
                                onClick={() => setUnitRowLimits(prev => ({ ...prev, [idx]: Math.min(safeQty, rowLimit + 25) }))}
                                className="rounded-md bg-indigo-100 hover:bg-indigo-200 px-2 py-0.5 text-[10px] font-bold text-indigo-900"
                              >
                                + Show Next 25 Rows
                              </button>
                            )}
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                              Fast Bulk Paste (one bike per line: Engine #, Chassis #, Reg #):
                            </label>
                            <textarea
                              rows={2}
                              value={bulkUnitsRaw[idx] || ''}
                              onChange={e => handleApplyBulkUnits(idx, e.target.value)}
                              placeholder={'ENG-1001, CHS-2001\nENG-1002, CHS-2002'}
                              className="w-full rounded-lg border border-slate-200 p-1.5 text-[11px] font-mono focus:outline-none focus:border-indigo-500"
                            />
                          </div>
                          <div className="max-h-56 overflow-y-auto space-y-1.5">
                            {unitRows.map((u, uIdx) => (
                              <div key={uIdx} className="grid grid-cols-1 sm:grid-cols-9 gap-1.5 items-center text-[11px]">
                                <span className="font-mono font-bold text-slate-500 sm:col-span-1">#{uIdx + 1}</span>
                                <input
                                  type="text"
                                  value={u.engineNumber || ''}
                                  onChange={e => handleUpdateUnitDetail(idx, uIdx, 'engineNumber', e.target.value)}
                                  placeholder="Engine #"
                                  className="sm:col-span-2 rounded-md border border-slate-200 px-2 py-1 font-mono"
                                />
                                <input
                                  type="text"
                                  value={u.chassisNumber || ''}
                                  onChange={e => handleUpdateUnitDetail(idx, uIdx, 'chassisNumber', e.target.value)}
                                  placeholder="Chassis #"
                                  className="sm:col-span-2 rounded-md border border-slate-200 px-2 py-1 font-mono"
                                />
                                <input
                                  type="text"
                                  value={u.registrationNumber || ''}
                                  onChange={e => handleUpdateUnitDetail(idx, uIdx, 'registrationNumber', e.target.value)}
                                  placeholder="Reg # (Optional)"
                                  className="sm:col-span-2 rounded-md border border-slate-200 px-2 py-1 font-mono"
                                />
                                <input
                                  type="text"
                                  value={u.serialNumber || ''}
                                  onChange={e => handleUpdateUnitDetail(idx, uIdx, 'serialNumber', e.target.value)}
                                  placeholder="Serial / IMEI"
                                  className="sm:col-span-2 rounded-md border border-slate-200 px-2 py-1 font-mono"
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                    );
                  })}
                </div>
              </div>

              {/* Bottom calculations */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="space-y-3">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Purchase Mode (Cash vs Credit / Udhar)</label>
                    <div className="grid grid-cols-2 gap-2 mb-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentMethod('Credit');
                          setPaidAmount(0);
                        }}
                        className={`py-2 rounded-xl text-xs font-bold border transition ${
                          paymentMethod === 'Credit'
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        Credit (Udhar)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentMethod('Cash');
                          setPaidAmount(grandTotal);
                        }}
                        className={`py-2 rounded-xl text-xs font-bold border transition ${
                          paymentMethod !== 'Credit'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        Cash / Bank Paid
                      </button>
                    </div>
                    <select
                      value={paymentMethod}
                      onChange={e => {
                        const mode = e.target.value as 'Cash' | 'Bank Transfer' | 'Cheque' | 'Credit';
                        setPaymentMethod(mode);
                        if (mode === 'Credit') setPaidAmount(0);
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs font-semibold"
                    >
                      <option value="Credit">Credit (Udhar - Posts to Vendor Ledger)</option>
                      <option value="Cash">Cash Drawer</option>
                      <option value="Bank Transfer">Meezan Bank Online / Transfer</option>
                      <option value="Cheque">Bank Cheque</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Notes &amp; Supplier Delivery Challan #</label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                      placeholder="Enter goods receiving notes or transport info..."
                      className="w-full rounded-xl border border-slate-200 p-2.5 text-xs focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 font-mono text-xs">
                  <div className="flex justify-between font-sans text-slate-600">
                    <span>Subtotal:</span>
                    <span>₨ {subTotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center font-sans text-slate-600">
                    <span>Freight / Transport (₨):</span>
                    <input
                      type="number"
                      min={0}
                      value={freightCharges || ''}
                      onChange={e => setFreightCharges(Number(e.target.value) || 0)}
                      placeholder="0"
                      className="w-24 rounded border border-slate-200 bg-white p-1 text-right font-mono"
                    />
                  </div>
                  <div className="flex justify-between font-sans text-sm font-extrabold text-slate-900 py-1 border-t border-slate-200">
                    <span>Grand Total:</span>
                    <span className="text-blue-700">₨ {grandTotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center font-sans text-emerald-700">
                    <div className="flex items-center gap-2">
                      <span>Amount Paid (₨):</span>
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentMethod('Credit');
                          setPaidAmount(0);
                        }}
                        className="px-1.5 py-0.5 rounded bg-amber-100 hover:bg-amber-200 text-amber-900 text-[10px] font-bold"
                      >
                        Udhar (₨ 0)
                      </button>
                    </div>
                    <input
                      type="number"
                      min={0}
                      disabled={paymentMethod === 'Credit'}
                      value={effectivePaidAmount || ''}
                      onChange={e => setPaidAmount(Number(e.target.value) || 0)}
                      placeholder="0"
                      className="w-28 rounded border border-slate-200 bg-white p-1 text-right font-mono font-bold text-emerald-800 disabled:bg-slate-100 disabled:text-slate-400"
                    />
                  </div>
                  <div className="flex justify-between font-sans text-rose-700 font-bold border-t border-slate-200 pt-1">
                    <span>Remaining Payable:</span>
                    <span>₨ {remainingBalance.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-blue-600 py-2.5 font-bold text-white hover:bg-blue-700 shadow-sm"
                >
                  Save & Post Purchase Consignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Supplier Modal (Add / Edit) */}
      {showQuickSupplierModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h4 className="text-sm font-bold text-slate-900">
                {editingQuickSupplier ? `Edit Supplier (${editingQuickSupplier.companyName})` : 'Quick Register Supplier'}
              </h4>
              <button onClick={() => setShowQuickSupplierModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateQuickSupplier} noValidate className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Vendor / Company Name</label>
                <input
                  type="text"
                  value={quickSuppCompany}
                  onChange={e => setQuickSuppCompany(e.target.value)}
                  placeholder="e.g. Unique Motorcycles / Haier Lahore (optional)"
                  className="w-full rounded-xl border border-slate-200 p-2.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contact Person</label>
                  <input
                    type="text"
                    value={quickSuppContact}
                    onChange={e => setQuickSuppContact(e.target.value)}
                    placeholder="e.g. Haji Rashid"
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mobile / Phone</label>
                  <input
                    type="text"
                    value={quickSuppPhone}
                    onChange={e => setQuickSuppPhone(e.target.value)}
                    placeholder="0300-1234567"
                    className="w-full rounded-xl border border-slate-200 p-2.5 font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={quickSuppCity}
                    onChange={e => setQuickSuppCity(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Address / Market</label>
                  <input
                    type="text"
                    value={quickSuppAddress}
                    onChange={e => setQuickSuppAddress(e.target.value)}
                    placeholder="e.g. Hall Road / McLeod Road"
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowQuickSupplierModal(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-2 font-medium text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-blue-600 hover:bg-blue-700 py-2 font-bold text-white"
                >
                  Save & Select Supplier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Slip Viewer Modal */}
      {selectedInvoice && (() => {
        const suppInfo = suppliers.find(s => s.id === selectedInvoice.supplierId);
        const phone = selectedInvoice.supplierPhone || suppInfo?.phone;
        const addr = selectedInvoice.supplierAddress || (suppInfo ? `${suppInfo.address}${suppInfo.city ? `, ${suppInfo.city}` : ''}` : '');
        return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">Purchase Invoice #{selectedInvoice.invoiceNumber}</h3>
              <button onClick={() => setSelectedInvoice(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-slate-50">
                <div>
                  <p className="text-slate-400 text-[10px] uppercase">Supplier</p>
                  <p className="font-bold text-slate-900">{selectedInvoice.supplierName}</p>
                  {phone && <p className="text-[11px] font-mono text-slate-600">{phone}</p>}
                  {addr && <p className="text-[11px] text-slate-500">{addr}</p>}
                </div>
                <div className="text-right">
                  <p className="text-slate-400 text-[10px] uppercase">Date & Mode</p>
                  <p className="font-bold text-slate-900">{selectedInvoice.date}</p>
                  <p className="text-[11px] text-slate-500">{selectedInvoice.paymentMethod}</p>
                </div>
              </div>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl p-2 max-h-60 overflow-y-auto">
                {selectedInvoice.items.map((i, idx) => (
                  <div key={idx} className="py-2 flex justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-800">{i.productName}</p>
                      <p className="text-[10px] text-slate-400">Qty: {i.quantity} @ ₨ {i.purchasePrice.toLocaleString()}</p>
                      {(i.unitDetails?.length || 0) > 0 && (
                        <div className="mt-1 space-y-0.5 text-[10px] font-mono text-indigo-700">
                          {i.unitDetails!.map((u, uIdx) => (
                            <p key={uIdx}>
                              #{uIdx + 1}: {[u.serialNumber && `SN:${u.serialNumber}`, u.engineNumber && `Eng:${u.engineNumber}`, u.chassisNumber && `Chs:${u.chassisNumber}`, u.registrationNumber && `Reg:${u.registrationNumber}`].filter(Boolean).join(' • ')}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                    <span className="font-mono font-bold text-slate-900 shrink-0">₨ {i.total.toLocaleString()}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-1 font-mono text-right pt-2 border-t border-slate-200">
                <p>Grand Total: <strong>₨ {selectedInvoice.grandTotal.toLocaleString()}</strong></p>
                <p className="text-emerald-700">Paid: ₨ {selectedInvoice.paidAmount.toLocaleString()}</p>
                <p className="text-rose-700 font-bold">Balance: ₨ {selectedInvoice.remainingBalance.toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>
        );
      })()}

      {/* Purchase Return Modal */}
      {showReturnModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Create Purchase Return (Debit Note)</h3>
              <button onClick={() => setShowReturnModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSubmitPurchaseReturn} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Original Purchase Invoice *</label>
                  <select
                    required
                    value={returnPurchaseId}
                    onChange={e => handleSelectReturnPurchase(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5"
                  >
                    <option value="">Select Purchase Invoice...</option>
                    {purchases.filter(p => p.status !== 'Returned').map(p => (
                      <option key={p.id} value={p.id}>
                        #{p.invoiceNumber} — {p.supplierName} (₨ {p.grandTotal.toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Settlement Method *</label>
                  <select
                    value={returnMethod}
                    onChange={e => setReturnMethod(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5"
                  >
                    <option value="Deduct Payable">Deduct from Supplier Payable</option>
                    <option value="Cash Refund">Cash Refund Received</option>
                    <option value="Bank Refund">Bank Refund Received</option>
                  </select>
                </div>
              </div>

              {returnItems.length > 0 && (
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {returnItems.map((it, idx) => (
                    <div key={idx} className="p-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-900">{it.productName}</p>
                        <p className="text-[11px] text-slate-500">Cost: ₨ {it.purchasePrice.toLocaleString()}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={it.reason}
                          onChange={e => {
                            const copy = [...returnItems];
                            copy[idx] = { ...copy[idx], reason: e.target.value };
                            setReturnItems(copy);
                          }}
                          className="rounded-lg border border-slate-200 px-2 py-1 text-xs w-36"
                        />
                        <input
                          type="number"
                          min={0}
                          value={it.quantity}
                          onChange={e => {
                            const q = Math.max(0, Number(e.target.value) || 0);
                            const copy = [...returnItems];
                            copy[idx] = { ...copy[idx], quantity: q, total: q * copy[idx].purchasePrice };
                            setReturnItems(copy);
                          }}
                          className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-center font-mono font-bold"
                        />
                        <span className="font-mono font-bold text-slate-900 w-24 text-right">
                          ₨ {it.total.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Remarks</label>
                <input
                  type="text"
                  value={returnRemarks}
                  onChange={e => setReturnRemarks(e.target.value)}
                  placeholder="Optional supplier RMA or damage note..."
                  className="w-full rounded-xl border border-slate-200 p-2.5"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowReturnModal(false)} className="flex-1 rounded-xl border border-slate-200 py-2.5 font-semibold text-slate-600">Cancel</button>
                <button type="submit" className="flex-1 rounded-xl bg-amber-600 hover:bg-amber-700 py-2.5 font-bold text-white">Post Purchase Return</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
