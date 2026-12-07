// src/components/layout/AppShell.tsx — Enterprise Collapsible Dropdown Navigation Shell + Global Search
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Menu,
  Package,
  TrendingUp,
  ShoppingCart,
  Users,
  Headphones,
  MessageCircle,
  Printer,
  Layers,
  Store,
  UserCheck,
  BarChart3,
  ShoppingBag,
  Settings,
  Wallet,
  Banknote,
  BookOpen,
  Search,
  Sun,
  Moon,
  Globe,
  Lock,
  Cloud,
  CloudOff,
  RefreshCw,
  X,
  Sparkles,
  LayoutDashboard,
  ChevronDown,
  Receipt,
  FileText,
  RotateCcw,
  Barcode,
  Percent,
  ShieldCheck,
  Smartphone,
  Building2,
  ClipboardCheck,
  AlertTriangle,
  Tags,
} from 'lucide-react';
import { appApi } from '../../shared/api';
import { useI18n } from '../../shared/hooks/useI18n';
import { useUiStore } from '../../shared/stores/uiStore';
import { NotificationBell, type AppNotification } from '../../shared/ui/NotificationBell';
import { CinematicBackdrop } from '../../shared/ui/CinematicBackdrop';
import { DesktopMenuBar } from './DesktopMenuBar';
import { clsx } from 'clsx';

/* ═══════════════════════════════════════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════════════════════════════════════ */
interface AppShellProps {
  children: React.ReactNode;
  activeNav: string;
  setActiveNav: (nav: string, subMode?: 'pos' | 'history') => void;
  activeRail: string;
  setActiveRail: (rail: string) => void;
  currentUser?: { name: string; roleName: string } | null;
  onLogout?: () => void;
  notifications?: AppNotification[];
  onMarkNotifRead?: (id: number) => void;
  onMarkAllRead?: () => void;
  isOnline?: boolean;
  lastBackup?: string;
  registerStatus?: 'open' | 'closed';
}

interface NavSubItem {
  id: string;
  nav: string;
  subMode?: 'pos' | 'history';
  label: string;
  labelUr: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number | string }>;
  shortcut?: string;
}

interface NavGroup {
  id: string;
  label: string;
  labelUr: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number | string }>;
  badgeBg: string;
  defaultNav: string;
  defaultSubMode?: 'pos' | 'history';
  children: NavSubItem[];
}

/* ═══════════════════════════════════════════════════════════════════════════
   GLOBAL SEARCH / SPOTLIGHT (Ctrl+K)
   ═══════════════════════════════════════════════════════════════════════════ */
interface SpotlightAction {
  id: string;
  category: string;
  label: string;
  labelUr: string;
  shortcut?: string;
  icon: React.ReactNode;
  action: () => void;
}

const Spotlight: React.FC<{
  open: boolean;
  onClose: () => void;
  actions: SpotlightAction[];
}> = ({ open, onClose, actions }) => {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const { t, language } = useI18n();

  useEffect(() => {
    if (open) {
      setQuery('');
      setFocused(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const filtered = useMemo(() => {
    if (!query.trim()) return actions;
    const q = query.toLowerCase();
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.labelUr.includes(query)
    );
  }, [actions, query]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setFocused((f) => Math.min(f + 1, Math.max(0, filtered.length - 1)));
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setFocused((f) => Math.max(f - 1, 0));
      }
      if (e.key === 'Enter' && filtered[focused]) {
        e.preventDefault();
        filtered[focused].action();
        onClose();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, focused, filtered, onClose]);

  if (!open) return null;

  return (
    <div className="spotlight-backdrop" onClick={onClose}>
      <div className="spotlight" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center px-4 py-3 border-b border-[--color-border] gap-3">
          <Search className="w-4 h-4 text-[--color-text-faint] shrink-0" />
          <input
            ref={inputRef}
            className="spotlight-input p-0 text-[15px]"
            placeholder={`${t('search')} — ${t('posTerminal')}, ${t('stock')}, ${t('settings')}…`}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setFocused(0);
            }}
          />
          <kbd dir="ltr">Esc</kbd>
        </div>
        <div className="py-2 max-h-96 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="px-4 py-6 text-center text-[--color-text-faint] text-sm">{t('noData')}</div>
          ) : (
            filtered.map((a, i) => (
              <div
                key={a.id}
                className={`spotlight-result justify-between ${i === focused ? 'focused' : ''}`}
                onMouseEnter={() => setFocused(i)}
                onClick={() => {
                  a.action();
                  onClose();
                }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {a.icon}
                  <span className="truncate">{language === 'ur' ? a.labelUr : a.label}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-semibold shrink-0">
                    {a.category}
                  </span>
                </div>
                {a.shortcut && (
                  <kbd dir="ltr" className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 font-mono">
                    {a.shortcut}
                  </kbd>
                )}
              </div>
            ))
          )}
        </div>
        <div className="px-4 py-2 border-t border-[--color-border] flex gap-4 text-xs text-[--color-text-faint]">
          <span><kbd dir="ltr">↑↓</kbd> {language === 'ur' ? 'اوپر نیچے جائیں' : 'Navigate'}</span>
          <span><kbd dir="ltr">↵</kbd> {language === 'ur' ? 'منتخب کریں' : 'Select'}</span>
          <span><kbd dir="ltr">Esc</kbd> {t('close')}</span>
        </div>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN SHELL
   ═══════════════════════════════════════════════════════════════════════════ */
export const AppShell: React.FC<AppShellProps> = ({
  children,
  activeNav,
  setActiveNav,
  activeRail,
  setActiveRail,
  currentUser,
  onLogout,
  notifications = [],
  onMarkNotifRead,
  onMarkAllRead,
}) => {
  const { language, t } = useI18n();
  const ur = language === 'ur';
  const { theme, setTheme, setLanguage, lock } = useUiStore();
  const [railExpanded, setRailExpanded] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    pos_sales: true,
    inventory: false,
    accounting: false,
    mart: false,
  });
  const [spotlightOpen, setSpotlightOpen] = useState(false);

  // Sync & Connectivity Detection
  const [onlineState, setOnlineState] = useState<boolean>(navigator.onLine);
  const [syncStatus, setSyncStatus] = useState<any>({
    enabled: true,
    status: 'idle',
    pendingOutboxCount: 0,
    lastSyncedAt: null,
  });
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState<boolean>(false);
  const [syncLogs, setSyncLogs] = useState<any[]>([]);

  const fetchSyncStatus = useCallback(async () => {
    try {
      const res = await appApi.sync.getStatus();
      if (res.ok) setSyncStatus(res.data);
    } catch {}
  }, []);

  const triggerManualSync = async () => {
    setIsSyncing(true);
    try {
      await appApi.sync.trigger();
      await fetchSyncStatus();
    } finally {
      setIsSyncing(false);
    }
  };

  const openSyncLogs = async () => {
    setIsSyncModalOpen(true);
    try {
      const res = await appApi.sync.getLogs(20);
      if (res.ok && Array.isArray(res.data)) setSyncLogs(res.data);
    } catch {}
  };

  useEffect(() => {
    const handleOnline = () => {
      setOnlineState(true);
      triggerManualSync();
    };
    const handleOffline = () => setOnlineState(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    fetchSyncStatus();
    const interval = setInterval(fetchSyncStatus, 15000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, [fetchSyncStatus]);

  // Ctrl+K to open global search spotlight
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSpotlightOpen(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // Inactivity lock: 30 min
  const inactivityRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const INACTIVITY_MS = 30 * 60 * 1000;
  const resetInactivity = useCallback(() => {
    if (inactivityRef.current) clearTimeout(inactivityRef.current);
    inactivityRef.current = setTimeout(() => lock(), INACTIVITY_MS);
  }, [lock]);
  useEffect(() => {
    const events = ['mousemove', 'keydown', 'mousedown', 'touchstart'];
    events.forEach((e) => window.addEventListener(e, resetInactivity, { passive: true }));
    resetInactivity();
    return () => {
      events.forEach((e) => window.removeEventListener(e, resetInactivity));
      if (inactivityRef.current) clearTimeout(inactivityRef.current);
    };
  }, [resetInactivity]);

  // ── Top Quick-Access Horizontal Nav Items ────────────────────────────────
  const topNavItems = [
    { id: 'dashboard', label: 'Dashboard', labelUr: 'ڈیش بورڈ', icon: LayoutDashboard, color: 'text-emerald-600' },
    { id: 'sales', label: 'POS', labelUr: 'پی او ایس', icon: ShoppingCart, color: 'text-rose-600' },
    { id: 'invoices', label: 'Invoices', labelUr: 'انوائسز', icon: Receipt, color: 'text-amber-500' },
    { id: 'stock', label: 'Inventory', labelUr: 'اسٹاک', icon: Store, color: 'text-blue-600' },
    { id: 'purchase', label: 'Purchases', labelUr: 'خریداری', icon: Layers, color: 'text-indigo-700' },
    { id: 'accounts', label: 'Accounting', labelUr: 'کھاتے', icon: BookOpen, color: 'text-blue-700' },
    { id: 'mart', label: 'Mart Hub', labelUr: 'مارٹ مینجمنٹ', icon: Building2, color: 'text-amber-600' },
    { id: 'reports', label: 'Reports', labelUr: 'رپورٹس', icon: BarChart3, color: 'text-purple-600' },
    { id: 'settings', label: 'Admin', labelUr: 'انتظامیہ', icon: ShieldCheck, color: 'text-slate-700 dark:text-slate-300' },
  ];

  // ── Collapsible Dropdown Navigation Groups (All ERP Modules & Subpages) ──
  const navGroups: NavGroup[] = useMemo(() => [
    {
      id: 'dashboard',
      label: 'Dashboard',
      labelUr: 'ڈیش بورڈ',
      icon: LayoutDashboard,
      badgeBg: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white',
      defaultNav: 'dashboard',
      children: [
        { id: 'dash-live', nav: 'dashboard', label: 'Executive Overview', labelUr: 'لائیو ڈیش بورڈ', icon: LayoutDashboard, shortcut: 'Alt+D' },
        { id: 'dash-reports', nav: 'reports', label: 'Live Analytics', labelUr: 'تجزیات', icon: BarChart3 },
      ],
    },
    {
      id: 'pos_sales',
      label: 'POS & Invoices',
      labelUr: 'سیلز اور بلنگ',
      icon: ShoppingCart,
      badgeBg: 'bg-[#1B254B] text-amber-400',
      defaultNav: 'sales',
      defaultSubMode: 'pos',
      children: [
        { id: 'sub-pos', nav: 'sales', subMode: 'pos', label: 'POS Terminal', labelUr: 'پی او ایس ٹرمینل', icon: ShoppingCart, shortcut: 'F1' },
        { id: 'sub-invoices', nav: 'invoices', label: 'Invoices & Quotations', labelUr: 'انوائسز اور کوٹیشن', icon: Receipt },
        { id: 'sub-sales-hist', nav: 'sales', subMode: 'history', label: 'Sales History & Returns', labelUr: 'فروخت کی تاریخ اور واپسی', icon: RotateCcw },
        { id: 'sub-print', nav: 'print', label: 'Print & Thermal Hub', labelUr: 'پرنٹ مینیجر', icon: Printer },
      ],
    },
    {
      id: 'inventory',
      label: 'Inventory',
      labelUr: 'انوینٹری اور اسٹاک',
      icon: Layers,
      badgeBg: 'bg-[#DC2626] text-white',
      defaultNav: 'stock',
      children: [
        { id: 'sub-stock', nav: 'stock', label: 'Products & Catalog', labelUr: 'مصنوعات اور کیٹلاگ', icon: Package },
        { id: 'sub-barcodes', nav: 'barcodes', label: 'Barcode Studio', labelUr: 'بارکوڈ اسٹوڈیو', icon: Barcode },
        { id: 'sub-rates', nav: 'rates', label: 'Wholesale & Daily Rates', labelUr: 'روزانہ نرخ نامہ', icon: Tags },
      ],
    },
    {
      id: 'purchases',
      label: 'Purchases',
      labelUr: 'خریداری',
      icon: ShoppingBag,
      badgeBg: 'bg-[#7C3AED] text-white',
      defaultNav: 'purchase',
      children: [
        { id: 'sub-po', nav: 'purchase', label: 'POs & Supplier Invoices', labelUr: 'پرچیز آرڈرز اور بل', icon: FileText },
        { id: 'sub-suppliers', nav: 'suppliers', label: 'Suppliers & Payables', labelUr: 'فراہم کار اور کھاتے', icon: Package },
      ],
    },
    {
      id: 'contacts',
      label: 'Customers & CRM',
      labelUr: 'گاہک اور رابطے',
      icon: Users,
      badgeBg: 'bg-[#1D6CE0] text-white',
      defaultNav: 'customers',
      children: [
        { id: 'sub-customers', nav: 'customers', label: 'Customers & Loyalty', labelUr: 'گاہک اور لائلٹی پوائنٹس', icon: Users },
        { id: 'sub-whatsapp', nav: 'whatsapp', label: 'WhatsApp Hub', labelUr: 'واٹس ایپ ہب', icon: MessageCircle },
        { id: 'sub-contact', nav: 'contact', label: 'Support & Contact', labelUr: 'رابطہ اور مدد', icon: Headphones },
      ],
    },
    {
      id: 'accounting',
      label: 'Accounting',
      labelUr: 'اکاؤنٹنگ اور کیش',
      icon: BookOpen,
      badgeBg: 'bg-[#0284C7] text-white',
      defaultNav: 'accounts',
      children: [
        { id: 'sub-accounts', nav: 'accounts', label: 'Ledgers, P&L & Balance Sheet', labelUr: 'کھاتے، نفع نقصان اور بیلنس شیٹ', icon: BookOpen },
        { id: 'sub-cash', nav: 'cash', label: 'Cashbook & Banks', labelUr: 'کیش بک اور بینکس', icon: Banknote },
        { id: 'sub-register', nav: 'register', label: 'Daily Cash Closing', labelUr: 'رجسٹر اور کلوزنگ', icon: Wallet },
      ],
    },
    {
      id: 'mart',
      label: 'Mart Management',
      labelUr: 'مارٹ مینجمنٹ',
      icon: Building2,
      badgeBg: 'bg-gradient-to-br from-amber-500 to-orange-600 text-white',
      defaultNav: 'mart',
      children: [
        { id: 'sub-mart-hub', nav: 'mart', label: 'Promos, Audits & Damaged', labelUr: 'پروموشنز، آڈٹ اور خراب مال', icon: Percent },
        { id: 'sub-staff', nav: 'staff', label: 'Employees & Payroll', labelUr: 'اسٹاف اور تنخواہیں', icon: UserCheck },
      ],
    },
    {
      id: 'reports',
      label: 'Reports',
      labelUr: 'رپورٹس',
      icon: BarChart3,
      badgeBg: 'bg-[#E11D48] text-white',
      defaultNav: 'reports',
      children: [
        { id: 'sub-reports-all', nav: 'reports', label: 'Daily / Weekly / Monthly / Annual', labelUr: 'روزانہ، ہفتہ وار، ماہانہ رپورٹس', icon: BarChart3 },
      ],
    },
    {
      id: 'admin',
      label: 'Administration',
      labelUr: 'انتظامیہ اور ترتیبات',
      icon: Settings,
      badgeBg: 'bg-[#1E3A8A] text-white',
      defaultNav: 'settings',
      children: [
        { id: 'sub-settings', nav: 'settings', label: 'Settings, RBAC & Backups', labelUr: 'ترتیبات، رولز اور بیک اپ', icon: Settings },
        { id: 'sub-scanners', nav: 'scanners', label: 'Hardware & Phone Scanners', labelUr: 'اسکینرز اور ہارڈویئر', icon: Smartphone },
      ],
    },
  ], []);

  const navigateTo = useCallback((nav: string, subMode?: 'pos' | 'history') => {
    setActiveNav(nav, subMode);
    setActiveRail(nav);
  }, [setActiveNav, setActiveRail]);

  const toggleGroup = (groupId: string) => {
    setExpandedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const spotlightActions: SpotlightAction[] = useMemo(() => {
    const items: SpotlightAction[] = [];
    for (const group of navGroups) {
      for (const child of group.children) {
        items.push({
          id: child.id,
          category: ur ? group.labelUr : group.label,
          label: child.label,
          labelUr: child.labelUr,
          shortcut: child.shortcut,
          icon: <child.icon className="w-4 h-4 shrink-0 text-slate-500" />,
          action: () => navigateTo(child.nav, child.subMode),
        });
      }
    }
    items.push(
      {
        id: 'act-lock',
        category: ur ? 'سیکیورٹی' : 'Security',
        label: 'Lock Screen',
        labelUr: 'اسکرین لاک',
        shortcut: 'Ctrl+L',
        icon: <Lock className="w-4 h-4 text-red-500" />,
        action: () => lock(),
      },
      {
        id: 'act-theme',
        category: ur ? 'ظاہری شکل' : 'Appearance',
        label: `Switch to ${theme === 'light' ? 'Dark' : 'Light'} mode`,
        labelUr: theme === 'light' ? 'ڈارک موڈ' : 'لائٹ موڈ',
        icon: theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />,
        action: () => setTheme(theme === 'light' ? 'dark' : 'light'),
      },
      {
        id: 'act-lang',
        category: ur ? 'زبان' : 'Language',
        label: `Language: ${ur ? 'English' : 'اردو'}`,
        labelUr: 'انگریزی میں تبدیل کریں',
        icon: <Globe className="w-4 h-4" />,
        action: () => setLanguage(language === 'en' ? 'ur' : 'en'),
      }
    );
    return items;
  }, [navGroups, ur, theme, language, navigateTo, lock, setTheme, setLanguage]);

  const sidebarLabel = railExpanded
    ? (ur ? 'سائیڈ بار سمیٹیں' : 'Collapse sidebar')
    : (ur ? 'سائیڈ بار کھولیں' : 'Expand sidebar');
  const connectivityLabel = onlineState ? (ur ? 'آن لائن' : 'Online') : (ur ? 'آف لائن' : 'Offline');
  const themeNameUr = { light: 'روشن', dark: 'تاریک', cinematic: 'سینماٹک', 'ultra-cinematic': 'الٹرا سینماٹک' }[theme];
  const themeLabel = ur
    ? `موجودہ تھیم: ${themeNameUr}۔ تھیم بدلیں۔`
    : `Current theme ${theme}. Click to cycle theme.`;
  const isCinematic = theme === 'cinematic' || theme === 'ultra-cinematic';

  return (
    <div
      dir={ur ? 'rtl' : 'ltr'}
      lang={language}
      className={clsx(
        'relative flex h-screen w-screen flex-col overflow-hidden select-none font-sans',
        isCinematic ? 'bg-transparent' : 'bg-[#EEF2FA] dark:bg-slate-950'
      )}
    >
      {/* Crystal-clear 4K Luxury Supermarket Background */}
      <CinematicBackdrop />

      {/* ═══ CUSTOM REACT VS CODE–STYLE DESKTOP MENU BAR ══════════════════ */}
      <DesktopMenuBar
        activeNav={activeNav}
        onNavigate={(nav, subMode) => navigateTo(nav, subMode)}
        onOpenSpotlight={() => setSpotlightOpen(true)}
        onLogout={onLogout}
        roleName={currentUser?.roleName || 'Admin'}
      />

      {/* ═══ TOP HORIZONTAL NAVIGATION BAR ════════════════════════════════ */}
      <header
        className={clsx(
          'relative z-30 h-12 border-b flex items-center justify-between shrink-0',
          isCinematic
            ? 'bg-slate-950/60 backdrop-blur-xl border-white/15 shadow-[0_6px_24px_-8px_rgba(0,0,0,0.6)]'
            : 'bg-[#F4F6FC] dark:bg-[#0F172A] border-[#D5DDF0] dark:border-slate-800'
        )}
      >
        {/* Left: Hamburger + Quick Module Bar */}
        <div className="flex items-center h-full min-w-0">
          <div className="w-16 h-full flex items-center justify-center border-e border-[#D5DDF0] dark:border-slate-800 shrink-0">
            <button
              type="button"
              onClick={() => setRailExpanded((v) => !v)}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#1E3A8A] dark:text-slate-200 hover:bg-[#E2E8F7] dark:hover:bg-slate-800 transition cursor-pointer"
              title={sidebarLabel}
              aria-label={sidebarLabel}
            >
              <Menu className="w-5 h-5" strokeWidth={2.4} />
            </button>
          </div>

          <nav aria-label={ur ? 'مرکزی حصے' : 'Main modules'} className="flex items-center gap-1 px-2 overflow-x-auto scrollbar-none">
            {topNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={clsx(
                    'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12.5px] font-bold transition whitespace-nowrap cursor-pointer',
                    isActive
                      ? 'bg-[#DDE5FA] dark:bg-emerald-500/20 text-[#0F172A] dark:text-white border border-transparent dark:border-emerald-400/30 shadow-2xs'
                      : 'text-[#1E293B] dark:text-slate-200 hover:bg-[#E6ECFA] dark:hover:bg-white/10'
                  )}
                >
                  <Icon className={clsx('w-4 h-4 shrink-0', item.color)} strokeWidth={2.2} />
                  <span>{language === 'ur' ? item.labelUr : item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Global Search + Compact Utility Controls */}
        <div className="flex items-center gap-1.5 pe-3 shrink-0">
          <button
            type="button"
            onClick={() => setSpotlightOpen(true)}
            className="hidden md:flex items-center gap-2 h-7 px-2.5 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-300/80 dark:border-white/15 text-xs text-slate-500 dark:text-slate-300 hover:border-emerald-400/60 transition cursor-pointer"
            title={ur ? 'فوری تلاش (Ctrl+K)' : 'Global Search (Ctrl+K)'}
          >
            <Search className="w-3.5 h-3.5 text-emerald-500" />
            <span className="max-w-[110px] truncate">{ur ? 'فوری تلاش…' : 'Search ERP…'}</span>
            <kbd dir="ltr" className="text-[10px] px-1 py-0.2 rounded bg-slate-200/70 dark:bg-white/10 font-mono">Ctrl+K</kbd>
          </button>

          <button
            type="button"
            onClick={openSyncLogs}
            className={clsx(
              'h-7 flex items-center gap-1 px-2 rounded-full text-xs font-semibold border transition cursor-pointer',
              onlineState && syncStatus.pendingOutboxCount === 0
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                : 'bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-700'
            )}
            title={ur ? 'سنک کی حالت اور لاگ' : 'Sync status & logs'}
          >
            {onlineState ? <Cloud className="w-3.5 h-3.5" /> : <CloudOff className="w-3.5 h-3.5" />}
            <span className="hidden xl:inline">
              {connectivityLabel}
              {syncStatus.pendingOutboxCount > 0 ? ` (${syncStatus.pendingOutboxCount})` : ''}
            </span>
          </button>

          <NotificationBell
            notifications={notifications}
            onMarkRead={onMarkNotifRead || (() => {})}
            onMarkAllRead={onMarkAllRead || (() => {})}
          />

          <button
            type="button"
            onClick={() =>
              setTheme(
                theme === 'ultra-cinematic'
                  ? 'cinematic'
                  : theme === 'cinematic'
                  ? 'dark'
                  : theme === 'dark'
                  ? 'light'
                  : 'ultra-cinematic'
              )
            }
            className="w-8 h-8 rounded-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-[#E2E8F7] dark:hover:bg-white/10 transition cursor-pointer"
            title={themeLabel}
            aria-label={themeLabel}
          >
            {theme === 'ultra-cinematic' ? (
              <Sparkles className="w-4 h-4 text-amber-400" />
            ) : theme === 'cinematic' ? (
              <Sparkles className="w-4 h-4 text-cyan-400" />
            ) : theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setLanguage(language === 'en' ? 'ur' : 'en')}
            className="h-7 px-2 rounded-md bg-white dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-50 transition cursor-pointer"
            title={ur ? 'انگریزی میں تبدیل کریں' : 'Switch to Urdu'}
            aria-label={ur ? 'انگریزی میں تبدیل کریں' : 'Switch to Urdu'}
          >
            {ur ? <bdi lang="en">EN</bdi> : <bdi lang="ur">اردو</bdi>}
          </button>

          <div
            className="w-7 h-7 rounded-full bg-gradient-to-br from-emerald-500 to-blue-600 text-white font-bold flex items-center justify-center text-xs shadow-sm"
            title={currentUser?.name || (ur ? 'ضیاء ایڈمن' : 'Zia Admin')}
          >
            {(currentUser?.name || (ur ? 'ض' : 'Z')).charAt(0).toUpperCase()}
          </div>
        </div>
      </header>

      {/* ═══ BODY: COLLAPSIBLE DROPDOWN NAVIGATION SIDEBAR + MAIN SCREEN ═══ */}
      <div className="flex flex-1 overflow-hidden relative min-h-0">
        <aside
          aria-label={ur ? 'فوری نیویگیشن' : 'Quick navigation'}
          className={clsx(
            'bg-white/85 dark:bg-slate-950/75 backdrop-blur-xl border-e border-slate-200/80 dark:border-white/15 flex flex-col py-2.5 transition-all duration-200 shrink-0 z-20 select-none overflow-y-auto scrollbar-none shadow-[4px_0_24px_-8px_rgba(0,0,0,0.35)]',
            railExpanded ? 'w-64 px-2.5' : 'w-16 items-center'
          )}
        >
          <div className={clsx('flex flex-col gap-1.5 w-full', !railExpanded && 'items-center')}>
            {navGroups.map((group) => {
              const Icon = group.icon;
              const isGroupActive =
                activeNav === group.defaultNav ||
                activeRail === group.id ||
                group.children.some((c) => c.nav === activeNav);
              const isOpen = !!expandedGroups[group.id];
              const groupLabel = ur ? group.labelUr : group.label;

              return (
                <div key={group.id} className={clsx('w-full', !railExpanded && 'flex justify-center')}>
                  <button
                    type="button"
                    id={`rail-${group.id}`}
                    onClick={() => {
                      if (railExpanded) {
                        if (group.children.length > 1) {
                          toggleGroup(group.id);
                        } else {
                          navigateTo(group.defaultNav, group.defaultSubMode);
                        }
                      } else {
                        navigateTo(group.defaultNav, group.defaultSubMode);
                      }
                    }}
                    title={groupLabel}
                    aria-label={groupLabel}
                    aria-expanded={railExpanded && group.children.length > 1 ? isOpen : undefined}
                    className={clsx(
                      'group relative flex items-center transition-all duration-200 cursor-pointer',
                      railExpanded
                        ? clsx(
                            'w-full justify-between px-2.5 py-2 rounded-xl text-xs font-bold text-start border',
                            isGroupActive
                              ? 'bg-gradient-to-r from-emerald-500/20 via-blue-500/10 to-transparent text-slate-900 dark:text-white border-emerald-400/45 shadow-sm'
                              : 'border-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-white/10'
                          )
                        : clsx(
                            'justify-center w-11 h-11 rounded-2xl',
                            isGroupActive
                              ? 'ring-2 ring-emerald-400 ring-offset-2 ring-offset-slate-900/80 scale-105 shadow-[0_0_18px_rgba(16,185,129,0.5)]'
                              : 'hover:-translate-y-0.5 hover:scale-105'
                          )
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={clsx(
                          'w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_4px_10px_-2px_rgba(0,0,0,0.4)] border border-white/20',
                          group.badgeBg
                        )}
                      >
                        <Icon className="w-4 h-4 drop-shadow-xs" strokeWidth={2.2} />
                      </span>
                      {railExpanded && (
                        <span className={clsx('truncate', ur && 'font-urdu text-[15px]')}>
                          {groupLabel}
                        </span>
                      )}
                    </div>

                    {railExpanded && group.children.length > 1 && (
                      <ChevronDown
                        className={clsx(
                          'w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0',
                          isOpen && 'rotate-180 text-emerald-500'
                        )}
                      />
                    )}

                    {/* Compact Rail Hover Tooltip */}
                    {!railExpanded && (
                      <span
                        className={clsx(
                          'absolute start-full ms-3 hidden group-hover:flex items-center px-3 py-1.5 bg-slate-950/95 backdrop-blur-md text-white text-xs font-bold rounded-lg border border-white/15 shadow-2xl whitespace-nowrap z-50 pointer-events-none',
                          ur && 'font-urdu text-[15px]'
                        )}
                      >
                        {groupLabel}
                      </span>
                    )}
                  </button>

                  {/* Collapsible Dropdown Subpages */}
                  {railExpanded && group.children.length > 1 && isOpen && (
                    <div className="mt-1 ms-4 ps-3 border-s-2 border-emerald-500/30 flex flex-col gap-0.5 animate-fade-in">
                      {group.children.map((sub) => {
                        const SubIcon = sub.icon;
                        const isSubActive = activeNav === sub.nav;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => navigateTo(sub.nav, sub.subMode)}
                            className={clsx(
                              'flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold transition cursor-pointer text-start',
                              isSubActive
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-white/10'
                            )}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <SubIcon className="w-3.5 h-3.5 shrink-0 opacity-80" />
                              <span className={clsx('truncate', ur && 'font-urdu text-[14px]')}>
                                {ur ? sub.labelUr : sub.label}
                              </span>
                            </span>
                            {sub.shortcut && (
                              <kbd dir="ltr" className="text-[9px] px-1 rounded bg-slate-200/70 dark:bg-white/10 text-slate-500 font-mono">
                                {sub.shortcut}
                              </kbd>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </aside>

        {/* Main Screen Outlet */}
        <main
          className={clsx(
            'flex-1 overflow-hidden flex flex-col min-h-0',
            isCinematic ? 'bg-transparent' : 'bg-[#EEF2FA] dark:bg-slate-950'
          )}
        >
          {children}
        </main>
      </div>

      {/* ═══ GLOBAL SEARCH SPOTLIGHT ════════════════════════════════════════ */}
      <Spotlight
        open={spotlightOpen}
        onClose={() => setSpotlightOpen(false)}
        actions={spotlightActions}
      />

      {/* ═══ SYNC LOG VIEWER MODAL ══════════════════════════════════════════ */}
      {isSyncModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl max-w-xl w-full overflow-hidden border border-slate-200 dark:border-slate-700">
            <div className="bg-slate-900 px-5 py-3.5 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cloud className="w-5 h-5 text-blue-400" />
                <h3 className="text-base font-bold">{ur ? 'سنک اور زیر التوا ریکارڈز کی حالت' : 'Sync Engine & Outbox Status'}</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSyncModalOpen(false)}
                className="p-1 hover:bg-white/20 rounded-full transition cursor-pointer"
                aria-label={ur ? 'سنک کی ونڈو بند کریں' : 'Close sync modal'}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg">
                  <span className="text-xs font-bold text-slate-500 uppercase">{ur ? 'رابطے کی حالت' : 'Connectivity'}</span>
                  <div className="text-sm font-bold text-slate-900 dark:text-white mt-1 flex items-center gap-1.5">
                    <span className={`w-2.5 h-2.5 rounded-full ${onlineState ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                    {connectivityLabel}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg">
                  <span className="text-xs font-bold text-slate-500 uppercase">{ur ? 'زیر التوا' : 'Pending'}</span>
                  <div className="text-sm font-bold text-amber-700 dark:text-amber-400 mt-1 font-mono">
                    {ur ? `${syncStatus.pendingOutboxCount} قطار میں` : `${syncStatus.pendingOutboxCount} queued`}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg">
                  <span className="text-xs font-bold text-slate-500 uppercase">{ur ? 'فراہم کنندہ' : 'Provider'}</span>
                  <div className="text-sm font-bold text-blue-700 dark:text-blue-400 mt-1 uppercase font-mono">
                    {!syncStatus.provider || syncStatus.provider === 'local' ? (ur ? 'مقامی' : 'local') : <bdi>{syncStatus.provider}</bdi>}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">{ur ? 'سنک کی حالیہ سرگرمیاں' : 'Recent Sync Events'}</h4>
                  <button
                    type="button"
                    onClick={triggerManualSync}
                    disabled={isSyncing}
                    className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                    <span>{ur ? 'ابھی سنک کریں' : 'Sync Now'}</span>
                  </button>
                </div>

                <div className="bg-slate-900 text-slate-200 rounded-lg p-3 font-mono text-xs max-h-52 overflow-y-auto space-y-1.5">
                  {syncLogs.length === 0 ? (
                    <div className="text-slate-400 text-center py-4">{ur ? 'مقامی اسٹور کا ڈیٹا ہم وقت ہے۔' : 'Local store is synchronized.'}</div>
                  ) : (
                    syncLogs.map((log: any) => (
                      <div key={log.id} className="flex items-center justify-between border-b border-slate-800 pb-1">
                        <div>
                          <span className={`font-bold ${log.status === 'success' ? 'text-emerald-400' : 'text-red-400'}`}>
                            <bdi dir="ltr">[{log.sync_type.toUpperCase()}]</bdi>
                          </span>{' '}
                          <span title={log.status === 'success' ? undefined : log.message}>
                            {log.status === 'success'
                              ? (ur ? `${log.items_count} ریکارڈز ہم وقت ہو گئے` : `Synced ${log.items_count} records`)
                              : (ur ? 'سنک مکمل نہیں ہوا' : log.message)}
                          </span>
                        </div>
                        <span dir="ltr" className="text-slate-400">
                          {log.completed_at ? new Date(log.completed_at).toLocaleTimeString() : '—'}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsSyncModalOpen(false)}
                  className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-slate-800 transition cursor-pointer"
                >
                  {t('close')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
