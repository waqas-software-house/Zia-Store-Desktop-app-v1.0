// src/features/customers/LoyaltyPointsModal.tsx — Customer Loyalty Points & Rewards Ledger
import React, { useState, useEffect } from 'react';
import { X, Award, PlusCircle, MinusCircle } from 'lucide-react';
import { appApi } from '../../shared/api';
import { useToast } from '../../shared/ui/Toast';
import type { Customer } from '../../../shared/types';

interface Props {
  open: boolean;
  onClose: () => void;
  customers: Customer[];
  onUpdated?: () => void;
}

export const LoyaltyPointsModal: React.FC<Props> = ({ open, onClose, customers, onUpdated }) => {
  const { showToast } = useToast();
  const [selectedCustomerId, setSelectedCustomerId] = useState<number>(customers[0]?.id || 0);
  const [points, setPoints] = useState<number>(50);
  const [mode, setMode] = useState<'earn' | 'redeem'>('earn');
  const [notes, setNotes] = useState('');
  const [history, setHistory] = useState<any[]>([]);

  const loadHistory = async () => {
    const res = await appApi.erp.getLoyaltyHistory();
    if (res.ok && Array.isArray(res.data)) setHistory(res.data);
  };

  useEffect(() => {
    if (open) {
      loadHistory();
      if (customers.length > 0 && !selectedCustomerId) setSelectedCustomerId(customers[0].id);
    }
  }, [open, customers]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomerId || points <= 0) return;
    const delta = mode === 'earn' ? Math.abs(points) : -Math.abs(points);
    const res = await appApi.erp.adjustLoyaltyPoints({
      customerId: selectedCustomerId,
      pointsDelta: delta,
      txnType: mode,
      notes: notes.trim() || (mode === 'earn' ? 'Loyalty reward credited' : 'Loyalty points redeemed'),
    });
    if (res.ok) {
      showToast(`Loyalty points updated (New balance: ${res.data?.balanceAfter ?? 0} pts)`, 'success');
      setNotes('');
      loadHistory();
      onUpdated?.();
    } else {
      showToast(res.error || 'Failed to adjust loyalty points', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200 dark:border-slate-700 flex flex-col max-h-[85vh]">
        <div className="bg-gradient-to-r from-amber-600 to-orange-600 px-5 py-3.5 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5" />
            <h3 className="text-sm font-bold">Customer Loyalty Points &amp; Rewards</h3>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-full cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-amber-50/60 dark:bg-slate-800/70 border border-amber-200/70 dark:border-slate-700">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Customer</label>
              <select
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({(c as any).loyaltyPoints ?? (c as any).loyalty_points ?? 0} pts)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Points</label>
              <input
                type="number"
                min="1"
                value={points}
                onChange={(e) => setPoints(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Action</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setMode('earn')}
                  className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                    mode === 'earn' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700'
                  }`}
                >
                  <PlusCircle className="w-3.5 h-3.5" /> Award
                </button>
                <button
                  type="button"
                  onClick={() => setMode('redeem')}
                  className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                    mode === 'redeem' ? 'bg-rose-600 text-white border-rose-600' : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700'
                  }`}
                >
                  <MinusCircle className="w-3.5 h-3.5" /> Redeem
                </button>
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Notes</label>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Reason or invoice ref"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer">
                Apply Points Transaction
              </button>
            </div>
          </form>

          <div>
            <h4 className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase mb-2">Recent Loyalty Transactions</h4>
            <div className="space-y-1.5 max-h-60 overflow-y-auto">
              {history.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-400">No loyalty point transactions yet.</div>
              ) : (
                history.map((h) => (
                  <div key={h.id} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60 text-xs">
                    <div>
                      <div className="font-bold text-slate-800 dark:text-slate-100">{h.customer_name}</div>
                      <div className="text-[11px] text-slate-500">{h.notes || h.txn_type}</div>
                    </div>
                    <div className="text-end">
                      <div className={`font-mono font-bold ${h.points_delta >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {h.points_delta >= 0 ? `+${h.points_delta}` : h.points_delta} pts
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">Bal: {h.balance_after}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
