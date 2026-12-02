import React, { useState, useMemo, useEffect } from 'react';
import { 
  TrendingUp, TrendingDown, ShoppingBag, CreditCard, 
  Package, AlertTriangle, UserPlus, DollarSign,
  UserCheck, Clock, PlusCircle, Database,
  ArrowUpRight, ArrowDownRight, Award, BarChart3, Wallet, Receipt, X, CheckCircle2, AlertCircle
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  Tooltip, CartesianGrid, Legend
} from 'recharts';
import { 
  getSales, getPurchases, getProducts, getCustomers, 
  getSuppliers, getInstallmentAccounts, getAttendance, 
  getVisitors, checkOutVisitor, getActiveUser, getSettings,
  getChartOfAccounts, recordDailyShopExpense,
  subscribeToDatabase
} from '../../services/storage';
import { ACCOUNT_IDS } from '../../services/accounting';

interface DashboardViewProps {
  onNavigate: (module: string) => void;
  onOpenQuickSale: () => void;
  onOpenQuickVisitor: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onOpenQuickSale,
  onOpenQuickVisitor
}) => {
  const [dateFilter, setDateFilter] = useState<'Today' | 'Week' | 'Month' | 'Year'>('Today');
  const [, setDbTick] = useState(0);
  useEffect(() => subscribeToDatabase(() => setDbTick(t => t + 1)), []);

  const sales = getSales();
  const purchases = getPurchases();
  const products = getProducts();
  const customers = getCustomers();
  const suppliers = getSuppliers();
  const installments = getInstallmentAccounts();
  const attendance = getAttendance();
  const visitors = getVisitors();
  const accounts = getChartOfAccounts();
  const settings = getSettings();
  const currentUser = getActiveUser();

  // Live Cash in Hand (ACC-101) & Daily Shop Expenses (ACC-506)
  const cashInHandAccount = accounts.find(a => a.id === 'ACC-101');
  const cashInHandBalance = cashInHandAccount?.currentBalance || 0;
  const dailyShopExpensesTotal = accounts.find(a => a.id === 'ACC-506')?.currentBalance || 0;

  // Quick Daily Shop Expense modal state
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expCategory, setExpCategory] = useState('Chai / Tea & Refreshment');
  const [expAmount, setExpAmount] = useState<string>('');
  const [expMethod, setExpMethod] = useState<'Cash' | 'Bank'>('Cash');
  const [expNotes, setExpNotes] = useState('');
  const [expError, setExpError] = useState<string | null>(null);
  const [expNotice, setExpNotice] = useState<string | null>(null);

  const handleSaveQuickExpense = (e: React.FormEvent) => {
    e.preventDefault();
    setExpError(null);
    const amt = Number(expAmount);
    if (!amt || amt <= 0) {
      setExpError('Please enter a valid expense amount greater than 0.');
      return;
    }
    try {
      const desc = expNotes.trim() ? `${expCategory} — ${expNotes.trim()}` : expCategory;
      const voucher = recordDailyShopExpense({
        expenseAccountId: ACCOUNT_IDS.DAILY_EXPENSES,
        amount: amt,
        paymentMethod: expMethod,
        description: desc,
      });
      setShowExpenseModal(false);
      setExpAmount('');
      setExpNotes('');
      setExpNotice(
        `Expense #${voucher.voucherNumber} (${desc} — ₨ ${amt.toLocaleString()}) deducted from ${expMethod === 'Cash' ? 'Cash in Hand' : 'Meezan Bank'}.`
      );
    } catch (err: any) {
      setExpError(err?.message || 'Could not record shop expense.');
    }
  };

  // Calculations
  const todayStr = new Date().toISOString().split('T')[0];
  const todaySales = sales.filter(s => s.date === todayStr || dateFilter === 'Year');

  const totalSalesRevenue = useMemo(() => 
    sales.reduce((sum, s) => sum + s.grandTotal, 0), [sales]);

  const todaySalesAmount = useMemo(() => 
    todaySales.reduce((sum, s) => sum + s.grandTotal, 0), [todaySales]);

  const todayCashReceived = useMemo(() => 
    todaySales.reduce((sum, s) => sum + s.paidAmount, 0), [todaySales]);

  const totalInventoryValuation = useMemo(() => 
    products.reduce((sum, p) => sum + (p.purchasePrice * p.stockQuantity), 0), [products]);

  const totalCustomerReceivables = useMemo(() => 
    customers.reduce((sum, c) => sum + c.currentBalance, 0), [customers]);

  const totalStockUnits = useMemo(() =>
    products.reduce((sum, p) => sum + p.stockQuantity, 0), [products]);

  // Low stock products
  const lowStockItems = useMemo(() => 
    products.filter(p => p.stockQuantity <= p.minStockLevel), [products]);

  // Overdue Installments
  const overdueAccounts = useMemo(() => 
    installments.filter(a => a.status === 'Overdue'), [installments]);

  // Visitors Inside
  const insideVisitors = useMemo(() => 
    visitors.filter(v => v.status === 'Inside'), [visitors]);

  // Staff Present Today
  const presentStaffCount = useMemo(() => 
    attendance.filter(a => a.date === todayStr && (a.status === 'Present' || a.status === 'Late')).length, 
    [attendance, todayStr]
  );

  // Dynamic Monthly Sales & Purchases aggregation for past 6 months with performance metrics
  const monthlyChartData = useMemo(() => {
    const months: { 
      month: string; 
      fullMonth: string; 
      yearMonth: string; 
      sales: number; 
      purchases: number; 
      invoicesCount: number;
    }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const yearMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const monthLabel = d.toLocaleString('default', { month: 'short' });
      const fullMonth = d.toLocaleString('default', { month: 'long', year: 'numeric' });
      months.push({ 
        month: monthLabel, 
        fullMonth, 
        yearMonth, 
        sales: 0, 
        purchases: 0, 
        invoicesCount: 0 
      });
    }

    sales.forEach(s => {
      const ym = s.date.slice(0, 7);
      const match = months.find(m => m.yearMonth === ym);
      if (match) {
        match.sales += s.grandTotal;
        match.invoicesCount += 1;
      }
    });

    purchases.forEach(p => {
      const ym = p.date.slice(0, 7);
      const match = months.find(m => m.yearMonth === ym);
      if (match) match.purchases += p.grandTotal;
    });

    // 6-Month Performance Insights
    const total6MonthSales = months.reduce((acc, m) => acc + m.sales, 0);
    const total6MonthPurchases = months.reduce((acc, m) => acc + m.purchases, 0);
    const avgMonthlySales = Math.round(total6MonthSales / 6);
    
    // Best month
    const bestMonth = [...months].sort((a, b) => b.sales - a.sales)[0];

    // Month-over-Month calculation (Current month vs Previous month)
    const currentMonthData = months[months.length - 1];
    const prevMonthData = months[months.length - 2];
    let momGrowth: number | null = null;
    if (prevMonthData && prevMonthData.sales > 0) {
      momGrowth = Math.round(((currentMonthData.sales - prevMonthData.sales) / prevMonthData.sales) * 100);
    } else if (currentMonthData && currentMonthData.sales > 0) {
      momGrowth = 100;
    }

    return { 
      data: months, 
      total6MonthSales, 
      total6MonthPurchases, 
      avgMonthlySales, 
      bestMonth, 
      momGrowth 
    };
  }, [sales, purchases]);

  // Dynamic Category Breakdown for Inventory
  const categoryBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    products.forEach(p => {
      const cat = p.category || 'General';
      map[cat] = (map[cat] || 0) + p.stockQuantity;
    });
    const total = Object.values(map).reduce((a, b) => a + b, 0) || 1;
    const colors = ['#2563eb', '#06b6d4', '#a855f7', '#f59e0b', '#10b981', '#ec4899'];
    return Object.entries(map).map(([name, count], idx) => ({
      name,
      count,
      pct: Math.round((count / total) * 100),
      color: colors[idx % colors.length]
    }));
  }, [products]);

  const isEmptyDatabase = products.length === 0 && sales.length === 0 && purchases.length === 0;

  return (
    <div className="space-y-6">
      {/* Top Welcome Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-white p-5 border border-slate-200 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black text-slate-900 tracking-tight">
              Welcome back, {currentUser.name}! 👋
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
              {currentUser.role}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold border bg-emerald-50 text-emerald-800 border-emerald-200">
              Production Database
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time live overview of showroom floor sales, inventory, recovery & visitors.
          </p>
        </div>

        {/* Date Filter Tabs */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold text-slate-600">
            {(['Today', 'Week', 'Month', 'Year'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setDateFilter(tab)}
                className={`px-3 py-1 rounded-lg transition ${
                  dateFilter === tab ? 'bg-white text-slate-900 shadow-2xs' : 'hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <button
            onClick={() => {
              setExpError(null);
              setExpAmount('');
              setExpNotes('');
              setShowExpenseModal(true);
            }}
            className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-2 text-xs font-bold text-rose-800 transition whitespace-nowrap shrink-0"
          >
            <Receipt className="h-4 w-4" />
            <span>+ Daily Expense</span>
          </button>

          <button
            onClick={onOpenQuickSale}
            className="flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition active:scale-98 whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>POS Sale</span>
          </button>
        </div>
      </div>

      {expNotice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>{expNotice}</span>
          </div>
          <button onClick={() => setExpNotice(null)} className="text-emerald-700 hover:text-emerald-900">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Empty Database Production Banner (Required by Part 2) */}
      {isEmptyDatabase && (
        <div className="p-6 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 text-blue-950 shadow-2xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Database className="h-5 w-5 text-blue-600 shrink-0" />
                <h3 className="text-sm font-black text-slate-900">
                  No business data available yet. Create your first transaction.
                </h3>
              </div>
              <p className="text-xs text-slate-600">
                This showroom database is in clean production mode. Begin by adding inventory items, registering customers, or issuing your first sales invoice.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={onOpenQuickSale}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition"
              >
                <PlusCircle className="h-4 w-4" />
                <span>Create Sale</span>
              </button>
              <button
                onClick={() => onNavigate('inventory')}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-bold text-xs transition"
              >
                <Package className="h-4 w-4" />
                <span>Add Product</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Low Stock Banner (Retaillet Screenshot style) */}
      {lowStockItems.length > 0 && (
        <div className="flex items-center justify-between p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200/80 text-amber-900 text-xs shadow-2xs">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
            <span>
              <strong>Stock Alert:</strong> {lowStockItems.map(i => `${i.name} (${i.stockQuantity} pcs left)`).slice(0, 2).join(', ')}
              {lowStockItems.length > 2 && ` and ${lowStockItems.length - 2} other items are running below reorder level.`}
            </span>
          </div>
          <button
            onClick={() => onNavigate('inventory')}
            className="font-bold text-amber-800 hover:text-amber-950 underline shrink-0 ml-3"
          >
            Restock Inventory →
          </button>
        </div>
      )}

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Today Sales */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Today's Sales</span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <ShoppingBag className="h-4 w-4" />
            </div>
          </div>
          <div>
            <p className="text-2xl font-black text-slate-900 font-mono tracking-tight">
              ₨ {todaySalesAmount.toLocaleString()}
            </p>
            <div className="flex items-center gap-1.5 text-xs mt-1 text-blue-700 font-semibold">
              <TrendingUp className="h-3.5 w-3.5" />
              <span>{todaySales.length} invoice(s) today</span>
            </div>
          </div>
        </div>

        {/* Card 2: Cash in Hand (Live Showroom Drawer ACC-101) */}
        <div
          onClick={() => onNavigate('accounting')}
          className="p-4 rounded-2xl bg-white border border-emerald-200 shadow-2xs space-y-2 cursor-pointer hover:border-emerald-400 transition"
          title="Click to open Cash in Hand & Daily Shop Expenses"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-800 uppercase tracking-wider">Cash in Hand (Drawer)</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <div>
            <p className="text-2xl font-black text-emerald-800 font-mono tabular-nums tracking-tight">
              ₨ {cashInHandBalance.toLocaleString()}
            </p>
            <div className="flex items-center justify-between text-[11px] mt-1 text-slate-500">
              <span>Today In: ₨ {todayCashReceived.toLocaleString()}</span>
              <span className="text-rose-700 font-mono font-semibold">
                Kharch: ₨ {dailyShopExpensesTotal.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Stock Valuation */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Stock Valuation</span>
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <Package className="h-4 w-4" />
            </div>
          </div>
          <div>
            <p className="text-2xl font-black text-slate-900 font-mono tracking-tight">
              ₨ {totalInventoryValuation > 1000000 ? `${(totalInventoryValuation / 1000000).toFixed(2)}M` : totalInventoryValuation.toLocaleString()}
            </p>
            <div className="flex items-center gap-1.5 text-xs mt-1 text-slate-500">
              <span>{products.length} Products ({totalStockUnits} units)</span>
            </div>
          </div>
        </div>

        {/* Card 4: Customer Receivables */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Receivables & Recovery</span>
            <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
              <CreditCard className="h-4 w-4" />
            </div>
          </div>
          <div>
            <p className="text-2xl font-black text-slate-900 font-mono tracking-tight">
              ₨ {totalCustomerReceivables.toLocaleString()}
            </p>
            <div className="flex items-center gap-1.5 text-xs mt-1 text-rose-600 font-semibold">
              <span>{overdueAccounts.length} Overdue Installments</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Charts & Analytics Row (Dynamic Real Data) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Sales & Purchases Trend Bar Chart (2 Cols) */}
        <div className="lg:col-span-2 rounded-2xl bg-white p-5 border border-slate-200 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">Last 6 Months Sales & Trade Performance</h3>
              </div>
              <p className="text-xs text-slate-400">Dynamic Recharts performance insights from showroom sales invoices</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <div className="flex items-center gap-1.5 font-medium">
                <span className="h-3 w-3 rounded-sm bg-blue-600" />
                <span className="text-slate-700">Total Sales</span>
              </div>
              <div className="flex items-center gap-1.5 font-medium">
                <span className="h-3 w-3 rounded-sm bg-amber-400" />
                <span className="text-slate-700">Stock Purchases</span>
              </div>
            </div>
          </div>

          {/* Quick Performance Insights Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
            <div className="space-y-0.5">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">6-Month Sales</span>
              <p className="font-black text-slate-900 font-mono text-sm">
                ₨ {monthlyChartData.total6MonthSales.toLocaleString()}
              </p>
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Monthly Average</span>
              <p className="font-bold text-blue-600 font-mono text-sm">
                ₨ {monthlyChartData.avgMonthlySales.toLocaleString()}
              </p>
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Peak Month</span>
              <div className="flex items-center gap-1">
                <Award className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                <p className="font-bold text-slate-800 text-xs truncate">
                  {monthlyChartData.bestMonth && monthlyChartData.bestMonth.sales > 0 
                    ? `${monthlyChartData.bestMonth.month} (₨ ${monthlyChartData.bestMonth.sales.toLocaleString()})` 
                    : 'No Sales Yet'}
                </p>
              </div>
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">MoM Trend</span>
              <div className="flex items-center gap-1">
                {monthlyChartData.momGrowth !== null ? (
                  monthlyChartData.momGrowth >= 0 ? (
                    <span className="inline-flex items-center gap-0.5 text-emerald-600 font-bold text-xs">
                      <ArrowUpRight className="h-3.5 w-3.5" />
                      +{monthlyChartData.momGrowth}%
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5 text-rose-600 font-bold text-xs">
                      <ArrowDownRight className="h-3.5 w-3.5" />
                      {monthlyChartData.momGrowth}%
                    </span>
                  )
                ) : (
                  <span className="text-slate-400 font-medium text-xs">0%</span>
                )}
                <span className="text-[10px] text-slate-400">vs prev mo</span>
              </div>
            </div>
          </div>

          {/* Recharts Bar Chart */}
          <div className="w-full min-w-0 h-64 pt-2">
            <ResponsiveContainer width="100%" height={240} minWidth={0} initialDimension={{ width: 520, height: 240 }}>
              <BarChart
                data={monthlyChartData.data}
                margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="month" 
                  stroke="#94a3b8" 
                  fontSize={11} 
                  tickLine={false} 
                  axisLine={{ stroke: '#e2e8f0' }} 
                />
                <YAxis 
                  stroke="#94a3b8" 
                  fontSize={10} 
                  tickLine={false} 
                  axisLine={false} 
                  tickFormatter={(val: number) => 
                    val >= 1000000 
                      ? `${(val / 1000000).toFixed(1)}M` 
                      : val >= 1000 
                        ? `${(val / 1000).toFixed(0)}k` 
                        : `${val}`
                  } 
                />
                <Tooltip 
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      const netTrade = (data.sales || 0) - (data.purchases || 0);
                      return (
                        <div className="bg-slate-900/95 backdrop-blur-xs text-white p-3 rounded-xl shadow-xl border border-slate-700 text-xs min-w-44 space-y-1.5 z-50">
                          <div className="font-bold text-slate-200 border-b border-slate-700 pb-1 flex items-center justify-between">
                            <span>{data.fullMonth || label}</span>
                            <span className="text-[10px] text-slate-400 font-mono">{data.yearMonth}</span>
                          </div>
                          <div className="flex items-center justify-between text-blue-400">
                            <span className="flex items-center gap-1.5 font-medium">
                              <span className="h-2 w-2 rounded-full bg-blue-500 inline-block" />
                              Total Sales:
                            </span>
                            <span className="font-bold font-mono">₨ {(data.sales || 0).toLocaleString()}</span>
                          </div>
                          <div className="flex items-center justify-between text-amber-400">
                            <span className="flex items-center gap-1.5 font-medium">
                              <span className="h-2 w-2 rounded-full bg-amber-400 inline-block" />
                              Purchases:
                            </span>
                            <span className="font-bold font-mono">₨ {(data.purchases || 0).toLocaleString()}</span>
                          </div>
                          <div className="flex items-center justify-between text-slate-300 text-[11px] pt-1 border-t border-slate-800">
                            <span>Net Flow:</span>
                            <span className={`font-mono font-bold ${netTrade >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {netTrade >= 0 ? '+' : ''}₨ {netTrade.toLocaleString()}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400 pt-0.5">
                            Orders: {data.invoicesCount || 0} invoices recorded
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar 
                  dataKey="sales" 
                  name="Sales Revenue" 
                  fill="#2563eb" 
                  radius={[5, 5, 0, 0]} 
                  maxBarSize={32}
                />
                <Bar 
                  dataKey="purchases" 
                  name="Stock Purchases" 
                  fill="#fbbf24" 
                  radius={[5, 5, 0, 0]} 
                  maxBarSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
            <span>Showroom Turnover: <strong>₨ {totalSalesRevenue.toLocaleString()}</strong> Cumulative Lifetime Sales</span>
            <button onClick={() => onNavigate('reports')} className="text-blue-600 font-bold hover:underline">
              View Detailed Analytics & Ledgers →
            </button>
          </div>
        </div>

        {/* Category Distribution Donut Chart with Dynamic Real Data */}
        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-2xs space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Inventory Distribution</h3>
            <p className="text-xs text-slate-400">Stock portfolio by product category</p>
          </div>

          <div className="relative flex items-center justify-center py-4">
            {/* SVG Donut */}
            <svg className="h-44 w-44 transform -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="38" stroke="#f1f5f9" strokeWidth="16" fill="transparent" />
              {categoryBreakdown.length > 0 ? (
                (() => {
                  let accumulatedPct = 0;
                  const circumference = 2 * Math.PI * 38; // ~238.76
                  return categoryBreakdown.map((cat, i) => {
                    const strokeDash = (cat.pct / 100) * circumference;
                    const strokeOffset = -(accumulatedPct / 100) * circumference;
                    accumulatedPct += cat.pct;
                    return (
                      <circle
                        key={i}
                        cx="50"
                        cy="50"
                        r="38"
                        stroke={cat.color}
                        strokeWidth="16"
                        strokeDasharray={`${strokeDash} ${circumference - strokeDash}`}
                        strokeDashoffset={strokeOffset}
                        fill="transparent"
                      />
                    );
                  });
                })()
              ) : (
                <circle cx="50" cy="50" r="38" stroke="#e2e8f0" strokeWidth="16" fill="transparent" />
              )}
            </svg>
            <div className="absolute text-center">
              <span className="text-xs font-bold text-slate-400 block uppercase">Warehouse</span>
              <span className="text-base font-extrabold text-slate-900">{totalStockUnits} Units</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            {categoryBreakdown.length > 0 ? (
              categoryBreakdown.slice(0, 4).map((c, i) => (
                <div key={i} className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                  <span className="text-slate-600 truncate">{c.name} ({c.pct}%)</span>
                </div>
              ))
            ) : (
              <p className="col-span-2 text-center text-slate-400 py-2">No category stock registered</p>
            )}
          </div>
        </div>
      </div>

      {/* Operational Highlights: Visitors Inside & Staff Attendance & Recent Invoices */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Visitors Inside Right Now */}
        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
                <UserPlus className="h-4 w-4" />
              </div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Visitors in Showroom ({insideVisitors.length})
              </h3>
            </div>
            <button
              onClick={onOpenQuickVisitor}
              className="text-[11px] font-semibold text-blue-600 hover:underline"
            >
              + Check In
            </button>
          </div>

          <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto">
            {insideVisitors.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No visitors currently inside.</p>
            ) : (
              insideVisitors.map(v => (
                <div key={v.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-slate-800">{v.name}</p>
                    <p className="text-[11px] text-slate-400">{v.purpose} • Host: {v.personToMeet}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      In {v.entryTime}
                    </span>
                    <button
                      onClick={() => checkOutVisitor(v.id)}
                      className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-medium"
                    >
                      Exit
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Staff Attendance Summary (Daftar Screenshot) */}
        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
                <UserCheck className="h-4 w-4" />
              </div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Staff Present Today ({presentStaffCount})
              </h3>
            </div>
            <button
              onClick={() => onNavigate('attendance')}
              className="text-[11px] font-semibold text-blue-600 hover:underline"
            >
              Attendance Sheet →
            </button>
          </div>

          <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto">
            {attendance.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No attendance records today.</p>
            ) : (
              attendance.slice(0, 4).map(a => (
                <div key={a.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-slate-800">{a.employeeName}</p>
                    <p className="text-[11px] text-slate-400">{a.notes || 'Duty shift'}</p>
                  </div>
                  <div className="text-right">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      a.status === 'Present' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                    }`}>
                      {a.status} ({a.checkInTime})
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Overdue Installments & Recovery Due */}
        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-rose-50 text-rose-600">
                <Clock className="h-4 w-4" />
              </div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Installment Follow-Ups ({overdueAccounts.length})
              </h3>
            </div>
            <button
              onClick={() => onNavigate('installments')}
              className="text-[11px] font-semibold text-blue-600 hover:underline"
            >
              Recovery Desk →
            </button>
          </div>

          <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto">
            {overdueAccounts.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No overdue installments! 100% on track.</p>
            ) : (
              overdueAccounts.map(inst => (
                <div key={inst.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-slate-800">{inst.customerName}</p>
                    <p className="text-[11px] text-slate-400">{inst.productName}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                      ₨ {inst.monthlyInstallment.toLocaleString()} Due
                    </span>
                    <p className="text-[10px] text-slate-400 mt-0.5">{inst.customerPhone}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Quick Daily Shop Expense Modal (Chai / Baraf / Refreshments) */}
      {showExpenseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-rose-600" />
                <h3 className="text-sm font-bold text-slate-900">Record Daily Shop Expense (Kharch)</h3>
              </div>
              <button onClick={() => setShowExpenseModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 flex items-center justify-between text-xs">
              <span className="font-semibold text-emerald-900">Available Cash in Hand:</span>
              <span className="font-mono font-black text-emerald-900">₨ {cashInHandBalance.toLocaleString()}</span>
            </div>

            {expError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                <span>{expError}</span>
              </div>
            )}

            <form onSubmit={handleSaveQuickExpense} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Expense Item / Category *</label>
                <select
                  value={expCategory}
                  onChange={e => setExpCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white p-2.5"
                >
                  <option value="Chai / Tea & Refreshment">Chai / Tea & Refreshment</option>
                  <option value="Baraf / Ice & Drinking Water">Baraf / Ice & Drinking Water</option>
                  <option value="Staff Lunch / Nashta">Staff Lunch / Nashta</option>
                  <option value="Showroom Cleaning / Sweeper">Showroom Cleaning / Sweeper</option>
                  <option value="Generator Fuel / Petrol">Generator Fuel / Petrol</option>
                  <option value="Local Loader / Rickshaw Fare">Local Loader / Rickshaw Fare</option>
                  <option value="Stationery / Print / Misc">Stationery / Print / Misc</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Amount (₨) *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={expAmount}
                    onChange={e => setExpAmount(e.target.value)}
                    placeholder="e.g. 350"
                    className="w-full rounded-xl border border-slate-200 p-2.5 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Paid From *</label>
                  <select
                    value={expMethod}
                    onChange={e => setExpMethod(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5"
                  >
                    <option value="Cash">Cash in Hand (Drawer)</option>
                    <option value="Bank">Meezan Bank</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Notes</label>
                <input
                  type="text"
                  value={expNotes}
                  onChange={e => setExpNotes(e.target.value)}
                  placeholder="Optional details (e.g. Morning chai & baraf)"
                  className="w-full rounded-xl border border-slate-200 p-2.5"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowExpenseModal(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-2 font-medium text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-rose-600 hover:bg-rose-700 py-2 font-bold text-white"
                >
                  Record Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
