// src/shared/ui/StoreLogo.tsx — Premium Circular Store Branding Emblem
import React from 'react';
import defaultLogo from '../../assets/logo.jpg';

export type LogoSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'splash';

interface StoreLogoProps {
  size?: LogoSize;
  src?: string | null;
  alt?: string;
  className?: string;
  glow?: boolean;
  pulse?: boolean;
  showBadge?: boolean;
}

const SIZE_CONFIGS: Record<LogoSize, {
  outerSize: string;
  ringPadding: string;
  glowClass: string;
}> = {
  xs: {
    outerSize: 'w-7 h-7',
    ringPadding: 'p-0.5',
    glowClass: 'shadow-xs',
  },
  sm: {
    outerSize: 'w-9 h-9',
    ringPadding: 'p-0.5',
    glowClass: 'shadow-sm',
  },
  md: {
    outerSize: 'w-12 h-12',
    ringPadding: 'p-1',
    glowClass: 'shadow-md',
  },
  lg: {
    outerSize: 'w-24 h-24',
    ringPadding: 'p-1.5',
    glowClass: 'shadow-xl shadow-blue-500/20',
  },
  xl: {
    outerSize: 'w-28 h-28',
    ringPadding: 'p-2',
    glowClass: 'shadow-2xl shadow-blue-500/25',
  },
  splash: {
    outerSize: 'w-32 h-32 md:w-36 md:h-36',
    ringPadding: 'p-2',
    glowClass: 'shadow-[0_0_50px_rgba(59,130,246,0.4)] ring-4 ring-white/20',
  },
};

export const StoreLogo: React.FC<StoreLogoProps> = ({
  size = 'md',
  src,
  alt = 'Zia Store Malakand',
  className = '',
  glow = false,
  pulse = false,
  showBadge = false,
}) => {
  const config = SIZE_CONFIGS[size];
  const imageSrc = src || defaultLogo;

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
    >
      {/* Outer ambient glow pulse effect */}
      {glow && (
        <div
          className={`absolute inset-0 rounded-full bg-gradient-to-tr from-blue-600 via-indigo-500 to-emerald-400 blur-md opacity-60 ${
            pulse ? 'animate-pulse' : ''
          }`}
          aria-hidden="true"
        />
      )}

      {/* Premium Outer Gradient Ring */}
      <div
        className={`relative ${config.outerSize} ${config.ringPadding} rounded-full bg-gradient-to-tr from-blue-600 via-indigo-500 to-emerald-400 ${config.glowClass} flex items-center justify-center`}
      >
        {/* Inner Crisp White Frame */}
        <div className="w-full h-full rounded-full bg-white dark:bg-slate-900 p-0.5 overflow-hidden flex items-center justify-center shadow-inner border border-white/60">
          <img
            src={imageSrc}
            alt={alt}
            className="w-full h-full object-cover rounded-full"
            onError={(e) => {
              const target = e.currentTarget as HTMLImageElement;
              if (target.src !== defaultLogo) {
                target.src = defaultLogo;
              }
            }}
          />
        </div>

        {/* Optional Online / Active Status Badge */}
        {showBadge && (
          <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white dark:border-slate-900 shadow-xs" />
        )}
      </div>
    </div>
  );
};
