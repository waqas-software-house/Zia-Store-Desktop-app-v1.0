// src/features/contact/ContactScreen.tsx - Contact Us & Technical Support
import React from 'react';
import {
  Headphones,
  Phone,
  Mail,
  MapPin,
  Clock,
} from 'lucide-react';
import { WhatsAppIcon } from '../../shared/ui/icons/BrandIcons';
import { useUiStore } from '../../shared/stores/uiStore';

export const ContactScreen: React.FC = () => {
  const language = useUiStore((state) => state.language);
  const text = (en: string, ur: string) => language === 'ur' ? ur : en;
  return (
    <div dir={language === 'ur' ? 'rtl' : 'ltr'} className="flex-1 flex flex-col overflow-hidden p-3 gap-3 bg-[#F3F6FB]">
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <Headphones className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-800">{text('Technical Support & Contact', 'تکنیکی معاونت اور رابطہ')}</h2>
            <p className="text-xs text-slate-500"><bdi dir="ltr">24/7</bdi> {text('POS Assistance, hardware troubleshooting, and store queries', 'فروخت کے نظام، آلات کی خرابیوں اور اسٹور سے متعلق سوالات میں مدد')}</p>
          </div>
        </div>
      </div>

      <div className="flex-1 bg-white p-8 rounded-xl border border-slate-200 shadow-sm overflow-y-auto max-w-4xl mx-auto w-full">
        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-4">
            <h3 className="font-extrabold text-base text-slate-900 border-b pb-2">{text('Support Helpline', 'معاونت کی ہیلپ لائن')}</h3>
            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
              <Phone className="w-5 h-5 text-blue-600" />
              <div>
                <div className="text-[11px] font-bold text-slate-500 uppercase">{text('Emergency Support', 'ہنگامی معاونت')}</div>
                <div className="text-sm font-bold text-slate-900"><bdi dir="ltr">+92 300 1234567</bdi></div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-emerald-50 rounded-lg border border-emerald-200">
              <WhatsAppIcon className="w-5 h-5 shrink-0" />
              <div>
                <div className="text-[11px] font-bold text-emerald-800 uppercase">{text('WhatsApp Instant Support', 'واٹس ایپ پر فوری معاونت')}</div>
                <div className="text-sm font-bold text-emerald-900"><bdi dir="ltr">+92 345 9876543</bdi></div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
              <Mail className="w-5 h-5 text-indigo-600" />
              <div>
                <div className="text-[11px] font-bold text-slate-500 uppercase">{text('Email Assistance', 'ای میل سے معاونت')}</div>
                <div className="text-sm font-bold text-slate-900"><bdi dir="ltr">support@ziastore.pk</bdi></div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-extrabold text-base text-slate-900 border-b pb-2">{text('Store Headquarters', 'اسٹور کا مرکزی دفتر')}</h3>
            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
              <MapPin className="w-5 h-5 text-rose-600" />
              <div>
                <div className="text-[11px] font-bold text-slate-500 uppercase">{text('Store Address', 'اسٹور کا پتہ')}</div>
                <div className="text-xs font-semibold text-slate-800">
                  <bdi>{text('Main Bazaar, Malakand, Khyber Pakhtunkhwa, Pakistan', 'مین بازار، ملاکنڈ، خیبر پختونخوا، پاکستان')}</bdi>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
              <Clock className="w-5 h-5 text-amber-600" />
              <div>
                <div className="text-[11px] font-bold text-slate-500 uppercase">{text('Working Hours', 'اوقاتِ کار')}</div>
                <div className="text-xs font-semibold text-slate-800">
                  {text('Monday – Sunday:', 'پیر تا اتوار:')} <bdi dir="ltr">08:00 AM – 11:00 PM</bdi> {text('(Daily)', '(روزانہ)')}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
