// src/features/dashboard/DashboardScreen.tsx — Live Executive Supermarket POS & ERP Dashboard
import React, { useState, useEffect, useCallback } from 'react';
import {
  TrendingUp,
  DollarSign,
  ShoppingCart,
  AlertTriangle,
  Package,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  CreditCard,
  Clock,
  Users,
  BarChart3,
  Receipt,
  Building2,
  Database,
  Layers,
  Calendar,
} from 'lucide-react';
import { appApi } from '../../shared/api';
import { formatMoney } from '../../../shared/money';
import { useI18n } from '../../shared/hooks/useI18n';
import { useToast } from '../../shared/ui/Toast';
import { KpiCard } from '../../shared/ui/KpiCard';

interface DashboardProps {
  onNavigate?: (nav: string, subMode?: 'pos' | 'history') => void;
}

export const DashboardScreen: React.FC<DashboardProps> = ({ onNavigate }) => {
  const { language, isRtl } = useI18n();
  const ur = language === 'ur';
  const { showToast } = useToast();

  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await appApi.erp.getDashboardSummary();
      if (res.ok && res.data) {
        setSummary(res.data);
        setLastUpdated(new Date());
      } else {
        // Fallback aggregation from live IPC endpoints if erp:dashboardSummary is unavailable
        const [invRes, prodRes, custRes, expRes] = await Promise.all([
          appApi.invoices.getRecent(),
          appApi.products.getAll(),
          appApi.customers.getAll(),
          appApi.stock.nearExpiry(45),
        ]);
        const invoices = (invRes.ok && invRes.data) || [];
        const products = (prodRes.ok && prodRes.data) || [];
        const customers = (custRes.ok && custRes.data) || [];
        const todayStr = new Date().toISOString().slice(0, 10);
        const monthPrefix = todayStr.slice(0, 7);
        const completed = invoices.filter((i: any) => i.status === 'completed');
        const todayInvs = completed.filter((i: any) => (i.date || '').startsWith(todayStr));
        const monthInvs = completed.filter((i: any) => (i.date || '').startsWith(monthPrefix));

        const calcCogs = (list: any[]) =>
          list.reduce(
            (s, inv) =>
              s +
              (inv.items || []).reduce((ls: number, it: any) => ls + (it.qty || 0) * (it.costMinor || 0), 0),
            0
          );

        const todayRev = todayInvs.reduce((s: number, i: any) => s + (i.grandTotalMinor || 0), 0);
        const todayCogs = calcCogs(todayInvs);
        const monthRev = monthInvs.reduce((s: number, i: any) => s + (i.grandTotalMinor || 0), 0);
        const monthCogs = calcCogs(monthInvs);

        setSummary({
          today: {
            invoiceCount: todayInvs.length,
            revenueMinor: todayRev,
            collectedMinor: todayInvs.reduce((s: number, i: any) => s + (i.paidMinor || 0), 0),
            creditMinor: todayInvs.reduce((s: number, i: any) => s + (i.balanceMinor || 0), 0),
            cogsMinor: todayCogs,
            grossProfitMinor: todayRev - todayCogs,
            expensesMinor: 0,
            netProfitMinor: todayRev - todayCogs,
          },
          month: {
            invoiceCount: monthInvs.length,
            revenueMinor: monthRev,
            collectedMinor: monthInvs.reduce((s: number, i: any) => s + (i.paidMinor || 0), 0),
            cogsMinor: monthCogs,
            grossProfitMinor: monthRev - monthCogs,
            expensesMinor: 0,
            netProfitMinor: monthRev - monthCogs,
          },
          receivablesMinor: customers.reduce((s: number, c: any) => s + Math.max(0, c.currentBalanceMinor || 0), 0),
          payablesMinor: 0,
          totalProducts: products.length,
          totalCustomers: customers.length,
          lowStock: products
            .filter((p: any) => p.trackStock !== false && p.currentStock <= p.reorderLevel)
            .slice(0, 12)
            .map((p: any) => ({
              id: p.id,
              sku: p.sku,
              name: p.name,
              current_stock: p.currentStock,
              reorder_level: p.reorderLevel,
            })),
          nearExpiry: (expRes.ok && expRes.data) || [],
          trend14: [],
          paymentSplit: [],
          topProducts: [],
          recentInvoices: invoices.slice(0, 8).map((i: any) => ({
            id: i.id,
            invoice_no: i.invoiceNo,
            date: i.date,
            customer_name: i.customerName,
            grand_total_minor: i.grandTotalMinor,
            paid_minor: i.paidMinor,
            balance_minor: i.balanceMinor,
            payment_type: i.paymentType,
            status: i.status,
          })),
        });
        setLastUpdated(new Date());
      }
    } catch {
      showToast(ur ? 'ڈیش بورڈ ڈیٹا لوڈ نہیں ہو سکا' : 'Unable to refresh dashboard metrics', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast, ur]);

  useEffect(() => {
    loadDashboard();
    const timer = setInterval(loadDashboard, 30000);
    return () => clearInterval(timer);
  }, [loadDashboard]);

  const handleQuickBackup = async () => {
    try {
      const res = await appApi.backup.create();
      showToast(
        res.ok
          ? ur ? 'بیک اپ کامیابی سے مکمل ہو گیا' : 'Database backup created successfully'
          : res.error || 'Backup failed',
        res.ok ? 'success' : 'error'
      );
    } catch {
      showToast(ur ? 'بیک اپ میں خرابی' : 'Backup error', 'error');
    }
  };

  const today = summary?.today || {};
  const month = summary?.month || {};
  const trend: any[] = summary?.trend14 || [];
  const maxTrendVal = Math.max(1, ...trend.map((d: any) => d.revenue_minor || 0));

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="flex-1 overflow-y-auto p-4 md:p-5 space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_#10b981]" />
            <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
              {ur ? 'لائیو کاروباری جائزہ' : 'Live Enterprise Command Center'}
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            {ur ? 'ضیاء اسٹور مالاکنڈ — ایگزیکٹو ڈیش بورڈ' : 'Zia Store Malakand — Executive Dashboard'}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono hidden sm:inline">
            {ur ? 'آخری اپڈیٹ:' : 'Updated:'} {lastUpdated.toLocaleTimeString()}
          </span>
          <button
            type="button"
            onClick={loadDashboard}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-white/15 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-emerald-400 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{ur ? 'تازہ کریں' : 'Refresh'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate?.('sales', 'pos')}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-bold shadow-md hover:brightness-110 transition cursor-pointer"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>{ur ? 'نیا بل (POS)' : 'New POS Sale'}</span>
          </button>
        </div>
      </div>

      {/* Primary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard
          variant="emerald"
          title={ur ? 'آج کی فروخت' : "Today's Sales"}
          value={formatMoney(today.revenueMinor || 0)}
          unit="PKR"
          subtitle={ur ? `${today.invoiceCount || 0} انوائسز آج` : `${today.invoiceCount || 0} invoices today`}
          icon={<TrendingUp className="w-5 h-5" />}
        />
        <KpiCard
          variant="blue"
          title={ur ? 'آج کا خالص منافع' : "Today's Net Profit"}
          value={formatMoney(today.netProfitMinor || 0)}
          unit="PKR"
          subtitle={
            ur
              ? `مجموعی نفع: ${formatMoney(today.grossProfitMinor || 0)}`
              : `Gross: ${formatMoney(today.grossProfitMinor || 0)}`
          }
          icon={<DollarSign className="w-5 h-5" />}
        />
        <KpiCard
          variant="indigo"
          title={ur ? 'ماہانہ آمدنی' : 'Monthly Revenue'}
          value={formatMoney(month.revenueMinor || 0)}
          unit="PKR"
          subtitle={
            ur
              ? `خالص منافع: ${formatMoney(month.netProfitMinor || 0)}`
              : `Net Profit: ${formatMoney(month.netProfitMinor || 0)}`
          }
          icon={<BarChart3 className="w-5 h-5" />}
        />
        <KpiCard
          variant="rose"
          title={ur ? 'ماہانہ اخراجات' : 'Monthly Expenses'}
          value={formatMoney(month.expensesMinor || 0)}
          unit="PKR"
          subtitle={
            ur
              ? `آج کے اخراجات: ${formatMoney(today.expensesMinor || 0)}`
              : `Today: ${formatMoney(today.expensesMinor || 0)}`
          }
          icon={<Wallet className="w-5 h-5" />}
        />
      </div>

      {/* Secondary Operational Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="rounded-xl p-3.5 bg-white/85 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>{ur ? 'وصول طلب (گاہک ادھار)' : 'Receivables (AR)'}</span>
            <ArrowUpRight className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-lg font-black font-mono text-slate-900 dark:text-white mt-1">
            {formatMoney(summary?.receivablesMinor || 0)}
          </div>
        </div>
        <div className="rounded-xl p-3.5 bg-white/85 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>{ur ? 'واجب الادا (سپلائرز)' : 'Payables (AP)'}</span>
            <ArrowDownRight className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-lg font-black font-mono text-slate-900 dark:text-white mt-1">
            {formatMoney(summary?.payablesMinor || 0)}
          </div>
        </div>
        <div className="rounded-xl p-3.5 bg-white/85 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>{ur ? 'فعال مصنوعات' : 'Active Products'}</span>
            <Package className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-lg font-black font-mono text-slate-900 dark:text-white mt-1">
            {(summary?.totalProducts || 0).toLocaleString()}
          </div>
        </div>
        <div className="rounded-xl p-3.5 bg-white/85 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>{ur ? 'رجسٹرڈ گاہک' : 'Active Customers'}</span>
            <Users className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-lg font-black font-mono text-slate-900 dark:text-white mt-1">
            {(summary?.totalCustomers || 0).toLocaleString()}
          </div>
        </div>
      </div>

      {/* Quick Action Launchpad */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {[
          { label: ur ? 'پی او ایس بلنگ' : 'POS Billing', icon: ShoppingCart, color: 'from-emerald-500 to-teal-600', onClick: () => onNavigate?.('sales', 'pos') },
          { label: ur ? 'انوائسز اور کوٹیشن' : 'Invoices & Quotes', icon: Receipt, color: 'from-blue-500 to-indigo-600', onClick: () => onNavigate?.('sales', 'history') },
          { label: ur ? 'اسٹاک اور بارکوڈ' : 'Inventory', icon: Layers, color: 'from-rose-500 to-pink-600', onClick: () => onNavigate?.('stock') },
          { label: ur ? 'مارٹ مینجمنٹ' : 'Mart Hub', icon: Building2, color: 'from-amber-500 to-orange-600', onClick: () => onNavigate?.('mart') },
          { label: ur ? 'کیش کلوزنگ' : 'Cash Closing', icon: Wallet, color: 'from-cyan-500 to-sky-600', onClick: () => onNavigate?.('register') },
          { label: ur ? 'فوری بیک اپ' : 'Backup Now', icon: Database, color: 'from-slate-700 to-slate-900', onClick: handleQuickBackup },
        ].map((act) => (
          <button
            key={act.label}
            type="button"
            onClick={act.onClick}
            className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/85 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-white/10 hover:border-emerald-400/60 hover:-translate-y-0.5 transition shadow-xs cursor-pointer text-start"
          >
            <span className={`w-8 h-8 rounded-lg bg-gradient-to-br ${act.color} text-white flex items-center justify-center shrink-0 shadow-sm`}>
              <act.icon className="w-4 h-4" />
            </span>
            <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{act.label}</span>
          </button>
        ))}
      </div>

      {/* Main Analytics Grid: 14-Day Sales Chart + Stock & Expiry Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 14-Day Revenue Trend Chart */}
        <div className="lg:col-span-2 rounded-2xl p-4 bg-white/85 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-500" />
                <span>{ur ? 'گزشتہ 14 دنوں کی فروخت کا رجحان' : '14-Day Live Sales Performance'}</span>
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {ur ? 'حقیقی مکمل شدہ انوائسز پر مبنی' : 'Computed from completed SQLite invoices'}
              </p>
            </div>
            {hoveredIdx !== null && trend[hoveredIdx] && (
              <div className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-xs font-bold text-emerald-700 dark:text-emerald-300 font-mono">
                {trend[hoveredIdx].day}: {formatMoney(trend[hoveredIdx].revenue_minor)} ({trend[hoveredIdx].invoices})
              </div>
            )}
          </div>

          {trend.length === 0 ? (
            <div className="h-52 flex flex-col items-center justify-center text-slate-400 text-xs gap-2">
              <BarChart3 className="w-8 h-8 opacity-40" />
              <span>{ur ? 'گزشتہ 14 دنوں میں کوئی مکمل شدہ فروخت نہیں ملی' : 'No completed sales recorded in the last 14 days'}</span>
            </div>
          ) : (
            <div className="h-52 flex items-end gap-1.5 pt-4 pb-2 px-1">
              {trend.map((point: any, idx: number) => {
                const pct = Math.max(8, Math.round(((point.revenue_minor || 0) / maxTrendVal) * 100));
                return (
                  <div
                    key={point.day}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="flex-1 flex flex-col items-center gap-1 h-full justify-end group cursor-pointer"
                  >
                    <div
                      className="w-full rounded-t-lg bg-gradient-to-t from-emerald-600 via-emerald-500 to-teal-400 group-hover:from-amber-500 group-hover:to-yellow-300 transition-all duration-200 shadow-xs"
                      style={{ height: `${pct}%` }}
                      title={`${point.day}: ${formatMoney(point.revenue_minor)} (${point.invoices} bills)`}
                    />
                    <span className="text-[9px] font-mono text-slate-500 dark:text-slate-400 truncate max-w-full">
                      {String(point.day).slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Low Stock & Expiry Alerts */}
        <div className="rounded-2xl p-4 bg-white/85 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <span>{ur ? 'اسٹاک اور ایکسپائری الرٹس' : 'Stock & Expiry Alerts'}</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigate?.('stock')}
              className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              {ur ? 'سب دیکھیں' : 'Manage'}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto max-h-56 space-y-2 pr-1">
            {(summary?.lowStock || []).length === 0 && (summary?.nearExpiry || []).length === 0 ? (
              <div className="py-10 text-center text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                {ur ? 'تمام اسٹاک اور بیچز محفوظ حد میں ہیں' : 'All inventory levels & batches are healthy'}
              </div>
            ) : (
              <>
                {(summary?.lowStock || []).slice(0, 6).map((item: any) => (
                  <div
                    key={`low-${item.id}`}
                    className="flex items-center justify-between p-2 rounded-lg bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-800/40 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-800 dark:text-slate-100 truncate">{item.name}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{item.sku}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white font-mono text-[10px] font-bold shrink-0">
                      {item.current_stock} / {item.reorder_level}
                    </span>
                  </div>
                ))}
                {(summary?.nearExpiry || []).slice(0, 4).map((b: any) => (
                  <div
                    key={`exp-${b.id}`}
                    className="flex items-center justify-between p-2 rounded-lg bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/40 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-800 dark:text-slate-100 truncate">{b.product_name || b.productName}</div>
                      <div className="text-[10px] text-amber-700 dark:text-amber-300 font-mono flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {b.expiry_date || b.expiryDate}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-mono text-[10px] font-bold shrink-0">
                      Qty {b.qty}
                    </span>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Grid: Top Products + Recent Invoices + Payment Methods */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Top Products */}
        <div className="rounded-2xl p-4 bg-white/85 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
            <Package className="w-4 h-4 text-blue-500" />
            <span>{ur ? 'زیادہ فروخت ہونے والی مصنوعات' : 'Top Performing Products (Month)'}</span>
          </h2>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {(summary?.topProducts || []).length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">{ur ? 'کوئی ڈیٹا دستیاب نہیں' : 'No monthly product sales yet'}</div>
            ) : (
              summary.topProducts.map((p: any, idx: number) => (
                <div key={p.id} className="flex items-center justify-between p-2 rounded-lg bg-slate-50/80 dark:bg-white/[0.04] text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 h-5 rounded-md bg-blue-600/15 text-blue-600 dark:text-blue-400 font-bold flex items-center justify-center text-[10px] shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="font-bold text-slate-800 dark:text-slate-100 truncate">{p.name}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{p.qty_sold} sold • Profit {formatMoney(p.profit_minor || 0)}</div>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                    {formatMoney(p.revenue_minor || 0)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Invoices */}
        <div className="lg:col-span-2 rounded-2xl p-4 bg-white/85 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-500" />
              <span>{ur ? 'حالیہ انوائسز' : 'Recent Live Invoices'}</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigate?.('sales', 'history')}
              className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              {ur ? 'تمام انوائسز' : 'View All Invoices'}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 text-start">
                  <th className="py-1.5 text-start font-semibold">#</th>
                  <th className="py-1.5 text-start font-semibold">{ur ? 'گاہک' : 'Customer'}</th>
                  <th className="py-1.5 text-start font-semibold">{ur ? 'ادائیگی' : 'Method'}</th>
                  <th className="py-1.5 text-end font-semibold">{ur ? 'کل رقم' : 'Total'}</th>
                  <th className="py-1.5 text-end font-semibold">{ur ? 'حالت' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {(summary?.recentInvoices || []).length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      {ur ? 'کوئی انوائس موجود نہیں' : 'No invoices recorded yet'}
                    </td>
                  </tr>
                ) : (
                  summary.recentInvoices.map((inv: any) => (
                    <tr key={inv.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.03]">
                      <td className="py-2 font-mono font-bold text-slate-800 dark:text-slate-200">#{inv.invoice_no}</td>
                      <td className="py-2 text-slate-700 dark:text-slate-300 truncate max-w-[160px]">{inv.customer_name || 'Walk-in'}</td>
                      <td className="py-2">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-[10px] font-semibold uppercase">
                          <CreditCard className="w-3 h-3" /> {inv.payment_type || 'cash'}
                        </span>
                      </td>
                      <td className="py-2 text-end font-mono font-bold text-slate-900 dark:text-white">
                        {formatMoney(inv.grand_total_minor || 0)}
                      </td>
                      <td className="py-2 text-end">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            inv.status === 'void'
                              ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                              : (inv.balance_minor || 0) > 0
                              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {inv.status === 'void' ? 'Void' : (inv.balance_minor || 0) > 0 ? 'Credit' : 'Paid'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
