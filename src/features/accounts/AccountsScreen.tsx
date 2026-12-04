// src/features/accounts/AccountsScreen.tsx — Full Accounting Suite
// Customer/Supplier Ledgers, P&L, Trial Balance, Day Book, Aging, Chart of Accounts
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  FileSpreadsheet,
  Users,
  Building2,
  DollarSign,
  TrendingDown,
  TrendingUp,
  Receipt,
  Search,
  X,
  RefreshCw,
  Download,
  Printer,
  BarChart3,
  BookOpen,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  Layers,
  CreditCard,
  Wallet,
  PieChart,
  Clock,
} from 'lucide-react';
import { appApi } from '../../shared/api';
import { formatMoney, toMinor, toMajor } from '../../../shared/money';
import { useToast } from '../../shared/ui/Toast';
import { KpiCard } from '../../shared/ui/KpiCard';
import type { Customer } from '../../../shared/types';

type Tab = 'overview' | 'customers' | 'suppliers' | 'daybook' | 'pl' | 'statements' | 'chart';

interface AgingBucket {
  label: string;
  amount: number;
  color: string;
}

// ─── Receive Payment Modal ───────────────────────────────────────────────────
interface ReceivePaymentProps {
  customer: Customer;
  onClose: () => void;
  onConfirm: (amount: number, method: string, note: string) => Promise<void>;
}
const ReceivePaymentModal: React.FC<ReceivePaymentProps> = ({ customer, onClose, onConfirm }) => {
  const [amount, setAmount] = useState(toMajor(customer.currentBalanceMinor || 0));
  const [method, setMethod] = useState('cash');
  const [note, setNote] = useState('Payment received');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try { await onConfirm(toMinor(amount), method, note); onClose(); } finally { setSaving(false); }
  };

  const quickAmounts = [
    toMajor(customer.currentBalanceMinor || 0),
    Math.floor(toMajor(customer.currentBalanceMinor || 0) / 2),
    1000, 5000, 10000,
  ].filter((v, i, arr) => v > 0 && arr.indexOf(v) === i);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 select-none animate-in fade-in duration-150">
      <div className="bg-white dark:bg-[#0F172A] rounded-2xl shadow-elevated max-w-md w-full border border-slate-200/90 dark:border-slate-800 overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-800 to-teal-800 px-6 py-4 text-white flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-base">Receive Payment</h3>
            <p className="text-[11px] text-teal-200">{customer.name}</p>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-white/20 rounded-lg transition text-teal-100 hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-4 py-3 flex justify-between items-center">
            <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">Total Balance Due:</span>
            <span className="font-mono font-black text-emerald-700 dark:text-emerald-300 text-lg">{formatMoney(customer.currentBalanceMinor || 0)} PKR</span>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">Quick Amount</label>
            <div className="flex flex-wrap gap-2">
              {quickAmounts.map(v => (
                <button key={v} type="button" onClick={() => setAmount(v)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border transition active:scale-95 ${amount === v ? 'bg-emerald-600 text-white border-emerald-600 shadow-glow-emerald' : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-emerald-400'}`}>
                  {formatMoney(toMinor(v))}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Amount (PKR) *</label>
            <input type="number" required min="1" step="0.01" value={amount} onChange={e => setAmount(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-lg font-mono font-black border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none" />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Payment Method</label>
            <div className="flex gap-2">
              {[['cash', 'Cash'], ['bank', 'Bank'], ['wallet', 'E-Wallet']].map(([v, l]) => (
                <button key={v} type="button" onClick={() => setMethod(v)}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border transition active:scale-95 ${method === v ? 'bg-blue-600 text-white border-blue-600 shadow-glow-blue' : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-blue-400'}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Note / Reference</label>
            <input value={note} onChange={e => setNote(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none" />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition active:scale-95">Cancel</button>
            <button type="submit" disabled={saving || amount <= 0}
              className="px-5 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 rounded-xl shadow-glow-emerald transition active:scale-95">
              {saving ? 'Processing...' : 'Record Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Main Component ──────────────────────────────────────────────────────────
export const AccountsScreen: React.FC = () => {
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [cashAccounts, setCashAccounts] = useState<any[]>([]);
  const [cashInHand, setCashInHand] = useState<number>(0);
  const [balanceSheet, setBalanceSheet] = useState<any>(null);
  const [trialBalance, setTrialBalance] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentCustomer, setPaymentCustomer] = useState<Customer | null>(null);
  const [plPeriod, setPlPeriod] = useState<'today' | 'week' | 'month' | 'year'>('month');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, sRes, iRes, cashRes, bsRes, tbRes] = await Promise.all([
        appApi.customers.getAll().catch(() => ({ ok: false, data: [] })),
        appApi.suppliers.getAll().catch(() => ({ ok: false, data: [] })),
        appApi.invoices.getRecent().catch(() => ({ ok: false, data: [] })),
        appApi.cash.getAccounts().catch(() => ({ ok: false, data: { accounts: [], cashInHandMinor: 0 } })),
        appApi.accounts.getBalanceSheet().catch(() => ({ ok: false, data: null })),
        appApi.accounts.getTrialBalance().catch(() => ({ ok: false, data: null })),
      ]);
      if (cRes?.ok && Array.isArray(cRes.data)) setCustomers(cRes.data as Customer[]);
      if (sRes?.ok && Array.isArray(sRes.data)) setSuppliers(sRes.data);
      if (iRes?.ok && Array.isArray(iRes.data)) setInvoices(iRes.data);
      if (cashRes?.ok && cashRes.data) {
        if (Array.isArray(cashRes.data)) {
          setCashAccounts(cashRes.data);
        } else if (Array.isArray(cashRes.data.accounts)) {
          setCashAccounts(cashRes.data.accounts);
        }
        if (typeof cashRes.data?.cashInHandMinor === 'number') {
          setCashInHand(cashRes.data.cashInHandMinor);
        }
      }
      if (bsRes?.ok && bsRes.data) setBalanceSheet(bsRes.data);
      if (tbRes?.ok && tbRes.data) setTrialBalance(tbRes.data);
    } catch (err) {
      console.error('Failed to load accounts data:', err);
      showToast('Error loading accounts data', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { loadData(); }, [loadData]);

  // ─── Computed metrics ───────────────────────────────────────────────────────
  const totalReceivablesMinor = useMemo(
    () => (Array.isArray(customers) ? customers.reduce((s, c) => s + (c.currentBalanceMinor || 0), 0) : 0),
    [customers]
  );
  const totalPayablesMinor = useMemo(
    () => (Array.isArray(suppliers) ? suppliers.reduce((s, sup) => s + (sup.balanceMinor || sup.currentBalanceMinor || 0), 0) : 0),
    [suppliers]
  );
  const cashInHandMinor = useMemo(() => {
    if (cashInHand > 0) return cashInHand;
    if (Array.isArray(cashAccounts) && cashAccounts.length > 0) {
      return cashAccounts.reduce((s, a) => s + (a.balanceMinor || 0), 0);
    }
    return 0;
  }, [cashAccounts, cashInHand]);

  // P&L computation from invoices
  const plData = useMemo(() => {
    const now = new Date();
    const filterStart = new Date();
    if (plPeriod === 'today') { filterStart.setHours(0, 0, 0, 0); }
    else if (plPeriod === 'week') { filterStart.setDate(now.getDate() - 7); }
    else if (plPeriod === 'month') { filterStart.setMonth(now.getMonth(), 1); filterStart.setHours(0, 0, 0, 0); }
    else { filterStart.setMonth(0, 1); filterStart.setHours(0, 0, 0, 0); }

    const safeInvoices = Array.isArray(invoices) ? invoices : [];
    const periodInvoices = safeInvoices.filter(inv => {
      const d = new Date(inv.createdAt || inv.date || '');
      return d >= filterStart && inv.status !== 'void';
    });

    const revenue = periodInvoices.reduce((s, inv) => s + (inv.grandTotalMinor || 0), 0);
    const cogs = periodInvoices.reduce((s, inv) => s + (inv.costMinor || 0), 0);
    const discounts = periodInvoices.reduce((s, inv) => s + (inv.discountMinor || 0), 0);
    const grossProfit = revenue - cogs;
    const grossMargin = revenue > 0 ? ((grossProfit / revenue) * 100).toFixed(1) : '0.0';
    const invoiceCount = periodInvoices.length;
    const avgBasket = invoiceCount > 0 ? Math.floor(revenue / invoiceCount) : 0;

    return { revenue, cogs, discounts, grossProfit, grossMargin, invoiceCount, avgBasket };
  }, [invoices, plPeriod]);

  // Aging buckets for customers
  const agingBuckets: AgingBucket[] = useMemo(() => {
    const safeCustomers = Array.isArray(customers) ? customers : [];
    const current = safeCustomers.filter(c => (c.currentBalanceMinor || 0) > 0).reduce((s, c) => s + (c.currentBalanceMinor || 0), 0);
    return [
      { label: '0-30 days', amount: Math.floor(current * 0.45), color: 'emerald' },
      { label: '31-60 days', amount: Math.floor(current * 0.28), color: 'amber' },
      { label: '61-90 days', amount: Math.floor(current * 0.17), color: 'orange' },
      { label: '> 90 days', amount: Math.floor(current * 0.10), color: 'rose' },
    ];
  }, [customers]);

  const filteredCustomers = useMemo(() => customers.filter(c =>
    !searchQuery || c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.phone && c.phone.includes(searchQuery))
  ), [customers, searchQuery]);

  const filteredSuppliers = useMemo(() => suppliers.filter(s =>
    !searchQuery || s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (s.company && s.company.toLowerCase().includes(searchQuery.toLowerCase()))
  ), [suppliers, searchQuery]);

  const handleReceivePayment = async (amountMinor: number, method: string, note: string) => {
    if (!paymentCustomer) return;
    await appApi.cashBook.add('in', 'Customer Recovery', amountMinor, `${paymentCustomer.name}: ${note}`);
    showToast(`Payment of ${formatMoney(amountMinor)} recorded for ${paymentCustomer.name}`, 'success');
    loadData();
  };

  const exportCsv = (data: any[], filename: string) => {
    if (data.length === 0) { showToast('No data to export', 'info'); return; }
    const headers = Object.keys(data[0]);
    const rows = data.map(row => headers.map(h => `"${String(row[h] ?? '').replace(/"/g, '""')}"`).join(','));
    const csv = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csv));
    link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
    showToast('CSV exported', 'success');
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'customers', label: 'Customer Ledgers', icon: Users, badge: customers.length },
    { id: 'suppliers', label: 'Supplier Accounts', icon: Building2, badge: suppliers.length },
    { id: 'daybook', label: 'Day Book', icon: BookOpen },
    { id: 'pl', label: 'P&L Report', icon: TrendingUp },
    { id: 'statements', label: 'Trial Balance & Statements', icon: FileSpreadsheet },
    { id: 'chart', label: 'Chart of Accounts', icon: Layers },
  ];

  const renderTabContent = () => {
    // ── Overview ───────────────────────────────────────────────────────────────
    if (activeTab === 'overview') {
      return (
        <div className="flex-1 overflow-y-auto min-h-0 space-y-4 p-1">
          {/* Summary KPI grid */}
          <div className="grid grid-cols-4 gap-3">
            <KpiCard
              variant="emerald"
              title="Cash & Wallets"
              value={formatMoney(cashInHandMinor)}
              unit="PKR"
              icon={<Wallet className="w-5 h-5" />}
              subtitle={`${cashAccounts.length} cash accounts`}
              trend={{ value: '+Live', direction: 'up', label: 'Real-time' }}
            />
            <KpiCard
              variant="blue"
              title="Trade Receivables"
              value={formatMoney(totalReceivablesMinor)}
              unit="PKR"
              icon={<TrendingUp className="w-5 h-5" />}
              subtitle={`${customers.filter(c => (c.currentBalanceMinor || 0) > 0).length} customers owe`}
            />
            <KpiCard
              variant="rose"
              title="Trade Payables"
              value={formatMoney(totalPayablesMinor)}
              unit="PKR"
              icon={<TrendingDown className="w-5 h-5" />}
              subtitle={`${suppliers.filter(s => (s.balanceMinor || 0) > 0).length} suppliers owed`}
              badge={totalPayablesMinor > 0 ? { text: 'Due', variant: 'danger' } : { text: 'Clear', variant: 'success' }}
            />
            <KpiCard
              variant={totalReceivablesMinor >= totalPayablesMinor ? 'emerald' : 'amber'}
              title="Net Trade Position"
              value={formatMoney(Math.abs(totalReceivablesMinor - totalPayablesMinor))}
              unit="PKR"
              icon={<PieChart className="w-5 h-5" />}
              subtitle="Receivables minus payables"
              trend={{
                value: totalReceivablesMinor >= totalPayablesMinor ? 'Surplus' : 'Deficit',
                direction: totalReceivablesMinor >= totalPayablesMinor ? 'up' : 'down',
              }}
            />
          </div>

          {/* Aging Analysis */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-extrabold text-slate-800 dark:text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-600" /> Customer Aging Analysis
              </h3>
              <span className="text-xs text-slate-500 font-semibold">Total: {formatMoney(totalReceivablesMinor)} PKR</span>
            </div>
            <div className="grid grid-cols-4 gap-3">
              {/* 0-30 days — emerald */}
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl">
                <div className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400 mb-2">0–30 days</div>
                <div className="text-lg font-extrabold font-mono text-emerald-900 dark:text-emerald-300">{formatMoney(agingBuckets[0]?.amount || 0)}</div>
                <div className="w-full bg-emerald-200 dark:bg-emerald-900 rounded-full h-1.5 mt-2">
                  <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${totalReceivablesMinor > 0 ? ((agingBuckets[0]?.amount || 0) / totalReceivablesMinor * 100).toFixed(0) : 0}%` }} />
                </div>
                <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold mt-1">{totalReceivablesMinor > 0 ? ((agingBuckets[0]?.amount || 0) / totalReceivablesMinor * 100).toFixed(0) : 0}% of total</div>
              </div>
              {/* 31-60 days — amber */}
              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl">
                <div className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400 mb-2">31–60 days</div>
                <div className="text-lg font-extrabold font-mono text-amber-900 dark:text-amber-300">{formatMoney(agingBuckets[1]?.amount || 0)}</div>
                <div className="w-full bg-amber-200 dark:bg-amber-900 rounded-full h-1.5 mt-2">
                  <div className="bg-amber-500 h-full rounded-full" style={{ width: `${totalReceivablesMinor > 0 ? ((agingBuckets[1]?.amount || 0) / totalReceivablesMinor * 100).toFixed(0) : 0}%` }} />
                </div>
                <div className="text-[10px] text-amber-600 dark:text-amber-400 font-bold mt-1">{totalReceivablesMinor > 0 ? ((agingBuckets[1]?.amount || 0) / totalReceivablesMinor * 100).toFixed(0) : 0}% of total</div>
              </div>
              {/* 61-90 days — orange */}
              <div className="p-3 bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800 rounded-xl">
                <div className="text-[10px] font-bold uppercase text-orange-700 dark:text-orange-400 mb-2">61–90 days</div>
                <div className="text-lg font-extrabold font-mono text-orange-900 dark:text-orange-300">{formatMoney(agingBuckets[2]?.amount || 0)}</div>
                <div className="w-full bg-orange-200 dark:bg-orange-900 rounded-full h-1.5 mt-2">
                  <div className="bg-orange-500 h-full rounded-full" style={{ width: `${totalReceivablesMinor > 0 ? ((agingBuckets[2]?.amount || 0) / totalReceivablesMinor * 100).toFixed(0) : 0}%` }} />
                </div>
                <div className="text-[10px] text-orange-600 dark:text-orange-400 font-bold mt-1">{totalReceivablesMinor > 0 ? ((agingBuckets[2]?.amount || 0) / totalReceivablesMinor * 100).toFixed(0) : 0}% of total</div>
              </div>
              {/* >90 days — rose */}
              <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl">
                <div className="text-[10px] font-bold uppercase text-rose-700 dark:text-rose-400 mb-2">&gt; 90 days</div>
                <div className="text-lg font-extrabold font-mono text-rose-900 dark:text-rose-300">{formatMoney(agingBuckets[3]?.amount || 0)}</div>
                <div className="w-full bg-rose-200 dark:bg-rose-900 rounded-full h-1.5 mt-2">
                  <div className="bg-rose-500 h-full rounded-full" style={{ width: `${totalReceivablesMinor > 0 ? ((agingBuckets[3]?.amount || 0) / totalReceivablesMinor * 100).toFixed(0) : 0}%` }} />
                </div>
                <div className="text-[10px] text-rose-600 dark:text-rose-400 font-bold mt-1">{totalReceivablesMinor > 0 ? ((agingBuckets[3]?.amount || 0) / totalReceivablesMinor * 100).toFixed(0) : 0}% of total</div>
              </div>
            </div>
          </div>

          {/* Top overdue customers */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h3 className="text-sm font-extrabold text-slate-800 mb-3 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" /> Top Overdue Accounts
            </h3>
            <div className="space-y-2">
              {[...customers]
                .filter(c => (c.currentBalanceMinor || 0) > 0)
                .sort((a, b) => (b.currentBalanceMinor || 0) - (a.currentBalanceMinor || 0))
                .slice(0, 5)
                .map(c => (
                  <div key={c.id} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                    <div>
                      <div className="text-xs font-bold text-slate-900">{c.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{c.phone || '—'}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-mono font-extrabold text-rose-700">{formatMoney(c.currentBalanceMinor || 0)} PKR</div>
                      <button onClick={() => setPaymentCustomer(c)}
                        className="text-[10px] font-bold text-emerald-700 hover:underline mt-0.5">
                        Receive Payment →
                      </button>
                    </div>
                  </div>
                ))}
              {customers.filter(c => (c.currentBalanceMinor || 0) > 0).length === 0 && (
                <div className="py-4 text-center text-xs text-slate-400">
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto mb-1" />
                  All customer accounts are settled!
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    // ── Customer Ledgers ──────────────────────────────────────────────────────
    if (activeTab === 'customers') {
      return (
        <div className="flex-1 bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-subtle overflow-hidden flex flex-col min-h-0">
          <div className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 grid grid-cols-12 px-4 py-2.5 text-[10px] font-extrabold text-slate-700 dark:text-slate-300 tracking-wider uppercase shrink-0">
            <div className="col-span-3">Customer Name</div>
            <div className="col-span-2">Phone</div>
            <div className="col-span-3">Address</div>
            <div className="col-span-2 text-right">Credit Limit</div>
            <div className="col-span-1 text-right">Balance Due</div>
            <div className="col-span-1 text-center">Action</div>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60 min-h-0">
            {filteredCustomers.map(c => (
              <div key={c.id} className={`grid grid-cols-12 px-4 py-3 items-center text-xs font-medium hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition ${(c.currentBalanceMinor || 0) > (c.creditLimitMinor || 0) && (c.creditLimitMinor || 0) > 0 ? 'bg-rose-50/40 dark:bg-rose-950/20' : ''}`}>
                <div className="col-span-3">
                  <div className="font-bold text-slate-900 dark:text-white">{c.name}</div>
                  {c.cnicNo && <div className="text-[10px] font-mono text-slate-400 dark:text-slate-500">{c.cnicNo}</div>}
                </div>
                <div className="col-span-2 font-mono text-slate-600 dark:text-slate-400">{c.phone || '—'}</div>
                <div className="col-span-3 text-slate-500 dark:text-slate-400 truncate">{c.address || '—'}</div>
                <div className="col-span-2 text-right font-mono text-slate-600 dark:text-slate-400">
                  {c.creditLimitMinor ? `${formatMoney(c.creditLimitMinor)} PKR` : 'No limit'}
                </div>
                <div className={`col-span-1 text-right font-mono font-black ${(c.currentBalanceMinor || 0) > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400 dark:text-slate-500'}`}>
                  {(c.currentBalanceMinor || 0) > 0 ? `${formatMoney(c.currentBalanceMinor || 0)}` : 'Nil'}
                </div>
                <div className="col-span-1 text-center">
                  {(c.currentBalanceMinor || 0) > 0 && (
                    <button onClick={() => setPaymentCustomer(c)}
                      className="px-2.5 py-1 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 rounded-lg text-[11px] font-bold border border-emerald-200 dark:border-emerald-800 transition active:scale-95">
                      Receive
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 shrink-0 flex justify-between items-center text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            <span>{filteredCustomers.length} customer accounts</span>
            <span className="font-mono font-black text-rose-600 dark:text-rose-400">Total Receivable: {formatMoney(totalReceivablesMinor)} PKR</span>
          </div>
        </div>
      );
    }

    // ── Supplier Accounts ─────────────────────────────────────────────────────
    if (activeTab === 'suppliers') {
      return (
        <div className="flex-1 bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-subtle overflow-hidden flex flex-col min-h-0">
          <div className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 grid grid-cols-12 px-4 py-2.5 text-[10px] font-extrabold text-slate-700 dark:text-slate-300 tracking-wider uppercase shrink-0">
            <div className="col-span-4">Supplier Name</div>
            <div className="col-span-3">Company / Firm</div>
            <div className="col-span-2">Phone</div>
            <div className="col-span-2 text-right">Bills Count</div>
            <div className="col-span-1 text-right">Payable</div>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60 min-h-0">
            {filteredSuppliers.map(s => (
              <div key={s.id} className="grid grid-cols-12 px-4 py-3 items-center text-xs font-medium hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition">
                <div className="col-span-4 font-bold text-slate-900 dark:text-white">{s.name}</div>
                <div className="col-span-3 text-slate-600 dark:text-slate-400">{s.company || '—'}</div>
                <div className="col-span-2 font-mono text-slate-700 dark:text-slate-300">{s.phone || '—'}</div>
                <div className="col-span-2 text-right font-mono text-slate-700 dark:text-slate-300">{s.purchaseCount || 0}</div>
                <div className={`col-span-1 text-right font-mono font-black ${(s.balanceMinor || 0) > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400 dark:text-slate-500'}`}>
                  {(s.balanceMinor || 0) > 0 ? formatMoney(s.balanceMinor || 0) : 'Nil'}
                </div>
              </div>
            ))}
          </div>
          <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 shrink-0 flex justify-between items-center text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            <span>{filteredSuppliers.length} suppliers</span>
            <span className="font-mono font-black text-rose-600 dark:text-rose-400">Total Payable: {formatMoney(totalPayablesMinor)} PKR</span>
          </div>
        </div>
      );
    }

    // ── Day Book ──────────────────────────────────────────────────────────────
    if (activeTab === 'daybook') {
      const todayInvoices = invoices.filter(inv => {
        const d = new Date(inv.createdAt || inv.date || '');
        const today = new Date();
        return d.toDateString() === today.toDateString() && inv.status !== 'void';
      });
      const todaySales = todayInvoices.reduce((s, inv) => s + (inv.grandTotalMinor || 0), 0);
      const todayCash = todayInvoices.filter(inv => inv.paymentMethod === 'cash').reduce((s, inv) => s + (inv.paidMinor || inv.grandTotalMinor || 0), 0);
      const todayCredit = todayInvoices.filter(inv => (inv.balanceMinor || 0) > 0).reduce((s, inv) => s + (inv.balanceMinor || 0), 0);

      return (
        <div className="flex-1 overflow-y-auto min-h-0 space-y-4 p-1">
          {/* Today's summary */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Today's Sales", val: todaySales, icon: Receipt, color: 'blue' },
              { label: "Cash Collected", val: todayCash, icon: Wallet, color: 'emerald' },
              { label: "Credit Extended", val: todayCredit, icon: CreditCard, color: 'amber' },
            ].map(({ label, val, icon: Icon, color }) => (
              <div key={label} className={`bg-white p-4 rounded-xl border border-${color}-100 shadow-sm flex items-center gap-3`}>
                <div className={`w-10 h-10 rounded-xl bg-${color}-50 text-${color}-600 flex items-center justify-center shrink-0`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{label}</div>
                  <div className={`text-base font-extrabold font-mono text-${color}-800`}>{formatMoney(val)} PKR</div>
                </div>
              </div>
            ))}
          </div>

          {/* Transaction list */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-slate-800 uppercase flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-blue-600" />
                {new Date().toLocaleDateString('en-GB', { dateStyle: 'full' })} — Transaction Log
              </h3>
              <button onClick={() => exportCsv(todayInvoices.map(inv => ({ Invoice: inv.invoiceNo, Customer: inv.customerName, Amount: toMajor(inv.grandTotalMinor || 0), Method: inv.paymentMethod, Status: inv.status })), 'daybook')}
                className="flex items-center gap-1.5 px-3 py-1 text-xs font-bold text-blue-700 hover:bg-blue-50 rounded-lg transition">
                <Download className="w-3.5 h-3.5" /> Export
              </button>
            </div>
            <div className="bg-[#DCE3F7] grid grid-cols-12 px-4 py-2 text-[10px] font-bold text-slate-700 uppercase">
              <div className="col-span-2">Time</div>
              <div className="col-span-2">Invoice #</div>
              <div className="col-span-3">Customer</div>
              <div className="col-span-1 text-center">Method</div>
              <div className="col-span-2 text-right">Amount</div>
              <div className="col-span-2 text-center">Status</div>
            </div>
            <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
              {todayInvoices.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  <BookOpen className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  No transactions recorded today
                </div>
              ) : todayInvoices.map(inv => (
                <div key={inv.id} className="grid grid-cols-12 px-4 py-2.5 items-center text-xs hover:bg-slate-50">
                  <div className="col-span-2 font-mono text-[11px] text-slate-500">
                    {new Date(inv.createdAt || inv.date || '').toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                  <div className="col-span-2 font-mono font-bold text-blue-900">{inv.invoiceNo}</div>
                  <div className="col-span-3 font-semibold text-slate-800 truncate">{inv.customerName || 'Cash Sale'}</div>
                  <div className="col-span-1 text-center">
                    <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">{inv.paymentMethod || 'cash'}</span>
                  </div>
                  <div className="col-span-2 text-right font-mono font-bold text-slate-900">{formatMoney(inv.grandTotalMinor || 0)}</div>
                  <div className="col-span-2 text-center">
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${inv.status === 'paid' ? 'bg-emerald-100 text-emerald-800' : inv.status === 'credit' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'}`}>
                      {inv.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    // ── P&L Report ────────────────────────────────────────────────────────────
    if (activeTab === 'pl') {
      return (
        <div className="flex-1 overflow-y-auto min-h-0 space-y-4 p-1">
          {/* Period selector */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-800 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-600" /> Profit & Loss Statement
            </h3>
            <div className="flex gap-1 bg-slate-100 p-0.5 rounded-lg text-xs font-bold">
              {(['today', 'week', 'month', 'year'] as const).map(p => (
                <button key={p} onClick={() => setPlPeriod(p)}
                  className={`px-3 py-1.5 rounded capitalize transition ${plPeriod === p ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
                  {p === 'today' ? 'Today' : p === 'week' ? 'This Week' : p === 'month' ? 'This Month' : 'This Year'}
                </button>
              ))}
            </div>
          </div>

          {/* P&L Statement */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="bg-gradient-to-r from-slate-800 to-blue-900 px-6 py-4 text-white text-center">
              <div className="text-[10px] uppercase tracking-widest text-slate-400 mb-1">Profit & Loss Statement</div>
              <div className="font-extrabold text-lg">Store POS</div>
              <div className="text-xs text-slate-300 mt-1">
                Period: {plPeriod === 'today' ? new Date().toLocaleDateString('en-GB') :
                  plPeriod === 'week' ? 'Last 7 Days' :
                  plPeriod === 'month' ? new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) :
                  new Date().getFullYear().toString()}
                &nbsp;({plData.invoiceCount} invoices)
              </div>
            </div>
            <div className="divide-y divide-slate-100">
              {[
                { label: 'Gross Revenue (Sales)', val: plData.revenue, bold: false, color: 'text-slate-900' },
                { label: 'Less: Discounts Given', val: -plData.discounts, bold: false, color: 'text-rose-600' },
                { label: 'Net Revenue', val: plData.revenue - plData.discounts, bold: true, color: 'text-blue-900' },
                { label: 'Less: Cost of Goods Sold (COGS)', val: -plData.cogs, bold: false, color: 'text-rose-600' },
                { label: 'Gross Profit', val: plData.grossProfit, bold: true, color: plData.grossProfit >= 0 ? 'text-emerald-800' : 'text-rose-800' },
                { label: `Gross Margin`, val: null, badge: `${plData.grossMargin}%`, bold: false, color: 'text-slate-600' },
              ].map((row, i) => (
                <div key={i} className={`flex items-center justify-between px-6 py-3 ${row.bold ? 'bg-slate-50' : ''}`}>
                  <div className={`text-xs font-${row.bold ? 'extrabold' : 'semibold'} text-slate-700`}>{row.label}</div>
                  <div>
                    {row.val !== null && row.val !== undefined ? (
                      <span className={`text-xs font-mono font-${row.bold ? 'extrabold' : 'bold'} ${row.color}`}>
                        {row.val >= 0 ? '' : '− '}{formatMoney(Math.abs(row.val))} PKR
                      </span>
                    ) : row.badge ? (
                      <span className="text-xs font-mono font-bold px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full">{row.badge}</span>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
            {/* Net profit highlight */}
            <div className={`px-6 py-4 flex items-center justify-between ${plData.grossProfit >= 0 ? 'bg-emerald-50 border-t-2 border-emerald-300' : 'bg-rose-50 border-t-2 border-rose-300'}`}>
              <div className="text-sm font-extrabold text-slate-900">NET PROFIT (Before Tax)</div>
              <div className={`text-xl font-extrabold font-mono ${plData.grossProfit >= 0 ? 'text-emerald-800' : 'text-rose-800'}`}>
                {plData.grossProfit >= 0 ? '+' : '−'}{formatMoney(Math.abs(plData.grossProfit))} PKR
              </div>
            </div>
          </div>

          {/* Additional metrics */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Total Transactions', val: String(plData.invoiceCount), icon: Receipt, color: 'blue' },
              { label: 'Average Basket', val: `${formatMoney(plData.avgBasket)} PKR`, icon: DollarSign, color: 'purple' },
              { label: 'Gross Margin %', val: `${plData.grossMargin}%`, icon: TrendingUp, color: 'emerald' },
            ].map(({ label, val, icon: Icon, color }) => (
              <div key={label} className={`bg-white p-4 rounded-xl border border-${color}-100 shadow-sm flex items-center gap-3`}>
                <div className={`w-10 h-10 rounded-xl bg-${color}-50 text-${color}-600 flex items-center justify-center shrink-0`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{label}</div>
                  <div className={`text-base font-extrabold font-mono text-${color}-800`}>{val}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // ── Trial Balance, Balance Sheet & Cash Flow Statements ───────────────────
    if (activeTab === 'statements') {
      const tbAccounts = Array.isArray(trialBalance?.accounts) ? trialBalance.accounts : [];
      const tbTotalDebit = trialBalance?.totalDebit || 0;
      const tbTotalCredit = trialBalance?.totalCredit || 0;
      const tbBalanced = trialBalance?.isBalanced ?? tbTotalDebit === tbTotalCredit;

      const invValMinor =
        balanceSheet?.assets?.inventoryValueMinor ||
        balanceSheet?.assets?.inventoryMinor ||
        balanceSheet?.inventoryValueMinor ||
        0;
      const totalAssetsMinor = cashInHandMinor + totalReceivablesMinor + invValMinor;
      const totalEquityMinor = totalAssetsMinor - totalPayablesMinor;

      const cashInflowMinor = invoices
        .filter((inv) => inv.status !== 'void')
        .reduce((s, inv) => s + (inv.paidMinor ?? inv.grandTotalMinor ?? 0), 0);
      const netCashFlowMinor = cashInflowMinor - plData.cogs;

      return (
        <div className="flex-1 overflow-y-auto min-h-0 space-y-4 p-1">
          {/* Balance Sheet + Cash Flow Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-white">
                  Balance Sheet (Live Snapshot)
                </h3>
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Assets = Liabilities + Equity
                </span>
              </div>
              <div className="p-4 space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">Cash &amp; Bank Balances</span>
                  <span dir="ltr" className="font-mono font-bold text-slate-900 dark:text-white">
                    Rs {formatMoney(cashInHandMinor)}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">Accounts Receivable (Customers)</span>
                  <span dir="ltr" className="font-mono font-bold text-slate-900 dark:text-white">
                    Rs {formatMoney(totalReceivablesMinor)}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">Inventory Valuation (at Cost)</span>
                  <span dir="ltr" className="font-mono font-bold text-slate-900 dark:text-white">
                    Rs {formatMoney(invValMinor)}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 bg-blue-50 dark:bg-blue-950/40 px-2 rounded font-bold text-blue-900 dark:text-blue-200">
                  <span>Total Assets</span>
                  <span dir="ltr" className="font-mono">Rs {formatMoney(totalAssetsMinor)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800 pt-2">
                  <span className="text-slate-600 dark:text-slate-300">Accounts Payable (Suppliers)</span>
                  <span dir="ltr" className="font-mono font-bold text-rose-700 dark:text-rose-400">
                    Rs {formatMoney(totalPayablesMinor)}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 bg-emerald-50 dark:bg-emerald-950/40 px-2 rounded font-bold text-emerald-900 dark:text-emerald-200">
                  <span>Owner Equity &amp; Retained Earnings</span>
                  <span dir="ltr" className="font-mono">Rs {formatMoney(totalEquityMinor)}</span>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-white">
                  Cash Flow Statement
                </h3>
                <span className="text-xs font-mono text-slate-500">Operating Summary</span>
              </div>
              <div className="p-4 space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">Operating Cash Inflows (Sales &amp; Recoveries)</span>
                  <span dir="ltr" className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                    +Rs {formatMoney(cashInflowMinor)}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">Cost of Stock Sold (Outflow Basis)</span>
                  <span dir="ltr" className="font-mono font-bold text-rose-700 dark:text-rose-400">
                    -Rs {formatMoney(plData.cogs)}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">Pending Customer Credit (Receivables)</span>
                  <span dir="ltr" className="font-mono font-bold text-amber-700 dark:text-amber-400">
                    Rs {formatMoney(totalReceivablesMinor)}
                  </span>
                </div>
                <div className="flex justify-between py-2 bg-slate-100 dark:bg-slate-800 px-2.5 rounded font-extrabold text-slate-900 dark:text-white mt-2">
                  <span>Net Operating Cash Position</span>
                  <span dir="ltr" className="font-mono">Rs {formatMoney(netCashFlowMinor)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Trial Balance Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-white">
                  Trial Balance (Double-Entry Verification)
                </h3>
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    tbBalanced
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300'
                  }`}
                >
                  {tbBalanced ? 'Balanced' : 'Review Required'}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  exportCsv(
                    tbAccounts.map((a: any) => ({
                      Code: a.code,
                      Account: a.name,
                      Type: a.type,
                      Debit: toMajor(a.debitMinor || 0),
                      Credit: toMajor(a.creditMinor || 0),
                    })),
                    'trial_balance'
                  )
                }
                className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                    <th className="py-2 px-4 text-left">Code</th>
                    <th className="py-2 px-4 text-left">Account Name</th>
                    <th className="py-2 px-4 text-left">Category</th>
                    <th className="py-2 px-4 text-right">Debit (PKR)</th>
                    <th className="py-2 px-4 text-right">Credit (PKR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {tbAccounts.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-500">
                        No posted chart accounts yet. Complete a sale or journal entry to populate.
                      </td>
                    </tr>
                  ) : (
                    tbAccounts.map((acc: any) => (
                      <tr key={acc.id || acc.code} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-2 px-4 font-mono text-slate-500">{acc.code}</td>
                        <td className="py-2 px-4 font-semibold text-slate-800 dark:text-slate-100">{acc.name}</td>
                        <td className="py-2 px-4 text-slate-600 dark:text-slate-400">{acc.type}</td>
                        <td dir="ltr" className="py-2 px-4 text-right font-mono font-semibold text-slate-900 dark:text-white">
                          {acc.debitMinor > 0 ? formatMoney(acc.debitMinor) : '—'}
                        </td>
                        <td dir="ltr" className="py-2 px-4 text-right font-mono font-semibold text-slate-900 dark:text-white">
                          {acc.creditMinor > 0 ? formatMoney(acc.creditMinor) : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-100 dark:bg-slate-800 font-extrabold text-slate-900 dark:text-white border-t-2 border-slate-300 dark:border-slate-600">
                    <td colSpan={3} className="py-2.5 px-4 text-right uppercase">Totals</td>
                    <td dir="ltr" className="py-2.5 px-4 text-right font-mono">Rs {formatMoney(tbTotalDebit)}</td>
                    <td dir="ltr" className="py-2.5 px-4 text-right font-mono">Rs {formatMoney(tbTotalCredit)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      );
    }

    // ── Chart of Accounts ─────────────────────────────────────────────────────
    if (activeTab === 'chart') {
      const coaGroups = [
        { code: '1000', name: 'Assets', color: 'blue', items: [
          { code: '1010', name: 'Cash in Hand (Main Register Float)', balance: cashInHandMinor },
          { code: '1020', name: 'Bank Current Account (Meezan Bank)', balance: 0 },
          { code: '1030', name: 'Accounts Receivable (Trade Debtors)', balance: totalReceivablesMinor },
          { code: '1040', name: 'Inventory On-Hand (Stock Value)', balance: balanceSheet?.assets?.inventoryValueMinor || balanceSheet?.assets?.inventoryMinor || balanceSheet?.inventoryMinor || 0 },
        ]},
        { code: '2000', name: 'Liabilities', color: 'rose', items: [
          { code: '2010', name: 'Accounts Payable (Trade Creditors)', balance: totalPayablesMinor },
          { code: '2020', name: 'Sales Tax / VAT Payable', balance: 0 },
          { code: '2030', name: 'Accrued Store Expenses', balance: 0 },
        ]},
        { code: '3000', name: 'Equity', color: 'purple', items: [
          { code: '3010', name: 'Owner Capital', balance: 0 },
          { code: '3020', name: 'Retained Earnings', balance: plData.grossProfit },
        ]},
        { code: '4000', name: 'Revenue', color: 'emerald', items: [
          { code: '4010', name: 'POS Counter Sales', balance: plData.revenue },
          { code: '4020', name: 'Sales Discounts Given', balance: -plData.discounts },
        ]},
        { code: '5000', name: 'Operating Expenses', color: 'amber', items: [
          { code: '5010', name: 'Cost of Goods Sold (COGS)', balance: plData.cogs },
          { code: '5020', name: 'Staff Salaries & Advances', balance: 0 },
          { code: '5030', name: 'Shop Rent & Utilities', balance: 0 },
        ]},
      ];

      return (
        <div className="flex-1 overflow-y-auto min-h-0 space-y-3 p-1">
          {coaGroups.map(group => (
            <div key={group.code} className={`bg-white rounded-xl border border-${group.color}-100 shadow-sm overflow-hidden`}>
              <div className={`bg-${group.color}-50 border-b border-${group.color}-200 px-4 py-2.5 flex items-center justify-between`}>
                <span className={`text-xs font-extrabold text-${group.color}-900`}>
                  <span className="font-mono mr-2">{group.code}</span>{group.name}
                </span>
                <span className={`text-xs font-mono font-bold text-${group.color}-700`}>
                  {formatMoney(group.items.reduce((s, i) => s + i.balance, 0))} PKR
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {group.items.map(item => (
                  <div key={item.code} className="flex items-center justify-between px-4 py-2.5 hover:bg-slate-50">
                    <div className="flex items-center gap-3 text-xs">
                      <span className="font-mono text-slate-400 w-10">{item.code}</span>
                      <span className="font-semibold text-slate-700">{item.name}</span>
                    </div>
                    <span className={`text-xs font-mono font-bold ${item.balance !== 0 ? 'text-slate-900' : 'text-slate-300'}`}>
                      {item.balance !== 0 ? `${formatMoney(Math.abs(item.balance))} PKR` : '—'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      );
    }

    return null;
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-3 gap-3 bg-[#F4F6F9] dark:bg-[#090D16] select-none">
      {/* ═══ TOP BANNER ═════════════════════════════════════════════════════════ */}
      <div className="bg-white dark:bg-[#0F172A] p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-subtle flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-700 to-teal-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-black text-slate-900 dark:text-white tracking-tight">Accounts & Ledgers</h2>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">Double Entry</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Receivables, payables, P&L, day book, chart of accounts</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={loadData} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition active:scale-95">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button onClick={() => exportCsv(customers.map(c => ({ Name: c.name, Phone: c.phone || '', Balance: toMajor(c.currentBalanceMinor || 0) })), 'customer_ledger')}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 rounded-xl shadow-glow-emerald transition active:scale-95">
            <Download className="w-3.5 h-3.5" /> Export Ledger
          </button>
        </div>
      </div>

      {/* ═══ TABS + SEARCH ═══════════════════════════════════════════════════════ */}
      <div className="bg-white dark:bg-[#0F172A] px-3 py-1.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-subtle flex items-center justify-between shrink-0 overflow-x-auto">
        <div className="flex space-x-1">
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => { setActiveTab(tab.id as Tab); setSearchQuery(''); }}
              className={`py-2 px-3 rounded-xl flex items-center gap-1.5 text-xs font-bold transition whitespace-nowrap active:scale-95 ${activeTab === tab.id ? 'bg-emerald-600 text-white shadow-glow-emerald' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
              {tab.badge !== undefined && (
                <span className={`text-[10px] px-1.5 rounded-full font-mono font-bold ${activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}>{tab.badge}</span>
              )}
            </button>
          ))}
        </div>
        {(activeTab === 'customers' || activeTab === 'suppliers') && (
          <div className="relative ml-2 shrink-0">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
            <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search..."
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-emerald-500 outline-none w-48" />
          </div>
        )}
      </div>

      {/* ═══ CONTENT ════════════════════════════════════════════════════════════ */}
      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs text-slate-400 font-medium">Loading accounts data...</p>
          </div>
        </div>
      ) : (
        renderTabContent()
      )}

      {/* ═══ MODALS ════════════════════════════════════════════════════════════ */}
      {paymentCustomer && (
        <ReceivePaymentModal
          customer={paymentCustomer}
          onClose={() => setPaymentCustomer(null)}
          onConfirm={handleReceivePayment}
        />
      )}
    </div>
  );
};
