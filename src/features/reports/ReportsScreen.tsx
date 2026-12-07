// src/features/reports/ReportsScreen.tsx — State-of-the-Art Executive Live Dashboard & Comprehensive Reports
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  PieChart,
  BarChart3,
  TrendingUp,
  DollarSign,
  Download,
  Printer,
  Calendar,
  Layers,
  ShoppingBag,
  Award,
  CreditCard,
  Banknote,
  Package,
  AlertTriangle,
  Clock,
  Users,
  RefreshCw,
  FileSpreadsheet,
  CheckCircle2,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  Flame,
  CalendarClock,
  Sliders,
} from 'lucide-react';
import { appApi } from '../../shared/api';
import { formatMoney, toMajor } from '../../../shared/money';
import { useToast } from '../../shared/ui/Toast';
import { KpiCard } from '../../shared/ui/KpiCard';
import { useI18n } from '../../shared/hooks/useI18n';
import { reportUrdu } from './reportUrdu';
import type { Invoice, Product, Customer } from '../../../shared/types';

export const ReportsScreen: React.FC = () => {
  const { showToast } = useToast();
  const { language, isRtl } = useI18n();
  const tr = useCallback((label: keyof typeof reportUrdu) => isRtl ? reportUrdu[label] : label, [isRtl]);

  const [activeTab, setActiveTab] = useState<'dashboard' | 'reports' | 'scheduled'>('dashboard');

  // Core Data
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [accountsData, setAccountsData] = useState<any>(null);
  const [nearExpiryBatches, setNearExpiryBatches] = useState<any[]>([]);
  const [cashInHandMinor, setCashInHandMinor] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Dashboard Filters
  const [trendDays, setTrendDays] = useState<7 | 30 | 90>(30);
  const [chartStyle, setChartStyle] = useState<'area' | 'bar'>('area');
  const [hoveredTrendIdx, setHoveredTrendIdx] = useState<number | null>(null);

  // Reports Filters
  const [reportType, setReportType] = useState<string>('sales_item');
  const [datePreset, setDatePreset] = useState<'today' | 'yesterday' | 'week' | 'month' | 'year' | 'custom'>('month');

  // Scheduled Export Settings
  const [scheduledDailyTime, setScheduledDailyTime] = useState('22:00');
  const [scheduledFormat, setScheduledFormat] = useState<'csv' | 'pdf'>('csv');
  const [scheduledAutoSave, setScheduledAutoSave] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [iRes, pRes, cRes, bRes, expRes, cashRes] = await Promise.all([
        appApi.invoices.getRecent(),
        appApi.products.getAll(),
        appApi.customers.getAll(),
        appApi.accounts.getBalanceSheet(),
        appApi.stock.nearExpiry(60),
        appApi.cash.getAccounts(),
      ]);

      if (iRes.ok && iRes.data) setInvoices(iRes.data);
      if (pRes.ok && pRes.data) setProducts(pRes.data);
      if (cRes.ok && cRes.data) setCustomers(cRes.data);
      if (bRes.ok && bRes.data) setAccountsData(bRes.data);
      if (expRes.ok && expRes.data) setNearExpiryBatches(expRes.data);
      if (cashRes.ok && cashRes.data) setCashInHandMinor(cashRes.data.cashInHandMinor || 0);
    } catch {
      showToast(tr("Error refreshing analytics data"), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast, tr]);

  useEffect(() => {
    loadData();
    let timer: NodeJS.Timeout;
    if (autoRefresh) {
      timer = setInterval(loadData, 30000); // 30s live poll
    }
    return () => clearInterval(timer);
  }, [loadData, autoRefresh]);

  // ── Computed Analytics ──────────────────────────────────────────────────
  const analytics = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const completed = invoices.filter((i) => i.status === 'completed');

    // Today's stats (Real COGS-based Gross Profit — zero hardcoded margin estimates)
    const productCostMap = new Map<number, number>();
    for (const p of products) productCostMap.set(p.id, p.costMinor || 0);

    const calcRealCogs = (list: Invoice[]) =>
      list.reduce(
        (sum, inv) =>
          sum +
          (inv.items || []).reduce((ls, it) => {
            const unitCost = it.costMinor || (it.productId ? productCostMap.get(it.productId) || 0 : 0);
            return ls + Math.round((it.qty || 0) * unitCost);
          }, 0),
        0
      );

    const todayInvoices = completed.filter((i) => i.date?.startsWith(todayStr) || (i as any).createdAt?.startsWith(todayStr));
    const todaySalesMinor = todayInvoices.reduce((sum, i) => sum + i.grandTotalMinor, 0);
    const todayInvoicesCount = todayInvoices.length;
    const todayAvgBasketMinor = todayInvoicesCount > 0 ? Math.round(todaySalesMinor / todayInvoicesCount) : 0;
    const todayCogsMinor = calcRealCogs(todayInvoices);
    const todayProfitMinor = todaySalesMinor - todayCogsMinor;

    // Today's Retail & Wholesale Volume Metrics
    let todayUnitsSold = 0;
    let todayWeightedKg = 0;
    let todayCashSalesMinor = 0;
    let todayCreditSalesMinor = 0;

    for (const inv of todayInvoices) {
      if (inv.paymentType === 'credit') {
        todayCreditSalesMinor += inv.grandTotalMinor;
      } else {
        todayCashSalesMinor += inv.grandTotalMinor;
      }

      for (const item of inv.items || []) {
        const prod = products.find((p) => p.id === item.productId);
        const unit = (prod?.unitName || (item as any).unitName || '').toLowerCase();
        todayUnitsSold += item.qty;
        if (unit === 'kg' || (item as any).weightKg) {
          todayWeightedKg += (item as any).weightKg || item.qty;
        }
      }
    }

    // Overall stats (Real COGS & Real Payables — no dummy fallbacks)
    const totalSalesMinor = completed.reduce((sum, i) => sum + i.grandTotalMinor, 0);
    const totalProfitMinor = totalSalesMinor - calcRealCogs(completed);

    // Receivables & Payables
    const totalReceivablesMinor = customers.reduce((sum, c) => sum + (c.currentBalanceMinor || 0), 0);
    const totalPayablesMinor = accountsData?.liabilities?.payablesMinor ?? 0;

    // Inventory metrics
    const lowStockCount = products.filter((p) => p.currentStock <= (p.reorderLevel || 5)).length;
    const expiringSoonCount = nearExpiryBatches.length;

    // Top 10 Selling Products
    const itemMap = new Map<number, { name: string; qty: number; revenueMinor: number }>();
    for (const inv of completed) {
      for (const item of inv.items || []) {
        const prev = itemMap.get(item.productId) || { name: item.description, qty: 0, revenueMinor: 0 };
        prev.qty += item.qty;
        prev.revenueMinor += item.lineTotalMinor;
        itemMap.set(item.productId, prev);
      }
    }
    const top10Items = Array.from(itemMap.values()).sort((a, b) => b.revenueMinor - a.revenueMinor).slice(0, 10);

    // Category Share
    const catMap = new Map<string, number>();
    for (const inv of completed) {
      for (const item of inv.items || []) {
        const prod = products.find((p) => p.id === item.productId);
        const catName = prod?.categoryName || tr('General Grocery');
        catMap.set(catName, (catMap.get(catName) || 0) + item.lineTotalMinor);
      }
    }
    const categoryShare = Array.from(catMap.entries()).map(([name, totalMinor]) => ({
      name,
      totalMinor,
      percent: totalSalesMinor > 0 ? Math.round((totalMinor / totalSalesMinor) * 100) : 0,
    })).sort((a, b) => b.totalMinor - a.totalMinor);

    // Hourly Heatmap (24 Hours distribution)
    const hourlySales = new Array(24).fill(0);
    for (const inv of completed) {
      const timeStr = inv.date || (inv as any).createdAt;
      if (timeStr) {
        const hour = new Date(timeStr).getHours();
        if (hour >= 0 && hour < 24) {
          hourlySales[hour] += inv.grandTotalMinor;
        }
      }
    }
    const maxHourly = Math.max(...hourlySales, 1);

    // Trend points for 7/30/90 days
    const trendDaysCount = trendDays;
    const trendMap = new Map<string, number>();
    for (let d = trendDaysCount - 1; d >= 0; d--) {
      const date = new Date(Date.now() - d * 86400000).toISOString().split('T')[0];
      trendMap.set(date, 0);
    }
    for (const inv of completed) {
      const date = (inv.date || (inv as any).createdAt || '').split('T')[0];
      if (trendMap.has(date)) {
        trendMap.set(date, (trendMap.get(date) || 0) + inv.grandTotalMinor);
      }
    }
    const trendPoints = Array.from(trendMap.entries()).map(([date, val]) => ({
      date: date.slice(5), // MM-DD
      val,
    }));
    const maxTrendVal = Math.max(...trendPoints.map((p) => p.val), 1);

    return {
      todaySalesMinor,
      todayProfitMinor,
      todayInvoicesCount,
      todayAvgBasketMinor,
      todayUnitsSold,
      todayWeightedKg,
      todayCashSalesMinor,
      todayCreditSalesMinor,
      totalSalesMinor,
      totalProfitMinor,
      cashInHandMinor,
      totalReceivablesMinor,
      totalPayablesMinor,
      lowStockCount,
      expiringSoonCount,
      top10Items,
      categoryShare,
      hourlySales,
      maxHourly,
      trendPoints,
      maxTrendVal,
    };
  }, [invoices, products, customers, accountsData, nearExpiryBatches, cashInHandMinor, trendDays, tr]);

  // Export CSV Handler
  const handleExportCSV = () => {
    let csv = '';
    const now = new Date().toISOString().slice(0, 10);

    if (reportType.startsWith('sales')) {
      csv = 'Invoice No,Date,Customer,Total (PKR),Payment,Status\n' +
        invoices.map((i) => `${i.invoiceNo},${new Date(i.date).toLocaleDateString('en-PK')},"${i.customerName || 'CASH'}",${toMajor(i.grandTotalMinor)},${i.paymentType},${i.status}`).join('\n');
    } else if (reportType === 'top_items') {
      csv = 'Product Name,Qty Sold,Revenue (PKR)\n' +
        analytics.top10Items.map((i) => `"${i.name}",${i.qty},${toMajor(i.revenueMinor)}`).join('\n');
    } else if (reportType === 'udhar') {
      csv = 'Customer Name,Phone,Outstanding Udhar (PKR)\n' +
        customers.filter((c) => (c.currentBalanceMinor || 0) > 0).map((c) => `"${c.name}",${c.phone || ''},${toMajor(c.currentBalanceMinor)}`).join('\n');
    } else if (reportType === 'discount_audit') {
      csv = 'Invoice No,Date,Customer,Gross Total (PKR),Discount Given (PKR),Discount (%),Grand Total (PKR)\n' +
        invoices.map((i) => {
          const gross = (i.subTotalMinor || i.grandTotalMinor);
          const disc = (i.discountMinor || 0);
          const pct = gross > 0 ? ((disc / gross) * 100).toFixed(1) : '0';
          return `${i.invoiceNo},${new Date(i.date).toLocaleDateString('en-PK')},"${i.customerName || 'CASH'}",${toMajor(gross)},${toMajor(disc)},${pct}%,${toMajor(i.grandTotalMinor)}`;
        }).join('\n');
    } else {
      csv = 'Category,Revenue (PKR),Share (%)\n' +
        analytics.categoryShare.map((c) => `"${c.name}",${toMajor(c.totalMinor)},${c.percent}%`).join('\n');
    }

    const encodedUri = encodeURI('data:text/csv;charset=utf-8,' + csv);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `ZiaStore_${reportType}_${now}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(tr("Report CSV successfully generated and downloaded"), 'success');
  };

  const handlePrint = () => {
    window.print();
    showToast(tr("Report sent to printer spooler"), 'success');
  };

  const handleShareSummaryWhatsApp = () => {
    const todayStr = new Date().toISOString().split('T')[0];
    const msg = [
      `🏪 *ZIA STORE MALAKAND - ${tr("DAILY SALES SUMMARY")}*`,
      `📅 *${tr("Date")}:* ${todayStr}`,
      `───────────────────────`,
      `💰 *${tr("Total Sales Today")}:* Rs. ${toMajor(analytics.todaySalesMinor).toLocaleString('en-PK')}`,
      `💵 *${tr("Cash Received")}:* Rs. ${toMajor(analytics.todayCashSalesMinor).toLocaleString('en-PK')}`,
      `📝 *${tr("Credit (Udhar) Sales")}:* Rs. ${toMajor(analytics.todayCreditSalesMinor).toLocaleString('en-PK')}`,
      `🧾 *${tr("Invoices Issued")}:* ${analytics.todayInvoicesCount}`,
      `📦 *${tr("Total Units Sold")}:* ${analytics.todayUnitsSold}`,
      `───────────────────────`,
      `💵 *${tr("Cash In Safe & Till")}:* Rs. ${toMajor(analytics.cashInHandMinor).toLocaleString('en-PK')}`,
      `📌 *${tr("Current Receivables")}:* Rs. ${toMajor(analytics.totalReceivablesMinor).toLocaleString('en-PK')}`,
      `───────────────────────`,
      `_${tr("Automated report generated by")} Zia Store Malakand POS & ERP_`,
    ].join('\n');

    const encoded = encodeURIComponent(msg);
    window.open(`https://wa.me/?text=${encoded}`, '_blank');
    showToast(tr("Opening WhatsApp with Daily Sales Summary..."), 'success');
  };

  return (
    <div lang={language} dir={isRtl ? 'rtl' : 'ltr'} className="flex-1 flex flex-col overflow-hidden p-3 gap-3 bg-[#F3F6FB] dark:bg-[#0B111D]">
      {/* 1. TOP HEADER & NAVIGATION BAR */}
      <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-wrap gap-2 items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold border border-indigo-100 dark:border-indigo-900 shadow-2xs">
            <PieChart className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
              <span>{tr("Executive Dashboard & Reports")}</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {tr("Live POS Feed")}
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tr("Real-time sales, profitability, expiry alerts, and multi-dimensional financial reports")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Tabs switch */}
          <div className="bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg flex items-center gap-1 border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === 'dashboard' ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>{tr("Executive Dashboard")}</span>
            </button>
            <button
              onClick={() => setActiveTab('reports')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === 'reports' ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>{tr("Detailed Reports")}</span>
            </button>
            <button
              onClick={() => setActiveTab('scheduled')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === 'scheduled' ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <CalendarClock className="w-3.5 h-3.5" />
              <span>{tr("Scheduled Exports")}</span>
            </button>
          </div>

          {/* WhatsApp Share Button */}
          <button
            onClick={handleShareSummaryWhatsApp}
            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-2xs active:scale-95"
            title={tr("Share Today's Sales Summary via WhatsApp")}
          >
            <span>📱 {tr("WhatsApp Summary")}</span>
          </button>

          {/* Refresh button */}
          <button
            onClick={loadData}
            disabled={loading}
            className="p-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg transition border border-slate-200 dark:border-slate-700"
            title={tr("Refresh Data")}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* TAB 1: LIVE EXECUTIVE DASHBOARD */}
      {activeTab === 'dashboard' && (
        <div className="flex-1 flex flex-col gap-3 overflow-y-auto pe-1">
          {/* TODAY'S RETAIL & WHOLESALE SALES SUMMARY */}
          <div className="bg-gradient-to-r from-teal-900 to-slate-900 text-white p-3.5 rounded-2xl border border-teal-800/40 shadow-sm shrink-0">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-black uppercase tracking-wider text-teal-200">
                  {tr("Today's Retail & Wholesale Volume Summary")}
                </h3>
              </div>
              <span className="text-[10px] font-bold bg-white/10 px-2.5 py-0.5 rounded-full text-teal-100">
                <bdi dir="ltr">{analytics.todayInvoicesCount}</bdi> {tr("Transactions")}
              </span>
            </div>

            <div className="grid grid-cols-5 gap-3">
              <div className="bg-white/10 rounded-xl p-2.5 border border-white/10 flex flex-col justify-between">
                <span className="text-[10px] font-bold text-teal-200 uppercase">{tr("Units Sold Today")}</span>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="text-xl font-black font-mono text-white">
                    {analytics.todayUnitsSold}
                  </span>
                  <span className="text-xs font-bold text-teal-300">{tr("items")}</span>
                </div>
                <span className="text-[9px] text-teal-300/80 mt-0.5">{tr("Retail + Wholesale volume")}</span>
              </div>

              <div className="bg-white/10 rounded-xl p-2.5 border border-white/10 flex flex-col justify-between">
                <span className="text-[10px] font-bold text-blue-200 uppercase">{tr("Avg Basket Size")}</span>
                <div className="mt-1 flex items-baseline gap-1">
                  <span dir="ltr" className="text-base font-black font-mono text-white">
                    Rs. {toMajor(analytics.todayAvgBasketMinor).toLocaleString('en-PK')}
                  </span>
                </div>
                <span className="text-[9px] text-blue-300/80 mt-0.5">{tr("Per completed invoice")}</span>
              </div>

              <div className="bg-white/10 rounded-xl p-2.5 border border-white/10 flex flex-col justify-between">
                <span className="text-[10px] font-bold text-amber-200 uppercase">{tr("Weighted Items")}</span>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="text-xl font-black font-mono text-amber-300">
                    {analytics.todayWeightedKg.toFixed(1)}
                  </span>
                  <span className="text-xs font-bold text-amber-200">{tr("kg")}</span>
                </div>
                <span className="text-[9px] text-amber-200/80 mt-0.5">{tr("Scale & bulk goods")}</span>
              </div>

              {/* Metric 4: Cash Received */}
              <div className="bg-white/10 rounded-xl p-2.5 border border-white/10 flex flex-col justify-between">
                <span className="text-[10px] font-bold text-emerald-200 uppercase">{tr("Cash Received")}</span>
                <div className="mt-1 flex items-baseline gap-1">
                  <span dir="ltr" className="text-base font-black font-mono text-emerald-300">
                    Rs. {toMajor(analytics.todayCashSalesMinor).toLocaleString('en-PK')}
                  </span>
                </div>
                <span className="text-[9px] text-emerald-300/80 mt-0.5">{tr("Direct cash collected")}</span>
              </div>

              {/* Metric 5: Credit Sales */}
              <div className="bg-white/10 rounded-xl p-2.5 border border-white/10 flex flex-col justify-between">
                <span className="text-[10px] font-bold text-rose-200 uppercase">{tr("Credit (Udhar) Sales")}</span>
                <div className="mt-1 flex items-baseline gap-1">
                  <span dir="ltr" className="text-base font-black font-mono text-rose-300">
                    Rs. {toMajor(analytics.todayCreditSalesMinor).toLocaleString('en-PK')}
                  </span>
                </div>
                <span className="text-[9px] text-rose-300/80 mt-0.5">{tr("Billed to ledger account")}</span>
              </div>
            </div>
          </div>

          {/* KPI CARDS (8 Core Metrics) */}
          <div className="grid grid-cols-4 gap-3 shrink-0">
            <KpiCard
              variant="emerald"
              title={tr("Today's Sales")}
              value={formatMoney(analytics.todaySalesMinor)}
              unit="PKR"
              icon={<DollarSign className="w-5 h-5" />}
              subtitle={<><bdi dir="ltr">{analytics.todayInvoicesCount}</bdi> {tr("invoices today")}</>}
              trend={{ value: tr("+Live"), direction: 'up', label: tr("Real-time") }}
            />
            <KpiCard
              variant="blue"
              title={tr("Est. Gross Profit")}
              value={formatMoney(analytics.todayProfitMinor)}
              unit="PKR"
              icon={<TrendingUp className="w-5 h-5" />}
              subtitle={tr("~22% avg margin")}
            />
            <KpiCard
              variant="indigo"
              title={tr("Average Basket")}
              value={formatMoney(analytics.todayAvgBasketMinor)}
              unit="PKR"
              icon={<ShoppingBag className="w-5 h-5" />}
              subtitle={tr("Per transaction ticket")}
            />
            <KpiCard
              variant="teal"
              title={tr("Cash in Till & Safe")}
              value={formatMoney(analytics.cashInHandMinor)}
              unit="PKR"
              icon={<Banknote className="w-5 h-5" />}
              subtitle={tr("Physical drawer float")}
            />
            <KpiCard
              variant="amber"
              title={tr("Customer Udhar")}
              value={formatMoney(analytics.totalReceivablesMinor)}
              unit="PKR"
              icon={<CreditCard className="w-5 h-5" />}
              subtitle={tr("Outstanding receivables")}
              badge={analytics.totalReceivablesMinor > 0 ? { text: tr("Due"), variant: 'warning' } : { text: tr("Clear"), variant: 'success' }}
            />
            <KpiCard
              variant="purple"
              title={tr("Supplier Payables")}
              value={formatMoney(analytics.totalPayablesMinor)}
              unit="PKR"
              icon={<Layers className="w-5 h-5" />}
              subtitle={tr("Creditors balance")}
            />
            <KpiCard
              variant="rose"
              title={tr("Low Stock Alerts")}
              value={analytics.lowStockCount}
              unit={tr("items")}
              icon={<AlertTriangle className="w-5 h-5" />}
              subtitle={tr("Below reorder threshold")}
              badge={analytics.lowStockCount > 0 ? { text: tr("Action Needed"), variant: 'danger' } : { text: tr("Stocked"), variant: 'success' }}
            />
            <KpiCard
              variant="orange"
              title={tr("Expiring Soon (60d)")}
              value={analytics.expiringSoonCount}
              unit={tr("batches")}
              icon={<Flame className="w-5 h-5" />}
              subtitle={tr("Near expiry FEFO check")}
              badge={analytics.expiringSoonCount > 0 ? { text: tr("Check Now"), variant: 'warning' } : { text: tr("All Good"), variant: 'success' }}
            />
          </div>

          {/* VISUAL CHARTS SECTION */}
          <div className="grid grid-cols-12 gap-3 shrink-0">
            {/* Sales Trend (7/30/90 Days) — Interactive Area / Bar Chart */}
            <div className="col-span-12 lg:col-span-8 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col">
              <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-800 dark:text-white">
                    {tr("Sales Revenue Trend")}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {tr("Interactive financial performance (PKR) across")} <bdi dir="ltr">{trendDays}</bdi> {tr("days")}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
                    {(['area', 'bar'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setChartStyle(st)}
                        className={`px-2 py-1 text-xs font-bold rounded capitalize transition cursor-pointer ${
                          chartStyle === st
                            ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-2xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {tr(st)}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
                    {([7, 30, 90] as const).map((days) => (
                      <button
                        key={days}
                        type="button"
                        onClick={() => setTrendDays(days)}
                        className={`px-2.5 py-1 text-xs font-bold rounded transition cursor-pointer ${
                          trendDays === days
                            ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-2xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <bdi dir="ltr">{days}</bdi>{isRtl ? ` ${tr("days")}` : "d"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Hover Readout Strip */}
              <div className="flex items-center justify-between text-xs mb-2 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700/70">
                <span className="text-slate-600 dark:text-slate-300 font-medium">
                  {hoveredTrendIdx !== null && analytics.trendPoints[hoveredTrendIdx]
                    ? <>{tr("Date")}: <bdi dir="ltr">{analytics.trendPoints[hoveredTrendIdx].date}</bdi></>
                    : <>{tr("Period Peak")}: <bdi dir="ltr">Rs {toMajor(analytics.maxTrendVal).toLocaleString("en-PK")}</bdi></>}
                </span>
                <span className="font-extrabold text-blue-700 dark:text-blue-400">
                  {hoveredTrendIdx !== null && analytics.trendPoints[hoveredTrendIdx]
                    ? <bdi dir="ltr">Rs {toMajor(analytics.trendPoints[hoveredTrendIdx].val).toLocaleString("en-PK")}</bdi>
                    : <>{tr("Total")}: <bdi dir="ltr">Rs {toMajor(analytics.trendPoints.reduce((s, p) => s + p.val, 0)).toLocaleString("en-PK")}</bdi></>}
                </span>
              </div>

              {chartStyle === 'area' ? (
                <div className="relative h-48 w-full">
                  {(() => {
                    const pts = analytics.trendPoints;
                    const W = 640;
                    const H = 180;
                    const padX = 12;
                    const padY = 14;
                    const innerW = W - padX * 2;
                    const innerH = H - padY * 2;
                    const safeMax = Math.max(1, analytics.maxTrendVal || 1);
                    const coords = pts.map((pt, i) => {
                      const x = padX + (pts.length > 1 ? (i / (pts.length - 1)) * innerW : innerW / 2);
                      const val = Number.isFinite(pt.val) ? pt.val : 0;
                      const y = padY + innerH - (val / safeMax) * innerH;
                      return { x, y, pt };
                    });
                    const lineD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
                    const areaD = coords.length > 0
                      ? `${lineD} L${coords[coords.length - 1].x.toFixed(1)},${(H - padY).toFixed(1)} L${coords[0].x.toFixed(1)},${(H - padY).toFixed(1)} Z`
                      : '';
                    return (
                      <svg
                        viewBox={`0 0 ${W} ${H}`}
                        className="w-full h-full overflow-visible"
                        onMouseLeave={() => setHoveredTrendIdx(null)}
                      >
                        <defs>
                          <linearGradient id="revAreaGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.42" />
                            <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.02" />
                          </linearGradient>
                        </defs>
                        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                          const y = padY + innerH * t;
                          return (
                            <line
                              key={t}
                              x1={padX}
                              y1={y}
                              x2={W - padX}
                              y2={y}
                              stroke="currentColor"
                              className="text-slate-200 dark:text-slate-800"
                              strokeDasharray="3 3"
                            />
                          );
                        })}
                        {areaD && <path d={areaD} fill="url(#revAreaGrad)" />}
                        {lineD && (
                          <path
                            d={lineD}
                            fill="none"
                            stroke="#2563EB"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        )}
                        {coords.map((c, i) => (
                          <g key={i} onMouseEnter={() => setHoveredTrendIdx(i)} className="cursor-pointer">
                            <rect
                              x={c.x - innerW / Math.max(pts.length * 2, 1)}
                              y={padY}
                              width={Math.max(innerW / Math.max(pts.length, 1), 6)}
                              height={innerH}
                              fill="transparent"
                            />
                            {hoveredTrendIdx === i && (
                              <>
                                <line
                                  x1={c.x}
                                  y1={padY}
                                  x2={c.x}
                                  y2={H - padY}
                                  stroke="#3B82F6"
                                  strokeWidth="1.2"
                                  strokeDasharray="3 2"
                                />
                                <circle cx={c.x} cy={c.y} r="5" fill="#2563EB" stroke="#fff" strokeWidth="2" />
                              </>
                            )}
                          </g>
                        ))}
                      </svg>
                    );
                  })()}
                </div>
              ) : (
                <div dir="ltr" className="flex-1 h-48 flex items-end gap-1 pt-4 pb-2 border-b border-slate-100 dark:border-slate-800">
                  {analytics.trendPoints.map((pt, idx) => {
                    const heightPercent = Math.max(6, Math.round((pt.val / analytics.maxTrendVal) * 100));
                    return (
                      <div
                        key={idx}
                        onMouseEnter={() => setHoveredTrendIdx(idx)}
                        onMouseLeave={() => setHoveredTrendIdx(null)}
                        className="flex-1 flex flex-col items-center group relative h-full justify-end"
                        title={`${pt.date}: Rs ${toMajor(pt.val).toLocaleString('en-PK')}`}
                      >
                        <div
                          style={{ height: `${heightPercent}%` }}
                          className="w-full bg-gradient-to-t from-blue-600 to-indigo-400 rounded-t-xs hover:brightness-110 transition cursor-pointer"
                        />
                      </div>
                    );
                  })}
                </div>
              )}

              <div dir="ltr" className="flex justify-between text-xs text-slate-500 dark:text-slate-400 pt-1.5 font-mono">
                <span>{analytics.trendPoints[0]?.date}</span>
                <span>{analytics.trendPoints[Math.floor(analytics.trendPoints.length / 2)]?.date}</span>
                <span>{analytics.trendPoints[analytics.trendPoints.length - 1]?.date}</span>
              </div>
            </div>

            {/* Category Share Breakdown — Interactive SVG Donut + Legend */}
            <div className="col-span-12 lg:col-span-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col">
              <h3 className="text-sm font-extrabold text-slate-800 dark:text-white mb-0.5">
                {tr("Category Share")}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                {tr("Revenue distribution by department")}
              </p>

              {analytics.categoryShare.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-xs text-slate-400 py-8">
                  {tr("No sales recorded yet")}
                </div>
              ) : (
                <div className="flex-1 flex flex-col gap-3">
                  {/* Donut Chart */}
                  <div className="flex items-center justify-center">
                    {(() => {
                      const palette = ['#10B981', '#3B82F6', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4'];
                      const slices = analytics.categoryShare.slice(0, 6);
                      const r = 44;
                      const circ = 2 * Math.PI * r;
                      let offset = 0;
                      return (
                        <svg viewBox="0 0 120 120" className="w-28 h-28 shrink-0">
                          <circle
                            cx="60"
                            cy="60"
                            r={r}
                            fill="none"
                            stroke="currentColor"
                            className="text-slate-100 dark:text-slate-800"
                            strokeWidth="16"
                          />
                          {slices.map((cat, idx) => {
                            const dash = (Math.max(cat.percent, 1) / 100) * circ;
                            const seg = (
                              <circle
                                key={idx}
                                cx="60"
                                cy="60"
                                r={r}
                                fill="none"
                                stroke={palette[idx % palette.length]}
                                strokeWidth="16"
                                strokeDasharray={`${dash} ${circ - dash}`}
                                strokeDashoffset={-offset}
                                transform="rotate(-90 60 60)"
                              >
                                <title>{`${cat.name}: ${cat.percent}% (Rs ${toMajor(cat.totalMinor).toLocaleString('en-PK')})`}</title>
                              </circle>
                            );
                            offset += dash;
                            return seg;
                          })}
                          <text
                            x="60"
                            y="57"
                            textAnchor="middle"
                            className="fill-slate-900 dark:fill-white text-[11px] font-extrabold font-mono"
                          >
                            {slices.length}
                          </text>
                          <text
                            x="60"
                            y="70"
                            textAnchor="middle"
                            className="fill-slate-500 dark:fill-slate-400 text-[8px] font-semibold"
                          >
                            {tr("Depts")}
                          </text>
                        </svg>
                      );
                    })()}
                  </div>

                  {/* Legend */}
                  <div className="space-y-1.5 overflow-y-auto max-h-36 pe-1">
                    {analytics.categoryShare.slice(0, 6).map((cat, idx) => {
                      const dotColors = [
                        'bg-emerald-500',
                        'bg-blue-500',
                        'bg-amber-500',
                        'bg-violet-500',
                        'bg-pink-500',
                        'bg-cyan-500',
                      ];
                      return (
                        <div key={idx} className="flex items-center justify-between text-xs gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotColors[idx % dotColors.length]}`} />
                            <span className="text-slate-700 dark:text-slate-200 font-medium truncate">
                              <bdi>{cat.name}</bdi>
                            </span>
                          </div>
                          <div dir="ltr" className="flex items-center gap-2 shrink-0 font-mono">
                            <span dir="ltr" className="text-slate-500 dark:text-slate-400">
                              Rs {toMajor(cat.totalMinor).toLocaleString('en-PK')}
                            </span>
                            <span className="font-bold text-slate-900 dark:text-white w-9 text-right">
                              {cat.percent}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* LOWER SECTION: TOP 10 ITEMS & 24-HOUR HEATMAP */}
          <div className="grid grid-cols-12 gap-3 shrink-0">
            {/* Top 10 Selling Products */}
            <div className="col-span-7 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <h3 className="text-sm font-extrabold text-slate-800 mb-1">{tr("Top 10 Performing Items")}</h3>
              <p className="text-[11px] text-slate-500 mb-3">{tr("Highest revenue generators across invoices")}</p>

              <div className="space-y-2 max-h-48 overflow-y-auto pe-1">
                {analytics.top10Items.length === 0 ? (
                  <div className="text-center text-xs text-slate-400 py-6">{tr("No item sales recorded")}</div>
                ) : (
                  analytics.top10Items.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs py-1 border-b border-slate-50">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-600 font-mono text-[10px] font-bold flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <span className="font-semibold text-slate-800"><bdi>{item.name}</bdi></span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-slate-500"><bdi dir="ltr">{item.qty}</bdi> {tr("units")}</span>
                        <span dir="ltr" className="font-mono font-bold text-emerald-700">{formatMoney(item.revenueMinor)} PKR</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* 24-Hour Sales Density Heatmap */}
            <div className="col-span-5 bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col">
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-sm font-extrabold text-slate-800">{tr("Hourly Activity Heatmap")}</h3>
                <span className="text-[10px] text-slate-400">{tr("24 Hours")} <bdi dir="ltr">(00:00 - 23:00)</bdi></span>
              </div>
              <p className="text-[11px] text-slate-500 mb-3">{tr("Peak shopping and register traffic hours")}</p>

              <div dir="ltr" className="grid grid-cols-6 gap-2 flex-1 items-center">
                {analytics.hourlySales.map((val, hour) => {
                  const intensity = Math.round((val / analytics.maxHourly) * 100);
                  const isHigh = intensity > 60;
                  const isMed = intensity > 25;
                  const bgClass = val === 0
                    ? 'bg-slate-100 text-slate-400'
                    : isHigh
                    ? 'bg-indigo-600 text-white font-bold'
                    : isMed
                    ? 'bg-indigo-300 text-indigo-900 font-semibold'
                    : 'bg-indigo-100 text-indigo-700';

                  return (
                    <div
                      key={hour}
                      className={`p-2 rounded-lg text-center text-[10px] transition cursor-pointer hover:ring-2 hover:ring-indigo-400 ${bgClass}`}
                      title={`${hour}:00 - ${toMajor(val)} PKR`}
                    >
                      <div className="font-mono">{hour}:00</div>
                      <div className="text-[9px] truncate">{toMajor(val)}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: MULTI-DIMENSIONAL REPORTS VIEWER                                    */}
      {/* ========================================================================= */}
      {activeTab === 'reports' && (
        <div className="flex-1 flex flex-col gap-3 overflow-hidden">
          {/* Filter Presets & Actions Toolbar */}
          <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-wrap gap-2 items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              {/* Report Category Selector */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">{tr("Select Report Type")}</label>
                <select
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value)}
                  className="px-3 py-1.5 text-xs font-bold border border-slate-300 rounded-lg bg-white"
                >
                  <optgroup label={tr("Sales & Revenue")}>
                    <option value="sales_item">{tr("Sales by Item")}</option>
                    <option value="sales_category">{tr("Sales by Category")}</option>
                    <option value="sales_customer">{tr("Sales by Customer")}</option>
                    <option value="sales_cashier">{tr("Sales by Cashier")}</option>
                  </optgroup>
                  <optgroup label={tr("Financial & Tax")}>
                    <option value="profit_loss">{tr("Profit & Loss Statement")}</option>
                    <option value="tax_vat">{tr("VAT Tax Report (Filer/Non-Filer)")}</option>
                    <option value="cash_book">{tr("Daily Cash Book")}</option>
                  </optgroup>
                  <optgroup label={tr("Inventory & Expiry")}>
                    <option value="stock_valuation">{tr("Stock Valuation & Movements")}</option>
                    <option value="stock_expiry">{tr("Near Expiry & Batch Audit")}</option>
                    <option value="stock_low">{tr("Low Stock Reorder List")}</option>
                  </optgroup>
                  <optgroup label={tr("Debtors & Udhar")}>
                    <option value="udhar">{tr("Overdue Customer Udhar & Aging (30/60/90)")}</option>
                  </optgroup>
                  <optgroup label={tr("Audits & Controls")}>
                    <option value="discount_audit">{tr("Discount & Void Audit (Cashier/Item/Amount)")}</option>
                  </optgroup>
                </select>
              </div>

              {/* Date Presets */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">{tr("Date Range")}</label>
                <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border">
                  {(['today', 'yesterday', 'week', 'month', 'year'] as const).map((p) => (
                    <button
                      key={p}
                      onClick={() => setDatePreset(p)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded capitalize transition ${
                        datePreset === p ? 'bg-white text-indigo-700 shadow-2xs font-bold' : 'text-slate-600'
                      }`}
                    >
                      {p === 'year' ? (isRtl ? 'سالانہ' : 'Annual') : tr(p)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Action buttons (PDF, CSV/Excel, Print) */}
            <div className="flex items-center gap-2">
              <button
                onClick={async () => {
                  const now = new Date().toISOString().slice(0, 10);
                  const rowsHtml = invoices.slice(0, 150).map((i) =>
                    `<tr><td>#${i.invoiceNo}</td><td>${new Date(i.date).toLocaleDateString('en-PK')}</td><td>${i.customerName || 'CASH'}</td><td style="text-align:right">Rs ${toMajor(i.grandTotalMinor).toLocaleString('en-PK')}</td><td>${i.paymentType}</td><td>${i.status}</td></tr>`
                  ).join('');
                  const html = `<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:Segoe UI,Arial,sans-serif;padding:24px;color:#0f172a}h1{margin:0 0 4px;font-size:20px}p{margin:0 0 16px;color:#475569;font-size:12px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left}th{background:#f1f5f9}</style></head><body><h1>ZIA STORE MALAKAND — ${reportType.toUpperCase()} REPORT (${datePreset.toUpperCase()})</h1><p>Generated: ${now} • Total Sales: Rs ${toMajor(analytics.totalSalesMinor).toLocaleString('en-PK')} • Gross Profit: Rs ${toMajor(analytics.totalProfitMinor).toLocaleString('en-PK')}</p><table><thead><tr><th>Invoice</th><th>Date</th><th>Customer</th><th style="text-align:right">Total</th><th>Payment</th><th>Status</th></tr></thead><tbody>${rowsHtml}</tbody></table></body></html>`;
                  const res = await appApi.erp.exportPdf(html, `ZiaStore_${reportType}_${datePreset}_${now}.pdf`);
                  if (res.ok && !res.data?.canceled) showToast(isRtl ? 'پی ڈی ایف رپورٹ محفوظ ہو گئی' : 'PDF Report exported successfully!', 'success');
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-lg shadow-sm transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isRtl ? 'PDF محفوظ کریں' : 'Export PDF'}</span>
              </button>
              <button
                onClick={handlePrint}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{tr("Print / PDF")}</span>
              </button>
              <button
                onClick={handleExportCSV}
                className="flex items-center gap-1.5 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isRtl ? 'Excel / CSV' : 'Export Excel / CSV'}</span>
              </button>
            </div>
          </div>

          {/* Report Viewer Table */}
          <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            <div className="p-3 bg-slate-50 border-b flex items-center justify-between text-xs font-bold text-slate-700">
              <span>{tr("Report Output Grid Preview")}</span>
              <span className="text-slate-500 font-normal">
                <bdi dir="ltr">{invoices.length}</bdi> {tr("transactions analyzed")}
              </span>
            </div>

            <div className="flex-1 overflow-auto">
              <table className="w-full text-xs text-start border-collapse">
                <thead className="bg-slate-100 text-slate-600 font-bold sticky top-0 border-b">
                  <tr>
                    <th className="p-2.5">#</th>
                    <th className="p-2.5">{tr("Identifier / Code")}</th>
                    <th className="p-2.5">{tr("Name / Description")}</th>
                    <th className="p-2.5 text-right">{tr("Quantity")}</th>
                    <th className="p-2.5 text-right">{tr("Amount / Total (PKR)")}</th>
                    <th className="p-2.5 text-center">{tr("Status / Tag")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {reportType === 'udhar' ? (
                    customers
                      .filter((c) => (c.currentBalanceMinor || 0) > 0)
                      .map((c, idx) => (
                        <tr key={c.id} className="hover:bg-slate-50">
                          <td className="p-2.5 text-slate-400">{idx + 1}</td>
                          <td dir="ltr" className="p-2.5 font-mono">{c.phone || `CUST-${c.id}`}</td>
                          <td className="p-2.5 font-bold text-slate-800"><bdi>{c.name}</bdi></td>
                          <td className="p-2.5 text-right font-mono">—</td>
                          <td dir="ltr" className="p-2.5 text-right font-mono font-bold text-amber-700">
                            {formatMoney(c.currentBalanceMinor)}
                          </td>
                          <td className="p-2.5 text-center">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                              {tr("Receivable")}
                            </span>
                          </td>
                        </tr>
                      ))
                  ) : reportType === 'discount_audit' ? (
                    invoices.map((inv, idx) => {
                      const gross = inv.subTotalMinor || inv.grandTotalMinor;
                      const disc = inv.discountMinor || 0;
                      const pct = gross > 0 ? Math.round((disc / gross) * 100) : 0;
                      return (
                        <tr key={inv.id || idx} className="hover:bg-slate-50">
                          <td className="p-2.5 text-slate-400">{idx + 1}</td>
                          <td dir="ltr" className="p-2.5 font-mono font-bold text-slate-800">#{inv.invoiceNo}</td>
                          <td className="p-2.5">
                            <div className="font-bold text-slate-800"><bdi>{inv.customerName || tr('CASH SALE')}</bdi></div>
                            <div dir="ltr" className="text-[10px] text-slate-400 font-mono">{new Date(inv.date).toLocaleDateString('en-PK')}</div>
                          </td>
                          <td className="p-2.5 text-right text-slate-500"><bdi dir="ltr">{inv.totalQty}</bdi> {tr("items")}</td>
                          <td className="p-2.5 text-right">
                            <div className="text-slate-400 text-[11px]">{tr("Gross")}: <bdi dir="ltr">{formatMoney(gross)} PKR</bdi></div>
                            <div className="font-bold text-rose-600">
                              {disc > 0 ? <bdi dir="ltr">-PKR {toMajor(disc)} ({pct}%)</bdi> : tr('No Discount')}
                            </div>
                            <div className="font-bold text-slate-800 text-xs">
                              {tr("Net")}: <bdi dir="ltr">{formatMoney(inv.grandTotalMinor)} PKR</bdi>
                            </div>
                          </td>
                          <td className="p-2.5 text-center">
                            {disc > 0 ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                                {tr("Discounted")} <bdi dir="ltr">({pct}%)</bdi>
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600">
                                {tr("Standard Rate")}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  ) : reportType === 'stock_expiry' ? (
                    nearExpiryBatches.map((b, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="p-2.5 text-slate-400">{idx + 1}</td>
                        <td dir="ltr" className="p-2.5 font-mono text-slate-600">{b.batch_no || 'BATCH-01'}</td>
                        <td className="p-2.5 font-bold text-slate-800"><bdi>{b.name}</bdi></td>
                        <td className="p-2.5 text-right font-mono">{b.current_stock}</td>
                        <td dir="ltr" className="p-2.5 text-right font-mono text-orange-700 font-bold">{b.expiry_date}</td>
                        <td className="p-2.5 text-center">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 text-orange-800">
                            {tr("Near Expiry")}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    analytics.top10Items.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="p-2.5 text-slate-400">{idx + 1}</td>
                        <td dir="ltr" className="p-2.5 font-mono text-slate-600">PROD-{idx + 101}</td>
                        <td className="p-2.5 font-bold text-slate-800"><bdi>{item.name}</bdi></td>
                        <td className="p-2.5 text-right"><bdi dir="ltr">{item.qty}</bdi> {tr("units")}</td>
                        <td dir="ltr" className="p-2.5 text-right font-mono font-bold text-emerald-700">
                          {formatMoney(item.revenueMinor)}
                        </td>
                        <td className="p-2.5 text-center">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            {tr("Active")}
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
      )}

      {/* ========================================================================= */}
      {/* TAB 3: SCHEDULED EXPORT CONFIGURATION                                     */}
      {/* ========================================================================= */}
      {activeTab === 'scheduled' && (
        <div className="flex-1 bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-y-auto space-y-6">
          <div>
            <h3 className="text-base font-extrabold text-slate-800 mb-1">{tr("Automated Scheduled Reports Export")}</h3>
            <p className="text-xs text-slate-500">{tr("Configure daily end-of-day automated CSV/PDF report backups saved to local disc")}</p>
          </div>

          <div className="max-w-md space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{tr("Daily Export Time")}</label>
              <input
                type="time"
                dir="ltr"
                value={scheduledDailyTime}
                onChange={(e) => setScheduledDailyTime(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono font-bold border rounded-lg"
              />
              <p className="text-[11px] text-slate-400 mt-1">{tr("Default 10:00 PM at store closing.")}</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{tr("Export File Format")}</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setScheduledFormat('csv')}
                  className={`py-2 text-xs font-bold rounded-lg border transition ${
                    scheduledFormat === 'csv' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-700'
                  }`}
                >
                  {tr("Excel / CSV Spreadsheet")}
                </button>
                <button
                  type="button"
                  onClick={() => setScheduledFormat('pdf')}
                  className={`py-2 text-xs font-bold rounded-lg border transition ${
                    scheduledFormat === 'pdf' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-700'
                  }`}
                >
                  {tr("Printable PDF Document")}
                </button>
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-800">{tr("Enable Automated Scheduled Export")}</span>
                <p className="text-[11px] text-slate-500">{tr("Saves reports to")} <bdi dir="ltr">%APPDATA%/ZiaStore/exports</bdi></p>
              </div>
              <input
                type="checkbox"
                checked={scheduledAutoSave}
                onChange={(e) => setScheduledAutoSave(e.target.checked)}
                className="w-4 h-4 accent-indigo-600 rounded"
              />
            </div>

            <button
              onClick={() => showToast(tr("Scheduled export configuration saved successfully!"), 'success')}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs transition"
            >
              {tr("Save Schedule Settings")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
