// src/features/pos/components/QuickCustomerModal.tsx — Quick Add Customer directly from POS billing
import React, { useState } from 'react';
import { UserPlus, X, Check, User } from 'lucide-react';
import { useToast } from '../../../shared/ui/Toast';
import { appApi } from '../../../shared/api';
import { usePosStore } from '../posStore';
import { toMinor } from '../../../../shared/money';

interface QuickCustomerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCustomerCreated: (newCustomer: { id: number; name: string }) => void;
}

export const QuickCustomerModal: React.FC<QuickCustomerModalProps> = ({
  isOpen,
  onClose,
  onCustomerCreated,
}) => {
  const { showToast } = useToast();
  const { setCustomer } = usePosStore();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [cnic, setCnic] = useState('');
  const [taxStatus, setTaxStatus] = useState<'Filer' | 'Non-Filer'>('Non-Filer');
  const [creditLimitStr, setCreditLimitStr] = useState('20000');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Customer name is required', 'error');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: name.trim(),
        phone: phone.trim(),
        cnicNo: cnic.trim(),
        taxStatus,
        creditLimitMinor: toMinor(creditLimitStr || 0),
        currentBalanceMinor: 0,
        isActive: true,
      };

      const res = await appApi.customers.create(payload);
      const newId = res.ok && res.data?.id ? res.data.id : Date.now();
      const customerName = name.trim();

      setCustomer(newId, customerName);
      onCustomerCreated({ id: newId, name: customerName });
      showToast(`Customer "${customerName}" added and selected!`, 'success');
      onClose();
    } catch (err: any) {
      showToast(err.message || 'Error saving customer', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-300">
        {/* Header */}
        <div className="bg-[#1D4ED8] px-5 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-blue-200" />
            <h3 className="text-sm font-bold">Quick Add New Customer</h3>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-full transition">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-3">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Customer Full Name *</label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Tariq Mehmood"
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold focus:ring-2 focus:ring-blue-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Phone Number</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0300-1234567"
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">CNIC Number</label>
              <input
                type="text"
                value={cnic}
                onChange={(e) => setCnic(e.target.value)}
                placeholder="35201-1234567-1"
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Tax Status</label>
              <select
                value={taxStatus}
                onChange={(e) => setTaxStatus(e.target.value as any)}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold bg-white focus:outline-none"
              >
                <option value="Non-Filer">Non-Filer</option>
                <option value="Filer">Filer</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Credit Limit (PKR)</label>
              <input
                type="number"
                value={creditLimitStr}
                onChange={(e) => setCreditLimitStr(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold font-mono focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
            >
              <Check className="w-4 h-4" />
              {loading ? 'Saving...' : 'Save & Select'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
