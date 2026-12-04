// src/features/customers/CustomerProfileModal.tsx — Full Udhar Customer Profile with CNIC OCR Integration
import React, { useState } from 'react';
import {
  User,
  Phone,
  CreditCard,
  Camera,
  X,
  Check,
  ShieldCheck,
  Sparkles,
  MapPin,
  FileText,
} from 'lucide-react';
import type { Customer } from '@shared/types';
import { toMinor, toMajor } from '@shared/money';
import { useToast } from '../../shared/ui/Toast';
import { soundPack } from '../../shared/lib/soundPack';
import { appApi } from '../../shared/api';
import { CnicScanModal } from './CnicScanModal';
import { ImageUploader } from '../../shared/ui/ImageUploader';

interface CustomerProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: Customer | null;
  onSaved: () => void;
}

export const CustomerProfileModal: React.FC<CustomerProfileModalProps> = ({
  isOpen,
  onClose,
  customer,
  onSaved,
}) => {
  const { showToast } = useToast();

  const [name, setName] = useState(customer?.name || '');
  const [fatherName, setFatherName] = useState(customer?.fatherName || '');
  const [cnicNo, setCnicNo] = useState(customer?.cnicNo || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [whatsapp, setWhatsapp] = useState(customer?.whatsapp || '');
  const [address, setAddress] = useState(customer?.address || '');
  const [guarantorName, setGuarantorName] = useState(customer?.guarantorName || '');
  const [guarantorPhone, setGuarantorPhone] = useState(customer?.guarantorPhone || '');
  const [creditLimitStr, setCreditLimitStr] = useState(
    customer ? String(toMajor(customer.creditLimitMinor || 0)) : '50000'
  );
  const [dueDays, setDueDays] = useState(customer?.dueDays ?? 30);
  const [taxStatus, setTaxStatus] = useState<'Filer' | 'Non-Filer'>(customer?.taxStatus || 'Non-Filer');
  const [photoPath, setPhotoPath] = useState<string | undefined>(customer?.photoPath);
  const [cnicFront, setCnicFront] = useState<string | undefined>(customer?.cnicFrontImage);
  const [cnicBack, setCnicBack] = useState<string | undefined>(customer?.cnicBackImage);

  // CNIC OCR modal state
  const [isCnicScanOpen, setIsCnicScanOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Customer name is required', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: Partial<Customer> = {
        name: name.trim(),
        fatherName: fatherName.trim(),
        cnicNo: cnicNo.trim(),
        phone: phone.trim(),
        whatsapp: whatsapp.trim() || phone.trim(),
        address: address.trim(),
        guarantorName: guarantorName.trim(),
        guarantorPhone: guarantorPhone.trim(),
        creditLimitMinor: toMinor(parseFloat(creditLimitStr) || 0),
        dueDays,
        taxStatus,
        photoPath,
        cnicFrontImage: cnicFront,
        cnicBackImage: cnicBack,
        isActive: true,
      };

      if (customer?.id) {
        await appApi.customers.update(customer.id, payload);
        showToast(`Updated profile for ${name}`, 'success');
      } else {
        await appApi.customers.create(payload);
        showToast(`Created new customer profile for ${name}!`, 'success');
      }

      soundPack.playScanSuccess();
      onSaved();
      onClose();
    } catch (err: any) {
      soundPack.playError();
      showToast(err.message || 'Error saving customer', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
        <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-300 flex flex-col max-h-[90vh]">
          {/* Header */}
          <div className="bg-[#1e3a8a] px-6 py-4 text-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <User className="w-5 h-5 text-blue-200" />
              <div>
                <h3 className="text-base font-extrabold">
                  {customer ? `Edit Udhar Profile: ${customer.name}` : 'New Customer (Udhar) Registration'}
                </h3>
                <p className="text-xs text-blue-200">
                  Full KYC profile with CNIC OCR detection, credit limit, and guarantor info
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1 hover:bg-white/20 rounded-full transition text-blue-200 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
            {/* Top row: Customer Avatar & CNIC OCR trigger banner */}
            <div className="flex gap-4 items-center">
              <div className="w-44 shrink-0">
                <ImageUploader
                  value={photoPath}
                  onChange={(val) => setPhotoPath(val || undefined)}
                  size="md"
                  preview="avatar"
                />
              </div>

              <div className="flex-1 bg-blue-50 border border-blue-200 rounded-xl p-3 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-blue-600" /> Auto-Detect via CNIC Scan
                  </div>
                  <div className="text-[11px] text-blue-700">
                    Extract name, father name, and CNIC number using offline OCR
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsCnicScanOpen(true)}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-2xs transition"
                >
                  Scan CNIC
                </button>
              </div>
            </div>

            {/* Name & Father Name */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Haji Muhammad Bilal"
                  className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-bold"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Father Name
                </label>
                <input
                  type="text"
                  value={fatherName}
                  onChange={(e) => setFatherName(e.target.value)}
                  placeholder="e.g. Abdul Samad"
                  className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-bold"
                />
              </div>
            </div>

            {/* CNIC, Phone, WhatsApp */}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  CNIC Number (13 Digits)
                </label>
                <input
                  type="text"
                  value={cnicNo}
                  onChange={(e) => setCnicNo(e.target.value)}
                  placeholder="15402-1234567-1"
                  className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-mono font-bold"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Phone Number *
                </label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0300-1234567"
                  className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-bold"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  WhatsApp Number
                </label>
                <input
                  type="text"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="0300-1234567"
                  className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-bold"
                />
              </div>
            </div>

            {/* Address */}
            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Shop # / Street, Bazar, Malakand"
                className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-medium"
              />
            </div>

            {/* Credit Limit & Terms */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Credit Limit (PKR)
                </label>
                <input
                  type="number"
                  value={creditLimitStr}
                  onChange={(e) => setCreditLimitStr(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-bold font-mono"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Payment Due Window (Days)
                </label>
                <input
                  type="number"
                  value={dueDays}
                  onChange={(e) => setDueDays(Number(e.target.value))}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-bold font-mono"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Tax Status
                </label>
                <select
                  value={taxStatus}
                  onChange={(e) => setTaxStatus(e.target.value as any)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold"
                >
                  <option value="Non-Filer">Non-Filer</option>
                  <option value="Filer">Filer</option>
                </select>
              </div>
            </div>

            {/* Guarantor Details */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Guarantor (Zamin) Full Name
                </label>
                <input
                  type="text"
                  value={guarantorName}
                  onChange={(e) => setGuarantorName(e.target.value)}
                  placeholder="e.g. Malik Arshad"
                  className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Guarantor Contact Number
                </label>
                <input
                  type="text"
                  value={guarantorPhone}
                  onChange={(e) => setGuarantorPhone(e.target.value)}
                  placeholder="0312-9876543"
                  className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-2 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition"
              >
                <Check className="w-4 h-4" />
                {customer ? 'Update Profile' : 'Save Customer'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* CNIC OCR Scan Modal */}
      <CnicScanModal
        isOpen={isCnicScanOpen}
        onClose={() => setIsCnicScanOpen(false)}
        onCnicDetected={(data) => {
          setCnicNo(data.cnicNo);
          if (data.name) setName(data.name);
          if (data.fatherName) setFatherName(data.fatherName);
          if (data.frontImage) setCnicFront(data.frontImage);
        }}
      />
    </>
  );
};
