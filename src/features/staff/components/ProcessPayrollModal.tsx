// src/features/staff/components/ProcessPayrollModal.tsx — Process & Pay Salary Modal
import React, { useState } from 'react';
import { X, CheckCircle2, AlertCircle, CreditCard, Banknote } from 'lucide-react';
import { formatMoney } from '../../../../shared/money';

interface ProcessPayrollModalProps {
  payrollItem: any;
  onClose: () => void;
  onConfirm: (staffId: number, monthYear: string, paymentMethod: string, notes?: string) => Promise<void>;
}

export const ProcessPayrollModal: React.FC<ProcessPayrollModalProps> = ({
  payrollItem,
  onClose,
  onConfirm,
}) => {
  const [paymentMethod, setPaymentMethod] = useState<string>('cash');
  const [notes, setNotes] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const handleProcess = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await onConfirm(payrollItem.staffId, payrollItem.monthYear, paymentMethod, notes);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to process salary payment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
        <div className="bg-emerald-800 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-300" />
            <h3 className="text-sm font-bold tracking-wide uppercase">Disburse & Pay Salary</h3>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-white/10 rounded-full transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleProcess} className="p-6 space-y-4 text-xs font-semibold text-slate-700">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <div className="flex justify-between items-center pb-2 border-b border-slate-200">
              <span className="text-slate-500">Employee:</span>
              <span className="font-extrabold text-sm text-slate-900">{payrollItem.staffName}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Period:</span>
              <span className="font-bold">{payrollItem.monthYear}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Basic Salary:</span>
              <span className="font-mono">{formatMoney(payrollItem.baseSalaryMinor || 0)}</span>
            </div>
            {payrollItem.commissionMinor > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Commission Earned:</span>
                <span className="font-mono">+{formatMoney(payrollItem.commissionMinor)}</span>
              </div>
            )}
            {payrollItem.advanceDeductionMinor > 0 && (
              <div className="flex justify-between text-rose-600">
                <span>Advances Deducted:</span>
                <span className="font-mono">-{formatMoney(payrollItem.advanceDeductionMinor)}</span>
              </div>
            )}
            <div className="flex justify-between items-center pt-2 border-t border-slate-200 text-sm font-extrabold text-slate-900">
              <span>Net Disbursement:</span>
              <span className="font-mono text-emerald-700 text-base">{formatMoney(payrollItem.netPayableMinor)}</span>
            </div>
          </div>

          <div>
            <label className="block mb-1 font-bold text-slate-800">Payment Mode *</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'cash', label: 'Cash', icon: Banknote },
                { id: 'bank_transfer', label: 'Bank Transfer', icon: CreditCard },
                { id: 'cheque', label: 'Cheque', icon: CreditCard },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-lg border text-xs font-bold transition ${
                    paymentMethod === m.id
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <m.icon className="w-4 h-4 mb-1" />
                  <span>{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block mb-1 font-bold text-slate-800">Payment Notes / Reference</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Bank Ref #TX-88291, Paid in cash drawer"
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
              className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg shadow-sm disabled:opacity-50 flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{loading ? 'Processing...' : 'Confirm & Disburse'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
