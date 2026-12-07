// src/shared/ui/SplashScreen.tsx — Ultra-Premium Cinematic 3D ZIA STORE MALAKAND Splash Screen
import React from 'react';
import defaultLogo from '../../assets/logo.jpg';
import { StoreLogo } from './StoreLogo';

interface SplashScreenProps {
  progress?: number;          // 0-100
  message?: string;
  tagline?: string;
  logoPath?: string;
  bgColor?: string;
  bgGradient?: string;
  animation?: 'fade' | 'zoom' | 'none';
  onComplete?: () => void;
  appName?: string;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  progress = 0,
  message,
  tagline,
  logoPath = defaultLogo,
  bgGradient,
  appName = 'ZIA STORE MALAKAND',
}) => {
  const background = bgGradient
    ? `linear-gradient(135deg, ${bgGradient})`
    : 'radial-gradient(ellipse at 50% 24%, #182746 0%, #0b1224 54%, #03060d 100%)';

  const cleanPercent = Number.isFinite(progress) ? Math.min(100, Math.max(0, Math.round(progress))) : 0;

  return (
    <div
      className="splash-root splash-cinematic"
      style={{ background }}
      aria-busy={cleanPercent < 100}
    >
      {/* Volumetric ambient rings & rotating cinematic light */}
      <div className="absolute w-[380px] h-[380px] rounded-full border border-amber-400/15 pointer-events-none animate-pulse" />
      <div className="absolute w-[540px] h-[540px] rounded-full border border-emerald-400/10 pointer-events-none" />
      <div className="absolute w-[720px] h-[720px] rounded-full border border-sky-400/5 pointer-events-none" />
      <div className="splash-cinematic-light" aria-hidden="true" />
      <div className="splash-cinematic-particles" aria-hidden="true" />

      {/* Top volumetric light beam */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[520px] h-[260px] opacity-35"
        style={{
          background: 'conic-gradient(from 180deg at 50% 0%, transparent 135deg, rgba(251,191,36,0.28) 175deg, rgba(255,255,255,0.22) 180deg, rgba(16,185,129,0.2) 185deg, transparent 225deg)',
          filter: 'blur(26px)',
        }}
      />

      {/* Ultra-Premium 3D Extruded Metallic Emblem */}
      <div className="splash-logo splash-cinematic-emblem mb-4 relative flex items-center justify-center">
        {/* Outer SVG 3D engraved gold/emerald orbit marks */}
        <svg
          viewBox="0 0 220 220"
          className="absolute -inset-6 w-[calc(100%+48px)] h-[calc(100%+48px)] pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="ziaGoldRing" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="0.95" />
              <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.85" />
            </linearGradient>
          </defs>
          <circle
            cx="110"
            cy="110"
            r="102"
            fill="none"
            stroke="url(#ziaGoldRing)"
            strokeWidth="1.2"
            strokeDasharray="10 6 2 6"
            opacity="0.7"
          />
          <circle
            cx="110"
            cy="110"
            r="94"
            fill="none"
            stroke="rgba(255,255,255,0.18)"
            strokeWidth="0.8"
          />
        </svg>

        {/* Core 3D Medallion with StoreLogo + Metallic Specular Sweep */}
        <div className="relative rounded-full p-1.5 bg-gradient-to-br from-amber-200/80 via-slate-900 to-emerald-400/60 shadow-[0_20px_60px_rgba(0,0,0,0.8),inset_0_2px_4px_rgba(255,255,255,0.5)]">
          <div className="relative rounded-full overflow-hidden">
            <StoreLogo
              size="splash"
              src={logoPath}
              alt={appName}
              glow
              pulse
            />
            <div className="splash-metallic-sheen" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Realistic reflective floor shadow */}
      <div className="splash-floor-reflection mb-4" aria-hidden="true" />

      {/* 3D Metallic Typography */}
      <div className="text-center px-6 relative z-10" style={{ animation: 'fadeIn 700ms 180ms both' }}>
        <div className="text-[10px] uppercase tracking-[0.42em] text-amber-300/85 font-bold mb-1.5">
          SUPERMARKET POS &amp; ENTERPRISE ERP
        </div>
        <h1 className="splash-title-3d text-3xl sm:text-4xl font-black tracking-tight m-0 uppercase">
          {appName}
        </h1>
        <div className="mt-2.5 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/[0.06] border border-amber-300/25 text-slate-200 text-xs font-semibold backdrop-blur-md shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
          <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399] animate-pulse" />
          <span>{tagline || 'Enterprise Retail, Inventory & Accounting Suite'}</span>
        </div>
      </div>

      {/* Glassmorphic Animated Loading Progress */}
      <div className="mt-8 flex flex-col items-center gap-2.5 relative z-10">
        <div
          role="progressbar"
          aria-valuenow={cleanPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Store startup"
          className="w-72 h-2.5 bg-slate-900/90 rounded-full overflow-hidden p-0.5 border border-amber-400/25 shadow-[inset_0_2px_6px_rgba(0,0,0,0.85),0_0_20px_rgba(245,158,11,0.12)]"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 via-emerald-400 to-cyan-400 transition-all duration-300 shadow-[0_0_14px_rgba(52,211,153,0.7)]"
            style={{ width: `${cleanPercent}%` }}
          />
        </div>
        <div className="flex items-center justify-between w-72 px-1 text-[11px] text-slate-400 font-medium">
          <span className="truncate max-w-[215px] text-slate-300">
            {message ?? 'Connecting to local database…'}
          </span>
          <span className="font-mono font-bold text-amber-300">
            {cleanPercent}%
          </span>
        </div>
      </div>

      {/* Footer Version & Architecture Badge */}
      <p className="absolute bottom-5 text-[11px] text-slate-500 font-mono tracking-wider">
        v2.0 Enterprise • Offline-First SQLite Engine • Zia Store Malakand
      </p>
    </div>
  );
};
