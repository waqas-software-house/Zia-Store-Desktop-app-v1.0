// src/shared/ui/NumPad.tsx — Touch-friendly numeric keypad for PIN and amounts
import React, { useState, useCallback } from 'react';
import { Delete } from 'lucide-react';

interface NumPadProps {
  /** Called when the full value changes */
  onChange?: (value: string) => void;
  /** Called when user presses Enter/OK */
  onConfirm?: (value: string) => void;
  /** Maximum character length */
  maxLength?: number;
  /** Masked display (e.g. for PIN) */
  masked?: boolean;
  /** Initial value */
  initialValue?: string;
  /** Show decimal point key */
  decimal?: boolean;
  /** Custom confirm button label */
  confirmLabel?: string;
}

export const NumPad: React.FC<NumPadProps> = ({
  onChange,
  onConfirm,
  maxLength = 10,
  masked = false,
  initialValue = '',
  decimal = false,
  confirmLabel = 'OK',
}) => {
  const [value, setValue] = useState(initialValue);

  const press = useCallback((key: string) => {
    setValue((prev) => {
      if (key === 'BACK') {
        const next = prev.slice(0, -1);
        onChange?.(next);
        return next;
      }
      if (key === 'CLEAR') {
        onChange?.('');
        return '';
      }
      if (prev.length >= maxLength) return prev;
      // Prevent double decimal
      if (key === '.' && prev.includes('.')) return prev;
      const next = prev + key;
      onChange?.(next);
      return next;
    });
  }, [onChange, maxLength]);

  const handleConfirm = useCallback(() => {
    onConfirm?.(value);
  }, [onConfirm, value]);

  const display = masked ? '●'.repeat(value.length) : (value || '0');

  const keys = [
    '7', '8', '9',
    '4', '5', '6',
    '1', '2', '3',
    decimal ? '.' : 'CLEAR', '0', 'BACK',
  ];

  return (
    <div className="flex flex-col gap-3 select-none">
      {/* Display */}
      <div className="bg-[--color-header-bg] rounded-lg px-4 py-3 text-center text-2xl font-bold tabular tracking-widest text-[--color-text] border border-[--color-border]">
        {display}
      </div>

      {/* Keys */}
      <div className="numpad">
        {keys.map((key) => {
          let cls = '';
          let content: React.ReactNode = key;
          if (key === 'BACK') { cls = 'backspace'; content = <Delete className="w-5 h-5" />; }
          if (key === 'CLEAR') { cls = 'clear'; content = 'C'; }
          return (
            <button
              key={key}
              type="button"
              className={`numpad-key ${cls}`}
              onMouseDown={(e) => { e.preventDefault(); press(key); }}
            >
              {content}
            </button>
          );
        })}
      </div>

      {/* Confirm */}
      {onConfirm && (
        <button
          type="button"
          className="numpad-key confirm text-base h-12"
          onMouseDown={(e) => { e.preventDefault(); handleConfirm(); }}
        >
          {confirmLabel}
        </button>
      )}
    </div>
  );
};
