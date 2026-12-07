// src/features/stock/components/CatalogAndTransfersModal.tsx — Subcategories, Brands, Units & Stock Transfers
import React, { useState, useEffect } from 'react';
import { X, Layers, Tag, Ruler, ArrowLeftRight, Plus } from 'lucide-react';
import { appApi } from '../../../shared/api';
import { useToast } from '../../../shared/ui/Toast';
import type { Category, Product } from '../../../../shared/types';

interface Props {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  products: Product[];
  onInventoryChanged?: () => void;
}

export const CatalogAndTransfersModal: React.FC<Props> = ({
  open,
  onClose,
  categories,
  products,
  onInventoryChanged,
}) => {
  const { showToast } = useToast();
  const [tab, setTab] = useState<'transfers' | 'subcategories' | 'brands' | 'units'>('transfers');

  const [subcategories, setSubcategories] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [units, setUnits] = useState<any[]>([]);
  const [transfers, setTransfers] = useState<any[]>([]);

  // Form states
  const [subCatId, setSubCatId] = useState<number>(categories[0]?.id || 1);
  const [subName, setSubName] = useState('');
  const [brandName, setBrandName] = useState('');
  const [brandDesc, setBrandDesc] = useState('');
  const [unitName, setUnitName] = useState('');
  const [unitCode, setUnitCode] = useState('');

  const [trfProductId, setTrfProductId] = useState<number>(products[0]?.id || 0);
  const [trfFrom, setTrfFrom] = useState('Main Store');
  const [trfTo, setTrfTo] = useState('Branch / Warehouse 02');
  const [trfQty, setTrfQty] = useState<number>(1);
  const [trfDeduct, setTrfDeduct] = useState(true);
  const [trfNotes, setTrfNotes] = useState('');

  const loadAll = async () => {
    const [sRes, bRes, uRes, tRes] = await Promise.all([
      appApi.erp.getSubcategories(),
      appApi.erp.getBrands(),
      appApi.erp.getUnits(),
      appApi.erp.getStockTransfers(),
    ]);
    if (sRes.ok && sRes.data) setSubcategories(sRes.data);
    if (bRes.ok && bRes.data) setBrands(bRes.data);
    if (uRes.ok && uRes.data) setUnits(uRes.data);
    if (tRes.ok && tRes.data) setTransfers(tRes.data);
  };

  useEffect(() => {
    if (open) {
      loadAll();
      if (categories.length > 0 && !subCatId) setSubCatId(categories[0].id);
      if (products.length > 0 && !trfProductId) setTrfProductId(products[0].id);
    }
  }, [open, categories, products]);

  if (!open) return null;

  const handleAddSub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subName.trim()) return;
    const res = await appApi.erp.createSubcategory(subCatId, subName.trim());
    if (res.ok) {
      showToast('Subcategory added', 'success');
      setSubName('');
      loadAll();
    } else showToast(res.error || 'Failed to add subcategory', 'error');
  };

  const handleAddBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandName.trim()) return;
    const res = await appApi.erp.createBrand(brandName.trim(), brandDesc.trim());
    if (res.ok) {
      showToast('Brand added', 'success');
      setBrandName('');
      setBrandDesc('');
      loadAll();
    } else showToast(res.error || 'Failed to add brand', 'error');
  };

  const handleAddUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitName.trim() || !unitCode.trim()) return;
    const res = await appApi.erp.createUnit(unitName.trim(), unitCode.trim());
    if (res.ok) {
      showToast('Unit added', 'success');
      setUnitName('');
      setUnitCode('');
      loadAll();
    } else showToast(res.error || 'Failed to add unit', 'error');
  };

  const handleCreateTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trfProductId || trfQty <= 0 || !trfTo.trim()) return;
    const res = await appApi.erp.createStockTransfer({
      productId: trfProductId,
      fromLocation: trfFrom.trim(),
      toLocation: trfTo.trim(),
      qty: trfQty,
      deductFromMain: trfDeduct,
      notes: trfNotes.trim(),
    });
    if (res.ok) {
      showToast(`Stock transfer ${res.data?.transferNo || ''} recorded`, 'success');
      setTrfQty(1);
      setTrfNotes('');
      loadAll();
      onInventoryChanged?.();
    } else showToast(res.error || 'Transfer failed', 'error');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-slate-200 dark:border-slate-700 flex flex-col max-h-[85vh]">
        <div className="bg-slate-900 px-5 py-3.5 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-emerald-400" />
            <h3 className="text-sm font-bold">Inventory Catalog &amp; Stock Transfers</h3>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-full cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex gap-1 px-4 pt-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50">
          {[
            { id: 'transfers', label: 'Stock Transfers', icon: ArrowLeftRight },
            { id: 'subcategories', label: 'Subcategories', icon: Layers },
            { id: 'brands', label: 'Brands', icon: Tag },
            { id: 'units', label: 'Units', icon: Ruler },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-t-lg border-b-2 transition cursor-pointer ${
                tab === t.id
                  ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-white dark:bg-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <t.icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {tab === 'transfers' && (
            <>
              <form onSubmit={handleCreateTransfer} className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Product</label>
                  <select
                    value={trfProductId}
                    onChange={(e) => setTrfProductId(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>{p.name} (Stock: {p.currentStock})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Quantity</label>
                  <input
                    type="number"
                    min="0.01"
                    step="any"
                    value={trfQty}
                    onChange={(e) => setTrfQty(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">From Location</label>
                  <input
                    value={trfFrom}
                    onChange={(e) => setTrfFrom(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">To Branch / Shelf</label>
                  <input
                    value={trfTo}
                    onChange={(e) => setTrfTo(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div className="sm:col-span-2 flex items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <input type="checkbox" checked={trfDeduct} onChange={(e) => setTrfDeduct(e.target.checked)} />
                    Deduct quantity from Main Store stock
                  </label>
                  <button type="submit" className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">
                    <Plus className="w-3.5 h-3.5" /> Record Transfer
                  </button>
                </div>
              </form>

              <div className="space-y-1.5">
                {transfers.length === 0 ? (
                  <div className="text-center py-6 text-xs text-slate-400">No stock transfers recorded yet.</div>
                ) : (
                  transfers.map((tr) => (
                    <div key={tr.id} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 text-xs">
                      <div>
                        <span className="font-mono font-bold text-blue-600 dark:text-blue-400">{tr.transfer_no}</span>{' '}
                        <span className="font-bold text-slate-800 dark:text-slate-100">{tr.product_name}</span>
                        <div className="text-[11px] text-slate-500">{tr.from_location} → {tr.to_location}</div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono font-bold">
                        Qty {tr.qty}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {tab === 'subcategories' && (
            <>
              <form onSubmit={handleAddSub} className="flex flex-wrap gap-2">
                <select
                  value={subCatId}
                  onChange={(e) => setSubCatId(Number(e.target.value))}
                  className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <input
                  value={subName}
                  onChange={(e) => setSubName(e.target.value)}
                  placeholder="Subcategory name (e.g., Cooking Oil, Basmati Rice)"
                  className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
                <button type="submit" className="px-4 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold cursor-pointer">Add</button>
              </form>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {subcategories.map((s) => (
                  <div key={s.id} className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs flex justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-100">{s.name}</span>
                    <span className="text-slate-500">{s.category_name}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'brands' && (
            <>
              <form onSubmit={handleAddBrand} className="flex flex-wrap gap-2">
                <input
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="Brand name (e.g., Dalda, Tapal, Nestle)"
                  className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
                <input
                  value={brandDesc}
                  onChange={(e) => setBrandDesc(e.target.value)}
                  placeholder="Description (optional)"
                  className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
                <button type="submit" className="px-4 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold cursor-pointer">Add Brand</button>
              </form>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {brands.map((b) => (
                  <div key={b.id} className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs">
                    <div className="font-bold text-slate-800 dark:text-slate-100">{b.name}</div>
                    {b.description && <div className="text-[11px] text-slate-500 truncate">{b.description}</div>}
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'units' && (
            <>
              <form onSubmit={handleAddUnit} className="flex flex-wrap gap-2">
                <input
                  value={unitName}
                  onChange={(e) => setUnitName(e.target.value)}
                  placeholder="Unit name (e.g., Carton, Pack, Liter)"
                  className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
                <input
                  value={unitCode}
                  onChange={(e) => setUnitCode(e.target.value)}
                  placeholder="Code (e.g., ctn, pkt, L)"
                  className="w-32 px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
                <button type="submit" className="px-4 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold cursor-pointer">Add Unit</button>
              </form>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {units.map((u) => (
                  <div key={u.id} className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs flex items-center justify-between">
                    <span className="font-bold">{u.name}</span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[10px]">{u.short_code}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
