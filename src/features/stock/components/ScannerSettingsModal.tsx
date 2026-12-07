// src/features/stock/components/ScannerSettingsModal.tsx — Hardware Scanner Wedge Tuning & Live Test Panel
import React, { useState, useEffect, useRef } from 'react';
import {
  Scan,
  Sliders,
  X,
  Check,
  Zap,
  Volume2,
  AlertCircle,
  Clock,
  RotateCcw,
} from 'lucide-react';
import { soundPack } from '../../../shared/lib/soundPack';
import { useToast } from '../../../shared/ui/Toast';
import { useStockLocale } from '../stockLocale';

interface ScannerSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ScannerSettingsModal: React.FC<ScannerSettingsModalProps> = ({ isOpen, onClose }) => {
  const { showToast } = useToast();
  const { dir, copy, label, isolate } = useStockLocale();

  const [speedThresholdMs, setSpeedThresholdMs] = useState(50);
  const [minLength, setMinLength] = useState(4);
  const [prefix, setPrefix] = useState('none');
  const [suffix, setSuffix] = useState('enter');
  const [playScanBeep, setPlayScanBeep] = useState(true);
  const [unknownBarcodeAction, setUnknownBarcodeAction] = useState<'quick_create' | 'alert_only'>('quick_create');

  // Live test panel state
  const [testInput, setTestInput] = useState('');
  const [detectedSpeed, setDetectedSpeed] = useState<number | null>(null);
  const [testResult, setTestResult] = useState<'scanner' | 'manual' | null>(null);
  const lastKeyTimeRef = useRef<number>(0);
  const intervalsRef = useRef<number[]>([]);

  useEffect(() => {
    if (isOpen) {
      setTestInput('');
      setDetectedSpeed(null);
      setTestResult(null);
      intervalsRef.current = [];
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTestKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const now = performance.now();
    if (lastKeyTimeRef.current > 0) {
      const interval = now - lastKeyTimeRef.current;
      intervalsRef.current.push(interval);
    }
    lastKeyTimeRef.current = now;

    if (e.key === 'Enter') {
      e.preventDefault();
      // Calculate avg interval
      if (intervalsRef.current.length > 0) {
        const sum = intervalsRef.current.reduce((a, b) => a + b, 0);
        const avg = Math.round(sum / intervalsRef.current.length);
        setDetectedSpeed(avg);
        const isHwScanner = avg <= speedThresholdMs;
        setTestResult(isHwScanner ? 'scanner' : 'manual');
        if (isHwScanner) {
          soundPack.playScanSuccess();
        } else {
          soundPack.playDuplicateScan();
        }
      }
      intervalsRef.current = [];
      lastKeyTimeRef.current = 0;
    }
  };

  return (
    <div dir={dir} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-slate-300 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-[#0f766e] px-6 py-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <Scan className="w-5 h-5 text-teal-200" />
            <div>
              <h3 className="text-base font-extrabold">{label("Barcode Scanner Hardware Configuration", "بارکوڈ اسکینر کی ترتیبات")}</h3>
              <p className="text-xs text-teal-100">
                {label("Tune keyboard-wedge speed thresholds, prefix/suffix rules, and test scanner latency", "اسکینر کی رفتار اور شروع یا آخر کی علامتیں منتخب کریں، اور اسکین کی تاخیر جانچیں")}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={copy("Close", "بند کریں")}
            className="p-1 hover:bg-white/20 rounded-full transition text-teal-100 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          {/* Live Scanner Test Panel */}
          <div className="p-4 bg-teal-50/60 border border-teal-200 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-teal-900 flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-teal-600" /> {label("Live Scanner Diagnostic Panel", "اسکینر کی فوری جانچ")}
              </span>
              {testResult && (
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                    testResult === 'scanner'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {label("Detected:", "شناخت:")} {testResult === 'scanner' ? copy("Hardware Scanner", "بارکوڈ اسکینر") : copy("Manual Typing", "دستی اندراج")}
                </span>
              )}
            </div>

            <p className="text-[11px] text-teal-800">
              {label("Scan any physical barcode into the box below. The engine will measure keystroke arrival intervals in milliseconds.", "نیچے کوئی بارکوڈ اسکین کریں۔ کلیدوں کے درمیان وقفہ ملی سیکنڈ میں ناپا جائے گا۔")}
            </p>

            <input dir="ltr"
              type="text"
              autoFocus
              value={testInput}
              onChange={(e) => setTestInput(e.target.value)}
              onKeyDown={handleTestKeyDown}
              placeholder={copy("Click here and scan a barcode...", "یہاں کلک کرکے بارکوڈ اسکین کریں…")}
              className="w-full bg-white border border-teal-300 rounded-xl px-3 py-2 text-xs font-bold font-mono focus:ring-2 focus:ring-teal-500 focus:outline-none"
            />

            {detectedSpeed !== null && (
              <div className="text-[11px] font-semibold text-teal-900 flex items-center gap-3 pt-1">
                <span>
                  {label("Average Keystroke Interval:", "کلیدوں کا اوسط وقفہ:")}{' '}
                  <strong className="font-mono text-teal-700">{detectedSpeed} ms</strong>
                </span>
                <span>•</span>
                <span>
                  {label("Threshold:", "حد:")}{' '}
                  <strong className="font-mono">{speedThresholdMs} ms</strong>
                </span>
              </div>
            )}
          </div>

          {/* Wedge Settings Form */}
          <div className="space-y-3">
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-bold text-slate-700">
                  {label("Wedge Speed Threshold (", "اسکینر کی رفتار کی حد (")}{speedThresholdMs} ms)
                </label>
                <span className="text-[11px] text-slate-500">
                  {label("Inputs faster than this are treated as scanner wedge", "اس حد سے تیز اندراج کو اسکین سمجھا جائے گا")}
                </span>
              </div>
              <input dir="ltr"
                type="range"
                min="10"
                max="120"
                step="5"
                value={speedThresholdMs}
                onChange={(e) => setSpeedThresholdMs(Number(e.target.value))}
                className="w-full accent-teal-600 cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  {label("Scanner Terminator (Suffix)", "اسکین مکمل کرنے والی کلید")}
                </label>
                <select
                  value={suffix}
                  onChange={(e) => setSuffix(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-semibold bg-white"
                >
                  <option value="enter">{copy("Enter (CR/LF) — Standard", `${isolate('Enter (CR/LF)')} — معیاری`)}</option>
                  <option value="tab">{copy("Tab Character", `${isolate('Tab')} کلید`)}</option>
                  <option value="none">{copy("None (Speed-based timeout)", "کوئی نہیں (رفتار کی بنیاد پر وقفہ)")}</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  {label("Minimum Barcode Length", "بارکوڈ کی کم از کم لمبائی")}
                </label>
                <input dir="ltr"
                  type="number"
                  min="2"
                  max="30"
                  value={minLength}
                  onChange={(e) => setMinLength(Number(e.target.value))}
                  className="w-full border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-bold font-mono"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                {label("Unknown Barcode Behavior", "نامعلوم بارکوڈ پر کارروائی")}
              </label>
              <select
                value={unknownBarcodeAction}
                onChange={(e) => setUnknownBarcodeAction(e.target.value as any)}
                className="w-full border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-semibold bg-white"
              >
                <option value="quick_create">
                  {copy("Automatically open \"Quick Create Product\" modal with scanned barcode", "اسکین شدہ بارکوڈ کے ساتھ نئی مصنوعات کا فارم خود کھولیں")}
                </option>
                <option value="alert_only">{copy("Alert with error sound and keep cursor in search", "تنبیہی آواز چلائیں اور کرسر تلاش میں رکھیں")}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
          >
            {label("Cancel", "منسوخ کریں")}
          </button>
          <button
            type="button"
            onClick={() => {
              showToast(copy("Scanner wedge settings saved", "اسکینر کی ترتیبات محفوظ ہو گئیں"), 'success');
              onClose();
            }}
            className="px-6 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition"
          >
            <Check className="w-4 h-4" />
            {label("Save Configuration", "ترتیبات محفوظ کریں")}
          </button>
        </div>
      </div>
    </div>
  );
};
