// src/features/pos/components/CustomerSalesInfoModal.tsx — Live SQLite Customer Profile, Credit & Loyalty
import { PosValue, invoiceStatusUrdu, usePosLocale } from '../posLocale';
import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Award,
  History,
  TrendingUp,
  CreditCard,
  RefreshCw,
} from 'lucide-react';
import { usePosStore } from '../posStore';
import { formatMoney, toMajor } from '../../../../shared/money';
import { appApi } from '../../../shared/api';
import type { Customer, Invoice } from '../../../../shared/types';

interface CustomerSalesInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CustomerSalesInfoModal: React.FC<CustomerSalesInfoModalProps> = ({ isOpen, onClose }) => {
  const { copy, label, dir, ur } = usePosLocale();
  const { tabs, activeTabId } = usePosStore();
  const currentTab = tabs.find((t) => t.id === activeTabId) || tabs[0];
  const { customerName, customerId, taxStatus } = currentTab;

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [customerInvoices, setCustomerInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    Promise.all([
      appApi.customers.getAll().catch(() => ({ ok: false, data: [] as Customer[] })),
      appApi.invoices.getRecent().catch(() => ({ ok: false, data: [] as Invoice[] })),
    ])
      .then(([cRes, iRes]) => {
        if (cRes.ok && Array.isArray(cRes.data)) {
          const found = cRes.data.find((c) => c.id === customerId) || null;
          setCustomer(found);
        }
        if (iRes.ok && Array.isArray(iRes.data)) {
          const matching = iRes.data.filter(
            (inv) =>
              inv.customerId === customerId ||
              (inv.customerName || '').toLowerCase() === customerName.toLowerCase()
          );
          setCustomerInvoices(matching);
        }
      })
      .finally(() => setLoading(false));
  }, [isOpen, customerId, customerName]);

  const stats = useMemo(() => {
    const valid = customerInvoices.filter((i) => i.status !== 'void');
    const totalSpentMinor = valid.reduce((s, i) => s + (i.grandTotalMinor || 0), 0);
    const loyaltyPoints = Math.floor(toMajor(totalSpentMinor) / 100);
    const tier =
      loyaltyPoints >= 1000
        ? 'Platinum'
        : loyaltyPoints >= 400
        ? 'Gold'
        : loyaltyPoints >= 100
        ? 'Silver'
        : 'Standard';

    const itemMap = new Map<string, { name: string; qty: number; totalSpendMinor: number }>();
    for (const inv of valid) {
      for (const item of inv.items || []) {
        const key = item.description || String(item.productId);
        const prev = itemMap.get(key) || { name: key, qty: 0, totalSpendMinor: 0 };
        prev.qty += item.qty;
        prev.totalSpendMinor += item.lineTotalMinor;
        itemMap.set(key, prev);
      }
    }
    const mostBought = Array.from(itemMap.values())
      .sort((a, b) => b.totalSpendMinor - a.totalSpendMinor)
      .slice(0, 5);

    return { totalSpentMinor, loyaltyPoints, tier, mostBought };
  }, [customerInvoices]);

  if (!isOpen) return null;

  const creditLimitMinor = customer?.creditLimitMinor || 0;
  const currentBalanceMinor = customer?.currentBalanceMinor || 0;
  const availableCreditMinor = Math.max(0, creditLimitMinor - currentBalanceMinor);
  const creditUsagePercent =
    creditLimitMinor > 0 ? Math.min(100, Math.round((currentBalanceMinor / creditLimitMinor) * 100)) : 0;

  return (
    <div dir={dir} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200 dark:border-slate-700 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-[#00695C] px-6 py-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center font-black text-base border border-white/30 text-white">
              {(customerName || 'C').charAt(0).toUpperCase()}
            </div>
            <div>
              <h3 className="text-base font-extrabold flex items-center gap-2 flex-wrap">
                <span>{customerId === 1 || !customerName ? label(customerName || 'CASH SALE', 'نقد فروخت') : <bdi>{customerName}</bdi>}</span>
                <span className="text-[11px] px-2 py-0.5 rounded-full font-bold uppercase bg-white/20 text-white">
                  {(customer?.taxStatus || taxStatus) === 'Filer' ? label('Filer', 'فائلر') : label('Non-Filer', 'نان فائلر')}
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded-full font-bold bg-amber-400 text-slate-950 flex items-center gap-1">
                  <Award className="w-3 h-3" />
                  {label(stats.tier, ({ Platinum: 'پلاٹینم', Gold: 'طلائی', Silver: 'چاندی', Standard: 'معیاری' } as Record<string, string>)[stats.tier] ?? stats.tier)} · <PosValue>{stats.loyaltyPoints}</PosValue> {label("pts", "پوائنٹس")}
                </span>
              </h3>
              <p className="text-xs text-teal-100 mt-0.5">
                {label("ID:", "شناختی نمبر:")} <PosValue>#{customerId}</PosValue>
                {customer?.phone ? <> · {label('Phone:', 'فون:')} <PosValue>{customer.phone}</PosValue></> : ''}
                {customer?.cnicNo ? <> · {label('CNIC:', 'شناختی کارڈ:')} <PosValue>{customer.cnicNo}</PosValue></> : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-white/20 rounded-full transition text-teal-100 hover:text-white cursor-pointer"
            aria-label={copy("Close customer info", "کسٹمر کی معلومات بند کریں")}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
              <RefreshCw className="w-4 h-4 animate-spin" /> {label("Loading live customer records...", "کسٹمر کا تازہ ریکارڈ لوڈ ہو رہا ہے…")}
            </div>
          ) : (
            <>
              {/* Credit & Balance Overview */}
              <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl p-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-[#00695C] dark:text-emerald-400" />
                    {label("Credit Limit & Udhar Balance", "ادھار کی حد اور بقایا")}
                  </span>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300 font-mono">
                    {creditLimitMinor > 0 ? <><PosValue>{creditUsagePercent}%</PosValue> {label('Used', 'استعمال ہو چکا ہے')}</> : label('Walk-in / No Credit Limit', 'نقد کسٹمر / ادھار کی حد نہیں')}
                  </span>
                </div>

                {creditLimitMinor > 0 && (
                  <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden mb-3">
                    <div
                      className={`h-full rounded-full transition-all ${
                        creditUsagePercent > 80
                          ? 'bg-red-500'
                          : creditUsagePercent > 50
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${creditUsagePercent}%` }}
                    />
                  </div>
                )}

                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div className="bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                    <span className="text-[11px] text-slate-500 block">{label("Credit Limit", "ادھار کی حد")}</span>
                    <span dir="ltr" className="font-mono font-extrabold text-slate-900 dark:text-white text-sm">
                      Rs {formatMoney(creditLimitMinor)}
                    </span>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                    <span className="text-[11px] text-slate-500 block">{label("Current Balance Due", "موجودہ بقایا")}</span>
                    <span dir="ltr" className="font-mono font-extrabold text-rose-600 dark:text-rose-400 text-sm">
                      Rs {formatMoney(currentBalanceMinor)}
                    </span>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                    <span className="text-[11px] text-slate-500 block">{label("Lifetime Spend", "اب تک کی کل خریداری")}</span>
                    <span dir="ltr" className="font-mono font-extrabold text-emerald-700 dark:text-emerald-400 text-sm">
                      Rs {formatMoney(stats.totalSpentMinor)}
                    </span>
                  </div>
                </div>
                {creditLimitMinor > 0 && (
                  <div className="mt-2 text-xs text-slate-600 dark:text-slate-300 font-mono">
                    {label("Available Credit:", "دستیاب ادھار:")} <strong>Rs {formatMoney(availableCreditMinor)}</strong>
                  </div>
                )}
              </div>

              {/* Recent Invoices (Live SQLite) */}
              <div>
                <h4 className="text-xs font-extrabold text-slate-800 dark:text-white uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <History className="w-4 h-4 text-blue-600" />
                  <span>{label("Recent Invoices (", "حالیہ انوائسز (")}{customerInvoices.length})</span>
                </h4>
                <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                  {customerInvoices.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-500">
                      {label("No past invoices recorded for this customer yet.", "اس کسٹمر کی کوئی سابقہ انوائس نہیں ہے۔")}
                    </div>
                  ) : (
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                        <tr>
                          <th className="py-2 px-3 text-start">{label("Invoice #", "انوائس نمبر")}</th>
                          <th className="py-2 px-3 text-start">{label("Date", "تاریخ")}</th>
                          <th className="py-2 px-3 text-end">{label("Amount", "رقم")}</th>
                          <th className="py-2 px-3 text-center">{label("Status", "حیثیت")}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {customerInvoices.slice(0, 8).map((inv) => (
                          <tr key={inv.id || inv.invoiceNo}>
                            <td dir="ltr" className="py-2 px-3 font-mono font-bold text-blue-700 dark:text-blue-400">
                              #{inv.invoiceNo}
                            </td>
                            <td className="py-2 px-3 text-slate-600 dark:text-slate-300">
                              {inv.date ? new Date(inv.date).toLocaleDateString() : '—'}
                            </td>
                            <td dir="ltr" className="py-2 px-3 text-end font-mono font-bold text-slate-900 dark:text-white">
                              Rs {formatMoney(inv.grandTotalMinor)}
                            </td>
                            <td className="py-2 px-3 text-center uppercase font-bold text-[11px]">
                              {label(inv.status, invoiceStatusUrdu[inv.status] ?? inv.status)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

              {/* Most Bought Items (Live) */}
              {stats.mostBought.length > 0 && (
                <div>
                  <h4 className="text-xs font-extrabold text-slate-800 dark:text-white uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-emerald-600" />
                    <span>{label("Top Purchased Products", "سب سے زیادہ خریدی گئی مصنوعات")}</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {stats.mostBought.map((item) => (
                      <div
                        key={item.name}
                        className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-white truncate">{item.name}</div>
                          <div className="text-slate-500 font-mono">{label("Qty:", "مقدار:")} {item.qty}</div>
                        </div>
                        <span dir="ltr" className="font-mono font-bold text-emerald-700 dark:text-emerald-400 shrink-0 ms-2">
                          Rs {formatMoney(item.totalSpendMinor)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-200 dark:border-slate-700 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 dark:bg-slate-700 text-white text-xs font-bold rounded-lg hover:bg-slate-800 transition cursor-pointer"
          >
            {label("Close", "بند کریں")}
          </button>
        </div>
      </div>
    </div>
  );
};
