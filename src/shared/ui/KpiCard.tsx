// src/shared/ui/KpiCard.tsx — Centralized Enterprise Card Design System
// Consistent, modern, enterprise-grade UI for KPI, Stat, and Financial cards across Zia Store POS & ERP.
import React from 'react';
import { clsx } from 'clsx';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

export type CardVariant =
  | 'blue'
  | 'emerald'
  | 'indigo'
  | 'teal'
  | 'purple'
  | 'amber'
  | 'orange'
  | 'rose'
  | 'sky'
  | 'slate';

export interface KpiCardProps {
  /** Metric Title or Label */
  title: string;
  /** Primary Metric Value */
  value: string | number;
  /** Optional Currency or Unit Suffix (e.g. "PKR", "Units") */
  unit?: string;
  /** Semantic Color Theme */
  variant?: CardVariant;
  /** Icon Element or Node */
  icon?: React.ReactNode;
  /** Subtitle / Description / Supporting Meta */
  subtitle?: React.ReactNode;
  /** Trend Data (+/- percentage with direction) */
  trend?: {
    value: string | number;
    direction?: 'up' | 'down' | 'neutral';
    label?: string;
  };
  /** Status Badge */
  badge?: {
    text: string;
    variant?: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  };
  /** Optional Click Handler */
  onClick?: () => void;
  /** Custom Class Name */
  className?: string;
  /** Compact View */
  compact?: boolean;
}

const variantStyles: Record<CardVariant, {
  iconBg: string;
  iconBorder: string;
  iconText: string;
  valText?: string;
  accentBar: string;
}> = {
  emerald: {
    iconBg: 'bg-emerald-50 dark:bg-emerald-950/50',
    iconBorder: 'border-emerald-200/80 dark:border-emerald-800/60',
    iconText: 'text-emerald-600 dark:text-emerald-400',
    valText: 'text-emerald-600 dark:text-emerald-400',
    accentBar: 'bg-emerald-500',
  },
  blue: {
    iconBg: 'bg-blue-50 dark:bg-blue-950/50',
    iconBorder: 'border-blue-200/80 dark:border-blue-800/60',
    iconText: 'text-blue-600 dark:text-blue-400',
    valText: 'text-blue-600 dark:text-blue-400',
    accentBar: 'bg-blue-600',
  },
  indigo: {
    iconBg: 'bg-indigo-50 dark:bg-indigo-950/50',
    iconBorder: 'border-indigo-200/80 dark:border-indigo-800/60',
    iconText: 'text-indigo-600 dark:text-indigo-400',
    valText: 'text-indigo-600 dark:text-indigo-400',
    accentBar: 'bg-indigo-600',
  },
  teal: {
    iconBg: 'bg-teal-50 dark:bg-teal-950/50',
    iconBorder: 'border-teal-200/80 dark:border-teal-800/60',
    iconText: 'text-teal-600 dark:text-teal-400',
    valText: 'text-teal-600 dark:text-teal-400',
    accentBar: 'bg-teal-600',
  },
  purple: {
    iconBg: 'bg-purple-50 dark:bg-purple-950/50',
    iconBorder: 'border-purple-200/80 dark:border-purple-800/60',
    iconText: 'text-purple-600 dark:text-purple-400',
    valText: 'text-purple-600 dark:text-purple-400',
    accentBar: 'bg-purple-600',
  },
  amber: {
    iconBg: 'bg-amber-50 dark:bg-amber-950/50',
    iconBorder: 'border-amber-200/80 dark:border-amber-800/60',
    iconText: 'text-amber-600 dark:text-amber-400',
    valText: 'text-amber-600 dark:text-amber-400',
    accentBar: 'bg-amber-500',
  },
  rose: {
    iconBg: 'bg-rose-50 dark:bg-rose-950/50',
    iconBorder: 'border-rose-200/80 dark:border-rose-800/60',
    iconText: 'text-rose-600 dark:text-rose-400',
    valText: 'text-rose-600 dark:text-rose-400',
    accentBar: 'bg-rose-500',
  },
  sky: {
    iconBg: 'bg-sky-50 dark:bg-sky-950/50',
    iconBorder: 'border-sky-200/80 dark:border-sky-800/60',
    iconText: 'text-sky-600 dark:text-sky-400',
    valText: 'text-sky-600 dark:text-sky-400',
    accentBar: 'bg-sky-500',
  },
  orange: {
    iconBg: 'bg-orange-50 dark:bg-orange-950/50',
    iconBorder: 'border-orange-200/80 dark:border-orange-800/60',
    iconText: 'text-orange-600 dark:text-orange-400',
    valText: 'text-orange-600 dark:text-orange-400',
    accentBar: 'bg-orange-500',
  },
  slate: {
    iconBg: 'bg-slate-100 dark:bg-slate-800',
    iconBorder: 'border-slate-200 dark:border-slate-700',
    iconText: 'text-slate-600 dark:text-slate-400',
    valText: 'text-slate-900 dark:text-white',
    accentBar: 'bg-slate-400',
  },
};

export const KpiCard: React.FC<KpiCardProps> = ({
  title,
  value,
  unit,
  variant = 'blue',
  icon,
  subtitle,
  trend,
  badge,
  onClick,
  className,
  compact = false,
}) => {
  const styles = variantStyles[variant] || variantStyles.slate;

  return (
    <div
      onClick={onClick}
      className={clsx(
        'group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800/90',
        'shadow-[0_1px_3px_0_rgba(0,0,0,0.04)] hover:shadow-[0_4px_12px_0_rgba(0,0,0,0.07)] dark:hover:shadow-[0_4px_16px_0_rgba(0,0,0,0.45)]',
        'transition-all duration-200 relative overflow-hidden flex flex-col justify-between',
        onClick && 'cursor-pointer active:scale-[0.99]',
        compact ? 'p-3' : 'p-3.5 sm:p-4',
        className
      )}
    >
      {/* Subtle top indicator bar */}
      <div className={clsx('absolute top-0 left-0 right-0 h-0.75 opacity-90', styles.accentBar)} />

      {/* Main Content Area */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {/* Label Header */}
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10.5px] sm:text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
              {title}
            </span>
            {badge && (
              <span
                className={clsx(
                  'text-[9.5px] font-bold px-1.5 py-0.2 rounded-full uppercase tracking-wide',
                  badge.variant === 'success' && 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
                  badge.variant === 'warning' && 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
                  badge.variant === 'danger' && 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
                  badge.variant === 'info' && 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
                  (!badge.variant || badge.variant === 'neutral') && 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                )}
              >
                {badge.text}
              </span>
            )}
          </div>

          {/* Primary Value */}
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className={clsx(
              'text-lg sm:text-2xl font-black font-mono tracking-tight truncate',
              styles.valText || 'text-slate-900 dark:text-white'
            )}>
              {value}
            </span>
            {unit && (
              <span className="text-[11px] sm:text-xs font-bold text-slate-400 dark:text-slate-500 font-sans shrink-0">
                {unit}
              </span>
            )}
          </div>
        </div>

        {/* Icon Tile */}
        {icon && (
          <div
            className={clsx(
              'rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-108 shadow-2xs',
              styles.iconBg,
              styles.iconBorder,
              styles.iconText,
              compact ? 'w-9 h-9' : 'w-10 h-10 sm:w-11 sm:h-11'
            )}
          >
            {icon}
          </div>
        )}
      </div>

      {/* Subtitle / Trend Footer */}
      {(subtitle || trend) && (
        <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-[10.5px] sm:text-[11px] text-slate-500 dark:text-slate-400 font-medium">
          {subtitle && (
            <div className="truncate flex items-center gap-1">
              {subtitle}
            </div>
          )}

          {trend && (
            <div
              className={clsx(
                'ms-auto shrink-0 flex items-center gap-0.5 px-1.5 py-0.5 rounded-md font-bold text-[10px]',
                trend.direction === 'up' && 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60',
                trend.direction === 'down' && 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60',
                (!trend.direction || trend.direction === 'neutral') && 'text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800'
              )}
            >
              {trend.direction === 'up' && <ArrowUpRight className="w-3 h-3 text-emerald-600 shrink-0" />}
              {trend.direction === 'down' && <ArrowDownRight className="w-3 h-3 text-rose-600 shrink-0" />}
              {trend.direction === 'neutral' && <Minus className="w-3 h-3 text-slate-400 shrink-0" />}
              <span>{trend.value}</span>
              {trend.label && <span className="text-[9.5px] font-normal opacity-80 ms-0.5">{trend.label}</span>}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
