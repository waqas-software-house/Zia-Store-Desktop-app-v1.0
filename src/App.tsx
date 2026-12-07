// src/App.tsx — Root with Splash → Login → Shell flow
import React, { useState, useEffect, useCallback } from 'react';
import { ShoppingCart, History } from 'lucide-react';
import { AppShell } from './components/layout/AppShell';
import { SplashScreen } from './shared/ui/SplashScreen';
import { LoginScreen, type UserTile } from './features/auth/LoginScreen';
import { PosScreen } from './features/pos/PosScreen';
import { StockScreen } from './features/stock/StockScreen';
import { SalesScreen } from './features/sales/SalesScreen';
import { PurchaseScreen } from './features/purchase/PurchaseScreen';
import { AccountsScreen } from './features/accounts/AccountsScreen';
import { CashScreen } from './features/cash/CashScreen';
import { RegisterScreen } from './features/register/RegisterScreen';
import { StaffScreen } from './features/staff/StaffScreen';
import { ContactScreen } from './features/contact/ContactScreen';
import { ReportsScreen } from './features/reports/ReportsScreen';
import { WhatsAppScreen } from './features/whatsapp/WhatsAppScreen';
import { PrintManagerScreen } from './features/print/PrintManagerScreen';
import { SettingsScreen } from './features/settings/SettingsScreen';
import { CustomersScreen } from './features/customers/CustomersScreen';
import { SuppliersScreen } from './features/suppliers/SuppliersScreen';
import { AndroidScannerScreen } from './features/scanners/AndroidScannerScreen';
import { BarcodeStudioScreen } from './features/barcodes/BarcodeStudioScreen';
import { DailyRatesScreen } from './features/rates/DailyRatesScreen';
import { DashboardScreen } from './features/dashboard/DashboardScreen';
import { MartManagementScreen } from './features/mart/MartManagementScreen';
import { InvoicesScreen } from './features/invoices/InvoicesScreen';
import { ToastProvider, useToast } from './shared/ui/Toast';
import { ErrorBoundary } from './shared/ui/ErrorBoundary';
import { useKeyboardShortcuts } from './shared/hooks/useKeyboardShortcuts';
import { usePosStore } from './features/pos/posStore';
import { useUiStore } from './shared/stores/uiStore';
import { appApi } from './shared/api';
import type { AppNotification } from './shared/ui/NotificationBell';
import { loadBootUsers, type BootUser } from './shared/lib/bootstrap';

// ─── Splash + boot sequence ──────────────────────────────────────────────────
const useBoot = () => {
  const [users, setUsers] = useState<BootUser[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    setError('');
    setProgress(0);
    loadBootUsers(() => appApi.auth.getLoginUsers())
      .then((actualUsers) => {
        if (cancelled) return;
        setUsers(actualUsers);
        setProgress(45);
        timers.push(setTimeout(() => { if (!cancelled) setProgress(80); }, 280));
        timers.push(setTimeout(() => { if (!cancelled) setProgress(100); }, 620));
        timers.push(setTimeout(() => { if (!cancelled) setReady(true); }, 1050));
      })
      .catch((cause) => { if (!cancelled) setError(cause instanceof Error ? cause.message : 'Unable to start the store'); });
    return () => { cancelled = true; timers.forEach(clearTimeout); };
  }, [attempt]);

  return { ready, progress, users, error, retry: () => setAttempt(a => a + 1) };
};

// ─── Main app content (post-login) ───────────────────────────────────────────
const AppContent: React.FC<{ users: UserTile[] }> = ({ users }) => {
  const [activeNav, setActiveNav] = useState('dashboard');
  const [activeRail, setActiveRail] = useState('dashboard');
  const [salesViewMode, setSalesViewMode] = useState<'pos' | 'history'>('pos');
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const { theme, density, language, isLocked, lock, unlock, setTheme, setDensity, setLanguage, applyTokens } = useUiStore();

  useEffect(() => {
    applyTokens();
  }, [theme, density, language, applyTokens]);
  const { newInvoice, holdInvoice, clearCart, undoLastChange } = usePosStore();
  const { showToast } = useToast();

  // A persisted renderer object is not proof of a valid session. Reauthenticate on launch.
  const [currentUser, setCurrentUser] = useState<{ id: number; name: string; roleName: string; token?: string } | null>(null);

  useKeyboardShortcuts({
    onNewInvoice: () => newInvoice(),
    onHoldInvoice: () => holdInvoice(),
  });

  const handleMarkRead = useCallback((id: number) => {
    setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, isRead: true } : n));
  }, []);

  const handleMarkAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }, []);

  const handleLogin = useCallback(async (userId: number, pin: string) => {
    const res = await appApi.auth.loginPin(pin, userId);
    if (res.success && res.session) {
      const userObj = {
        id: res.session.userId || userId,
        name: res.session.name,
        roleName: res.session.roleName,
        token: res.session.token,
      };
      setCurrentUser(userObj);
      localStorage.setItem('zia_current_user', JSON.stringify(userObj));
      unlock();
      return { success: true };
    }
    return { success: false, error: res.error || 'Incorrect PIN' };
  }, [unlock]);

  const handlePasswordLogin = useCallback(async (username: string, password: string) => {
    const res = await appApi.auth.loginPassword(username, password);
    if (res.success && res.session) {
      const userObj = {
        id: res.session.userId,
        name: res.session.name,
        roleName: res.session.roleName,
        token: res.session.token,
      };
      setCurrentUser(userObj);
      localStorage.setItem('zia_current_user', JSON.stringify(userObj));
      unlock();
      return { success: true };
    }
    return { success: false, error: res.error || 'Invalid credentials' };
  }, [unlock]);

  const handleLogout = useCallback(async () => {
    if (currentUser?.token) {
      try {
        await appApi.auth.logout(currentUser.token);
      } catch {}
    }
    setCurrentUser(null);
    localStorage.removeItem('zia_current_user');
    lock();
  }, [currentUser, lock]);

  // Sync live UI/Auth state to Native Electron Desktop Menu Bar (i18n, radio checks, RBAC)
  useEffect(() => {
    const menuApi = (window as any).api?.menu;
    if (!menuApi?.syncState) return;
    menuApi
      .syncState({
        theme,
        density,
        language,
        roleName: currentUser?.roleName || '',
        isAuthenticated: Boolean(currentUser),
        isLocked,
      })
      .catch(() => {});
  }, [theme, density, language, currentUser, isLocked]);

  // Handle Native Electron Desktop Menu Bar actions
  useEffect(() => {
    const menuApi = (window as any).api?.menu;
    if (!menuApi?.onAction) return;

    const triggerKey = (key: string, ctrlKey = false) => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key, ctrlKey, bubbles: true }));
    };

    const unsubscribe = menuApi.onAction(async (payload: any) => {
      if (!payload || !payload.type) return;

      if (payload.type === 'navigate') {
        setActiveNav(payload.nav);
        setActiveRail(payload.nav);
        if (payload.nav === 'sales') {
          setSalesViewMode(payload.subMode || 'pos');
        }
      } else if (payload.type === 'ui-theme') {
        setTheme(payload.theme);
        showToast(`Theme switched to ${payload.theme}`, 'info');
      } else if (payload.type === 'ui-density') {
        setDensity(payload.density);
        showToast(`Density set to ${payload.density}`, 'info');
      } else if (payload.type === 'ui-language') {
        setLanguage(payload.language);
        showToast(payload.language === 'ur' ? 'زبان اردو منتخب ہو گئی' : 'Language switched to English', 'info');
      } else if (payload.type === 'pos-action') {
        setActiveNav('sales');
        setActiveRail('sales');
        setSalesViewMode('pos');
        switch (payload.action) {
          case 'new-invoice':
            newInvoice();
            showToast('New invoice started', 'info');
            break;
          case 'hold-invoice':
            holdInvoice();
            showToast('Current bill parked', 'info');
            break;
          case 'clear-cart':
            clearCart();
            showToast('Active cart cleared (Ctrl+Z to undo)', 'info');
            break;
          case 'undo':
            if (undoLastChange()) showToast('Undid last cart change', 'info');
            break;
          case 'return-sale':
            setTimeout(() => triggerKey('F2'), 50);
            break;
          case 'search-products':
            setTimeout(() => triggerKey('F3'), 50);
            break;
          case 'toggle-tier':
            setTimeout(() => triggerKey('F4'), 50);
            break;
          case 'print-receipt':
            setTimeout(() => triggerKey('F7'), 50);
            break;
          case 'discount':
            setTimeout(() => triggerKey('F9'), 50);
            break;
          case 'payment':
            setTimeout(() => triggerKey('F10'), 50);
            break;
          case 'credit-sale':
            setTimeout(() => triggerKey('F12'), 50);
            break;
        }
      } else if (payload.type === 'app-action') {
        switch (payload.action) {
          case 'command-palette':
            triggerKey('k', true);
            break;
          case 'shortcuts':
            triggerKey('?');
            break;
          case 'lock':
            lock();
            break;
          case 'logout':
            handleLogout();
            break;
          case 'backup-now': {
            try {
              const res = await appApi.backup.create();
              if (res.ok) showToast('Database backup created successfully!', 'success');
              else showToast(res.error || 'Backup failed', 'error');
            } catch {
              showToast('Backup error', 'error');
            }
            break;
          }
          case 'sync-now': {
            try {
              await appApi.sync.trigger();
              showToast('Cloud synchronization triggered', 'success');
            } catch {
              showToast('Sync trigger failed', 'error');
            }
            break;
          }
        }
      }
    });

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [
    setTheme,
    setDensity,
    setLanguage,
    newInvoice,
    holdInvoice,
    clearCart,
    undoLastChange,
    lock,
    handleLogout,
    showToast,
  ]);

  // Initial / Logged-out state: show login screen
  if (!currentUser) {
    return (
      <LoginScreen
        users={users}
        onLogin={handleLogin}
        onPasswordLogin={handlePasswordLogin}
      />
    );
  }

  // Locked screen: show login on top of shell
  if (isLocked) {
    return (
      <>
        <AppShell
          activeNav={activeNav} setActiveNav={setActiveNav}
          activeRail={activeRail} setActiveRail={setActiveRail}
          currentUser={currentUser}
          onLogout={handleLogout}
          notifications={notifications}
          onMarkNotifRead={handleMarkRead}
          onMarkAllRead={handleMarkAllRead}
        >
          <div />
        </AppShell>
        <LoginScreen
          users={users}
          isLocked
          lockedUserName={currentUser.name}
          lockedUserId={currentUser.id}
          onLogin={handleLogin}
          onPasswordLogin={handlePasswordLogin}
          onSwitchUser={() => {
            setCurrentUser(null);
            localStorage.removeItem('zia_current_user');
          }}
        />
      </>
    );
  }

  return (
    <AppShell
      activeNav={activeNav}
      setActiveNav={(nav, subMode) => {
        setActiveNav(nav);
        setActiveRail(nav);
        if (nav === 'sales') setSalesViewMode(subMode || 'pos');
      }}
      activeRail={activeRail}
      setActiveRail={(rail) => {
        setActiveRail(rail);
        setActiveNav(rail);
        if (rail === 'sales') setSalesViewMode('pos');
      }}
      currentUser={currentUser}
      onLogout={handleLogout}
      notifications={notifications}
      onMarkNotifRead={handleMarkRead}
      onMarkAllRead={handleMarkAllRead}
      registerStatus="open"
    >
      {/* Executive Live Dashboard */}
      {activeNav === 'dashboard' && (
        <DashboardScreen
          onNavigate={(nav, subMode) => {
            setActiveNav(nav);
            setActiveRail(nav);
            if (nav === 'sales') setSalesViewMode(subMode || 'pos');
          }}
        />
      )}
      {/* Sales / POS */}
      {activeNav === 'sales' && (
        <div className="flex-1 flex flex-col overflow-hidden min-h-0">
          {salesViewMode === 'pos' ? <PosScreen /> : <SalesScreen />}
        </div>
      )}
      {activeNav === 'invoices' && (
        <InvoicesScreen
          onNavigate={(nav, subMode) => {
            setActiveNav(nav);
            setActiveRail(nav);
            if (nav === 'sales') setSalesViewMode(subMode || 'pos');
          }}
        />
      )}
      {activeNav === 'mart' && (
        <MartManagementScreen
          onNavigate={(nav) => {
            setActiveNav(nav);
            setActiveRail(nav);
          }}
        />
      )}
      {activeNav === 'stock'    && <StockScreen />}
      {activeNav === 'purchase' && <PurchaseScreen />}
      {activeNav === 'accounts'  && <AccountsScreen />}
      {activeNav === 'customers' && <CustomersScreen />}
      {activeNav === 'suppliers' && <SuppliersScreen />}
      {activeNav === 'cash'      && <CashScreen />}
      {activeNav === 'register'  && <RegisterScreen />}
      {activeNav === 'staff'     && <StaffScreen />}
      {activeNav === 'contact'   && <ContactScreen />}
      {activeNav === 'rates'     && <DailyRatesScreen />}
      {activeNav === 'reports'   && <ReportsScreen />}
      {activeNav === 'barcodes'  && <BarcodeStudioScreen />}
      {activeNav === 'whatsapp'  && <WhatsAppScreen />}
      {activeNav === 'print'     && <PrintManagerScreen />}
      {activeNav === 'scanners'  && <AndroidScannerScreen />}
      {activeNav === 'settings'  && <SettingsScreen />}
    </AppShell>
  );
};

// ─── Root ────────────────────────────────────────────────────────────────────
const App: React.FC = () => {
  const { ready, progress, users, error, retry } = useBoot();

  if (error) {
    return <div className="splash-root flex flex-col items-center justify-center gap-4 text-white" role="alert">
      <p>Store startup failed: {error}</p>
      <button type="button" onClick={retry} className="rounded-lg bg-blue-600 px-4 py-2 font-bold hover:bg-blue-500">Retry connection</button>
    </div>;
  }
  if (!ready) {
    return <SplashScreen progress={progress} message={progress === 100 ? 'Store users loaded' : 'Connecting to local database…'} tagline="Smart Retail Management" />;
  }

  return (
    <ErrorBoundary>
      <ToastProvider>
        <AppContent users={users} />
      </ToastProvider>
    </ErrorBoundary>
  );
};

export default App;
