// src/features/staff/components/StaffIdCardModal.tsx — Printable Employee ID Card
import React, { useRef } from 'react';
import { X, Printer, ShieldCheck, Phone, MapPin, Building2, Calendar } from 'lucide-react';

interface StaffIdCardModalProps {
  staff: any;
  onClose: () => void;
}

export const StaffIdCardModal: React.FC<StaffIdCardModalProps> = ({ staff, onClose }) => {
  const cardRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    window.print();
  };

  const idCode = `EMP-${String(staff.id).padStart(4, '0')}`;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-slate-900 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h3 className="text-sm font-bold tracking-wide uppercase">Employee ID Badge</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Badge</span>
            </button>
            <button
              onClick={onClose}
              className="p-1 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Card Preview Container */}
        <div className="p-6 bg-slate-100 flex flex-col items-center justify-center">
          {/* Printable Badge — Standard Portrait CR80 Ratio */}
          <div
            ref={cardRef}
            id="printable-id-card"
            className="w-[300px] bg-white rounded-xl shadow-xl overflow-hidden border border-slate-300 flex flex-col relative print:shadow-none print:border-black"
            style={{ minHeight: '440px' }}
          >
            {/* Top decorative banner */}
            <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white p-4 text-center relative overflow-hidden">
              <div className="absolute -right-6 -top-6 w-20 h-20 bg-blue-500/20 rounded-full blur-xl" />
              <div className="flex items-center justify-center gap-1.5 mb-1">
                <Building2 className="w-4 h-4 text-blue-400" />
                <span className="text-xs font-black tracking-widest uppercase">STORE POS ENTERPRISE</span>
              </div>
              <p className="text-[10px] text-blue-200 uppercase tracking-wider font-semibold">Official Staff Identification</p>
            </div>

            {/* Profile Photo */}
            <div className="flex flex-col items-center -mt-6 z-10">
              <div className="w-24 h-24 rounded-full border-4 border-white shadow-md overflow-hidden bg-slate-200 flex items-center justify-center">
                {staff.photo_path ? (
                  <img src={staff.photo_path} alt={staff.full_name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-extrabold text-2xl flex items-center justify-center">
                    {staff.full_name?.substring(0, 2).toUpperCase() || 'ST'}
                  </div>
                )}
              </div>

              <h4 className="mt-2 text-base font-extrabold text-slate-900 text-center px-4 leading-tight">
                {staff.full_name}
              </h4>
              <span className="mt-0.5 inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800">
                {staff.designation || 'Staff Member'}
              </span>
              <span className="text-[10px] font-mono font-bold text-slate-500 mt-0.5">
                Role: {staff.role || 'Cashier'}
              </span>
            </div>

            {/* Details Grid */}
            <div className="p-4 space-y-2 text-xs border-t border-slate-100 mt-3">
              <div className="flex justify-between items-center py-0.5 border-b border-slate-50">
                <span className="text-slate-500 text-[11px] font-medium flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-600" /> ID Number:
                </span>
                <span className="font-mono font-bold text-slate-900">{idCode}</span>
              </div>

              {staff.cnic_no && (
                <div className="flex justify-between items-center py-0.5 border-b border-slate-50">
                  <span className="text-slate-500 text-[11px] font-medium">CNIC:</span>
                  <span className="font-mono font-semibold text-slate-800">{staff.cnic_no}</span>
                </div>
              )}

              {staff.phone && (
                <div className="flex justify-between items-center py-0.5 border-b border-slate-50">
                  <span className="text-slate-500 text-[11px] font-medium flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-slate-400" /> Phone:
                  </span>
                  <span className="font-mono text-slate-800">{staff.phone}</span>
                </div>
              )}

              {staff.emergency_contact && (
                <div className="flex justify-between items-center py-0.5 border-b border-slate-50">
                  <span className="text-slate-500 text-[11px] font-medium">Emergency:</span>
                  <span className="font-mono text-rose-700 font-semibold">{staff.emergency_contact}</span>
                </div>
              )}

              {staff.join_date && (
                <div className="flex justify-between items-center py-0.5">
                  <span className="text-slate-500 text-[11px] font-medium flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" /> Member Since:
                  </span>
                  <span className="text-slate-700 font-medium">{staff.join_date}</span>
                </div>
              )}
            </div>

            {/* Barcode representation */}
            <div className="mt-auto bg-slate-50 p-3 text-center border-t border-slate-200">
              <div className="font-mono text-[9px] tracking-widest text-slate-400 uppercase">Authorized Personnel</div>
              <div className="h-7 w-48 mx-auto my-1 flex items-center justify-center gap-[3px]">
                {/* Visual barcode lines */}
                {[2, 1, 3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 4, 1, 2, 3, 1, 2, 1, 3, 2, 1, 2, 4, 1].map((w, i) => (
                  <span key={i} className="h-full bg-slate-800 rounded-sm" style={{ width: `${w}px` }} />
                ))}
              </div>
              <span className="text-[10px] font-mono font-bold text-slate-700">{idCode}</span>
            </div>
          </div>
        </div>

        {/* Footer controls */}
        <div className="px-6 py-3 bg-white border-t border-slate-200 flex justify-between items-center text-xs text-slate-500">
          <span>Standard badge size (credit card CR80). Ready for thermal or color inkjet printing.</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 border border-slate-300 rounded-lg hover:bg-slate-50 font-semibold text-slate-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
