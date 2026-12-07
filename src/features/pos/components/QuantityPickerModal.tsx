// src/features/pos/components/QuantityPickerModal.tsx — Rapid quantity picker for product tiles
import React, { useState } from 'react';
import { X, Check, Plus, Minus } from 'lucide-react';
import type { Product } from '../../../../shared/types';
import { toMajor } from '../../../../shared/money';
import { PosValue, usePosLocale } from '../posLocale';

interface QuantityPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  onConfirm: (qty: number) => void;
}

export const QuantityPickerModal: React.FC<QuantityPickerModalProps> = ({
  isOpen,
  onClose,
  product,
  onConfirm,
}) => {
  const [qtyStr, setQtyStr] = useState('1');
  const { copy, label, dir, ur } = usePosLocale();

  if (!isOpen || !product) return null;

  const currentQty = parseFloat(qtyStr) || 0;
  const isWeightProduct = product.unitName === 'kg' || product.unitName === 'g' || product.unitName === 'liter';

  const handleDigit = (digit: string) => {
    if (digit === '.') {
      if (!qtyStr.includes('.')) {
        setQtyStr((prev) => prev + '.');
      }
      return;
    }
    if (qtyStr === '0' || qtyStr === '1') {
      setQtyStr(digit);
    } else {
      setQtyStr((prev) => prev + digit);
    }
  };

  const handleQuickAdd = (amount: number) => {
    const val = Math.max(0.1, Number((currentQty + amount).toFixed(2)));
    setQtyStr(String(val));
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    onConfirm(Math.max(0.01, parseFloat(qtyStr) || 1));
    onClose();
  };

  return (
    <div dir={dir} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xs w-full max-h-[calc(100dvh-2rem)] overflow-y-auto border border-slate-300 animate-in fade-in zoom-in-95 duration-150">
        <div className="bg-[#00695C] px-5 py-3.5 text-white flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold break-words max-w-[200px]">{ur && product.nameAlt ? label(product.name, product.nameAlt) : <bdi>{product.name}</bdi>}</h3>
            <p className="text-[11px] text-teal-100">
              {label('Unit Rate:', 'فی اکائی قیمت:')} <PosValue>{`${toMajor(product.salePriceMinor)} PKR`}</PosValue>
            </p>
          </div>
          <button onClick={onClose} aria-label={copy('Close', 'بند کریں')} className="p-1 hover:bg-white/20 rounded-full transition">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          {/* Quick preset chips */}
          <div dir="ltr" className="flex gap-1.5 justify-center flex-wrap">
            {(isWeightProduct ? [0.5, 1, 1.5, 2, 2.5, 5] : [1, 2, 5, 10, 12, 30]).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setQtyStr(String(preset))}
                className="px-2.5 py-1 bg-slate-100 hover:bg-teal-50 hover:text-teal-700 hover:border-teal-300 border border-slate-200 rounded-lg text-xs font-bold font-mono transition"
              >
                {preset} {product.unitName || (isWeightProduct ? 'kg' : 'pcs')}
              </button>
            ))}
          </div>

          {/* Large Quantity / Weight Display */}
          <div className="flex items-center justify-between bg-slate-50 border border-slate-300 rounded-xl p-2 px-3">
            <button
              type="button"
              onClick={() => handleQuickAdd(isWeightProduct ? -0.5 : -1)}
              aria-label={copy('Decrease quantity', 'مقدار کم کریں')}
              className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center font-bold text-slate-700 hover:bg-slate-100 transition"
            >
              <Minus className="w-4 h-4" />
            </button>

            <div dir="ltr" className="text-center">
              <span className="text-2xl font-black text-slate-900 font-mono tracking-tight">
                {qtyStr}
              </span>
              <span className="ml-1 text-xs font-bold text-slate-500 uppercase">
                {product.unitName || (isWeightProduct ? 'kg' : 'pcs')}
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleQuickAdd(isWeightProduct ? 0.5 : 1)}
              aria-label={copy('Increase quantity', 'مقدار بڑھائیں')}
              className="w-8 h-8 rounded-lg bg-teal-600 text-white flex items-center justify-center font-bold hover:bg-teal-700 transition"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* NumPad with Decimal */}
          <div dir="ltr" className="grid grid-cols-3 gap-1.5 pt-1">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigit(digit)}
                className="py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 transition"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleDigit('.')}
              className="py-2.5 bg-slate-100 hover:bg-teal-50 hover:text-teal-700 border border-slate-200 rounded-xl text-base font-black text-slate-800 transition"
            >
              .
            </button>
            <button
              type="button"
              onClick={() => handleDigit('0')}
              className="py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 transition"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => setQtyStr((prev) => (prev.length > 1 ? prev.slice(0, -1) : '1'))}
              className="py-2.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 transition"
            >
              {label('DEL', 'حذف کریں')}
            </button>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 border rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
            >
              {label('Cancel', 'منسوخ کریں')}
            </button>
            <button
              type="button"
              onClick={() => handleSubmit()}
              className="flex-1 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1 shadow-sm"
            >
              <Check className="w-4 h-4" />
              {label('Add to Cart', 'کارٹ میں شامل کریں')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
