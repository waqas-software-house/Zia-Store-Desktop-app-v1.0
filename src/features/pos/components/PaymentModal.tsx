// src/features/pos/components/PaymentModal.tsx — Split Payment & Customer Credit Enforced Modal
import React, { useState, useEffect } from 'react';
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

  // Handle keyboard shortcut Enter to complete payment and print automatically
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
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
      showToast('No items in the invoice!', 'error');
      return;
    }

    // Check credit limit if paying partially or on credit
    if (balanceRemainingMinor > 0 || method === 'credit') {
      const creditToAdd = method === 'credit' ? grandTotalMinor : balanceRemainingMinor;
      if (customerId === 1) {
        soundPack.playError();
        showToast('Cash Sale customer cannot buy on credit! Select a named customer or enter full payment.', 'error');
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
        showToast(`Invoice #${res.data?.invoiceNo || invoiceNo} completed successfully!`, 'success');
      } else {
        showToast(res.error || 'Saved to offline store', 'info');
      }

      onSuccess();

      if (autoOpenNextInvoice) {
        newInvoice();
      }

      onClose();
    } catch (err: any) {
      soundPack.playError();
      showToast(err.message || 'Payment error', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 select-none animate-in fade-in duration-150">
        <div className="bg-white dark:bg-[#0F172A] rounded-2xl shadow-elevated max-w-2xl w-full overflow-hidden border border-slate-200/90 dark:border-slate-800 flex flex-col max-h-[92vh] transition-all">
          {/* Header */}
          <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-emerald-900 px-6 py-4 text-white flex items-center justify-between shrink-0 shadow-sm">
            <div>
              <h3 className="text-base font-extrabold flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-amber-300" />
                POS Payment — Invoice #{invoiceNo}
              </h3>
              <p className="text-xs text-teal-100 font-medium mt-0.5">
                Customer: <span className="font-bold text-white">{customerName}</span> (ID: #{customerId})
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-white/20 rounded-lg transition text-teal-100 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 overflow-y-auto space-y-4">
            {/* All-in-One Real-Time Financial & Discount Summary */}
            <div className="bg-gradient-to-br from-emerald-500/15 via-slate-900/10 to-amber-500/10 border border-emerald-500/30 dark:border-emerald-400/25 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-extrabold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">
                    Final Payable Amount
                  </span>
                  <div className="text-3xl font-black text-emerald-700 dark:text-emerald-300 font-mono tracking-tight">
                    {formatMoney(grandTotalMinor)} <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">PKR</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-right text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400">Original Subtotal:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{formatMoney(subTotalMinor)}</span>
                  <span className="text-slate-500 dark:text-slate-400">Auto / Item Disc:</span>
                  <span className="font-mono font-bold text-amber-700 dark:text-amber-300">-{formatMoney(autoDiscountsMinor)}</span>
                  <span className="text-slate-500 dark:text-slate-400">Manual Disc ({effectiveDiscountPercent.toFixed(1)}%):</span>
                  <span className="font-mono font-bold text-amber-700 dark:text-amber-300">-{formatMoney(overallDiscountMinor)}</span>
                  <span className="text-slate-500 dark:text-slate-400">Tax / VAT ({taxRatePercent}%):</span>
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
                    type="number"
                    min={0}
                    step="0.5"
                    value={discInput}
                    onChange={(e) => applyInlineDiscount(discMode, e.target.value)}
                    placeholder={discMode === 'percent' ? `0-${maxAllowedPercent}%` : 'Fixed PKR'}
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
                      Clear
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3 text-[10.5px] font-mono">
                  <span className="text-emerald-700 dark:text-emerald-300 font-bold">
                    Saved: {formatMoney(discountMinor)}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    Max ({maxAllowedPercent}%): {formatMoney(maxAllowedDiscountMinor)} · Rem: {formatMoney(remainingEligibleDiscountMinor)}
                  </span>
                </div>
              </div>
            </div>

            {/* Payment Method Selector Tabs */}
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">Payment Method</label>
              <div className="grid grid-cols-6 gap-2">
                {[
                  { id: 'cash', label: 'Cash', icon: Banknote },
                  { id: 'card', label: 'Card', icon: CreditCard },
                  { id: 'bank', label: 'Bank Transfer', icon: Building2 },
                  { id: 'wallet', label: 'EasyPaisa/Jazz', icon: Wallet },
                  { id: 'credit', label: 'On Credit', icon: ShieldAlert },
                  { id: 'split', label: 'Split Pay', icon: ArrowRight },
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
                      {method === 'cash' ? 'Cash Tendered' : 'Amount Paid'} (PKR)
                    </label>
                    <input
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
                        Auth / Txn Ref #
                      </label>
                      <input
                        type="text"
                        value={reference}
                        onChange={(e) => setReference(e.target.value)}
                        placeholder="e.g. TXN-94821"
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                {/* Quick Cash Buttons */}
                {method === 'cash' && (
                  <div>
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide block mb-1.5">
                      Quick Cash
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
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">Split Payment Breakdown</span>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">Cash Amount</label>
                    <input
                      type="number"
                      value={splitCash}
                      onChange={(e) => setSplitCash(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-1.5 text-sm font-bold font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">Card Amount</label>
                    <input
                      type="number"
                      value={splitCard}
                      onChange={(e) => setSplitCard(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-1.5 text-sm font-bold font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">Bank Transfer</label>
                    <input
                      type="number"
                      value={splitBank}
                      onChange={(e) => setSplitBank(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-1.5 text-sm font-bold font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">Mobile Wallet (EasyPaisa/Jazz)</label>
                    <input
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
                  Full Amount Charged to Customer Ledger
                </div>
                <p className="text-slate-600 dark:text-slate-400">
                  Current Balance: {toMajor(customerCurrentBalanceMinor)} PKR • Credit Limit:{' '}
                  {toMajor(customerCreditLimitMinor)} PKR
                </p>
                {customerCurrentBalanceMinor + grandTotalMinor > customerCreditLimitMinor && (
                  <p className="font-bold text-rose-600 dark:text-rose-400">
                    Warning: This invoice exceeds the customer credit limit and will require Manager PIN approval.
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
                      Redeem Customer Loyalty Points ({availableLoyaltyPoints} Available)
                    </div>
                    <div className="text-[11px] text-indigo-700 dark:text-indigo-400 font-medium">1 Point = 1 PKR deduction</div>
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
                  <span>Apply -{availableLoyaltyPoints} PKR</span>
                </label>
              </div>
            )}

            {/* Summary Row: Change Due & Balance Remaining */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="bg-blue-500/10 border border-blue-500/25 rounded-xl p-3.5">
                <span className="text-[11px] font-bold text-blue-800 dark:text-blue-300 block uppercase tracking-wide">Change Due</span>
                <span className="text-2xl font-black text-blue-700 dark:text-blue-300 font-mono">
                  {formatMoney(changeDueMinor)} PKR
                </span>
              </div>
              <div className="bg-slate-500/10 border border-slate-500/20 rounded-xl p-3.5">
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block uppercase tracking-wide">Credit Balance Remaining</span>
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

          {/* Footer Controls */}
          <div className="bg-slate-50 dark:bg-slate-900/80 px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Press <kbd className="px-2 py-0.5 bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md font-mono font-bold text-[11px]">Ctrl+Enter</kbd> to finish
            </span>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition active:scale-[0.98]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleComplete}
                className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-extrabold flex items-center gap-2 shadow-glow-emerald transition active:scale-[0.98] disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                {isSubmitting ? 'Processing...' : 'Complete & Print (Ctrl+Enter)'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Manager PIN override if credit limit is exceeded */}
      <ManagerPinModal
        isOpen={isPinModalOpen}
        onClose={() => setIsPinModalOpen(false)}
        title="Credit Limit Authorization"
        reason={`Invoice exceeds the credit limit of ${toMajor(customerCreditLimitMinor)} PKR for ${customerName}. Supervisor PIN required to proceed.`}
        onSuccess={() => {
          setIsPinModalOpen(false);
          if (pendingAction) {
            pendingAction();
            setPendingAction(null);
          }
        }}
      />
    </>
  );
};
