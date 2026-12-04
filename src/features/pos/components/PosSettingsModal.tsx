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

  const soundEventList: { id: SoundEvent; label: string; desc: string }[] = [
    { id: 'scanSuccess', label: 'Scan Success', desc: 'Pleasant chime when barcode matches' },
    { id: 'duplicateScan', label: 'Duplicate Item', desc: 'Double beep when item count increases' },
    { id: 'notFoundError', label: 'Not Found / Error', desc: 'Buzz tone when code not recognized' },
    { id: 'tileClick', label: 'Tile Click', desc: 'Gentle blip when product card clicked' },
    { id: 'qtyChange', label: 'Quantity Adjust', desc: 'Micro click on + or - button' },
    { id: 'remove', label: 'Item Removal', desc: 'Descending whoosh when row removed' },
    { id: 'paymentSuccess', label: 'Payment Success', desc: 'Cash register bell and chord' },
    { id: 'hold', label: 'Hold / Park', desc: 'Two-tone pause when invoice parked' },
    { id: 'expiryWarning', label: 'Expiry Alert', desc: 'Warning pulses for expired product' },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-300 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-slate-900 px-6 py-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <SettingsIcon className="w-5 h-5 text-teal-400" />
            <div>
              <h3 className="text-base font-extrabold">POS Terminal Settings & Policies</h3>
              <p className="text-xs text-slate-300">
                Configure workflow automation, printer drivers, sound effects, and manager rules
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/10 rounded-full transition text-slate-300 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab navigation */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 pt-2 shrink-0">
          {[
            { id: 'automation', label: 'Automation & Hardware', icon: Zap },
            { id: 'sounds', label: 'Sound Pack & Effects', icon: Volume2 },
            { id: 'policies', label: 'Manager PIN & Pricing', icon: ShieldCheck },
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
                <span className="font-bold block mb-0.5">End-of-Sale Automated Sequence</span>
                When payment completes, the terminal will seamlessly execute the checked steps below in real-time.
              </div>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white">
                <label className="flex items-center justify-between p-3 hover:bg-slate-50 cursor-pointer">
                  <div>
                    <div className="text-xs font-bold text-slate-900">Auto Print Thermal Receipt</div>
                    <div className="text-[11px] text-slate-500">Automatically send receipt to receipt printer on finish</div>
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
                    <div className="text-xs font-bold text-slate-900">Silent Print (Direct to Printer)</div>
                    <div className="text-[11px] text-slate-500">Bypass browser print dialog and route directly to default printer</div>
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
                    <div className="text-xs font-bold text-slate-900">Kick Cash Drawer on Payment</div>
                    <div className="text-[11px] text-slate-500">Send pulse to cash drawer RJ11/USB port on cash sales</div>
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
                    <div className="text-xs font-bold text-slate-900">Auto Advance to Next Invoice</div>
                    <div className="text-[11px] text-slate-500">Automatically increment invoice # and clear cart for next customer</div>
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
                    <div className="text-xs font-bold text-slate-900">Keep Barcode Field Always Focused</div>
                    <div className="text-[11px] text-slate-500">Ensures scanner wedge inputs never miss keystrokes</div>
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
                    <div className="text-xs font-bold text-slate-900">Auto Qty on Barcode Scan</div>
                    <div className="text-xs text-slate-600">Automatically increment quantity by 1 when scanning the same barcode repeatedly</div>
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
                    <div className="text-xs font-bold text-slate-900">Merge Duplicate Barcodes</div>
                    <div className="text-[11px] text-slate-500">Scanning existing product increments qty instead of new row</div>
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
                      One-Enter Mode (Fast Checkout)
                    </div>
                    <div className="text-[11px] text-slate-500">Pressing Enter on an empty barcode immediately finishes the sale as exact cash</div>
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
                    <div className="text-xs font-bold text-slate-900">Grand Total Rounding Rule</div>
                    <div className="text-[11px] text-slate-500">Round final payable total to avoid small coin friction</div>
                  </div>
                  <select
                    value={roundGrandTotal}
                    onChange={(e) => setRoundGrandTotal(e.target.value as any)}
                    className="px-2.5 py-1 text-xs font-bold border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="off">Off (Exact Paisa)</option>
                    <option value="1">Round to nearest Rs 1</option>
                    <option value="5">Round to nearest Rs 5</option>
                    <option value="10">Round to nearest Rs 10</option>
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
                    <span className="text-xs font-bold text-slate-800">Master Sound System</span>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={soundEnabled}
                      onChange={(e) => setSoundEnabled(e.target.checked)}
                      className="w-4 h-4 rounded text-teal-600"
                    />
                    <span>{soundEnabled ? 'Enabled' : 'Muted'}</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">
                      Volume: {Math.round(volume * 100)}%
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
                      Sound Theme / Style
                    </label>
                    <select
                      value={profile}
                      disabled={!soundEnabled}
                      onChange={(e) => setProfile(e.target.value as any)}
                      className="w-full border rounded-lg px-2.5 py-1 text-xs font-semibold bg-white"
                    >
                      <option value="modern">Modern Studio (Polished Sine)</option>
                      <option value="classic">Classic Retail (Sharp Square)</option>
                      <option value="subtle">Subtle / Soft (Whisper Sine)</option>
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
                        title="Test sound effect"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        Test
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
                <span className="text-xs font-bold text-slate-800 block">Supervisor / Manager PIN</span>
                <p className="text-[11px] text-slate-500">
                  Used to authorize permission-gated actions such as changing unit price (F3), selling expired items, and overriding credit limits.
                </p>
                <div className="flex gap-2 max-w-xs">
                  <input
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
                      showToast('Manager PIN updated successfully!', 'success');
                    }}
                    className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition"
                  >
                    Save PIN
                  </button>
                </div>
              </div>

              {/* Expiry Policy */}
              <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3">
                <span className="text-xs font-bold text-slate-800 block">
                  Product Expiry & FEFO Handling
                </span>
                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <div className="text-xs font-bold text-slate-800">
                      Strictly Block Sale of Expired Items
                    </div>
                    <div className="text-[11px] text-slate-500">
                      When enabled, scanning or adding expired items is completely prohibited. When disabled, warns and requires Manager PIN.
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
                <span className="text-xs font-bold text-slate-800 block">Active Price Tier</span>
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
                      {tier} Pricing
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
              showToast('Settings restored to defaults', 'info');
            }}
            className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 font-semibold"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" /> Save & Close
          </button>
        </div>
      </div>
    </div>
  );
};
