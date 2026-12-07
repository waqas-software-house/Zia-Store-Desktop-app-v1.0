import { PosValue, usePosLocale } from '../posLocale';
// src/features/pos/components/ShortcutCheatSheetModal.tsx — Keyboard Shortcuts Cheat Sheet
import React from 'react';
import { X, Keyboard, Sparkles } from 'lucide-react';

interface ShortcutCheatSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShortcutCheatSheetModal: React.FC<ShortcutCheatSheetModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { copy, label, dir, ur } = usePosLocale();
  if (!isOpen) return null;

  const shortcuts = [
    { key: 'F1', desc: 'New Invoice', descUr: 'نیا بل شروع کریں', tag: 'Billing' },
    { key: 'F2', desc: 'Return Sale', descUr: 'فروخت واپسی', tag: 'Billing' },
    { key: 'F3', desc: 'Search Products / Catalog', descUr: 'سامان تلاش کریں', tag: 'Search' },
    { key: 'F4', desc: 'Toggle Retail / Wholesale', descUr: 'ریٹیل / ہول سیل ریٹ', tag: 'Pricing' },
    { key: 'F7', desc: 'Print Thermal Receipt', descUr: 'رسید پرنٹ کریں', tag: 'Print' },
    { key: 'F8', desc: 'Hold / Park Invoice', descUr: 'بل ہولڈ کریں', tag: 'Billing' },
    { key: 'F9', desc: 'Discount (Line / Header)', descUr: 'رعایت / ڈسکاؤنٹ', tag: 'Pricing' },
    { key: 'F10', desc: 'Pay (Jump to Cash Received)', descUr: 'ادائیگی / وصولی پر جائیں', tag: 'Payment' },
    { key: 'F12', desc: 'Credit Sale (Customer Ledger)', descUr: 'ادھار کھاتہ سیل', tag: 'Payment' },
    { key: 'Enter', desc: 'Add Item / Finish Sale', descUr: 'آئٹم شامل کریں یا بل مکمل کریں', tag: 'General' },
    { key: 'Esc', desc: 'Focus Barcode Bar', descUr: 'بارکوڈ فیلڈ پر واپس جائیں', tag: 'General' },
    { key: 'Ctrl + K', desc: 'Global Spotlight Search', descUr: 'مرکزی کمانڈ تلاش', tag: 'Search' },
    { key: 'Ctrl + Z', desc: 'Undo Last Cart Removal', descUr: 'آخری ڈیلیٹ واپس لائیں', tag: 'Safety' },
    { key: '?', desc: 'Show this Cheat Sheet', descUr: 'یہ شارٹ کٹ گائیڈ کھولیں', tag: 'Help' },
  ];

  return (
    <div dir={dir}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 select-none animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
              <Keyboard className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="text-base font-extrabold flex items-center gap-2">
                {label("POS Keyboard Shortcuts", "پوائنٹ آف سیل کی شارٹ کٹ کلیدیں")}
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400 text-slate-950">
                  {label("Ultra Fast", "فوری رسائی")}
                </span>
              </h3>
              <p className="text-xs text-blue-100 font-medium">
                {label("Complete transactions in seconds without touching the mouse", "ماؤس کے بغیر چند سیکنڈ میں لین دین مکمل کریں")}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={copy("Close", "بند کریں")}
            className="p-1.5 hover:bg-white/20 rounded-lg transition text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Table */}
        <div className="p-6 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {shortcuts.map((s, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 hover:border-blue-400 transition shadow-2xs"
              >
                <div className="flex flex-col min-w-0 pe-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white break-words">
                    {label(s.desc, s.descUr)}
                  </span>
                </div>
                <div className="shrink-0 flex items-center gap-1.5">
                  <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                    {label(s.tag, ({ Billing: 'بلنگ', Search: 'تلاش', Pricing: 'قیمت', Print: 'پرنٹ', Payment: 'ادائیگی', General: 'عمومی', Safety: 'حفاظت', Help: 'مدد' } as Record<string, string>)[s.tag])}
                  </span>
                  <kbd dir="ltr" className="px-2.5 py-1 bg-white dark:bg-slate-950 font-mono font-black text-xs text-blue-700 dark:text-blue-400 border border-slate-300 dark:border-slate-600 rounded-lg shadow-2xs min-w-[36px] text-center">
                    {s.key}
                  </kbd>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 flex items-center gap-2.5 text-xs text-blue-900 dark:text-blue-200 font-medium">
            <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              {label("Tip: Press", "مشورہ:")} <kbd dir="ltr" className="font-bold font-mono px-1 bg-white dark:bg-slate-800 border rounded">?</kbd> {label("anytime on the POS screen to quickly toggle this cheat sheet.", "کسی بھی وقت دبائیں تاکہ یہ رہنما کھلے یا بند ہو۔")}
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-lg shadow-sm transition"
          >
            {label("Close Guide (Esc)", "رہنما بند کریں (Esc)")}
          </button>
        </div>
      </div>
    </div>
  );
};
