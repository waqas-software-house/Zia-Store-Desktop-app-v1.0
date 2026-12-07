import { PosValue, usePosLocale } from '../posLocale';
// src/features/pos/components/PaymentModal.tsx — Split Payment & Customer Credit Enforced Modal
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useModalEscape } from '../../../shared/lib/modalStack';
import {
  X,
  CreditCard,
  Banknote,
  Building2,
  Wallet,
  Check,
  ArrowRight,
  AlertCircle,
  Sparkles,
  ShieldAlert,
} from 'lucide-react';
import { formatMoney, toMinor, toMajor } from '../../../../shared/money';
import { usePosStore } from '../posStore';
import { useToast } from '../../../shared/ui/Toast';
import { appApi } from '../../../shared/api';
import { soundPack } from '../../../shared/lib/soundPack';
import { usePosSettingsStore } from '../../../shared/stores/posSettingsStore';
import { posAutomation } from '../../../shared/lib/posAutomation';
import { ManagerPinModal } from './ManagerPinModal';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const { copy, label, dir, ur } = usePosLocale();
  const {
    activeTabId,
    tabs,
    newInvoice,
    setLoyaltyPointsRedeemed,
    setDiscountAmount,
    setDiscountPercent,
    clearAllDiscounts,
  } = usePosStore();

  const currentTab = tabs.find((t) => t.id === activeTabId) || tabs[0];
  const {
    grandTotalMinor,
    customerName,
    customerId,
    items,
    invoiceNo,
    subTotalMinor,
    discountMinor,
    overallDiscountMinor,
    overallDiscountPercent,
    promotionalDiscountMinor,
    taxMinor,
    taxRatePercent,
    loyaltyPointsRedeemed,
  } = currentTab;

  // Inline real-time discount editor state
  const [discMode, setDiscMode] = useState<'percent' | 'fixed'>('percent');
  const [discInput, setDiscInput] = useState<string>('');

  const maxAllowedPercent = (() => {
    try {
      const raw = localStorage.getItem('zia_current_user');
      const role = raw ? String(JSON.parse(raw)?.roleName || '').toLowerCase() : 'admin';
      if (role.includes('admin') || role.includes('owner')) return 100;
      if (role.includes('manager')) return 50;
      return 15;
    } catch {
      return 100;
    }
  })();

  const lineDiscountsMinor = items.reduce((sum, it) => sum + (it.lineDiscountMinor || 0), 0);
  const autoDiscountsMinor = lineDiscountsMinor + (promotionalDiscountMinor || 0);
  const maxAllowedDiscountMinor = Math.round(subTotalMinor * (maxAllowedPercent / 100));
  const remainingEligibleDiscountMinor = Math.max(0, maxAllowedDiscountMinor - discountMinor);
  const effectiveDiscountPercent = subTotalMinor > 0 ? (discountMinor / subTotalMinor) * 100 : 0;

  const applyInlineDiscount = (mode: 'percent' | 'fixed', rawVal: string) => {
    setDiscInput(rawVal);
    const num = parseFloat(rawVal);
    if (isNaN(num) || num <= 0) {
      setDiscountAmount(0);
      return;
    }
    if (mode === 'percent') {
      const clampedPct = Math.min(maxAllowedPercent, Math.max(0, num));
      setDiscountPercent(clampedPct);
    } else {
      const minor = toMinor(num);
      const maxManual = Math.max(0, maxAllowedDiscountMinor - autoDiscountsMinor);
      setDiscountAmount(Math.min(maxManual, Math.max(0, minor)));
    }
  };

  const {
    autoPrintOnPayment,
    silentPrint,
    drawerKick,
    autoOpenNextInvoice,
  } = usePosSettingsStore();

  const { showToast } = useToast();

  // Payment methods: cash, card, bank, wallet, credit, split
  const [method, setMethod] = useState<'cash' | 'card' | 'bank' | 'wallet' | 'credit' | 'split'>('cash');
  const [tenderedStr, setTenderedStr] = useState<string>('');
  const [reference, setReference] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Split details
  const [splitCash, setSplitCash] = useState<string>('');
  const [splitCard, setSplitCard] = useState<string>('');
  const [splitBank, setSplitBank] = useState<string>('');
  const [splitWallet, setSplitWallet] = useState<string>('');

  // Loyalty points redemption toggle (100 PKR = 1 pt)
  const [useLoyalty, setUseLoyalty] = useState(false);
  const availableLoyaltyPoints = 250; // Mock customer points

  // Manager PIN modal state
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  // Customer Credit Limit Check (CASH SALE has 0 credit limit)
  const customerCreditLimitMinor = customerId === 1 ? 0 : toMinor(50000);
  const customerCurrentBalanceMinor = customerId === 1 ? 0 : toMinor(12000);

  useEffect(() => {
    if (isOpen) {
      setMethod('cash');
      setTenderedStr(String(toMajor(grandTotalMinor)));
      setReference('');
      setUseLoyalty(false);
      setSplitCash(String(toMajor(grandTotalMinor)));
      setSplitCard('0');
      setSplitBank('0');
      setSplitWallet('0');
    }
  }, [isOpen, grandTotalMinor]);

  // Nested-safe Escape key: closes PaymentModal without losing cart/discounts (unless ManagerPinModal is on top)
  useModalEscape(isOpen && !isPinModalOpen, onClose);

  // Handle Ctrl+Enter (and Enter when not in PIN modal) to complete payment
  useEffect(() => {
    if (!isOpen || isPinModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey && e.key === 'Enter') || (e.key === 'Enter' && (e.target as HTMLElement)?.tagName !== 'BUTTON')) {
        e.preventDefault();
        handleComplete();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  if (!isOpen) return null;

  const tenderedMinor = method === 'split'
    ? toMinor(splitCash || 0) + toMinor(splitCard || 0) + toMinor(splitBank || 0) + toMinor(splitWallet || 0)
    : method === 'credit'
    ? 0
    : toMinor(tenderedStr || 0);

  const changeDueMinor = Math.max(0, tenderedMinor - grandTotalMinor);
  const balanceRemainingMinor = Math.max(0, grandTotalMinor - tenderedMinor);

  // Quick cash buttons
  const grandMajor = toMajor(grandTotalMinor);
  const quickAmounts = [
    grandMajor,
    Math.ceil(grandMajor / 100) * 100,
    Math.ceil(grandMajor / 500) * 500,
    Math.ceil(grandMajor / 1000) * 1000,
    5000,
    10000,
  ].filter((v, i, a) => v >= grandMajor && a.indexOf(v) === i);

  const handleComplete = async () => {
    if (items.length === 0) {
      soundPack.playError();
      showToast(copy("No items in the invoice!", "انوائس میں کوئی آئٹم نہیں ہے۔"), 'error');
      return;
    }

    // Check credit limit if paying partially or on credit
    if (balanceRemainingMinor > 0 || method === 'credit') {
      const creditToAdd = method === 'credit' ? grandTotalMinor : balanceRemainingMinor;
      if (customerId === 1) {
        soundPack.playError();
        showToast(copy("Cash Sale customer cannot buy on credit! Select a named customer or enter full payment.", "نقد فروخت پر ادھار نہیں دیا جا سکتا۔ کسی رجسٹرڈ کسٹمر کو منتخب کریں یا پوری رقم درج کریں۔"), 'error');
        return;
      }
      if (customerCurrentBalanceMinor + creditToAdd > customerCreditLimitMinor) {
        soundPack.playError();
        // Request manager PIN override
        setPendingAction(() => () => processInvoiceExecution());
        setIsPinModalOpen(true);
        return;
      }
    }

    processInvoiceExecution();
  };

  const processInvoiceExecution = async () => {
    setIsSubmitting(true);
    try {
      const invoicePayload = {
        invoiceNo,
        series: 'INV',
        date: new Date().toISOString(),
        customerId,
        customerName,
        status: 'completed' as const,
        items: items as any,
        totalQty: items.reduce((sum, i) => sum + i.qty, 0),
        subTotalMinor,
        discountMinor,
        taxRatePercent,
        taxMinor,
        grandTotalMinor,
        paidMinor: method === 'credit' ? 0 : Math.min(grandTotalMinor, tenderedMinor),
        balanceMinor: method === 'credit' ? grandTotalMinor : balanceRemainingMinor,
        paymentType: method,
        cashReceivedMinor: tenderedMinor,
        changeReturnedMinor: changeDueMinor,
        paymentMethod: method,
      };

      const paymentPayload = {
        method,
        amountMinor: Math.min(grandTotalMinor, tenderedMinor),
        cashTenderedMinor: tenderedMinor,
        changeDueMinor,
        reference,
        splitDetails:
          method === 'split'
            ? {
                cashMinor: toMinor(splitCash || 0),
                cardMinor: toMinor(splitCard || 0),
                bankMinor: toMinor(splitBank || 0),
                walletMinor: toMinor(splitWallet || 0),
              }
            : undefined,
      };

      // Call API
      const res = await appApi.invoices.create({
        invoice: invoicePayload,
        payment: paymentPayload,
      });

      // Sound effect
      soundPack.playPaymentSuccess();

      // Drawer kick simulation
      if (drawerKick) {
        posAutomation.kickDrawer();
      }

      // Auto print receipt
      if (autoPrintOnPayment) {
        posAutomation.enqueuePrintJob(invoicePayload, silentPrint);
      }

      if (res.ok) {
        showToast(copy(`Invoice #${res.data?.invoiceNo || invoiceNo} completed successfully!`, `انوائس نمبر ${res.data?.invoiceNo || invoiceNo} مکمل ہو گئی۔`), 'success');
      } else {
        showToast(res.error || copy("Saved to offline store", "آف لائن ریکارڈ میں محفوظ ہو گیا۔"), 'info');
      }

      onSuccess();

      if (autoOpenNextInvoice) {
        newInvoice();
      }

      onClose();
    } catch (err: any) {
      soundPack.playError();
      showToast(err.message || copy("Payment error", "ادائیگی میں خرابی ہوئی۔"), 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <>
      <div dir={dir}
        className="fixed inset-0 z-[9920] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 select-none overflow-hidden"
        role="dialog"
        aria-modal="true"
        onClick={onClose}
      >
        <div
          className="bg-white dark:bg-[#0F172A] rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200/90 dark:border-white/20 flex flex-col max-h-[calc(100vh-28px)] transition-all"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Sticky Header */}
          <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-emerald-900 px-5 py-3 text-white flex items-center justify-between shrink-0 shadow-sm border-b border-white/15">
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold flex items-center gap-2 break-words">
                <CreditCard className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300 shrink-0" />
                <span>{label('POS Payment — Invoice', 'پوائنٹ آف سیل ادائیگی — انوائس')} <PosValue>#{invoiceNo}</PosValue></span>
              </h3>
              <p className="text-[11px] text-teal-100 font-medium mt-0.5 break-words">
                {label("Customer:", "کسٹمر:")} <span className="font-bold text-white">{customerId === 1 ? label(customerName, 'نقد فروخت') : <bdi>{customerName}</bdi>}</span> ({label('ID:', 'شناختی نمبر:')} <PosValue>#{customerId}</PosValue>)
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              title={copy("Close (Esc)", "بند کریں (Esc)")}
              aria-label={copy("Close Payment Dialog (Esc)", "ادائیگی کی ونڈو بند کریں (Esc)")}
              className="p-1.5 bg-white/15 hover:bg-rose-500/80 rounded-lg transition text-white shrink-0 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-4 sm:p-5 flex-1 min-h-0 overflow-y-auto space-y-3">
            {/* All-in-One Real-Time Financial & Discount Summary */}
            <div className="bg-gradient-to-br from-emerald-500/15 via-slate-900/10 to-amber-500/10 border border-emerald-500/30 dark:border-emerald-400/25 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-extrabold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">
                    {label("Final Payable Amount", "حتمی قابلِ ادائیگی رقم")}
                  </span>
                  <div className="text-3xl font-black text-emerald-700 dark:text-emerald-300 font-mono tracking-tight">
                    {formatMoney(grandTotalMinor)} <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">PKR</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-end text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400">{label("Original Subtotal:", "اصل ذیلی کل:")}</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{formatMoney(subTotalMinor)}</span>
                  <span className="text-slate-500 dark:text-slate-400">{label("Auto / Item Disc:", "خودکار / آئٹم کی رعایت:")}</span>
                  <span className="font-mono font-bold text-amber-700 dark:text-amber-300">-{formatMoney(autoDiscountsMinor)}</span>
                  <span className="text-slate-500 dark:text-slate-400">{label("Manual Disc (", "دستی رعایت (")}<PosValue>{effectiveDiscountPercent.toFixed(1)}%</PosValue>):</span>
                  <span className="font-mono font-bold text-amber-700 dark:text-amber-300">-{formatMoney(overallDiscountMinor)}</span>
                  <span className="text-slate-500 dark:text-slate-400">{label("Tax / VAT (", "ٹیکس / وی اے ٹی (")}<PosValue>{taxRatePercent}%</PosValue>):</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{formatMoney(taxMinor)}</span>
                </div>
              </div>

              {/* Live Inline Discount Controls + Authorized Limit Telemetry */}
              <div className="pt-2.5 border-t border-emerald-500/20 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => {
                        setDiscMode('percent');
                        setDiscInput(overallDiscountPercent > 0 ? String(overallDiscountPercent) : '');
                      }}
                      className={`px-2 py-0.5 rounded-md ${discMode === 'percent' ? 'bg-amber-500 text-white' : 'text-slate-600 dark:text-slate-300'}`}
                    >
                      %
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDiscMode('fixed');
                        setDiscInput(overallDiscountMinor > 0 ? String(toMajor(overallDiscountMinor)) : '');
                      }}
                      className={`px-2 py-0.5 rounded-md ${discMode === 'fixed' ? 'bg-amber-500 text-white' : 'text-slate-600 dark:text-slate-300'}`}
                    >
                      PKR
                    </button>
                  </div>
                  <input
                    dir="ltr"
                    type="number"
                    min={0}
                    step="0.5"
                    value={discInput}
                    onChange={(e) => applyInlineDiscount(discMode, e.target.value)}
                    placeholder={discMode === 'percent' ? `0-${maxAllowedPercent}%` : copy("Fixed PKR", "مقررہ رقم (PKR)")}
                    className="w-24 px-2 py-1 text-xs font-mono font-bold rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                  {[5, 10, 15].filter((p) => p <= maxAllowedPercent).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setDiscMode('percent');
                        applyInlineDiscount('percent', String(preset));
                      }}
                      className="px-2 py-1 rounded-lg text-[11px] font-bold bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300/70 dark:border-amber-700/70"
                    >
                      {preset}%
                    </button>
                  ))}
                  {discountMinor > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        clearAllDiscounts();
                        setDiscInput('');
                      }}
                      className="px-2 py-1 rounded-lg text-[11px] font-bold bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300"
                    >
                      {label("Clear", "صاف کریں")}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3 text-[10.5px] flex-wrap">
                  <span className="text-emerald-700 dark:text-emerald-300 font-bold">
                    {label("Saved:", "بچت:")} {formatMoney(discountMinor)}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {label("Max (", "زیادہ سے زیادہ (")}<PosValue>{maxAllowedPercent}%</PosValue>): <PosValue>{formatMoney(maxAllowedDiscountMinor)}</PosValue> {label("· Rem:", "· باقی:")} <PosValue>{formatMoney(remainingEligibleDiscountMinor)}</PosValue>
                  </span>
                </div>
              </div>
            </div>

            {/* Payment Method Selector Tabs */}
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">{label("Payment Method", "ادائیگی کا طریقہ")}</label>
              <div className="grid grid-cols-6 gap-2">
                {[
                  { id: 'cash', label: label('Cash', 'نقد'), icon: Banknote },
                  { id: 'card', label: label('Card', 'کارڈ'), icon: CreditCard },
                  { id: 'bank', label: label('Bank Transfer', 'بینک منتقلی'), icon: Building2 },
                  { id: 'wallet', label: label('EasyPaisa/Jazz', 'ایزی پیسہ / جاز کیش'), icon: Wallet },
                  { id: 'credit', label: label('On Credit', 'ادھار'), icon: ShieldAlert },
                  { id: 'split', label: label('Split Pay', 'تقسیم شدہ ادائیگی'), icon: ArrowRight },
                ].map((item) => {
                  const Icon = item.icon;
                  const isSelected = method === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setMethod(item.id as any)}
                      className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-bold transition active:scale-[0.98] ${
                        isSelected
                          ? 'bg-emerald-600 border-emerald-600 text-white shadow-glow-emerald scale-[1.02]'
                          : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700/70 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-4 h-4 mb-1" />
                      <span className="text-[11px] leading-tight text-center">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cash & Single Tender Inputs */}
            {method !== 'split' && method !== 'credit' && (
              <div className="space-y-3 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200/90 dark:border-slate-700/70">
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      {method === 'cash' ? label('Cash Tendered', 'وصول شدہ نقد رقم') : label('Amount Paid', 'ادا شدہ رقم')} (PKR)
                    </label>
                    <input
                      dir="ltr"
                      type="number"
                      step="1"
                      value={tenderedStr}
                      onChange={(e) => setTenderedStr(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xl font-black text-slate-900 dark:text-white font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      autoFocus
                    />
                  </div>
                  {method !== 'cash' && (
                    <div className="flex-1">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        {label("Auth / Txn Ref #", "لین دین کا حوالہ نمبر")}
                      </label>
                      <input
                        dir="ltr"
                        type="text"
                        value={reference}
                        onChange={(e) => setReference(e.target.value)}
                        placeholder={copy("e.g. TXN-94821", "مثلاً TXN-94821")}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                {/* Quick Cash Buttons */}
                {method === 'cash' && (
                  <div>
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide block mb-1.5">
                      {label("Quick Cash", "فوری نقد رقم")}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {quickAmounts.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setTenderedStr(String(amt))}
                          className="px-3.5 py-1.5 bg-white dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-slate-300 dark:border-slate-700 hover:border-emerald-400 rounded-lg text-xs font-bold text-slate-800 dark:text-slate-200 shadow-2xs font-mono transition active:scale-95"
                        >
                          {amt} PKR
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Split Pay Inputs */}
            {method === 'split' && (
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200/90 dark:border-slate-700/70 space-y-2">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">{label("Split Payment Breakdown", "تقسیم شدہ ادائیگی کی تفصیل")}</span>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">{label("Cash Amount", "نقد رقم")}</label>
                    <input
                      dir="ltr"
                      type="number"
                      value={splitCash}
                      onChange={(e) => setSplitCash(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-1.5 text-sm font-bold font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">{label("Card Amount", "کارڈ کی رقم")}</label>
                    <input
                      dir="ltr"
                      type="number"
                      value={splitCard}
                      onChange={(e) => setSplitCard(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-1.5 text-sm font-bold font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">{label("Bank Transfer", "بینک منتقلی")}</label>
                    <input
                      dir="ltr"
                      type="number"
                      value={splitBank}
                      onChange={(e) => setSplitBank(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-1.5 text-sm font-bold font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">{label("Mobile Wallet (EasyPaisa/Jazz)", "موبائل والیٹ (ایزی پیسہ / جاز کیش)")}</label>
                    <input
                      dir="ltr"
                      type="number"
                      value={splitWallet}
                      onChange={(e) => setSplitWallet(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-1.5 text-sm font-bold font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* On Credit Information */}
            {method === 'credit' && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3.5 text-xs text-amber-900 dark:text-amber-300 space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-amber-800 dark:text-amber-400">
                  <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  {label("Full Amount Charged to Customer Ledger", "پوری رقم کسٹمر کے کھاتے میں درج ہوگی")}
                </div>
                <p className="text-slate-600 dark:text-slate-400">
                  {label("Current Balance:", "موجودہ بقایا:")} {toMajor(customerCurrentBalanceMinor)} {label("PKR • Credit Limit:", "PKR • ادھار کی حد:")}{' '}
                  {toMajor(customerCreditLimitMinor)} PKR
                </p>
                {customerCurrentBalanceMinor + grandTotalMinor > customerCreditLimitMinor && (
                  <p className="font-bold text-rose-600 dark:text-rose-400">
                    {label("Warning: This invoice exceeds the customer credit limit and will require Manager PIN approval.", "خبردار: یہ انوائس کسٹمر کی ادھار کی حد سے زیادہ ہے۔ منیجر کا پن درکار ہوگا۔")}
                  </p>
                )}
              </div>
            )}

            {/* Loyalty Points Redemption Block */}
            {customerId !== 1 && (
              <div className="flex items-center justify-between p-3.5 bg-indigo-500/10 border border-indigo-500/25 rounded-xl">
                <div className="flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <div>
                    <div className="text-xs font-bold text-indigo-950 dark:text-indigo-200">
                      {label("Redeem Customer Loyalty Points (", "کسٹمر کے وفاداری پوائنٹس استعمال کریں (")}{availableLoyaltyPoints} {label("Available)", "دستیاب)")}
                    </div>
                    <div className="text-[11px] text-indigo-700 dark:text-indigo-400 font-medium">{label("1 Point = 1 PKR deduction", "ہر پوائنٹ پر 1 PKR کی رعایت")}</div>
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs font-bold text-indigo-900 dark:text-indigo-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useLoyalty}
                    onChange={(e) => {
                      setUseLoyalty(e.target.checked);
                      setLoyaltyPointsRedeemed(e.target.checked ? availableLoyaltyPoints : 0);
                    }}
                    className="w-4 h-4 rounded text-indigo-600 cursor-pointer focus:ring-0"
                  />
                  <span>{label("Apply", "لاگو کریں")} <PosValue>-{availableLoyaltyPoints} PKR</PosValue></span>
                </label>
              </div>
            )}

            {/* Summary Row: Change Due & Balance Remaining */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="bg-blue-500/10 border border-blue-500/25 rounded-xl p-3.5">
                <span className="text-[11px] font-bold text-blue-800 dark:text-blue-300 block uppercase tracking-wide">{label("Change Due", "واپس کرنے کی رقم")}</span>
                <span className="text-2xl font-black text-blue-700 dark:text-blue-300 font-mono">
                  {formatMoney(changeDueMinor)} PKR
                </span>
              </div>
              <div className="bg-slate-500/10 border border-slate-500/20 rounded-xl p-3.5">
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block uppercase tracking-wide">{label("Credit Balance Remaining", "بقیہ ادھار")}</span>
                <span
                  className={`text-2xl font-black font-mono ${
                    balanceRemainingMinor > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {formatMoney(balanceRemainingMinor)} PKR
                </span>
              </div>
            </div>
          </div>

          {/* Sticky Footer Controls */}
          <div className="bg-slate-50 dark:bg-slate-900/95 px-5 py-3 border-t border-slate-200 dark:border-white/15 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
              <kbd dir="ltr" className="px-1.5 py-0.5 bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded font-mono font-bold text-[10px]">Ctrl+Enter</kbd> {label("confirm ·", "تصدیق ·")} <kbd dir="ltr" className="px-1.5 py-0.5 bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded font-mono font-bold text-[10px]">Esc</kbd> {label("close", "بند کریں")}
            </span>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition active:scale-[0.98] cursor-pointer"
              >
                {label("Cancel (Esc)", "منسوخ کریں (Esc)")}
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleComplete}
                className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-extrabold flex items-center gap-2 shadow-glow-emerald transition active:scale-[0.98] disabled:opacity-50 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                {isSubmitting ? label('Processing...', 'ادائیگی مکمل ہو رہی ہے…') : label('Complete & Print (Ctrl+Enter)', 'مکمل کریں اور پرنٹ کریں (Ctrl+Enter)')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Manager PIN override if credit limit is exceeded */}
      <ManagerPinModal
        isOpen={isPinModalOpen}
        onClose={() => setIsPinModalOpen(false)}
        title={copy("Credit Limit Authorization", "ادھار کی حد کی منظوری")}
        reason={copy(`Invoice exceeds the credit limit of ${toMajor(customerCreditLimitMinor)} PKR for ${customerName}. Supervisor PIN required to proceed.`, `${customerName} کی انوائس ${toMajor(customerCreditLimitMinor)} PKR کی ادھار حد سے زیادہ ہے۔ نگران کا پن درکار ہے۔`)}
        onSuccess={() => {
          setIsPinModalOpen(false);
          if (pendingAction) {
            pendingAction();
            setPendingAction(null);
          }
        }}
      />
    </>,
    document.body
  );
};
