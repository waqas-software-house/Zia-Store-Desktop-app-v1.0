// src/features/stock/components/ReorderSuggestionsModal.tsx — Low-Stock Alerts & Supplier Reorder PO Generator
import React from 'react';
import {
  AlertTriangle,
  ShoppingCart,
  X,
  Printer,
  Check,
  Building2,
  Package,
} from 'lucide-react';
import type { Product } from '../../../../shared/types';
import { formatMoney, toMajor } from '../../../../shared/money';
import { useToast } from '../../../shared/ui/Toast';
import { soundPack } from '../../../shared/lib/soundPack';
import { useStockLocale } from '../stockLocale';

interface ReorderSuggestionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
}

export const ReorderSuggestionsModal: React.FC<ReorderSuggestionsModalProps> = ({
  isOpen,
  onClose,
  products,
}) => {
  const { showToast } = useToast();
  const { dir, copy, label } = useStockLocale();

  if (!isOpen) return null;

  // Filter low stock products
  const lowStockItems = products.filter((p) => (p.currentStock || 0) <= (p.reorderLevel || 5));

  // Calculate suggested reorder quantity (e.g., target 20 units or 3x reorder level)
  const suggestions = lowStockItems.map((p) => {
    const targetStock = Math.max(20, (p.reorderLevel || 5) * 3);
    const suggestedQty = Math.max(1, targetStock - (p.currentStock || 0));
    const estimatedCostMinor = suggestedQty * (p.costMinor || 0);

    return {
      product: p,
      currentStock: p.currentStock || 0,
      reorderLevel: p.reorderLevel || 5,
      suggestedQty,
      estimatedCostMinor,
      supplier: copy("Default Distributor (Peshawar)", "طے شدہ تقسیم کار (پشاور)"),
    };
  });

  const totalCostMinor = suggestions.reduce((sum, s) => sum + s.estimatedCostMinor, 0);

  const handlePrintPO = () => {
    soundPack.playScanSuccess();
    showToast(copy("Printing Purchase Order Requisition...", "خریداری کا آرڈر چھاپا جا رہا ہے…"), 'success');
    window.print();
  };

  return (
    <div dir={dir} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-slate-300 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-[#B45309] px-6 py-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-200" />
            <div>
              <h3 className="text-base font-extrabold">{label("Low-Stock Alerts & Supplier Reorder PO", "کم اسٹاک اور دوبارہ خریداری")}</h3>
              <p className="text-xs text-amber-100">
                {label("Products below reorder threshold with automatic purchase order recommendations", "کم اسٹاک والی مصنوعات کے لیے خریداری کی تجویز")}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={copy("Close", "بند کریں")}
            className="p-1 hover:bg-white/20 rounded-full transition text-amber-100 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Overview Banner */}
        <div className="p-4 bg-amber-50/70 border-b border-amber-200 flex items-center justify-between shrink-0">
          <div>
            <span className="text-xs font-bold text-amber-900 block">
              {suggestions.length} {label("Products Require Immediate Reorder", "ان مصنوعات کی فوراً دوبارہ خریداری کریں")}
            </span>
            <span className="text-[11px] text-amber-700">
              {label("Estimated Total Reorder Cost:", "دوبارہ خریداری کی تخمینی لاگت:")} {formatMoney(totalCostMinor)} PKR
            </span>
          </div>

          <button
            type="button"
            onClick={handlePrintPO}
            disabled={suggestions.length === 0}
            className="px-4 py-2 bg-amber-700 hover:bg-amber-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
          >
            <Printer className="w-4 h-4" />
            {label("Print Purchase Order (PO)", "خریداری کا آرڈر چھاپیں (PO)")}
          </button>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-y-auto p-4">
          {suggestions.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <Check className="w-10 h-10 mx-auto mb-2 text-emerald-500" />
              <p className="text-sm font-bold text-slate-700">{label("All Stock Levels Healthy!", "تمام مصنوعات کا اسٹاک مناسب ہے!")}</p>
              <p className="text-xs text-slate-400 mt-1">{label("No products are currently below reorder levels.", "کسی مصنوعات کا اسٹاک مقررہ حد سے کم نہیں ہے۔")}</p>
            </div>
          ) : (
            <table className="w-full text-xs border-collapse">
              <thead className="bg-[#DCE3F7] text-slate-800 font-bold border-b border-slate-300 sticky top-0 z-10">
                <tr>
                  <th className="py-2.5 px-3 text-start">{label("Product / SKU", "مصنوعات / SKU")}</th>
                  <th className="py-2.5 px-2 text-center w-24">{label("Stock / Alert", "اسٹاک / تنبیہ")}</th>
                  <th className="py-2.5 px-3 text-center w-28">{label("Suggested Qty", "مجوزہ تعداد")}</th>
                  <th className="py-2.5 px-3 text-end w-24">{label("Unit Cost", "فی عدد لاگت")}</th>
                  <th className="py-2.5 px-3 text-end w-28">{label("Total Est.", "کل تخمینہ")}</th>
                  <th className="py-2.5 px-3 text-start w-36">{label("Supplier", "سپلائر")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {suggestions.map((s, idx) => (
                  <tr key={idx} className="hover:bg-amber-50/30 transition">
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-slate-900">{s.product.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{label("SKU:", "SKU:")} {s.product.sku}</div>
                    </td>

                    <td className="py-2.5 px-2 text-center font-mono">
                      <span className="font-extrabold text-rose-600">{s.currentStock}</span>
                      <span className="text-slate-400 text-[10px]"> / {s.reorderLevel}</span>
                    </td>

                    <td className="py-2.5 px-3 text-center font-mono font-bold text-blue-700">
                      +{s.suggestedQty} {label("Units", "عدد")}
                    </td>

                    <td className="py-2.5 px-3 text-end font-mono text-slate-600">
                      {formatMoney(s.product.costMinor || 0)}
                    </td>

                    <td className="py-2.5 px-3 text-end font-mono font-bold text-slate-900">
                      {formatMoney(s.estimatedCostMinor)} PKR
                    </td>

                    <td className="py-2.5 px-3 text-slate-600 truncate">{s.supplier}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition"
          >
            {label("Close", "بند کریں")}
          </button>
        </div>
      </div>
    </div>
  );
};
