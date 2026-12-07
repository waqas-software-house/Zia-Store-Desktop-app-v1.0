// src/components/layout/DesktopMenuBar.tsx — Custom React VS Code–Style Application Menu Bar
// Supports Cinematic 3D Glassmorphism, Jameel Noori Nastaleeq Urdu RTL, Nested Submenus, RBAC & Electron IPC
import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  FilePlus,
  Pause,
  Printer,
  Database,
  Lock,
  LogOut,
  Power,
  Undo2,
  Trash2,
  Search,
  Palette,
  Monitor,
  Globe,
  RefreshCw,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Code2,
  Package,
  TrendingUp,
  Barcode,
  ShoppingCart,
  History,
  Percent,
  CreditCard,
  RotateCcw,
  Users,
  ShoppingBag,
  Truck,
  BookOpen,
  Banknote,
  Wallet,
  UserCheck,
  BarChart3,
  Smartphone,
  MessageCircle,
  Cloud,
  Settings,
  Headphones,
  Keyboard,
  Info,
  ChevronRight,
  ChevronLeft,
  Check,
  Sparkles,
  Sun,
  Moon,
  Layers,
} from 'lucide-react';
import { useI18n } from '../../shared/hooks/useI18n';
import { useUiStore } from '../../shared/stores/uiStore';
import { usePosStore } from '../../features/pos/posStore';
import { useToast } from '../../shared/ui/Toast';
import { appApi } from '../../shared/api';
import { clsx } from 'clsx';
import { getDesktopMenuPlacement } from './desktopMenuPlacement';

export interface DesktopMenuBarProps {
  activeNav?: string;
  onNavigate: (nav: string, subMode?: 'pos' | 'history') => void;
  onOpenSpotlight: () => void;
  onLogout?: () => void;
  roleName?: string;
}

type MenuItemDef =
  | { type: 'separator' }
  | {
      type?: 'item';
      id: string;
      labelEn: string;
      labelUr: string;
      icon?: React.ComponentType<{ className?: string }>;
      shortcut?: string;
      checked?: boolean;
      disabled?: boolean;
      onClick?: () => void;
      submenu?: MenuItemDef[];
    };

interface TopMenuDef {
  id: string;
  labelEn: string;
  labelUr: string;
  items: MenuItemDef[];
}

export const DesktopMenuBar: React.FC<DesktopMenuBarProps> = ({
  activeNav,
  onNavigate,
  onOpenSpotlight,
  onLogout,
  roleName = 'Admin',
}) => {
  const { language } = useI18n();
  const ur = language === 'ur';
  const { theme, density, setTheme, setDensity, setLanguage, lock } = useUiStore();
  const { newInvoice, holdInvoice, clearCart, undoLastChange } = usePosStore();
  const { showToast } = useToast();

  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [openSubmenuId, setOpenSubmenuId] = useState<string | null>(null);
  const [focusedItemIdx, setFocusedItemIdx] = useState<number>(-1);
  const [menuAnchorLeft, setMenuAnchorLeft] = useState<number>(8);
  const [submenuLeft, setSubmenuLeft] = useState<boolean>(false);
  const barRef = useRef<HTMLDivElement>(null);

  const roleLower = (roleName || '').toLowerCase();
  const isAdminOrManager =
    !roleLower || roleLower.includes('admin') || roleLower.includes('owner') || roleLower.includes('manager');

  const runWindowCmd = (cmd: string) => {
    const winCmd = (window as any).api?.menu?.windowCommand;
    if (winCmd) {
      winCmd(cmd).catch(() => {});
    } else if (cmd === 'reload') {
      window.location.reload();
    } else if (cmd === 'about') {
      showToast(ur ? 'ضیاء اسٹور مالاکنڈ — کاروباری فروخت اور انتظام کا نظام • وقاص سافٹ ویئر ہاؤس' : 'ZIA STORE MALAKAND — Enterprise POS & ERP • Powered by WAQAS SOFTWARE HOUSE', 'info');
    }
  };

  const dispatchKey = (key: string) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  };

  const closeAll = () => {
    setOpenMenuId(null);
    setOpenSubmenuId(null);
    setFocusedItemIdx(-1);
  };

  const openMenuAt = (menuId: string, btnEl: HTMLElement) => {
    const placement = getDesktopMenuPlacement(btnEl.getBoundingClientRect(), window.innerWidth, ur);
    setMenuAnchorLeft(placement.left);
    setSubmenuLeft(placement.submenuLeft);
    setOpenMenuId(menuId);
    setOpenSubmenuId(null);
    setFocusedItemIdx(0);
  };

  const menus: TopMenuDef[] = useMemo(
    () => [
      {
        id: 'file',
        labelEn: 'File',
        labelUr: 'فائل',
        items: [
          {
            id: 'new-inv',
            labelEn: 'New Invoice',
            labelUr: 'نیا بل',
            icon: FilePlus,
            shortcut: 'F1',
            onClick: () => {
              onNavigate('sales', 'pos');
              newInvoice();
              showToast(ur ? 'نیا بل شروع ہو گیا' : 'New invoice started', 'info');
            },
          },
          {
            id: 'hold-bill',
            labelEn: 'Hold Current Bill',
            labelUr: 'بل ہولڈ کریں',
            icon: Pause,
            shortcut: 'F8',
            onClick: () => {
              holdInvoice();
              showToast(ur ? 'بل ہولڈ کر دیا گیا' : 'Bill held', 'info');
            },
          },
          {
            id: 'print-rcpt',
            labelEn: 'Print Thermal Receipt',
            labelUr: 'رسید پرنٹ کریں',
            icon: Printer,
            shortcut: 'F7',
            onClick: () => {
              onNavigate('sales', 'pos');
              setTimeout(() => dispatchKey('F7'), 40);
            },
          },
          { type: 'separator' },
          {
            id: 'backup-now',
            labelEn: 'Backup Database Now',
            labelUr: 'ڈیٹابیس بیک اپ بنائیں',
            icon: Database,
            disabled: !isAdminOrManager,
            onClick: async () => {
              try {
                const res = await appApi.backup.create();
                showToast(
                  res.ok
                    ? ur
                      ? 'بیک اپ کامیابی سے بن گیا'
                      : 'Database backup created!'
                    : ur ? 'بیک اپ نہیں بن سکا' : res.error || 'Backup failed',
                  res.ok ? 'success' : 'error'
                );
              } catch {
                showToast(ur ? 'بیک اپ بنانے میں خرابی' : 'Backup error', 'error');
              }
            },
          },
          { type: 'separator' },
          {
            id: 'lock',
            labelEn: 'Lock Terminal',
            labelUr: 'اسکرین لاک کریں',
            icon: Lock,
            shortcut: 'Ctrl+L',
            onClick: () => lock(),
          },
          {
            id: 'logout',
            labelEn: 'Switch User / Sign Out',
            labelUr: 'یوزر تبدیل / لاگ آؤٹ',
            icon: LogOut,
            onClick: () => onLogout?.(),
          },
          { type: 'separator' },
          {
            id: 'quit',
            labelEn: 'Exit Application',
            labelUr: 'پروگرام بند کریں',
            icon: Power,
            shortcut: 'Alt+F4',
            onClick: () => runWindowCmd('quit'),
          },
        ],
      },
      {
        id: 'edit',
        labelEn: 'Edit',
        labelUr: 'ترمیم',
        items: [
          {
            id: 'undo-cart',
            labelEn: 'Undo Cart Change',
            labelUr: 'آخری تبدیلی واپس کریں',
            icon: Undo2,
            shortcut: 'Ctrl+Z',
            onClick: () => {
              if (undoLastChange()) {
                showToast(ur ? 'تبدیلی واپس ہو گئی' : 'Undid last cart change', 'info');
              }
            },
          },
          {
            id: 'clear-cart',
            labelEn: 'Clear Active Cart',
            labelUr: 'کارٹ خالی کریں',
            icon: Trash2,
            onClick: () => {
              clearCart();
              showToast(ur ? 'کارٹ خالی ہو گیا' : 'Active cart cleared', 'info');
            },
          },
          { type: 'separator' },
          {
            id: 'cmd-palette',
            labelEn: 'Command Palette',
            labelUr: 'کمانڈ سرچ',
            icon: Search,
            shortcut: 'Ctrl+K',
            onClick: () => onOpenSpotlight(),
          },
        ],
      },
      {
        id: 'view',
        labelEn: 'View',
        labelUr: 'منظر',
        items: [
          {
            id: 'sub-theme',
            labelEn: 'Theme',
            labelUr: 'تھیم',
            icon: Palette,
            submenu: [
              {
                id: 'theme-light',
                labelEn: 'Classic Light',
                labelUr: 'کلاسک لائٹ',
                icon: Sun,
                checked: theme === 'light',
                onClick: () => setTheme('light'),
              },
              {
                id: 'theme-dark',
                labelEn: 'Pro Dark',
                labelUr: 'پرو ڈارک',
                icon: Moon,
                checked: theme === 'dark',
                onClick: () => setTheme('dark'),
              },
              {
                id: 'theme-cinematic',
                labelEn: 'Cinematic 3D Glass',
                labelUr: 'سینماٹک تھری ڈی گلاس',
                icon: Sparkles,
                checked: theme === 'cinematic',
                onClick: () => setTheme('cinematic'),
              },
              {
                id: 'theme-ultra-cinematic',
                labelEn: 'Ultra Cinematic 3D',
                labelUr: 'الٹرا سینماٹک تھری ڈی',
                icon: Sparkles,
                checked: theme === 'ultra-cinematic',
                onClick: () => setTheme('ultra-cinematic'),
              },
            ],
          },
          {
            id: 'sub-density',
            labelEn: 'Layout Density',
            labelUr: 'لے آؤٹ سائز',
            icon: Monitor,
            submenu: [
              {
                id: 'den-comf',
                labelEn: 'Comfortable',
                labelUr: 'آرام دہ',
                checked: density === 'comfortable',
                onClick: () => setDensity('comfortable'),
              },
              {
                id: 'den-comp',
                labelEn: 'Compact',
                labelUr: 'کمپیکٹ',
                checked: density === 'compact',
                onClick: () => setDensity('compact'),
              },
              {
                id: 'den-touch',
                labelEn: 'Touchscreen',
                labelUr: 'ٹچ اسکرین',
                checked: density === 'touch',
                onClick: () => setDensity('touch'),
              },
            ],
          },
          {
            id: 'sub-lang',
            labelEn: 'Language',
            labelUr: 'زبان',
            icon: Globe,
            submenu: [
              {
                id: 'lang-en',
                labelEn: 'English (LTR)',
                labelUr: 'انگریزی (بائیں سے دائیں)',
                checked: language === 'en',
                onClick: () => setLanguage('en'),
              },
              {
                id: 'lang-ur',
                labelEn: 'اردو (Jameel Noori Nastaleeq)',
                labelUr: 'اردو (جمیل نوری نستعلیق)',
                checked: language === 'ur',
                onClick: () => setLanguage('ur'),
              },
            ],
          },
          { type: 'separator' },
          {
            id: 'zoom-in',
            labelEn: 'Zoom In',
            labelUr: 'بڑا کریں',
            icon: ZoomIn,
            shortcut: 'Ctrl++',
            onClick: () => runWindowCmd('zoomIn'),
          },
          {
            id: 'zoom-out',
            labelEn: 'Zoom Out',
            labelUr: 'چھوٹا کریں',
            icon: ZoomOut,
            shortcut: 'Ctrl+-',
            onClick: () => runWindowCmd('zoomOut'),
          },
          {
            id: 'zoom-reset',
            labelEn: 'Reset Zoom',
            labelUr: 'نارمل سائز',
            shortcut: 'Ctrl+0',
            onClick: () => runWindowCmd('resetZoom'),
          },
          { type: 'separator' },
          {
            id: 'fullscreen',
            labelEn: 'Toggle Full Screen',
            labelUr: 'فل اسکرین',
            icon: Maximize2,
            shortcut: 'F11',
            onClick: () => runWindowCmd('toggleFullscreen'),
          },
          {
            id: 'reload',
            labelEn: 'Reload Window',
            labelUr: 'ری لوڈ کریں',
            icon: RefreshCw,
            shortcut: 'Ctrl+R',
            onClick: () => runWindowCmd('reload'),
          },
          {
            id: 'devtools',
            labelEn: 'Developer Tools',
            labelUr: 'ڈیولپر ٹولز',
            icon: Code2,
            shortcut: 'Ctrl+Shift+I',
            onClick: () => runWindowCmd('toggleDevTools'),
          },
        ],
      },
      {
        id: 'stock',
        labelEn: 'Stock',
        labelUr: 'اسٹاک',
        items: [
          {
            id: 'stock-main',
            labelEn: 'Stock & Product Catalog',
            labelUr: 'اسٹاک اور مصنوعات',
            icon: Package,
            onClick: () => onNavigate('stock'),
          },
          {
            id: 'stock-rates',
            labelEn: 'Daily Rates List',
            labelUr: 'روزانہ ریٹ لسٹ',
            icon: TrendingUp,
            onClick: () => onNavigate('rates'),
          },
          { type: 'separator' },
          {
            id: 'stock-barcodes',
            labelEn: 'Barcode Studio & Labels',
            labelUr: 'بارکوڈ اسٹوڈیو',
            icon: Barcode,
            onClick: () => onNavigate('barcodes'),
          },
        ],
      },
      {
        id: 'sales',
        labelEn: 'Sales',
        labelUr: 'سیلز',
        items: [
          {
            id: 'sales-pos',
            labelEn: 'POS Billing Terminal',
            labelUr: 'پی او ایس ٹرمینل',
            icon: ShoppingCart,
            onClick: () => onNavigate('sales', 'pos'),
          },
          {
            id: 'sales-hist',
            labelEn: 'Sales History & Invoices',
            labelUr: 'سیلز ہسٹری اور بل',
            icon: History,
            onClick: () => onNavigate('sales', 'history'),
          },
          { type: 'separator' },
          {
            id: 'sales-search',
            labelEn: 'Search Products',
            labelUr: 'مصنوعات تلاش کریں',
            icon: Search,
            shortcut: 'F3',
            onClick: () => {
              onNavigate('sales', 'pos');
              setTimeout(() => dispatchKey('F3'), 40);
            },
          },
          {
            id: 'sales-tier',
            labelEn: 'Switch Retail / Wholesale',
            labelUr: 'ریٹیل / ہول سیل تبدیل کریں',
            icon: Layers,
            shortcut: 'F4',
            onClick: () => {
              onNavigate('sales', 'pos');
              setTimeout(() => dispatchKey('F4'), 40);
            },
          },
          {
            id: 'sales-disc',
            labelEn: 'Apply Discount',
            labelUr: 'ڈسکاؤنٹ لگائیں',
            icon: Percent,
            shortcut: 'F9',
            onClick: () => {
              onNavigate('sales', 'pos');
              setTimeout(() => dispatchKey('F9'), 40);
            },
          },
          {
            id: 'sales-pay',
            labelEn: 'Open Payment',
            labelUr: 'ادائیگی کریں',
            icon: CreditCard,
            shortcut: 'F10',
            onClick: () => {
              onNavigate('sales', 'pos');
              setTimeout(() => dispatchKey('F10'), 40);
            },
          },
          {
            id: 'sales-credit',
            labelEn: 'Credit Sale (Udhar)',
            labelUr: 'ادھار سیل',
            icon: BookOpen,
            shortcut: 'F12',
            onClick: () => {
              onNavigate('sales', 'pos');
              setTimeout(() => dispatchKey('F12'), 40);
            },
          },
          {
            id: 'sales-return',
            labelEn: 'Return / Reverse Sale',
            labelUr: 'واپسی / ریورس سیل',
            icon: RotateCcw,
            shortcut: 'F2',
            onClick: () => {
              onNavigate('sales', 'pos');
              setTimeout(() => dispatchKey('F2'), 40);
            },
          },
          { type: 'separator' },
          {
            id: 'sales-cust',
            labelEn: 'Customers & Loyalty',
            labelUr: 'گاہک اور کھاتے',
            icon: Users,
            onClick: () => onNavigate('customers'),
          },
        ],
      },
      {
        id: 'purchase',
        labelEn: 'Purchase',
        labelUr: 'خریداری',
        items: [
          {
            id: 'pur-main',
            labelEn: 'Purchases & Receiving',
            labelUr: 'خریداری اور اسٹاک وصولی',
            icon: ShoppingBag,
            onClick: () => onNavigate('purchase'),
          },
          {
            id: 'pur-sup',
            labelEn: 'Suppliers Directory',
            labelUr: 'فراہم کار',
            icon: Truck,
            onClick: () => onNavigate('suppliers'),
          },
        ],
      },
      {
        id: 'accounts',
        labelEn: 'Accounts',
        labelUr: 'کھاتے',
        items: [
          {
            id: 'acc-main',
            labelEn: 'Double-Entry Accounts & Statements',
            labelUr: 'کھاتے اور مالیاتی رپورٹس',
            icon: BookOpen,
            onClick: () => onNavigate('accounts'),
          },
          {
            id: 'acc-cust',
            labelEn: 'Customer Ledgers',
            labelUr: 'گاہکوں کے کھاتے',
            icon: Users,
            onClick: () => onNavigate('customers'),
          },
          {
            id: 'acc-sup',
            labelEn: 'Supplier Accounts',
            labelUr: 'سپلائرز کے کھاتے',
            icon: Truck,
            onClick: () => onNavigate('suppliers'),
          },
        ],
      },
      {
        id: 'cash',
        labelEn: 'Cash',
        labelUr: 'کیش',
        items: [
          {
            id: 'cash-main',
            labelEn: 'Cash Book & Expenses',
            labelUr: 'کیش بک اور اخراجات',
            icon: Banknote,
            onClick: () => onNavigate('cash'),
          },
        ],
      },
      {
        id: 'register',
        labelEn: 'Register',
        labelUr: 'رجسٹر',
        items: [
          {
            id: 'reg-main',
            labelEn: 'Register Shifts & Reconciliation',
            labelUr: 'رجسٹر شفٹس اور کیش کلوزنگ',
            icon: Wallet,
            onClick: () => onNavigate('register'),
          },
        ],
      },
      {
        id: 'staff',
        labelEn: 'Staff',
        labelUr: 'اسٹاف',
        items: [
          {
            id: 'staff-main',
            labelEn: 'Staff, Attendance & Payroll',
            labelUr: 'اسٹاف، حاضری اور تنخواہیں',
            icon: UserCheck,
            disabled: !isAdminOrManager,
            onClick: () => onNavigate('staff'),
          },
        ],
      },
      {
        id: 'reports',
        labelEn: 'Reports',
        labelUr: 'رپورٹس',
        items: [
          {
            id: 'rep-main',
            labelEn: 'Executive BI Dashboard & Reports',
            labelUr: 'ایگزیکٹو ڈیش بورڈ اور رپورٹس',
            icon: BarChart3,
            onClick: () => onNavigate('reports'),
          },
        ],
      },
      {
        id: 'tools',
        labelEn: 'Tools',
        labelUr: 'ٹولز',
        items: [
          {
            id: 'tools-print',
            labelEn: 'Print Manager & Templates',
            labelUr: 'پرنٹ مینیجر',
            icon: Printer,
            onClick: () => onNavigate('print'),
          },
          {
            id: 'tools-scan',
            labelEn: 'Android Barcode Scanners',
            labelUr: 'اینڈرائیڈ بارکوڈ اسکینر',
            icon: Smartphone,
            onClick: () => onNavigate('scanners'),
          },
          {
            id: 'tools-wa',
            labelEn: 'WhatsApp Business Hub',
            labelUr: 'واٹس ایپ ہب',
            icon: MessageCircle,
            onClick: () => onNavigate('whatsapp'),
          },
          { type: 'separator' },
          {
            id: 'tools-sync',
            labelEn: 'Sync Cloud Outbox Now',
            labelUr: 'کلاؤڈ سنک کریں',
            icon: Cloud,
            onClick: async () => {
              try {
                const res = await appApi.sync.trigger();
                if (!res.ok) {
                  showToast(ur ? 'سنک ناکام ہو گیا' : res.error || 'Sync failed', 'error');
                  return;
                }
                showToast(ur ? 'کلاؤڈ سنک شروع ہو گیا' : 'Cloud sync triggered', 'success');
              } catch {
                showToast(ur ? 'سنک ناکام ہو گیا' : 'Sync failed', 'error');
              }
            },
          },
        ],
      },
      {
        id: 'settings',
        labelEn: 'Settings',
        labelUr: 'ترتیبات',
        items: [
          {
            id: 'set-main',
            labelEn: 'Store Settings, Appearance Studio & Backups',
            labelUr: 'اسٹور ترتیبات اور بیک اپ',
            icon: Settings,
            disabled: !isAdminOrManager,
            onClick: () => onNavigate('settings'),
          },
        ],
      },
      {
        id: 'help',
        labelEn: 'Help',
        labelUr: 'مدد',
        items: [
          {
            id: 'help-contact',
            labelEn: 'Help & Contact Support',
            labelUr: 'مدد اور رابطہ',
            icon: Headphones,
            onClick: () => onNavigate('contact'),
          },
          {
            id: 'help-keys',
            labelEn: 'Keyboard Shortcuts',
            labelUr: 'کی بورڈ شارٹ کٹس',
            icon: Keyboard,
            shortcut: '?',
            onClick: () => dispatchKey('?'),
          },
          { type: 'separator' },
          {
            id: 'help-about',
            labelEn: 'About Zia Store Malakand',
            labelUr: 'ضیاء اسٹور مالاکنڈ کے بارے میں',
            icon: Info,
            onClick: () => runWindowCmd('about'),
          },
        ],
      },
    ],
    [
      ur,
      theme,
      density,
      language,
      isAdminOrManager,
      onNavigate,
      onOpenSpotlight,
      onLogout,
      newInvoice,
      holdInvoice,
      clearCart,
      undoLastChange,
      setTheme,
      setDensity,
      setLanguage,
      lock,
      showToast,
    ]
  );

  // Close on outside click or Escape; full ArrowUp/ArrowDown/ArrowLeft/ArrowRight/Enter keyboard nav
  useEffect(() => {
    if (!openMenuId) return;
    const activeMenu = menus.find((m) => m.id === openMenuId);
    const actionableIndices = (activeMenu?.items || [])
      .map((it, i) => (it.type === 'separator' ? -1 : i))
      .filter((i) => i >= 0);

    const handleMouseDown = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        closeAll();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeAll();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (actionableIndices.length === 0) return;
        const pos = actionableIndices.indexOf(focusedItemIdx);
        const nextIdx = actionableIndices[(pos + 1) % actionableIndices.length];
        setFocusedItemIdx(nextIdx);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (actionableIndices.length === 0) return;
        const pos = actionableIndices.indexOf(focusedItemIdx);
        const prevIdx =
          actionableIndices[(pos - 1 + actionableIndices.length) % actionableIndices.length];
        setFocusedItemIdx(prevIdx);
      } else if (e.key === 'Enter' && activeMenu && focusedItemIdx >= 0) {
        const target = activeMenu.items[focusedItemIdx];
        if (target && target.type !== 'separator' && !target.disabled) {
          e.preventDefault();
          if (target.submenu && target.submenu.length > 0) {
            setOpenSubmenuId(target.id);
          } else {
            target.onClick?.();
            closeAll();
          }
        }
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const idx = menus.findIndex((m) => m.id === openMenuId);
        if (idx === -1) return;
        const delta = e.key === 'ArrowRight' ? (ur ? -1 : 1) : ur ? 1 : -1;
        const next = menus[(idx + delta + menus.length) % menus.length];
        const nextBtn = barRef.current?.querySelector(`[data-menu-id="${next.id}"]`) as HTMLElement | null;
        if (nextBtn) {
          openMenuAt(next.id, nextBtn);
        } else {
          setOpenMenuId(next.id);
          setOpenSubmenuId(null);
          setFocusedItemIdx(0);
        }
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuId, focusedItemIdx, menus, ur]);

  return (
    <div
      ref={barRef}
      role="menubar"
      aria-label={ur ? 'ایپلیکیشن مینو' : 'Application menu bar'}
      className="relative z-50 h-8 bg-[#E9EEF8]/95 dark:bg-slate-950/85 border-b border-[#CBD5E1] dark:border-white/15 px-2 flex items-center justify-between gap-1 shrink-0 select-none backdrop-blur-xl shadow-[inset_0_-1px_0_rgba(255,255,255,0.08)]"
    >
      <div className="flex items-center gap-0.5 overflow-x-auto scrollbar-none">
        {menus.map((menu) => {
          const isOpen = openMenuId === menu.id;
          const isActiveModule = activeNav === menu.id;
          return (
            <div key={menu.id} className="relative">
              <button
                type="button"
                role="menuitem"
                data-menu-id={menu.id}
                aria-haspopup="menu"
                aria-expanded={isOpen}
                title={ur ? menu.labelUr : menu.labelEn}
                onClick={(e) => {
                  if (isOpen) closeAll();
                  else openMenuAt(menu.id, e.currentTarget);
                }}
                onMouseEnter={(e) => {
                  if (openMenuId && openMenuId !== menu.id) {
                    openMenuAt(menu.id, e.currentTarget);
                  }
                }}
                className={clsx(
                  'px-2.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap cursor-pointer flex items-center relative',
                  ur ? 'h-7 font-urdu text-[13px]' : 'h-6',
                  isOpen
                    ? 'bg-gradient-to-b from-blue-500 to-blue-700 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_2px_8px_rgba(37,99,235,0.45)]'
                    : isActiveModule
                    ? 'text-blue-700 dark:text-emerald-300 bg-blue-500/10 dark:bg-emerald-500/15'
                    : 'text-slate-800 dark:text-slate-200 hover:bg-slate-300/70 dark:hover:bg-white/10'
                )}
              >
                {ur ? menu.labelUr : menu.labelEn}
                {isActiveModule && !isOpen && (
                  <span className="absolute bottom-0 left-2 right-2 h-[2px] rounded-full bg-blue-600 dark:bg-emerald-400" />
                )}
              </button>

              {isOpen && (
                <div
                  role="menu"
                  className={clsx(
                    'fixed mt-1 w-[264px] py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/90 backdrop-blur-2xl border border-slate-200/90 dark:border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_20px_50px_-12px_rgba(0,0,0,0.65)] z-[100] animate-menu-drop',
                    'text-start'
                  )}
                  style={{
                    top: barRef.current ? barRef.current.getBoundingClientRect().bottom : 32,
                    left: menuAnchorLeft,
                  }}
                >
                  {menu.items.map((item, idx) => {
                    if (item.type === 'separator') {
                      return (
                        <div
                          key={`sep-${idx}`}
                          role="separator"
                          className="my-1.5 mx-2 border-t border-slate-200/90 dark:border-white/12"
                        />
                      );
                    }
                    const Icon = item.icon;
                    const hasSub = Boolean(item.submenu && item.submenu.length > 0);
                    const subOpen = openSubmenuId === item.id;
                    const isFocused = focusedItemIdx === idx;

                    return (
                      <div
                        key={item.id}
                        className="relative px-1"
                        onMouseEnter={() => {
                          setFocusedItemIdx(idx);
                          setOpenSubmenuId(hasSub ? item.id : null);
                        }}
                      >
                        <button
                          type="button"
                          role="menuitem"
                          disabled={item.disabled}
                          title={
                            item.disabled
                              ? ur
                                ? 'صرف ایڈمن یا مینیجر کے لیے'
                                : 'Requires Admin or Manager permission'
                              : ur
                              ? item.labelUr
                              : item.labelEn
                          }
                          onClick={() => {
                            if (item.disabled) return;
                            if (hasSub) {
                              setOpenSubmenuId(subOpen ? null : item.id);
                              return;
                            }
                            item.onClick?.();
                            closeAll();
                          }}
                          className={clsx(
                            'w-full px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between gap-3 transition-all',
                            item.disabled
                              ? 'opacity-45 cursor-not-allowed text-slate-400'
                              : isFocused
                              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm cursor-pointer'
                              : 'text-slate-800 dark:text-slate-100 hover:bg-gradient-to-r hover:from-blue-600 hover:to-indigo-600 hover:text-white cursor-pointer'
                          )}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={clsx(
                                'w-5 h-5 rounded-md flex items-center justify-center shrink-0 border shadow-inner',
                                isFocused
                                  ? 'bg-white/20 border-white/30 text-white'
                                  : 'bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-700/90 dark:to-slate-900 border-slate-300/70 dark:border-white/15 text-slate-700 dark:text-slate-200'
                              )}
                            >
                              {item.checked ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                              ) : Icon ? (
                                <Icon className="w-3.5 h-3.5" />
                              ) : null}
                            </span>
                            <span className={clsx('truncate font-medium', ur && 'font-urdu text-[13px]')}>
                              {ur ? item.labelUr : item.labelEn}
                            </span>
                          </span>
                          <span className="flex items-center gap-1 shrink-0">
                            {item.disabled && <Lock className="w-3 h-3 opacity-70" />}
                            {item.shortcut && (
                              <span
                                dir="ltr"
                                className={clsx(
                                  'font-mono text-[10.5px] px-1.5 py-0.5 rounded',
                                  isFocused
                                    ? 'bg-white/20 text-white'
                                    : 'bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-slate-300'
                                )}
                              >
                                {item.shortcut}
                              </span>
                            )}
                            {hasSub &&
                              (submenuLeft ? (
                                <ChevronLeft className="w-3.5 h-3.5 opacity-80" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5 opacity-80" />
                              ))}
                          </span>
                        </button>

                        {/* Nested Submenu (Viewport-safe left/right positioning) */}
                        {hasSub && subOpen && item.submenu && (
                          <div
                            role="menu"
                            className={clsx(
                              'absolute top-0 w-[220px] py-1.5 px-1 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border border-slate-200/90 dark:border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_20px_50px_-12px_rgba(0,0,0,0.65)] z-[110] animate-menu-drop',
                              submenuLeft ? 'right-full' : 'left-full'
                            )}
                          >
                            {item.submenu.map((sub, sIdx) => {
                              if (sub.type === 'separator') {
                                return (
                                  <div
                                    key={`sub-sep-${sIdx}`}
                                    className="my-1.5 mx-2 border-t border-slate-200 dark:border-white/12"
                                  />
                                );
                              }
                              const SubIcon = sub.icon;
                              return (
                                <button
                                  key={sub.id}
                                  type="button"
                                  role="menuitemradio"
                                  aria-checked={Boolean(sub.checked)}
                                  onClick={() => {
                                    sub.onClick?.();
                                    closeAll();
                                  }}
                                  className="w-full px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between gap-3 text-slate-800 dark:text-slate-100 hover:bg-gradient-to-r hover:from-blue-600 hover:to-indigo-600 hover:text-white cursor-pointer transition-all"
                                >
                                  <span className="flex items-center gap-2.5 min-w-0">
                                    <span className="w-5 h-5 rounded-md bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-700/90 dark:to-slate-900 border border-slate-300/70 dark:border-white/15 flex items-center justify-center shrink-0">
                                      {sub.checked ? (
                                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                                      ) : SubIcon ? (
                                        <SubIcon className="w-3.5 h-3.5 opacity-85" />
                                      ) : null}
                                    </span>
                                    <span className={clsx('truncate font-medium', ur && 'font-urdu text-[13px]')}>
                                      {ur ? sub.labelUr : sub.labelEn}
                                    </span>
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Brand Stamp */}
      <div className="hidden xl:flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 shrink-0 pe-1">
        <bdi lang="en" className="tracking-wide">ZIA STORE MALAKAND</bdi>
        <span className="opacity-40">•</span>
        <bdi lang="en" className="text-emerald-700 dark:text-emerald-400">WAQAS SOFTWARE HOUSE</bdi>
      </div>
    </div>
  );
};
