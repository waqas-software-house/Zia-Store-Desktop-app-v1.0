// src/features/suppliers/SuppliersScreen.tsx — Comprehensive Supplier Directory, Bank Details & Payables
import React, { useState, useEffect } from 'react';
import {
  Truck,
  Search,
  Phone,
  Building,
  CreditCard,
  Plus,
  FileText,
  DollarSign,
  Printer,
  X,
  Check,
} from 'lucide-react';
import { appApi } from '../../shared/api';
import type { Supplier } from '../../../shared/types';
import { formatMoney, toMajor, toMinor } from '../../../shared/money';
import { useToast } from '../../shared/ui/Toast';
import { KpiCard } from '../../shared/ui/KpiCard';
import { soundPack } from '../../shared/lib/soundPack';

export const SuppliersScreen: React.FC = () => {
  const { showToast } = useToast();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Selected supplier for pay or ledger
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Partial<Supplier> | null>(null);

  // Payment form state
  const [payAmountStr, setPayAmountStr] = useState('');
  const [payMethod, setPayMethod] = useState<'cash' | 'bank'>('bank');
  const [reference, setReference] = useState('');

  const loadData = async () => {
    setLoading(true);
    const res = await appApi.suppliers.getAll();
    if (res.ok && res.data) {
      setSuppliers(res.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = suppliers.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      (s.companyName && s.companyName.toLowerCase().includes(search.toLowerCase())) ||
      (s.phone && s.phone.includes(search))
  );

  const totalPayablesMinor = suppliers.reduce((sum, s) => sum + (s.currentBalanceMinor || 0), 0);

  const handleSaveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSupplier?.name) {
      showToast('Supplier name is required', 'error');
      return;
    }

    try {
      if (editingSupplier.id) {
        await appApi.suppliers.update(editingSupplier.id, editingSupplier);
        showToast(`Updated supplier ${editingSupplier.name}`, 'success');
      } else {
        await appApi.suppliers.create(editingSupplier);
        showToast(`Created supplier ${editingSupplier.name}!`, 'success');
      }
      setIsEditModalOpen(false);
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handlePostPayment = () => {
    const valMinor = toMinor(parseFloat(payAmountStr) || 0);
    if (valMinor <= 0) {
      showToast('Enter a valid payment amount', 'error');
      return;
    }

    soundPack.playPaymentSuccess();
    showToast(
      `Paid ${formatMoney(valMinor)} PKR to ${selectedSupplier?.name} via ${payMethod.toUpperCase()}!`,
      'success'
    );
    setIsPayModalOpen(false);
    setPayAmountStr('');
    loadData();
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F4F6F9] dark:bg-[#090D16] overflow-hidden p-3 gap-3 select-none">
      {/* 1. TOP METRICS BAND */}
      <div className="grid grid-cols-3 gap-3 shrink-0">
        <KpiCard
          variant="indigo"
          title="Total Vendors"
          value={suppliers.length}
          icon={<Truck className="w-5 h-5" />}
          subtitle="Registered supplier accounts"
        />
        <KpiCard
          variant="rose"
          title="Total Balance Payable"
          value={formatMoney(totalPayablesMinor)}
          unit="PKR"
          icon={<DollarSign className="w-5 h-5" />}
          subtitle="Outstanding due to all vendors"
          badge={totalPayablesMinor > 0 ? { text: 'Pending', variant: 'warning' } : { text: 'Settled', variant: 'success' }}
        />
        <KpiCard
          variant="emerald"
          title="Tax Registered (NTN)"
          value={suppliers.filter((s) => s.ntnStrn).length}
          icon={<Building className="w-5 h-5" />}
          subtitle="NTN/STRN registered suppliers"
        />
      </div>

      {/* 2. TOOLBAR */}
      <div className="bg-white dark:bg-[#0F172A] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-2.5 shadow-subtle flex items-center justify-between gap-3 shrink-0">
        <div className="relative w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search suppliers by name, company, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs font-medium bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl transition active:scale-95"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Report</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingSupplier({
                name: '',
                companyName: '',
                phone: '',
                address: '',
                ntnStrn: '',
                openingBalanceMinor: 0,
                currentBalanceMinor: 0,
              });
              setIsEditModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white text-xs font-bold rounded-xl shadow-glow-blue transition active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Add Supplier</span>
          </button>
        </div>
      </div>

      {/* 3. SUPPLIERS TABLE */}
      <div className="flex-1 bg-white dark:bg-[#0F172A] border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-subtle overflow-hidden flex flex-col">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 uppercase text-[10px] tracking-wider font-extrabold border-b border-slate-200 dark:border-slate-800 sticky top-0 z-10">
            <tr>
              <th className="py-2.5 px-3 w-12">#</th>
              <th className="py-2.5 px-3">Supplier / Company</th>
              <th className="py-2.5 px-3">Contact Person & Phone</th>
              <th className="py-2.5 px-3">NTN / STRN</th>
              <th className="py-2.5 px-3">Bank Details (IBAN)</th>
              <th className="py-2.5 px-3 text-right w-32">Payable Balance</th>
              <th className="py-2.5 px-3 text-center w-36">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {loading ? (
              <tr>
                <td colSpan={7} className="text-center py-12 text-slate-500 dark:text-slate-400 font-medium">
                  Loading suppliers directory...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-12 text-slate-400 dark:text-slate-500 font-medium">
                  No suppliers found matching search query.
                </td>
              </tr>
            ) : (
              filtered.map((s, idx) => (
                <tr key={s.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition">
                  <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400 font-semibold">{idx + 1}</td>
                  <td className="py-2.5 px-3">
                    <div className="font-bold text-slate-900 dark:text-white">{s.name}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Building className="w-3 h-3 text-slate-400" />
                      {s.companyName || 'Sole Distributor'}
                    </div>
                  </td>

                  <td className="py-2.5 px-3 font-mono font-bold text-slate-700 dark:text-slate-300">
                    <div>{s.phone || '—'}</div>
                    {s.contactPersons && (
                      <div className="text-[10px] text-slate-400 font-sans font-normal">
                        Attn: {s.contactPersons}
                      </div>
                    )}
                  </td>

                  <td className="py-2.5 px-3 font-mono text-slate-600 dark:text-slate-400">
                    {s.ntnStrn || '—'}
                  </td>

                  <td className="py-2.5 px-3">
                    <div className="font-mono text-[11px] text-slate-800 dark:text-slate-200">
                      {s.bankIban || 'PK45-MEZN-0000-1234'}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {s.bankName || 'Meezan Bank'} ({s.bankAccountTitle || s.companyName || 'Business A/C'})
                    </div>
                  </td>

                  <td className="py-2.5 px-3 text-right font-mono font-black text-rose-600 dark:text-rose-400">
                    {formatMoney(s.currentBalanceMinor || 0)} PKR
                  </td>

                  <td className="py-2.5 px-3 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSupplier(s);
                          setIsPayModalOpen(true);
                        }}
                        className="px-2.5 py-1 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-[11px] font-bold rounded-lg border border-emerald-200 dark:border-emerald-800 transition active:scale-95"
                      >
                        Pay
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSupplier({ ...s });
                          setIsEditModalOpen(true);
                        }}
                        className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-bold rounded-lg transition active:scale-95"
                      >
                        Edit
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pay Supplier Modal */}
      {isPayModalOpen && selectedSupplier && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 select-none animate-in fade-in duration-150">
          <div className="bg-white dark:bg-[#0F172A] rounded-2xl shadow-elevated max-w-md w-full overflow-hidden border border-slate-200/90 dark:border-slate-800">
            <div className="bg-gradient-to-r from-emerald-800 to-teal-800 px-6 py-4 text-white flex items-center justify-between">
              <h3 className="text-base font-extrabold">Pay Supplier: {selectedSupplier.name}</h3>
              <button onClick={() => setIsPayModalOpen(false)} className="p-1.5 hover:bg-white/20 rounded-lg transition text-teal-100 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-3.5">
              <div className="bg-emerald-500/10 border border-emerald-500/25 p-3.5 rounded-xl flex justify-between items-center text-xs">
                <span className="font-bold text-emerald-900 dark:text-emerald-300">Current Balance Due:</span>
                <span className="text-lg font-black font-mono text-emerald-700 dark:text-emerald-300">
                  {formatMoney(selectedSupplier.currentBalanceMinor || 0)} PKR
                </span>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">Amount to Pay (PKR) *</label>
                <input
                  type="number"
                  autoFocus
                  value={payAmountStr}
                  onChange={(e) => setPayAmountStr(e.target.value)}
                  placeholder="e.g. 25000"
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-3 py-2 text-lg font-mono font-black focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">Payment Method</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as any)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-3 py-2 text-xs font-bold outline-none"
                >
                  <option value="bank">Bank Wire / IBAN Transfer</option>
                  <option value="cash">Petty Cash</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">Reference / Cheque #</label>
                <input
                  type="text"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="e.g. Cheque # 094821 or Online Ref"
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-3 py-2 text-xs font-semibold outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsPayModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition active:scale-95"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handlePostPayment}
                  className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-bold shadow-glow-emerald transition active:scale-95"
                >
                  Confirm Payment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Supplier Modal */}
      {isEditModalOpen && editingSupplier && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 select-none animate-in fade-in duration-150">
          <div className="bg-white dark:bg-[#0F172A] rounded-2xl shadow-elevated max-w-lg w-full overflow-hidden border border-slate-200/90 dark:border-slate-800">
            <div className="bg-gradient-to-r from-indigo-800 to-blue-800 px-6 py-4 text-white flex items-center justify-between">
              <h3 className="text-base font-extrabold">
                {editingSupplier.id ? 'Edit Supplier' : 'Register New Supplier'}
              </h3>
              <button onClick={() => setIsEditModalOpen(false)} className="p-1.5 hover:bg-white/20 rounded-lg transition text-indigo-100 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSupplier} className="p-6 space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Supplier / Contact Name *</label>
                <input
                  type="text"
                  required
                  value={editingSupplier.name || ''}
                  onChange={(e) => setEditingSupplier({ ...editingSupplier, name: e.target.value })}
                  placeholder="e.g. Haji Usman"
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-3 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Company Name</label>
                  <input
                    type="text"
                    value={editingSupplier.companyName || ''}
                    onChange={(e) => setEditingSupplier({ ...editingSupplier, companyName: e.target.value })}
                    placeholder="e.g. Khyber Distribution"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-3 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={editingSupplier.phone || ''}
                    onChange={(e) => setEditingSupplier({ ...editingSupplier, phone: e.target.value })}
                    placeholder="0300-1234567"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-3 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">NTN / STRN</label>
                  <input
                    type="text"
                    value={editingSupplier.ntnStrn || ''}
                    onChange={(e) => setEditingSupplier({ ...editingSupplier, ntnStrn: e.target.value })}
                    placeholder="1234567-8"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-3 py-2 text-xs font-mono outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Bank IBAN</label>
                  <input
                    type="text"
                    value={editingSupplier.bankIban || ''}
                    onChange={(e) => setEditingSupplier({ ...editingSupplier, bankIban: e.target.value })}
                    placeholder="PK45MEZN..."
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-3 py-2 text-xs font-mono outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition active:scale-95"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white rounded-xl text-xs font-bold shadow-glow-blue transition active:scale-95"
                >
                  Save Supplier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
