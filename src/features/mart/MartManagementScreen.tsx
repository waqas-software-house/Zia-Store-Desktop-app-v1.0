// src/features/mart/MartManagementScreen.tsx — Promotions, Damaged Goods, Expiry & Mart Operations Hub
import React, { useState, useEffect, useCallback } from 'react';
import {
  Percent,
  AlertTriangle,
  Calendar,
  Tags,
  ClipboardCheck,
  UserCheck,
  Plus,
  Trash2,
  Power,
  Building2,
  RefreshCw,
} from 'lucide-react';
import { appApi } from '../../shared/api';
import { formatMoney } from '../../../shared/money';
import { useToast } from '../../shared/ui/Toast';
import { useI18n } from '../../shared/hooks/useI18n';
import { KpiCard } from '../../shared/ui/KpiCard';
import type { Product, Category } from '../../../shared/types';

interface MartProps {
  onNavigate?: (nav: string) => void;
}

export const MartManagementScreen: React.FC<MartProps> = ({ onNavigate }) => {
  const { showToast } = useToast();
  const { language, isRtl } = useI18n();
  const ur = language === 'ur';

  const [activeTab, setActiveTab] = useState<'promotions' | 'damaged' | 'expiry' | 'operations'>('promotions');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [promotions, setPromotions] = useState<any[]>([]);
  const [damagedList, setDamagedList] = useState<any[]>([]);
  const [nearExpiry, setNearExpiry] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Promo form
  const [promoName, setPromoName] = useState('');
  const [promoType, setPromoType] = useState<'percentage' | 'fixed' | 'buy_x_get_y' | 'volume_tier' | 'bundle'>('percentage');
  const [promoValue, setPromoValue] = useState<number>(10);
  const [promoMinQty, setPromoMinQty] = useState<number>(1);
  const [promoFreeQty, setPromoFreeQty] = useState<number>(0);
  const [promoCategoryId, setPromoCategoryId] = useState<string>('');
  const [promoEndDate, setPromoEndDate] = useState<string>('');

  // Damaged goods form
  const [dmgProductId, setDmgProductId] = useState<number>(0);
  const [dmgQty, setDmgQty] = useState<number>(1);
  const [dmgReason, setDmgReason] = useState<'damaged' | 'expired' | 'spoiled' | 'lost' | 'theft' | 'other'>('damaged');
  const [dmgBatch, setDmgBatch] = useState('');
  const [dmgNotes, setDmgNotes] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, cRes, prRes, dRes, eRes] = await Promise.all([
        appApi.products.getAll(),
        appApi.categories.getAll(),
        appApi.erp.getPromotions(),
        appApi.erp.getDamagedGoods(),
        appApi.stock.nearExpiry(60),
      ]);
      if (pRes.ok && pRes.data) {
        setProducts(pRes.data);
        if (pRes.data.length > 0 && !dmgProductId) setDmgProductId(pRes.data[0].id);
      }
      if (cRes.ok && cRes.data) setCategories(cRes.data);
      if (prRes.ok && prRes.data) setPromotions(prRes.data);
      if (dRes.ok && dRes.data) setDamagedList(dRes.data);
      if (eRes.ok && eRes.data) setNearExpiry(eRes.data);
    } finally {
      setLoading(false);
    }
  }, [dmgProductId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoName.trim()) return;
    const res = await appApi.erp.savePromotion({
      name: promoName.trim(),
      promoType,
      discountValue: promoValue,
      minQty: promoMinQty,
      freeQty: promoFreeQty,
      categoryId: promoCategoryId ? Number(promoCategoryId) : null,
      startDate: new Date().toISOString().slice(0, 10),
      endDate: promoEndDate || null,
      isActive: true,
    });
    if (res.ok) {
      showToast(ur ? 'پروموشن محفوظ ہو گئی' : 'Promotion campaign saved!', 'success');
      setPromoName('');
      loadAll();
    } else showToast(res.error || 'Failed to save promotion', 'error');
  };

  const handleRecordDamaged = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dmgProductId || dmgQty <= 0) return;
    const res = await appApi.erp.createDamagedGood({
      productId: dmgProductId,
      qty: dmgQty,
      reason: dmgReason,
      batchNo: dmgBatch.trim() || null,
      notes: dmgNotes.trim() || null,
    });
    if (res.ok) {
      showToast(ur ? 'خراب اسٹاک ریکارڈ اور منہا کر دیا گیا' : 'Damaged write-off recorded & stock adjusted', 'success');
      setDmgQty(1);
      setDmgBatch('');
      setDmgNotes('');
      loadAll();
    } else showToast(res.error || 'Failed to record damaged stock', 'error');
  };

  const totalShrinkageMinor = damagedList.reduce((s, d) => s + (d.total_loss_minor || 0), 0);
  const activePromosCount = promotions.filter((p) => p.is_active).length;

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="flex-1 flex flex-col overflow-hidden p-4 gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-5 h-5 text-amber-500" />
            <span>{ur ? 'مارٹ مینجمنٹ اور آپریشنز ہب' : 'Mart Management & Store Operations Hub'}</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {ur ? 'پروموشنز، خراب مال، ایکسپائری، ہول سیل ریٹس اور آڈٹ' : 'Promotions, Wholesale/Retail Pricing, Stock Audits, Damaged Write-offs & Expiry Control'}
          </p>
        </div>
        <button
          type="button"
          onClick={loadAll}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-white/15 text-xs font-bold cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{ur ? 'تازہ کریں' : 'Refresh'}</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 shrink-0">
        <KpiCard
          variant="emerald"
          title={ur ? 'فعال پروموشنز' : 'Active Promotions'}
          value={activePromosCount}
          icon={<Percent className="w-5 h-5" />}
          subtitle={ur ? `کل ${promotions.length} مہمات` : `${promotions.length} total campaigns`}
        />
        <KpiCard
          variant="rose"
          title={ur ? 'خراب مال کا نقصان' : 'Shrinkage / Damage Loss'}
          value={formatMoney(totalShrinkageMinor)}
          unit="PKR"
          icon={<AlertTriangle className="w-5 h-5" />}
          subtitle={ur ? `${damagedList.length} اندراجات` : `${damagedList.length} write-off records`}
        />
        <KpiCard
          variant="amber"
          title={ur ? 'قریب المیعاد بیچز' : 'Expiring Batches (60d)'}
          value={nearExpiry.length}
          icon={<Calendar className="w-5 h-5" />}
          subtitle={ur ? 'فوری توجہ درکار' : 'FEFO rotation monitoring'}
        />
        <KpiCard
          variant="blue"
          title={ur ? 'کیٹلاگ اشیاء' : 'Tracked SKUs'}
          value={products.length}
          icon={<Tags className="w-5 h-5" />}
          subtitle={ur ? 'خوردہ اور تھوک نرخ' : 'Retail & Wholesale pricing'}
        />
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-white/10 shrink-0 overflow-x-auto">
        {[
          { id: 'promotions', label: ur ? 'پروموشنز اور آفرز' : 'Promotions & Offers', icon: Percent },
          { id: 'damaged', label: ur ? 'خراب اور ضائع مال' : 'Damaged & Shrinkage', icon: AlertTriangle },
          { id: 'expiry', label: ur ? 'ایکسپائری مینجمنٹ' : 'Expiry Management', icon: Calendar },
          { id: 'operations', label: ur ? 'نرخ، آڈٹ اور اسٹاف' : 'Pricing, Audits & Staff', icon: ClipboardCheck },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id as any)}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === t.id
                ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto space-y-4">
        {activeTab === 'promotions' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <form onSubmit={handleCreatePromo} className="rounded-2xl p-4 bg-white/85 dark:bg-slate-900/75 border border-slate-200 dark:border-white/10 space-y-3 h-fit">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{ur ? 'نئی پروموشن بنائیں' : 'Create Promotion Campaign'}</h3>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Campaign Name</label>
                <input
                  value={promoName}
                  onChange={(e) => setPromoName(e.target.value)}
                  placeholder="e.g. Weekend Grocery 10% Off"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Type</label>
                  <select
                    value={promoType}
                    onChange={(e) => setPromoType(e.target.value as any)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option value="percentage">% Discount</option>
                    <option value="fixed">Flat PKR Off</option>
                    <option value="buy_x_get_y">Buy X Get Y Free</option>
                    <option value="volume_tier">Volume Tier</option>
                    <option value="bundle">Bundle Deal</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Discount Value</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={promoValue}
                    onChange={(e) => setPromoValue(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Min Qty</label>
                  <input type="number" min="1" value={promoMinQty} onChange={(e) => setPromoMinQty(Number(e.target.value))} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Free Qty (BXGY)</label>
                  <input type="number" min="0" value={promoFreeQty} onChange={(e) => setPromoFreeQty(Number(e.target.value))} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Category (Optional)</label>
                  <select value={promoCategoryId} onChange={(e) => setPromoCategoryId(e.target.value)} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                    <option value="">All Categories</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">End Date</label>
                  <input type="date" value={promoEndDate} onChange={(e) => setPromoEndDate(e.target.value)} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                </div>
              </div>
              <button type="submit" className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">
                <Plus className="w-4 h-4" /> Save Promotion
              </button>
            </form>

            <div className="lg:col-span-2 rounded-2xl p-4 bg-white/85 dark:bg-slate-900/75 border border-slate-200 dark:border-white/10 space-y-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">Active &amp; Scheduled Promotions</h3>
              {promotions.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">No promotions configured yet. Create your first deal on the left.</div>
              ) : (
                promotions.map((pr) => (
                  <div key={pr.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 text-xs">
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <span>{pr.name}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${pr.is_active ? 'bg-emerald-500/15 text-emerald-600' : 'bg-slate-200 text-slate-500'}`}>
                          {pr.is_active ? 'ACTIVE' : 'PAUSED'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Type: {pr.promo_type} • Value: {pr.discount_value}{pr.promo_type === 'percentage' ? '%' : ' PKR'} • Min Qty: {pr.min_qty}
                        {pr.category_name ? ` • Category: ${pr.category_name}` : ''}
                        {pr.end_date ? ` • Ends: ${pr.end_date}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await appApi.erp.togglePromotion(pr.id, !pr.is_active);
                          loadAll();
                        }}
                        className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        title="Toggle Active"
                      >
                        <Power className={`w-3.5 h-3.5 ${pr.is_active ? 'text-emerald-500' : 'text-slate-400'}`} />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await appApi.erp.deletePromotion(pr.id);
                          showToast('Promotion deleted', 'info');
                          loadAll();
                        }}
                        className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'damaged' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <form onSubmit={handleRecordDamaged} className="rounded-2xl p-4 bg-white/85 dark:bg-slate-900/75 border border-slate-200 dark:border-white/10 space-y-3 h-fit">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Record Damaged / Expired Write-off</h3>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Product</label>
                <select value={dmgProductId} onChange={(e) => setDmgProductId(Number(e.target.value))} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name} (Stock: {p.currentStock})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Quantity</label>
                  <input type="number" min="0.01" step="any" value={dmgQty} onChange={(e) => setDmgQty(Number(e.target.value))} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Reason</label>
                  <select value={dmgReason} onChange={(e) => setDmgReason(e.target.value as any)} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                    <option value="damaged">Damaged Packaging</option>
                    <option value="expired">Expired Stock</option>
                    <option value="spoiled">Spoiled / Perished</option>
                    <option value="lost">Missing / Audit Loss</option>
                    <option value="theft">Shrinkage / Theft</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Batch # (Optional)</label>
                <input value={dmgBatch} onChange={(e) => setDmgBatch(e.target.value)} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Notes</label>
                <textarea rows={2} value={dmgNotes} onChange={(e) => setDmgNotes(e.target.value)} className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <button type="submit" className="w-full py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer">
                Deduct Stock &amp; Log Shrinkage
              </button>
            </form>

            <div className="lg:col-span-2 rounded-2xl p-4 bg-white/85 dark:bg-slate-900/75 border border-slate-200 dark:border-white/10 space-y-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">Shrinkage &amp; Damaged Goods History</h3>
              {damagedList.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">No damaged or expired stock write-offs recorded.</div>
              ) : (
                damagedList.map((d) => (
                  <div key={d.id} className="flex items-center justify-between p-3 rounded-xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200/70 dark:border-rose-800/40 text-xs">
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">{d.product_name}</div>
                      <div className="text-[11px] text-slate-500">
                        Reason: <span className="uppercase font-bold text-rose-600">{d.reason}</span> • Qty: {d.qty} {d.batch_no ? `• Batch: ${d.batch_no}` : ''}
                      </div>
                    </div>
                    <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                      -{formatMoney(d.total_loss_minor || 0)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'expiry' && (
          <div className="rounded-2xl p-4 bg-white/85 dark:bg-slate-900/75 border border-slate-200 dark:border-white/10 space-y-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">Near-Expiry &amp; Expired Batches (Next 60 Days)</h3>
            {nearExpiry.length === 0 ? (
              <div className="py-12 text-center text-xs text-emerald-600 font-semibold">No batches expiring within the next 60 days.</div>
            ) : (
              nearExpiry.map((b: any) => (
                <div key={b.id} className="flex items-center justify-between p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/40 text-xs">
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{b.product_name || b.productName}</div>
                    <div className="text-[11px] text-amber-800 dark:text-amber-300 font-mono">
                      Batch: {b.batch_no || b.batchNo} • Expiry: {b.expiry_date || b.expiryDate} • Qty: {b.qty}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDmgProductId(b.product_id || b.productId || 0);
                      setDmgQty(b.qty || 1);
                      setDmgReason('expired');
                      setDmgBatch(b.batch_no || b.batchNo || '');
                      setActiveTab('damaged');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Write-off Expired
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'operations' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { title: 'Wholesale & Daily Rates', desc: 'Manage retail vs wholesale tiers and daily market rate sheets.', icon: Tags, nav: 'rates', color: 'from-blue-600 to-indigo-600' },
              { title: 'Stock Auditing & Take', desc: 'Launch barcode-driven stock counts, variance checks, and adjustments.', icon: ClipboardCheck, nav: 'stock', color: 'from-emerald-600 to-teal-600' },
              { title: 'Employee & Payroll Hub', desc: 'Manage cashiers, shifts, attendance, advances, and monthly payroll.', icon: UserCheck, nav: 'staff', color: 'from-amber-500 to-orange-600' },
            ].map((card) => (
              <button
                key={card.title}
                type="button"
                onClick={() => onNavigate?.(card.nav)}
                className="p-5 rounded-2xl bg-white/85 dark:bg-slate-900/75 border border-slate-200 dark:border-white/10 hover:border-emerald-400 transition text-start space-y-2 shadow-xs cursor-pointer"
              >
                <span className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.color} text-white flex items-center justify-center shadow-md`}>
                  <card.icon className="w-5 h-5" />
                </span>
                <div className="text-sm font-black text-slate-900 dark:text-white">{card.title}</div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{card.desc}</p>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
