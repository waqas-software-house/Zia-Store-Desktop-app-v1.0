// src/shared/stores/posSettingsStore.ts — POS automation settings and manager policies
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { PriceTier } from '../lib/promotions';

interface PosSettingsState {
  // Automation settings
  autoPrintOnPayment: boolean;
  silentPrint: boolean;
  drawerKick: boolean;
  autoOpenNextInvoice: boolean;
  focusBarcodeInput: boolean;
  oneEnterMode: boolean;
  roundGrandTotal: 'off' | '1' | '5' | '10';

  // Compliance & Restrictions
  blockExpiredSale: boolean;
  allowPriceOverrideWithPin: boolean;
  managerPin: string;

  // Pricing & Merging
  activePriceTier: PriceTier;
  duplicateMerge: boolean;

  // Loyalty
  enableLoyalty: boolean;
  loyaltyPointsPer100Pkr: number;

  // Actions
  setAutoPrintOnPayment: (val: boolean) => void;
  setSilentPrint: (val: boolean) => void;
  setDrawerKick: (val: boolean) => void;
  setAutoOpenNextInvoice: (val: boolean) => void;
  setFocusBarcodeInput: (val: boolean) => void;
  setOneEnterMode: (val: boolean) => void;
  setRoundGrandTotal: (val: 'off' | '1' | '5' | '10') => void;
  setBlockExpiredSale: (val: boolean) => void;
  setAllowPriceOverrideWithPin: (val: boolean) => void;
  setManagerPin: (pin: string) => void;
  setActivePriceTier: (tier: PriceTier) => void;
  setDuplicateMerge: (val: boolean) => void;
  setEnableLoyalty: (val: boolean) => void;
  resetDefaults: () => void;
}

export const usePosSettingsStore = create<PosSettingsState>()(
  persist(
    (set) => ({
      autoPrintOnPayment: true,
      silentPrint: true, // Default to automated direct silent print without popup dialog
      drawerKick: true,
      autoOpenNextInvoice: true,
      focusBarcodeInput: true,
      oneEnterMode: false,
      roundGrandTotal: 'off',

      blockExpiredSale: false, // Warns unless explicitly set to block
      allowPriceOverrideWithPin: true,
      managerPin: '1234',

      activePriceTier: 'retail',
      duplicateMerge: true,

      enableLoyalty: true,
      loyaltyPointsPer100Pkr: 1,

      setAutoPrintOnPayment: (autoPrintOnPayment) => set({ autoPrintOnPayment }),
      setSilentPrint: (silentPrint) => set({ silentPrint }),
      setDrawerKick: (drawerKick) => set({ drawerKick }),
      setAutoOpenNextInvoice: (autoOpenNextInvoice) => set({ autoOpenNextInvoice }),
      setFocusBarcodeInput: (focusBarcodeInput) => set({ focusBarcodeInput }),
      setOneEnterMode: (oneEnterMode) => set({ oneEnterMode }),
      setRoundGrandTotal: (roundGrandTotal) => set({ roundGrandTotal }),
      setBlockExpiredSale: (blockExpiredSale) => set({ blockExpiredSale }),
      setAllowPriceOverrideWithPin: (allowPriceOverrideWithPin) => set({ allowPriceOverrideWithPin }),
      setManagerPin: (managerPin) => set({ managerPin }),
      setActivePriceTier: (activePriceTier) => set({ activePriceTier }),
      setDuplicateMerge: (duplicateMerge) => set({ duplicateMerge }),
      setEnableLoyalty: (enableLoyalty) => set({ enableLoyalty }),

      resetDefaults: () =>
        set({
          autoPrintOnPayment: true,
          silentPrint: false,
          drawerKick: true,
          autoOpenNextInvoice: true,
          focusBarcodeInput: true,
          blockExpiredSale: false,
          allowPriceOverrideWithPin: true,
          managerPin: '1234',
          activePriceTier: 'retail',
          duplicateMerge: true,
          enableLoyalty: true,
          loyaltyPointsPer100Pkr: 1,
        }),
    }),
    {
      name: 'pos_automation_settings',
    }
  )
);
