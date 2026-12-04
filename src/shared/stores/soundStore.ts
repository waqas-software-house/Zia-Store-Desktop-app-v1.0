// src/shared/stores/soundStore.ts — Sound settings & event dispatcher
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { soundPack } from '../lib/soundPack';

export type SoundEvent =
  | 'scanSuccess'
  | 'duplicateScan'
  | 'notFoundError'
  | 'tileClick'
  | 'qtyChange'
  | 'remove'
  | 'paymentSuccess'
  | 'hold'
  | 'expiryWarning';

export type SoundProfile = 'modern' | 'classic' | 'subtle';

interface SoundState {
  enabled: boolean;
  volume: number; // 0 to 1
  profile: SoundProfile;
  events: Record<SoundEvent, boolean>;

  // Actions
  setEnabled: (enabled: boolean) => void;
  setVolume: (volume: number) => void;
  setProfile: (profile: SoundProfile) => void;
  setEventEnabled: (event: SoundEvent, enabled: boolean) => void;
  playSound: (event: SoundEvent) => void;
}

export const useSoundStore = create<SoundState>()(
  persist(
    (set, get) => ({
      enabled: true,
      volume: 0.7,
      profile: 'modern',
      events: {
        scanSuccess: true,
        duplicateScan: true,
        notFoundError: true,
        tileClick: true,
        qtyChange: true,
        remove: true,
        paymentSuccess: true,
        hold: true,
        expiryWarning: true,
      },

      setEnabled: (enabled) => set({ enabled }),
      setVolume: (volume) => set({ volume: Math.max(0, Math.min(1, volume)) }),
      setProfile: (profile) => set({ profile }),

      setEventEnabled: (event, enabled) =>
        set((state) => ({
          events: { ...state.events, [event]: enabled },
        })),

      playSound: (event) => {
        const { enabled, volume, profile, events } = get();
        if (!enabled || !events[event]) return;

        switch (event) {
          case 'scanSuccess':
            soundPack.playScanSuccess(volume, profile);
            break;
          case 'duplicateScan':
            soundPack.playDuplicateScan(volume);
            break;
          case 'notFoundError':
            soundPack.playError(volume);
            break;
          case 'tileClick':
            soundPack.playTileClick(volume);
            break;
          case 'qtyChange':
            soundPack.playQtyChange(volume);
            break;
          case 'remove':
            soundPack.playRemove(volume);
            break;
          case 'paymentSuccess':
            soundPack.playPaymentSuccess(volume);
            break;
          case 'hold':
            soundPack.playHold(volume);
            break;
          case 'expiryWarning':
            soundPack.playExpiryWarning(volume);
            break;
        }
      },
    }),
    {
      name: 'pos_sound_settings',
    }
  )
);
