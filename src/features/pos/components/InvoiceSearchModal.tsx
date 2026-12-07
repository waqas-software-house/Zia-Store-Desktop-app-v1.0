// src/features/pos/components/InvoiceSearchModal.tsx — Real SQLite Invoice Search & History
import { PosValue, invoiceStatusUrdu, paymentMethodUrdu, usePosLocale } from '../posLocale';
import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  X,
  Printer,
  RotateCcw,
  Calendar,
  Share2,
  RefreshCw,
} from 'lucide-react';
import { formatMoney, toMajor } from '../../../../shared/money';
import { useToast } from '../../../shared/ui/Toast';
import { posAutomation } from '../../../shared/lib/posAutomation';
import { soundPack } from '../../../shared/lib/soundPack';
import { appApi } from '../../../shared/api';
import type { Invoice } from '../../../../shared/types';

interface InvoiceSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectForReturn?: (invoiceNo: number) => void;
}

export const InvoiceSearchModal: React.FC<InvoiceSearchModalProps> = ({
  isOpen,
  onClose,
  onSelectForReturn,
}) => {
  const { copy, label, dir, ur } = usePosLocale();
  const { showToast } = useToast();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'credit' | 'returned' | 'void'>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const loadInvoices = async () => {
    setLoading(true);
    try {
      const res = await appApi.invoices.getRecent();
      if (res.ok && Array.isArray(res.data)) {
        setInvoices(res.data);
      } else {
        setInvoices([]);
      }
    } catch {
      showToast(copy("Failed to load invoices from database", "ڈیٹابیس سے انوائسز نہیں مل سکیں۔"), 'error');
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      loadInvoices();
    }
  }, [isOpen]);

  const filtered = useMemo(() => {
    return invoices.filter((inv) => {
      const invDateStr = (inv.date || (inv as any).createdAt || '').split('T')[0];
      if (fromDate && invDateStr && invDateStr < fromDate) return false;
      if (toDate && invDateStr && invDateStr > toDate) return false;

      if (statusFilter === 'credit') {
        const isCredit = inv.paymentType === 'credit' || (inv.balanceMinor || 0) > 0;
        if (!isCredit) return false;
      } else if (statusFilter !== 'all' && inv.status !== statusFilter) {
        return false;
      }

      if (!query.trim()) return true;
      const q = query.toLowerCase();
      const itemsText = (inv.items || []).map((i) => i.description).join(' ').toLowerCase();
      return (
        String(inv.invoiceNo).includes(q) ||
        (inv.customerName || 'CASH SALE').toLowerCase().includes(q) ||
        itemsText.includes(q) ||
        invDateStr.includes(q) ||
        (inv.paymentType || '').toLowerCase().includes(q)
      );
    });
  }, [invoices, query, statusFilter, fromDate, toDate]);

  if (!isOpen) return null;

  const handleReprint = async (inv: Invoice) => {
    try {
      const res = await posAutomation.printDirectThermal({
        invoiceNo: inv.invoiceNo,
        customerName: inv.customerName || 'CASH SALE',
        totalQty: inv.totalQty || 0,
        subTotalMinor: inv.subTotalMinor || inv.grandTotalMinor,
        discountMinor: inv.discountMinor || 0,
        taxMinor: inv.taxMinor || 0,
        grandTotalMinor: inv.grandTotalMinor,
        cashReceivedMinor: inv.cashReceivedMinor ?? inv.paidMinor ?? inv.grandTotalMinor,
        changeReturnedMinor: inv.changeReturnedMinor ?? 0,
        items: inv.items || [],
      });
      if (res.success) {
        soundPack.playScanSuccess();
        showToast(copy(`Reprinted Invoice #${inv.invoiceNo}`, `انوائس نمبر ${inv.invoiceNo} دوبارہ پرنٹ ہو گئی۔`), 'success');
      } else {
        showToast(res.error || copy("Thermal print failed", "تھرمل پرنٹ نہیں ہو سکا۔"), 'error');
      }
    } catch (err: any) {
      showToast(err?.message || copy("Print error", "پرنٹ کرنے میں خرابی ہوئی۔"), 'error');
    }
  };

  const handleWhatsAppShare = (inv: Invoice) => {
    const text = encodeURIComponent(
      `*Zia Store Malakand*\nInvoice #${inv.invoiceNo}\nCustomer: ${!inv.customerName || inv.customerName === 'CASH SALE' ? label('CASH SALE', 'نقد فروخت') : <bdi>{inv.customerName}</bdi>}\nTotal: Rs ${toMajor(inv.grandTotalMinor).toLocaleString()}\nBalance Due: Rs ${toMajor(inv.balanceMinor || 0).toLocaleString()}\nThank you for your business!`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  return (
    <div dir={dir} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl max-w-4xl w-full overflow-hidden border border-slate-200 dark:border-slate-700 flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="bg-slate-900 px-5 py-3.5 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <Search className="w-5 h-5 text-blue-400" />
            <div>
              <h3 className="text-base font-extrabold">{label("Invoice Search & History", "انوائس کی تلاش اور سابقہ ریکارڈ")}</h3>
              <p className="text-xs text-slate-300">
                {label("Search live SQLite invoices by number, customer, product, date range, or payment status", "انوائس نمبر، کسٹمر، پروڈکٹ، تاریخ یا ادائیگی کی حیثیت سے تلاش کریں")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadInvoices}
              className="p-1.5 hover:bg-white/15 rounded-lg transition text-slate-300 hover:text-white cursor-pointer"
              title={copy("Refresh invoices", "انوائسز تازہ کریں")}
              aria-label={copy("Refresh invoices", "انوائسز تازہ کریں")}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 hover:bg-white/15 rounded-lg transition text-slate-300 hover:text-white cursor-pointer"
              aria-label={copy("Close modal", "بند کریں")}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filters Bar */}
        <div className="p-3 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex-1 min-w-[200px] relative">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-2.5" />
            <input
              dir="auto"
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={copy("Search Invoice #, customer, product, payment...", "انوائس نمبر، کسٹمر، پروڈکٹ یا ادائیگی تلاش کریں…")}
              className="w-full h-9 ps-9 pe-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <input
              dir="ltr"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="h-9 px-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono"
              aria-label={copy("From date", "ابتدائی تاریخ")}
            />
            <span className="text-slate-400">{label("to", "تا")}</span>
            <input
              dir="ltr"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="h-9 px-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono"
              aria-label={copy("To date", "آخری تاریخ")}
            />
          </div>

          <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
            {(['all', 'completed', 'credit', 'returned', 'void'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded text-xs font-bold capitalize transition cursor-pointer ${
                  statusFilter === st
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {label(st, invoiceStatusUrdu[st] ?? st)}
              </button>
            ))}
          </div>
        </div>

        {/* Results Table */}
        <div className="flex-1 overflow-y-auto min-h-0">
          {loading ? (
            <div className="py-16 text-center text-xs text-slate-500">{label("Loading invoices...", "انوائسز لوڈ ہو رہی ہیں…")}</div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
              {label("No matching invoices found.", "کوئی مماثل انوائس نہیں ملی۔")}
            </div>
          ) : (
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">
                <tr>
                  <th className="py-2.5 px-3 text-start">{label("Invoice #", "انوائس نمبر")}</th>
                  <th className="py-2.5 px-3 text-start">{label("Date", "تاریخ")}</th>
                  <th className="py-2.5 px-3 text-start">{label("Customer", "کسٹمر")}</th>
                  <th className="py-2.5 px-3 text-start">{label("Payment", "ادائیگی")}</th>
                  <th className="py-2.5 px-3 text-end">{label("Total (PKR)", "کل رقم (PKR)")}</th>
                  <th className="py-2.5 px-3 text-center">{label("Status", "حیثیت")}</th>
                  <th className="py-2.5 px-3 text-end">{label("Actions", "اقدامات")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((inv) => {
                  const dateLabel = inv.date
                    ? new Date(inv.date).toLocaleString('en-PK', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : '—';
                  const isCredit = inv.paymentType === 'credit' || (inv.balanceMinor || 0) > 0;
                  return (
                    <tr
                      key={inv.id || inv.invoiceNo}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td dir="ltr" className="py-2.5 px-3 font-mono font-extrabold text-blue-700 dark:text-blue-400">
                        #{inv.invoiceNo}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        <PosValue>{dateLabel}</PosValue>
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                        {!inv.customerName || inv.customerName === 'CASH SALE' ? label('CASH SALE', 'نقد فروخت') : <bdi>{inv.customerName}</bdi>}
                      </td>
                      <td className="py-2.5 px-3 uppercase text-slate-600 dark:text-slate-300">
                        {label(inv.paymentType || 'cash', paymentMethodUrdu[inv.paymentType || 'cash'] ?? inv.paymentType)}
                      </td>
                      <td dir="ltr" className="py-2.5 px-3 text-end font-mono font-extrabold text-slate-900 dark:text-white">
                        Rs {formatMoney(inv.grandTotalMinor)}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                            inv.status === 'void' || inv.status === 'returned'
                              ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                              : isCredit
                              ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300'
                              : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          }`}
                        >
                          {isCredit && inv.status === 'completed' ? label('credit', invoiceStatusUrdu.credit) : label(inv.status, invoiceStatusUrdu[inv.status] ?? inv.status)}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-end">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleReprint(inv)}
                            className="p-1.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-blue-950/60 text-slate-700 dark:text-slate-200 cursor-pointer"
                            title={copy("Reprint Thermal Receipt", "تھرمل رسید دوبارہ پرنٹ کریں")}
                            aria-label={copy(`Reprint Invoice ${inv.invoiceNo}`, `انوائس ${inv.invoiceNo} دوبارہ پرنٹ کریں`)}
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleWhatsAppShare(inv)}
                            className="p-1.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-emerald-100 dark:hover:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 cursor-pointer"
                            title={copy("Share via WhatsApp", "واٹس ایپ پر بھیجیں")}
                            aria-label={copy(`Share Invoice ${inv.invoiceNo} on WhatsApp`, `انوائس ${inv.invoiceNo} واٹس ایپ پر بھیجیں`)}
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </button>
                          {onSelectForReturn && inv.status !== 'void' && (
                            <button
                              type="button"
                              onClick={() => onSelectForReturn(inv.invoiceNo)}
                              className="p-1.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-amber-100 dark:hover:bg-amber-950/60 text-amber-700 dark:text-amber-400 cursor-pointer"
                              title={copy("Return / Reverse Sale", "واپسی / فروخت منسوخ کریں")}
                              aria-label={copy(`Return Invoice ${inv.invoiceNo}`, `انوائس ${inv.invoiceNo} واپس کریں`)}
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-2.5 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 shrink-0">
          <span>
            {label("Showing", "دکھائی جا رہی ہیں")} <strong>{filtered.length}</strong> {label("of", "از")} <strong>{invoices.length}</strong> {label("invoices", "انوائسز")}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-900 dark:bg-slate-700 text-white font-bold rounded-lg hover:bg-slate-800 transition cursor-pointer"
          >
            {label("Close", "بند کریں")}
          </button>
        </div>
      </div>
    </div>
  );
};
