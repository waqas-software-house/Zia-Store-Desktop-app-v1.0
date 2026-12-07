import { PosValue, usePosLocale } from '../posLocale';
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
  const { copy, label, dir, ur } = usePosLocale();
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
      showToast(copy("Customer name is required", "کسٹمر کا نام ضروری ہے۔"), 'error');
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
      showToast(copy(`Customer "${customerName}" added and selected!`, `کسٹمر ${customerName} شامل اور منتخب ہو گیا۔`), 'success');
      onClose();
    } catch (err: any) {
      showToast(err.message || copy("Error saving customer", "کسٹمر محفوظ کرنے میں خرابی ہوئی۔"), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div dir={dir} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[calc(100dvh-2rem)] overflow-y-auto border border-slate-300">
        {/* Header */}
        <div className="bg-[#1D4ED8] px-5 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-blue-200" />
            <h3 className="text-sm font-bold">{label("Quick Add New Customer", "نیا کسٹمر فوری شامل کریں")}</h3>
          </div>
          <button onClick={onClose} aria-label={copy("Close", "بند کریں")} className="p-1 hover:bg-white/20 rounded-full transition">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-3">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">{label("Customer Full Name *", "کسٹمر کا پورا نام *")}</label>
            <input
              dir="auto"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={copy("e.g. Tariq Mehmood", "مثلاً طارق محمود")}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold focus:ring-2 focus:ring-blue-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">{label("Phone Number", "فون نمبر")}</label>
              <input
                dir="ltr"
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0300-1234567"
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">{label("CNIC Number", "شناختی کارڈ نمبر")}</label>
              <input
                dir="ltr"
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
              <label className="text-xs font-bold text-slate-700 block mb-1">{label("Tax Status", "ٹیکس کی حیثیت")}</label>
              <select
                value={taxStatus}
                onChange={(e) => setTaxStatus(e.target.value as any)}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold bg-white focus:outline-none"
              >
                <option value="Non-Filer">{copy("Non-Filer", "نان فائلر")}</option>
                <option value="Filer">{copy("Filer", "فائلر")}</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">{label("Credit Limit (PKR)", "ادھار کی حد (PKR)")}</label>
              <input
                dir="ltr"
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
              {label("Cancel", "منسوخ کریں")}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
            >
              <Check className="w-4 h-4" />
              {loading ? label('Saving...', 'محفوظ ہو رہا ہے…') : label('Save & Select', 'محفوظ اور منتخب کریں')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
