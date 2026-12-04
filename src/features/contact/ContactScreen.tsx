// src/features/contact/ContactScreen.tsx - Contact Us & Technical Support
import React from 'react';
import {
  Headphones,
  Phone,
  Mail,
  MapPin,
  Clock,
  HelpCircle,
  ExternalLink,
} from 'lucide-react';
import { WhatsAppIcon } from '../../shared/ui/icons/BrandIcons';

export const ContactScreen: React.FC = () => {
  return (
    <div className="flex-1 flex flex-col overflow-hidden p-3 gap-3 bg-[#F3F6FB]">
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <Headphones className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-800">Technical Support & Contact</h2>
            <p className="text-xs text-slate-500">24/7 POS Assistance, hardware troubleshooting, and store queries</p>
          </div>
        </div>
      </div>

      <div className="flex-1 bg-white p-8 rounded-xl border border-slate-200 shadow-sm overflow-y-auto max-w-4xl mx-auto w-full">
        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-4">
            <h3 className="font-extrabold text-base text-slate-900 border-b pb-2">Support Helpline</h3>
            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
              <Phone className="w-5 h-5 text-blue-600" />
              <div>
                <div className="text-[11px] font-bold text-slate-500 uppercase">Emergency Support</div>
                <div className="text-sm font-mono font-bold text-slate-900">+92 300 1234567</div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-emerald-50 rounded-lg border border-emerald-200">
              <WhatsAppIcon className="w-5 h-5 shrink-0" />
              <div>
                <div className="text-[11px] font-bold text-emerald-800 uppercase">WhatsApp Instant Support</div>
                <div className="text-sm font-mono font-bold text-emerald-900">+92 345 9876543</div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
              <Mail className="w-5 h-5 text-indigo-600" />
              <div>
                <div className="text-[11px] font-bold text-slate-500 uppercase">Email Assistance</div>
                <div className="text-sm font-mono font-bold text-slate-900">support@ziastore.pk</div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-extrabold text-base text-slate-900 border-b pb-2">Store Headquarters</h3>
            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
              <MapPin className="w-5 h-5 text-rose-600" />
              <div>
                <div className="text-[11px] font-bold text-slate-500 uppercase">Store Address</div>
                <div className="text-xs font-semibold text-slate-800">
                  Main Bazaar, Malakand, Khyber Pakhtunkhwa, Pakistan
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
              <Clock className="w-5 h-5 text-amber-600" />
              <div>
                <div className="text-[11px] font-bold text-slate-500 uppercase">Working Hours</div>
                <div className="text-xs font-semibold text-slate-800">
                  Monday – Sunday: 08:00 AM – 11:00 PM (Daily)
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
