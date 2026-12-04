// src/shared/ui/SplashScreen.tsx — Animated splash with branding + DB migration progress
import React, { useEffect, useState } from 'react';
import { useI18n } from '../hooks/useI18n';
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

const loadMessages = [
  'Connecting to local database…',
  'Verifying schema migrations…',
  'Loading product catalogue…',
  'Initialising secure cashier session…',
  'Starting POS engine…',
];

export const SplashScreen: React.FC<SplashScreenProps> = ({
  progress = 0,
  message,
  tagline,
  logoPath = defaultLogo,
  bgColor = '#0B1120',
  bgGradient,
  animation = 'fade',
  appName = 'Zia Store Malakand',
}) => {
  const { t } = useI18n();
  const [msgIdx, setMsgIdx] = useState(0);

  // Cycle through loading messages
  useEffect(() => {
    const id = setInterval(() => setMsgIdx((i) => (i + 1) % loadMessages.length), 1200);
    return () => clearInterval(id);
  }, []);

  const background = bgGradient
    ? `linear-gradient(135deg, ${bgGradient})`
    : 'radial-gradient(ellipse at 50% 30%, #1e293b 0%, #0f172a 60%, #080d1a 100%)';

  const cleanPercent = Math.min(100, Math.max(4, Math.round(progress)));

  return (
    <div
      className="splash-root"
      style={{ background }}
    >
      {/* Decorative ambient background rings */}
      <div className="absolute w-[440px] h-[440px] rounded-full border border-blue-500/10 pointer-events-none animate-pulse" />
      <div className="absolute w-[620px] h-[620px] rounded-full border border-indigo-500/5 pointer-events-none" />

      {/* Premium Circular Emblem with Breathing Ambient Glow */}
      <div className="splash-logo mb-6 relative">
        <StoreLogo
          size="splash"
          src={logoPath}
          alt={appName}
          glow
          pulse
        />
      </div>

      {/* App name */}
      <div className="text-center px-4" style={{ animation: 'fadeIn 600ms 200ms both' }}>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight m-0 drop-shadow-md">
          {appName}
        </h1>
        <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/15 border border-blue-400/25 text-blue-300 text-xs font-semibold backdrop-blur-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>{tagline || 'Smart Retail & POS Terminal'}</span>
        </div>
      </div>

      {/* Progress bar container */}
      <div className="mt-8 flex flex-col items-center gap-2">
        <div className="w-64 h-2 bg-slate-800/90 rounded-full overflow-hidden p-0.5 border border-slate-700/80 shadow-inner">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-400 transition-all duration-300 shadow-[0_0_12px_rgba(59,130,246,0.5)]"
            style={{ width: `${cleanPercent}%` }}
          />
        </div>
        <div className="flex items-center justify-between w-64 px-1 text-[11px] text-slate-400 font-medium">
          <span className="truncate max-w-[190px] text-slate-300">
            {message ?? loadMessages[msgIdx]}
          </span>
          <span className="font-mono font-bold text-blue-400">
            {cleanPercent}%
          </span>
        </div>
      </div>

      {/* Version badge */}
      <p className="absolute bottom-4 text-[11px] text-slate-500 font-mono tracking-wide">
        v1.0.0 • Offline-First Architecture
      </p>
    </div>
  );
};
