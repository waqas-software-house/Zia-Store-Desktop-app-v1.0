// src/features/pos/components/HoldInvoicesModal.tsx
import { PosValue, usePosLocale } from '../posLocale';
import React from 'react';
import { X, Play, Trash2, Clock, ShoppingCart } from 'lucide-react';
import { usePosStore } from '../posStore';
import { formatMoney } from '../../../../shared/money';

interface HoldInvoicesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HoldInvoicesModal: React.FC<HoldInvoicesModalProps> = ({ isOpen, onClose }) => {
  const { copy, label, dir, ur } = usePosLocale();
  const { heldInvoices, resumeInvoice, deleteHeldInvoice } = usePosStore();

  if (!isOpen) return null;

  return (
    <div dir={dir} className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 select-none animate-in fade-in duration-150">
      <div className="bg-white dark:bg-[#0F172A] rounded-2xl shadow-elevated max-w-xl w-full overflow-hidden border border-slate-200/90 dark:border-slate-800 flex flex-col">
        <div className="bg-gradient-to-r from-teal-800 to-emerald-800 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-teal-300" />
            <h3 className="text-base font-extrabold">{label("Held / Parked Invoices", "روکی گئی انوائسز")}</h3>
          </div>
          <button onClick={onClose} aria-label={copy("Close", "بند کریں")} className="p-1.5 hover:bg-white/20 rounded-lg transition text-teal-100 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 max-h-[420px] overflow-y-auto">
          {heldInvoices.length === 0 ? (
            <div className="text-center py-12 text-slate-400 dark:text-slate-500">
              <ShoppingCart className="w-12 h-12 mx-auto mb-2 opacity-40" />
              <p className="text-sm font-semibold">{label("No held invoices currently parked.", "کوئی انوائس روکی نہیں گئی۔")}</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">{label("Press", "بلنگ اسکرین پر")} <kbd dir="ltr" className="font-mono font-bold bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-[10px]">F8</kbd> {label("on the billing screen to hold an invoice.", "دبائیں تاکہ انوائس روک دی جائے۔")}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {heldInvoices.map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 rounded-xl hover:border-teal-400 dark:hover:border-teal-500/50 transition shadow-2xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white text-sm">{label("Invoice #", "انوائس نمبر")}{inv.invoiceNo}</span>
                      <span className="text-[11px] bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 px-2 py-0.5 rounded-full font-bold">
                        {inv.customerName}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {inv.totalQty} {label("items • Held at", "آئٹمز • روکنے کا وقت:")} {inv.heldAt}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-mono font-black text-emerald-700 dark:text-emerald-400 text-sm">
                      {formatMoney(inv.grandTotalMinor)} PKR
                    </span>
                    <button
                      onClick={() => {
                        resumeInvoice(inv.id);
                        onClose();
                      }}
                      className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-2xs transition active:scale-95"
                      title={copy("Resume this invoice", "اس انوائس کو بحال کریں")}
                    >
                      <Play className="w-3.5 h-3.5" /> {label("Resume", "بحال کریں")}
                    </button>
                    <button
                      onClick={() => deleteHeldInvoice(inv.id)}
                      className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition"
                      title={copy("Delete", "حذف کریں")}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-slate-50 dark:bg-slate-900/80 px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl transition"
          >
            {label("Close", "بند کریں")}
          </button>
        </div>
      </div>
    </div>
  );
};
