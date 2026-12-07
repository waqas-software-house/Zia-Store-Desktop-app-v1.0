// src/features/pos/components/DiscountModal.tsx — Advanced Percentage & Automated Discount Manager
import { PosValue, usePosLocale } from '../posLocale';
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Percent, DollarSign, Sparkles, Check, X, ArrowRight, ShieldCheck, Tag, Info } from 'lucide-react';
import { toMajor, toMinor, formatMoney } from '../../../../shared/money';
import { useToast } from '../../../shared/ui/Toast';
import { soundPack } from '../../../shared/lib/soundPack';
import { useModalEscape } from '../../../shared/lib/modalStack';
import type { PosLineItem } from '../posStore';

interface DiscountModalProps {
  isOpen: boolean;
  onClose: () => void;
  subTotalMinor: number;
  currentDiscountMinor: number; // Invoice-level discount minor ONLY (prevents duplicate line-discount deduction)
  currentDiscountPercent: number;
  selectedItem?: PosLineItem | null;
  initialScope?: 'invoice' | 'line';
  maxDiscountPercent?: number;
  customerTier?: string;
  onApplyInvoiceDiscountAmount: (minor: number) => void;
  onApplyInvoiceDiscountPercent: (percent: number) => void;
  onApplyLineDiscount: (productId: number, minor: number) => void;
}

export const DiscountModal: React.FC<DiscountModalProps> = ({
  isOpen,
  onClose,
  subTotalMinor,
  currentDiscountMinor,
  currentDiscountPercent,
  selectedItem,
  initialScope = 'invoice',
  maxDiscountPercent = 100,
  customerTier,
  onApplyInvoiceDiscountAmount,
  onApplyInvoiceDiscountPercent,
  onApplyLineDiscount,
}) => {
  const { copy, label, dir, ur } = usePosLocale();
  const { showToast } = useToast();

  const [scope, setScope] = useState<'invoice' | 'line'>(initialScope);
  const [discountMode, setDiscountMode] = useState<'percent' | 'amount'>('percent');
  const [percentVal, setPercentVal] = useState<number>(currentDiscountPercent || 0);
  const [amountVal, setAmountVal] = useState<number>(toMajor(currentDiscountMinor) || 0);
  const [discountReason, setDiscountReason] = useState<string>('Standard Customer Discount');
  const [autoApplyRules, setAutoApplyRules] = useState<boolean>(true);

  useModalEscape(isOpen, onClose);

  // Synchronize initial scope & values when opened
  useEffect(() => {
    if (isOpen) {
      const nextScope = initialScope === 'line' && selectedItem ? 'line' : 'invoice';
      setScope(nextScope);

      if (nextScope === 'line' && selectedItem) {
        const lineSub = Math.round(selectedItem.qty * selectedItem.rateMinor);
        const lineDisc = selectedItem.lineDiscountMinor || 0;
        setDiscountMode('amount');
        setAmountVal(toMajor(lineDisc));
        const pct = lineSub > 0 ? (lineDisc / lineSub) * 100 : 0;
        setPercentVal(Math.round(pct * 10) / 10);
      } else if (currentDiscountPercent > 0) {
        setDiscountMode('percent');
        setPercentVal(currentDiscountPercent);
        setAmountVal(toMajor(currentDiscountMinor));
      } else {
        setDiscountMode('amount');
        setAmountVal(toMajor(currentDiscountMinor));
        const computedPercent = subTotalMinor > 0 ? (currentDiscountMinor / subTotalMinor) * 100 : 0;
        setPercentVal(Math.round(computedPercent * 10) / 10);
      }
    }
  }, [isOpen, initialScope, selectedItem, currentDiscountMinor, currentDiscountPercent, subTotalMinor]);

  if (!isOpen) return null;

  const targetSubTotalMinor = scope === 'line' && selectedItem 
    ? (selectedItem.qty * selectedItem.rateMinor)
    : subTotalMinor;

  const targetSubTotalMajor = toMajor(targetSubTotalMinor);

  // Compute calculated discount and final total
  let calculatedDiscountMinor = 0;
  if (discountMode === 'percent') {
    calculatedDiscountMinor = Math.round(targetSubTotalMinor * (percentVal / 100));
  } else {
    calculatedDiscountMinor = toMinor(amountVal);
  }
  calculatedDiscountMinor = Math.min(targetSubTotalMinor, Math.max(0, calculatedDiscountMinor));

  const finalTotalMinor = Math.max(0, targetSubTotalMinor - calculatedDiscountMinor);
  const effectivePercentNum = targetSubTotalMinor > 0
    ? (calculatedDiscountMinor / targetSubTotalMinor) * 100
    : 0;
  const effectivePercent = effectivePercentNum.toFixed(1);
  const exceedsAuthorizedLimit = effectivePercentNum > maxDiscountPercent + 0.01;

  // Automated Discount Suggestions
  const automatedSuggestions = [
    {
      id: 'vol_10k',
      title: label('Mega Basket Offer (Orders > 10,000)', 'بڑی خریداری کی پیشکش (10,000 سے زیادہ)'),
      rulePercent: 10,
      minSpend: 10000,
      active: targetSubTotalMajor >= 10000,
      desc: label('Automatic 10% discount for orders reaching Rs 10,000+', 'Rs 10,000 یا زیادہ پر 10% خودکار رعایت'),
    },
    {
      id: 'vol_5k',
      title: label('High Value Basket (Orders > 5,000)', 'زیادہ مالیت کی پیشکش (5,000 سے زیادہ)'),
      rulePercent: 5,
      minSpend: 5000,
      active: targetSubTotalMajor >= 5000 && targetSubTotalMajor < 10000,
      desc: label('Automatic 5% discount for orders reaching Rs 5,000+', 'Rs 5,000 یا زیادہ پر 5% خودکار رعایت'),
    },
    {
      id: 'tier_wholesale',
      title: label('Wholesale Tier Discount', 'تھوک قیمت پر رعایت'),
      rulePercent: 8,
      minSpend: 0,
      active: customerTier === 'Wholesale' || customerTier === 'Tier 1',
      desc: label('Automatic 8% trade pricing discount', 'تھوک پر 8% خودکار رعایت'),
    },
    {
      id: 'tier_vip',
      title: label('VIP Regular Customer', 'خصوصی مستقل کسٹمر'),
      rulePercent: 5,
      minSpend: 0,
      active: customerTier === 'VIP' || customerTier === 'Gold',
      desc: label('Automatic 5% loyalty privilege discount', 'مستقل کسٹمر کے لیے 5% خودکار رعایت'),
    },
  ];

  const activeAutomation = automatedSuggestions.find((s) => s.active);

  const handleApply = () => {
    if (targetSubTotalMinor <= 0) {
      showToast(copy("Add items before applying a discount", "رعایت لگانے سے پہلے اشیا شامل کریں۔"), 'info');
      return;
    }
    if (exceedsAuthorizedLimit) {
      showToast(copy(`Discount exceeds your authorized limit (${maxDiscountPercent}% max).`, `رعایت آپ کی مجاز حد (${maxDiscountPercent}%) سے زیادہ ہے۔`), 'error');
      return;
    }
    if (scope === 'line' && selectedItem) {
      onApplyLineDiscount(selectedItem.productId, calculatedDiscountMinor);
      soundPack.play('tileClick');
      showToast(copy(`Item discount of Rs ${toMajor(calculatedDiscountMinor)} applied to ${selectedItem.description}`, `${selectedItem.description} پر Rs ${toMajor(calculatedDiscountMinor)} کی رعایت لاگو ہوئی۔`), 'success');
    } else {
      if (discountMode === 'percent') {
        onApplyInvoiceDiscountPercent(Math.min(maxDiscountPercent, Math.max(0, percentVal)));
      } else {
        onApplyInvoiceDiscountAmount(calculatedDiscountMinor);
      }
      soundPack.play('tileClick');
      showToast(copy(`Invoice discount of Rs ${toMajor(calculatedDiscountMinor)} (${effectivePercent}%) applied`, `انوائس پر Rs ${toMajor(calculatedDiscountMinor)} (${effectivePercent}%) کی رعایت لاگو ہوئی۔`), 'success');
    }
    onClose();
  };

  const handleReset = () => {
    if (scope === 'line' && selectedItem) {
      onApplyLineDiscount(selectedItem.productId, 0);
    } else {
      onApplyInvoiceDiscountAmount(0);
    }
    setPercentVal(0);
    setAmountVal(0);
    soundPack.play('tileClick');
    showToast(copy("Discount cleared", "رعایت ہٹا دی گئی۔"), 'info');
    onClose();
  };

  return createPortal(
    <div dir={dir}
      className="fixed inset-0 z-[9920] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-3 sm:p-4 overflow-hidden"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-white/20 w-full max-w-lg max-h-[calc(100vh-28px)] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-700 to-indigo-800 text-white px-5 py-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-white/10 rounded-lg">
              <Percent className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">{label("Discount & Promotions Manager", "رعایت اور پیشکشوں کا انتظام")}</h2>
              <p className="text-xs text-blue-100">{label("Apply percentage, fixed cash off, or automated basket rules", "فیصد، مقررہ رقم یا خودکار اصول کے مطابق رعایت لگائیں")}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={copy("Close", "بند کریں")}
            className="text-white/80 hover:text-white hover:bg-white/10 rounded-lg p-1 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scope Selector: Invoice vs Selected Item */}
        <div className="px-5 pt-4">
          {exceedsAuthorizedLimit && (
            <div className="mb-3 px-3 py-2 rounded-lg bg-rose-50 border border-rose-300 text-rose-700 text-xs font-bold flex items-center justify-between">
              <span>{label('Exceeds your authorized discount limit:', 'آپ کی مجاز رعایت کی حد سے زیادہ:')} <PosValue>{maxDiscountPercent}%</PosValue></span>
              <span className="font-mono">{effectivePercent}%</span>
            </div>
          )}
          <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setScope('invoice')}
              className={`flex-1 py-1.5 text-xs font-bold rounded-md transition ${
                scope === 'invoice'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label("Whole Invoice (Subtotal: Rs", "پوری انوائس (ذیلی کل:")} {formatMoney(subTotalMinor)})
            </button>
            <button
              type="button"
              disabled={!selectedItem}
              onClick={() => setScope('line')}
              className={`flex-1 py-1.5 text-xs font-bold rounded-md transition ${
                scope === 'line'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 disabled:opacity-40'
              }`}
            >
              {label("Selected Item", "منتخب آئٹم")} {selectedItem ? `(${selectedItem.description.slice(0, 14)}...)` : '(None)'}
            </button>
          </div>
        </div>

        {/* Automated rule trigger banner if eligible */}
        {activeAutomation && (
          <div className="mx-5 mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-center justify-between gap-2 text-xs">
            <div className="flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-amber-900 block">{activeAutomation.title}</span>
                <span className="text-amber-700 text-[11px]">{activeAutomation.desc}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setDiscountMode('percent');
                setPercentVal(activeAutomation.rulePercent);
                soundPack.play('tileClick');
                showToast(copy(`Applied ${activeAutomation.rulePercent}% automated discount`, `${activeAutomation.rulePercent}% خودکار رعایت لاگو ہوئی۔`), 'success');
              }}
              className="px-2.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded shadow-xs text-xs whitespace-nowrap"
            >
              {label("Apply", "لاگو کریں")} {activeAutomation.rulePercent}%
            </button>
          </div>
        )}

        <div className="p-4 sm:p-5 space-y-3 flex-1 min-h-0 overflow-y-auto">
          {/* Mode Switch: Percentage (%) vs Amount (PKR) */}
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wide">
              {label("Discount Calculation Type", "رعایت کا طریقہ")}
            </label>
            <div className="inline-flex rounded-md border border-slate-300 p-0.5 bg-slate-50 text-xs">
              <button
                type="button"
                onClick={() => setDiscountMode('percent')}
                className={`flex items-center gap-1 px-3 py-1 rounded font-bold transition ${
                  discountMode === 'percent'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Percent className="w-3.5 h-3.5" />
                {label("Percentage (%)", "فیصدی رعایت (%)")}
              </button>
              <button
                type="button"
                onClick={() => setDiscountMode('amount')}
                className={`flex items-center gap-1 px-3 py-1 rounded font-bold transition ${
                  discountMode === 'amount'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <DollarSign className="w-3.5 h-3.5" />
                {label("Fixed (PKR)", "مقررہ رقم (PKR)")}
              </button>
            </div>
          </div>

          {/* Controls for Percentage Mode */}
          {discountMode === 'percent' ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <input
                  dir="ltr"
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={percentVal}
                  onChange={(e) => setPercentVal(Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)))}
                  className="flex-1 text-2xl font-mono font-bold px-3 py-2 border-2 border-blue-400 rounded-lg text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-center"
                />
                <span className="text-xl font-bold text-slate-500">{label("% OFF", "% رعایت")}</span>
              </div>

              {/* Quick % Pills */}
              <div>
                <span className="text-[11px] font-semibold text-slate-500 block mb-1.5">{label("Quick Presets:", "فوری شرحیں:")}</span>
                <div className="grid grid-cols-6 gap-1.5">
                  {[0, 3, 5, 10, 15, 20].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setPercentVal(pct)}
                      className={`py-1.5 text-xs font-bold rounded border transition ${
                        percentVal === pct
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* Controls for Amount Mode */
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold text-slate-600">PKR</span>
                <input
                  dir="ltr"
                  type="number"
                  min="0"
                  max={targetSubTotalMajor}
                  step="10"
                  value={amountVal}
                  onChange={(e) => setAmountVal(Math.max(0, parseFloat(e.target.value) || 0))}
                  className="flex-1 text-2xl font-mono font-bold px-3 py-2 border-2 border-blue-400 rounded-lg text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-center"
                />
              </div>

              {/* Quick Amount Pills */}
              <div>
                <span className="text-[11px] font-semibold text-slate-500 block mb-1.5">{label("Quick Cash Off:", "فوری نقد رعایت:")}</span>
                <div className="grid grid-cols-5 gap-1.5">
                  {[50, 100, 200, 500, 1000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      disabled={amt > targetSubTotalMajor}
                      onClick={() => setAmountVal(amt)}
                      className={`py-1.5 text-xs font-bold rounded border transition ${
                        amountVal === amt
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100 disabled:opacity-40'
                      }`}
                    >
                      Rs {amt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Live Financial Breakdown Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1.5 text-xs font-semibold">
            <div className="flex justify-between text-slate-600">
              <span>{label("Target Amount:", "رعایت سے پہلے کی رقم:")}</span>
              <span className="font-mono text-slate-900">Rs {formatMoney(targetSubTotalMinor)}</span>
            </div>
            <div className="flex justify-between text-emerald-700 font-bold">
              <span>{label("Discount", "رعایت")} (<PosValue>{effectivePercent}%</PosValue>):</span>
              <span className="font-mono">- Rs {formatMoney(calculatedDiscountMinor)}</span>
            </div>
            <div className="border-t border-slate-200 pt-1.5 flex justify-between text-sm font-extrabold text-blue-900">
              <span>{label("Payable After Discount:", "رعایت کے بعد قابلِ ادائیگی:")}</span>
              <span className="font-mono text-base">Rs {formatMoney(finalTotalMinor)}</span>
            </div>
          </div>

          {/* Reason / Notes */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              {label("Audit Reason / Note (Optional)", "رعایت کی وجہ یا نوٹ (اختیاری)")}
            </label>
            <input
              dir="auto"
              type="text"
              value={discountReason}
              onChange={(e) => setDiscountReason(e.target.value)}
              placeholder={copy("e.g. Loyalty customer, bulk purchase, damaged box", "مثلاً مستقل کسٹمر، زیادہ خریداری یا خراب ڈبہ")}
              className="w-full text-xs px-3 py-1.5 border border-slate-300 rounded focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="bg-slate-100 px-5 py-3 border-t border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded transition"
          >
            {label("Clear Discount", "رعایت ہٹائیں")}
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 bg-white border border-slate-300 text-slate-700 text-xs font-bold rounded hover:bg-slate-50 transition"
            >
              {label("Cancel", "منسوخ کریں")}
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="px-5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded shadow-xs flex items-center gap-1.5 transition"
            >
              <Check className="w-4 h-4" />
              {label("Apply Discount", "رعایت لاگو کریں")}
            </button>
          </div>
        </div>

      </div>
    </div>,
    document.body
  );
};
