import { PosValue, usePosLocale } from '../posLocale';
// src/features/pos/components/PosSettingsModal.tsx — POS Automation & Sound Configuration Modal
import React, { useState } from 'react';
import {
  Settings as SettingsIcon,
  Volume2,
  VolumeX,
  Printer,
  ShieldCheck,
  Play,
  RotateCcw,
  X,
  Check,
  Zap,
} from 'lucide-react';
import { usePosSettingsStore } from '../../../shared/stores/posSettingsStore';
import { useSoundStore, type SoundEvent } from '../../../shared/stores/soundStore';
import { useToast } from '../../../shared/ui/Toast';
import { usePosStore } from '../posStore';

interface PosSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PosSettingsModal: React.FC<PosSettingsModalProps> = ({ isOpen, onClose }) => {
  const { copy, label, dir, ur } = usePosLocale();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'automation' | 'sounds' | 'policies'>('automation');
  const { autoQty, setAutoQty } = usePosStore();

  const {
    autoPrintOnPayment,
    setAutoPrintOnPayment,
    silentPrint,
    setSilentPrint,
    drawerKick,
    setDrawerKick,
    autoOpenNextInvoice,
    setAutoOpenNextInvoice,
    focusBarcodeInput,
    setFocusBarcodeInput,
    blockExpiredSale,
    setBlockExpiredSale,
    managerPin,
    setManagerPin,
    activePriceTier,
    setActivePriceTier,
    duplicateMerge,
    setDuplicateMerge,
    oneEnterMode,
    setOneEnterMode,
    roundGrandTotal,
    setRoundGrandTotal,
    resetDefaults,
  } = usePosSettingsStore();

  const {
    enabled: soundEnabled,
    setEnabled: setSoundEnabled,
    volume,
    setVolume,
    profile,
    setProfile,
    events,
    setEventEnabled,
    playSound,
  } = useSoundStore();

  const [pinInput, setPinInput] = useState(managerPin);

  if (!isOpen) return null;

  const soundEventList: { id: SoundEvent; label: React.ReactNode; desc: React.ReactNode }[] = [
    { id: 'scanSuccess', label: label('Scan Success', 'اسکین کامیاب'), desc: label('Pleasant chime when barcode matches', 'بارکوڈ ملنے پر نرم گھنٹی') },
    { id: 'duplicateScan', label: label('Duplicate Item', 'آئٹم دوبارہ شامل'), desc: label('Double beep when item count increases', 'مقدار بڑھنے پر دو بیپ') },
    { id: 'notFoundError', label: label('Not Found / Error', 'نہیں ملا / خرابی'), desc: label('Buzz tone when code not recognized', 'کوڈ نہ ملنے پر بھنبھناہٹ') },
    { id: 'tileClick', label: label('Tile Click', 'پروڈکٹ کارڈ پر کلک'), desc: label('Gentle blip when product card clicked', 'پروڈکٹ کارڈ منتخب ہونے پر ہلکی آواز') },
    { id: 'qtyChange', label: label('Quantity Adjust', 'مقدار کی تبدیلی'), desc: label('Micro click on + or - button', 'جمع یا تفریق کے بٹن پر ہلکی کلک') },
    { id: 'remove', label: label('Item Removal', 'آئٹم ہٹانا'), desc: label('Descending whoosh when row removed', 'سطر ہٹنے پر گھٹتی ہوئی آواز') },
    { id: 'paymentSuccess', label: label('Payment Success', 'ادائیگی کامیاب'), desc: label('Cash register bell and chord', 'کیش رجسٹر کی گھنٹی اور دھن') },
    { id: 'hold', label: label('Hold / Park', 'انوائس روکنا'), desc: label('Two-tone pause when invoice parked', 'انوائس رکنے پر دو سروں کی آواز') },
    { id: 'expiryWarning', label: label('Expiry Alert', 'میعاد کی تنبیہ'), desc: label('Warning pulses for expired product', 'میعاد ختم شدہ پروڈکٹ پر بار بار انتباہ') },
  ];

  return (
    <div dir={dir} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-300 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-slate-900 px-6 py-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <SettingsIcon className="w-5 h-5 text-teal-400" />
            <div>
              <h3 className="text-base font-extrabold">{label("POS Terminal Settings & Policies", "پوائنٹ آف سیل کی ترتیبات اور پالیسیاں")}</h3>
              <p className="text-xs text-slate-300">
                {label("Configure workflow automation, printer drivers, sound effects, and manager rules", "خودکار طریقۂ کار، پرنٹر، آوازوں اور منیجر کے قواعد کی ترتیبات")}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={copy("Close", "بند کریں")}
            className="p-1 hover:bg-white/10 rounded-full transition text-slate-300 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab navigation */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 pt-2 shrink-0">
          {[
            { id: 'automation', label: label('Automation & Hardware', 'خودکار کارروائیاں اور ہارڈویئر'), icon: Zap },
            { id: 'sounds', label: label('Sound Pack & Effects', 'آوازیں اور صوتی اثرات'), icon: Volume2 },
            { id: 'policies', label: label('Manager PIN & Pricing', 'منیجر پن اور قیمتیں'), icon: ShieldCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const isSel = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold border-b-2 transition ${
                  isSel
                    ? 'border-teal-600 text-teal-700 bg-white rounded-t-lg'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          {/* Tab 1: Automation */}
          {activeTab === 'automation' && (
            <div className="space-y-4">
              <div className="bg-teal-50 border border-teal-200 rounded-xl p-3 text-xs text-teal-900">
                <span className="font-bold block mb-0.5">{label("End-of-Sale Automated Sequence", "فروخت مکمل ہونے پر خودکار کارروائیاں")}</span>
                {label("When payment completes, the terminal will seamlessly execute the checked steps below in real-time.", "ادائیگی مکمل ہوتے ہی منتخب کارروائیاں خود بخود ہوں گی۔")}
              </div>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white">
                <label className="flex items-center justify-between p-3 hover:bg-slate-50 cursor-pointer">
                  <div>
                    <div className="text-xs font-bold text-slate-900">{label("Auto Print Thermal Receipt", "تھرمل رسید خودکار پرنٹ کریں")}</div>
                    <div className="text-[11px] text-slate-500">{label("Automatically send receipt to receipt printer on finish", "فروخت مکمل ہونے پر رسید خود بخود پرنٹر کو بھیجیں")}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoPrintOnPayment}
                    onChange={(e) => setAutoPrintOnPayment(e.target.checked)}
                    className="w-4 h-4 rounded text-teal-600 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between p-3 hover:bg-slate-50 cursor-pointer">
                  <div>
                    <div className="text-xs font-bold text-slate-900">{label("Silent Print (Direct to Printer)", "براہِ راست پرنٹ (بغیر مکالمے کے)")}</div>
                    <div className="text-[11px] text-slate-500">{label("Bypass browser print dialog and route directly to default printer", "براؤزر کی پرنٹ ونڈو کے بغیر رسید مقررہ پرنٹر کو بھیجیں")}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={silentPrint}
                    onChange={(e) => setSilentPrint(e.target.checked)}
                    className="w-4 h-4 rounded text-teal-600 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between p-3 hover:bg-slate-50 cursor-pointer">
                  <div>
                    <div className="text-xs font-bold text-slate-900">{label("Kick Cash Drawer on Payment", "ادائیگی پر نقد دراز کھولیں")}</div>
                    <div className="text-[11px] text-slate-500">{label("Send pulse to cash drawer RJ11/USB port on cash sales", "نقد فروخت پر دراز کی RJ11/USB پورٹ کو سگنل بھیجیں")}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={drawerKick}
                    onChange={(e) => setDrawerKick(e.target.checked)}
                    className="w-4 h-4 rounded text-teal-600 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between p-3 hover:bg-slate-50 cursor-pointer">
                  <div>
                    <div className="text-xs font-bold text-slate-900">{label("Auto Advance to Next Invoice", "خودکار طور پر اگلی انوائس کھولیں")}</div>
                    <div className="text-[11px] text-slate-500">{label("Automatically increment invoice # and clear cart for next customer", "انوائس نمبر بڑھائیں اور اگلے کسٹمر کے لیے کارٹ خالی کریں")}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoOpenNextInvoice}
                    onChange={(e) => setAutoOpenNextInvoice(e.target.checked)}
                    className="w-4 h-4 rounded text-teal-600 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between p-3 hover:bg-slate-50 cursor-pointer">
                  <div>
                    <div className="text-xs font-bold text-slate-900">{label("Keep Barcode Field Always Focused", "بارکوڈ خانہ ہمیشہ فوکس میں رکھیں")}</div>
                    <div className="text-[11px] text-slate-500">{label("Ensures scanner wedge inputs never miss keystrokes", "اسکینر سے آنے والا کوئی حرف چھوٹنے نہ دیں")}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={focusBarcodeInput}
                    onChange={(e) => setFocusBarcodeInput(e.target.checked)}
                    className="w-4 h-4 rounded text-teal-600 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between p-3 hover:bg-slate-50 cursor-pointer">
                  <div>
                    <div className="text-xs font-bold text-slate-900">{label("Auto Qty on Barcode Scan", "بارکوڈ اسکین پر خودکار مقدار")}</div>
                    <div className="text-xs text-slate-600">{label("Automatically increment quantity by 1 when scanning the same barcode repeatedly", "ایک ہی بارکوڈ دوبارہ اسکین کرنے پر مقدار میں 1 کا اضافہ کریں")}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoQty}
                    onChange={(e) => setAutoQty(e.target.checked)}
                    className="w-4 h-4 rounded text-teal-600 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between p-3 hover:bg-slate-50 cursor-pointer">
                  <div>
                    <div className="text-xs font-bold text-slate-900">{label("Merge Duplicate Barcodes", "دہرائے گئے بارکوڈ یکجا کریں")}</div>
                    <div className="text-[11px] text-slate-500">{label("Scanning existing product increments qty instead of new row", "موجودہ پروڈکٹ دوبارہ اسکین کرنے پر نئی سطر کے بجائے مقدار بڑھائیں")}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={duplicateMerge}
                    onChange={(e) => setDuplicateMerge(e.target.checked)}
                    className="w-4 h-4 rounded text-teal-600 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between p-3 hover:bg-slate-50 cursor-pointer bg-emerald-50/40">
                  <div>
                    <div className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-emerald-600" />
                      {label("One-Enter Mode (Fast Checkout)", "ایک کلید سے فوری ادائیگی")}
                    </div>
                    <div className="text-[11px] text-slate-500">{label("Pressing Enter on an empty barcode immediately finishes the sale as exact cash", "خالی بارکوڈ خانے میں Enter دبانے پر عین مطلوبہ نقد رقم سے فروخت مکمل کریں")}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={oneEnterMode}
                    onChange={(e) => setOneEnterMode(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-600 cursor-pointer"
                  />
                </label>

                <div className="p-3 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-slate-900">{label("Grand Total Rounding Rule", "کل رقم کو گول کرنے کا اصول")}</div>
                    <div className="text-[11px] text-slate-500">{label("Round final payable total to avoid small coin friction", "چھوٹے سکوں کی ضرورت کم کرنے کے لیے قابلِ ادائیگی رقم کو گول کریں")}</div>
                  </div>
                  <select
                    value={roundGrandTotal}
                    onChange={(e) => setRoundGrandTotal(e.target.value as any)}
                    className="px-2.5 py-1 text-xs font-bold border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="off">{copy("Off (Exact Paisa)", "بند (عین پیسے)")}</option>
                    <option value="1">{copy("Round to nearest Rs 1", "قریب ترین 1 روپیہ")}</option>
                    <option value="5">{copy("Round to nearest Rs 5", "قریب ترین 5 روپے")}</option>
                    <option value="10">{copy("Round to nearest Rs 10", "قریب ترین 10 روپے")}</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Sound Pack */}
          {activeTab === 'sounds' && (
            <div className="space-y-4">
              {/* Sound Controls Header */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {soundEnabled ? (
                      <Volume2 className="w-5 h-5 text-teal-600" />
                    ) : (
                      <VolumeX className="w-5 h-5 text-slate-400" />
                    )}
                    <span className="text-xs font-bold text-slate-800">{label("Master Sound System", "صوتی نظام")}</span>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={soundEnabled}
                      onChange={(e) => setSoundEnabled(e.target.checked)}
                      className="w-4 h-4 rounded text-teal-600"
                    />
                    <span>{soundEnabled ? label('Enabled', 'فعال') : label('Muted', 'خاموش')}</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">
                      {label("Volume:", "آواز کی سطح:")} {Math.round(volume * 100)}%
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={volume}
                      disabled={!soundEnabled}
                      onChange={(e) => setVolume(parseFloat(e.target.value))}
                      className="w-full accent-teal-600 cursor-pointer"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">
                      {label("Sound Theme / Style", "آواز کا انداز")}
                    </label>
                    <select
                      value={profile}
                      disabled={!soundEnabled}
                      onChange={(e) => setProfile(e.target.value as any)}
                      className="w-full border rounded-lg px-2.5 py-1 text-xs font-semibold bg-white"
                    >
                      <option value="modern">{copy("Modern Studio (Polished Sine)", "جدید اسٹوڈیو (ہموار لہجہ)")}</option>
                      <option value="classic">{copy("Classic Retail (Sharp Square)", "روایتی دکان (تیز لہجہ)")}</option>
                      <option value="subtle">{copy("Subtle / Soft (Whisper Sine)", "مدھم (نرم لہجہ)")}</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Per-Event Toggles with Test Buttons */}
              <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 bg-white">
                {soundEventList.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-2.5 px-3 flex items-center justify-between hover:bg-slate-50"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-800">{ev.label}</div>
                      <div className="text-[11px] text-slate-500">{ev.desc}</div>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => playSound(ev.id)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-teal-50 hover:text-teal-700 rounded-lg text-xs font-bold flex items-center gap-1 transition"
                        title={copy("Test sound effect", "آواز آزمائیں")}
                      >
                        <Play className="w-3 h-3 fill-current" />
                        {label("Test", "آزمائیں")}
                      </button>
                      <input
                        type="checkbox"
                        checked={events[ev.id]}
                        onChange={(e) => setEventEnabled(ev.id, e.target.checked)}
                        className="w-4 h-4 rounded text-teal-600 cursor-pointer"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab 3: Policies & Manager PIN */}
          {activeTab === 'policies' && (
            <div className="space-y-4">
              {/* Manager PIN */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <span className="text-xs font-bold text-slate-800 block">{label("Supervisor / Manager PIN", "نگران / منیجر کا پن")}</span>
                <p className="text-[11px] text-slate-500">
                  {label("Used to authorize permission-gated actions such as changing unit price (F3), selling expired items, and overriding credit limits.", "قیمت بدلنے (F3)، میعاد ختم شدہ اشیا بیچنے اور ادھار کی حد بڑھانے جیسے اقدامات کی منظوری کے لیے استعمال ہوتا ہے۔")}
                </p>
                <div className="flex gap-2 max-w-xs">
                  <input
                    dir="ltr"
                    type="password"
                    maxLength={6}
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                    placeholder="1234"
                    className="border border-slate-300 rounded-xl px-3 py-1.5 text-sm font-bold font-mono tracking-widest text-center"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setManagerPin(pinInput);
                      showToast(copy("Manager PIN updated successfully!", "منیجر کا پن بدل دیا گیا۔"), 'success');
                    }}
                    className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition"
                  >
                    {label("Save PIN", "پن محفوظ کریں")}
                  </button>
                </div>
              </div>

              {/* Expiry Policy */}
              <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3">
                <span className="text-xs font-bold text-slate-800 block">
                  {label("Product Expiry & FEFO Handling", "میعاد اور پہلے ختم ہونے والی اشیا کا انتظام")}
                </span>
                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <div className="text-xs font-bold text-slate-800">
                      {label("Strictly Block Sale of Expired Items", "میعاد ختم شدہ اشیا کی فروخت روکیں")}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {label("When enabled, scanning or adding expired items is completely prohibited. When disabled, warns and requires Manager PIN.", "فعال ہونے پر میعاد ختم شدہ اشیا اسکین یا شامل نہیں ہو سکتیں۔ غیر فعال ہونے پر انتباہ اور منیجر کا پن درکار ہے۔")}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={blockExpiredSale}
                    onChange={(e) => setBlockExpiredSale(e.target.checked)}
                    className="w-4 h-4 rounded text-teal-600 cursor-pointer"
                  />
                </label>
              </div>

              {/* Price Tier */}
              <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-2">
                <span className="text-xs font-bold text-slate-800 block">{label("Active Price Tier", "موجودہ قیمت کا درجہ")}</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['retail', 'wholesale', 'special'] as const).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setActivePriceTier(tier)}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold capitalize transition ${
                        activePriceTier === tier
                          ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {tier === 'wholesale' ? label('Wholesale Pricing', 'تھوک قیمت') : label('Retail Pricing', 'پرچون قیمت')}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex justify-between items-center shrink-0">
          <button
            type="button"
            onClick={() => {
              resetDefaults();
              showToast(copy("Settings restored to defaults", "طے شدہ ترتیبات بحال ہو گئیں۔"), 'info');
            }}
            className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 font-semibold"
          >
            <RotateCcw className="w-3.5 h-3.5" /> {label("Reset Defaults", "طے شدہ ترتیبات بحال کریں")}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" /> {label("Save & Close", "محفوظ کر کے بند کریں")}
          </button>
        </div>
      </div>
    </div>
  );
};
