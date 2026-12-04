// src/shared/ui/Button.tsx — Typed button variants matching design tokens
import React from 'react';
import { clsx } from 'clsx';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'success' | 'danger' | 'warning' | 'ghost' | 'outline-primary';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'xl' | 'icon';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const sizeMap: Record<ButtonSize, string> = {
  sm: 'btn-sm',
  md: '',
  lg: 'btn-lg',
  xl: 'btn-xl',
  icon: 'btn-icon',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'ghost',
  size = 'md',
  loading,
  leftIcon,
  rightIcon,
  children,
  className,
  disabled,
  ...rest
}) => (
  <button
    className={clsx('btn', `btn-${variant}`, sizeMap[size], className)}
    disabled={disabled || loading}
    {...rest}
  >
    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : leftIcon}
    {children}
    {!loading && rightIcon}
  </button>
);

export const IconButton: React.FC<ButtonProps & { label?: string }> = ({ label, ...props }) => (
  <Button size="icon" title={label} aria-label={label} {...props} />
);
