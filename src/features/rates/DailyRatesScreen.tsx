// src/features/rates/DailyRatesScreen.tsx — General Retail & Wholesale Product Pricing & Rate List Management
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Tag,
  TrendingUp,
  Search,
  Printer,
  Share2,
  Save,
  RefreshCw,
  Percent,
  History,
  CheckCircle2,
  Layers,
  DollarSign,
  ArrowRight,
  SlidersHorizontal,
} from 'lucide-react';
import { appApi } from '../../shared/api';
import { formatMoney, toMinor, toMajor } from '../../../shared/money';
import { useToast } from '../../shared/ui/Toast';
import { KpiCard } from '../../shared/ui/KpiCard';
import { ProductImage3D } from '../../shared/ui/ProductImage3D';
import type { Product, Category } from '../../../shared/types';

interface RateDraft {
  costPkr: string;
  retailPkr: string;
  wholesalePkr: string;
  dirty: boolean;
}

interface PriceRateHistoryRow {
  id: number;
  productId: number;
  sku: string;
  productName: string;
  oldCostMinor: number;
  newCostMinor: number;
  oldRetailMinor: number;
  newRetailMinor: number;
  oldWholesaleMinor: number;
  newWholesaleMinor: number;
  reason?: string;
  changedBy?: string;
  createdAt: string;
}

export const DailyRatesScreen: React.FC = () => {
  const { showToast } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [history, setHistory] = useState<PriceRateHistoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingAll, setSavingAll] = useState(false);

  const [activeTab, setActiveTab] = useState<'pricing' | 'bulk' | 'history'>('pricing');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | 'all'>('all');
  const [drafts, setDrafts] = useState<Record<number, RateDraft>>({});

  // Bulk Price Adjustment state
  const [bulkCategory, setBulkCategory] = useState<number | 'all'>('all');
  const [bulkField, setBulkField] = useState<'salePriceMinor' | 'wholesalePriceMinor' | 'costMinor'>('salePriceMinor');
  const [bulkMode, setBulkMode] = useState<'percent' | 'fixed'>('percent');
  const [bulkAmount, setBulkAmount] = useState<string>('5');
  const [bulkReason, setBulkReason] = useState<string>('Scheduled retail rate update');
  const [applyingBulk, setApplyingBulk] = useState(false);

  // Print / Share mode
  const [sharePriceTier, setSharePriceTier] = useState<'both' | 'retail' | 'wholesale'>('both');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, cRes, hRes] = await Promise.all([
        appApi.products.getAll(),
        appApi.categories.getAll(),
        appApi.dailyRates.getHistory(100),
      ]);
      if (pRes.ok && pRes.data) {
        const list = pRes.data;
        setProducts(list);
        const initialDrafts: Record<number, RateDraft> = {};
        for (const p of list) {
          initialDrafts[p.id] = {
            costPkr: String(toMajor(p.costMinor || 0)),
            retailPkr: String(toMajor(p.salePriceMinor || 0)),
            wholesalePkr: String(toMajor(p.wholesalePriceMinor || 0)),
            dirty: false,
          };
        }
        setDrafts(initialDrafts);
      }
      if (cRes.ok && cRes.data) setCategories(cRes.data);
      if (hRes.ok && Array.isArray(hRes.data)) setHistory(hRes.data as PriceRateHistoryRow[]);
    } catch {
      showToast('Failed to load product rates', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const categoryNameMap = useMemo(() => {
    const map = new Map<number, string>();
    categories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.nameAlt && p.nameAlt.toLowerCase().includes(q)) ||
        (p.sku && p.sku.toLowerCase().includes(q)) ||
        (p.barcode && p.barcode.toLowerCase().includes(q))
      );
    });
  }, [products, searchQuery, selectedCategory]);

  const dirtyIds = useMemo(
    () => Object.entries(drafts).filter(([, d]) => d.dirty).map(([id]) => Number(id)),
    [drafts]
  );

  const metrics = useMemo(() => {
    let totalRetailMarginPct = 0;
    let retailCount = 0;
    let totalWholesaleMarginPct = 0;
    let wholesaleCount = 0;
    let totalStockRetailMinor = 0;

    for (const p of products) {
      const cost = p.costMinor || 0;
      const retail = p.salePriceMinor || 0;
      const ws = p.wholesalePriceMinor || 0;
      if (retail > 0 && cost > 0) {
        totalRetailMarginPct += ((retail - cost) / retail) * 100;
        retailCount++;
      }
      if (ws > 0 && cost > 0) {
        totalWholesaleMarginPct += ((ws - cost) / ws) * 100;
        wholesaleCount++;
      }
      totalStockRetailMinor += retail * (p.currentStock || 0);
    }

    return {
      totalProducts: products.length,
      avgRetailMargin: retailCount > 0 ? totalRetailMarginPct / retailCount : 0,
      avgWholesaleMargin: wholesaleCount > 0 ? totalWholesaleMarginPct / wholesaleCount : 0,
      totalStockRetailMinor,
    };
  }, [products]);

  const updateDraft = (productId: number, field: 'costPkr' | 'retailPkr' | 'wholesalePkr', value: string) => {
    setDrafts((prev) => ({
      ...prev,
      [productId]: {
        ...(prev[productId] || { costPkr: '0', retailPkr: '0', wholesalePkr: '0', dirty: false }),
        [field]: value,
        dirty: true,
      },
    }));
  };

  const saveProductRate = async (product: Product, reason = 'Manual rate update') => {
    const draft = drafts[product.id];
    if (!draft) return;

    const newCostMinor = toMinor(parseFloat(draft.costPkr) || 0);
    const newRetailMinor = toMinor(parseFloat(draft.retailPkr) || 0);
    const newWholesaleMinor = toMinor(parseFloat(draft.wholesalePkr) || 0);

    if (newRetailMinor < 0 || newCostMinor < 0 || newWholesaleMinor < 0) {
      showToast('Prices cannot be negative', 'error');
      return;
    }

    const res = await appApi.products.update(product.id, {
      costMinor: newCostMinor,
      salePriceMinor: newRetailMinor,
      wholesalePriceMinor: newWholesaleMinor,
    });

    if (res.ok) {
      await appApi.dailyRates.save({
        productId: product.id,
        sku: product.sku,
        productName: product.name,
        oldCostMinor: product.costMinor || 0,
        newCostMinor,
        oldRetailMinor: product.salePriceMinor || 0,
        newRetailMinor,
        oldWholesaleMinor: product.wholesalePriceMinor || 0,
        newWholesaleMinor,
        reason,
      });

      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id
            ? { ...p, costMinor: newCostMinor, salePriceMinor: newRetailMinor, wholesalePriceMinor: newWholesaleMinor }
            : p
        )
      );
      setDrafts((prev) => ({
        ...prev,
        [product.id]: { ...draft, dirty: false },
      }));
      showToast(`Updated & synced ${product.name} to POS`, 'success');
      const hRes = await appApi.dailyRates.getHistory(100);
      if (hRes.ok && Array.isArray(hRes.data)) setHistory(hRes.data as PriceRateHistoryRow[]);
    } else {
      showToast(res.error || 'Failed to update product rate', 'error');
    }
  };

  const saveAllDirty = async () => {
    if (dirtyIds.length === 0) return;
    setSavingAll(true);
    try {
      for (const id of dirtyIds) {
        const p = products.find((item) => item.id === id);
        if (p) await saveProductRate(p, 'Batch rate list sync');
      }
      showToast(`Synced ${dirtyIds.length} product rates to POS & Inventory`, 'success');
    } finally {
      setSavingAll(false);
    }
  };

  const bulkTargetProducts = useMemo(
    () => products.filter((p) => bulkCategory === 'all' || p.categoryId === bulkCategory),
    [products, bulkCategory]
  );

  const computeBulkValue = (currentMinor: number) => {
    const val = parseFloat(bulkAmount) || 0;
    if (bulkMode === 'percent') {
      return Math.max(0, Math.round(currentMinor * (1 + val / 100)));
    }
    return Math.max(0, currentMinor + toMinor(val));
  };

  const handleApplyBulkUpdate = async () => {
    const val = parseFloat(bulkAmount);
    if (isNaN(val) || val === 0) {
      showToast('Enter a non-zero adjustment value', 'info');
      return;
    }
    if (bulkTargetProducts.length === 0) {
      showToast('No products match the selected category', 'info');
      return;
    }
    setApplyingBulk(true);
    try {
      let count = 0;
      for (const p of bulkTargetProducts) {
        const oldCost = p.costMinor || 0;
        const oldRetail = p.salePriceMinor || 0;
        const oldWs = p.wholesalePriceMinor || 0;

        const newCost = bulkField === 'costMinor' ? computeBulkValue(oldCost) : oldCost;
        const newRetail = bulkField === 'salePriceMinor' ? computeBulkValue(oldRetail) : oldRetail;
        const newWs = bulkField === 'wholesalePriceMinor' ? computeBulkValue(oldWs) : oldWs;

        const res = await appApi.products.update(p.id, {
          costMinor: newCost,
          salePriceMinor: newRetail,
          wholesalePriceMinor: newWs,
        });
        if (res.ok) {
          await appApi.dailyRates.save({
            productId: p.id,
            sku: p.sku,
            productName: p.name,
            oldCostMinor: oldCost,
            newCostMinor: newCost,
            oldRetailMinor: oldRetail,
            newRetailMinor: newRetail,
            oldWholesaleMinor: oldWs,
            newWholesaleMinor: newWs,
            reason: bulkReason || `Bulk ${bulkMode === 'percent' ? `${val}%` : `${val} PKR`} adjustment`,
          });
          count++;
        }
      }
      showToast(`Bulk updated ${count} products & synced to POS`, 'success');
      await loadData();
      setActiveTab('pricing');
    } finally {
      setApplyingBulk(false);
    }
  };

  const handleShareWhatsApp = () => {
    const today = new Date().toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' });
    const lines: string[] = [
      `*ZIA STORE MALAKAND — DAILY PRICE LIST*`,
      `Date: ${today}`,
      `────────────────────`,
    ];

    filteredProducts.slice(0, 60).forEach((p, idx) => {
      const retail = formatMoney(p.salePriceMinor || 0);
      const ws = p.wholesalePriceMinor ? formatMoney(p.wholesalePriceMinor) : '—';
      const priceStr =
        sharePriceTier === 'retail'
          ? `Retail: ${retail}`
          : sharePriceTier === 'wholesale'
          ? `Wholesale: ${ws}`
          : `Retail: ${retail} | WS: ${ws}`;
      lines.push(`${idx + 1}. *${p.name}*${p.nameAlt ? ` (${p.nameAlt})` : ''} — ${priceStr}`);
    });

    lines.push(`────────────────────`);
    lines.push(`Main Bazaar, Malakand | Order on WhatsApp`);

    const text = lines.join('\n');
    navigator.clipboard?.writeText(text).catch(() => {});
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    showToast('Price list copied & opened in WhatsApp', 'success');
  };

  const handlePrintPriceList = () => {
    window.print();
  };

  return (
    <div className="h-full flex flex-col gap-4 p-4 overflow-hidden select-none">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-lg">
            <Tag className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">
              Daily Price List & Rates Management
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Retail & Wholesale Product Pricing · Margin Analytics · Bulk Updates · Instant POS Sync
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {dirtyIds.length > 0 && (
            <button
              type="button"
              disabled={savingAll}
              onClick={saveAllDirty}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-md flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              {savingAll ? 'Syncing...' : `Save & Sync ${dirtyIds.length} Changed`}
            </button>
          )}
          <select
            value={sharePriceTier}
            onChange={(e) => setSharePriceTier(e.target.value as any)}
            className="px-2.5 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
          >
            <option value="both">Retail + Wholesale</option>
            <option value="retail">Retail Only</option>
            <option value="wholesale">Wholesale Only</option>
          </select>
          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="px-3 py-2 rounded-xl text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 flex items-center gap-1.5"
          >
            <Share2 className="w-3.5 h-3.5" />
            WhatsApp List
          </button>
          <button
            type="button"
            onClick={handlePrintPriceList}
            className="px-3 py-2 rounded-xl text-xs font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Rate Sheet
          </button>
          <button
            type="button"
            onClick={loadData}
            className="p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 shrink-0">
        <KpiCard
          title="Priced Products"
          value={metrics.totalProducts}
          unit="SKUs"
          variant="blue"
          icon={<Layers className="w-5 h-5" />}
          subtitle="Synced with POS catalog"
        />
        <KpiCard
          title="Avg Retail Margin"
          value={`${metrics.avgRetailMargin.toFixed(1)}%`}
          variant="emerald"
          icon={<TrendingUp className="w-5 h-5" />}
          subtitle="Across active catalog"
        />
        <KpiCard
          title="Avg Wholesale Margin"
          value={`${metrics.avgWholesaleMargin.toFixed(1)}%`}
          variant="sky"
          icon={<Percent className="w-5 h-5" />}
          subtitle="Dealer / bulk tier"
        />
        <KpiCard
          title="Catalog Retail Value"
          value={formatMoney(metrics.totalStockRetailMinor)}
          unit="PKR"
          variant="amber"
          icon={<DollarSign className="w-5 h-5" />}
          subtitle="Current stock valuation"
        />
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 shrink-0">
        {[
          { id: 'pricing', label: 'Product Rate Sheet', icon: Tag },
          { id: 'bulk', label: 'Bulk Price Updates', icon: SlidersHorizontal },
          { id: 'history', label: `Rate History (${history.length})`, icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
                active
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md'
                  : 'bg-white/80 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Product Pricing Table */}
      {activeTab === 'pricing' && (
        <div className="flex-1 flex flex-col min-h-0 rounded-2xl bg-white/95 dark:bg-slate-900/85 backdrop-blur-md border border-slate-200 dark:border-white/15 shadow-sm overflow-hidden">
          <div className="p-3 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center gap-3 shrink-0">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search product name, Urdu name, SKU or barcode..."
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value === 'all' ? 'all' : Number(e.target.value))}
              className="px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
            >
              <option value="all">All Categories ({categories.length})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 ml-auto">
              Showing <strong className="font-mono text-slate-800 dark:text-white">{filteredProducts.length}</strong> items
            </span>
          </div>

          <div className="flex-1 overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="sticky top-0 z-10 bg-slate-100/95 dark:bg-slate-950/90 text-slate-600 dark:text-slate-300 uppercase text-[10px] font-extrabold tracking-wider border-b border-slate-200 dark:border-white/10">
                <tr>
                  <th className="py-2.5 px-3 text-left">Product</th>
                  <th className="py-2.5 px-3 text-left">Category</th>
                  <th className="py-2.5 px-3 text-right">Purchase Cost (PKR)</th>
                  <th className="py-2.5 px-3 text-right">Retail Price (PKR)</th>
                  <th className="py-2.5 px-3 text-right">Wholesale Price (PKR)</th>
                  <th className="py-2.5 px-3 text-right">Retail Margin</th>
                  <th className="py-2.5 px-3 text-center">Sync</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {filteredProducts.map((p) => {
                  const d = drafts[p.id] || {
                    costPkr: String(toMajor(p.costMinor || 0)),
                    retailPkr: String(toMajor(p.salePriceMinor || 0)),
                    wholesalePkr: String(toMajor(p.wholesalePriceMinor || 0)),
                    dirty: false,
                  };
                  const costVal = parseFloat(d.costPkr) || 0;
                  const retailVal = parseFloat(d.retailPkr) || 0;
                  const profitPkr = retailVal - costVal;
                  const marginPct = retailVal > 0 ? (profitPkr / retailVal) * 100 : 0;

                  return (
                    <tr
                      key={p.id}
                      className={`group transition hover:bg-blue-50/40 dark:hover:bg-white/5 ${
                        d.dirty ? 'bg-amber-50/50 dark:bg-amber-950/20' : ''
                      }`}
                    >
                      <td className="py-2 px-3">
                        <div className="flex items-center gap-2.5">
                          <ProductImage3D src={p.imagePath || p.thumbPath || p.image} alt={p.name} size="sm" />
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 dark:text-white truncate">{p.name}</div>
                            {p.nameAlt && (
                              <div lang="ur" dir="rtl" className="font-urdu text-[12px] text-teal-700 dark:text-emerald-400">
                                {p.nameAlt}
                              </div>
                            )}
                            <div className="text-[10px] font-mono text-slate-400">{p.sku} · Stock: {p.currentStock}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2 px-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                          {categoryNameMap.get(p.categoryId || 0) || 'General'}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-right">
                        <input
                          type="number"
                          step="0.5"
                          value={d.costPkr}
                          onChange={(e) => updateDraft(p.id, 'costPkr', e.target.value)}
                          className="w-24 text-right font-mono font-bold px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </td>
                      <td className="py-2 px-3 text-right">
                        <input
                          type="number"
                          step="0.5"
                          value={d.retailPkr}
                          onChange={(e) => updateDraft(p.id, 'retailPkr', e.target.value)}
                          className="w-24 text-right font-mono font-extrabold px-2 py-1 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-emerald-50/40 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300"
                        />
                      </td>
                      <td className="py-2 px-3 text-right">
                        <input
                          type="number"
                          step="0.5"
                          value={d.wholesalePkr}
                          onChange={(e) => updateDraft(p.id, 'wholesalePkr', e.target.value)}
                          className="w-24 text-right font-mono font-bold px-2 py-1 rounded-lg border border-blue-300 dark:border-blue-700 bg-blue-50/40 dark:bg-blue-950/30 text-blue-800 dark:text-blue-300"
                        />
                      </td>
                      <td className="py-2 px-3 text-right font-mono">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md font-bold text-[11px] ${
                            marginPct >= 15
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : marginPct >= 5
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                              : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                          }`}
                        >
                          {marginPct.toFixed(1)}% ({profitPkr >= 0 ? '+' : ''}{profitPkr.toFixed(0)})
                        </span>
                      </td>
                      <td className="py-2 px-3 text-center">
                        <button
                          type="button"
                          disabled={!d.dirty}
                          onClick={() => saveProductRate(p)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition ${
                            d.dirty
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-default'
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          {d.dirty ? 'Save' : 'Synced'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Bulk Price Updates */}
      {activeTab === 'bulk' && (
        <div className="flex-1 overflow-y-auto rounded-2xl bg-white/95 dark:bg-slate-900/85 backdrop-blur-md border border-slate-200 dark:border-white/15 p-6">
          <div className="max-w-2xl space-y-5">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Bulk Price Adjustment & POS Sync
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Adjust purchase cost, retail price, or wholesale price across a category or your entire catalog with full audit history.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Target Category</label>
                <select
                  value={bulkCategory}
                  onChange={(e) => setBulkCategory(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="all">All Categories ({products.length} products)</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Price Tier to Update</label>
                <select
                  value={bulkField}
                  onChange={(e) => setBulkField(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="salePriceMinor">Retail Sale Price</option>
                  <option value="wholesalePriceMinor">Wholesale Price</option>
                  <option value="costMinor">Purchase Cost</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Adjustment Type</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setBulkMode('percent')}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border ${
                      bulkMode === 'percent'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    Percentage (%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBulkMode('fixed')}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border ${
                      bulkMode === 'fixed'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    Fixed Amount (PKR)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Value ({bulkMode === 'percent' ? '+/- %' : '+/- PKR'})
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={bulkAmount}
                  onChange={(e) => setBulkAmount(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Audit Reason</label>
              <input
                type="text"
                value={bulkReason}
                onChange={(e) => setBulkReason(e.target.value)}
                placeholder="e.g. Supplier price revision"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Preview ({bulkTargetProducts.length} products will be updated):
              </div>
              <div className="space-y-1 max-h-40 overflow-y-auto text-xs">
                {bulkTargetProducts.slice(0, 8).map((p) => {
                  const current = (p[bulkField] as number) || 0;
                  const next = computeBulkValue(current);
                  return (
                    <div key={p.id} className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{p.name}</span>
                      <span className="font-mono flex items-center gap-1.5">
                        <span>{formatMoney(current)}</span>
                        <ArrowRight className="w-3 h-3 text-emerald-500" />
                        <strong className="text-emerald-600 dark:text-emerald-400">{formatMoney(next)}</strong>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              disabled={applyingBulk}
              onClick={handleApplyBulkUpdate}
              className="px-5 py-2.5 rounded-xl text-xs font-extrabold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-lg flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {applyingBulk ? 'Applying Bulk Update...' : `Apply to ${bulkTargetProducts.length} Products & Sync POS`}
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: Rate History */}
      {activeTab === 'history' && (
        <div className="flex-1 overflow-y-auto rounded-2xl bg-white/95 dark:bg-slate-900/85 backdrop-blur-md border border-slate-200 dark:border-white/15">
          {history.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-500 dark:text-slate-400">
              No price changes recorded yet. Updates made in the Rate Sheet or Bulk Price Updates will appear here.
            </div>
          ) : (
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-slate-100 dark:bg-slate-950 text-[10px] font-extrabold uppercase text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-white/10">
                <tr>
                  <th className="py-2.5 px-3 text-left">Date / Time</th>
                  <th className="py-2.5 px-3 text-left">Product</th>
                  <th className="py-2.5 px-3 text-right">Cost</th>
                  <th className="py-2.5 px-3 text-right">Retail</th>
                  <th className="py-2.5 px-3 text-right">Wholesale</th>
                  <th className="py-2.5 px-3 text-left">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {history.map((h) => (
                  <tr key={h.id} className="hover:bg-slate-50 dark:hover:bg-white/5">
                    <td className="py-2 px-3 font-mono text-[11px] text-slate-500">
                      {new Date(h.createdAt).toLocaleString()}
                    </td>
                    <td className="py-2 px-3">
                      <span className="font-bold text-slate-900 dark:text-white">{h.productName}</span>
                      <span className="ml-2 font-mono text-[10px] text-slate-400">{h.sku}</span>
                    </td>
                    <td className="py-2 px-3 text-right font-mono">
                      {formatMoney(h.oldCostMinor)} → <strong>{formatMoney(h.newCostMinor)}</strong>
                    </td>
                    <td className="py-2 px-3 text-right font-mono text-emerald-700 dark:text-emerald-400">
                      {formatMoney(h.oldRetailMinor)} → <strong>{formatMoney(h.newRetailMinor)}</strong>
                    </td>
                    <td className="py-2 px-3 text-right font-mono text-blue-700 dark:text-blue-400">
                      {formatMoney(h.oldWholesaleMinor)} → <strong>{formatMoney(h.newWholesaleMinor)}</strong>
                    </td>
                    <td className="py-2 px-3 text-slate-600 dark:text-slate-300">{h.reason || 'Rate update'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
};
