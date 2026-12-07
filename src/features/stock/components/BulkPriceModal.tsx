// src/features/stock/components/BulkPriceModal.tsx — Bulk Price Adjustments by % or Fixed PKR
import React, { useState } from 'react';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  X,
  Check,
  AlertCircle,
} from 'lucide-react';
import type { Product } from '../../../../shared/types';
import { formatMoney, toMinor, toMajor } from '../../../../shared/money';
import { useToast } from '../../../shared/ui/Toast';
import { soundPack } from '../../../shared/lib/soundPack';
import { appApi } from '../../../shared/api';
import { useStockLocale } from '../stockLocale';

interface BulkPriceModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  onSuccess: () => void;
}

export const BulkPriceModal: React.FC<BulkPriceModalProps> = ({
  isOpen,
  onClose,
  products,
  onSuccess,
}) => {
  const { showToast } = useToast();
  const { dir, copy, label, isolate } = useStockLocale();

  const [adjustmentType, setAdjustmentType] = useState<'percent' | 'fixed'>('percent');
  const [direction, setDirection] = useState<'increase' | 'decrease'>('increase');
  const [valueStr, setValueStr] = useState('10');
  const [selectedCategory, setSelectedCategory] = useState<'all' | number>('all');
  const [isApplying, setIsApplying] = useState(false);

  if (!isOpen) return null;

  const numVal = parseFloat(valueStr) || 0;

  // Filter target products
  const targetProducts = products.filter((p) => {
    if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
    return true;
  });

  // Calculate new prices preview
  const previewProducts = targetProducts.slice(0, 5).map((p) => {
    let diff = 0;
    if (adjustmentType === 'percent') {
      diff = Math.round(p.salePriceMinor * (numVal / 100));
    } else {
      diff = toMinor(numVal);
    }
    const newPriceMinor =
      direction === 'increase'
        ? p.salePriceMinor + diff
        : Math.max(p.costMinor || 0, p.salePriceMinor - diff);

    return {
      product: p,
      oldPrice: p.salePriceMinor,
      newPrice: newPriceMinor,
      diff: newPriceMinor - p.salePriceMinor,
    };
  });

  const handleApply = async () => {
    if (numVal <= 0) {
      showToast(copy("Enter a valid adjustment value", "تبدیلی کے لیے درست مقدار درج کریں"), 'error');
      return;
    }

    setIsApplying(true);
    try {
      for (const p of targetProducts) {
        let diff = 0;
        if (adjustmentType === 'percent') {
          diff = Math.round(p.salePriceMinor * (numVal / 100));
        } else {
          diff = toMinor(numVal);
        }
        const newPriceMinor =
          direction === 'increase'
            ? p.salePriceMinor + diff
            : Math.max(p.costMinor || 0, p.salePriceMinor - diff);

        await appApi.products.update(p.id, {
          ...p,
          salePriceMinor: newPriceMinor,
        });
      }

      soundPack.playPaymentSuccess();
      showToast(copy(`Updated prices for ${targetProducts.length} products!`, `${isolate(targetProducts.length)} مصنوعات کی قیمتیں تبدیل ہو گئیں`), 'success');
      onSuccess();
      onClose();
    } catch (err: any) {
      soundPack.playError();
      showToast(err.message || copy("Error updating prices", "قیمتیں تبدیل نہیں ہو سکیں"), 'error');
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div dir={dir} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-300 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-[#1D4ED8] px-6 py-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-200" />
            <div>
              <h3 className="text-base font-extrabold">{label("Bulk Price Adjustment", "قیمتیں یکجا تبدیل کریں")}</h3>
              <p className="text-xs text-blue-100">
                {label("Adjust retail sale prices across selected products by percentage or fixed PKR", "منتخب مصنوعات کی خوردہ قیمتیں فی صد یا مقررہ رقم کے حساب سے تبدیل کریں")}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={copy("Close", "بند کریں")}
            className="p-1 hover:bg-white/20 rounded-full transition text-blue-100 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto">
          {/* Controls */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">{label("Action Type", "کارروائی")}</label>
              <div className="flex rounded-xl border border-slate-200 p-1 bg-slate-50 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setDirection('increase')}
                  className={`flex-1 py-1 rounded-lg transition ${
                    direction === 'increase'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label("+ Increase", "+ بڑھائیں")}
                </button>
                <button
                  type="button"
                  onClick={() => setDirection('decrease')}
                  className={`flex-1 py-1 rounded-lg transition ${
                    direction === 'decrease'
                      ? 'bg-rose-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label("- Decrease", "− گھٹائیں")}
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">{label("Adjustment Mode", "تبدیلی کی قسم")}</label>
              <div className="flex rounded-xl border border-slate-200 p-1 bg-slate-50 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setAdjustmentType('percent')}
                  className={`flex-1 py-1 rounded-lg transition ${
                    adjustmentType === 'percent'
                      ? 'bg-blue-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label("Percentage (%)", "فی صد (%)")}
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustmentType('fixed')}
                  className={`flex-1 py-1 rounded-lg transition ${
                    adjustmentType === 'fixed'
                      ? 'bg-blue-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label("Fixed (PKR)", "مقررہ رقم (PKR)")}
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              {label("Value (", "مقدار (")}{adjustmentType === 'percent' ? '%' : 'PKR'})
            </label>
            <input dir="ltr"
              type="number"
              step="any"
              value={valueStr}
              onChange={(e) => setValueStr(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-base font-bold font-mono focus:ring-2 focus:ring-blue-600 focus:outline-none"
            />
          </div>

          {/* Sample Preview */}
          <div className="border border-slate-200 rounded-xl p-3 bg-slate-50 space-y-2">
            <span className="text-[11px] font-bold text-slate-600 uppercase block">
              {label("Sample Price Impact (First 5 Items)", "نئی قیمتوں کی مثالیں (پہلی پانچ مصنوعات)")}
            </span>
            <div className="divide-y divide-slate-200 text-xs">
              {previewProducts.map((p, idx) => (
                <div key={idx} className="py-1.5 flex items-center justify-between">
                  <span className="font-bold text-slate-800 truncate max-w-[200px]">
                    {p.product.name}
                  </span>
                  <div className="flex items-center gap-2 font-mono">
                    <span className="text-slate-400 line-through">{toMajor(p.oldPrice)}</span>
                    <span className="font-bold text-blue-700">{toMajor(p.newPrice)} PKR</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
          >
            {label("Cancel", "منسوخ کریں")}
          </button>
          <button
            type="button"
            disabled={isApplying}
            onClick={handleApply}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition"
          >
            <Check className="w-4 h-4" />
            {isApplying ? copy("Applying...", "تبدیل ہو رہی ہیں…") : copy(`Update ${targetProducts.length} Items`, `${isolate(targetProducts.length)} مصنوعات کی قیمتیں بدلیں`)}
          </button>
        </div>
      </div>
    </div>
  );
};
