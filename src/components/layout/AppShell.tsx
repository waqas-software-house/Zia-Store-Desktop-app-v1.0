// src/components/layout/AppShell.tsx — Classic POS Shell matching reference UI
import React, { useState, useEffect, useRef, useCallback } from 'react';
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

/* ═══════════════════════════════════════════════════════════════════════════
   SPOTLIGHT (Ctrl+K command palette)
   ═══════════════════════════════════════════════════════════════════════════ */
interface SpotlightAction {
  label: string;
  labelUr?: string;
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
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  const filtered = query
    ? actions.filter(
        (a) =>
          a.label.toLowerCase().includes(query.toLowerCase()) ||
          a.labelUr?.includes(query)
      )
    : actions;

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowDown') setFocused((f) => Math.min(f + 1, filtered.length - 1));
      if (e.key === 'ArrowUp') setFocused((f) => Math.max(f - 1, 0));
      if (e.key === 'Enter') {
        filtered[focused]?.action();
        onClose();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, focused, query, filtered, onClose]);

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
          <kbd>Esc</kbd>
        </div>
        <div className="py-2 max-h-80 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="px-4 py-6 text-center text-[--color-text-faint] text-sm">{t('noData')}</div>
          ) : (
            filtered.map((a, i) => (
              <div
                key={a.label}
                className={`spotlight-result ${i === focused ? 'focused' : ''}`}
                onMouseEnter={() => setFocused(i)}
                onClick={() => {
                  a.action();
                  onClose();
                }}
              >
                {a.icon}
                <span>{language === 'ur' && a.labelUr ? a.labelUr : a.label}</span>
              </div>
            ))
          )}
        </div>
        <div className="px-4 py-2 border-t border-[--color-border] flex gap-4 text-xs text-[--color-text-faint]">
          <span><kbd>↑↓</kbd> Navigate</span>
          <span><kbd>↵</kbd> Select</span>
          <span><kbd>Esc</kbd> Close</span>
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
  const { language } = useI18n();
  const { theme, setTheme, setLanguage, lock } = useUiStore();
  const [railExpanded, setRailExpanded] = useState(false);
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

  // Ctrl+K to open spotlight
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

  // ── Top Horizontal Nav Items (Exact order & labels from reference image) ──
  const topNavItems = [
    { id: 'stock', label: 'Stock', labelUr: 'اسٹاک', icon: Store, color: 'text-blue-600' },
    { id: 'sales', label: 'Sales', labelUr: 'سیلز', icon: TrendingUp, color: 'text-rose-600' },
    { id: 'purchase', label: 'Purchase', labelUr: 'خریداری', icon: Layers, color: 'text-indigo-700' },
    { id: 'accounts', label: 'Accounts', labelUr: 'کھاتے', icon: BookOpen, color: 'text-blue-700' },
    { id: 'cash', label: 'Cash', labelUr: 'کیش', icon: Banknote, color: 'text-amber-600' },
    { id: 'register', label: 'Register', labelUr: 'رجسٹر', icon: Wallet, color: 'text-sky-600' },
    { id: 'staff', label: 'Staff', labelUr: 'اسٹاف', icon: UserCheck, color: 'text-slate-700 dark:text-slate-300' },
    { id: 'contact', label: 'Contact Us', labelUr: 'رابطہ', icon: Headphones, color: 'text-rose-700' },
  ];

  // ── Left Vertical Circular Icon Rail (Matching reference image) ───────────
  const railItems = [
    { id: 'sales', label: 'POS Terminal', labelUr: 'پی او ایس', nav: 'sales', icon: ShoppingCart, badgeBg: 'bg-[#1B254B] text-amber-400' },
    { id: 'stock', label: 'Stock & Items', labelUr: 'اسٹاک', nav: 'stock', icon: Layers, badgeBg: 'bg-[#DC2626] text-white' },
    { id: 'customers', label: 'Customers', labelUr: 'گاہک', nav: 'customers', icon: Users, badgeBg: 'bg-[#1D6CE0] text-white' },
    { id: 'suppliers', label: 'Suppliers', labelUr: 'فراہم کار', nav: 'suppliers', icon: Package, badgeBg: 'bg-[#1E40AF] text-amber-300' },
    { id: 'staff', label: 'Staff & HR', labelUr: 'اسٹاف', nav: 'staff', icon: UserCheck, badgeBg: 'bg-[#DB2777] text-white' },
    { id: 'whatsapp', label: 'WhatsApp Hub', labelUr: 'واٹس ایپ', nav: 'whatsapp', icon: MessageCircle, badgeBg: 'bg-[#22C55E] text-white' },
    { id: 'reports', label: 'Reports', labelUr: 'رپورٹس', nav: 'reports', icon: BarChart3, badgeBg: 'bg-[#E11D48] text-white' },
    { id: 'purchase', label: 'Purchases', labelUr: 'خریداری', nav: 'purchase', icon: ShoppingBag, badgeBg: 'bg-[#7C3AED] text-white' },
    { id: 'settings', label: 'Settings', labelUr: 'ترتیبات', nav: 'settings', icon: Settings, badgeBg: 'bg-[#1E3A8A] text-white' },
    { id: 'print', label: 'Print Manager', labelUr: 'پرنٹر', nav: 'print', icon: Printer, badgeBg: 'bg-[#0284C7] text-white' },
  ];

  const spotlightActions: SpotlightAction[] = [
    ...railItems.map((item) => ({
      label: item.label,
      labelUr: item.labelUr,
      icon: <item.icon className="w-4 h-4 shrink-0 text-slate-500" />,
      action: () => {
        setActiveRail(item.id);
        setActiveNav(item.nav);
      },
    })),
    {
      label: 'Lock Screen',
      labelUr: 'اسکرین لاک',
      icon: <Lock className="w-4 h-4 text-red-500" />,
      action: () => lock(),
    },
    {
      label: `Switch to ${theme === 'light' ? 'Dark' : 'Light'} mode`,
      labelUr: theme === 'light' ? 'ڈارک موڈ' : 'لائٹ موڈ',
      icon: theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />,
      action: () => setTheme(theme === 'light' ? 'dark' : 'light'),
    },
    {
      label: `Language: ${language === 'en' ? 'اردو' : 'English'}`,
      icon: <Globe className="w-4 h-4" />,
      action: () => setLanguage(language === 'en' ? 'ur' : 'en'),
    },
  ];

  return (
    <div className="relative flex h-screen w-screen flex-col bg-[#EEF2FA] dark:bg-slate-950 overflow-hidden select-none font-sans">
      {/* Crystal-clear 4K Luxury Supermarket Background (active in Cinematic theme across all pages) */}
      <CinematicBackdrop />

      {/* ═══ CUSTOM REACT VS CODE–STYLE DESKTOP MENU BAR ══════════════════ */}
      <DesktopMenuBar
        activeNav={activeNav}
        onNavigate={(nav, subMode) => {
          setActiveNav(nav, subMode);
          setActiveRail(nav);
        }}
        onOpenSpotlight={() => setSpotlightOpen(true)}
        onLogout={onLogout}
        roleName={currentUser?.roleName || 'Admin'}
      />

      {/* ═══ TOP HORIZONTAL NAVIGATION BAR (Reference Image Style) ═════════ */}
      <header className="relative z-30 h-12 bg-[#F4F6FC] dark:bg-[#0F172A] border-b border-[#D5DDF0] dark:border-slate-800 flex items-center justify-between shrink-0">
        {/* Left: Hamburger aligned with icon rail + Horizontal Menu Links */}
        <div className="flex items-center h-full min-w-0">
          <div className="w-14 h-full flex items-center justify-center border-e border-[#D5DDF0] dark:border-slate-800 shrink-0">
            <button
              type="button"
              onClick={() => setRailExpanded((v) => !v)}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#1E3A8A] dark:text-slate-200 hover:bg-[#E2E8F7] dark:hover:bg-slate-800 transition cursor-pointer"
              title={railExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
              aria-label={railExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
            >
              <Menu className="w-6 h-6" strokeWidth={2.4} />
            </button>
          </div>

          <nav aria-label="Main modules" className="flex items-center gap-1 px-2 overflow-x-auto scrollbar-none">
            {topNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveNav(item.id);
                    setActiveRail(item.id);
                  }}
                  className={clsx(
                    'flex items-center gap-2 px-3 py-1.5 rounded-md text-[13px] font-bold transition whitespace-nowrap cursor-pointer',
                    isActive
                      ? 'bg-[#DDE5FA] dark:bg-blue-950/70 text-[#0F172A] dark:text-white shadow-2xs'
                      : 'text-[#1E293B] dark:text-slate-200 hover:bg-[#E6ECFA] dark:hover:bg-slate-800'
                  )}
                >
                  <Icon className={clsx('w-5 h-5 shrink-0', item.color)} strokeWidth={2.1} />
                  <span>{language === 'ur' ? item.labelUr : item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Compact Utility Controls */}
        <div className="flex items-center gap-1.5 pe-3 shrink-0">
          <button
            type="button"
            onClick={openSyncLogs}
            className={clsx(
              'h-7 flex items-center gap-1 px-2 rounded-full text-xs font-semibold border transition cursor-pointer',
              onlineState && syncStatus.pendingOutboxCount === 0
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                : 'bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-700'
            )}
            title="Sync status & logs"
          >
            {onlineState ? <Cloud className="w-3.5 h-3.5" /> : <CloudOff className="w-3.5 h-3.5" />}
            <span className="hidden lg:inline">
              {onlineState ? 'Online' : 'Offline'}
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
              setTheme(theme === 'light' ? 'dark' : theme === 'dark' ? 'cinematic' : 'light')
            }
            className="w-8 h-8 rounded-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-[#E2E8F7] dark:hover:bg-slate-800 transition cursor-pointer"
            title={`Theme: ${theme} (Click to switch Light / Dark / Cinematic)`}
            aria-label={`Current theme ${theme}. Click to cycle theme.`}
          >
            {theme === 'cinematic' ? (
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
            title="Toggle Language (EN / اردو)"
          >
            {language === 'en' ? 'اردو' : 'EN'}
          </button>

          <div
            className="w-7 h-7 rounded-full bg-[#1D6CE0] text-white font-bold flex items-center justify-center text-xs"
            title={currentUser?.name || 'Zia Admin'}
          >
            {(currentUser?.name || 'Z').charAt(0).toUpperCase()}
          </div>
        </div>
      </header>

      {/* ═══ BODY: LEFT CIRCULAR ICON RAIL + MAIN SCREEN ═══════════════════ */}
      <div className="flex flex-1 overflow-hidden relative z-10 min-h-0">
        <aside
          aria-label="Quick navigation"
          className={clsx(
            'bg-[#F8FAFE] dark:bg-[#0F172A] border-e border-[#D5DDF0] dark:border-slate-800 flex flex-col py-3 transition-all duration-200 shrink-0 z-20 select-none overflow-y-auto scrollbar-none',
            railExpanded ? 'w-48 px-2' : 'w-14 items-center'
          )}
        >
          <div className="flex flex-col gap-2.5 w-full items-center">
            {railItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.nav || activeRail === item.id;
              const label = language === 'ur' ? item.labelUr : item.label;

              return (
                <button
                  key={item.id}
                  type="button"
                  id={`rail-${item.id}`}
                  onClick={() => {
                    setActiveRail(item.id);
                    setActiveNav(item.nav);
                  }}
                  title={label}
                  aria-label={label}
                  className={clsx(
                    'group relative flex items-center transition cursor-pointer',
                    railExpanded
                      ? clsx(
                          'w-full gap-2.5 px-2 py-1.5 rounded-lg text-xs font-bold text-left',
                          isActive
                            ? 'bg-[#DDE5FA] dark:bg-blue-950/70 text-[#0F172A] dark:text-white'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-[#E8EEFA] dark:hover:bg-slate-800'
                        )
                      : clsx(
                          'justify-center w-10 h-10 rounded-full',
                          isActive ? 'ring-2 ring-[#1D6CE0] ring-offset-2 dark:ring-offset-slate-900' : 'hover:scale-105'
                        )
                  )}
                >
                  <span
                    className={clsx(
                      'w-9 h-9 rounded-full flex items-center justify-center shadow-xs shrink-0',
                      item.badgeBg
                    )}
                  >
                    <Icon className="w-4.5 h-4.5" strokeWidth={2.2} />
                  </span>
                  {railExpanded && <span className="truncate">{label}</span>}
                  {!railExpanded && (
                    <span className="absolute left-full ms-2.5 hidden group-hover:flex items-center px-2.5 py-1 bg-slate-900 text-white text-xs font-semibold rounded-md shadow-lg whitespace-nowrap z-50 pointer-events-none">
                      {label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Screen Outlet */}
        <main className="flex-1 overflow-hidden flex flex-col bg-[#EEF2FA] dark:bg-slate-950 min-h-0">
          {children}
        </main>
      </div>

      {/* ═══ SPOTLIGHT ══════════════════════════════════════════════════════ */}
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
                <h3 className="text-base font-bold">Sync Engine &amp; Outbox Status</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSyncModalOpen(false)}
                className="p-1 hover:bg-white/20 rounded-full transition cursor-pointer"
                aria-label="Close sync modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg">
                  <span className="text-xs font-bold text-slate-500 uppercase">Connectivity</span>
                  <div className="text-sm font-bold text-slate-900 dark:text-white mt-1 flex items-center gap-1.5">
                    <span className={`w-2.5 h-2.5 rounded-full ${onlineState ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                    {onlineState ? 'Online' : 'Offline'}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg">
                  <span className="text-xs font-bold text-slate-500 uppercase">Pending</span>
                  <div className="text-sm font-bold text-amber-700 dark:text-amber-400 mt-1 font-mono">
                    {syncStatus.pendingOutboxCount} queued
                  </div>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg">
                  <span className="text-xs font-bold text-slate-500 uppercase">Provider</span>
                  <div className="text-sm font-bold text-blue-700 dark:text-blue-400 mt-1 uppercase font-mono">
                    {syncStatus.provider || 'local'}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">Recent Sync Events</h4>
                  <button
                    type="button"
                    onClick={triggerManualSync}
                    disabled={isSyncing}
                    className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                    <span>Sync Now</span>
                  </button>
                </div>

                <div className="bg-slate-900 text-slate-200 rounded-lg p-3 font-mono text-xs max-h-52 overflow-y-auto space-y-1.5">
                  {syncLogs.length === 0 ? (
                    <div className="text-slate-400 text-center py-4">Local store is synchronized.</div>
                  ) : (
                    syncLogs.map((log: any) => (
                      <div key={log.id} className="flex items-center justify-between border-b border-slate-800 pb-1">
                        <div>
                          <span className={`font-bold ${log.status === 'success' ? 'text-emerald-400' : 'text-red-400'}`}>
                            [{log.sync_type.toUpperCase()}]
                          </span>{' '}
                          <span>{log.status === 'success' ? `Synced ${log.items_count} records` : log.message}</span>
                        </div>
                        <span className="text-slate-400">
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
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
