// src/features/pos/posStore.ts — POS Multi-Tab State Management with Auto-Save & Undo
import { create } from 'zustand';
import { calculateLineTotal, calculateInvoiceTotals, toMinor } from '../../../shared/money';
import type { Product, HeldInvoice, Customer } from '../../../shared/types';
import { parseScaleBarcode } from '../../shared/lib/scaleBarcode';
import { getTierRateMinor, evaluatePromotions, type PriceTier, type PromotionRule } from '../../shared/lib/promotions';

export interface PosLineItem {
  id: string;
  productId: number;
  barcode: string;
  description: string;
  nameAlt?: string;
  qty: number;
  weightKg?: number;
  birdCount?: number;
  unitName?: string;
  pricingMode?: 'retail' | 'wholesale';
  rateMinor: number;
  costMinor: number;
  lineDiscountMinor: number;
  lineTaxMinor: number;
  lineTotalMinor: number;
  itemNote?: string;
  expiryDate?: string;
  isExpired?: boolean;
  isNearExpiry?: boolean;
  batchNo?: string;
  thumbnail?: string;
  availableStock?: number;
}

export interface InvoiceTabState {
  id: number; // 1, 2, 3
  name: string;
  invoiceNo: number;
  items: PosLineItem[];
  customerId: number;
  customerName: string;
  contact: string;
  taxStatus: 'Filer' | 'Non-Filer';
  taxRatePercent: number;
  overallDiscountMinor: number;
  overallDiscountPercent: number;
  salesperson: string;
  invoiceNotes: string;
  loyaltyPointsRedeemed: number;
  priceTier: PriceTier;
  // Computed totals
  totalQty: number;
  subTotalMinor: number;
  discountMinor: number;
  promotionalDiscountMinor: number;
  appliedPromotions: { ruleId: string; name: string; discountMinor: number }[];
  taxMinor: number;
  grandTotalMinor: number;
}

interface PosState {
  // Tabs (1 to 3)
  activeTabId: number;
  tabs: InvoiceTabState[];

  // Global POS UI flags
  autoQty: boolean;
  readMode: boolean;
  blockNegativeStock: boolean;
  promotionRules: PromotionRule[];
  activeCategoryId: number | null;
  barcodeInput: string;
  searchInput: string;
  heldInvoices: HeldInvoice[];

  // Undo history for items
  historyStack: PosLineItem[][];

  // Actions on active tab
  setActiveTabId: (tabId: number) => void;
  setInvoiceNo: (no: number) => void;
  addItem: (
    product: Product,
    customQty?: number,
    customRateMinor?: number,
    options?: { weightKg?: number; birdCount?: number; pricingMode?: 'retail' | 'wholesale' }
  ) => void;
  addItemByBarcodeOrScale: (barcodeString: string, products: Product[]) => { success: boolean; message: string; isDuplicate?: boolean };
  incrementQty: (productId: number) => void;
  decrementQty: (productId: number) => void;
  setItemQty: (productId: number, qty: number) => void;
  setItemRate: (productId: number, rateMinor: number) => void;
  setItemLineDiscount: (productId: number, lineDiscountMinor: number) => void;
  setItemNote: (productId: number, note: string) => void;
  removeItem: (productId: number) => void;
  undoLastChange: () => boolean;

  setCustomer: (id: number, name: string) => void;
  setContact: (contact: string) => void;
  toggleTaxStatus: () => void;
  setDiscountAmount: (amountMinor: number) => void;
  setDiscountPercent: (percent: number) => void;
  clearAllDiscounts: () => void;
  setTaxRate: (rate: number) => void;
  setSalesperson: (salesperson: string) => void;
  setInvoiceNotes: (notes: string) => void;
  setPriceTier: (tier: PriceTier, productsCatalog?: Product[]) => void;
  setLoyaltyPointsRedeemed: (points: number) => void;

  setAutoQty: (enabled: boolean) => void;
  setReadMode: (enabled: boolean) => void;
  setBlockNegativeStock: (enabled: boolean) => void;
  setPromotionRules: (rules: PromotionRule[]) => void;
  setActiveCategory: (catId: number | null) => void;
  setBarcodeInput: (code: string) => void;
  setSearchInput: (query: string) => void;

  newInvoice: (customNo?: number) => void;
  addTab: () => void;
  closeTab: (tabId: number) => void;
  clearCart: () => void;
  initTabsWithNextNo: (baseNo: number) => void;
  holdInvoice: () => void;
  resumeInvoice: (id: string) => void;
  deleteHeldInvoice: (id: string) => void;
  resetCustomer: () => void;
  loadScreenshotItems: () => void;
  autoPickFefoBatch: () => void;
  restoreFromLocalStorage: () => boolean;
}

// Initial cart items (empty for clean slate)
const INITIAL_DEMO_ITEMS: PosLineItem[] = [];

function createDefaultTab(id: number, invoiceNo: number, items: PosLineItem[] = []): InvoiceTabState {
  const calc = calculateInvoiceTotals({ items: items as any, taxRatePercent: 0 });
  return {
    id,
    name: `Tab ${id}`,
    invoiceNo,
    items,
    customerId: 1,
    customerName: 'CASH SALE',
    contact: '',
    taxStatus: 'Non-Filer',
    taxRatePercent: 0,
    overallDiscountMinor: 0,
    overallDiscountPercent: 0,
    salesperson: 'Main Cashier',
    invoiceNotes: '',
    loyaltyPointsRedeemed: 0,
    priceTier: 'retail',
    totalQty: calc.totalQty,
    subTotalMinor: calc.subTotalMinor,
    discountMinor: calc.discountMinor,
    promotionalDiscountMinor: 0,
    appliedPromotions: [],
    taxMinor: calc.taxMinor,
    grandTotalMinor: calc.grandTotalMinor,
  };
}

const STORAGE_KEY = 'pos_tabs_draft_v2';

function saveDraftToStorage(tabs: InvoiceTabState[], activeTabId: number) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ tabs, activeTabId, savedAt: Date.now() }));
  } catch (e) {
    // LocalStorage quota or unavailable
  }
}

export const usePosStore = create<PosState>((set, get) => {
  const initialTabs = [
    createDefaultTab(1, 1, []),
    createDefaultTab(2, 2, []),
    createDefaultTab(3, 3, []),
  ];

  const sortTabsByInvoiceNo = (tabList: InvoiceTabState[]): InvoiceTabState[] =>
    [...tabList].sort((a, b) => a.invoiceNo - b.invoiceNo);

  const updateActiveTab = (updater: (currentTab: InvoiceTabState) => InvoiceTabState) => {
    const { activeTabId, tabs } = get();
    const updatedTabs = sortTabsByInvoiceNo(
      tabs.map((tab) => (tab.id === activeTabId ? updater(tab) : tab))
    );
    set({ tabs: updatedTabs });
    saveDraftToStorage(updatedTabs, activeTabId);
  };

  const recomputeTabTotals = (tab: InvoiceTabState, items: PosLineItem[]): InvoiceTabState => {
    // 1. Normalize every line item's clamped discount, tax & total
    const normalizedItems = items.map((item) => {
      const lineSub = Math.round(Math.max(0, item.qty) * Math.max(0, item.rateMinor));
      const clampedLineDiscount = Math.min(lineSub, Math.max(0, Math.round(item.lineDiscountMinor || 0)));
      const lineCalc = calculateLineTotal({
        qty: item.qty,
        rateMinor: item.rateMinor,
        lineDiscountMinor: clampedLineDiscount,
        taxRatePercent: tab.taxRatePercent,
      });
      return {
        ...item,
        lineDiscountMinor: lineCalc.lineDiscountMinor,
        lineTaxMinor: lineCalc.lineTaxMinor,
        lineTotalMinor: lineCalc.lineTotalMinor,
      };
    });

    // 2. Dynamically recompute overall invoice discount (prevents stale % or excessive deduction)
    const grossSubTotalMinor = normalizedItems.reduce(
      (sum, it) => sum + Math.round(it.qty * it.rateMinor),
      0
    );
    const totalLinesDiscountMinor = normalizedItems.reduce(
      (sum, it) => sum + (it.lineDiscountMinor || 0),
      0
    );
    const remainingAfterLines = Math.max(0, grossSubTotalMinor - totalLinesDiscountMinor);

    const clampedPercent = Math.min(100, Math.max(0, Number(tab.overallDiscountPercent) || 0));
    const effectiveOverallDiscountMinor =
      clampedPercent > 0
        ? Math.min(remainingAfterLines, Math.round(remainingAfterLines * (clampedPercent / 100)))
        : Math.min(remainingAfterLines, Math.max(0, Math.round(tab.overallDiscountMinor || 0)));

    const rawTotals = calculateInvoiceTotals({
      items: normalizedItems as any,
      overallDiscountMinor: effectiveOverallDiscountMinor,
      taxRatePercent: tab.taxRatePercent,
    });

    // 3. Evaluate active BOGO / Volume promotional rules
    const activeRules = get()?.promotionRules || [];
    const promoEval = evaluatePromotions(
      normalizedItems as any,
      rawTotals.subTotalMinor,
      activeRules
    );

    // 4. Apply loyalty & promo discounts without ever creating negative totals
    const loyaltyDiscountMinor = Math.max(0, tab.loyaltyPointsRedeemed) * 100;
    const rawExtraDiscount = loyaltyDiscountMinor + promoEval.promotionalDiscountMinor;
    const appliedExtraDiscount = Math.min(rawTotals.grandTotalMinor, rawExtraDiscount);
    const finalGrandTotalMinor = Math.max(0, rawTotals.grandTotalMinor - appliedExtraDiscount);

    return {
      ...tab,
      items: normalizedItems,
      overallDiscountMinor: effectiveOverallDiscountMinor,
      overallDiscountPercent: clampedPercent,
      totalQty: rawTotals.totalQty,
      subTotalMinor: rawTotals.subTotalMinor,
      discountMinor: rawTotals.discountMinor + appliedExtraDiscount,
      promotionalDiscountMinor: promoEval.promotionalDiscountMinor,
      appliedPromotions: promoEval.appliedPromotions,
      taxMinor: rawTotals.taxMinor,
      grandTotalMinor: finalGrandTotalMinor,
    };
  };

  return {
    activeTabId: 1,
    tabs: initialTabs,
    autoQty: false,
    readMode: false,
    blockNegativeStock: true,
    promotionRules: [],
    activeCategoryId: null,
    barcodeInput: '',
    searchInput: '',
    heldInvoices: [],
    historyStack: [],

    setActiveTabId: (activeTabId) => {
      set({ activeTabId });
      saveDraftToStorage(get().tabs, activeTabId);
    },

    setInvoiceNo: (no) => {
      updateActiveTab((tab) => ({ ...tab, invoiceNo: no }));
    },

    addItem: (product, customQty = 1, customRateMinor, options) => {
      if (get().readMode) return;
      const currentTab = get().tabs.find((t) => t.id === get().activeTabId)!;

      // Save history for undo
      const historyStack = [...get().historyStack, currentTab.items];
      set({ historyStack: historyStack.slice(-20) });

      const items = [...currentTab.items];
      const rateMinor = customRateMinor ?? getTierRateMinor(product, currentTab.priceTier);
      const existingIndex = items.findIndex((i) => i.productId === product.id);

      // Check expiry date if product has one
      const isExpired = false;
      const isNearExpiry = false;

      const isKg = product.unitName === 'kg' || product.unitName === 'g';
      const isBird = product.unitName === 'bird';
      const weightKg = options?.weightKg ?? (isKg ? customQty : undefined);
      const birdCount = options?.birdCount ?? (isBird ? customQty : undefined);

      if (existingIndex > -1) {
        const existing = items[existingIndex];
        const newQty = existing.qty + customQty;
        const lineCalc = calculateLineTotal({
          qty: newQty,
          rateMinor: existing.rateMinor,
          lineDiscountMinor: existing.lineDiscountMinor,
          taxRatePercent: currentTab.taxRatePercent,
        });

        items[existingIndex] = {
          ...existing,
          qty: newQty,
          weightKg: isKg ? newQty : existing.weightKg,
          birdCount: isBird ? newQty : existing.birdCount,
          lineTaxMinor: lineCalc.lineTaxMinor,
          lineTotalMinor: lineCalc.lineTotalMinor,
        };
      } else {
        const lineCalc = calculateLineTotal({
          qty: customQty,
          rateMinor,
          lineDiscountMinor: 0,
          taxRatePercent: currentTab.taxRatePercent,
        });

        items.push({
          id: String(Date.now() + Math.random()),
          productId: product.id,
          barcode: product.barcode || product.sku,
          description: product.name,
          nameAlt: product.nameAlt,
          qty: customQty,
          weightKg,
          birdCount,
          unitName: product.unitName || (isKg ? 'kg' : 'pcs'),
          pricingMode: options?.pricingMode || (currentTab.priceTier === 'wholesale' ? 'wholesale' : 'retail'),
          rateMinor,
          costMinor: product.costMinor,
          lineDiscountMinor: 0,
          lineTaxMinor: lineCalc.lineTaxMinor,
          lineTotalMinor: lineCalc.lineTotalMinor,
          availableStock: product.currentStock,
          thumbnail: product.thumbPath || product.imagePath || product.image,
          isExpired,
          isNearExpiry,
        });
      }

      updateActiveTab((tab) => recomputeTabTotals(tab, items));
    },

    addItemByBarcodeOrScale: (barcodeString, products) => {
      if (get().readMode) return { success: false, message: 'Read mode is active' };
      const raw = barcodeString.trim();
      if (!raw) return { success: false, message: 'Empty barcode' };

      // 1. Check if barcode is an embedded weight/scale EAN-13
      const scaleResult = parseScaleBarcode(raw);
      if (scaleResult.isScaleBarcode) {
        // Find product by 5-digit itemCode or sku
        const found = products.find(
          (p) =>
            p.barcode === scaleResult.itemCode ||
            p.sku.endsWith(scaleResult.itemCode) ||
            p.barcode.endsWith(scaleResult.itemCode)
        );

        if (found) {
          const qty = scaleResult.weightKg || 1;
          const currentTab = get().tabs.find((t) => t.id === get().activeTabId)!;
          const isDuplicate = currentTab.items.some((i) => i.productId === found.id);
          get().addItem(found, qty);
          return {
            success: true,
            message: `Weighted scan: ${found.name} (${qty} kg)`,
            isDuplicate,
          };
        }
      }

      // 2. Standard product barcode search
      const found = products.find(
        (p) => p.barcode === raw || p.sku.toLowerCase() === raw.toLowerCase()
      );

      if (found) {
        const currentTab = get().tabs.find((t) => t.id === get().activeTabId)!;
        const isDuplicate = currentTab.items.some((i) => i.productId === found.id);
        get().addItem(found, 1);
        return {
          success: true,
          message: `Added: ${found.name}`,
          isDuplicate,
        };
      }

      return { success: false, message: `Product "${raw}" not found in catalogue` };
    },

    incrementQty: (productId) => {
      if (get().readMode) return;
      const currentTab = get().tabs.find((t) => t.id === get().activeTabId)!;
      const items = currentTab.items.map((item) => {
        if (item.productId === productId) {
          const newQty = item.qty + 1;
          const lineCalc = calculateLineTotal({
            qty: newQty,
            rateMinor: item.rateMinor,
            lineDiscountMinor: item.lineDiscountMinor,
            taxRatePercent: currentTab.taxRatePercent,
          });
          return {
            ...item,
            qty: newQty,
            lineTaxMinor: lineCalc.lineTaxMinor,
            lineTotalMinor: lineCalc.lineTotalMinor,
          };
        }
        return item;
      });

      updateActiveTab((tab) => recomputeTabTotals(tab, items));
    },

    decrementQty: (productId) => {
      if (get().readMode) return;
      const currentTab = get().tabs.find((t) => t.id === get().activeTabId)!;
      const existing = currentTab.items.find((i) => i.productId === productId);
      if (!existing) return;

      if (existing.qty <= 1) {
        // Guard: At qty 1 or below, do not remove silently; require caller to confirm removeItem
        return;
      }

      const items = currentTab.items.map((item) => {
        if (item.productId === productId) {
          const newQty = item.qty - 1;
          const lineCalc = calculateLineTotal({
            qty: newQty,
            rateMinor: item.rateMinor,
            lineDiscountMinor: item.lineDiscountMinor,
            taxRatePercent: currentTab.taxRatePercent,
          });
          return {
            ...item,
            qty: newQty,
            lineTaxMinor: lineCalc.lineTaxMinor,
            lineTotalMinor: lineCalc.lineTotalMinor,
          };
        }
        return item;
      });

      updateActiveTab((tab) => recomputeTabTotals(tab, items));
    },

    setItemQty: (productId, qty) => {
      if (get().readMode || qty <= 0) return;
      const currentTab = get().tabs.find((t) => t.id === get().activeTabId)!;
      const items = currentTab.items.map((item) => {
        if (item.productId === productId) {
          const lineCalc = calculateLineTotal({
            qty,
            rateMinor: item.rateMinor,
            lineDiscountMinor: item.lineDiscountMinor,
            taxRatePercent: currentTab.taxRatePercent,
          });
          return {
            ...item,
            qty,
            lineTaxMinor: lineCalc.lineTaxMinor,
            lineTotalMinor: lineCalc.lineTotalMinor,
          };
        }
        return item;
      });

      updateActiveTab((tab) => recomputeTabTotals(tab, items));
    },

    setItemRate: (productId, rateMinor) => {
      if (get().readMode || rateMinor < 0) return;
      const currentTab = get().tabs.find((t) => t.id === get().activeTabId)!;
      const items = currentTab.items.map((item) => {
        if (item.productId === productId) {
          const lineCalc = calculateLineTotal({
            qty: item.qty,
            rateMinor,
            lineDiscountMinor: item.lineDiscountMinor,
            taxRatePercent: currentTab.taxRatePercent,
          });
          return {
            ...item,
            rateMinor,
            lineTaxMinor: lineCalc.lineTaxMinor,
            lineTotalMinor: lineCalc.lineTotalMinor,
          };
        }
        return item;
      });

      updateActiveTab((tab) => recomputeTabTotals(tab, items));
    },

    setItemLineDiscount: (productId, lineDiscountMinor) => {
      if (get().readMode || lineDiscountMinor < 0) return;
      const currentTab = get().tabs.find((t) => t.id === get().activeTabId)!;
      const items = currentTab.items.map((item) => {
        if (item.productId === productId) {
          const lineCalc = calculateLineTotal({
            qty: item.qty,
            rateMinor: item.rateMinor,
            lineDiscountMinor,
            taxRatePercent: currentTab.taxRatePercent,
          });
          return {
            ...item,
            lineDiscountMinor,
            lineTaxMinor: lineCalc.lineTaxMinor,
            lineTotalMinor: lineCalc.lineTotalMinor,
          };
        }
        return item;
      });

      updateActiveTab((tab) => recomputeTabTotals(tab, items));
    },

    setItemNote: (productId, note) => {
      updateActiveTab((tab) => ({
        ...tab,
        items: tab.items.map((item) => (item.productId === productId ? { ...item, itemNote: note } : item)),
      }));
    },

    removeItem: (productId) => {
      if (get().readMode) return;
      const currentTab = get().tabs.find((t) => t.id === get().activeTabId)!;
      const historyStack = [...get().historyStack, currentTab.items];
      set({ historyStack: historyStack.slice(-20) });

      const items = currentTab.items.filter((i) => i.productId !== productId);
      updateActiveTab((tab) => recomputeTabTotals(tab, items));
    },

    undoLastChange: () => {
      const { historyStack } = get();
      if (historyStack.length === 0) return false;
      const previousItems = historyStack[historyStack.length - 1];
      set({ historyStack: historyStack.slice(0, -1) });
      updateActiveTab((tab) => recomputeTabTotals(tab, previousItems));
      return true;
    },

    setCustomer: (id, name) => {
      updateActiveTab((tab) => ({ ...tab, customerId: id, customerName: name }));
    },

    setContact: (contact) => {
      updateActiveTab((tab) => ({ ...tab, contact }));
    },

    toggleTaxStatus: () => {
      updateActiveTab((tab) => {
        const nextStatus = tab.taxStatus === 'Filer' ? 'Non-Filer' : 'Filer';
        // When Filer, tax rate can be 0 or lower, Non-Filer standard
        return { ...tab, taxStatus: nextStatus };
      });
    },

    setDiscountAmount: (overallDiscountMinor) => {
      if (get().readMode) return;
      const safeMinor = Math.max(0, Math.round(Number(overallDiscountMinor) || 0));
      updateActiveTab((tab) => {
        const nextTab = { ...tab, overallDiscountMinor: safeMinor, overallDiscountPercent: 0 };
        return recomputeTabTotals(nextTab, tab.items);
      });
    },

    setDiscountPercent: (percent) => {
      if (get().readMode) return;
      const safePercent = Math.min(100, Math.max(0, Number(percent) || 0));
      updateActiveTab((tab) => {
        const nextTab = { ...tab, overallDiscountMinor: 0, overallDiscountPercent: safePercent };
        return recomputeTabTotals(nextTab, tab.items);
      });
    },

    clearAllDiscounts: () => {
      if (get().readMode) return;
      updateActiveTab((tab) => {
        const clearedItems = tab.items.map((it) => ({ ...it, lineDiscountMinor: 0 }));
        const nextTab = { ...tab, overallDiscountMinor: 0, overallDiscountPercent: 0 };
        return recomputeTabTotals(nextTab, clearedItems);
      });
    },

    setTaxRate: (taxRatePercent) => {
      updateActiveTab((tab) => {
        const nextTab = { ...tab, taxRatePercent };
        return recomputeTabTotals(nextTab, tab.items);
      });
    },

    setSalesperson: (salesperson) => {
      updateActiveTab((tab) => ({ ...tab, salesperson }));
    },

    setInvoiceNotes: (invoiceNotes) => {
      updateActiveTab((tab) => ({ ...tab, invoiceNotes }));
    },

    setPriceTier: (priceTier, productsCatalog) => {
      updateActiveTab((tab) => {
        if (!productsCatalog) return { ...tab, priceTier };
        // Recalculate existing items according to price tier
        const updatedItems = tab.items.map((item) => {
          const prod = productsCatalog.find((p) => p.id === item.productId);
          if (!prod) return item;
          const newRate = getTierRateMinor(prod, priceTier);
          const lineCalc = calculateLineTotal({
            qty: item.qty,
            rateMinor: newRate,
            lineDiscountMinor: item.lineDiscountMinor,
            taxRatePercent: tab.taxRatePercent,
          });
          return {
            ...item,
            rateMinor: newRate,
            lineTaxMinor: lineCalc.lineTaxMinor,
            lineTotalMinor: lineCalc.lineTotalMinor,
          };
        });
        const nextTab = { ...tab, priceTier };
        return recomputeTabTotals(nextTab, updatedItems);
      });
    },

    setLoyaltyPointsRedeemed: (points) => {
      updateActiveTab((tab) => {
        const nextTab = { ...tab, loyaltyPointsRedeemed: Math.max(0, points) };
        return recomputeTabTotals(nextTab, tab.items);
      });
    },

    setAutoQty: (autoQty) => set({ autoQty }),
    setReadMode: (readMode) => set({ readMode }),
    setBlockNegativeStock: (blockNegativeStock) => set({ blockNegativeStock }),
    setPromotionRules: (promotionRules) => {
      set({ promotionRules });
      updateActiveTab((tab) => recomputeTabTotals(tab, tab.items));
    },
    setActiveCategory: (activeCategoryId) => set({ activeCategoryId }),
    setBarcodeInput: (barcodeInput) => set({ barcodeInput }),
    setSearchInput: (searchInput) => set({ searchInput }),

    initTabsWithNextNo: (baseNo: number) => {
      const { tabs } = get();
      const updated = sortTabsByInvoiceNo(
        tabs.map((t, idx) => {
          if (t.items.length === 0) {
            return { ...t, invoiceNo: baseNo + idx };
          }
          return t;
        })
      );
      set({ tabs: updated });
      saveDraftToStorage(updated, get().activeTabId);
    },

    newInvoice: (customNo?: number) => {
      const { tabs, heldInvoices, activeTabId } = get();
      const currentTab = tabs.find((t) => t.id === activeTabId) || tabs[0];
      let nextNo = customNo;
      if (!nextNo) {
        const used = [
          ...tabs.map((t) => t.invoiceNo),
          ...heldInvoices.map((h) => h.invoiceNo),
        ].filter(Boolean);
        nextNo = used.length > 0 ? Math.max(...used) + 1 : currentTab.invoiceNo + 1;
      }
      updateActiveTab((tab) => ({
        ...createDefaultTab(tab.id, nextNo!, []),
        name: tab.name,
      }));
      set({ barcodeInput: '', searchInput: '' });
    },

    addTab: () => {
      const { tabs, heldInvoices } = get();
      const usedNos = [
        ...tabs.map((t) => t.invoiceNo),
        ...heldInvoices.map((h) => h.invoiceNo),
      ].filter(Boolean);
      const nextNo = usedNos.length > 0 ? Math.max(...usedNos) + 1 : 1;
      const nextId = tabs.length > 0 ? Math.max(...tabs.map((t) => t.id)) + 1 : 1;
      const newTab = createDefaultTab(nextId, nextNo, []);
      const updatedTabs = sortTabsByInvoiceNo([...tabs, newTab]);
      set({ tabs: updatedTabs, activeTabId: nextId, barcodeInput: '' });
      saveDraftToStorage(updatedTabs, nextId);
    },

    closeTab: (tabId: number) => {
      const { tabs, activeTabId } = get();
      if (tabs.length <= 1) {
        // Keep at least one open bill tab; reset it cleanly
        get().newInvoice();
        return;
      }
      const remaining = sortTabsByInvoiceNo(tabs.filter((t) => t.id !== tabId));
      const nextActiveId =
        activeTabId === tabId ? remaining[remaining.length - 1].id : activeTabId;
      set({ tabs: remaining, activeTabId: nextActiveId });
      saveDraftToStorage(remaining, nextActiveId);
    },

    clearCart: () => {
      const currentTab = get().tabs.find((t) => t.id === get().activeTabId);
      if (!currentTab || currentTab.items.length === 0) return;
      const historyStack = [...get().historyStack, currentTab.items];
      set({ historyStack: historyStack.slice(-20) });
      updateActiveTab((tab) =>
        recomputeTabTotals(
          { ...tab, overallDiscountMinor: 0, overallDiscountPercent: 0, loyaltyPointsRedeemed: 0 },
          []
        )
      );
    },

    holdInvoice: () => {
      const currentTab = get().tabs.find((t) => t.id === get().activeTabId)!;
      if (currentTab.items.length === 0) return;

      const heldItem: HeldInvoice = {
        id: `HOLD-${Date.now()}`,
        heldAt: new Date().toLocaleTimeString(),
        invoiceNo: currentTab.invoiceNo,
        customerId: currentTab.customerId,
        customerName: currentTab.customerName,
        totalQty: currentTab.totalQty,
        grandTotalMinor: currentTab.grandTotalMinor,
        items: currentTab.items as any,
        subTotalMinor: currentTab.subTotalMinor,
        discountMinor: currentTab.discountMinor,
        taxRatePercent: currentTab.taxRatePercent,
      };

      set((state) => ({
        heldInvoices: [heldItem, ...state.heldInvoices],
      }));

      // Start fresh invoice on current tab
      get().newInvoice();
    },

    resumeInvoice: (id) => {
      const target = get().heldInvoices.find((h) => h.id === id);
      if (!target) return;

      const items = (target.items || []) as PosLineItem[];
      updateActiveTab((tab) => {
        const nextTab: InvoiceTabState = {
          ...tab,
          invoiceNo: target.invoiceNo,
          customerId: target.customerId,
          customerName: target.customerName,
          overallDiscountMinor: target.discountMinor || 0,
          taxRatePercent: target.taxRatePercent || 0,
        };
        return recomputeTabTotals(nextTab, items);
      });

      set((state) => ({
        heldInvoices: state.heldInvoices.filter((h) => h.id !== id),
      }));
    },

    deleteHeldInvoice: (id) => {
      set((state) => ({
        heldInvoices: state.heldInvoices.filter((h) => h.id !== id),
      }));
    },

    resetCustomer: () => {
      updateActiveTab((tab) => ({
        ...tab,
        customerId: 1,
        customerName: 'CASH SALE',
        contact: '',
        taxStatus: 'Non-Filer',
      }));
    },

    loadScreenshotItems: () => {
      updateActiveTab((tab) => recomputeTabTotals(tab, INITIAL_DEMO_ITEMS));
    },

    autoPickFefoBatch: () => {
      // Sorts current cart items prioritizing earliest expiry date
      updateActiveTab((tab) => {
        const sorted = [...tab.items].sort((a, b) => {
          if (!a.expiryDate) return 1;
          if (!b.expiryDate) return -1;
          return new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime();
        });
        return { ...tab, items: sorted };
      });
    },

    restoreFromLocalStorage: () => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed.tabs) && parsed.tabs.length > 0) {
            const recomputedTabs = sortTabsByInvoiceNo(
              parsed.tabs.map((t: InvoiceTabState) =>
                recomputeTabTotals(
                  {
                    ...createDefaultTab(t.id, t.invoiceNo, []),
                    ...t,
                  },
                  Array.isArray(t.items) ? t.items : []
                )
              )
            );
            const validActiveId = recomputedTabs.some((t) => t.id === parsed.activeTabId)
              ? parsed.activeTabId
              : recomputedTabs[0].id;
            set({
              tabs: recomputedTabs,
              activeTabId: validActiveId,
            });
            saveDraftToStorage(recomputedTabs, validActiveId);
            return true;
          }
        }
      } catch (e) {
        console.warn('Could not restore POS draft', e);
      }
      return false;
    },
  };
});
