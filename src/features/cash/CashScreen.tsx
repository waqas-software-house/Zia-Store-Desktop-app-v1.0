// src/features/cash/CashScreen.tsx - Cash Book & Daily Expense Management
import React, { useState, useEffect } from 'react';
import {
  Wallet,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  DollarSign,
  Calendar,
  X,
  Tag,
  FileText,
} from 'lucide-react';
import { appApi } from '../../shared/api';
import { formatMoney, toMinor, toMajor } from '../../../shared/money';
import { useToast } from '../../shared/ui/Toast';
import { KpiCard } from '../../shared/ui/KpiCard';

export const CashScreen: React.FC = () => {
  const { showToast } = useToast();

  const [entries, setEntries] = useState<any[]>([]);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [entryType, setEntryType] = useState<'in' | 'out'>('out');
  const [category, setCategory] = useState('Shop Refreshment');
  const [amount, setAmount] = useState<number>(0);
  const [note, setNote] = useState('');

  const loadData = async () => {
    try {
      const res = await appApi.cashBook.getAll();
      if (res.ok && res.data) setEntries(res.data);
    } catch {
      showToast('Error loading cash book', 'error');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const totalInMinor = entries.filter((e) => e.type === 'in').reduce((sum, e) => sum + e.amountMinor, 0);
  const totalOutMinor = entries.filter((e) => e.type === 'out').reduce((sum, e) => sum + e.amountMinor, 0);
  const netBalanceMinor = totalInMinor - totalOutMinor;

  const handleAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) return;
    try {
      const res = await appApi.cashBook.add(entryType, category, toMinor(amount), note);
      if (res.ok) {
        showToast('Cash transaction recorded!', 'success');
        setIsAddOpen(false);
        setAmount(0);
        setNote('');
        loadData();
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-3 gap-3 bg-[#F4F6F9] dark:bg-[#090D16] select-none">
      {/* 1. TOP CASH METRICS */}
      <div className="grid grid-cols-3 gap-3 shrink-0">
        <KpiCard
          variant="emerald"
          title="Total Cash Inflows"
          value={formatMoney(totalInMinor)}
          unit="PKR"
          icon={<ArrowDownLeft className="w-5 h-5" />}
          subtitle="Total money received into till"
        />
        <KpiCard
          variant="rose"
          title="Total Cash Outflows"
          value={formatMoney(totalOutMinor)}
          unit="PKR"
          icon={<ArrowUpRight className="w-5 h-5" />}
          subtitle="Expenses & drawings paid out"
        />
        <KpiCard
          variant="blue"
          title="Cash in Hand (Net)"
          value={formatMoney(netBalanceMinor)}
          unit="PKR"
          icon={<Wallet className="w-5 h-5" />}
          subtitle="Current physical balance"
          badge={netBalanceMinor < 0 ? { text: 'Deficit', variant: 'danger' } : { text: 'Healthy', variant: 'success' }}
        />
      </div>

      {/* 2. ACTION BAR */}
      <div className="bg-white dark:bg-[#0F172A] p-3 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-subtle flex items-center justify-between shrink-0">
        <div>
          <h3 className="font-black text-sm text-slate-900 dark:text-white">Cash Flow Activity Journal</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Record petty cash payments, owner drawings, and expenses</p>
        </div>

        <button
          onClick={() => setIsAddOpen(true)}
          className="flex items-center gap-1.5 px-3.5 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold rounded-xl shadow-glow-blue transition active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>Record Cash Entry</span>
        </button>
      </div>

      {/* 3. CASH BOOK TABLE */}
      <div className="flex-1 bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-subtle overflow-hidden flex flex-col">
        <div className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 grid grid-cols-12 px-4 py-2.5 text-[10px] font-extrabold text-slate-700 dark:text-slate-300 tracking-wider uppercase shrink-0">
          <div className="col-span-2">Date / Time</div>
          <div className="col-span-2">Type</div>
          <div className="col-span-3">Category</div>
          <div className="col-span-3">Note / Details</div>
          <div className="col-span-2 text-right">Amount (PKR)</div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60">
          {entries.map((e) => (
            <div key={e.id} className="grid grid-cols-12 px-4 py-3 items-center text-xs font-medium hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition">
              <div className="col-span-2 text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                {new Date(e.date).toLocaleString()}
              </div>
              <div className="col-span-2">
                <span
                  className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                    e.type === 'in' ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300' : 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'
                  }`}
                >
                  {e.type === 'in' ? 'Cash In (Credit)' : 'Cash Out (Debit)'}
                </span>
              </div>
              <div className="col-span-3 font-bold text-slate-900 dark:text-white">{e.category}</div>
              <div className="col-span-3 text-slate-600 dark:text-slate-400 truncate">{e.note || '—'}</div>
              <div
                className={`col-span-2 text-right font-mono font-black ${
                  e.type === 'in' ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {e.type === 'in' ? '+' : '-'} {formatMoney(e.amountMinor)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* MODAL: RECORD CASH ENTRY */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 select-none animate-in fade-in duration-150">
          <div className="bg-white dark:bg-[#0F172A] rounded-2xl shadow-elevated max-w-md w-full overflow-hidden border border-slate-200/90 dark:border-slate-800">
            <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 px-6 py-4 text-white flex items-center justify-between">
              <h3 className="text-base font-extrabold">Record Cash Flow Entry</h3>
              <button onClick={() => setIsAddOpen(false)} className="p-1.5 hover:bg-white/20 rounded-lg transition text-slate-300 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddEntry} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
                <button
                  type="button"
                  onClick={() => setEntryType('out')}
                  className={`py-2 text-xs font-bold rounded-lg transition active:scale-95 ${entryType === 'out' ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-700 dark:text-slate-300'}`}
                >
                  Cash Out (Expense)
                </button>
                <button
                  type="button"
                  onClick={() => setEntryType('in')}
                  className={`py-2 text-xs font-bold rounded-lg transition active:scale-95 ${entryType === 'in' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-700 dark:text-slate-300'}`}
                >
                  Cash In (Inflow)
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Expense / Inflow Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-bold border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Shop Refreshment">Shop Tea & Refreshment</option>
                  <option value="Packaging & Bags">Packaging Materials & Bags</option>
                  <option value="Electricity & Generator Fuel">Electricity & Generator Fuel</option>
                  <option value="Staff Daily Lunch">Staff Daily Lunch</option>
                  <option value="Cleaning & Sanitation">Cleaning & Sanitation</option>
                  <option value="Transport & Freight">Transport & Freight</option>
                  <option value="Owner Capital Deposit">Owner Capital Deposit</option>
                  <option value="Other Expense">Other Miscellaneous</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Amount (PKR) *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={amount || ''}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  placeholder="e.g. 500"
                  className="w-full px-3.5 py-2.5 text-lg font-mono font-black border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Notes / Description</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Guest tea from Bismillah Hotel"
                  className="w-full px-3 py-2 text-xs font-semibold border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold rounded-xl text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition active:scale-95"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-xl text-xs shadow-glow-blue transition active:scale-95"
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
