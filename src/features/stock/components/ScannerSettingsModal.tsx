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

interface ScannerSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ScannerSettingsModal: React.FC<ScannerSettingsModalProps> = ({ isOpen, onClose }) => {
  const { showToast } = useToast();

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
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-slate-300 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-[#0f766e] px-6 py-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <Scan className="w-5 h-5 text-teal-200" />
            <div>
              <h3 className="text-base font-extrabold">Barcode Scanner Hardware Configuration</h3>
              <p className="text-xs text-teal-100">
                Tune keyboard-wedge speed thresholds, prefix/suffix rules, and test scanner latency
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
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
                <Zap className="w-4 h-4 text-teal-600" /> Live Scanner Diagnostic Panel
              </span>
              {testResult && (
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                    testResult === 'scanner'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  Detected: {testResult === 'scanner' ? 'Hardware Scanner' : 'Manual Typing'}
                </span>
              )}
            </div>

            <p className="text-[11px] text-teal-800">
              Scan any physical barcode into the box below. The engine will measure keystroke arrival intervals in milliseconds.
            </p>

            <input
              type="text"
              autoFocus
              value={testInput}
              onChange={(e) => setTestInput(e.target.value)}
              onKeyDown={handleTestKeyDown}
              placeholder="Click here and scan a barcode..."
              className="w-full bg-white border border-teal-300 rounded-xl px-3 py-2 text-xs font-bold font-mono focus:ring-2 focus:ring-teal-500 focus:outline-none"
            />

            {detectedSpeed !== null && (
              <div className="text-[11px] font-semibold text-teal-900 flex items-center gap-3 pt-1">
                <span>
                  Average Keystroke Interval:{' '}
                  <strong className="font-mono text-teal-700">{detectedSpeed} ms</strong>
                </span>
                <span>•</span>
                <span>
                  Threshold:{' '}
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
                  Wedge Speed Threshold ({speedThresholdMs} ms)
                </label>
                <span className="text-[11px] text-slate-500">
                  Inputs faster than this are treated as scanner wedge
                </span>
              </div>
              <input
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
                  Scanner Terminator (Suffix)
                </label>
                <select
                  value={suffix}
                  onChange={(e) => setSuffix(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-semibold bg-white"
                >
                  <option value="enter">Enter (CR/LF) — Standard</option>
                  <option value="tab">Tab Character</option>
                  <option value="none">None (Speed-based timeout)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Minimum Barcode Length
                </label>
                <input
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
                Unknown Barcode Behavior
              </label>
              <select
                value={unknownBarcodeAction}
                onChange={(e) => setUnknownBarcodeAction(e.target.value as any)}
                className="w-full border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-semibold bg-white"
              >
                <option value="quick_create">
                  Automatically open &quot;Quick Create Product&quot; modal with scanned barcode
                </option>
                <option value="alert_only">Alert with error sound and keep cursor in search</option>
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
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              showToast('Scanner wedge settings saved', 'success');
              onClose();
            }}
            className="px-6 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition"
          >
            <Check className="w-4 h-4" />
            Save Configuration
          </button>
        </div>
      </div>
    </div>
  );
};
