// src/shared/ui/Input.tsx — Input, NumberInput, SearchInput, Textarea, Select
import React, { forwardRef } from 'react';
import { clsx } from 'clsx';
import { Search, X } from 'lucide-react';

/* ── Base Input ────────────────────────────────────────────────────────── */
export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftAddon?: React.ReactNode;
  rightAddon?: React.ReactNode;
  inputSize?: 'sm' | 'md';
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, leftAddon, rightAddon, className, inputSize = 'md', id, ...rest }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');
    return (
      <div className="flex flex-col gap-1 w-full">
        {label && (
          <label className="label" htmlFor={inputId}>
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leftAddon && (
            <span className="absolute start-2.5 text-[--color-text-muted] flex items-center pointer-events-none">
              {leftAddon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={clsx(
              'input',
              inputSize === 'sm' && 'input-sm',
              leftAddon && 'ps-8',
              rightAddon && 'pe-8',
              error && 'border-red-500 focus:border-red-500 focus:shadow-[0_0_0_3px_rgb(239_68_68_/_0.2)]',
              className
            )}
            {...rest}
          />
          {rightAddon && (
            <span className="absolute end-2.5 text-[--color-text-muted] flex items-center">
              {rightAddon}
            </span>
          )}
        </div>
        {error && <p className="text-red-500 text-xs">{error}</p>}
        {hint && !error && <p className="text-[--color-text-faint] text-xs">{hint}</p>}
      </div>
    );
  }
);
Input.displayName = 'Input';

/* ── Number Input (money-safe, no spinners) ──────────────────────────────── */
export const NumberInput = forwardRef<HTMLInputElement, InputProps>(
  ({ className, ...rest }, ref) => (
    <Input
      ref={ref}
      type="number"
      inputMode="decimal"
      className={clsx('tabular text-end', className)}
      {...rest}
    />
  )
);
NumberInput.displayName = 'NumberInput';

/* ── Search Input ────────────────────────────────────────────────────────── */
interface SearchInputProps extends Omit<InputProps, 'leftAddon' | 'rightAddon'> {
  onClear?: () => void;
}
export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  ({ onClear, value, className, ...rest }, ref) => (
    <Input
      ref={ref}
      type="search"
      value={value}
      className={className}
      leftAddon={<Search className="w-4 h-4" />}
      rightAddon={
        value && onClear ? (
          <button type="button" onClick={onClear} className="hover:text-[--color-danger] transition">
            <X className="w-3.5 h-3.5" />
          </button>
        ) : undefined
      }
      {...rest}
    />
  )
);
SearchInput.displayName = 'SearchInput';

/* ── Textarea ────────────────────────────────────────────────────────────── */
export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, className, id, ...rest }, ref) => {
    const areaId = id ?? label?.toLowerCase().replace(/\s+/g, '-');
    return (
      <div className="flex flex-col gap-1 w-full">
        {label && <label className="label" htmlFor={areaId}>{label}</label>}
        <textarea
          ref={ref} id={areaId}
          className={clsx('input resize-none', error && 'border-red-500', className)}
          rows={3}
          {...rest}
        />
        {error && <p className="text-red-500 text-xs">{error}</p>}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';

/* ── Select ──────────────────────────────────────────────────────────────── */
export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { value: string | number; label: string }[];
  placeholder?: string;
}
export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, options, placeholder, className, id, ...rest }, ref) => {
    const selId = id ?? label?.toLowerCase().replace(/\s+/g, '-');
    return (
      <div className="flex flex-col gap-1 w-full">
        {label && <label className="label" htmlFor={selId}>{label}</label>}
        <select
          ref={ref} id={selId}
          className={clsx('input appearance-none bg-no-repeat', error && 'border-red-500', className)}
          {...rest}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        {error && <p className="text-red-500 text-xs">{error}</p>}
      </div>
    );
  }
);
Select.displayName = 'Select';

/* ── Checkbox ────────────────────────────────────────────────────────────── */
export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
}
export const Checkbox: React.FC<CheckboxProps> = ({ label, className, id, ...rest }) => {
  const cbId = id ?? label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <label htmlFor={cbId} className="flex items-center gap-2 cursor-pointer select-none text-sm font-medium text-[--color-text]">
      <input
        type="checkbox" id={cbId}
        className={clsx('w-4 h-4 rounded accent-[--color-primary]', className)}
        {...rest}
      />
      {label && <span>{label}</span>}
    </label>
  );
};
