import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  CheckCircle2,
  Calendar,
  ChevronDown,
  ChevronUp,
  UserPlus,
  Package,
  RotateCcw,
} from 'lucide-react';
import {
  Customer,
  InstallmentItem,
  InstallmentScheduleItem,
  Product,
} from '../../types/erp';

export interface InstallmentPlanDraftPayload {
  accountNumber: string;
  customerId: string;
  manualCustomerName: string;
  manualCustomerPhone: string;
  customerFatherName: string;
  items: InstallmentItem[];
  manualProductName: string;
  cashPrice: number;
  downPayment: number;
  markupPercentage: number;
  markupAmount: number;
  financedAmount: number;
  totalFinancedPayable: number;
  totalPayableWithDown: number;
  durationMonths: number;
  monthlyInstallment: number;
  startDate: string;
  firstDueDate: string;
  schedule: InstallmentScheduleItem[];
  guarantor1Name: string;
  guarantor1Phone: string;
  notes: string;
  allowNegativeOverride: boolean;
}

export function buildInstallmentSchedule(
  totalFinancedPayable: number,
  financedPrincipal: number,
  markupAmount: number,
  months: number,
  startDate: string
): {
  schedule: InstallmentScheduleItem[];
  monthlyInstallment: number;
  firstDueDate: string;
} {
  const safeMonths = Math.max(1, Math.min(60, Math.round(Number(months) || 12)));
  const safePayable = Math.max(0, Math.round(Number(totalFinancedPayable) || 0));
  const safePrincipal = Math.max(0, Math.round(Number(financedPrincipal) || 0));
  const safeMarkup = Math.max(0, safePayable - safePrincipal);
  const baseStart = startDate || new Date().toISOString().split('T')[0];

  const candidateMonthly = safePayable > 0 ? Math.round(safePayable / safeMonths) : 0;
  const regularDue =
    candidateMonthly * (safeMonths - 1) <= safePayable
      ? candidateMonthly
      : Math.floor(safePayable / safeMonths);

  const regularPrincipal =
    Math.round(safePrincipal / safeMonths) * (safeMonths - 1) <= safePrincipal
      ? Math.round(safePrincipal / safeMonths)
      : Math.floor(safePrincipal / safeMonths);

  let usedDue = 0;
  let usedPrincipal = 0;
  const schedule: InstallmentScheduleItem[] = [];

  for (let i = 1; i <= safeMonths; i++) {
    const due = new Date(baseStart);
    due.setMonth(due.getMonth() + i);
    const dueStr = due.toISOString().split('T')[0];

    const isLast = i === safeMonths;
    const rowDue = isLast ? Math.max(0, safePayable - usedDue) : regularDue;
    const rowPrincipal = isLast
      ? Math.max(0, Math.min(rowDue, safePrincipal - usedPrincipal))
      : Math.min(rowDue, regularPrincipal);
    const rowMarkup = Math.max(0, rowDue - rowPrincipal);

    usedDue += rowDue;
    usedPrincipal += rowPrincipal;

    schedule.push({
      installmentNumber: i,
      dueDate: dueStr,
      principalAmount: rowPrincipal,
      markupAmount: rowMarkup,
      totalDue: rowDue,
      paidAmount: 0,
      remainingAmount: rowDue,
      status: i === 1 ? 'Due' : 'Upcoming',
    });
  }

  // Keep markupAmount balanced in return metadata if needed
  void safeMarkup;

  return {
    schedule,
    monthlyInstallment: regularDue || schedule[0]?.totalDue || 0,
    firstDueDate: schedule[0]?.dueDate || baseStart,
  };
}

interface InstallmentPlanBuilderProps {
  products: Product[];
  customers: Customer[];
  defaultMarkupRate?: number;
  isOwner?: boolean;
  compact?: boolean;
  initialCustomerId?: string;
  externalProductToAdd?: { product: Product; tick: number } | null;
  onOpenQuickCustomer?: () => void;
  onCancel?: () => void;
  submitLabel?: string;
  onSubmitPlan: (payload: InstallmentPlanDraftPayload) => boolean | void;
}

export const InstallmentPlanBuilder: React.FC<InstallmentPlanBuilderProps> = ({
  products,
  customers,
  defaultMarkupRate = 20,
  isOwner = false,
  compact = false,
  initialCustomerId = '',
  externalProductToAdd = null,
  onOpenQuickCustomer,
  onCancel,
  submitLabel = 'Save Installment & Generate Schedule',
  onSubmitPlan,
}) => {
  const [accountNumber, setAccountNumber] = useState(
    () => `INST-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`
  );
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [customerId, setCustomerId] = useState(initialCustomerId);
  const [manualCustomerName, setManualCustomerName] = useState('');
  const [manualCustomerPhone, setManualCustomerPhone] = useState('');
  const [customerFatherName, setCustomerFatherName] = useState('');

  // Multi-item cart for installment plan
  const [items, setItems] = useState<InstallmentItem[]>([]);
  const [pickerProductId, setPickerProductId] = useState('');
  const [manualProductName, setManualProductName] = useState('');
  const [manualCashPrice, setManualCashPrice] = useState<string>('');

  // Pricing strategy: 'markup' (Cash + Markup %), 'total' (Direct Total Payment), 'qist' (Direct Monthly Qist)
  const [pricingMode, setPricingMode] = useState<'markup' | 'total' | 'qist'>('markup');
  const [advanceInput, setAdvanceInput] = useState<string>('');
  const [markupInput, setMarkupInput] = useState<string>(String(defaultMarkupRate || 0));
  const [customTotalInput, setCustomTotalInput] = useState<string>('');
  const [customQistInput, setCustomQistInput] = useState<string>('');
  const [monthsInput, setMonthsInput] = useState<number>(12);

  const [guarantor1Name, setGuarantor1Name] = useState('');
  const [guarantor1Phone, setGuarantor1Phone] = useState('');
  const [notes, setNotes] = useState('');
  const [allowNegativeOverride, setAllowNegativeOverride] = useState(false);
  const [showSchedulePreview, setShowSchedulePreview] = useState(true);
  const [builderError, setBuilderError] = useState<string | null>(null);

  useEffect(() => {
    if (initialCustomerId !== undefined && initialCustomerId !== customerId) {
      setCustomerId(initialCustomerId);
    }
  }, [initialCustomerId]);

  useEffect(() => {
    const cust = customers.find(c => c.id === customerId);
    if (cust?.fatherName) {
      setCustomerFatherName(cust.fatherName);
    }
  }, [customerId, customers]);

  const addCatalogProductToPlan = (product: Product) => {
    setBuilderError(null);
    const canOverride = isOwner && allowNegativeOverride;
    if (product.stockQuantity <= 0 && !canOverride) {
      setBuilderError(`"${product.name}" has 0 stock. Purchase stock first or enable Owner Negative Override.`);
      return;
    }

    setItems(prev => {
      const existing = prev.find(i => i.productId === product.id);
      if (existing) {
        const nextQty = existing.quantity + 1;
        if (nextQty > product.stockQuantity && !canOverride) {
          setBuilderError(`Only ${product.stockQuantity} unit(s) available in stock for ${product.name}.`);
          return prev;
        }
        return prev.map(i =>
          i.productId === product.id
            ? { ...i, quantity: nextQty, total: nextQty * i.unitPrice }
            : i
        );
      }

      const firstInStock = product.serials?.find(s => s.status === 'In Stock');
      const defaultRate = Math.max(0, Number(product.retailPrice) || 0);
      return [
        ...prev,
        {
          productId: product.id,
          productName: product.name,
          modelNumber: product.modelNumber,
          quantity: 1,
          unitPrice: defaultRate,
          costPrice: product.purchasePrice || 0,
          total: defaultRate,
          selectedSerial: firstInStock?.serialNumber,
          engineNumber: firstInStock?.engineNumber || product.engineNumber,
          chassisNumber: firstInStock?.chassisNumber || product.chassisNumber,
          registrationNumber: firstInStock?.registrationNumber || product.registrationNumber,
        },
      ];
    });
  };

  useEffect(() => {
    if (externalProductToAdd && externalProductToAdd.tick > 0) {
      addCatalogProductToPlan(externalProductToAdd.product);
    }
  }, [externalProductToAdd?.tick]);

  const updateItemQty = (productId: string, qtyRaw: number) => {
    setBuilderError(null);
    const prod = products.find(p => p.id === productId);
    const nextQty = Math.max(1, Math.round(Number(qtyRaw) || 1));
    const canOverride = isOwner && allowNegativeOverride;
    if (prod && nextQty > prod.stockQuantity && !canOverride) {
      setBuilderError(`Only ${prod.stockQuantity} unit(s) available in stock for ${prod.name}.`);
      return;
    }
    setItems(prev =>
      prev.map(i =>
        i.productId === productId
          ? { ...i, quantity: nextQty, total: nextQty * i.unitPrice }
          : i
      )
    );
  };

  const updateItemRate = (productId: string, rateRaw: number) => {
    const safeRate = Math.max(0, Number(rateRaw) || 0);
    setItems(prev =>
      prev.map(i =>
        i.productId === productId
          ? { ...i, unitPrice: safeRate, total: i.quantity * safeRate }
          : i
      )
    );
  };

  const updateItemSerial = (productId: string, serialNo: string) => {
    const prod = products.find(p => p.id === productId);
    const matched = prod?.serials?.find(s => s.serialNumber === serialNo);
    setItems(prev =>
      prev.map(i =>
        i.productId === productId
          ? {
              ...i,
              selectedSerial: serialNo || undefined,
              engineNumber: matched?.engineNumber || i.engineNumber,
              chassisNumber: matched?.chassisNumber || i.chassisNumber,
              registrationNumber: matched?.registrationNumber || i.registrationNumber,
            }
          : i
      )
    );
  };

  const removeItem = (productId: string) => {
    setItems(prev => prev.filter(i => i.productId !== productId));
  };

  // Financial Calculations
  const itemsCashSum = useMemo(
    () => items.reduce((sum, i) => sum + (Number(i.total) || 0), 0),
    [items]
  );
  const cashPrice = items.length > 0 ? itemsCashSum : Math.max(0, Number(manualCashPrice) || 0);
  const advance = Math.max(0, Number(advanceInput) || 0);
  const months = Math.max(1, Math.min(60, Math.round(Number(monthsInput) || 12)));
  const markupPct = Math.max(0, Number(markupInput) || 0);

  const financials = useMemo(() => {
    if (pricingMode === 'total') {
      const totalWithDown = Math.max(0, Math.round(Number(customTotalInput) || 0));
      const totalFinancedPayable = Math.max(0, totalWithDown - advance);
      const basePrincipal =
        cashPrice > 0 ? Math.max(0, cashPrice - advance) : totalFinancedPayable;
      const financedAmount = Math.min(totalFinancedPayable, basePrincipal);
      const markupAmount = Math.max(0, totalFinancedPayable - financedAmount);
      const effectiveMarkupPct =
        financedAmount > 0 ? Number(((markupAmount / financedAmount) * 100).toFixed(1)) : 0;
      const built = buildInstallmentSchedule(
        totalFinancedPayable,
        financedAmount,
        markupAmount,
        months,
        startDate
      );
      return {
        financedAmount,
        markupAmount,
        effectiveMarkupPct,
        totalFinancedPayable,
        totalPayableWithDown: advance + totalFinancedPayable,
        monthlyInstallment: built.monthlyInstallment,
        schedule: built.schedule,
        firstDueDate: built.firstDueDate,
      };
    }

    if (pricingMode === 'qist') {
      const qist = Math.max(0, Math.round(Number(customQistInput) || 0));
      const totalFinancedPayable = qist * months;
      const basePrincipal =
        cashPrice > 0 ? Math.max(0, cashPrice - advance) : totalFinancedPayable;
      const financedAmount = Math.min(totalFinancedPayable, basePrincipal);
      const markupAmount = Math.max(0, totalFinancedPayable - financedAmount);
      const effectiveMarkupPct =
        financedAmount > 0 ? Number(((markupAmount / financedAmount) * 100).toFixed(1)) : 0;
      const built = buildInstallmentSchedule(
        totalFinancedPayable,
        financedAmount,
        markupAmount,
        months,
        startDate
      );
      return {
        financedAmount,
        markupAmount,
        effectiveMarkupPct,
        totalFinancedPayable,
        totalPayableWithDown: advance + totalFinancedPayable,
        monthlyInstallment: qist,
        schedule: built.schedule,
        firstDueDate: built.firstDueDate,
      };
    }

    // Default 'markup' mode
    const financedAmount = Math.max(0, cashPrice - advance);
    const markupAmount = Math.round((financedAmount * markupPct) / 100);
    const totalFinancedPayable = financedAmount + markupAmount;
    const built = buildInstallmentSchedule(
      totalFinancedPayable,
      financedAmount,
      markupAmount,
      months,
      startDate
    );
    return {
      financedAmount,
      markupAmount,
      effectiveMarkupPct: markupPct,
      totalFinancedPayable,
      totalPayableWithDown: advance + totalFinancedPayable,
      monthlyInstallment: built.monthlyInstallment,
      schedule: built.schedule,
      firstDueDate: built.firstDueDate,
    };
  }, [
    pricingMode,
    customTotalInput,
    customQistInput,
    cashPrice,
    advance,
    markupPct,
    months,
    startDate,
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBuilderError(null);

    const ok = onSubmitPlan({
      accountNumber:
        accountNumber.trim() || `INST-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`,
      customerId,
      manualCustomerName: manualCustomerName.trim(),
      manualCustomerPhone: manualCustomerPhone.trim(),
      customerFatherName: customerFatherName.trim(),
      items,
      manualProductName: manualProductName.trim(),
      cashPrice,
      downPayment: advance,
      markupPercentage: financials.effectiveMarkupPct,
      markupAmount: financials.markupAmount,
      financedAmount: financials.financedAmount,
      totalFinancedPayable: financials.totalFinancedPayable,
      totalPayableWithDown: financials.totalPayableWithDown,
      durationMonths: months,
      monthlyInstallment: financials.monthlyInstallment,
      startDate,
      firstDueDate: financials.firstDueDate,
      schedule: financials.schedule,
      guarantor1Name: guarantor1Name.trim(),
      guarantor1Phone: guarantor1Phone.trim(),
      notes: notes.trim(),
      allowNegativeOverride,
    });

    if (ok !== false) {
      setAccountNumber(`INST-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`);
      setItems([]);
      setPickerProductId('');
      setManualProductName('');
      setManualCashPrice('');
      setAdvanceInput('');
      setCustomTotalInput('');
      setCustomQistInput('');
      setPricingMode('markup');
      setManualCustomerName('');
      setManualCustomerPhone('');
      setGuarantor1Name('');
      setGuarantor1Phone('');
      setNotes('');
      setAllowNegativeOverride(false);
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-3.5 text-xs">
      {builderError && (
        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px] font-semibold">
          {builderError}
        </div>
      )}

      {/* Account # & Date */}
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Account #</label>
          <input
            type="text"
            value={accountNumber}
            onChange={e => setAccountNumber(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-indigo-700"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Start Date</label>
          <input
            type="date"
            value={startDate}
            onChange={e => setStartDate(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
          />
        </div>
      </div>

      {/* Customer Selector (optional in compact mode if already picked above) */}
      {!compact && (
        <div className="space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-bold text-slate-700">Customer Profile (Optional)</label>
            {onOpenQuickCustomer && (
              <button
                type="button"
                onClick={onOpenQuickCustomer}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-700 whitespace-nowrap"
              >
                <UserPlus className="h-3 w-3" />
                <span>+ Quick Customer</span>
              </button>
            )}
          </div>
          <select
            value={customerId}
            onChange={e => setCustomerId(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
          >
            <option value="">Manual / Walk-in Customer (Type below)</option>
            {customers.map(c => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.phone})
              </option>
            ))}
          </select>

          {!customerId && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={manualCustomerName}
                onChange={e => setManualCustomerName(e.target.value)}
                placeholder="Customer name (optional)"
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={manualCustomerPhone}
                onChange={e => setManualCustomerPhone(e.target.value)}
                placeholder="Phone (optional)"
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
          )}
        </div>
      )}

      {/* Multi-Item Selector (Auto Stock Deduction) */}
      <div className="p-3 rounded-xl border border-indigo-200 bg-indigo-50/40 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Package className="h-3.5 w-3.5 text-indigo-600" />
            <span className="text-[11px] font-bold text-slate-800">
              Installment Items ({items.length}) — Stock Auto-Deducted
            </span>
          </div>
        </div>

        <div className="flex gap-1.5">
          <select
            value={pickerProductId}
            onChange={e => {
              const pid = e.target.value;
              setPickerProductId(pid);
              const found = products.find(p => p.id === pid);
              if (found) {
                addCatalogProductToPlan(found);
                setPickerProductId('');
              }
            }}
            className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="">+ Add Catalog Product (Bike, Fridge, Fan...)</option>
            {products.map(p => (
              <option key={p.id} value={p.id}>
                {p.brand} {p.name} ({p.stockQuantity} in stock{p.retailPrice > 0 ? ` • ₨ ${p.retailPrice.toLocaleString()}` : ''})
              </option>
            ))}
          </select>
        </div>

        {items.length > 0 ? (
          <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
            {items.map(item => {
              const prod = products.find(p => p.id === item.productId);
              const availableSerials = prod?.serials?.filter(s => s.status === 'In Stock') || [];
              return (
                <div
                  key={item.productId}
                  className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{item.productName}</p>
                      <p className="text-[10px] text-slate-400 font-mono">
                        {item.modelNumber || 'Catalog'} • In Stock: {prod?.stockQuantity ?? 0}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.productId)}
                      className="text-slate-400 hover:text-rose-600 p-0.5"
                      title="Remove item"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {availableSerials.length > 0 && (
                    <select
                      value={item.selectedSerial || ''}
                      onChange={e => updateItemSerial(item.productId, e.target.value)}
                      className="w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-mono text-indigo-700"
                    >
                      <option value="">Select Serial / Engine / Chassis (Optional)</option>
                      {availableSerials.map(s => (
                        <option key={s.serialNumber} value={s.serialNumber}>
                          {s.serialNumber}
                          {s.engineNumber ? ` • Eng: ${s.engineNumber}` : ''}
                          {s.chassisNumber ? ` • Chs: ${s.chassisNumber}` : ''}
                        </option>
                      ))}
                    </select>
                  )}

                  {(item.engineNumber || item.chassisNumber) && (
                    <p className="text-[10px] font-mono text-slate-600 bg-slate-50 px-2 py-0.5 rounded">
                      {item.engineNumber ? `Eng: ${item.engineNumber}` : ''}{' '}
                      {item.chassisNumber ? `• Chs: ${item.chassisNumber}` : ''}
                    </p>
                  )}

                  <div className="grid grid-cols-3 gap-1.5 items-center pt-1 border-t border-slate-100">
                    <div>
                      <span className="block text-[9px] uppercase text-slate-400 font-bold">Qty</span>
                      <input
                        type="number"
                        min={1}
                        value={item.quantity}
                        onChange={e => updateItemQty(item.productId, Number(e.target.value))}
                        className="w-full rounded border border-slate-200 px-2 py-1 font-mono font-bold text-xs tabular-nums"
                      />
                    </div>
                    <div>
                      <span className="block text-[9px] uppercase text-slate-400 font-bold">Rate (₨)</span>
                      <input
                        type="number"
                        min={0}
                        value={item.unitPrice || ''}
                        placeholder="0"
                        onChange={e => updateItemRate(item.productId, Number(e.target.value))}
                        className="w-full rounded border border-slate-200 px-2 py-1 font-mono font-bold text-xs tabular-nums"
                      />
                    </div>
                    <div className="text-right">
                      <span className="block text-[9px] uppercase text-slate-400 font-bold">Total</span>
                      <span className="font-mono font-extrabold text-slate-900 tabular-nums">
                        ₨ {item.total.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={manualProductName}
              onChange={e => setManualProductName(e.target.value)}
              placeholder="Or type manual item (optional)"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
            />
            <input
              type="number"
              min={0}
              value={manualCashPrice}
              onChange={e => {
                setManualCashPrice(e.target.value);
                setPricingMode('markup');
              }}
              placeholder="Cash Price ₨ (optional)"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono font-bold text-xs tabular-nums"
            />
          </div>
        )}
      </div>

      {/* Financials: Advance, Total Payment, Monthly Qist, Months */}
      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-slate-700">
            Payment &amp; Qist Terms
          </span>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
              {pricingMode === 'total'
                ? 'Custom Total'
                : pricingMode === 'qist'
                ? 'Custom Qist'
                : 'Auto Markup %'}
            </span>
            {pricingMode !== 'markup' && (
              <button
                type="button"
                onClick={() => {
                  setPricingMode('markup');
                  setCustomTotalInput('');
                  setCustomQistInput('');
                }}
                className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-slate-500 hover:text-slate-800"
                title="Reset to Cash Price + Markup %"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono">
          <div>
            <label className="block font-sans text-[10px] font-bold text-slate-500 uppercase mb-1">
              Items Cash Total (₨)
            </label>
            <div className="rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-700 tabular-nums">
              ₨ {cashPrice.toLocaleString()}
            </div>
          </div>

          <div>
            <label className="block font-sans text-[10px] font-bold text-slate-500 uppercase mb-1">
              Advance (₨)
            </label>
            <input
              type="number"
              min={0}
              value={advanceInput}
              onChange={e => setAdvanceInput(e.target.value)}
              placeholder="0"
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-emerald-700 tabular-nums"
            />
          </div>

          <div>
            <label className="block font-sans text-[10px] font-bold text-slate-500 uppercase mb-1">
              Months
            </label>
            <input
              type="number"
              min={1}
              max={60}
              value={monthsInput}
              onChange={e => setMonthsInput(Math.max(1, Math.min(60, Number(e.target.value) || 1)))}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 tabular-nums"
            />
          </div>

          <div>
            <label className="block font-sans text-[10px] font-bold text-slate-500 uppercase mb-1">
              Total Payment (₨)
            </label>
            <input
              type="number"
              min={0}
              value={
                pricingMode === 'total'
                  ? customTotalInput
                  : financials.totalPayableWithDown || ''
              }
              onChange={e => {
                setPricingMode('total');
                setCustomTotalInput(e.target.value);
              }}
              placeholder="0"
              className="w-full rounded-lg border border-indigo-300 bg-white px-2.5 py-1.5 text-xs font-extrabold text-indigo-800 tabular-nums"
            />
          </div>

          <div>
            <label className="block font-sans text-[10px] font-bold text-slate-500 uppercase mb-1">
              Monthly Qist (₨)
            </label>
            <input
              type="number"
              min={0}
              value={
                pricingMode === 'qist'
                  ? customQistInput
                  : financials.monthlyInstallment || ''
              }
              onChange={e => {
                setPricingMode('qist');
                setCustomQistInput(e.target.value);
              }}
              placeholder="0"
              className="w-full rounded-lg border border-blue-300 bg-white px-2.5 py-1.5 text-xs font-extrabold text-blue-800 tabular-nums"
            />
          </div>

          <div>
            <label className="block font-sans text-[10px] font-bold text-slate-500 uppercase mb-1">
              Markup (%)
            </label>
            <input
              type="number"
              min={0}
              value={
                pricingMode === 'markup'
                  ? markupInput
                  : financials.effectiveMarkupPct
              }
              onChange={e => {
                setPricingMode('markup');
                setMarkupInput(e.target.value);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums"
            />
          </div>
        </div>

        {/* Quick Months presets */}
        <div className="flex flex-wrap items-center gap-1 pt-0.5">
          <span className="text-[10px] text-slate-500 font-semibold mr-1">Quick Months:</span>
          {[3, 6, 10, 12, 18, 24, 36].map(m => (
            <button
              key={m}
              type="button"
              onClick={() => setMonthsInput(m)}
              className={`px-2 py-0.5 rounded text-[10px] font-bold transition whitespace-nowrap ${
                months === m
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {m}m
            </button>
          ))}
        </div>
      </div>

      {/* Live Summary + Schedule Preview */}
      <div className="rounded-xl border border-blue-200 bg-blue-50/80 overflow-hidden">
        <div className="p-3 flex flex-wrap items-center justify-between gap-2 text-blue-950">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 block">
              Monthly Qist × {months} Months
            </span>
            <span className="text-lg font-black font-mono tabular-nums">
              ₨ {financials.monthlyInstallment.toLocaleString()} / mo
            </span>
          </div>
          <div className="text-right text-[11px] font-mono tabular-nums space-y-0.5">
            <div>Total Payment: <strong>₨ {financials.totalPayableWithDown.toLocaleString()}</strong></div>
            <div>Remaining Qist Balance: <strong>₨ {financials.totalFinancedPayable.toLocaleString()}</strong></div>
          </div>
        </div>

        {financials.schedule.length > 0 && (
          <div className="border-t border-blue-200 bg-white">
            <button
              type="button"
              onClick={() => setShowSchedulePreview(s => !s)}
              className="w-full px-3 py-1.5 flex items-center justify-between text-[11px] font-bold text-indigo-800 bg-indigo-50/70 hover:bg-indigo-100/70"
            >
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                <span>Schedule Preview ({financials.schedule.length} Installments)</span>
              </span>
              {showSchedulePreview ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
            {showSchedulePreview && (
              <div className="max-h-36 overflow-y-auto">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[9px] sticky top-0 border-b border-slate-200">
                    <tr>
                      <th className="py-1.5 px-2.5">Qist #</th>
                      <th className="py-1.5 px-2.5">Due Date</th>
                      <th className="py-1.5 px-2.5 text-right">Due Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {financials.schedule.map(row => (
                      <tr key={row.installmentNumber}>
                        <td className="py-1 px-2.5 font-bold text-slate-700">#{row.installmentNumber}</td>
                        <td className="py-1 px-2.5 text-slate-600">{row.dueDate}</td>
                        <td className="py-1 px-2.5 text-right font-bold text-slate-900">
                          ₨ {row.totalDue.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Guarantor & Notes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <input
          type="text"
          value={guarantor1Name}
          onChange={e => setGuarantor1Name(e.target.value)}
          placeholder="Guarantor / Zamin Name (optional)"
          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
        />
        <input
          type="text"
          value={guarantor1Phone}
          onChange={e => setGuarantor1Phone(e.target.value)}
          placeholder="Guarantor Phone (optional)"
          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
        />
      </div>

      <input
        type="text"
        value={notes}
        onChange={e => setNotes(e.target.value)}
        placeholder="Notes / Slip ref (optional)"
        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
      />

      {isOwner && (
        <label className="flex items-center gap-2 p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={allowNegativeOverride}
            onChange={e => setAllowNegativeOverride(e.target.checked)}
            className="rounded text-amber-600"
          />
          <span>Owner Override: Allow Negative Stock Installment</span>
        </label>
      )}

      <div className="flex gap-2 pt-1">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-3 text-xs shadow-sm transition whitespace-nowrap"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{submitLabel}</span>
        </button>
      </div>
    </form>
  );
};
