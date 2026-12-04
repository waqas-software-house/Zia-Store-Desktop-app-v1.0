// src/features/staff/components/RecordAdvanceModal.tsx — Grant Salary Advance
import React, { useState } from 'react';
import { X, DollarSign, AlertCircle, Calendar } from 'lucide-react';
import { toMinor, formatMoney } from '../../../../shared/money';

interface RecordAdvanceModalProps {
  staffList: any[];
  defaultStaffId?: number;
  onClose: () => void;
  onSubmit: (staffId: number, amountMinor: number, notes?: string) => Promise<void>;
}

export const RecordAdvanceModal: React.FC<RecordAdvanceModalProps> = ({
  staffList,
  defaultStaffId,
  onClose,
  onSubmit,
}) => {
  const [staffId, setStaffId] = useState<number>(defaultStaffId || (staffList[0]?.id ?? 1));
  const [amountRupees, setAmountRupees] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const selectedStaff = staffList.find((s) => s.id === staffId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const val = parseFloat(amountRupees);
    if (isNaN(val) || val <= 0) {
      setError('Please enter a valid positive advance amount');
      return;
    }

    const minor = toMinor(val);
    setLoading(true);
    try {
      await onSubmit(staffId, minor, notes);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to record salary advance');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
        <div className="bg-[#0f3b7d] px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-400" />
            <h3 className="text-sm font-bold tracking-wide uppercase">Issue Salary Advance</h3>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-white/10 rounded-full transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs font-semibold text-slate-700">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block mb-1 font-bold text-slate-800">Select Employee *</label>
            <select
              value={staffId}
              onChange={(e) => setStaffId(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-medium"
            >
              {staffList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name} ({s.designation || 'Staff'}) — Base: {formatMoney(s.salary_minor || 0)}
                </option>
              ))}
            </select>
          </div>

          {selectedStaff && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-600 space-y-1">
              <div className="flex justify-between">
                <span>Monthly Base Salary:</span>
                <span className="font-mono font-bold text-slate-800">{formatMoney(selectedStaff.salary_minor || 0)}</span>
              </div>
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>Employee Phone:</span>
                <span>{selectedStaff.phone || 'N/A'}</span>
              </div>
            </div>
          )}

          <div>
            <label className="block mb-1 font-bold text-slate-800">Advance Amount (PKR) *</label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 font-bold text-slate-400">Rs</span>
              <input
                type="number"
                min="100"
                step="50"
                required
                value={amountRupees}
                onChange={(e) => setAmountRupees(e.target.value)}
                placeholder="e.g. 5000"
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg font-mono text-sm font-bold text-slate-900 focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <p className="text-[10px] text-slate-400 mt-1">This will deduct immediately from cash register / cash book.</p>
          </div>

          <div>
            <label className="block mb-1 font-bold text-slate-800">Notes / Reason for Advance</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Family medical emergency, Eid bonus advance"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-normal"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border text-slate-700 font-semibold rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm disabled:opacity-50"
            >
              {loading ? 'Recording...' : 'Grant & Record Advance'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
