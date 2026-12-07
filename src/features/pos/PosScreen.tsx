// src/features/pos/PosScreen.tsx — Classic POS Terminal Layout matching reference UI
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Search,
  Barcode as BarcodeIcon,
  Plus,
  Minus,
  CreditCard,
  User,
  Pause,
  X,
  Lock,
  Banknote,
  ChevronUp,
  ChevronDown,
  Scale,
} from 'lucide-react';
import { usePosStore, type PosLineItem } from './posStore';
import {
  connectSerialScale,
  isWebSerialSupported,
  type ScaleConnectionHandle,
  type ScaleReading,
} from '../../shared/lib/weighingScale';
import { formatPosNumber, formatMoney, toMinor, toMajor } from '../../../shared/money';
import { useToast } from '../../shared/ui/Toast';
import { ConfirmDialog } from '../../shared/ui/Dialog';
import { PaymentModal } from './components/PaymentModal';
import { HoldInvoicesModal } from './components/HoldInvoicesModal';
import { CustomerSalesInfoModal } from './components/CustomerSalesInfoModal';
import { AddProductModal } from './components/AddProductModal';
import { SearchProductsModal } from './components/SearchProductsModal';
import { ReverseSaleModal } from './components/ReverseSaleModal';
import { InvoiceSearchModal } from './components/InvoiceSearchModal';
import { QuickCustomerModal } from './components/QuickCustomerModal';
import { ProductImage3D } from '../../shared/ui/ProductImage3D';
import { useModalEscape } from '../../shared/lib/modalStack';
import { QuantityPickerModal } from './components/QuantityPickerModal';
import { PosSettingsModal } from './components/PosSettingsModal';
import { ManagerPinModal } from './components/ManagerPinModal';
import { DiscountModal } from './components/DiscountModal';
import { ShortcutCheatSheetModal } from './components/ShortcutCheatSheetModal';
import { useKeyboardShortcuts } from '../../shared/hooks/useKeyboardShortcuts';
import { PosValue, usePosLocale } from './posLocale';
import { appApi } from '../../shared/api';
import { useSoundStore } from '../../shared/stores/soundStore';
import { usePosSettingsStore } from '../../shared/stores/posSettingsStore';
import { posAutomation } from '../../shared/lib/posAutomation';
import type { Product, Category, Customer } from '../../../shared/types';

interface ConfirmState {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  variant: 'danger' | 'warning' | 'primary';
  onConfirm: () => void;
}

export const PosScreen: React.FC = () => {
  const {
    activeTabId,
    setActiveTabId,
    tabs,
    autoQty,
    setAutoQty,
    readMode,
    setReadMode,
    blockNegativeStock,
    activeCategoryId,
    setActiveCategory,
    barcodeInput,
    setBarcodeInput,
    heldInvoices,
    addItem,
    addItemByBarcodeOrScale,
    incrementQty,
    decrementQty,
    setItemQty,
    setItemRate,
    setItemLineDiscount,
    removeItem,
    undoLastChange,
    setCustomer,
    setContact,
    toggleTaxStatus,
    setDiscountAmount,
    setDiscountPercent,
    clearAllDiscounts,
    setTaxRate,
    setPriceTier,
    newInvoice,
    holdInvoice,
    resetCustomer,
    restoreFromLocalStorage,
  } = usePosStore();

  const currentTab = tabs.find((t) => t.id === activeTabId) || tabs[0];
  const {
    invoiceNo,
    items,
    totalQty,
    subTotalMinor,
    discountMinor,
    overallDiscountMinor,
    appliedPromotions,
    overallDiscountPercent,
    taxMinor,
    taxRatePercent,
    grandTotalMinor,
    customerId,
    customerName,
    contact,
    taxStatus,
    priceTier,
  } = currentTab;

  const { t, copy, label, dir, ur } = usePosLocale();
  const { playSound } = useSoundStore();
  const { allowPriceOverrideWithPin, focusBarcodeInput, roundGrandTotal } = usePosSettingsStore();
  const { showToast } = useToast();

  // Live clock for the green clock badge
  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    })
  );

  useEffect(() => {
    const id = setInterval(() => {
      setClockText(
        new Date().toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
      );
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Modals state
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [isHoldOpen, setIsHoldOpen] = useState(false);
  const [isCustomerInfoOpen, setIsCustomerInfoOpen] = useState(false);
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [isReverseSaleOpen, setIsReverseSaleOpen] = useState(false);
  const [isSearchProductsOpen, setIsSearchProductsOpen] = useState(false);
  const [isInvoiceSearchOpen, setIsInvoiceSearchOpen] = useState(false);
  const [isQuickCustomerOpen, setIsQuickCustomerOpen] = useState(false);
  const [isPosSettingsOpen, setIsPosSettingsOpen] = useState(false);
  const [isDiscountModalOpen, setIsDiscountModalOpen] = useState(false);
  const [discountModalScope, setDiscountModalScope] = useState<'invoice' | 'line'>('invoice');
  const [discountTargetItem, setDiscountTargetItem] = useState<PosLineItem | null>(null);
  const maxAuthorizedDiscountPercent = useMemo(() => {
    try {
      const raw = localStorage.getItem('zia_current_user');
      const role = raw ? String(JSON.parse(raw)?.roleName || '').toLowerCase() : 'admin';
      if (role.includes('admin') || role.includes('owner')) return 100;
      if (role.includes('manager')) return 50;
      return 15;
    } catch {
      return 100;
    }
  }, []);
  const [isShortcutSheetOpen, setIsShortcutSheetOpen] = useState(false);
  const [isPrintingReceipt, setIsPrintingReceipt] = useState(false);

  // Confirm Dialog state
  const [confirmState, setConfirmState] = useState<ConfirmState>({
    open: false,
    title: '',
    message: '',
    confirmLabel: 'Confirm',
    variant: 'danger',
    onConfirm: () => {},
  });

  // Inputs & selection
  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const [productQuery, setProductQuery] = useState('');
  const [panelSearch, setPanelSearch] = useState('');
  const [scanStatus, setScanStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [lastAddedProductId, setLastAddedProductId] = useState<number | null>(null);
  const [selectedRowIndex, setSelectedRowIndex] = useState<number>(0);

  // Data
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);

  // Shift & Register
  const [registerShift, setRegisterShift] = useState<any>(null);
  const [isOpenRegisterModalOpen, setIsOpenRegisterModalOpen] = useState(false);
  const [openCashierName, setOpenCashierName] = useState('Zia Admin');
  const [openDenoms, setOpenDenoms] = useState<Record<number, number>>({
    5000: 0,
    1000: 3,
    500: 2,
    100: 10,
    50: 0,
    20: 0,
    10: 0,
  });
  const [isOpeningShift, setIsOpeningShift] = useState(false);

  // Manager PIN modal state
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [pinActionTitle, setPinActionTitle] = useState('');
  const [pinActionReason, setPinActionReason] = useState('');
  const [pinSuccessCallback, setPinSuccessCallback] = useState<(() => void) | null>(null);

  // Quantity Picker Popover
  const [qtyPickerProduct, setQtyPickerProduct] = useState<Product | null>(null);
  const [isQtyPickerOpen, setIsQtyPickerOpen] = useState(false);

  // Nested-safe global Escape (Esc): closes ONLY the topmost dialog; cart, discounts & invoice data are untouched
  useModalEscape(isHoldOpen, () => setIsHoldOpen(false));
  useModalEscape(isCustomerInfoOpen, () => setIsCustomerInfoOpen(false));
  useModalEscape(isAddProductOpen, () => setIsAddProductOpen(false));
  useModalEscape(isSearchProductsOpen, () => setIsSearchProductsOpen(false));
  useModalEscape(isReverseSaleOpen, () => setIsReverseSaleOpen(false));
  useModalEscape(isInvoiceSearchOpen, () => setIsInvoiceSearchOpen(false));
  useModalEscape(isQuickCustomerOpen, () => setIsQuickCustomerOpen(false));
  useModalEscape(isShortcutSheetOpen, () => setIsShortcutSheetOpen(false));
  useModalEscape(isQtyPickerOpen, () => setIsQtyPickerOpen(false));
  useModalEscape(isPosSettingsOpen, () => setIsPosSettingsOpen(false));
  useModalEscape(isOpenRegisterModalOpen, () => setIsOpenRegisterModalOpen(false));
  useModalEscape(isPinModalOpen, () => setIsPinModalOpen(false));

  // Live Digital Weighing Scale (RS-232 / USB / Bluetooth Web Serial)
  const [posScaleHandle, setPosScaleHandle] = useState<ScaleConnectionHandle | null>(null);
  const [posScaleReading, setPosScaleReading] = useState<ScaleReading | null>(null);

  useEffect(() => {
    return () => {
      posScaleHandle?.disconnect().catch(() => {});
    };
  }, [posScaleHandle]);

  const handleScaleAction = async () => {
    if (!posScaleHandle) {
      if (!isWebSerialSupported()) {
        showToast(copy("Connect a USB/RS-232 scale in Settings → Printer & Hardware", "ترتیبات میں پرنٹر اور ہارڈویئر کے تحت USB/RS-232 ترازو جوڑیں"), 'info');
        return;
      }
      try {
        const handle = await connectSerialScale(
          { baudRate: 9600 },
          (reading) => setPosScaleReading(reading),
          (err) => showToast(copy(`Scale error: ${err.message}`, `ترازو کی خرابی: ${err.message}`), 'error')
        );
        setPosScaleHandle(handle);
        showToast(copy("Digital weighing scale connected to POS!", "ڈیجیٹل ترازو منسلک ہو گیا۔"), 'success');
      } catch (err: any) {
        showToast(err?.message || copy("Scale connection cancelled", "ترازو کا کنکشن منسوخ کیا گیا۔"), 'info');
      }
      return;
    }

    // Apply live stable weight to selected cart item
    if (posScaleReading && posScaleReading.weightKg > 0 && items.length > 0) {
      const targetItem = items[selectedRowIndex] || items[items.length - 1];
      setItemQty(targetItem.productId, posScaleReading.weightKg);
      playSound('scanSuccess');
      showToast(copy(`Applied ${posScaleReading.weightKg.toFixed(3)} kg to ${targetItem.description}`, `${targetItem.description} پر ${posScaleReading.weightKg.toFixed(3)} kg وزن لگا دیا گیا۔`), 'success');
      refocusScanner();
    } else {
      showToast(copy("Place item on scale & select a cart row to apply weight", "آئٹم ترازو پر رکھیں اور وزن لگانے کے لیے کارٹ کی سطر منتخب کریں۔"), 'info');
    }
  };

  const refocusScanner = useCallback(() => {
    setTimeout(() => {
      barcodeInputRef.current?.focus();
    }, 60);
  }, []);

  const openConfirm = useCallback((opts: Omit<ConfirmState, 'open'>) => {
    setConfirmState({ ...opts, open: true });
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmState((prev) => ({ ...prev, open: false }));
    refocusScanner();
  }, [refocusScanner]);

  // Rounding
  const applyRounding = (amountMinor: number, mode: 'off' | '1' | '5' | '10') => {
    if (mode === 'off') return amountMinor;
    const roundMinor = parseInt(mode, 10) * 100;
    return Math.round(amountMinor / roundMinor) * roundMinor;
  };
  const payableGrandTotalMinor = applyRounding(grandTotalMinor, roundGrandTotal);

  // Register Shift Check
  useEffect(() => {
    const checkShift = async () => {
      try {
        const res = await appApi.shifts.getCurrent();
        setRegisterShift(res.ok && res.data ? res.data : null);
      } catch {
        setRegisterShift(null);
      }
    };
    checkShift();
  }, []);

  const totalOpenFromDenoms = [5000, 1000, 500, 100, 50, 20, 10].reduce(
    (sum, d) => sum + d * (openDenoms[d] || 0),
    0
  );

  const handleOpenRegisterShift = async (e?: React.FormEvent) => {
    if (e && e.preventDefault) e.preventDefault();
    if (isOpeningShift) return;
    setIsOpeningShift(true);
    try {
      const res = await appApi.shifts.open(
        toMinor(totalOpenFromDenoms),
        openCashierName,
        JSON.stringify(openDenoms)
      );
      if (res.ok) {
        playSound('tileClick');
        showToast(copy("Cash register shift opened! POS unlocked.", "کیش رجسٹر کی شفٹ کھل گئی۔ پوائنٹ آف سیل دستیاب ہے۔"), 'success');
        setRegisterShift(
          res.data || {
            id: Date.now(),
            status: 'open',
            cashierName: openCashierName,
            openingCashMinor: toMinor(totalOpenFromDenoms),
          }
        );
        setIsOpenRegisterModalOpen(false);
        const curRes = await appApi.shifts.getCurrent();
        if (curRes.ok && curRes.data) setRegisterShift(curRes.data);
        refocusScanner();
      } else {
        showToast(res.error || copy("Failed to open register", "رجسٹر نہیں کھل سکا۔"), 'error');
      }
    } catch (err: any) {
      showToast(err?.message || copy("Failed to open register shift", "رجسٹر کی شفٹ نہیں کھل سکی۔"), 'error');
    } finally {
      setIsOpeningShift(false);
    }
  };

  // Restore draft on mount
  useEffect(() => {
    restoreFromLocalStorage();
  }, []);

  // Load products, categories, customers
  const loadInitialData = async () => {
    try {
      const [catRes, prodRes, custRes] = await Promise.all([
        appApi.categories.getAll(),
        appApi.products.getAll(),
        appApi.customers.getAll(),
      ]);
      if (catRes.ok && catRes.data) setCategories(catRes.data);
      if (prodRes.ok && prodRes.data) setProducts(prodRes.data);
      if (custRes.ok && custRes.data) setCustomers(custRes.data);
    } catch (err) {
      console.warn('API error, using defaults', err);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  const anyModalOpen =
    isPaymentOpen ||
    isHoldOpen ||
    isCustomerInfoOpen ||
    isAddProductOpen ||
    isReverseSaleOpen ||
    isSearchProductsOpen ||
    isInvoiceSearchOpen ||
    isQuickCustomerOpen ||
    isPosSettingsOpen ||
    isDiscountModalOpen ||
    isShortcutSheetOpen ||
    isPinModalOpen ||
    isQtyPickerOpen ||
    isOpenRegisterModalOpen ||
    confirmState.open;

  useEffect(() => {
    if (focusBarcodeInput && !anyModalOpen && registerShift) {
      const timer = setTimeout(() => {
        barcodeInputRef.current?.focus();
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [focusBarcodeInput, anyModalOpen, activeTabId, registerShift]);

  // Add product helper with negative-stock guard
  const handleAddProduct = useCallback(
    (p: Product, qty = 1) => {
      if (readMode) {
        showToast(copy("Read Mode is active", "صرف مطالعہ کا موڈ فعال ہے۔"), 'info');
        return;
      }
      if (blockNegativeStock && p.trackStock !== false) {
        const existingInCart = items.find((i) => i.productId === p.id)?.qty || 0;
        if (p.currentStock <= 0 || existingInCart + qty > p.currentStock) {
          playSound('notFoundError');
          showToast(
            copy(`Insufficient stock for "${p.name}" (Available: ${p.currentStock})`, `${p.name} کا اسٹاک ناکافی ہے۔ دستیاب: ${p.currentStock}`),
            'error'
          );
          return;
        }
      }
      addItem(p, qty);
      setLastAddedProductId(p.id);
      setTimeout(() => setLastAddedProductId(null), 1000);
      playSound('tileClick');
      refocusScanner();
    },
    [readMode, blockNegativeStock, items, addItem, playSound, showToast, refocusScanner]
  );

  // Print receipt
  const handlePrintReceipt = async () => {
    if (isPrintingReceipt) return;
    if (items.length === 0) {
      showToast(copy("Cart is empty — add items to print receipt", "کارٹ خالی ہے۔ رسید پرنٹ کرنے سے پہلے اشیا شامل کریں۔"), 'info');
      return;
    }
    setIsPrintingReceipt(true);
    try {
      const res = await posAutomation.printDirectThermal({
        invoiceNo,
        customerName,
        totalQty,
        subTotalMinor,
        discountMinor,
        taxMinor,
        grandTotalMinor: payableGrandTotalMinor,
        cashReceivedMinor: payableGrandTotalMinor,
        changeReturnedMinor: 0,
        items,
      });
      if (res.success) {
        playSound('scanSuccess');
        showToast(copy("Receipt printed successfully!", "رسید پرنٹ ہو گئی۔"), 'success');
      } else {
        showToast(res.error || copy("Failed to print receipt", "رسید پرنٹ نہیں ہو سکی۔"), 'error');
      }
    } catch (err: any) {
      showToast(err?.message || copy("Print error", "پرنٹ کرنے میں خرابی ہوئی۔"), 'error');
    } finally {
      setIsPrintingReceipt(false);
      refocusScanner();
    }
  };

  // Cycle open bill tabs via ▲ / ▼ spinner
  const cycleTab = (dir: -1 | 1) => {
    if (tabs.length <= 1) return;
    const idx = tabs.findIndex((t) => t.id === activeTabId);
    const nextIdx = (idx + dir + tabs.length) % tabs.length;
    setActiveTabId(tabs[nextIdx].id);
    playSound('tileClick');
  };

  // Keyboard shortcuts
  useKeyboardShortcuts({
    onNewInvoice: () => {
      newInvoice();
      playSound('tileClick');
      showToast(copy("New invoice started (F1)", "نئی انوائس شروع ہو گئی (F1)۔"), 'info');
      refocusScanner();
    },
    onReturnSale: () => setIsReverseSaleOpen(true),
    onSearchProducts: () => setIsSearchProductsOpen(true),
    onCatalog: () => {
      const nextTier = priceTier === 'retail' ? 'wholesale' : 'retail';
      setPriceTier(nextTier, products);
      playSound('tileClick');
      showToast(copy(`Switched to ${nextTier.toUpperCase()} rate (F4)`, `${nextTier === 'wholesale' ? 'تھوک' : 'پرچون'} قیمت منتخب ہو گئی (F4)۔`), 'info');
    },
    onPrintReceipt: () => handlePrintReceipt(),
    onHoldInvoice: () => {
      if (items.length > 0) {
        holdInvoice();
        playSound('hold');
        showToast(copy("Invoice held (F8)", "انوائس روک دی گئی (F8)۔"), 'info');
        refocusScanner();
      } else {
        setIsHoldOpen(true);
      }
    },
    onDiscount: () => setIsDiscountModalOpen(true),
    onPayment: () => {
      if (items.length > 0) {
        setIsPaymentOpen(true);
      } else {
        playSound('notFoundError');
        showToast(copy("Add items before payment", "ادائیگی سے پہلے اشیا شامل کریں۔"), 'info');
      }
    },
    onCreditSale: () => {
      if (items.length > 0) {
        setIsPaymentOpen(true);
      } else {
        playSound('notFoundError');
        showToast(copy("Add items before credit sale", "ادھار فروخت سے پہلے اشیا شامل کریں۔"), 'info');
      }
    },
    onDeleteItem: () => {
      if (items.length > 0) {
        const item = items[selectedRowIndex] || items[items.length - 1];
        openConfirm({
          title: copy("Remove Item?", "آئٹم ہٹائیں؟"),
          message: copy(`Remove "${item.description}" from the invoice?`, `${item.description} کو انوائس سے ہٹائیں؟`),
          confirmLabel: 'Remove',
          variant: 'danger',
          onConfirm: () => {
            removeItem(item.productId);
            setConfirmState((prev) => ({ ...prev, open: false }));
            playSound('remove');
            refocusScanner();
          },
        });
      }
    },
    onUndo: () => {
      if (undoLastChange()) {
        playSound('tileClick');
        showToast(copy("Undid last change (Ctrl+Z)", "آخری تبدیلی واپس لے لی گئی (Ctrl+Z)۔"), 'info');
      }
    },
    onFocusBarcode: () => {
      if (anyModalOpen) return;
      setBarcodeInput('');
      barcodeInputRef.current?.focus();
    },
  });

  // Barcode Enter handler
  const handleBarcodeSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const raw = barcodeInput.trim();
    if (!raw) {
      if (items.length > 0) setIsPaymentOpen(true);
      return;
    }
    setBarcodeInput('');
    const result = addItemByBarcodeOrScale(raw, products);
    if (result.success) {
      setScanStatus('success');
      setTimeout(() => setScanStatus('idle'), 450);
      playSound(result.isDuplicate ? 'duplicateScan' : 'scanSuccess');
      showToast(result.message, 'success');
    } else {
      setScanStatus('error');
      setTimeout(() => setScanStatus('idle'), 450);
      playSound('notFoundError');
      showToast(result.message, 'error');
    }
    refocusScanner();
  };

  // Hardware Scanner Rapid Keystroke Listener
  useEffect(() => {
    let buffer = '';
    let lastKeyTime = 0;

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (anyModalOpen) return;
      const target = e.target as HTMLElement;
      const isInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');
      const isOurBarcodeInput = target === barcodeInputRef.current;

      const now = Date.now();
      const diff = now - lastKeyTime;
      lastKeyTime = now;

      if (e.key === 'Enter') {
        if (buffer.length >= 2 && (diff < 70 || isOurBarcodeInput || !isInput)) {
          const scanned = buffer.trim();
          buffer = '';
          if (scanned) {
            e.preventDefault();
            e.stopPropagation();
            setBarcodeInput('');
            const result = addItemByBarcodeOrScale(scanned, products);
            if (result.success) {
              setScanStatus('success');
              setTimeout(() => setScanStatus('idle'), 400);
              playSound('scanSuccess');
              showToast(result.message, 'success');
            } else {
              setScanStatus('error');
              setTimeout(() => setScanStatus('idle'), 400);
              playSound('notFoundError');
              showToast(result.message, 'error');
            }
            barcodeInputRef.current?.focus();
            return;
          }
        }
        buffer = '';
      } else if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
        buffer = diff < 55 || buffer.length === 0 ? buffer + e.key : e.key;
      } else {
        buffer = '';
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown, true);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown, true);
  }, [products, addItemByBarcodeOrScale, playSound, showToast, setBarcodeInput, anyModalOpen]);

  // Edit rate with PIN check
  const handleEditRate = (item: PosLineItem) => {
    const promptRate = () => {
      const val = prompt(copy(`Enter new unit rate for ${item.description} (PKR):`, `${item.description} کی نئی فی اکائی قیمت (PKR) درج کریں:`), String(toMajor(item.rateMinor)));
      if (val !== null) {
        const rateMinor = toMinor(parseFloat(val) || 0);
        setItemRate(item.productId, rateMinor);
        playSound('tileClick');
      }
      refocusScanner();
    };
    if (allowPriceOverrideWithPin) {
      setPinActionTitle(copy("Unit Rate Override", "فی اکائی قیمت بدلیں"));
      setPinActionReason(copy(`Modifying rate for "${item.description}" requires supervisor PIN.`, `${item.description} کی قیمت بدلنے کے لیے نگران کا پن درکار ہے۔`));
      setPinSuccessCallback(() => promptRate);
      setIsPinModalOpen(true);
    } else {
      promptRate();
    }
  };

  // Autocomplete for "Products:" input
  const productSearchMatches = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    if (q.length < 1) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.nameAlt && p.nameAlt.includes(q)) ||
          (p.barcode && p.barcode.toLowerCase().includes(q)) ||
          p.sku.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [productQuery, products]);

  // Filtered products for right panel
  const displayProducts = useMemo(() => {
    return products.filter((p) => {
      if (activeCategoryId && p.categoryId !== activeCategoryId) return false;
      if (panelSearch.trim()) {
        const q = panelSearch.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          (p.nameAlt && p.nameAlt.includes(q)) ||
          (p.barcode && p.barcode.toLowerCase().includes(q)) ||
          p.sku.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, activeCategoryId, panelSearch]);

  // Edit VAT %
  const handleAddTaxPrompt = () => {
    const input = prompt(copy("Enter VAT / Tax percentage (%):", "ٹیکس کی شرح (%) درج کریں:"), String(taxRatePercent || 0));
    if (input !== null) {
      const pct = Math.max(0, Math.min(100, parseFloat(input) || 0));
      setTaxRate(pct);
      playSound('tileClick');
      showToast(copy(`VAT set to ${pct.toFixed(2)}%`, `ٹیکس کی شرح ${pct.toFixed(2)}% مقرر کر دی گئی۔`), 'info');
    }
    refocusScanner();
  };

  return (
    <div dir={dir} className="flex-1 flex overflow-hidden bg-[#EEF2FA] dark:bg-transparent p-2.5 gap-2.5 select-none relative min-h-0">
      {/* ═══ REGISTER SHIFT LOCKED OVERLAY ════════════════════════════════ */}
      {!registerShift && (
        <div className="absolute inset-0 z-40 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-md w-full p-6 text-center shadow-2xl flex flex-col items-center">
            <div className="w-14 h-14 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-300 flex items-center justify-center text-amber-600 mb-3">
              <Lock className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">{label("Register Shift Closed", "کیش رجسٹر کی شفٹ بند ہے")}</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              {label("Open your cash drawer and record the starting float to unlock POS.", "پوائنٹ آف سیل کھولنے کے لیے نقد دراز کی ابتدائی رقم درج کریں۔")}
            </p>
            <button
              type="button"
              onClick={() => setIsOpenRegisterModalOpen(true)}
              className="mt-5 w-full h-11 bg-[#0B7A4B] hover:bg-[#09633D] text-white font-bold text-sm rounded-lg shadow transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Banknote className="w-5 h-5" />
              <span>{label("Open Register & Unlock POS", "رجسٹر اور پوائنٹ آف سیل کھولیں")}</span>
            </button>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* LEFT COLUMN (~62%): INVOICE HEADER + CART TABLE + CUSTOMER/TOTALS */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      <div className="w-[62%] flex flex-col gap-2 min-h-0">
        {/* 1. TOP CONTROL BAR: Invoice No / Products / Barcode + Clock + New Invoice / Reverse Sale */}
        <div className="bg-white/95 dark:bg-slate-950/65 backdrop-blur-xl rounded-xl border border-[#CBD5E1] dark:border-white/15 p-2 flex items-stretch gap-2 shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_10px_28px_-10px_rgba(0,0,0,0.45)]">
          {/* Left 3-row input panel + ▲▼ spinner */}
          <div className="flex-1 flex border border-[#CBD5E1] dark:border-slate-700 rounded overflow-hidden min-w-0">
            <div className="flex-1 flex flex-col divide-y divide-[#D8E0F0] dark:divide-slate-700 bg-[#F3F6FD] dark:bg-slate-800/70 min-w-0">
              {/* Row 1: Invoice No */}
              <div className="flex items-center px-2.5 h-9 gap-2">
                <button
                  type="button"
                  onClick={() => setIsInvoiceSearchOpen(true)}
                  className="text-[#1E3A8A] dark:text-blue-400 hover:text-blue-700 cursor-pointer shrink-0"
                  title={copy("Search Invoices", "انوائسز تلاش کریں")}
                  aria-label={copy("Search Invoices", "انوائسز تلاش کریں")}
                >
                  <Search className="w-4 h-4" />
                </button>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 shrink-0">
                  {label(t('invoiceNo'), t('invoiceNo'))}:
                </span>
                <span dir="ltr" className="text-base font-extrabold font-mono text-slate-900 dark:text-white">
                  {invoiceNo}
                </span>
                {tabs.length > 1 && (
                  <span className="ms-auto text-xs text-slate-500 dark:text-slate-400 font-medium">
                    Tab {tabs.findIndex((t) => t.id === activeTabId) + 1}/{tabs.length}
                  </span>
                )}
              </div>

              {/* Row 2: Products Search */}
              <div className="flex items-center px-2.5 h-9 gap-2 relative">
                <Search className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400 shrink-0" />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 shrink-0">
                  {label("Products:", "مصنوعات:")}
                </span>
                <input
                  dir="auto"
                  type="text"
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && productSearchMatches.length > 0) {
                      e.preventDefault();
                      handleAddProduct(productSearchMatches[0], 1);
                      setProductQuery('');
                    } else if (e.key === 'Escape') {
                      setProductQuery('');
                    }
                  }}
                  placeholder={copy("Type product name...", "پروڈکٹ کا نام لکھیں…")}
                  className="flex-1 bg-transparent text-sm font-medium text-slate-900 dark:text-white focus:outline-none min-w-0"
                />
                {productQuery && (
                  <button
                    type="button"
                    onClick={() => setProductQuery('')}
                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label={copy("Clear product search", "پروڈکٹ کی تلاش صاف کریں")}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}

                {productSearchMatches.length > 0 && (
                  <div className="absolute start-0 end-0 top-full mt-0.5 bg-white dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 rounded-md shadow-xl z-50 max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700">
                    {productSearchMatches.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          handleAddProduct(p, 1);
                          setProductQuery('');
                        }}
                        className="w-full px-3 py-2 text-start hover:bg-[#EEF2FC] dark:hover:bg-slate-700 flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-900 dark:text-white truncate">{p.name}</div>
                          {p.nameAlt && (
                            <div lang="ur" dir="rtl" className="font-urdu text-xs text-slate-700 dark:text-slate-300">
                              {p.nameAlt}
                            </div>
                          )}
                        </div>
                        <div className="text-end shrink-0">
                          <div className="text-sm font-mono font-bold text-[#0B7A4B] dark:text-emerald-400">
                            Rs {formatPosNumber(p.salePriceMinor)}
                          </div>
                          <div className="text-xs text-slate-500">{label("Stock:", "اسٹاک:")} {p.currentStock}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Row 3: Barcode + Auto Qty */}
              <div className="flex items-center px-2.5 h-10 gap-2">
                <BarcodeIcon className="w-5 h-5 text-[#15803D] shrink-0" />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 shrink-0">
                  {label("Barcode:", "بارکوڈ:")}
                </span>
                <form onSubmit={handleBarcodeSubmit} className="flex-1 min-w-0">
                  <input
                    dir="ltr"
                    ref={barcodeInputRef}
                    type="text"
                    value={barcodeInput}
                    onChange={(e) => setBarcodeInput(e.target.value)}
                    placeholder={copy("Scan barcode...", "بارکوڈ اسکین کریں…")}
                    className={`w-full h-7 px-2 rounded bg-white dark:bg-slate-900 border text-sm font-bold font-mono text-slate-900 dark:text-white focus:outline-none transition ${
                      scanStatus === 'success'
                        ? 'border-green-600 ring-2 ring-green-400/40'
                        : scanStatus === 'error'
                        ? 'border-red-600 ring-2 ring-red-400/40 animate-shake'
                        : 'border-[#CBD5E1] dark:border-slate-600 focus:border-[#1D6CE0]'
                    }`}
                  />
                </form>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={autoQty}
                    onChange={(e) => setAutoQty(e.target.checked)}
                    className="w-3.5 h-3.5 rounded accent-[#1D6CE0] cursor-pointer"
                  />
                  <span>{label("Auto Qty", "خودکار مقدار")}</span>
                </label>

                <button
                  type="button"
                  onClick={handleScaleAction}
                  className={`h-7 px-2 rounded border text-xs font-bold flex items-center gap-1 shrink-0 transition cursor-pointer ${
                    posScaleHandle
                      ? 'bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-[#CBD5E1] dark:border-slate-600 hover:bg-slate-100'
                  }`}
                  title={
                    posScaleHandle
                      ? copy("Click to apply live scale weight to selected cart item", "منتخب آئٹم پر ترازو کا موجودہ وزن لگائیں")
                      : copy("Connect RS-232 / USB Digital Weighing Scale", "RS-232 / USB ڈیجیٹل ترازو جوڑیں")
                  }
                >
                  <Scale className="w-3.5 h-3.5 shrink-0" />
                  <span dir="ltr" className="font-mono">
                    {posScaleReading ? `${posScaleReading.weightKg.toFixed(2)}kg` : label('Scale', 'ترازو')}
                  </span>
                </button>
              </div>
            </div>

            {/* Vertical ▲ / ▼ Spinner Strip */}
            <div className="w-7 bg-[#DCE3F8] dark:bg-slate-700 border-s border-[#CBD5E1] dark:border-slate-600 flex flex-col items-center justify-center shrink-0">
              <button
                type="button"
                onClick={() => cycleTab(-1)}
                className="flex-1 w-full flex items-center justify-center text-[#1E3A8A] dark:text-slate-200 hover:bg-[#CBD6F5] dark:hover:bg-slate-600 cursor-pointer"
                title={copy("Previous Bill Tab", "پچھلی انوائس")}
                aria-label={copy("Previous Bill Tab", "پچھلی انوائس")}
              >
                <ChevronUp className="w-4 h-4" strokeWidth={2.5} />
              </button>
              <button
                type="button"
                onClick={() => cycleTab(1)}
                className="flex-1 w-full flex items-center justify-center text-[#1E3A8A] dark:text-slate-200 hover:bg-[#CBD6F5] dark:hover:bg-slate-600 cursor-pointer"
                title={copy("Next Bill Tab", "اگلی انوائس")}
                aria-label={copy("Next Bill Tab", "اگلی انوائس")}
              >
                <ChevronDown className="w-4 h-4" strokeWidth={2.5} />
              </button>
            </div>
          </div>

          {/* Right: Live Green Clock + New Invoice & Reverse Sale */}
          <div className="w-[216px] shrink-0 flex flex-col gap-1.5">
            <div className="h-9 bg-[#2F855A] text-white font-bold font-mono text-sm rounded flex items-center justify-center tracking-wide shadow-2xs">
              {clockText}
            </div>
            <div className="grid grid-cols-2 gap-1.5 flex-1">
              <button
                type="button"
                onClick={() => {
                  newInvoice();
                  playSound('tileClick');
                  showToast(copy("New invoice started (F1)", "نئی انوائس شروع ہو گئی (F1)۔"), 'info');
                  refocusScanner();
                }}
                className="bg-gradient-to-b from-emerald-500 to-emerald-700 hover:from-emerald-400 hover:to-emerald-600 active:scale-[0.98] text-white font-extrabold text-sm rounded-xl border border-emerald-300/40 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_6px_14px_-4px_rgba(16,185,129,0.55)] transition flex flex-col items-center justify-center leading-tight cursor-pointer px-2"
                title={copy("Start New Invoice (F1)", "نئی انوائس شروع کریں (F1)")}
              >
                <span>{label("New", "نئی")}</span>
                <span>{label("Invoice", "انوائس")}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsReverseSaleOpen(true)}
                className="bg-gradient-to-b from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 active:scale-[0.98] text-white font-extrabold text-sm rounded-xl border border-amber-300/40 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_6px_14px_-4px_rgba(245,158,11,0.55)] transition flex flex-col items-center justify-center leading-tight cursor-pointer px-2"
                title={copy("Reverse / Return Sale (F2)", "فروخت واپس کریں (F2)")}
              >
                <span>{label("Reverse", "فروخت")}</span>
                <span>{label("Sale", "واپس کریں")}</span>
              </button>
            </div>
          </div>
        </div>

        {/* 2. CART TABLE (3D Frosted Glass Container) */}
        <div className="flex-1 bg-white/95 dark:bg-slate-950/65 backdrop-blur-xl rounded-xl border border-[#CBD5E1] dark:border-white/15 overflow-hidden flex flex-col min-h-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_12px_30px_-10px_rgba(0,0,0,0.5)]">
          <div className="flex-1 overflow-y-auto min-h-0">
            <table className="w-full border-collapse text-start">
              <thead className="sticky top-0 bg-[#DCE3F7] dark:bg-gradient-to-r dark:from-slate-900/95 dark:via-blue-950/95 dark:to-slate-900/95 text-[#0F172A] dark:text-amber-200 text-xs font-extrabold uppercase tracking-wider border-b border-[#C5D0EC] dark:border-white/15 z-10">
                <tr>
                  <th className="py-2.5 px-3 w-10 text-center">#</th>
                  <th className="py-2.5 px-3">{label("Description", "تفصیل")}</th>
                  <th className="py-2.5 px-1 w-10 text-center" />
                  <th className="py-2.5 px-3 w-20 text-end">{label("Qty", "مقدار")}</th>
                  <th className="py-2.5 px-3 w-24 text-end">{label("Rate", "قیمت")}</th>
                  <th className="py-2.5 px-3 w-28 text-end">{label("Total", "کل رقم")}</th>
                  <th className="py-2.5 px-2 w-10 text-center" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EEF7] dark:divide-slate-800">
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-16 text-center text-slate-500 dark:text-slate-400 text-sm">
                      {label("Scan a barcode or select a product from the right panel to start billing.", "بلنگ شروع کرنے کے لیے بارکوڈ اسکین کریں یا مصنوعات کی فہرست سے پروڈکٹ منتخب کریں۔")}
                    </td>
                  </tr>
                ) : (
                  items.map((item, idx) => {
                    const isSelected = selectedRowIndex === idx;
                    const isRecent = item.productId === lastAddedProductId;

                    return (
                      <tr
                        key={item.id || idx}
                        onClick={() => setSelectedRowIndex(idx)}
                        className={`transition-colors cursor-pointer ${
                          isRecent
                            ? 'bg-emerald-50 dark:bg-emerald-950/30'
                            : isSelected
                            ? 'bg-[#EEF3FD] dark:bg-slate-800/70'
                            : 'bg-white dark:bg-slate-900 hover:bg-[#F6F8FD] dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <td className="py-2 px-3 text-center text-sm font-semibold text-slate-700 dark:text-slate-300">
                          {idx + 1}
                        </td>
                        <td className="py-2 px-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-semibold text-sm text-[#0F172A] dark:text-white leading-snug">
                                {item.description}
                              </div>
                              {item.nameAlt && (
                                <div lang="ur" dir="rtl" className="font-urdu text-xs text-slate-700 dark:text-slate-300">
                                  {item.nameAlt}
                                </div>
                              )}
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedRowIndex(idx);
                                  setDiscountTargetItem(item);
                                  setDiscountModalScope('line');
                                  setIsDiscountModalOpen(true);
                                }}
                                title={copy("Apply / Edit Item Discount", "آئٹم کی رعایت لگائیں یا بدلیں")}
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold border transition cursor-pointer ${
                                  item.lineDiscountMinor > 0
                                    ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300'
                                }`}
                              >
                                {item.lineDiscountMinor > 0
                                  ? `-Rs ${formatPosNumber(item.lineDiscountMinor)}`
                                  : '% Disc'}
                              </button>
                              {item.lineDiscountMinor > 0 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setItemLineDiscount(item.productId, 0);
                                    showToast(copy(`Removed discount on ${item.description}`, `${item.description} کی رعایت ہٹا دی گئی۔`), 'info');
                                  }}
                                  title={copy("Remove Item Discount", "آئٹم کی رعایت ہٹائیں")}
                                  className="p-0.5 rounded text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-950/50 cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-2 px-1 text-center">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (
                                blockNegativeStock &&
                                typeof item.availableStock === 'number' &&
                                item.qty + 1 > item.availableStock
                              ) {
                                playSound('notFoundError');
                                showToast(
                                  copy(`Max stock reached for "${item.description}" (${item.availableStock})`, `${item.description} کا تمام دستیاب اسٹاک شامل ہو چکا ہے (${item.availableStock})۔`),
                                  'error'
                                );
                                return;
                              }
                              incrementQty(item.productId);
                              playSound('qtyChange');
                            }}
                            className="w-6 h-6 rounded-full bg-[#1D6CE0] hover:bg-[#1557B8] active:scale-95 text-white inline-flex items-center justify-center shadow-2xs cursor-pointer transition"
                            title={copy("Increase Qty", "مقدار بڑھائیں")}
                            aria-label={copy(`Increase quantity for ${item.description}`, `${item.description} کی مقدار بڑھائیں`)}
                          >
                            <Plus className="w-3.5 h-3.5" strokeWidth={3} />
                          </button>
                        </td>
                        <td className="py-2 px-3 text-end font-mono text-sm font-semibold text-slate-900 dark:text-white">
                          <input
                            dir="ltr"
                            type="number"
                            step="1"
                            value={item.qty}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value) || 0;
                              if (val > 0) {
                                setItemQty(item.productId, val);
                                playSound('qtyChange');
                              }
                            }}
                            className="w-16 text-end bg-transparent font-mono font-semibold text-sm text-slate-900 dark:text-white focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:ring-1 focus:ring-blue-500 rounded px-1"
                            aria-label={copy(`Quantity for ${item.description}`, `${item.description} کی مقدار`)}
                          />
                        </td>
                        <td className="py-2 px-3 text-end font-mono text-sm font-semibold text-slate-800 dark:text-slate-200">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEditRate(item);
                            }}
                            className="hover:text-blue-600 hover:underline cursor-pointer"
                            title={copy("Click to edit rate", "قیمت بدلنے کے لیے کلک کریں")}
                          >
                            {formatMoney(item.rateMinor, 2)}
                          </button>
                        </td>
                        <td className="py-2 px-3 text-end font-mono text-sm font-bold text-[#0F172A] dark:text-white">
                          {formatMoney(item.lineTotalMinor, 2)}
                        </td>
                        <td className="py-2 px-2 text-center">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (item.qty <= 1) {
                                openConfirm({
                                  title: copy("Remove Item?", "آئٹم ہٹائیں؟"),
                                  message: copy(`Remove "${item.description}" from the invoice?`, `${item.description} کو انوائس سے ہٹائیں؟`),
                                  confirmLabel: 'Remove',
                                  variant: 'danger',
                                  onConfirm: () => {
                                    removeItem(item.productId);
                                    setConfirmState((prev) => ({ ...prev, open: false }));
                                    playSound('remove');
                                    refocusScanner();
                                  },
                                });
                              } else {
                                decrementQty(item.productId);
                                playSound('qtyChange');
                              }
                            }}
                            className="w-6 h-6 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] active:scale-95 text-white inline-flex items-center justify-center shadow-2xs cursor-pointer transition"
                            title={copy("Decrease Qty / Remove", "مقدار کم کریں / ہٹائیں")}
                            aria-label={copy(`Decrease quantity for ${item.description}`, `${item.description} کی مقدار کم کریں`)}
                          >
                            <Minus className="w-3.5 h-3.5" strokeWidth={3} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* 3. BOTTOM SPLIT: CUSTOMER & ACTIONS (LEFT) + MINT TOTALS SUMMARY (RIGHT) */}
        <div className="grid grid-cols-12 gap-2 shrink-0">
          {/* Bottom-Left: Customer & Actions (3D Glass Panel) */}
          <div className="col-span-7 bg-white/90 dark:bg-slate-900/75 backdrop-blur-xl rounded-xl border border-slate-200/90 dark:border-white/15 p-3 flex flex-col gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_10px_28px_-10px_rgba(0,0,0,0.45)]">
            {/* Customer dropdown */}
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-slate-600 dark:text-slate-400 shrink-0" />
              <label htmlFor="pos-customer-select" className="text-xs font-semibold text-slate-700 dark:text-slate-300 w-16 shrink-0">
                {label("Customer:", "کسٹمر:")}
              </label>
              <select
                id="pos-customer-select"
                value={customerId}
                onChange={(e) => {
                  const id = parseInt(e.target.value, 10);
                  if (id === 1) {
                    resetCustomer();
                  } else {
                    const found = customers.find((c) => c.id === id);
                    if (found) {
                      setCustomer(found.id, found.name);
                      setContact(found.phone || '');
                    }
                  }
                }}
                className="flex-1 h-8 px-2 rounded border border-[#CBD5E1] dark:border-slate-600 bg-[#1D6CE0] text-white font-bold text-xs focus:outline-none focus:ring-2 focus:ring-blue-400 cursor-pointer"
              >
                <option value={1} className="bg-white text-slate-900">
                  {label("CASH SALE", "نقد فروخت")}
                </option>
                {customers
                  .filter((c) => c.id !== 1)
                  .map((c) => (
                    <option key={c.id} value={c.id} className="bg-white text-slate-900">
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>

            {/* Contact field */}
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-slate-600 dark:text-slate-400 shrink-0" />
              <label htmlFor="pos-contact-input" className="text-xs font-semibold text-slate-700 dark:text-slate-300 w-16 shrink-0">
                {label("Contact:", "رابطہ:")}
              </label>
              <input
                dir="ltr"
                id="pos-contact-input"
                type="text"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder={copy("Phone / contact...", "فون یا رابطہ…")}
                className="flex-1 h-8 px-2 rounded border border-[#CBD5E1] dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#1D6CE0]"
              />
            </div>

            {/* Row: Reset Customer + Receipt + Set Filer */}
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  resetCustomer();
                  playSound('tileClick');
                }}
                className="text-xs font-bold text-[#1D6CE0] dark:text-blue-400 underline hover:text-blue-800 cursor-pointer"
              >
                {label("Reset Customer", "کسٹمر کا انتخاب ختم کریں")}
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrintReceipt}
                  disabled={isPrintingReceipt}
                  className="h-9 px-4 rounded bg-[#1D6CE0] hover:bg-[#1557B8] active:scale-[0.98] text-white text-xs font-bold shadow-2xs transition cursor-pointer disabled:opacity-50"
                  title={copy("Print Thermal Receipt (F7)", "تھرمل رسید پرنٹ کریں (F7)")}
                >
                  {label("Receipt", "رسید")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    toggleTaxStatus();
                    playSound('tileClick');
                    showToast(copy(`Tax Status: ${taxStatus === 'Filer' ? 'Non-Filer' : 'Filer'}`, `ٹیکس کی حیثیت: ${taxStatus === 'Filer' ? 'نان فائلر' : 'فائلر'}`), 'info');
                  }}
                  className={`h-9 px-3.5 rounded text-white text-xs font-bold shadow-2xs transition cursor-pointer active:scale-[0.98] ${
                    taxStatus === 'Filer'
                      ? 'bg-[#15803D] hover:bg-[#166534]'
                      : 'bg-[#19A34A] hover:bg-[#15803D]'
                  }`}
                  title={copy("Toggle Filer / Non-Filer", "فائلر / نان فائلر بدلیں")}
                >
                  {taxStatus === 'Filer' ? label('Filer ✓', 'فائلر ✓') : label('Set Filer', 'فائلر مقرر کریں')}
                </button>
              </div>
            </div>

            {/* Bottom 3 Metallic 3D Teal Buttons: Credit (F12) | Customer Sales Info | Add Tax */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  if (items.length > 0) setIsPaymentOpen(true);
                  else showToast(copy("Add items before credit sale", "ادھار فروخت سے پہلے اشیا شامل کریں۔"), 'info');
                }}
                className="h-11 px-2 rounded-xl bg-gradient-to-b from-teal-500 to-emerald-700 hover:from-teal-400 hover:to-emerald-600 active:scale-[0.98] text-white text-xs font-extrabold border border-teal-300/40 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_6px_14px_-4px_rgba(13,148,136,0.55)] transition cursor-pointer flex items-center justify-center text-center"
              >
                {label("Credit (F12)", "ادھار (F12)")}
              </button>
              <button
                type="button"
                onClick={() => setIsCustomerInfoOpen(true)}
                className="h-11 px-2 rounded-xl bg-gradient-to-b from-teal-500 to-emerald-700 hover:from-teal-400 hover:to-emerald-600 active:scale-[0.98] text-white text-xs font-extrabold border border-teal-300/40 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_6px_14px_-4px_rgba(13,148,136,0.55)] transition cursor-pointer flex flex-col items-center justify-center leading-tight text-center"
              >
                <span>{label("Customer", "کسٹمر کی")}</span>
                <span>{label("Sales Info", "خریداری")}</span>
              </button>
              <button
                type="button"
                onClick={handleAddTaxPrompt}
                className="h-11 px-2 rounded-xl bg-gradient-to-b from-teal-500 to-emerald-700 hover:from-teal-400 hover:to-emerald-600 active:scale-[0.98] text-white text-xs font-extrabold border border-teal-300/40 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_6px_14px_-4px_rgba(13,148,136,0.55)] transition cursor-pointer flex items-center justify-center text-center"
              >
                {label("Add Tax", "ٹیکس شامل کریں")}
              </button>
            </div>
          </div>

          {/* Bottom-Right: 3D Glass Totals Summary + Metallic Green/Gold Grand Total Bar */}
          <div className="col-span-5 bg-[#E6F7F4] dark:bg-slate-950/70 backdrop-blur-xl rounded-xl border border-[#B8E3DC] dark:border-emerald-400/25 overflow-hidden flex flex-col justify-between shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_12px_30px_-10px_rgba(0,0,0,0.55)]">
            <div className="p-2.5 space-y-1.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-700 dark:text-slate-300 font-medium">{label(t('totalQty'), t('totalQty'))}:</span>
                <span dir="ltr" className="font-mono font-bold text-[#0F172A] dark:text-white">
                  {totalQty.toFixed(2)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-700 dark:text-slate-300 font-medium">{label(t('subTotal'), t('subTotal'))}:</span>
                <span dir="ltr" className="font-mono font-bold text-[#0F172A] dark:text-white">
                  {formatPosNumber(subTotalMinor)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={handleAddTaxPrompt}
                  className="text-slate-700 dark:text-slate-300 font-medium hover:underline cursor-pointer"
                >
                  {label(t('vat'), t('vat'))} (<PosValue>{taxRatePercent.toFixed(2)}%</PosValue>):
                </button>
                <span dir="ltr" className="font-mono font-bold text-[#0F172A] dark:text-white">
                  {formatPosNumber(taxMinor)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (items.length === 0) {
                        showToast(copy("Add items first to apply a discount", "رعایت لگانے سے پہلے اشیا شامل کریں۔"), 'info');
                        return;
                      }
                      setDiscountTargetItem(items[selectedRowIndex] || items[items.length - 1] || null);
                      setDiscountModalScope('invoice');
                      setIsDiscountModalOpen(true);
                    }}
                    className="px-2 py-0.5 rounded-md text-xs font-bold bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 dark:hover:bg-amber-900/70 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 transition cursor-pointer"
                    title={copy("Apply Invoice or Item Discount (F4)", "انوائس یا آئٹم پر رعایت لگائیں (F4)")}
                  >
                    % {label(t('discount'), t('discount'))}{overallDiscountPercent > 0 ? <PosValue> ({overallDiscountPercent}%)</PosValue> : ''}
                  </button>
                  {discountMinor > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        clearAllDiscounts();
                        showToast(copy("All discounts cleared", "تمام رعایتیں ہٹا دی گئیں۔"), 'info');
                      }}
                      className="p-0.5 rounded text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-950/60 cursor-pointer"
                      title={copy("Remove all discounts", "تمام رعایتیں ہٹائیں")}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <span dir="ltr" className={`font-mono font-bold ${discountMinor > 0 ? 'text-amber-700 dark:text-amber-300' : 'text-[#0F172A] dark:text-white'}`}>
                  {discountMinor > 0 ? `-${formatPosNumber(discountMinor)}` : formatPosNumber(discountMinor)}
                </span>
              </div>
              {appliedPromotions && appliedPromotions.length > 0 && (
                <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-100/70 dark:bg-emerald-950/50 px-2 py-0.5 rounded flex items-center justify-between">
                  <span className="truncate">{appliedPromotions[0].name}</span>
                  <span dir="ltr" className="font-mono shrink-0 ms-1">
                    -Rs {formatPosNumber(appliedPromotions[0].discountMinor)}
                  </span>
                </div>
              )}
            </div>

            {/* Grand Total Strip: White label | Bright Green Total | Amber PKR */}
            <div className="flex items-stretch h-12 border-t border-[#B8E3DC] dark:border-slate-700">
              <div className="flex-1 px-3 bg-white/80 dark:bg-slate-800 flex items-center font-extrabold text-sm text-[#0F172A] dark:text-white">
                {label(t('grandTotal'), t('grandTotal'))}
              </div>
              <button
                type="button"
                onClick={() => {
                  if (items.length > 0) setIsPaymentOpen(true);
                  else showToast(copy("Add items to start payment", "ادائیگی شروع کرنے سے پہلے اشیا شامل کریں۔"), 'info');
                }}
                dir="ltr"
                className="px-4 bg-[#19B24B] hover:bg-[#159A40] text-white font-black font-mono text-2xl flex items-center justify-center min-w-[104px] cursor-pointer transition"
                title={copy("Click to open Payment (F10)", "ادائیگی کھولنے کے لیے کلک کریں (F10)")}
              >
                {formatPosNumber(payableGrandTotalMinor)}
              </button>
              <div dir="ltr" className="px-3 bg-[#F59E0B] text-white font-black text-sm flex items-center justify-center">
                PKR
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* RIGHT COLUMN (~38%): 4 ACTION BUTTONS + SEARCH + CATEGORIES + GRID */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      <div className="w-[38%] flex flex-col bg-white dark:bg-slate-900 rounded-md border border-[#CBD5E1] dark:border-slate-800 p-2 gap-2 min-h-0 shadow-2xs">
        {/* 1. Top 4 Dark-Teal/Emerald Action Buttons */}
        <div className="grid grid-cols-4 gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (items.length > 0) setIsPaymentOpen(true);
              else showToast(copy("Add items before payment", "ادائیگی سے پہلے اشیا شامل کریں۔"), 'info');
            }}
            className="h-10 px-1.5 rounded bg-[#0B7A5C] hover:bg-[#09624A] active:scale-[0.98] text-white text-xs font-bold flex items-center justify-center gap-1 shadow-2xs transition cursor-pointer"
            title={copy("Open Payment Modal (F10)", "ادائیگی کھولیں (F10)")}
          >
            <CreditCard className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="truncate">{label("Payment", "ادائیگی")}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAddProductOpen(true)}
            className="h-10 px-1.5 rounded bg-[#0B7A5C] hover:bg-[#09624A] active:scale-[0.98] text-white text-xs font-bold flex items-center justify-center gap-1 shadow-2xs transition cursor-pointer"
            title={copy("Add New Product", "نئی پروڈکٹ شامل کریں")}
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span className="truncate">{label("Add Products", "مصنوعات شامل کریں")}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (items.length > 0) {
                holdInvoice();
                playSound('hold');
                showToast(copy("Invoice held (F8)", "انوائس روک دی گئی (F8)۔"), 'info');
                refocusScanner();
              } else {
                setIsHoldOpen(true);
              }
            }}
            className="h-10 px-1.5 rounded bg-[#0B7A5C] hover:bg-[#09624A] active:scale-[0.98] text-white text-xs font-bold flex items-center justify-center gap-1 shadow-2xs transition cursor-pointer"
            title={copy("Hold / View Held Invoices (F8)", "انوائس روکیں یا روکی گئی انوائسز دیکھیں (F8)")}
          >
            <Pause className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {label("Hold", "انوائس روکیں")}{heldInvoices.length > 0 ? ` (${heldInvoices.length})` : ' Invoices'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsSearchProductsOpen(true)}
            className="h-10 px-1.5 rounded bg-[#0B7A5C] hover:bg-[#09624A] active:scale-[0.98] text-white text-xs font-bold flex items-center justify-center gap-1 shadow-2xs transition cursor-pointer"
            title={copy("Search All Products (F3)", "تمام مصنوعات تلاش کریں (F3)")}
          >
            <Search className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{label("Search Products", "مصنوعات تلاش کریں")}</span>
          </button>
        </div>

        {/* 2. Search Input + Read Mode Checkbox */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex-1 flex items-center h-9 px-2.5 rounded bg-white dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 focus-within:border-[#1D6CE0]">
            <Search className="w-4 h-4 text-slate-500 me-2 shrink-0" />
            <input
              dir="auto"
              type="text"
              value={panelSearch}
              onChange={(e) => setPanelSearch(e.target.value)}
              placeholder={copy("Search / Camp...", "مصنوعات تلاش کریں…")}
              className="w-full text-xs font-medium text-slate-900 dark:text-white bg-transparent focus:outline-none"
            />
            {panelSearch && (
              <button
                type="button"
                onClick={() => setPanelSearch('')}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label={copy("Clear filter", "فلٹر صاف کریں")}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={readMode}
              onChange={(e) => setReadMode(e.target.checked)}
              className="w-4 h-4 rounded accent-[#1D6CE0] cursor-pointer"
            />
            <span>{label("Read Mode", "صرف مطالعہ")}</span>
          </label>
        </div>

          {/* 3. Categories 5-Column Interactive 3D Glass Tile Grid */}
        <div className="shrink-0">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-extrabold tracking-wide uppercase text-[#1E3A8A] dark:text-amber-300">{label("Categories", "زمرے")}</span>
            {activeCategoryId !== null && (
              <button
                type="button"
                onClick={() => setActiveCategory(null)}
                className="text-xs font-bold text-[#1D6CE0] dark:text-emerald-300 hover:underline cursor-pointer"
              >
                {label("Show All", "سب دکھائیں")}
              </button>
            )}
          </div>
          <div className="grid grid-cols-5 gap-1.5 max-h-[154px] overflow-y-auto p-0.5">
            {categories.map((cat) => {
              const isSelected = activeCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(isSelected ? null : cat.id)}
                  title={cat.name}
                  className={`min-h-[44px] px-1.5 py-2 rounded-xl border text-center text-[11px] font-extrabold uppercase leading-tight transition-all duration-200 cursor-pointer active:scale-95 flex items-center justify-center ${
                    isSelected
                      ? 'bg-gradient-to-b from-emerald-500 to-teal-700 text-white border-emerald-300/60 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_6px_16px_-4px_rgba(16,185,129,0.6)] -translate-y-0.5'
                      : 'bg-white/90 dark:bg-slate-900/75 backdrop-blur-md text-[#0F172A] dark:text-slate-100 border-slate-200/90 dark:border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_10px_-4px_rgba(0,0,0,0.35)] hover:border-emerald-400/70 hover:-translate-y-0.5 hover:bg-emerald-50/80 dark:hover:bg-slate-800/90'
                  }`}
                >
                  <span className="line-clamp-2 break-words">{cat.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Products Panel (Translucent 3D Glass Container preserving Product Cards) */}
        <div className="flex-1 bg-white/65 dark:bg-slate-900/55 backdrop-blur-md rounded-xl border border-slate-200/80 dark:border-white/15 p-2 flex flex-col min-h-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_12px_30px_-12px_rgba(0,0,0,0.45)]">
          <div className="text-xs font-extrabold text-[#1E3A8A] dark:text-blue-300 mb-1.5 shrink-0 flex items-center justify-between">
            <span>{label("Products", "مصنوعات")}</span>
            <span className="font-mono text-slate-600 dark:text-slate-400 font-semibold">
              {displayProducts.length}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto min-h-0 pe-1">
            {displayProducts.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-500 dark:text-slate-400 text-xs font-medium">
                {label("No products found", "کوئی پروڈکٹ نہیں ملی")}
              </div>
            ) : (
              <div className="grid grid-cols-2 xl:grid-cols-3 gap-2 content-start pb-1">
                {displayProducts.map((p) => {
                  const isOut = p.currentStock <= 0;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleAddProduct(p, 1)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setQtyPickerProduct(p);
                        setIsQtyPickerOpen(true);
                      }}
                      title={p.name}
                      className={`group p-2 rounded-xl bg-white/95 dark:bg-slate-900/85 backdrop-blur-md border border-[#CBD5E1] dark:border-white/15 hover:border-emerald-500/80 hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-8px_rgba(16,185,129,0.32)] transition-all duration-200 text-start flex flex-col justify-between gap-1.5 cursor-pointer active:scale-[0.98] ${
                        isOut ? 'opacity-60' : ''
                      }`}
                    >
                      <ProductImage3D
                        src={p.imagePath || p.thumbPath || p.image}
                        alt={p.name}
                        size="card"
                        className="h-24"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#0F172A] dark:text-white truncate">
                          {p.name}
                        </div>
                        {p.nameAlt && (
                          <div lang="ur" dir="rtl" className="font-urdu text-[13px] text-slate-700 dark:text-slate-300 py-0.5 overflow-x-hidden text-ellipsis whitespace-nowrap">
                            {p.nameAlt}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-100 dark:border-white/10">
                        <span className="text-xs font-mono font-extrabold text-[#0B7A4B] dark:text-emerald-400">
                          Rs {formatPosNumber(p.salePriceMinor)}
                        </span>
                        <span
                          className={`text-[11px] font-bold px-1.5 py-0.5 rounded-md ${
                            isOut
                              ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {p.currentStock}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ═══ CONFIRM DIALOG ═══════════════════════════════════════════════ */}
      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        cancelLabel={copy('Cancel', 'منسوخ کریں')}
        variant={confirmState.variant}
        onConfirm={confirmState.onConfirm}
        onCancel={closeConfirm}
      />

      {/* ═══ MODALS ═══════════════════════════════════════════════════════ */}
      <ShortcutCheatSheetModal
        isOpen={isShortcutSheetOpen}
        onClose={() => setIsShortcutSheetOpen(false)}
      />

      <PaymentModal
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        onSuccess={() => {
          setIsPaymentOpen(false);
          loadInitialData();
          refocusScanner();
        }}
      />

      <HoldInvoicesModal isOpen={isHoldOpen} onClose={() => setIsHoldOpen(false)} />

      <CustomerSalesInfoModal
        isOpen={isCustomerInfoOpen}
        onClose={() => setIsCustomerInfoOpen(false)}
      />

      <AddProductModal
        isOpen={isAddProductOpen}
        onClose={() => setIsAddProductOpen(false)}
        categories={categories}
        onProductAdded={() => {
          setIsAddProductOpen(false);
          loadInitialData();
        }}
      />

      <SearchProductsModal
        isOpen={isSearchProductsOpen}
        onClose={() => setIsSearchProductsOpen(false)}
        products={products}
        categories={categories}
      />

      <ReverseSaleModal
        isOpen={isReverseSaleOpen}
        onClose={() => setIsReverseSaleOpen(false)}
        onSuccess={() => loadInitialData()}
      />

      <InvoiceSearchModal
        isOpen={isInvoiceSearchOpen}
        onClose={() => setIsInvoiceSearchOpen(false)}
        onSelectForReturn={() => {
          setIsInvoiceSearchOpen(false);
          setIsReverseSaleOpen(true);
        }}
      />

      <QuickCustomerModal
        isOpen={isQuickCustomerOpen}
        onClose={() => setIsQuickCustomerOpen(false)}
        onCustomerCreated={() => loadInitialData()}
      />

      <QuantityPickerModal
        isOpen={isQtyPickerOpen}
        onClose={() => setIsQtyPickerOpen(false)}
        product={qtyPickerProduct}
        onConfirm={(pickedQty) => {
          if (qtyPickerProduct) {
            handleAddProduct(qtyPickerProduct, pickedQty);
            showToast(copy(`Added ${pickedQty}x ${qtyPickerProduct.name}`, `${qtyPickerProduct.name} کی ${pickedQty} اکائیاں شامل کر دی گئیں۔`), 'success');
          }
        }}
      />

      <PosSettingsModal isOpen={isPosSettingsOpen} onClose={() => setIsPosSettingsOpen(false)} />

      <DiscountModal
        isOpen={isDiscountModalOpen}
        onClose={() => setIsDiscountModalOpen(false)}
        subTotalMinor={Math.max(
          0,
          subTotalMinor - items.reduce((sum, it) => sum + (it.lineDiscountMinor || 0), 0)
        )}
        currentDiscountMinor={overallDiscountMinor}
        currentDiscountPercent={overallDiscountPercent}
        selectedItem={discountTargetItem || items[selectedRowIndex] || items[items.length - 1] || null}
        initialScope={discountModalScope}
        maxDiscountPercent={maxAuthorizedDiscountPercent}
        customerTier={priceTier}
        onApplyInvoiceDiscountAmount={setDiscountAmount}
        onApplyInvoiceDiscountPercent={setDiscountPercent}
        onApplyLineDiscount={setItemLineDiscount}
      />

      <ManagerPinModal
        isOpen={isPinModalOpen}
        onClose={() => setIsPinModalOpen(false)}
        title={pinActionTitle}
        reason={pinActionReason}
        onSuccess={() => {
          setIsPinModalOpen(false);
          if (pinSuccessCallback) {
            pinSuccessCallback();
            setPinSuccessCallback(null);
          }
        }}
      />

      {/* Quick Open Register Modal */}
      {isOpenRegisterModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl max-w-md w-full max-h-[calc(100dvh-2rem)] overflow-y-auto border border-slate-200 dark:border-slate-800">
            <div className="bg-[#0B7A4B] px-5 py-3.5 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Banknote className="w-5 h-5" />
                <h3 className="text-base font-bold">{label("Open Register & Unlock POS", "رجسٹر اور پوائنٹ آف سیل کھولیں")}</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsOpenRegisterModalOpen(false)}
                className="p-1 hover:bg-white/20 rounded-full transition cursor-pointer"
                aria-label={copy("Close modal", "بند کریں")}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleOpenRegisterShift} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {label("Cashier Name", "کیشیئر کا نام")}
                </label>
                <input
                  dir="auto"
                  type="text"
                  required
                  value={openCashierName}
                  onChange={(e) => setOpenCashierName(e.target.value)}
                  className="w-full h-9 px-3 text-sm font-medium border border-slate-300 rounded-lg dark:bg-slate-800 dark:border-slate-600 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  {label("Count Drawer Notes & Coins (PKR)", "دراز میں موجود نوٹ اور سکے گنیں (PKR)")}
                </label>
                <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-lg border border-slate-200 dark:border-slate-700 max-h-48 overflow-y-auto">
                  {[5000, 1000, 500, 100, 50, 20, 10].map((d) => (
                    <div
                      key={d}
                      className="flex items-center justify-between text-xs bg-white dark:bg-slate-800 p-2 rounded border border-slate-200 dark:border-slate-700"
                    >
                      <span className="font-semibold text-slate-700 dark:text-slate-200 w-14">Rs {d} ×</span>
                      <input
                        dir="ltr"
                        type="number"
                        min="0"
                        value={openDenoms[d] || 0}
                        onChange={(e) =>
                          setOpenDenoms({
                            ...openDenoms,
                            [d]: Math.max(0, parseInt(e.target.value) || 0),
                          })
                        }
                        className="w-14 h-7 px-1 text-xs font-mono font-bold text-center border border-slate-300 rounded dark:bg-slate-900 dark:border-slate-600 dark:text-white"
                      />
                      <span className="font-mono text-slate-600 dark:text-slate-300 w-14 text-end">
                        {(d * (openDenoms[d] || 0)).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-900 dark:text-emerald-300">
                  {label("Total Starting Float:", "کل ابتدائی رقم:")}
                </span>
                <span className="text-lg font-mono font-extrabold text-emerald-800 dark:text-emerald-400">
                  Rs {totalOpenFromDenoms.toLocaleString()}
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  disabled={isOpeningShift}
                  onClick={() => setIsOpenRegisterModalOpen(false)}
                  className="h-9 px-4 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 font-semibold rounded-lg text-xs cursor-pointer"
                >
                  {label("Cancel", "منسوخ کریں")}
                </button>
                <button
                  type="submit"
                  disabled={isOpeningShift}
                  className="h-9 px-5 bg-[#0B7A4B] hover:bg-[#09633D] disabled:opacity-50 text-white font-bold rounded-lg text-xs cursor-pointer"
                >
                  {isOpeningShift ? label('Unlocking POS...', 'پوائنٹ آف سیل کھل رہا ہے…') : label('Start Shift & Unlock POS', 'شفٹ اور پوائنٹ آف سیل کھولیں')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
