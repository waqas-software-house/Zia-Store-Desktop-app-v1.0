// src/features/customers/CustomersScreen.tsx — Comprehensive Udhar Customer Management & Ledger
import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Phone,
  CreditCard,
  ShieldCheck,
  Plus,
  FileText,
  DollarSign,
  AlertTriangle,
  Send,
  Printer,
  Sparkles,
  Camera,
} from 'lucide-react';
import { appApi } from '../../shared/api';
import type { Customer } from '../../../shared/types';
import { formatMoney, toMajor } from '../../../shared/money';
import { CustomerLedgerModal } from './CustomerLedgerModal';
import { CustomerProfileModal } from './CustomerProfileModal';
import { CnicScanModal } from './CnicScanModal';
import { LoyaltyPointsModal } from './LoyaltyPointsModal';
import { useToast } from '../../shared/ui/Toast';
import { KpiCard } from '../../shared/ui/KpiCard';

export const CustomersScreen: React.FC = () => {
  const { showToast } = useToast();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Selected customer for Ledger or Profile
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [isLedgerOpen, setIsLedgerOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isCnicScanOpen, setIsCnicScanOpen] = useState(false);
  const [isLoyaltyOpen, setIsLoyaltyOpen] = useState(false);

  const loadData = async () => {
    setLoading(true);
    const res = await appApi.customers.getAll();
    if (res.ok && res.data) {
      setCustomers(res.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.phone && c.phone.includes(search)) ||
      (c.cnicNo && c.cnicNo.includes(search))
  );

  // Summary Metrics
  const totalReceivablesMinor = customers.reduce((sum, c) => sum + (c.currentBalanceMinor || 0), 0);
  const overdueCustomersCount = customers.filter((c) => (c.currentBalanceMinor || 0) > 0).length;

  return (
    <div className="flex-1 flex flex-col bg-[#F4F6F9] dark:bg-[#090D16] overflow-hidden p-3 gap-3 select-none">
      {/* 1. TOP METRICS BAND */}
      <div className="grid grid-cols-4 gap-3 shrink-0">
        <KpiCard
          variant="blue"
          title="Total Accounts"
          value={customers.length}
          icon={<Users className="w-5 h-5" />}
          subtitle="Registered customer profiles"
        />
        <KpiCard
          variant="rose"
          title="Total Udhar Receivables"
          value={formatMoney(totalReceivablesMinor)}
          unit="PKR"
          icon={<DollarSign className="w-5 h-5" />}
          subtitle="Outstanding balance owed"
          badge={totalReceivablesMinor > 0 ? { text: 'Outstanding', variant: 'danger' } : { text: 'All Settled', variant: 'success' }}
        />
        <KpiCard
          variant="amber"
          title="Active Borrowers"
          value={overdueCustomersCount}
          icon={<AlertTriangle className="w-5 h-5" />}
          subtitle="Customers with open balances"
        />
        <KpiCard
          variant="emerald"
          title="Filer Customers"
          value={customers.filter((c) => c.taxStatus === 'Filer').length}
          icon={<ShieldCheck className="w-5 h-5" />}
          subtitle="Tax-registered (ATL Filer)"
        />
      </div>

      {/* 2. TOOLBAR */}
      <div className="bg-white dark:bg-[#0F172A] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-2.5 shadow-subtle flex items-center justify-between gap-3 shrink-0 flex-wrap">
        <div className="relative w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, phone, or CNIC..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs font-medium bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsLoyaltyOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-300 text-xs font-bold rounded-xl border border-amber-200 dark:border-amber-800 transition active:scale-95 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Loyalty Points</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCnicScanOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 text-xs font-bold rounded-xl border border-blue-200 dark:border-blue-800 transition active:scale-95"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Scan CNIC OCR</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl transition active:scale-95"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print List</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedCustomer(null);
              setIsProfileOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold rounded-xl shadow-glow-blue transition active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Add Customer</span>
          </button>
        </div>
      </div>

      {/* 3. TABLE */}
      <div className="flex-1 bg-white dark:bg-[#0F172A] border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-subtle overflow-hidden flex flex-col">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 uppercase text-[10px] tracking-wider font-extrabold border-b border-slate-200 dark:border-slate-800 sticky top-0 z-10">
            <tr>
              <th className="py-2.5 px-3 w-12">#</th>
              <th className="py-2.5 px-3">Customer Full Name</th>
              <th className="py-2.5 px-3">Phone / WhatsApp</th>
              <th className="py-2.5 px-3">CNIC Number</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3 text-right w-28">Credit Limit</th>
              <th className="py-2.5 px-3 text-right w-32">Balance Due</th>
              <th className="py-2.5 px-3 text-center w-36">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {loading ? (
              <tr>
                <td colSpan={8} className="text-center py-12 text-slate-500 dark:text-slate-400 font-medium">
                  Loading customer accounts...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-12 text-slate-400 dark:text-slate-500 font-medium">
                  No customers found matching search query.
                </td>
              </tr>
            ) : (
              filtered.map((c, idx) => {
                const hasBalance = (c.currentBalanceMinor || 0) > 0;
                return (
                  <tr key={c.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition">
                    <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400 font-semibold">{idx + 1}</td>
                    <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">
                      <div>{c.name}</div>
                      {c.fatherName && (
                        <div className="text-[10px] text-slate-400 dark:text-slate-500 font-normal">S/O {c.fatherName}</div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300 font-mono font-bold">
                      {c.phone || '—'}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-600 dark:text-slate-400">
                      {c.cnicNo || '—'}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          c.taxStatus === 'Filer'
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {c.taxStatus}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-700 dark:text-slate-300">
                      {formatMoney(c.creditLimitMinor || 0)}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono font-black ${
                        hasBalance ? 'text-rose-600 dark:text-rose-400' : 'text-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {formatMoney(c.currentBalanceMinor || 0)} PKR
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCustomer(c);
                            setIsLedgerOpen(true);
                          }}
                          className="px-2.5 py-1 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 text-teal-800 dark:text-teal-300 text-[11px] font-bold rounded-lg border border-teal-200 dark:border-teal-800 transition active:scale-95"
                          title="Open Ledger & Aging"
                        >
                          Ledger
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCustomer(c);
                            setIsProfileOpen(true);
                          }}
                          className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-bold rounded-lg transition active:scale-95"
                          title="Edit Profile"
                        >
                          Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modals */}
      <CustomerLedgerModal
        isOpen={isLedgerOpen}
        onClose={() => setIsLedgerOpen(false)}
        customer={selectedCustomer}
        onPaymentReceived={() => loadData()}
      />

      <CustomerProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        customer={selectedCustomer}
        onSaved={() => loadData()}
      />

      <CnicScanModal
        isOpen={isCnicScanOpen}
        onClose={() => setIsCnicScanOpen(false)}
        onCnicDetected={(data) => {
          setSelectedCustomer({
            id: 0,
            name: data.name || '',
            fatherName: data.fatherName,
            cnicNo: data.cnicNo,
            taxStatus: 'Non-Filer',
            creditLimitMinor: 5000000,
            currentBalanceMinor: 0,
            isActive: true,
          });
          setIsProfileOpen(true);
        }}
      />

      <LoyaltyPointsModal
        open={isLoyaltyOpen}
        onClose={() => setIsLoyaltyOpen(false)}
        customers={customers}
        onUpdated={() => loadData()}
      />
    </div>
  );
};
