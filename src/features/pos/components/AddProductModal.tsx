import { PosValue, usePosLocale } from '../posLocale';
import React, { useState } from 'react';
import { X, Plus, Package, Loader2 } from 'lucide-react';
import { toMinor } from '../../../../shared/money';
import { useToast } from '../../../shared/ui/Toast';
import { ImageUploader } from '../../../shared/ui/ImageUploader';
import { appApi } from '../../../shared/api';
import type { Category } from '../../../../shared/types';

interface AddProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  onProductAdded: () => void;
}

export const AddProductModal: React.FC<AddProductModalProps> = ({
  isOpen,
  onClose,
  categories,
  onProductAdded,
}) => {
  const { copy, label, dir, ur } = usePosLocale();
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [barcode, setBarcode] = useState('');
  const [categoryId, setCategoryId] = useState<number>(categories[0]?.id || 5);
  const [rateStr, setRateStr] = useState('');
  const [wholesalePriceStr, setWholesalePriceStr] = useState('');
  const [costStr, setCostStr] = useState('');
  const [stockStr, setStockStr] = useState('20');
  const [imagePath, setImagePath] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast(copy("Product name is required", "پروڈکٹ کا نام ضروری ہے۔"), 'error');
      return;
    }
    if (!rateStr || Number(rateStr) <= 0) {
      showToast(copy("Sale price must be greater than 0", "فروخت کی قیمت 0 سے زیادہ ہونی چاہیے۔"), 'error');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: name.trim(),
        barcode: barcode.trim() || undefined,
        categoryId: Number(categoryId),
        salePriceMinor: toMinor(rateStr || 0),
        wholesalePriceMinor: wholesalePriceStr ? toMinor(wholesalePriceStr) : undefined,
        costMinor: toMinor(costStr || 0),
        currentStock: Number(stockStr) || 0,
        imagePath: imagePath || undefined,
        thumbPath: imagePath || undefined,
        sku: `SKU-${Date.now().toString().slice(-6)}`,
      };

      const res = await appApi.products.create(payload);
      if (res.ok) {
        showToast(copy(`✅ Product "${name}" created successfully!`, `پروڈکٹ ${name} شامل ہو گئی۔`), 'success');
        onProductAdded();
        onClose();
      } else {
        showToast(res.error || copy("Failed to create product", "پروڈکٹ شامل نہیں ہو سکی۔"), 'error');
      }
    } catch (err: any) {
      showToast(err.message || copy("Error creating product", "پروڈکٹ شامل کرنے میں خرابی ہوئی۔"), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div dir={dir} className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
        <div className="bg-[#0f766e] px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5" />
            <h3 className="text-lg font-bold">{label("Quick Add Product", "فوری طور پر پروڈکٹ شامل کریں")}</h3>
          </div>
          <button onClick={onClose} aria-label={copy("Close", "بند کریں")} className="p-1 hover:bg-white/20 rounded-full transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[calc(100dvh-6rem)] overflow-y-auto">
          {/* Image Uploader */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">{label("Product Photo", "پروڈکٹ کی تصویر")}</label>
            <ImageUploader
              value={imagePath || undefined}
              onChange={(savedPath) => setImagePath(savedPath)}
              size="md"
              productSlug={barcode || name || 'product'}
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">{label("Product Name *", "پروڈکٹ کا نام *")}</label>
            <input
              dir="auto"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={copy("e.g. Super Basmati Rice 5kg", "مثلاً سپر باسمتی چاول 5 کلو")}
              className="w-full border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white bg-white dark:bg-slate-800 rounded-lg px-3 py-2 text-sm font-bold focus:ring-2 focus:ring-teal-500 focus:outline-none placeholder:text-slate-400"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">{label("Barcode / Code", "بارکوڈ / کوڈ")}</label>
              <input
                dir="ltr"
                type="text"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder={copy("e.g. 0604", "مثلاً 0604")}
                className="w-full border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white bg-white dark:bg-slate-800 rounded-lg px-3 py-2 text-sm font-mono font-bold focus:ring-2 focus:ring-teal-500 focus:outline-none placeholder:text-slate-400"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">{label("Category", "زمرہ")}</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="w-full border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white bg-white dark:bg-slate-800 rounded-lg px-3 py-2 text-sm font-bold focus:ring-2 focus:ring-teal-500 focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-blue-700 dark:text-blue-400 block mb-1">{label("Retail Rate (PKR) *", "پرچون قیمت (PKR) *")}</label>
              <input
                dir="ltr"
                type="number"
                required
                value={rateStr}
                onChange={(e) => setRateStr(e.target.value)}
                placeholder="3099.00"
                className="w-full border-2 border-blue-400 text-blue-800 dark:text-blue-200 bg-white dark:bg-slate-800 rounded-lg px-3 py-2 text-sm font-mono font-black focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-teal-700 dark:text-teal-400 block mb-1">{label("Wholesale Rate (PKR)", "تھوک قیمت (PKR)")}</label>
              <input
                dir="ltr"
                type="number"
                value={wholesalePriceStr}
                onChange={(e) => setWholesalePriceStr(e.target.value)}
                placeholder="2750.00"
                className="w-full border border-teal-400 text-teal-800 dark:text-teal-200 bg-teal-50/30 dark:bg-slate-800 rounded-lg px-3 py-2 text-sm font-mono font-bold focus:ring-2 focus:ring-teal-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">{label("Cost Price (PKR)", "قیمتِ خرید (PKR)")}</label>
              <input
                dir="ltr"
                type="number"
                value={costStr}
                onChange={(e) => setCostStr(e.target.value)}
                placeholder="2400.00"
                className="w-full border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white bg-white dark:bg-slate-800 rounded-lg px-3 py-2 text-sm font-mono font-bold focus:ring-2 focus:ring-teal-500 focus:outline-none placeholder:text-slate-400"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">{label("Opening Stock Qty", "ابتدائی اسٹاک کی مقدار")}</label>
              <input
                dir="ltr"
                type="number"
                value={stockStr}
                onChange={(e) => setStockStr(e.target.value)}
                placeholder="10"
                className="w-full border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white bg-white dark:bg-slate-800 rounded-lg px-3 py-2 text-sm font-mono font-bold focus:ring-2 focus:ring-teal-500 focus:outline-none placeholder:text-slate-400"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-3 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded transition"
            >
              {label("Cancel", "منسوخ کریں")}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-bold text-sm rounded-lg shadow-md shadow-teal-500/20 transition active:scale-95 flex items-center gap-2"
            >
              {loading
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <Plus className="w-4 h-4" />}
              {loading ? label('Creating...', 'پروڈکٹ شامل ہو رہی ہے…') : label('Add Product', 'پروڈکٹ شامل کریں')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
