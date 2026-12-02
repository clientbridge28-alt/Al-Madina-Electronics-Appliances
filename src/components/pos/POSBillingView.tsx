import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Search, Barcode, ShoppingCart, Trash2, Plus, Minus, 
  User, CheckCircle2, AlertCircle, RotateCcw, 
  Printer, CreditCard, Banknote, ShieldAlert, X, Receipt, Eye, Wallet
} from 'lucide-react';
import { 
  getProducts, getCustomers, getSales, getSalesReturns,
  createSalesInvoice, createSalesReturn, logAuditAction,
  saveCustomer, recordCustomerKhataPayment, getCustomerLedgerEntries,
  getActiveUser, getSettings, subscribeToDatabase 
} from '../../services/storage';
import { Product, Customer, SaleItem, SalesInvoice, SalesReturnItem } from '../../types/erp';
import { InvoicePrintModal } from './InvoicePrintModal';
import { POSReceiptPrintLayout } from './POSReceiptPrintLayout';
import { useAuth } from '../../context/AuthContext';

interface POSBillingViewProps {
  initialSearchId?: string;
}

export const POSBillingView: React.FC<POSBillingViewProps> = () => {
  const { isOwner } = useAuth();
  const [, setDbTick] = useState(0);
  useEffect(() => subscribeToDatabase(() => setDbTick(t => t + 1)), []);

  const products = getProducts();
  const customers = getCustomers();
  const salesList = getSales();
  const salesReturns = getSalesReturns();
  const settings = getSettings();
  const currentUser = getActiveUser();

  const [activeTab, setActiveTab] = useState<'pos' | 'invoices' | 'returns'>('pos');
  const [notice, setNotice] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [allowNegativeOverride, setAllowNegativeOverride] = useState(false);

  // Sales Return modal state
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnInvoiceId, setReturnInvoiceId] = useState('');
  const [returnMethod, setReturnMethod] = useState<'Cash' | 'Credit Note' | 'Bank'>('Cash');
  const [returnRemarks, setReturnRemarks] = useState('');
  const [returnItems, setReturnItems] = useState<SalesReturnItem[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // Customer state
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('walk-in');
  const [showNewCustomerModal, setShowNewCustomerModal] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustCnic, setNewCustCnic] = useState('');
  const [newCustAddress, setNewCustAddress] = useState('');
  const [newCustSector, setNewCustSector] = useState('');
  const [newCustSubArea, setNewCustSubArea] = useState('');
  const [newCustType, setNewCustType] = useState<'Retail' | 'Wholesale' | 'Credit'>('Retail');

  // Khata Wasooli & Statement modal state
  const [showWasooliModal, setShowWasooliModal] = useState(false);
  const [showKhataModal, setShowKhataModal] = useState(false);
  const [wasooliAmount, setWasooliAmount] = useState<string>('');
  const [wasooliMethod, setWasooliMethod] = useState<'Cash' | 'Bank' | 'Cheque'>('Cash');
  const [wasooliNotes, setWasooliNotes] = useState('');
  const [wasooliError, setWasooliError] = useState<string | null>(null);

  // Cart state
  const [cartItems, setCartItems] = useState<SaleItem[]>([]);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [saleType, setSaleType] = useState<'Cash' | 'Credit' | 'Wholesale' | 'Installment'>('Cash');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'Bank Transfer' | 'Card' | 'Cheque'>('Cash');
  const [amountPaid, setAmountPaid] = useState<number>(0);
  const [salesNotes, setSalesNotes] = useState('');

  // Invoice Print State (Preview modal + dedicated direct print layout)
  const [lastInvoice, setLastInvoice] = useState<SalesInvoice | null>(null);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [directPrintInvoice, setDirectPrintInvoice] = useState<SalesInvoice | null>(null);
  const [directPrintFormat, setDirectPrintFormat] = useState<'A4' | 'Thermal'>(settings.printFormat || 'A4');

  useEffect(() => {
    setDirectPrintFormat(settings.printFormat || 'A4');
  }, [settings.printFormat]);

  const handleDirectPrint = (invoice: SalesInvoice, format?: 'A4' | 'Thermal') => {
    const chosenFormat = format || directPrintFormat || settings.printFormat || 'A4';
    setDirectPrintInvoice(invoice);
    setDirectPrintFormat(chosenFormat);
    logAuditAction(
      'Sales & POS',
      'Print Sales Receipt',
      `Direct printed ${chosenFormat} receipt for Invoice #${invoice.invoiceNumber}`,
      invoice.id
    );
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.print();
      });
    });
  };

  // Categories list
  const categories = useMemo(() => {
    const set = new Set(products.map(p => p.category));
    return ['All', ...Array.from(set)];
  }, [products]);

  // Filtered products
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchCat = selectedCategory === 'All' || p.category === selectedCategory;
      const matchQuery = !searchQuery || 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.modelNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.barcode.includes(searchQuery);
      return matchCat && matchQuery;
    });
  }, [products, selectedCategory, searchQuery]);

  // Handle Barcode Scan
  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;
    const match = products.find(p => p.barcode === barcodeInput.trim() || p.sku.toLowerCase() === barcodeInput.trim().toLowerCase());
    if (match) {
      addToCart(match);
      setBarcodeInput('');
      setNotice(null);
    } else {
      setNotice({ type: 'error', text: `No product found with barcode / SKU: ${barcodeInput}` });
    }
  };

  // Add product to cart
  const addToCart = (product: Product) => {
    const canOverride = isOwner && allowNegativeOverride;
    if (product.stockQuantity <= 0 && !canOverride) {
      setNotice({ type: 'error', text: `Cannot add ${product.name}: Out of Stock!` });
      return;
    }

    setCartItems(prev => {
      const existing = prev.find(item => item.productId === product.id);
      if (existing) {
        if (existing.quantity >= product.stockQuantity && !canOverride) {
          setNotice({ type: 'error', text: `Cannot add more than available stock (${product.stockQuantity} units)` });
          return prev;
        }
        return prev.map(item => 
          item.productId === product.id 
            ? { ...item, quantity: item.quantity + 1, total: (item.quantity + 1) * item.unitPrice }
            : item
        );
      } else {
        const availableSerial = product.serials?.find(s => s.status === 'In Stock')?.serialNumber;
        const unitPrice = saleType === 'Wholesale'
          ? (product.wholesalePrice && product.wholesalePrice > 0 ? product.wholesalePrice : product.retailPrice)
          : product.retailPrice;
        return [
          ...prev,
          {
            productId: product.id,
            productName: product.name,
            brand: product.brand,
            modelNumber: product.modelNumber,
            quantity: 1,
            unitPrice,
            costPrice: product.purchasePrice,
            discount: 0,
            total: unitPrice,
            selectedSerial: availableSerial
          }
        ];
      }
    });
  };

  const handleSaleTypeChange = (nextType: 'Cash' | 'Credit' | 'Wholesale' | 'Installment') => {
    setSaleType(nextType);
    setCartItems(prev =>
      prev.map(item => {
        const prod = products.find(p => p.id === item.productId);
        if (!prod) return item;
        const nextUnitPrice =
          nextType === 'Wholesale'
            ? (prod.wholesalePrice && prod.wholesalePrice > 0 ? prod.wholesalePrice : prod.retailPrice)
            : prod.retailPrice;
        return {
          ...item,
          unitPrice: nextUnitPrice,
          total: item.quantity * nextUnitPrice,
        };
      })
    );
    if (nextType === 'Credit' || nextType === 'Wholesale') {
      setAmountPaid(0);
    }
  };

  // Update item quantity
  const updateQuantity = (productId: string, delta: number) => {
    const canOverride = isOwner && allowNegativeOverride;
    setCartItems(prev => {
      return prev.map(item => {
        if (item.productId === productId) {
          const prod = products.find(p => p.id === productId);
          const newQty = item.quantity + delta;
          if (newQty <= 0) return null;
          if (prod && newQty > prod.stockQuantity && !canOverride) {
            setNotice({ type: 'error', text: `Stock limit reached! Max available: ${prod.stockQuantity}` });
            return item;
          }
          return { ...item, quantity: newQty, total: newQty * item.unitPrice };
        }
        return item;
      }).filter(Boolean) as SaleItem[];
    });
  };

  // Update inline item unit price (Wholesale / Negotiated)
  const updateUnitPrice = (productId: string, price: number) => {
    const safePrice = Math.max(0, Number(price) || 0);
    setCartItems(prev =>
      prev.map(item =>
        item.productId === productId
          ? { ...item, unitPrice: safePrice, total: item.quantity * safePrice }
          : item
      )
    );
  };

  // Update item serial
  const updateSerial = (productId: string, serial: string) => {
    setCartItems(prev => 
      prev.map(i => i.productId === productId ? { ...i, selectedSerial: serial } : i)
    );
  };

  // Remove item
  const removeFromCart = (productId: string) => {
    setCartItems(prev => prev.filter(i => i.productId !== productId));
  };

  // Calculate bill totals
  const subTotal = useMemo(() => cartItems.reduce((sum, item) => sum + item.total, 0), [cartItems]);
  const grandTotal = useMemo(() => Math.max(0, subTotal - discountAmount), [subTotal, discountAmount]);

  // Default paid amount when subtotal changes in Cash mode
  React.useEffect(() => {
    if (saleType === 'Cash') {
      setAmountPaid(grandTotal);
    }
  }, [grandTotal, saleType]);

  const changeDue = useMemo(() => {
    if (amountPaid > grandTotal) return amountPaid - grandTotal;
    return 0;
  }, [amountPaid, grandTotal]);

  const remainingBalance = useMemo(() => {
    if (grandTotal > amountPaid) return grandTotal - amountPaid;
    return 0;
  }, [grandTotal, amountPaid]);

  const selectedCustomerObj = useMemo(
    () => (selectedCustomerId === 'walk-in' ? null : customers.find(c => c.id === selectedCustomerId) || null),
    [customers, selectedCustomerId]
  );

  // Quick Customer Registration
  const handleCreateCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName || !newCustPhone) return;

    const newCustomer: Customer = {
      id: `CUST-${Date.now().toString().slice(-4)}`,
      name: newCustName,
      phone: newCustPhone,
      cnic: newCustCnic || '35202-0000000-0',
      address: newCustAddress || 'Lahore',
      city: settings.city || 'Lahore',
      locationSector: newCustSector.trim() || undefined,
      subArea: newCustSubArea.trim() || undefined,
      openingBalance: 0,
      currentBalance: 0,
      creditLimit: newCustType === 'Wholesale' ? 1000000 : 250000,
      customerType: newCustType,
      createdAt: new Date().toISOString().split('T')[0]
    };

    saveCustomer(newCustomer);
    setSelectedCustomerId(newCustomer.id);
    setShowNewCustomerModal(false);
    setNewCustName('');
    setNewCustPhone('');
    setNewCustCnic('');
    setNewCustAddress('');
    setNewCustSector('');
    setNewCustSubArea('');
  };

  // Receive Partial / Full Khata Payment (Wasooli)
  const handleReceiveWasooli = (e: React.FormEvent) => {
    e.preventDefault();
    setWasooliError(null);
    if (!selectedCustomerObj) return;
    const amt = Number(wasooliAmount);
    if (!amt || amt <= 0) {
      setWasooliError('Please enter a valid Wasooli amount greater than 0.');
      return;
    }
    try {
      const res = recordCustomerKhataPayment({
        customerId: selectedCustomerObj.id,
        amount: amt,
        paymentMethod: wasooliMethod,
        notes: wasooliNotes.trim() || undefined,
      });
      setShowWasooliModal(false);
      setWasooliAmount('');
      setWasooliNotes('');
      setNotice({
        type: 'success',
        text: `Wasooli #${res.voucher.voucherNumber} received (₨ ${amt.toLocaleString()} via ${wasooliMethod}) for ${selectedCustomerObj.name}. Updated Khata Balance: ₨ ${res.updatedCustomer.currentBalance.toLocaleString()}.`,
      });
    } catch (err: any) {
      setWasooliError(err?.message || 'Could not record Khata Wasooli.');
    }
  };

  // Complete Sale & Post Invoice
  const handleCheckout = () => {
    if (cartItems.length === 0) {
      setNotice({ type: 'error', text: 'Cart is empty! Add products before checking out.' });
      return;
    }

    if ((saleType === 'Credit' || (saleType === 'Wholesale' && remainingBalance > 0)) && selectedCustomerId === 'walk-in') {
      setNotice({ type: 'error', text: `${saleType} sales with unpaid balance require selecting or registering a dealer / customer profile.` });
      return;
    }

    const selectedCust = selectedCustomerId === 'walk-in'
      ? { id: 'CUST-WALKIN', name: 'Walk-in Cash Customer', phone: '0300-0000000' }
      : customers.find(c => c.id === selectedCustomerId) || { id: 'CUST-WALKIN', name: 'Walk-in Cash Customer', phone: '' };

    const invNum = `${settings.invoicePrefix}${Date.now().toString().slice(-5)}`;
    const today = new Date().toISOString().split('T')[0];

    try {
      const newInvoice = createSalesInvoice(
        {
          invoiceNumber: invNum,
          customerId: selectedCust.id,
          customerName: selectedCust.name,
          customerPhone: selectedCust.phone,
          saleType,
          date: today,
          items: cartItems,
          subTotal,
          discount: discountAmount,
          tax: 0,
          grandTotal,
          paidAmount: Math.min(amountPaid, grandTotal),
          changeAmount: changeDue,
          remainingBalance,
          paymentMethod,
          salesPerson: currentUser.name,
          notes: salesNotes
        },
        { allowNegativeStock: isOwner && allowNegativeOverride }
      );

      setLastInvoice(newInvoice);
      setDirectPrintInvoice(newInvoice);
      setShowPrintModal(true);
      setNotice({ type: 'success', text: `Invoice #${newInvoice.invoiceNumber} posted & stock/accounting updated.` });

      setCartItems([]);
      setDiscountAmount(0);
      setSalesNotes('');
      setAllowNegativeOverride(false);
    } catch (err: any) {
      setNotice({ type: 'error', text: err?.message || 'Could not post sales invoice.' });
    }
  };

  const checkoutRef = useRef(handleCheckout);
  checkoutRef.current = handleCheckout;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F9' && activeTab === 'pos' && cartItems.length > 0 && !showNewCustomerModal && !showReturnModal && !showPrintModal) {
        e.preventDefault();
        checkoutRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, cartItems.length, showNewCustomerModal, showReturnModal, showPrintModal]);

  const handleOpenReturnModal = (presetSale?: SalesInvoice) => {
    const targetSale = presetSale || salesList.find(s => s.status !== 'Returned');
    if (targetSale) {
      setReturnInvoiceId(targetSale.id);
      setReturnItems(
        targetSale.items.map(i => ({
          productId: i.productId,
          productName: i.productName,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          total: i.quantity * i.unitPrice,
          serialNumber: i.selectedSerial,
          reason: 'Customer return',
        }))
      );
      setReturnMethod(targetSale.saleType === 'Credit' ? 'Credit Note' : 'Cash');
    } else {
      setReturnInvoiceId('');
      setReturnItems([]);
    }
    setReturnRemarks('');
    setShowReturnModal(true);
  };

  const handleSelectReturnInvoice = (id: string) => {
    setReturnInvoiceId(id);
    const sale = salesList.find(s => s.id === id);
    if (sale) {
      setReturnItems(
        sale.items.map(i => ({
          productId: i.productId,
          productName: i.productName,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          total: i.quantity * i.unitPrice,
          serialNumber: i.selectedSerial,
          reason: 'Customer return',
        }))
      );
      setReturnMethod(sale.saleType === 'Credit' ? 'Credit Note' : 'Cash');
    }
  };

  const handleSubmitSalesReturn = (e: React.FormEvent) => {
    e.preventDefault();
    const orig = salesList.find(s => s.id === returnInvoiceId);
    const validItems = returnItems.filter(i => i.quantity > 0);
    if (!orig || validItems.length === 0) {
      setNotice({ type: 'error', text: 'Select a valid sales invoice and at least one item to return.' });
      return;
    }
    const total = validItems.reduce((sum, i) => sum + i.total, 0);
    try {
      const created = createSalesReturn({
        returnNumber: `SRTN-${Date.now().toString().slice(-5)}`,
        originalInvoiceNo: orig.invoiceNumber,
        customerId: orig.customerId,
        customerName: orig.customerName,
        date: new Date().toISOString().split('T')[0],
        items: validItems,
        grandTotal: total,
        refundMethod: returnMethod,
        remarks: returnRemarks,
      });
      setShowReturnModal(false);
      setActiveTab('returns');
      setNotice({ type: 'success', text: `Sales Return #${created.returnNumber} processed (PKR ${created.grandTotal.toLocaleString()}). Inventory & vouchers updated.` });
    } catch (err: any) {
      setNotice({ type: 'error', text: err?.message || 'Could not process sales return.' });
    }
  };

  const activePrintTarget = directPrintInvoice || lastInvoice || salesList[0] || null;

  return (
    <div className="space-y-4">
      {/* Top Mode Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('pos')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'pos' ? 'bg-blue-600 text-white shadow-xs' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            POS Billing Terminal
          </button>
          <button
            onClick={() => setActiveTab('invoices')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'invoices' ? 'bg-blue-600 text-white shadow-xs' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            Sales Invoices ({salesList.length})
          </button>
          <button
            onClick={() => setActiveTab('returns')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'returns' ? 'bg-rose-600 text-white shadow-xs' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            Sales Returns & Refunds ({salesReturns.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {lastInvoice && (
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/70 px-2.5 py-1.5 text-[11px]">
              <span className="font-mono font-bold text-blue-800">Last: #{lastInvoice.invoiceNumber}</span>
              <button
                type="button"
                onClick={() => setShowPrintModal(true)}
                className="inline-flex items-center gap-1 rounded-lg bg-white border border-blue-200 px-2 py-1 font-semibold text-blue-700 hover:bg-blue-100/60"
                title="Preview Invoice"
              >
                <Eye className="h-3 w-3" />
                <span>Preview</span>
              </button>
              <button
                type="button"
                onClick={() => handleDirectPrint(lastInvoice, 'Thermal')}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2 py-1 font-semibold text-white hover:bg-blue-700"
                title="Print 80mm Thermal Receipt"
              >
                <Printer className="h-3 w-3" />
                <span>80mm</span>
              </button>
              <button
                type="button"
                onClick={() => handleDirectPrint(lastInvoice, 'A4')}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 font-semibold text-white hover:bg-slate-900"
                title="Print A4 Sales Invoice"
              >
                <Printer className="h-3 w-3" />
                <span>A4</span>
              </button>
            </div>
          )}

          <button
            onClick={() => handleOpenReturnModal()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3.5 py-2 text-xs font-bold text-rose-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Process Sales Return</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className={`p-3 rounded-xl border text-xs flex items-center justify-between no-print ${
          notice.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-900' : 'bg-emerald-50 border-emerald-200 text-emerald-900'
        }`}>
          <div className="flex items-center gap-2">
            {notice.type === 'error' ? <AlertCircle className="h-4 w-4 text-rose-600" /> : <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
            <span>{notice.text}</span>
          </div>
          <button onClick={() => setNotice(null)} className="text-slate-400 hover:text-slate-700"><X className="h-4 w-4" /></button>
        </div>
      )}

      {activeTab === 'invoices' && (
        <div className="rounded-2xl bg-white border border-slate-200 shadow-2xs overflow-hidden no-print">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
                <tr>
                  <th className="p-3.5">Invoice #</th>
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5">Customer</th>
                  <th className="p-3.5">Type</th>
                  <th className="p-3.5 text-right">Total</th>
                  <th className="p-3.5 text-right">Paid</th>
                  <th className="p-3.5 text-center">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {salesList.map(inv => (
                  <tr key={inv.id} className="hover:bg-slate-50/70">
                    <td className="p-3.5 font-mono font-bold text-blue-700">{inv.invoiceNumber}</td>
                    <td className="p-3.5 text-slate-500">{inv.date}</td>
                    <td className="p-3.5 font-semibold text-slate-900">{inv.customerName}</td>
                    <td className="p-3.5">{inv.saleType}</td>
                    <td className="p-3.5 text-right font-mono font-bold">₨ {inv.grandTotal.toLocaleString()}</td>
                    <td className="p-3.5 text-right font-mono text-emerald-700">₨ {inv.paidAmount.toLocaleString()}</td>
                    <td className="p-3.5 text-center">
                      <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                        inv.status === 'Returned' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                      }`}>{inv.status}</span>
                    </td>
                    <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        onClick={() => { setLastInvoice(inv); setShowPrintModal(true); }}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 font-semibold text-[11px]"
                      >
                        Preview
                      </button>
                      <button
                        onClick={() => handleDirectPrint(inv)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[11px]"
                        title={`Print ${settings.printFormat || 'A4'} Receipt`}
                      >
                        <Printer className="h-3 w-3" />
                        <span>Print</span>
                      </button>
                      {inv.status !== 'Returned' && (
                        <button
                          onClick={() => handleOpenReturnModal(inv)}
                          className="px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 font-semibold text-[11px]"
                        >
                          Return
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {salesList.length === 0 && (
                  <tr><td colSpan={8} className="p-8 text-center text-slate-400">No sales invoices posted yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'returns' && (
        <div className="rounded-2xl bg-white border border-slate-200 shadow-2xs overflow-hidden no-print">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Sales Returns & Customer Refund Register</h3>
              <p className="text-xs text-slate-500">Every return automatically restores stock/serials and posts balanced reversal vouchers</p>
            </div>
            <button
              onClick={() => handleOpenReturnModal()}
              className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700"
            >
              + New Sales Return
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
                <tr>
                  <th className="p-3.5">Return #</th>
                  <th className="p-3.5">Original Invoice</th>
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5">Customer</th>
                  <th className="p-3.5">Items Returned</th>
                  <th className="p-3.5">Refund Method</th>
                  <th className="p-3.5 text-right">Refund Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {salesReturns.map(r => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="p-3.5 font-mono font-bold text-rose-700">{r.returnNumber}</td>
                    <td className="p-3.5 font-mono text-blue-700">{r.originalInvoiceNo}</td>
                    <td className="p-3.5 text-slate-500">{r.date}</td>
                    <td className="p-3.5 font-semibold text-slate-900">{r.customerName}</td>
                    <td className="p-3.5 text-slate-600">{r.items.map(i => `${i.productName} (x${i.quantity})`).join(', ')}</td>
                    <td className="p-3.5"><span className="px-2 py-0.5 rounded bg-slate-100 font-semibold">{r.refundMethod}</span></td>
                    <td className="p-3.5 text-right font-mono font-bold text-rose-700">₨ {r.grandTotal.toLocaleString()}</td>
                  </tr>
                ))}
                {salesReturns.length === 0 && (
                  <tr><td colSpan={7} className="p-8 text-center text-slate-400">No sales returns processed yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'pos' && (
    <div className="flex flex-col lg:flex-row gap-5 h-full no-print">
      {/* LEFT COLUMN: Product Catalog & Fast Barcode Search */}
      <div className="flex-1 flex flex-col space-y-4">
        {/* Barcode & Search Controls */}
        <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-2xs space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Barcode Fast Scan */}
            <form onSubmit={handleBarcodeSubmit} className="relative flex-1">
              <Barcode className="absolute left-3.5 top-3 h-4 w-4 text-blue-600" />
              <input
                type="text"
                value={barcodeInput}
                onChange={e => setBarcodeInput(e.target.value)}
                placeholder="Scan / Type Barcode or SKU & hit Enter..."
                className="w-full rounded-xl border border-blue-200 bg-blue-50/40 pl-10 pr-24 py-2.5 text-xs text-slate-800 placeholder-blue-400 font-mono focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1 text-xs font-semibold text-white transition"
              >
                Scan
              </button>
            </form>

            {/* Keyword Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Filter by name, model, brand..."
                className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl font-medium shrink-0 transition ${
                  selectedCategory === cat
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        <div className="flex-1 overflow-y-auto max-h-[calc(100vh-18rem)] grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {filteredProducts.map(p => {
            const isOutOfStock = p.stockQuantity <= 0;
            const isLowStock = p.stockQuantity <= p.minStockLevel && !isOutOfStock;
            const canAdd = !isOutOfStock || (isOwner && allowNegativeOverride);

            return (
              <div
                key={p.id}
                onClick={() => canAdd && addToCart(p)}
                className={`relative flex flex-col justify-between p-3.5 rounded-2xl border transition text-left ${
                  !canAdd
                    ? 'bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed'
                    : 'bg-white border-slate-200 hover:border-blue-400 hover:shadow-md hover:bg-blue-50/20 cursor-pointer active:scale-99'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                      {p.brand}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                      isOutOfStock
                        ? 'bg-rose-100 text-rose-700'
                        : isLowStock
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}>
                      {isOutOfStock ? 'Out of Stock' : `${p.stockQuantity} in Stock`}
                    </span>
                  </div>

                  <h4 className="text-xs font-bold text-slate-900 leading-snug line-clamp-2">
                    {p.name}
                  </h4>
                  <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                    {p.modelNumber} • SKU: {p.sku}
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 block">
                      {saleType === 'Wholesale' ? 'Wholesale Rate' : 'Retail Price'}
                    </span>
                    <span className="text-sm font-extrabold text-slate-900 font-mono">
                      ₨ {(saleType === 'Wholesale' && p.wholesalePrice && p.wholesalePrice > 0 ? p.wholesalePrice : p.retailPrice).toLocaleString()}
                    </span>
                    {saleType === 'Wholesale' && p.wholesalePrice && p.wholesalePrice > 0 && (
                      <span className="block text-[9px] text-slate-400 font-mono">
                        Retail: ₨ {p.retailPrice.toLocaleString()}
                      </span>
                    )}
                  </div>
                  <button
                    disabled={!canAdd}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:bg-slate-300 transition shadow-2xs"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* RIGHT COLUMN: POS Cart & Checkout Terminal */}
      <div className="w-full lg:w-96 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col h-[calc(100vh-6.5rem)] sticky top-20 overflow-hidden">
        {/* Cart Header */}
        <div className="p-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-4 w-4 text-blue-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              Active Sale Invoice ({cartItems.length})
            </h3>
          </div>
          {cartItems.length > 0 && (
            <button
              onClick={() => setCartItems([])}
              className="text-[11px] text-rose-600 hover:text-rose-700 flex items-center gap-1 font-medium"
            >
              <Trash2 className="h-3 w-3" /> Clear
            </button>
          )}
        </div>

        {/* Customer Selector */}
        <div className="p-3 border-b border-slate-100 bg-slate-50/40 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Customer / Dealer Profile</span>
            <button
              onClick={() => {
                setNewCustType(saleType === 'Wholesale' ? 'Wholesale' : 'Retail');
                setShowNewCustomerModal(true);
              }}
              className="text-blue-600 hover:underline font-medium text-[11px]"
            >
              + New Customer
            </button>
          </div>
          <select
            value={selectedCustomerId}
            onChange={e => setSelectedCustomerId(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
          >
            <option value="walk-in">Walk-in Cash Customer</option>
            {customers.map(c => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.phone}) [{c.customerType}] - Bal: ₨ {c.currentBalance.toLocaleString()}
              </option>
            ))}
          </select>

          {/* Live Khata Balance & Quick Wasooli Box */}
          {selectedCustomerObj && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-2.5 space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-600">Previous Khata Balance:</span>
                <span className={`font-mono font-bold ${selectedCustomerObj.currentBalance > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
                  ₨ {selectedCustomerObj.currentBalance.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-600">Current Bill Due:</span>
                <span className="font-mono font-bold text-slate-800">
                  ₨ {remainingBalance.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-indigo-200/80">
                <span className="font-bold text-indigo-900">New Combined Khata:</span>
                <span className="font-mono font-black text-indigo-950">
                  ₨ {(selectedCustomerObj.currentBalance + remainingBalance).toLocaleString()}
                </span>
              </div>
              <div className="pt-1 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowKhataModal(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white hover:bg-indigo-100/70 px-2.5 py-1 text-[10px] font-bold text-indigo-800 transition"
                >
                  <Eye className="h-3 w-3" />
                  <span>View Khata Ledger</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWasooliError(null);
                    setWasooliAmount('');
                    setWasooliNotes('');
                    setShowWasooliModal(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 text-[10px] font-bold text-white shadow-2xs transition"
                >
                  <Wallet className="h-3 w-3" />
                  <span>Wasooli / Receive Khata</span>
                </button>
              </div>
            </div>
          )}

          {/* Sale Type Pills */}
          <div className="grid grid-cols-4 gap-1 pt-1">
            {(['Cash', 'Credit', 'Wholesale', 'Installment'] as const).map(type => (
              <button
                key={type}
                type="button"
                onClick={() => handleSaleTypeChange(type)}
                className={`py-1.5 rounded-lg text-[11px] font-semibold transition ${
                  saleType === type
                    ? type === 'Wholesale'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'bg-blue-600 text-white shadow-2xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {/* Cart Item Rows */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {cartItems.length === 0 ? (
            <div className="py-12 text-center text-slate-400 space-y-2">
              <ShoppingCart className="h-8 w-8 mx-auto text-slate-300" />
              <p className="text-xs">No items in the bill.</p>
              <p className="text-[11px] text-slate-400">Scan barcode or select from catalog</p>
            </div>
          ) : (
            cartItems.map(item => {
              const product = products.find(p => p.id === item.productId);
              const availableSerials = product?.serials?.filter(s => s.status === 'In Stock') || [];

              return (
                <div key={item.productId} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-slate-900 leading-tight">{item.productName}</p>
                      <p className="text-[10px] text-slate-400">{item.brand} • {item.modelNumber}</p>
                    </div>
                    <button
                      onClick={() => removeFromCart(item.productId)}
                      className="text-slate-400 hover:text-rose-600 p-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Serial number selector if serialized */}
                  {availableSerials.length > 0 && (
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <span className="text-slate-500 font-medium">SN:</span>
                      <select
                        value={item.selectedSerial || ''}
                        onChange={e => updateSerial(item.productId, e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[10px] text-blue-700 font-mono w-full focus:outline-none"
                      >
                        <option value="">Select Serial / IMEI</option>
                        {availableSerials.map(s => (
                          <option key={s.serialNumber} value={s.serialNumber}>
                            {s.serialNumber} ({s.condition})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Qty & Price */}
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/60 text-xs">
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => updateQuantity(item.productId, -1)}
                        className="h-6 w-6 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="font-bold text-slate-800 text-xs w-5 text-center">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.productId, 1)}
                        className="h-6 w-6 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2 font-mono">
                      {(saleType === 'Wholesale' || saleType === 'Credit') ? (
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] text-slate-400">@</span>
                          <input
                            type="number"
                            min={0}
                            value={item.unitPrice || ''}
                            onChange={e => updateUnitPrice(item.productId, Number(e.target.value))}
                            title="Editable Unit Rate (PKR)"
                            className="w-20 rounded-md border border-emerald-300 bg-white px-1.5 py-0.5 text-right text-[11px] font-bold text-slate-900 focus:border-emerald-600 focus:outline-none"
                          />
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-400">₨ {item.unitPrice.toLocaleString()} ea</span>
                      )}
                      <span className="font-extrabold text-slate-900 text-xs">₨ {item.total.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Calculation & Payment Controls */}
        <div className="p-3 border-t border-slate-200 bg-slate-50/70 space-y-2 text-xs">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal:</span>
            <span className="font-mono font-medium">₨ {subTotal.toLocaleString()}</span>
          </div>

          <div className="flex items-center justify-between text-slate-600">
            <span>Discount (₨):</span>
            <input
              type="number"
              min={0}
              value={discountAmount || ''}
              onChange={e => setDiscountAmount(Number(e.target.value) || 0)}
              placeholder="0"
              className="w-24 rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-right font-mono text-xs focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="flex justify-between items-center py-1.5 border-t border-slate-200 text-sm font-extrabold text-slate-900">
            <span>Grand Total:</span>
            <span className="font-mono text-blue-700 text-base">₨ {grandTotal.toLocaleString()}</span>
          </div>

          {/* Payment Method Selector */}
          <div className="flex items-center gap-1.5 pt-1">
            <span className="text-slate-500 text-[11px] shrink-0">Method:</span>
            <select
              value={paymentMethod}
              onChange={e => setPaymentMethod(e.target.value as any)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800 focus:outline-none"
            >
              <option value="Cash">Cash Drawer</option>
              <option value="Bank Transfer">Meezan Bank Online</option>
              <option value="Card">Credit / Debit POS Card</option>
              <option value="Cheque">Bank Cheque</option>
            </select>
          </div>

          {/* Amount Paid & Change */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div>
              <span className="text-[10px] text-slate-500 block">Amount Paid (₨)</span>
              <input
                type="number"
                min={0}
                value={amountPaid || ''}
                onChange={e => setAmountPaid(Number(e.target.value) || 0)}
                placeholder="0"
                className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 font-mono text-xs font-semibold focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <span className="text-[10px] text-slate-500 block">
                {changeDue > 0 ? 'Change Due (₨)' : 'Balance Due (₨)'}
              </span>
              <div className={`px-2 py-1 rounded-lg font-mono text-xs font-bold ${
                changeDue > 0 ? 'bg-emerald-50 text-emerald-700' : remainingBalance > 0 ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-700'
              }`}>
                ₨ {(changeDue > 0 ? changeDue : remainingBalance).toLocaleString()}
              </div>
            </div>
          </div>

          {isOwner && (
            <label className="flex items-center gap-2 p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={allowNegativeOverride}
                onChange={e => setAllowNegativeOverride(e.target.checked)}
                className="rounded text-amber-600"
              />
              <span>Owner Override: Allow Negative Stock Sale</span>
            </label>
          )}

          {/* Post Sale Button */}
          <button
            onClick={handleCheckout}
            disabled={cartItems.length === 0}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold py-2.5 text-xs shadow-md shadow-blue-500/20 transition active:scale-98"
          >
            <Printer className="h-4 w-4" />
            <span>Post & Print Invoice (F9)</span>
          </button>
        </div>
      </div>
    </div>
    )}

      {/* Quick Customer Modal */}
      {showNewCustomerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs no-print">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl space-y-4">
            <h4 className="text-sm font-bold text-slate-900">Register New Customer</h4>
            <form onSubmit={handleCreateCustomer} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={newCustName}
                  onChange={e => setNewCustName(e.target.value)}
                  placeholder="e.g. Haji Muhammad Aslam"
                  className="w-full rounded-lg border border-slate-200 p-2 focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Mobile / WhatsApp *</label>
                <input
                  type="text"
                  required
                  value={newCustPhone}
                  onChange={e => setNewCustPhone(e.target.value)}
                  placeholder="0300-1234567"
                  className="w-full rounded-lg border border-slate-200 p-2 focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">CNIC (Optional)</label>
                <input
                  type="text"
                  value={newCustCnic}
                  onChange={e => setNewCustCnic(e.target.value)}
                  placeholder="35202-1234567-1"
                  className="w-full rounded-lg border border-slate-200 p-2 focus:outline-none focus:border-blue-600"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-600 mb-1">Sector / Area</label>
                  <input
                    type="text"
                    value={newCustSector}
                    onChange={e => setNewCustSector(e.target.value)}
                    placeholder="e.g. Surjani Town"
                    className="w-full rounded-lg border border-slate-200 p-2 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">Sub-Area / Block</label>
                  <input
                    type="text"
                    value={newCustSubArea}
                    onChange={e => setNewCustSubArea(e.target.value)}
                    placeholder="e.g. 4B"
                    className="w-full rounded-lg border border-slate-200 p-2 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Address</label>
                <input
                  type="text"
                  value={newCustAddress}
                  onChange={e => setNewCustAddress(e.target.value)}
                  placeholder="e.g. Model Town, Lahore"
                  className="w-full rounded-lg border border-slate-200 p-2 focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Customer / Account Type</label>
                <select
                  value={newCustType}
                  onChange={e => setNewCustType(e.target.value as any)}
                  className="w-full rounded-lg border border-slate-200 bg-white p-2 focus:outline-none focus:border-blue-600"
                >
                  <option value="Retail">Retail Customer</option>
                  <option value="Wholesale">Wholesale Dealer</option>
                  <option value="Credit">Credit Account</option>
                </select>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewCustomerModal(false)}
                  className="flex-1 rounded-lg border border-slate-200 py-2 font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-lg bg-blue-600 py-2 font-bold text-white hover:bg-blue-700"
                >
                  Save & Select
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Khata Wasooli Modal */}
      {showWasooliModal && selectedCustomerObj && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs no-print">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-emerald-600" />
                <h4 className="text-sm font-bold text-slate-900">Receive Khata Payment (Wasooli)</h4>
              </div>
              <button onClick={() => setShowWasooliModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Customer / Dealer:</span>
                <span className="font-bold text-slate-900">{selectedCustomerObj.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Current Khata Balance:</span>
                <span className="font-mono font-bold text-rose-700">₨ {selectedCustomerObj.currentBalance.toLocaleString()}</span>
              </div>
            </div>

            {wasooliError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                <span>{wasooliError}</span>
              </div>
            )}

            <form onSubmit={handleReceiveWasooli} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Amount Received (₨) *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={wasooliAmount}
                  onChange={e => setWasooliAmount(e.target.value)}
                  placeholder="Enter partial or full lump-sum amount..."
                  className="w-full rounded-xl border border-slate-200 p-2.5 font-mono font-bold text-sm focus:border-emerald-600 focus:outline-none"
                />
                {selectedCustomerObj.currentBalance > 0 && (
                  <button
                    type="button"
                    onClick={() => setWasooliAmount(String(selectedCustomerObj.currentBalance))}
                    className="mt-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                  >
                    Fill Full Balance (₨ {selectedCustomerObj.currentBalance.toLocaleString()})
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
                <label className="block font-semibold text-slate-700 mb-1">Notes / Slip Ref</label>
                <input
                  type="text"
                  value={wasooliNotes}
                  onChange={e => setWasooliNotes(e.target.value)}
                  placeholder="e.g. Partial dealer recovery via cash"
                  className="w-full rounded-xl border border-slate-200 p-2.5"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowWasooliModal(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-2 font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 py-2 font-bold text-white shadow-sm"
                >
                  Post Wasooli Receipt
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customer Khata Ledger Modal */}
      {showKhataModal && selectedCustomerObj && (() => {
        const entries = getCustomerLedgerEntries(selectedCustomerObj.id);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs no-print">
            <div className="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Customer Khata Ledger — {selectedCustomerObj.name}
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    {selectedCustomerObj.phone} • Current Running Balance:{' '}
                    <span className="font-mono font-bold text-rose-700">
                      ₨ {selectedCustomerObj.currentBalance.toLocaleString()}
                    </span>
                  </p>
                </div>
                <button onClick={() => setShowKhataModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="p-2.5">Date</th>
                      <th className="p-2.5">Ref #</th>
                      <th className="p-2.5">Description</th>
                      <th className="p-2.5 text-right">Debit (+)</th>
                      <th className="p-2.5 text-right">Credit (-)</th>
                      <th className="p-2.5 text-right">Running Bal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {entries.map((entry, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/70">
                        <td className="p-2.5 font-sans text-slate-600">{entry.date}</td>
                        <td className="p-2.5 font-bold text-blue-700">{entry.voucherNo}</td>
                        <td className="p-2.5 font-sans text-slate-800">{entry.description}</td>
                        <td className="p-2.5 text-right text-rose-700">
                          {entry.debit > 0 ? `₨ ${entry.debit.toLocaleString()}` : '—'}
                        </td>
                        <td className="p-2.5 text-right text-emerald-700">
                          {entry.credit > 0 ? `₨ ${entry.credit.toLocaleString()}` : '—'}
                        </td>
                        <td className="p-2.5 text-right font-bold text-slate-900">
                          ₨ {entry.balance.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                    {entries.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-6 text-center font-sans text-slate-400">
                          No Khata transactions recorded yet for this customer.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Sales Return Modal */}
      {showReturnModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs no-print">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Receipt className="h-5 w-5 text-rose-600" />
                <h3 className="text-sm font-bold text-slate-900">Process Sales Return / Refund</h3>
              </div>
              <button onClick={() => setShowReturnModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
            </div>

            <form onSubmit={handleSubmitSalesReturn} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Original Sales Invoice *</label>
                  <select
                    required
                    value={returnInvoiceId}
                    onChange={e => handleSelectReturnInvoice(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5"
                  >
                    <option value="">Select Invoice...</option>
                    {salesList.filter(s => s.status !== 'Returned').map(s => (
                      <option key={s.id} value={s.id}>
                        #{s.invoiceNumber} — {s.customerName} (₨ {s.grandTotal.toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Refund Method *</label>
                  <select
                    value={returnMethod}
                    onChange={e => setReturnMethod(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5"
                  >
                    <option value="Cash">Cash Drawer Refund</option>
                    <option value="Bank">Meezan Bank Refund</option>
                    <option value="Credit Note">Credit Note (Reduce Customer Balance)</option>
                  </select>
                </div>
              </div>

              {returnItems.length > 0 && (
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {returnItems.map((it, idx) => (
                    <div key={idx} className="p-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-900">{it.productName}</p>
                        <p className="text-[11px] text-slate-500">Rate: ₨ {it.unitPrice.toLocaleString()} {it.serialNumber ? `• SN: ${it.serialNumber}` : ''}</p>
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
                          placeholder="Return reason"
                          className="rounded-lg border border-slate-200 px-2 py-1 text-xs w-36"
                        />
                        <input
                          type="number"
                          min={0}
                          value={it.quantity}
                          onChange={e => {
                            const q = Math.max(0, Number(e.target.value) || 0);
                            const copy = [...returnItems];
                            copy[idx] = { ...copy[idx], quantity: q, total: q * copy[idx].unitPrice };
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
                  placeholder="Optional inspection note or fault description..."
                  className="w-full rounded-xl border border-slate-200 p-2.5"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReturnModal(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-rose-600 hover:bg-rose-700 py-2.5 font-bold text-white"
                >
                  Post Return & Restore Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Invoice Print Preview Modal */}
      <InvoicePrintModal
        isOpen={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        invoice={lastInvoice}
      />

      {/* Dedicated Hidden-on-Screen Print Layout Container (Active for Direct Print / Ctrl+P) */}
      {!showPrintModal && activePrintTarget && (
        <div className="print-only printable-area">
          <POSReceiptPrintLayout
            invoice={activePrintTarget}
            settings={settings}
            format={directPrintFormat}
          />
        </div>
      )}
    </div>
  );
};
