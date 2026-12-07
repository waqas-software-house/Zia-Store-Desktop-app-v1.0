// src/features/stock/components/StockTakeModal.tsx — Physical Stock Take (Scan to Count, Variances & Posting)
import React, { useState, useRef, useEffect } from 'react';
import {
  ClipboardCheck,
  X,
  Search,
  Barcode,
  Check,
  AlertTriangle,
  RotateCcw,
  ArrowRight,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { Product } from '../../../../shared/types';
import { formatMoney, toMajor } from '../../../../shared/money';
import { useToast } from '../../../shared/ui/Toast';
import { soundPack } from '../../../shared/lib/soundPack';
import { appApi } from '../../../shared/api';
import { useStockLocale } from '../stockLocale';

interface StockTakeModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  onSuccess: () => void;
}

interface CountRecord {
  productId: number;
  product: Product;
  countedQty: number;
}

export const StockTakeModal: React.FC<StockTakeModalProps> = ({
  isOpen,
  onClose,
  products,
  onSuccess,
}) => {
  const { showToast } = useToast();
  const { dir, copy, label, isolate } = useStockLocale();
  const [scanInput, setScanInput] = useState('');
  const [counts, setCounts] = useState<Record<number, number>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const scanInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      // Initialize counts with 0 or system stock
      const initial: Record<number, number> = {};
      products.forEach((p) => {
        initial[p.id] = p.currentStock || 0;
      });
      setCounts(initial);
      setTimeout(() => scanInputRef.current?.focus(), 100);
    }
  }, [isOpen, products]);

  if (!isOpen) return null;

  const handleScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = scanInput.trim().toLowerCase();
    if (!query) return;

    const found = products.find(
      (p) =>
        p.barcode?.toLowerCase() === query ||
        p.sku.toLowerCase() === query ||
        p.name.toLowerCase().includes(query)
    );

    if (found) {
      setCounts((prev) => ({
        ...prev,
        [found.id]: (prev[found.id] || 0) + 1,
      }));
      soundPack.playScanSuccess();
      showToast(copy(`Counted +1 for "${found.name}" (Total: ${(counts[found.id] || 0) + 1})`, `${isolate(found.name)} کی گنتی میں ایک کا اضافہ ہوا (کل: ${isolate((counts[found.id] || 0) + 1)})`), 'success');
      setScanInput('');
    } else {
      soundPack.playError();
      showToast(copy(`Item "${scanInput}" not found in catalog`, `فہرست میں ${isolate(scanInput)} نہیں ملا`), 'error');
    }
  };

  // Calculate variances
  const records = products.map((p) => {
    const counted = counts[p.id] !== undefined ? counts[p.id] : p.currentStock;
    const system = p.currentStock || 0;
    const variance = counted - system;
    const varianceCostMinor = variance * (p.costMinor || 0);
    return {
      product: p,
      counted,
      system,
      variance,
      varianceCostMinor,
    };
  });

  const changedRecords = records.filter((r) => r.variance !== 0);
  const netVarianceCostMinor = records.reduce((sum, r) => sum + r.varianceCostMinor, 0);

  const handleApproveAndPost = async () => {
    if (changedRecords.length === 0) {
      showToast(copy("No stock variances to post", "درج کرنے کے لیے اسٹاک میں کوئی فرق نہیں"), 'info');
      onClose();
      return;
    }

    setIsSubmitting(true);
    try {
      // Post adjustments sequentially or in bulk
      for (const r of changedRecords) {
        await appApi.products.adjustStock(
          r.product.id,
          r.variance,
          `Stock Take Physical Audit (System: ${r.system}, Counted: ${r.counted})`
        );
      }

      soundPack.playPaymentSuccess();
      showToast(copy(`Successfully posted ${changedRecords.length} stock take corrections!`, `گنتی کی ${isolate(changedRecords.length)} تصحیحات درج ہو گئیں`), 'success');
      onSuccess();
      onClose();
    } catch (err: any) {
      soundPack.playError();
      showToast(err.message || copy("Error posting adjustments", "اسٹاک کی تصحیحات درج نہیں ہو سکیں"), 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div dir={dir} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full overflow-hidden border border-slate-300 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-[#00695C] px-6 py-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <ClipboardCheck className="w-5 h-5 text-amber-300" />
            <div>
              <h3 className="text-base font-extrabold">{label("Physical Stock Take & Audit Session", "اسٹاک کی گنتی اور جانچ")}</h3>
              <p className="text-xs text-teal-100">
                {label("Scan barcodes or update physical counts. Variances will adjust the stock ledger.", "بارکوڈ اسکین کریں یا اصل تعداد درج کریں۔ فرق اسٹاک رجسٹر میں درج ہوگا۔")}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={copy("Close", "بند کریں")}
            className="p-1 hover:bg-white/20 rounded-full transition text-teal-100 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scan input & Metrics Bar */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 grid grid-cols-12 gap-3 shrink-0">
          <form onSubmit={handleScanSubmit} className="col-span-6 relative flex items-center">
            <Barcode className="w-4 h-4 text-emerald-600 absolute start-3 pointer-events-none" />
            <input
              ref={scanInputRef}
              type="text"
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              placeholder={copy("Scan barcode or type SKU to increment count (+1)...", "تعداد میں ایک بڑھانے کے لیے بارکوڈ اسکین کریں یا SKU لکھیں…")}
              className="w-full pl-9 pr-20 py-2 text-xs font-bold border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-[#00695C] focus:outline-none"
            />
            <button
              type="submit"
              className="absolute end-1 px-3 py-1 bg-[#00695C] text-white text-[11px] font-bold rounded-lg hover:bg-[#004D40] transition"
            >
              {label("Scan", "اسکین کریں")}
            </button>
          </form>

          {/* Variances summary pills */}
          <div className="col-span-6 flex items-center justify-end gap-3 text-xs">
            <div className="bg-white px-3 py-1.5 rounded-xl border border-slate-200">
              <span className="text-slate-500 font-medium">{label("Discrepancies:", "فرق والی مصنوعات:")} </span>
              <strong className="text-amber-700">{changedRecords.length} {label("items", "عدد")}</strong>
            </div>

            <div className="bg-white px-3 py-1.5 rounded-xl border border-slate-200">
              <span className="text-slate-500 font-medium">{label("Net Value Variance:", "مالیت میں کل فرق:")} </span>
              <strong
                className={`font-mono ${
                  netVarianceCostMinor < 0
                    ? 'text-rose-600'
                    : netVarianceCostMinor > 0
                    ? 'text-emerald-700'
                    : 'text-slate-800'
                }`}
              >
                {formatMoney(netVarianceCostMinor)} PKR
              </strong>
            </div>
          </div>
        </div>

        {/* Audit List Table */}
        <div className="flex-1 overflow-y-auto p-4">
          <table className="w-full text-xs border-collapse">
            <thead className="bg-[#DCE3F7] text-slate-800 font-bold border-b border-slate-300 sticky top-0 z-10">
              <tr>
                <th className="py-2.5 px-3 text-start">{label("Product Name / SKU", "مصنوعات کا نام / SKU")}</th>
                <th className="py-2.5 px-2 text-center w-24">{label("Barcode", "بارکوڈ")}</th>
                <th className="py-2.5 px-3 text-end w-24">{label("System Stock", "سسٹم میں اسٹاک")}</th>
                <th className="py-2.5 px-3 text-center w-28">{label("Physical Count", "اصل گنتی")}</th>
                <th className="py-2.5 px-3 text-end w-24">{label("Variance", "فرق")}</th>
                <th className="py-2.5 px-3 text-end w-28">{label("Cost Impact", "لاگت پر اثر")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {records.map((r) => {
                const hasVariance = r.variance !== 0;
                return (
                  <tr
                    key={r.product.id}
                    className={`hover:bg-slate-50 transition ${
                      hasVariance ? (r.variance < 0 ? 'bg-rose-50/30' : 'bg-emerald-50/30') : ''
                    }`}
                  >
                    <td className="py-2 px-3">
                      <div className="font-bold text-slate-900">{r.product.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{label("SKU:", "SKU:")} {r.product.sku}</div>
                    </td>

                    <td className="py-2 px-2 text-center font-mono text-slate-500">
                      {r.product.barcode || '—'}
                    </td>

                    <td className="py-2 px-3 text-end font-mono font-bold text-slate-600">
                      {r.system}
                    </td>

                    <td className="py-2 px-3 text-center">
                      <input dir="ltr"
                        type="number"
                        min="0"
                        value={r.counted}
                        onChange={(e) => {
                          const val = Math.max(0, parseInt(e.target.value, 10) || 0);
                          setCounts((prev) => ({ ...prev, [r.product.id]: val }));
                        }}
                        className="w-20 text-center font-bold font-mono border border-slate-300 rounded-lg py-1 focus:ring-1 focus:ring-[#00695C] focus:outline-none"
                      />
                    </td>

                    <td className="py-2 px-3 text-end font-mono font-bold">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] ${
                          r.variance < 0
                            ? 'bg-rose-100 text-rose-800'
                            : r.variance > 0
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'text-slate-400'
                        }`}
                      >
                        {r.variance > 0 ? `+${r.variance}` : r.variance}
                      </span>
                    </td>

                    <td
                      className={`py-2 px-3 text-end font-mono font-bold ${
                        r.varianceCostMinor < 0
                          ? 'text-rose-600'
                          : r.varianceCostMinor > 0
                          ? 'text-emerald-700'
                          : 'text-slate-400'
                      }`}
                    >
                      {formatMoney(r.varianceCostMinor)} PKR
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex items-center justify-between shrink-0">
          <span className="text-xs text-slate-500 font-medium">
            {changedRecords.length} {label("items with variance will be posted to the stock ledger.", "مصنوعات کا فرق اسٹاک رجسٹر میں درج ہوگا۔")}
          </span>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
            >
              {label("Cancel", "منسوخ کریں")}
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleApproveAndPost}
              className="px-6 py-2 bg-[#00695C] hover:bg-[#004D40] disabled:opacity-50 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition"
            >
              <Check className="w-4 h-4" />
              {isSubmitting ? copy("Posting...", "درج ہو رہا ہے…") : copy("Approve & Post Adjustments", "تصحیحات منظور اور درج کریں")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
