// src/features/auth/LoginScreen.tsx — Ultra-Premium High-Contrast POS Terminal Authentication Screen
import React, { useState, useEffect, useCallback } from 'react';
import {
  User2, LogIn, Globe, Sun, Moon, AlertCircle, Lock,
  ShieldCheck, Briefcase, ShoppingBag, Delete, Sparkles,
  Clock, CheckCircle2, ChevronRight, Eye, EyeOff,
  Laptop, KeyRound, Terminal, RotateCcw, ArrowRight
} from 'lucide-react';
import { useI18n } from '../../shared/hooks/useI18n';
import { useUiStore } from '../../shared/stores/uiStore';
import { StoreLogo } from '../../shared/ui/StoreLogo';
import { CinematicBackdrop } from '../../shared/ui/CinematicBackdrop';
import { soundPack } from '../../shared/lib/soundPack';

export interface UserTile {
  id: number;
  name: string;
  roleName: string;
  photoPath?: string;
  username?: string;
}

interface LoginScreenProps {
  users: UserTile[];
  onLogin: (userId: number, pin: string) => Promise<{ success: boolean; error?: string }>;
  onPasswordLogin?: (username: string, password: string) => Promise<{ success: boolean; error?: string }>;
  isLocked?: boolean;
  lockedUserName?: string;
  lockedUserId?: number;
  onSwitchUser?: () => void;
}

const DEMO_PINS: Record<number, string> = {
  1: '1234', // Admin
  2: '2233', // Manager
  3: '5566', // Cashier
};

export const LoginScreen: React.FC<LoginScreenProps> = ({
  users,
  onLogin,
  onPasswordLogin,
  isLocked,
  lockedUserName,
  lockedUserId,
  onSwitchUser,
}) => {
  const { t, language } = useI18n();
  const { theme, setTheme, setLanguage } = useUiStore();
  const label = (english: string, urdu: string) => language === 'ur'
    ? <span lang="ur" dir="rtl" className="font-urdu">{urdu}</span>
    : english;

  const [selectedUser, setSelectedUser] = useState<UserTile | null>(() => {
    if (lockedUserId) {
      const m = users.find((u) => u.id === lockedUserId);
      if (m) return m;
    }
    return users[0] ?? null;
  });

  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [authMode, setAuthMode] = useState<'pin' | 'password'>('pin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [shake, setShake] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [activeKey, setActiveKey] = useState<string | null>(null);

  // Live Clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Sync selected user with users list & lock state
  useEffect(() => {
    if (isLocked && lockedUserId) {
      const match = users.find((u) => u.id === lockedUserId);
      if (match) {
        setSelectedUser(match);
        return;
      }
    }
    if (isLocked && lockedUserName) {
      const match = users.find((u) => u.name.toLowerCase() === lockedUserName.toLowerCase());
      if (match) {
        setSelectedUser(match);
        return;
      }
    }
    if (!selectedUser && users.length > 0) {
      setSelectedUser(users[0]);
    } else if (selectedUser && !users.some((u) => u.id === selectedUser.id) && users.length > 0) {
      setSelectedUser(users[0]);
    }
  }, [users, isLocked, lockedUserId, lockedUserName, selectedUser]);

  // Execute PIN submission for a specific user ID
  const executePinLoginForUser = useCallback(
    async (userIdToLogin: number, pinToTest: string) => {
      if (!userIdToLogin || !pinToTest) return;
      setLoading(true);
      setError('');
      try {
        const result = await onLogin(userIdToLogin, pinToTest);
        if (!result.success) {
          soundPack.playError();
          setError(result.error ?? 'Incorrect PIN. Please try again.');
          setPin('');
          setShake(true);
          setTimeout(() => setShake(false), 500);
        } else {
          soundPack.playScanSuccess();
        }
      } catch (err: any) {
        soundPack.playError();
        setError(err?.message || 'Authentication error');
        setPin('');
        setShake(true);
        setTimeout(() => setShake(false), 500);
      } finally {
        setLoading(false);
      }
    },
    [onLogin]
  );

  const handleDigitPress = (digit: string) => {
    if (loading) return;
    soundPack.playClick();
    setError('');
    setActiveKey(digit);
    setTimeout(() => setActiveKey(null), 150);

    const newPin = (pin + digit).slice(0, 6);
    setPin(newPin);

    // Auto-login when 4 digits entered for selected user
    if (newPin.length === 4 && selectedUser) {
      executePinLoginForUser(selectedUser.id, newPin);
    }
  };

  const handleBackspace = () => {
    soundPack.playClick();
    setError('');
    setActiveKey('back');
    setTimeout(() => setActiveKey(null), 150);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    soundPack.playClick();
    setError('');
    setActiveKey('clear');
    setTimeout(() => setActiveKey(null), 150);
    setPin('');
  };

  const handleManualSubmit = () => {
    if (selectedUser && pin.length >= 4) {
      executePinLoginForUser(selectedUser.id, pin);
    }
  };

  // Keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (authMode !== 'pin') return;
      if (e.key >= '0' && e.key <= '9') {
        handleDigitPress(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Escape' || e.key === 'Delete') {
        handleClear();
      } else if (e.key === 'Enter') {
        handleManualSubmit();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [authMode, pin, selectedUser, executePinLoginForUser]);

  // Password Submit
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onPasswordLogin || !username.trim() || !password) return;
    setLoading(true);
    setError('');
    try {
      const result = await onPasswordLogin(username.trim(), password);
      if (!result.success) {
        soundPack.playError();
        setError(result.error ?? 'Invalid username or password');
        setPassword('');
        setShake(true);
        setTimeout(() => setShake(false), 500);
      } else {
        soundPack.playScanSuccess();
      }
    } catch (err: any) {
      soundPack.playError();
      setError(err?.message || 'Authentication error');
      setPassword('');
      setShake(true);
      setTimeout(() => setShake(false), 500);
    } finally {
      setLoading(false);
    }
  };

  // Quick switch & 1-tap test credential helper
  const handleQuickDemoSelect = (u: UserTile) => {
    soundPack.playClick();
    setSelectedUser(u);
    setError('');
    const demoPin = DEMO_PINS[u.id] || '1234';
    setPin(demoPin);
    executePinLoginForUser(u.id, demoPin);
  };

  const roleBadgeStyle = (role: string) => {
    const r = role.toLowerCase();
    if (r.includes('admin')) {
      return {
        bg: 'from-indigo-600 to-purple-600',
        text: 'text-indigo-200',
        border: 'border-indigo-400/50',
        icon: ShieldCheck,
      };
    }
    if (r.includes('manager')) {
      return {
        bg: 'from-amber-600 to-orange-600',
        text: 'text-amber-200',
        border: 'border-amber-400/50',
        icon: Briefcase,
      };
    }
    return {
      bg: 'from-emerald-600 to-teal-600',
      text: 'text-emerald-200',
      border: 'border-emerald-400/50',
      icon: ShoppingBag,
    };
  };

  const keypadData = [
    { num: '1', sub: '' },
    { num: '2', sub: 'ABC' },
    { num: '3', sub: 'DEF' },
    { num: '4', sub: 'GHI' },
    { num: '5', sub: 'JKL' },
    { num: '6', sub: 'MNO' },
    { num: '7', sub: 'PQRS' },
    { num: '8', sub: 'TUV' },
    { num: '9', sub: 'WXYZ' },
  ];

  return (
    <div className="fixed inset-0 z-[9998] flex flex-col justify-between overflow-x-hidden overflow-y-auto bg-[#050914] text-slate-100 font-sans">
      {/* ── Crystal-Clear 4K Luxury Supermarket Showroom Background ─────────── */}
      <CinematicBackdrop alwaysShow />

      {/* ── Top Executive Header Bar ────────────────────────────────────────── */}
      <header className="relative z-10 px-8 py-4 flex items-center justify-between border-b border-white/10 bg-slate-950/65 backdrop-blur-xl shrink-0">
        <div className="flex items-center gap-3.5">
          <StoreLogo size="md" glow pulse />
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-base font-extrabold tracking-tight text-white m-0">
                ZIA STORE MALAKAND
              </h1>
              <span lang="ur" dir="rtl" className="font-urdu text-sm font-bold text-emerald-300">
                ضیاء اسٹور مالاکنڈ
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 flex items-center gap-1.5 shadow-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                {language === 'ur' ? <span lang="ur" dir="rtl" className="font-urdu">ٹرمینل <bdi dir="ltr" className="font-mono">01</bdi> فعال</span> : 'Terminal 01 Online'}
              </span>
            </div>
            <p className="text-xs text-slate-300 font-medium mt-0.5">
              {label('Enterprise Retail & Wholesale Management System', 'ریٹیل اور ہول سیل مینجمنٹ سسٹم')}
            </p>
          </div>
        </div>

        {/* Center Live Date & Time Widget */}
        <div className="hidden md:flex items-center gap-3 px-4 py-2 rounded-xl bg-slate-900/75 border border-white/15 backdrop-blur-xl shadow-sm">
          <Clock className="w-4 h-4 text-emerald-400" />
          <div className="text-xs font-semibold text-slate-200">
            {currentTime.toLocaleDateString(undefined, {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </div>
          <div className="w-px h-3.5 bg-slate-700" />
          <div dir="ltr" className="text-sm font-black font-mono text-emerald-400">
            {currentTime.toLocaleTimeString()}
          </div>
        </div>

        {/* Right Controls: Language & 3-Way Theme (Light / Dark / Cinematic) */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-white/15 text-xs font-bold text-slate-100 hover:text-white transition shadow-sm cursor-pointer"
            onClick={() => setLanguage(language === 'en' ? 'ur' : 'en')}
          >
            <Globe className="w-3.5 h-3.5 text-blue-400" />
            <span>{language === 'en' ? 'اردو' : 'English'}</span>
          </button>
          <button
            type="button"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-white/15 text-xs font-bold text-slate-100 hover:text-white transition shadow-sm cursor-pointer"
            onClick={() =>
              setTheme(theme === 'light' ? 'dark' : theme === 'dark' ? 'cinematic' : 'light')
            }
            title={`Theme: ${theme} (Click to switch)`}
          >
            {theme === 'cinematic' ? (
              <Sparkles className="w-4 h-4 text-cyan-400" />
            ) : theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-blue-400" />
            )}
            <span className="capitalize hidden sm:inline">{theme}</span>
          </button>
        </div>
      </header>

      {/* ── Main Center Authentication Experience ────────────────────────── */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-6 min-h-fit">
        <div className="w-full max-w-4xl flex flex-col md:flex-row items-stretch gap-6">
          {/* ── LEFT PANEL: Staff User Tiles & Terminal Status ────────────── */}
          {!isLocked ? (
            <div className="w-full md:w-80 flex flex-col justify-between bg-slate-900/90 border border-slate-800 rounded-3xl p-6 backdrop-blur-xl shadow-2xl shadow-black/60">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                    <User2 className="w-4 h-4 text-emerald-400" />
                    {label('Select Cashier / Staff', 'کیشئر یا عملہ منتخب کریں')}
                  </h2>
                  <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-md font-mono">
                    <bdi dir="ltr">{users.length}</bdi> {label('Active', 'فعال')}
                  </span>
                </div>

                {/* User Cards List */}
                <div className="flex flex-col gap-2.5">
                  {users.map((u) => {
                    const isSelected = selectedUser?.id === u.id;
                    const roleStyle = roleBadgeStyle(u.roleName);
                    const RoleIcon = roleStyle.icon;

                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => {
                          soundPack.playClick();
                          setSelectedUser(u);
                          setPin('');
                          setError('');
                        }}
                        className={`group relative text-left p-3.5 rounded-2xl border transition-all duration-200 flex items-center gap-3.5 cursor-pointer ${
                          isSelected
                            ? 'bg-slate-800 border-emerald-500 shadow-lg shadow-emerald-500/20 ring-2 ring-emerald-500/30'
                            : 'bg-slate-950/60 border-slate-800 hover:bg-slate-800/60 hover:border-slate-700'
                        }`}
                      >
                        {/* Selected Indicator Bar */}
                        {isSelected && (
                          <div className="absolute left-0 top-3 bottom-3 w-1.5 rounded-r bg-emerald-400 shadow-md shadow-emerald-400/50" />
                        )}

                        {/* Avatar / Photo */}
                        <div className="relative shrink-0">
                          {u.photoPath ? (
                            <img
                              src={u.photoPath}
                              alt={u.name}
                              className="w-11 h-11 rounded-xl object-cover border border-slate-600 shadow-md"
                            />
                          ) : (
                            <div
                              className={`w-11 h-11 rounded-xl flex items-center justify-center font-black text-sm text-white shadow-md bg-gradient-to-tr ${roleStyle.bg}`}
                            >
                              {u.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          {isSelected && (
                            <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-slate-900 flex items-center justify-center shadow-xs">
                              <CheckCircle2 className="w-3 h-3 text-white" />
                            </div>
                          )}
                        </div>

                        {/* Details */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span
                              className={`text-sm font-black truncate ${
                                isSelected ? 'text-white' : 'text-slate-200 group-hover:text-white'
                              }`}
                            >
                              {u.name}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span
                              className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-900/80 border ${roleStyle.border} ${roleStyle.text} flex items-center gap-1`}
                            >
                              <RoleIcon className="w-2.5 h-2.5" />
                              {language === 'ur' && /^(admin|manager|cashier)$/i.test(u.roleName)
                                ? label(u.roleName, ({ admin: 'انتظامیہ', manager: 'منیجر', cashier: 'کیشئر' } as Record<string, string>)[u.roleName.toLowerCase()])
                                : u.roleName}
                            </span>
                          </div>
                        </div>

                        <ChevronRight
                          className={`w-4 h-4 shrink-0 transition-transform ${
                            isSelected
                              ? 'text-emerald-400 translate-x-0.5'
                              : 'text-slate-500 group-hover:text-slate-300'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Station Info Box */}
              <div className="mt-4 pt-4 border-t border-slate-800 flex flex-col gap-2">
                <div className="text-[11px] font-bold text-slate-400 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5 text-indigo-400" />
                    {label('Station Mode', 'اسٹیشن موڈ')}
                  </span>
                  <span className="text-white font-mono font-bold">Counter 01</span>
                </div>
                <div className="text-[11px] font-bold text-slate-400 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Laptop className="w-3.5 h-3.5 text-emerald-400" />
                    {label('Database Sync', 'ڈیٹابیس ہم آہنگی')}
                  </span>
                  <span className="text-emerald-400 font-bold">{label('Encrypted Local', 'مقامی محفوظ ڈیٹا')}</span>
                </div>
              </div>
            </div>
          ) : (
            /* ── LOCKED SCREEN BANNER ───────────────────────────────────── */
            <div className="w-full md:w-80 flex flex-col justify-between bg-slate-900/90 border border-amber-500/40 rounded-3xl p-6 backdrop-blur-xl shadow-2xl shadow-black/60">
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-600 to-orange-500 flex items-center justify-center text-white shadow-xl shadow-amber-500/30 mb-4 border border-amber-400/50">
                  <Lock className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-black text-white">{label('Terminal Locked', 'ٹرمینل مقفل ہے')}</h3>
                <p className="text-xs text-amber-200 mt-1 max-w-[200px]">
                  {label('Session active. Enter security PIN to resume checkout.', 'سیشن جاری ہے۔ چیک آؤٹ دوبارہ شروع کرنے کے لیے سیکیورٹی پن درج کریں۔')}
                </p>

                {/* Locked Cashier Tile */}
                <div className="w-full mt-6 p-4 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center font-black text-sm text-white shadow-sm">
                    {lockedUserName?.slice(0, 2).toUpperCase() || 'POS'}
                  </div>
                  <div className="text-left flex-1 min-w-0">
                    <div className="text-sm font-black text-white truncate">
                      {lockedUserName || label('Active Cashier', 'فعال کیشئر')}
                    </div>
                    <div className="text-[11px] text-emerald-400 font-bold">{label('Session in progress', 'سیشن جاری ہے')}</div>
                  </div>
                </div>
              </div>

              {onSwitchUser && (
                <button
                  type="button"
                  onClick={onSwitchUser}
                  className="w-full mt-4 py-2.5 px-4 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 hover:text-white transition flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {label('Switch Cashier Account', 'کیشئر اکاؤنٹ تبدیل کریں')}
                </button>
              )}
            </div>
          )}

          {/* ── RIGHT PANEL: Security Authenticator (PIN Pad / Password) ── */}
          <div
            className={`flex-1 flex flex-col bg-slate-900/95 border border-slate-800 rounded-3xl p-7 backdrop-blur-2xl shadow-2xl shadow-black/70 transition-all ${
              shake ? 'animate-shake' : ''
            }`}
          >
            {/* Header Tabs: Quick PIN vs Username & Password */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('pin');
                    setError('');
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer ${
                    authMode === 'pin'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 shadow-xs'
                      : 'text-slate-400 hover:text-white bg-slate-800/40 border border-slate-800'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
                  {label('Quick PIN', 'فوری پن')}
                </button>
                {!isLocked && onPasswordLogin && (
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('password');
                      setError('');
                    }}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer ${
                      authMode === 'password'
                        ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/50 shadow-xs'
                        : 'text-slate-400 hover:text-white bg-slate-800/40 border border-slate-800'
                    }`}
                  >
                    <LogIn className="w-3.5 h-3.5 text-indigo-400" />
                    {label('Username & Password', 'صارف نام اور پاس ورڈ')}
                  </button>
                )}
              </div>

              {/* Selected User Header Chip */}
              {selectedUser && (
                <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-slate-800/90 border border-slate-700 shadow-xs">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs font-bold text-white">{selectedUser.name}</span>
                </div>
              )}
            </div>

            {/* Error Banner */}
            {error && (
              <div className="mt-4 p-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs font-bold flex items-center gap-2 animate-fadeIn shadow-xs">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            {/* ── Mode 1: Tactical Security PIN Pad ──────────────────────── */}
            {authMode === 'pin' ? (
              <div className="flex-1 flex flex-col justify-between pt-3">
                {/* PIN Masked Dots Display */}
                <div className="flex flex-col items-center justify-center py-1">
                  <div className="text-[11px] font-black uppercase tracking-wider text-slate-300 mb-2">
                    {label('Enter Security PIN', 'سیکیورٹی پن درج کریں')}
                  </div>

                  {/* 4 Animated Security Dot Indicators */}
                  <div className="flex items-center gap-3.5 py-2">
                    {[0, 1, 2, 3].map((idx) => {
                      const isFilled = pin.length > idx;
                      return (
                        <div
                          key={idx}
                          className={`w-4 h-4 rounded-full transition-all duration-200 ${
                            isFilled
                              ? 'bg-emerald-400 scale-125 shadow-lg shadow-emerald-400/80 ring-4 ring-emerald-500/40'
                              : 'bg-slate-800 border-2 border-slate-600'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Tactile ATM-Grade Numpad Grid (Bright, High-Contrast Buttons) */}
                <div className="grid grid-cols-3 gap-2.5 max-w-xs mx-auto w-full py-2">
                  {keypadData.map((item) => {
                    const isPressed = activeKey === item.num;
                    return (
                      <button
                        key={item.num}
                        type="button"
                        disabled={loading}
                        onClick={() => handleDigitPress(item.num)}
                        className={`h-13 rounded-2xl border transition-all duration-150 flex flex-col items-center justify-center text-white cursor-pointer select-none shadow-sm ${
                          isPressed
                            ? 'bg-emerald-600 border-emerald-400 scale-95 shadow-md shadow-emerald-600/40 text-white'
                            : 'bg-slate-800 hover:bg-slate-700 active:bg-emerald-600 border-slate-700/80 hover:border-slate-500'
                        } disabled:opacity-50`}
                      >
                        <span className="text-xl font-black leading-tight text-white drop-shadow-xs">{item.num}</span>
                        {item.sub && (
                          <span className="text-[9px] font-bold text-slate-300 tracking-wider">
                            {item.sub}
                          </span>
                        )}
                      </button>
                    );
                  })}

                  {/* Bottom Row: Clear (C), 0, Backspace */}
                  <button
                    type="button"
                    disabled={loading || pin.length === 0}
                    onClick={handleClear}
                    className="h-13 rounded-2xl bg-slate-800 hover:bg-rose-950/40 active:scale-95 border border-slate-700/80 hover:border-rose-500/50 text-xs font-black text-rose-400 hover:text-rose-300 transition-all flex items-center justify-center cursor-pointer shadow-sm disabled:opacity-40"
                  >
                    {label('Clear', 'صاف کریں')}
                  </button>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleDigitPress('0')}
                    className={`h-13 rounded-2xl border transition-all duration-150 flex flex-col items-center justify-center text-white cursor-pointer select-none shadow-sm ${
                      activeKey === '0'
                        ? 'bg-emerald-600 border-emerald-400 scale-95 shadow-md text-white'
                        : 'bg-slate-800 hover:bg-slate-700 active:bg-emerald-600 border-slate-700/80 hover:border-slate-500'
                    } disabled:opacity-50`}
                  >
                    <span className="text-xl font-black leading-tight text-white drop-shadow-xs">0</span>
                    <span className="text-[9px] font-bold text-slate-300">+</span>
                  </button>

                  <button
                    type="button"
                    disabled={loading || pin.length === 0}
                    onClick={handleBackspace}
                    className="h-13 rounded-2xl bg-slate-800 hover:bg-amber-950/40 active:scale-95 border border-slate-700/80 hover:border-amber-500/50 text-amber-400 hover:text-amber-300 transition-all flex items-center justify-center cursor-pointer shadow-sm disabled:opacity-40"
                    title={language === 'ur' ? 'پچھلا حرف مٹائیں' : 'Backspace'}
                  >
                    <Delete className="w-5 h-5" />
                  </button>
                </div>

                {/* Explicit Submit Button */}
                <div className="max-w-xs mx-auto w-full pt-1">
                  <button
                    type="button"
                    disabled={loading || pin.length < 4}
                    onClick={handleManualSubmit}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 hover:from-emerald-500 hover:to-teal-500 active:scale-98 text-white font-black text-xs shadow-lg shadow-emerald-600/30 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{loading ? label('Verifying PIN...', 'پن کی تصدیق ہو رہی ہے…') : label('Log In to Terminal', 'ٹرمینل میں لاگ اِن کریں')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Quick 1-Tap Demo Shortcuts (Makes testing effortless) */}
                <div className="pt-3 mt-2 border-t border-slate-800 flex items-center justify-between text-[11px]">
                  <span className="text-slate-300 font-bold flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    {label('Quick Demo PINs:', 'آزمائشی پن:')}
                  </span>
                  <div className="flex items-center gap-2">
                    {users.slice(0, 3).map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => handleQuickDemoSelect(u)}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-emerald-600/30 border border-slate-700 hover:border-emerald-400 text-[11px] font-mono font-bold text-slate-200 hover:text-emerald-200 transition cursor-pointer shadow-xs"
                      >
                        {u.name.split(' ')[0]}: {DEMO_PINS[u.id] || '1234'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* ── Mode 2: Username & Password Form ───────────────────────── */
              <form onSubmit={handlePasswordSubmit} className="flex-1 flex flex-col justify-center py-6 max-w-sm mx-auto w-full gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-200 block mb-1.5">{label('Username', 'صارف نام')}</label>
                  <div className="relative">
                    <User2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white font-semibold focus:outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
                      placeholder={language === 'ur' ? 'مثلاً ایڈمن یا کیشئر' : 'e.g. admin or cashier'}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      autoComplete="username"
                      autoFocus
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-200 block mb-1.5">{label('Password', 'پاس ورڈ')}</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-10 pr-10 py-2.5 text-sm text-white font-semibold focus:outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
                      placeholder={language === 'ur' ? 'پاس ورڈ درج کریں' : 'Enter password (e.g. admin or 1234)'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 p-1 text-slate-400 hover:text-white cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || !username.trim() || !password}
                  className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 active:scale-98 text-white font-black text-sm shadow-lg shadow-emerald-600/30 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <LogIn className="w-4 h-4" />
                  {loading ? label('Authenticating...', 'تصدیق ہو رہی ہے…') : label('Sign In to Terminal', 'ٹرمینل میں لاگ اِن کریں')}
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      {/* ── Footer ────────────────────────────────────────────────────────── */}
      <footer className="relative z-10 px-8 py-3.5 border-t border-white/10 bg-slate-950/65 backdrop-blur-xl flex items-center justify-between text-xs text-slate-300 shrink-0">
        <div className="flex items-center gap-2">
          <span>{label('SQLite Offline-First Verified', 'آف لائن ڈیٹابیس تصدیق شدہ')}</span>
          <span>•</span>
          <span>Asia/Karachi (PKR)</span>
        </div>
        <div className="font-semibold text-slate-200">
          {label('Powered by', 'تیار کردہ')} <span className="text-emerald-400 font-extrabold" lang="en" dir="ltr">WAQAS SOFTWARE HOUSE</span>
        </div>
      </footer>
    </div>
  );
};
