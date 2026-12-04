// src/features/pos/components/ManagerPinModal.tsx — Manager PIN Authorization Modal
import React, { useState, useEffect, useRef } from 'react';
import { ShieldAlert, X, Check, Delete } from 'lucide-react';
import { usePosSettingsStore } from '../../../shared/stores/posSettingsStore';
import { soundPack } from '../../../shared/lib/soundPack';

interface ManagerPinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  title?: string;
  reason?: string;
}

export const ManagerPinModal: React.FC<ManagerPinModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  title = 'Manager Authorization Required',
  reason = 'This action requires supervisor permission to proceed.',
}) => {
  const { managerPin } = usePosSettingsStore();
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setError(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDigit = (digit: string) => {
    if (pin.length < 6) {
      const nextPin = pin + digit;
      setPin(nextPin);
      setError(false);
      if (nextPin === managerPin) {
        soundPack.playScanSuccess(0.5);
        onSuccess();
        onClose();
      }
    }
  };

  const handleDelete = () => {
    setPin((prev) => prev.slice(0, -1));
    setError(false);
  };

  const handleClear = () => {
    setPin('');
    setError(false);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (pin === managerPin) {
      soundPack.playScanSuccess(0.5);
      onSuccess();
      onClose();
    } else {
      soundPack.playError(0.6);
      setError(true);
      setPin('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
      <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden border border-slate-300 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-slate-900 px-5 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-bold tracking-tight">{title}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/10 rounded-full transition text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          <p className="text-xs text-slate-600 mb-4 text-center leading-relaxed">
            {reason}
          </p>

          {/* PIN circles display */}
          <div className="flex justify-center items-center gap-3 mb-5">
            {[0, 1, 2, 3].map((index) => {
              const filled = pin.length > index;
              return (
                <div
                  key={index}
                  className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${
                    filled
                      ? 'bg-blue-600 border-blue-600 scale-110'
                      : error
                      ? 'border-rose-500 bg-rose-50 animate-shake'
                      : 'border-slate-300 bg-slate-100'
                  }`}
                />
              );
            })}
          </div>

          {/* Hidden input for physical keyboard entry */}
          <form onSubmit={handleSubmit} className="mb-2">
            <input
              ref={inputRef}
              type="password"
              maxLength={6}
              value={pin}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '');
                setPin(val);
                if (val === managerPin) {
                  soundPack.playScanSuccess(0.5);
                  onSuccess();
                  onClose();
                }
              }}
              className="opacity-0 w-0 h-0 absolute pointer-events-none"
              autoFocus
            />
          </form>

          {error && (
            <div className="text-center text-xs font-bold text-rose-600 mb-3 animate-shake">
              Invalid Manager PIN. Try again. (Default: 1234)
            </div>
          )}

          {/* Numpad buttons */}
          <div className="grid grid-cols-3 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigit(digit)}
                className="py-3 bg-slate-50 hover:bg-slate-100 active:bg-blue-50 border border-slate-200 rounded-xl text-base font-bold text-slate-800 transition active:scale-95 shadow-xs"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={handleClear}
              className="py-3 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 transition"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => handleDigit('0')}
              className="py-3 bg-slate-50 hover:bg-slate-100 active:bg-blue-50 border border-slate-200 rounded-xl text-base font-bold text-slate-800 transition active:scale-95 shadow-xs"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="py-3 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl flex items-center justify-center text-slate-700 transition"
              title="Delete"
            >
              <Delete className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleSubmit()}
              className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm"
            >
              <Check className="w-4 h-4" />
              Authorize
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
