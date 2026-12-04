// src/shared/ui/CinematicBackdrop.tsx — Crystal-Clear 4K Luxury Supermarket Cinematic Background
import React from 'react';
import { useUiStore } from '../stores/uiStore';

interface CinematicBackdropProps {
  /** Force display (e.g. on LoginScreen regardless of light/dark toggle) */
  alwaysShow?: boolean;
  /** Show subtle 3D metallic ZIA STORE MALAKAND architectural badge on login */
  showSignageOverlay?: boolean;
}

export const CinematicBackdrop: React.FC<CinematicBackdropProps> = ({
  alwaysShow = false,
  showSignageOverlay = false,
}) => {
  const { theme, cinematicBg, bgBrightness, bgBlur, animationSpeed, enableAnimations, graphicsQuality } = useUiStore();

  const shouldRender = alwaysShow || theme === 'cinematic' || theme === 'ultra-cinematic';
  if (!shouldRender) return null;

  const animClass =
    !enableAnimations || animationSpeed === 'off' || graphicsQuality === 'low'
      ? ''
      : animationSpeed === 'normal'
      ? 'cinematic-pan-normal'
      : 'cinematic-pan-slow';

  if (cinematicBg === 'midnight' && !alwaysShow) {
    return (
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse 80% 55% at 18% 12%, rgba(37, 99, 235, 0.28) 0%, transparent 60%), radial-gradient(ellipse 70% 50% at 85% 88%, rgba(16, 185, 129, 0.22) 0%, transparent 60%), linear-gradient(160deg, #050914 0%, #0B1328 50%, #070E1E 100%)',
        }}
      />
    );
  }

  if (cinematicBg === 'minimal' && !alwaysShow) {
    return (
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none"
        style={{ background: 'linear-gradient(180deg, #0A101F 0%, #111A2E 100%)' }}
      />
    );
  }

  return (
    <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#070B14]">
      {/* Crystal-clear 4K Luxury Supermarket Showroom Image with GPU-accelerated gentle camera drift */}
      <img
        src="./cinematic-showroom.jpg"
        alt=""
        className={`w-full h-full object-cover object-center will-change-transform select-none ${animClass}`}
        style={{
          filter: `brightness(${bgBrightness}) contrast(1.04) saturate(1.08)${
            bgBlur > 0 ? ` blur(${bgBlur}px)` : ''
          }`,
        }}
      />

      {/* Light architectural vignette only at extreme edges — center remains crystal-clear */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 85% 75% at 50% 45%, rgba(6, 11, 23, 0.10) 0%, rgba(6, 11, 23, 0.36) 72%, rgba(5, 9, 20, 0.62) 100%)',
        }}
      />

      {/* Subtle ambient specular light reflection sweep */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          background:
            'linear-gradient(125deg, rgba(255,255,255,0.16) 0%, transparent 32%, transparent 68%, rgba(251,191,36,0.12) 100%)',
        }}
      />

      {/* Optional subtle illuminated 3D metallic fascia reinforcement on Login */}
      {showSignageOverlay && (
        <div className="absolute top-16 inset-x-0 flex justify-center pointer-events-none">
          <div className="px-6 py-1.5 rounded-full bg-slate-950/40 backdrop-blur-md border border-amber-300/30 shadow-[0_8px_32px_rgba(0,0,0,0.45)]">
            <span className="cinematic-metallic-text text-sm sm:text-base font-black tracking-[0.28em] uppercase">
              ZIA STORE MALAKAND
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
