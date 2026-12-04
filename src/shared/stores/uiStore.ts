// src/shared/stores/uiStore.ts — Theme, Appearance Studio (Cinematic 4K, Glass, Depth, Accents), Density & i18n
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { SupportedLanguage } from '../i18n';
import { isRtl } from '../i18n';

export type Theme = 'light' | 'dark' | 'cinematic' | 'ultra-cinematic';
export type Density = 'comfortable' | 'compact' | 'touch';
export type CinematicBgPreset = 'supermarket' | 'midnight' | 'minimal';
export type AnimationSpeed = 'off' | 'slow' | 'normal';
export type AccentPreset = 'emerald' | 'blue' | 'gold' | 'cyan' | 'violet';
export type GraphicsQuality = 'low' | 'balanced' | 'high' | 'ultra';

const ACCENT_HEX: Record<AccentPreset, { primary: string; hover: string; glow: string }> = {
  emerald: { primary: '#10B981', hover: '#059669', glow: 'rgba(16, 185, 129, 0.38)' },
  blue:    { primary: '#2563EB', hover: '#1D4ED8', glow: 'rgba(37, 99, 235, 0.38)' },
  gold:    { primary: '#D97706', hover: '#B45309', glow: 'rgba(217, 119, 6, 0.38)' },
  cyan:    { primary: '#06B6D4', hover: '#0891B2', glow: 'rgba(6, 182, 212, 0.38)' },
  violet:  { primary: '#7C3AED', hover: '#6D28D9', glow: 'rgba(124, 58, 237, 0.38)' },
};

interface UiState {
  theme: Theme;
  density: Density;
  language: SupportedLanguage;
  cinematicBg: CinematicBgPreset;
  bgBrightness: number;
  bgBlur: number;
  glassOpacity: number;
  glassBlur: number;
  enable3dDepth: boolean;
  animationSpeed: AnimationSpeed;
  enableAnimations: boolean;
  accentColor: AccentPreset;
  graphicsQuality: GraphicsQuality;
  isLocked: boolean;

  setTheme: (t: Theme) => void;
  setDensity: (d: Density) => void;
  setLanguage: (l: SupportedLanguage) => void;
  setCinematicBg: (bg: CinematicBgPreset) => void;
  setBgBrightness: (v: number) => void;
  setBgBlur: (v: number) => void;
  setGlassOpacity: (v: number) => void;
  setGlassBlur: (v: number) => void;
  setEnable3dDepth: (v: boolean) => void;
  setAnimationSpeed: (s: AnimationSpeed) => void;
  setEnableAnimations: (v: boolean) => void;
  setAccentColor: (a: AccentPreset) => void;
  setGraphicsQuality: (q: GraphicsQuality) => void;
  resetAppearanceDefaults: () => void;
  lock: () => void;
  unlock: () => void;

  /** Apply all Appearance Studio tokens to <html> */
  applyTokens: () => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set, get) => ({
      theme: 'ultra-cinematic',
      density: 'comfortable',
      language: 'en',
      cinematicBg: 'supermarket',
      bgBrightness: 0.88,
      bgBlur: 0,
      glassOpacity: 0.70,
      glassBlur: 10,
      enable3dDepth: true,
      animationSpeed: 'slow',
      enableAnimations: true,
      accentColor: 'emerald',
      graphicsQuality: 'high',
      isLocked: false,

      setTheme: (theme) => {
        set({ theme });
        get().applyTokens();
      },
      setDensity: (density) => {
        set({ density });
        get().applyTokens();
      },
      setLanguage: (language) => {
        set({ language });
        get().applyTokens();
      },
      setCinematicBg: (cinematicBg) => {
        set({ cinematicBg });
        get().applyTokens();
      },
      setBgBrightness: (bgBrightness) => {
        set({ bgBrightness: Math.min(1.2, Math.max(0.4, bgBrightness)) });
        get().applyTokens();
      },
      setBgBlur: (bgBlur) => {
        set({ bgBlur: Math.min(16, Math.max(0, bgBlur)) });
        get().applyTokens();
      },
      setGlassOpacity: (glassOpacity) => {
        set({ glassOpacity: Math.min(0.95, Math.max(0.45, glassOpacity)) });
        get().applyTokens();
      },
      setGlassBlur: (glassBlur) => {
        set({ glassBlur: Math.min(24, Math.max(0, glassBlur)) });
        get().applyTokens();
      },
      setEnable3dDepth: (enable3dDepth) => {
        set({ enable3dDepth });
        get().applyTokens();
      },
      setAnimationSpeed: (animationSpeed) => {
        set({ animationSpeed, enableAnimations: animationSpeed !== 'off' });
        get().applyTokens();
      },
      setEnableAnimations: (enableAnimations) => {
        set({ enableAnimations, animationSpeed: enableAnimations ? 'slow' : 'off' });
        get().applyTokens();
      },
      setAccentColor: (accentColor) => {
        set({ accentColor });
        get().applyTokens();
      },
      setGraphicsQuality: (graphicsQuality) => {
        const preset =
          graphicsQuality === 'low'
            ? { glassBlur: 0, enableAnimations: false, animationSpeed: 'off' as AnimationSpeed, enable3dDepth: false }
            : graphicsQuality === 'balanced'
            ? { glassBlur: 6, enableAnimations: true, animationSpeed: 'slow' as AnimationSpeed, enable3dDepth: true }
            : graphicsQuality === 'high'
            ? { glassBlur: 10, enableAnimations: true, animationSpeed: 'slow' as AnimationSpeed, enable3dDepth: true }
            : { glassBlur: 14, enableAnimations: true, animationSpeed: 'normal' as AnimationSpeed, enable3dDepth: true };
        set({ graphicsQuality, ...preset });
        get().applyTokens();
      },
      resetAppearanceDefaults: () => {
        set({
          theme: 'ultra-cinematic',
          cinematicBg: 'supermarket',
          bgBrightness: 0.88,
          bgBlur: 0,
          glassOpacity: 0.70,
          glassBlur: 10,
          enable3dDepth: true,
          animationSpeed: 'slow',
          enableAnimations: true,
          accentColor: 'emerald',
          graphicsQuality: 'high',
        });
        get().applyTokens();
      },
      lock: () => set({ isLocked: true }),
      unlock: () => set({ isLocked: false }),

      applyTokens: () => {
        const {
          theme,
          density,
          language,
          bgBrightness,
          bgBlur,
          glassOpacity,
          glassBlur,
          enable3dDepth,
          animationSpeed,
          enableAnimations,
          accentColor,
        } = get();
        const html = document.documentElement;
        const accent = ACCENT_HEX[accentColor] || ACCENT_HEX.emerald;

        html.setAttribute('data-theme', theme);
        const isDarkLike = theme === 'dark' || theme === 'cinematic' || theme === 'ultra-cinematic';
        html.classList.toggle('dark', isDarkLike);
        html.setAttribute('data-density', density);
        html.setAttribute('lang', language);
        html.setAttribute('dir', isRtl(language) ? 'rtl' : 'ltr');
        html.setAttribute('data-motion', !enableAnimations || animationSpeed === 'off' ? 'reduced' : animationSpeed);
        html.setAttribute('data-depth', enable3dDepth ? 'on' : 'off');
        html.setAttribute('data-accent', accentColor);
        html.setAttribute('data-graphics', get().graphicsQuality || 'high');

        html.style.setProperty('--cinematic-brightness', String(bgBrightness));
        html.style.setProperty('--cinematic-bg-blur', `${bgBlur}px`);
        html.style.setProperty('--glass-opacity', String(glassOpacity));
        html.style.setProperty('--glass-blur', `${glassBlur}px`);
        html.style.setProperty('--studio-accent', accent.primary);
        html.style.setProperty('--studio-accent-hover', accent.hover);
        html.style.setProperty('--studio-accent-glow', accent.glow);
      },
    }),
    {
      name: 'zia-ui-prefs-v3',
      version: 3,
      onRehydrateStorage: () => (state) => {
        if (state) {
          setTimeout(() => state.applyTokens(), 0);
        }
      },
      migrate: (persisted: any, version: number) => {
        if (!persisted || version < 3) {
          return {
            ...persisted,
            theme: 'ultra-cinematic',
            cinematicBg: 'supermarket',
            bgBrightness: 0.88,
            bgBlur: 0,
            glassOpacity: 0.70,
            glassBlur: 10,
            enable3dDepth: true,
            animationSpeed: 'slow',
            enableAnimations: true,
            accentColor: persisted?.accentColor || 'emerald',
            graphicsQuality: 'high',
          };
        }
        return persisted;
      },
      partialize: (s) => ({
        theme: s.theme,
        density: s.density,
        language: s.language,
        cinematicBg: s.cinematicBg,
        bgBrightness: s.bgBrightness,
        bgBlur: s.bgBlur,
        glassOpacity: s.glassOpacity,
        glassBlur: s.glassBlur,
        enable3dDepth: s.enable3dDepth,
        animationSpeed: s.animationSpeed,
        enableAnimations: s.enableAnimations,
        accentColor: s.accentColor,
        graphicsQuality: s.graphicsQuality,
      }),
    }
  )
);

/** Call once on app boot */
export function applyStoredUiTokens() {
  const state = useUiStore.getState();
  state.applyTokens();
}
