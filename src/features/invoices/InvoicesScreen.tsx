// src/features/invoices/InvoicesScreen.tsx — Dedicated Enterprise Invoices, Quotations, Credit & PDF/Thermal Studio
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Receipt,
  FilePlus2,
  Search,
  Eye,
  Edit3,
  Copy,
  Printer,
  FileDown,
  RotateCcw,
  FileText,
  CreditCard,
  CheckCircle2,
  AlertOctagon,
  QrCode,
  Plus,
  Trash2,
  X,
  DollarSign,
  Clock,
  Sparkles,
  Wallet,
  ArrowRightLeft,
} from 'lucide-react';
import defaultLogo from '../../assets/logo.jpg';
import jameelFontUrl from '../../../assets/fonts/JameelNooriNastaleeq.ttf';
import { appApi } from '../../shared/api';
import { formatMoney, toMajor, toMinor, calculateInvoiceTotals } from '../../../shared/money';
import { useToast } from '../../shared/ui/Toast';
import { useI18n } from '../../shared/hooks/useI18n';
import { KpiCard } from '../../shared/ui/KpiCard';
import { usePosStore } from '../pos/posStore';
import { generateInvoicePrintHtml } from '../sales/invoicePrintTemplate';
import type { Invoice, Product, Customer } from '../../../shared/types';

interface InvoicesScreenProps {
  onNavigate?: (nav: string, subMode?: 'pos' | 'history') => void;
}

interface BuilderLine {
  productId: number;
  sku: string;
  description: string;
  qty: number;
  rateMinor: number;
  costMinor: number;
  lineDiscountMinor: number;
}

export const InvoicesScreen: React.FC<InvoicesScreenProps> = ({ onNavigate }) => {
  const { showToast } = useToast();
  const { language, isRtl } = useI18n();
  const ur = language === 'ur';
  const { addItem, clearCart } = usePosStore();

  const [activeTab, setActiveTab] = useState<'all' | 'create' | 'credit' | 'quotations'>('all');
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [quotations, setQuotations] = useState<any[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [storeProfile, setStoreProfile] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'credit' | 'void'>('all');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');

  // Preview / Studio Modal
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [previewFormat, setPreviewFormat] = useState<'a4' | '80mm' | '58mm'>('a4');
  const [paymentHistory, setPaymentHistory] = useState<any[]>([]);
  const [isPrintingThermal, setIsPrintingThermal] = useState(false);

  // Edit Meta Modal
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [editCustomerName, setEditCustomerName] = useState('');
  const [editNotes, setEditNotes] = useState('');

  // Receive Credit Payment Modal
  const [payingInvoice, setPayingInvoice] = useState<Invoice | null>(null);
  const [payAmountMajor, setPayAmountMajor] = useState('');
  const [payNote, setPayNote] = useState('');

  // Void Modal
  const [voidingInvoice, setVoidingInvoice] = useState<Invoice | null>(null);
  const [voidReason, setVoidReason] = useState('Customer cancellation');

  // Create Invoice / Quotation Builder State
  const [docType, setDocType] = useState<'invoice' | 'credit' | 'quotation'>('invoice');
  const [builderCustomerId, setBuilderCustomerId] = useState<number>(1);
  const [builderPaymentMethod, setBuilderPaymentMethod] = useState<'cash' | 'card' | 'bank' | 'jazzcash' | 'easypaisa'>('cash');
  const [builderProductSearch, setBuilderProductSearch] = useState('');
  const [builderLines, setBuilderLines] = useState<BuilderLine[]>([]);
  const [builderDiscountMajor, setBuilderDiscountMajor] = useState<string>('0');
  const [builderTaxPercent, setBuilderTaxPercent] = useState<string>('0');
  const [builderPaidMajor, setBuilderPaidMajor] = useState<string>('');
  const [builderNotes, setBuilderNotes] = useState('');
  const [builderSaving, setBuilderSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [invRes, prodRes, custRes, setRes] = await Promise.all([
        appApi.invoices.getRecent(),
        appApi.products.getAll(),
        appApi.customers.getAll(),
        appApi.settings.get(),
      ]);
      if (invRes.ok && Array.isArray(invRes.data)) setInvoices(invRes.data);
      if (prodRes.ok && Array.isArray(prodRes.data)) setProducts(prodRes.data);
      if (custRes.ok && Array.isArray(custRes.data)) setCustomers(custRes.data);
      if (setRes.ok && setRes.data) setStoreProfile(setRes.data);

      const qApi = (window as any).api?.quotations;
      if (qApi?.getAll) {
        const qRes = await qApi.getAll();
        if (qRes.ok && Array.isArray(qRes.data)) setQuotations(qRes.data);
      }
    } catch {
      showToast(ur ? 'انوائسز لوڈ نہیں ہو سکیں' : 'Failed to load invoices data', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast, ur]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (selectedInvoice?.id) {
      appApi.erp
        .getInvoicePaymentHistory(selectedInvoice.id)
        .then((res) => setPaymentHistory(res.ok && Array.isArray(res.data) ? res.data : []))
        .catch(() => setPaymentHistory([]));
    } else {
      setPaymentHistory([]);
    }
  }, [selectedInvoice]);

  // Metrics
  const metrics = useMemo(() => {
    let totalRevenueMinor = 0;
    let totalOutstandingMinor = 0;
    let completedCount = 0;
    let creditCount = 0;
    const todayStr = new Date().toISOString().slice(0, 10);
    let todayCount = 0;

    for (const inv of invoices) {
      if (inv.status === 'completed') {
        completedCount++;
        totalRevenueMinor += inv.grandTotalMinor || 0;
        if ((inv.balanceMinor || 0) > 0) {
          creditCount++;
          totalOutstandingMinor += inv.balanceMinor || 0;
        }
        if ((inv.date || '').startsWith(todayStr)) todayCount++;
      }
    }
    return { totalRevenueMinor, totalOutstandingMinor, completedCount, creditCount, todayCount };
  }, [invoices]);

  // Filtered Invoices
  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      if (activeTab === 'credit' && (inv.status !== 'completed' || (inv.balanceMinor || 0) <= 0)) return false;
      if (activeTab === 'all') {
        if (statusFilter === 'credit') {
          if (inv.status !== 'completed' || (inv.balanceMinor || 0) <= 0) return false;
        } else if (statusFilter !== 'all' && inv.status !== statusFilter) {
          return false;
        }
      }
      if (paymentFilter !== 'all' && (inv.paymentType || 'cash').toLowerCase() !== paymentFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          String(inv.invoiceNo).includes(q) ||
          (inv.customerName || '').toLowerCase().includes(q) ||
          (inv.notes || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [invoices, activeTab, statusFilter, paymentFilter, searchQuery]);

  // Builder calculations
  const builderTotals = useMemo(() => {
    const items = builderLines.map((l) => ({
      productId: l.productId,
      description: l.description,
      qty: l.qty,
      rateMinor: l.rateMinor,
      costMinor: l.costMinor,
      discountMinor: l.lineDiscountMinor,
      lineTotalMinor: Math.max(0, Math.round(l.qty * l.rateMinor) - l.lineDiscountMinor),
    }));
    const overallDiscountMinor = toMinor(Number(builderDiscountMajor) || 0);
    const taxRatePercent = Math.max(0, Number(builderTaxPercent) || 0);
    return calculateInvoiceTotals({ items: items as any, overallDiscountMinor, taxRatePercent });
  }, [builderLines, builderDiscountMajor, builderTaxPercent]);

  const builderProductMatches = useMemo(() => {
    const q = builderProductSearch.trim().toLowerCase();
    if (!q) return products.slice(0, 8);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.sku || '').toLowerCase().includes(q) ||
          (p.barcode || '').toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [products, builderProductSearch]);

  const addProductToBuilder = (p: Product) => {
    setBuilderLines((prev) => {
      const idx = prev.findIndex((l) => l.productId === p.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [
        ...prev,
        {
          productId: p.id,
          sku: p.sku,
          description: p.name,
          qty: 1,
          rateMinor: p.salePriceMinor,
          costMinor: p.costMinor || 0,
          lineDiscountMinor: 0,
        },
      ];
    });
    setBuilderProductSearch('');
  };

  const handleSaveBuilder = async () => {
    if (builderLines.length === 0) {
      showToast(ur ? 'کم از کم ایک آئٹم شامل کریں' : 'Add at least one product line', 'error');
      return;
    }
    setBuilderSaving(true);
    try {
      const cust = customers.find((c) => c.id === builderCustomerId);
      const custName = cust?.name || 'CASH SALE';
      const itemsPayload = builderLines.map((l) => ({
        productId: l.productId,
        description: l.description,
        qty: l.qty,
        rateMinor: l.rateMinor,
        costMinor: l.costMinor,
        discountMinor: l.lineDiscountMinor,
        lineTotalMinor: Math.max(0, Math.round(l.qty * l.rateMinor) - l.lineDiscountMinor),
      }));

      if (docType === 'quotation') {
        const qApi = (window as any).api?.quotations;
        if (!qApi?.create) {
          showToast('Quotation API unavailable', 'error');
          return;
        }
        const res = await qApi.create({
          customerId: builderCustomerId,
          customerName: custName,
          customerPhone: cust?.phone || '',
          subTotalMinor: builderTotals.subTotalMinor,
          discountMinor: builderTotals.discountMinor,
          taxMinor: builderTotals.taxMinor,
          grandTotalMinor: builderTotals.grandTotalMinor,
          items: itemsPayload,
          notes: builderNotes,
        });
        if (res.ok) {
          showToast(ur ? 'کوٹیشن محفوظ ہو گئی' : 'Quotation saved successfully!', 'success');
          setBuilderLines([]);
          setBuilderNotes('');
          await loadAll();
          setActiveTab('quotations');
        } else {
          showToast(res.error || 'Failed to create quotation', 'error');
        }
        return;
      }

      const paidMinor =
        docType === 'credit'
          ? toMinor(Number(builderPaidMajor) || 0)
          : builderPaidMajor.trim() !== ''
          ? toMinor(Number(builderPaidMajor) || 0)
          : builderTotals.grandTotalMinor;

      const balanceMinor = Math.max(0, builderTotals.grandTotalMinor - paidMinor);
      const paymentType = docType === 'credit' ? 'credit' : builderPaymentMethod;

      const res = await appApi.invoices.create({
        invoice: {
          series: 'INV',
          date: new Date().toISOString(),
          customerId: builderCustomerId,
          customerName: custName,
          paymentType,
          subTotalMinor: builderTotals.subTotalMinor,
          discountMinor: builderTotals.discountMinor,
          taxRatePercent: builderTotals.taxRatePercent,
          taxMinor: builderTotals.taxMinor,
          grandTotalMinor: builderTotals.grandTotalMinor,
          paidMinor,
          balanceMinor,
          status: 'completed',
          notes: builderNotes,
          items: itemsPayload,
        } as any,
        payment: {
          method: paymentType,
          amountMinor: paidMinor,
          cashTenderedMinor: paidMinor,
          changeDueMinor: Math.max(0, paidMinor - builderTotals.grandTotalMinor),
        } as any,
      });

      if (res.ok) {
        showToast(
          ur ? `انوائس #${res.data?.invoiceNo || ''} محفوظ ہو گئی` : `Invoice #${res.data?.invoiceNo || ''} created successfully!`,
          'success'
        );
        setBuilderLines([]);
        setBuilderDiscountMajor('0');
        setBuilderTaxPercent('0');
        setBuilderPaidMajor('');
        setBuilderNotes('');
        await loadAll();
        setActiveTab('all');
      } else {
        showToast(res.error || 'Failed to create invoice', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'Error saving document', 'error');
    } finally {
      setBuilderSaving(false);
    }
  };

  // Actions
  const handleDuplicateToPos = (inv: Invoice) => {
    clearCart();
    for (const item of inv.items || []) {
      addItem(
        {
          id: item.productId || Date.now(),
          sku: (item as any).itemCode || `SKU-${item.productId || 0}`,
          name: item.description,
          categoryId: 1,
          costMinor: item.costMinor || 0,
          salePriceMinor: item.rateMinor,
          taxRatePercent: 0,
          trackStock: true,
          currentStock: 999,
          reorderLevel: 5,
          isActive: true,
        } as any,
        item.qty
      );
    }
    showToast(ur ? `بل #${inv.invoiceNo} پی او ایس کارٹ میں نقل ہو گیا` : `Invoice #${inv.invoiceNo} duplicated to POS Cart`, 'success');
    onNavigate?.('sales', 'pos');
  };

  const handlePrintThermal = async (inv: Invoice, width: '58mm' | '80mm') => {
    if (isPrintingThermal) return;
    setIsPrintingThermal(true);
    try {
      const res = await appApi.print.printThermalReceipt({
        invoiceData: {
          language,
          paperWidth: width,
          invoiceNo: inv.invoiceNo,
          date: new Date(inv.date).toLocaleDateString('en-PK'),
          time: new Date(inv.date).toLocaleTimeString('en-PK'),
          customerName: inv.customerName,
          items: (inv.items || []).map((it) => ({
            name: it.description,
            qty: it.qty,
            rate: toMajor(it.rateMinor),
            total: toMajor(it.lineTotalMinor),
          })),
          subtotal: toMajor(inv.subTotalMinor),
          discount: toMajor(inv.discountMinor),
          tax: toMajor(inv.taxMinor),
          grandTotal: toMajor(inv.grandTotalMinor),
          paidAmount: toMajor(inv.paidMinor ?? inv.grandTotalMinor),
          paymentMethod: inv.paymentType,
          changeAmount: toMajor(inv.changeReturnedMinor ?? 0),
          dueAmount: toMajor(inv.balanceMinor),
        },
      });
      if (res.ok && res.data?.success) {
        showToast(`${width} thermal receipt printed!`, 'success');
      } else {
        showToast(res.data?.error || res.error || 'Thermal printer not configured', 'error');
      }
    } finally {
      setIsPrintingThermal(false);
    }
  };

  const handleExportPdf = async (inv: Invoice) => {
    const resolvedFontUrl = (() => {
      try { return new URL(jameelFontUrl, window.location.href).href; } catch { return jameelFontUrl; }
    })();
    const html = generateInvoicePrintHtml(inv, language, resolvedFontUrl, defaultLogo);
    const res = await appApi.erp.exportPdf(html, `ZiaStore_Invoice_${inv.invoiceNo}.pdf`);
    if (res.ok && !res.data?.canceled) {
      showToast(ur ? 'PDF انوائس محفوظ ہو گئی' : `Invoice #${inv.invoiceNo} exported to PDF!`, 'success');
    } else if (!res.ok) {
      showToast(res.error || 'PDF export failed', 'error');
    }
  };

  const handlePrintA4 = (inv: Invoice) => {
    const resolvedFontUrl = (() => {
      try { return new URL(jameelFontUrl, window.location.href).href; } catch { return jameelFontUrl; }
    })();
    const html = generateInvoicePrintHtml(inv, language, resolvedFontUrl, defaultLogo);
    const w = window.open('', '_blank', 'width=820,height=960,scrollbars=yes');
    if (!w) return;
    w.document.open();
    w.document.write(html);
    w.document.close();
    setTimeout(() => { w.focus(); w.print(); }, 300);
  };

  const handleSaveEditMeta = async () => {
    if (!editingInvoice?.id) return;
    const res = await appApi.erp.updateInvoiceMeta(editingInvoice.id, {
      customerName: editCustomerName,
      notes: editNotes,
    });
    if (res.ok) {
      showToast(ur ? 'انوائس اپڈیٹ ہو گئی' : 'Invoice updated', 'success');
      setEditingInvoice(null);
      loadAll();
    } else {
      showToast(res.error || 'Update failed', 'error');
    }
  };

  const handleReceiveCreditPayment = async () => {
    if (!payingInvoice?.customerId) return;
    const amtMinor = toMinor(Number(payAmountMajor) || 0);
    if (amtMinor <= 0) return;
    const res = await appApi.accounts.receiveMultiInvoice(
      payingInvoice.customerId,
      amtMinor,
      payNote || `Payment for Invoice #${payingInvoice.invoiceNo}`
    );
    if (res.ok) {
      showToast(ur ? 'ادائیگی درج ہو گئی' : 'Credit payment recorded!', 'success');
      setPayingInvoice(null);
      setPayAmountMajor('');
      setPayNote('');
      loadAll();
    } else {
      showToast(res.error || 'Payment failed', 'error');
    }
  };

  const handleVoidConfirm = async () => {
    if (!voidingInvoice) return;
    const res = await appApi.invoices.void(voidingInvoice.id || voidingInvoice.invoiceNo, voidReason);
    if (res.ok) {
      showToast(ur ? `انوائس #${voidingInvoice.invoiceNo} منسوخ ہو گئی` : `Invoice #${voidingInvoice.invoiceNo} voided`, 'success');
      setVoidingInvoice(null);
      loadAll();
    } else {
      showToast(res.error || 'Void failed', 'error');
    }
  };

  const storeName = storeProfile.storeName || 'ZIA STORE MALAKAND';
  const storeAddress = storeProfile.storeAddress || 'Main Bazaar, Malakand, KPK';
  const storePhone = storeProfile.storePhone || '+92 300 1234567';

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="flex-1 flex flex-col overflow-hidden p-4 gap-3.5 select-none">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
              {ur ? 'انوائسنگ اور بلنگ سینٹر' : 'Enterprise Invoicing & Billing Studio'}
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            {ur ? 'انوائسز، کوٹیشنز اور ادھار بل' : 'Invoices, Quotations & Credit Hub'}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/80 dark:bg-slate-900/75 border border-slate-200 dark:border-white/15 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-emerald-400 transition cursor-pointer"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{ur ? 'تازہ کریں' : 'Refresh'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-bold shadow-md hover:brightness-110 transition cursor-pointer"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>{ur ? 'نئی انوائس / کوٹیشن' : 'New Invoice / Quote'}</span>
          </button>
        </div>
      </div>

      {/* KPI Command Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 shrink-0">
        <KpiCard
          variant="emerald"
          title={ur ? 'کل انوائس آمدنی' : 'Total Invoiced Revenue'}
          value={formatMoney(metrics.totalRevenueMinor)}
          unit="PKR"
          icon={<DollarSign className="w-5 h-5" />}
          subtitle={`${metrics.completedCount} ${ur ? 'مکمل انوائسز' : 'completed invoices'}`}
        />
        <KpiCard
          variant="amber"
          title={ur ? 'ادھار / واجب الوصول' : 'Credit Outstanding'}
          value={formatMoney(metrics.totalOutstandingMinor)}
          unit="PKR"
          icon={<Wallet className="w-5 h-5" />}
          subtitle={`${metrics.creditCount} ${ur ? 'ادھار بل' : 'open credit bills'}`}
        />
        <KpiCard
          variant="blue"
          title={ur ? 'آج کی انوائسز' : "Today's Invoices"}
          value={metrics.todayCount}
          icon={<Clock className="w-5 h-5" />}
          subtitle={ur ? 'آج کی مکمل شدہ بلنگ' : 'Issued today'}
        />
        <KpiCard
          variant="indigo"
          title={ur ? 'کوٹیشنز' : 'Quotations'}
          value={quotations.length}
          icon={<FileText className="w-5 h-5" />}
          subtitle={ur ? 'تخمینے اور آرڈرز' : 'Saved estimates'}
        />
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center justify-between flex-wrap gap-2 border-b border-slate-200/80 dark:border-white/10 shrink-0">
        <div className="flex items-center gap-1 overflow-x-auto">
          {[
            { id: 'all', label: ur ? 'تمام انوائسز' : 'All Invoices', icon: Receipt, count: invoices.length },
            { id: 'create', label: ur ? 'نئی انوائس بنائیں' : 'Create Invoice / Quote', icon: FilePlus2 },
            { id: 'credit', label: ur ? 'ادھار انوائسز' : 'Credit & Payments', icon: CreditCard, count: metrics.creditCount },
            { id: 'quotations', label: ur ? 'کوٹیشنز' : 'Quotations', icon: FileText, count: quotations.length },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as any)}
              className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold border-b-2 transition whitespace-nowrap cursor-pointer ${
                activeTab === t.id
                  ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5 rounded-t-lg'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <t.icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
              {typeof t.count === 'number' && (
                <span className="px-1.5 py-0.2 rounded-full bg-slate-200/80 dark:bg-white/10 text-[10px] font-mono">
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* TAB: ALL INVOICES / CREDIT INVOICES */}
      {(activeTab === 'all' || activeTab === 'credit') && (
        <div className="flex-1 flex flex-col gap-3 min-h-0">
          {/* Search & Filters Glass Bar */}
          <div className="p-3 rounded-2xl bg-white/85 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute start-3 top-2.5" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={ur ? 'انوائس نمبر یا گاہک کے نام سے تلاش کریں…' : 'Search invoice #, customer, or notes…'}
                className="w-full ps-9 pe-3 py-1.5 text-xs font-medium rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/80 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {activeTab === 'all' && (
                <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold">
                  {(['all', 'completed', 'credit', 'void'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-2.5 py-1 rounded-lg capitalize transition cursor-pointer ${
                        statusFilter === st
                          ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-300 shadow-2xs'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              )}

              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                <option value="all">{ur ? 'تمام ادائیگیاں' : 'All Methods'}</option>
                <option value="cash">Cash</option>
                <option value="credit">Credit</option>
                <option value="card">Card</option>
                <option value="bank">Bank</option>
                <option value="jazzcash">JazzCash</option>
                <option value="easypaisa">EasyPaisa</option>
              </select>
            </div>
          </div>

          {/* Invoices Table */}
          <div className="flex-1 rounded-2xl bg-white/85 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-white/10 overflow-hidden flex flex-col min-h-0">
            <div className="overflow-auto flex-1">
              <table className="w-full text-xs border-collapse">
                <thead className="sticky top-0 z-10 bg-slate-100/95 dark:bg-slate-800/95 text-slate-600 dark:text-slate-300 uppercase text-[10px] font-black tracking-wider border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="py-2.5 px-3 text-start">#</th>
                    <th className="py-2.5 px-3 text-start">{ur ? 'تاریخ' : 'Date'}</th>
                    <th className="py-2.5 px-3 text-start">{ur ? 'گاہک' : 'Customer'}</th>
                    <th className="py-2.5 px-3 text-end">{ur ? 'کل رقم' : 'Grand Total'}</th>
                    <th className="py-2.5 px-3 text-end">{ur ? 'وصول' : 'Paid'}</th>
                    <th className="py-2.5 px-3 text-end">{ur ? 'بقایا' : 'Balance'}</th>
                    <th className="py-2.5 px-3 text-center">{ur ? 'حالت' : 'Status'}</th>
                    <th className="py-2.5 px-3 text-end">{ur ? 'اعمال' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {filteredInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-16 text-center text-slate-400">
                        <Receipt className="w-10 h-10 mx-auto mb-2 opacity-35" />
                        <p className="font-bold">{ur ? 'کوئی انوائس نہیں ملی' : 'No matching invoices found'}</p>
                      </td>
                    </tr>
                  ) : (
                    filteredInvoices.map((inv) => {
                      const isVoid = inv.status === 'void';
                      const isCredit = !isVoid && (inv.balanceMinor || 0) > 0;
                      return (
                        <tr key={inv.id || inv.invoiceNo} className="hover:bg-emerald-500/5 transition">
                          <td className="py-2.5 px-3 font-mono font-black text-blue-600 dark:text-blue-400">
                            #{inv.invoiceNo}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-500 dark:text-slate-400">
                            {new Date(inv.date).toLocaleDateString('en-PK')}
                          </td>
                          <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white max-w-[180px] truncate">
                            {inv.customerName || 'CASH SALE'}
                          </td>
                          <td className="py-2.5 px-3 text-end font-mono font-bold text-slate-900 dark:text-white">
                            {formatMoney(inv.grandTotalMinor || 0)}
                          </td>
                          <td className="py-2.5 px-3 text-end font-mono text-emerald-600 dark:text-emerald-400">
                            {formatMoney(inv.paidMinor || 0)}
                          </td>
                          <td className="py-2.5 px-3 text-end font-mono font-bold text-rose-600 dark:text-rose-400">
                            {formatMoney(inv.balanceMinor || 0)}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                isVoid
                                  ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                                  : isCredit
                                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                  : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              }`}
                            >
                              {isVoid ? 'Void' : isCredit ? 'Credit' : 'Paid'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => { setSelectedInvoice(inv); setPreviewFormat('a4'); }}
                                className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20 cursor-pointer"
                                title="Preview / Print / QR"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleExportPdf(inv)}
                                className="p-1.5 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 cursor-pointer"
                                title="Export PDF"
                              >
                                <FileDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDuplicateToPos(inv)}
                                className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20 cursor-pointer"
                                title="Duplicate to POS"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingInvoice(inv);
                                  setEditCustomerName(inv.customerName || '');
                                  setEditNotes(inv.notes || '');
                                }}
                                className="p-1.5 rounded-lg bg-slate-500/10 text-slate-600 dark:text-slate-300 hover:bg-slate-500/20 cursor-pointer"
                                title="Edit Details"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              {isCredit && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPayingInvoice(inv);
                                    setPayAmountMajor(String(toMajor(inv.balanceMinor || 0)));
                                    setPayNote('');
                                  }}
                                  className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold hover:bg-emerald-700 cursor-pointer"
                                >
                                  Pay
                                </button>
                              )}
                              {!isVoid && (
                                <button
                                  type="button"
                                  onClick={() => setVoidingInvoice(inv)}
                                  className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                                  title="Void Invoice"
                                >
                                  <AlertOctagon className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: CREATE NEW INVOICE / QUOTATION BUILDER */}
      {activeTab === 'create' && (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-4 overflow-y-auto min-h-0">
          {/* Left: Product Picker + Line Items */}
          <div className="lg:col-span-2 rounded-2xl p-4 bg-white/85 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-white/10 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold">
                {[
                  { id: 'invoice', label: ur ? 'نقد / کارڈ انوائس' : 'Standard Invoice' },
                  { id: 'credit', label: ur ? 'ادھار انوائس' : 'Credit Invoice' },
                  { id: 'quotation', label: ur ? 'کوٹیشن / تخمینہ' : 'Quotation' },
                ].map((dt) => (
                  <button
                    key={dt.id}
                    type="button"
                    onClick={() => setDocType(dt.id as any)}
                    className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                      docType === dt.id
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {dt.label}
                  </button>
                ))}
              </div>

              <select
                value={builderCustomerId}
                onChange={(e) => setBuilderCustomerId(Number(e.target.value))}
                className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} {c.phone ? `(${c.phone})` : ''}</option>
                ))}
              </select>
            </div>

            {/* Product Search & Quick Add */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute start-3 top-2.5" />
              <input
                value={builderProductSearch}
                onChange={(e) => setBuilderProductSearch(e.target.value)}
                placeholder={ur ? 'مصنوعات تلاش کریں اور کلک کر کے شامل کریں…' : 'Search products by name, SKU, or barcode to add…'}
                className="w-full ps-9 pe-3 py-2 text-xs font-medium rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {builderProductMatches.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => addProductToBuilder(p)}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-[11px] font-bold text-emerald-800 dark:text-emerald-300 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{p.name}</span>
                    <span className="font-mono opacity-80">Rs {toMajor(p.salePriceMinor)}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Lines Table */}
            <div className="flex-1 overflow-auto border border-slate-200 dark:border-white/10 rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-slate-100 dark:bg-slate-800 text-[10px] uppercase font-bold text-slate-500">
                  <tr>
                    <th className="p-2 text-start">Item</th>
                    <th className="p-2 text-center w-20">Qty</th>
                    <th className="p-2 text-end w-28">Rate (PKR)</th>
                    <th className="p-2 text-end w-28">Line Total</th>
                    <th className="p-2 w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {builderLines.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-400">
                        Click any product above to build your {docType}.
                      </td>
                    </tr>
                  ) : (
                    builderLines.map((line, idx) => (
                      <tr key={line.productId}>
                        <td className="p-2 font-bold text-slate-800 dark:text-slate-100">{line.description}</td>
                        <td className="p-2">
                          <input
                            type="number"
                            min="0.1"
                            step="any"
                            value={line.qty}
                            onChange={(e) => {
                              const v = Math.max(0.1, Number(e.target.value) || 0.1);
                              setBuilderLines((prev) => prev.map((l, i) => (i === idx ? { ...l, qty: v } : l)));
                            }}
                            className="w-16 text-center px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                          />
                        </td>
                        <td className="p-2 text-end">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={toMajor(line.rateMinor)}
                            onChange={(e) => {
                              const v = toMinor(Math.max(0, Number(e.target.value) || 0));
                              setBuilderLines((prev) => prev.map((l, i) => (i === idx ? { ...l, rateMinor: v } : l)));
                            }}
                            className="w-24 text-end px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                          />
                        </td>
                        <td className="p-2 text-end font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {formatMoney(Math.round(line.qty * line.rateMinor) - line.lineDiscountMinor)}
                        </td>
                        <td className="p-2 text-center">
                          <button
                            type="button"
                            onClick={() => setBuilderLines((prev) => prev.filter((_, i) => i !== idx))}
                            className="p-1 text-rose-500 hover:bg-rose-500/10 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right: Summary & Checkout Panel */}
          <div className="rounded-2xl p-4 bg-white/85 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-white/10 space-y-3 h-fit">
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-500" />
              <span>{ur ? 'بل کا خلاصہ' : 'Document Summary'}</span>
            </h3>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Discount (PKR)</label>
                <input
                  type="number"
                  min="0"
                  value={builderDiscountMajor}
                  onChange={(e) => setBuilderDiscountMajor(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Tax / GST (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={builderTaxPercent}
                  onChange={(e) => setBuilderTaxPercent(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            {docType !== 'quotation' && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Payment Method</label>
                  <select
                    value={builderPaymentMethod}
                    onChange={(e) => setBuilderPaymentMethod(e.target.value as any)}
                    className="w-full px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option value="cash">Cash</option>
                    <option value="card">Card</option>
                    <option value="bank">Bank Transfer</option>
                    <option value="jazzcash">JazzCash</option>
                    <option value="easypaisa">EasyPaisa</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    {docType === 'credit' ? 'Advance Paid (PKR)' : 'Paid Amount (PKR)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder={docType === 'credit' ? '0' : String(toMajor(builderTotals.grandTotalMinor))}
                    value={builderPaidMajor}
                    onChange={(e) => setBuilderPaidMajor(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Notes / Terms</label>
              <textarea
                rows={2}
                value={builderNotes}
                onChange={(e) => setBuilderNotes(e.target.value)}
                placeholder="Delivery instructions or invoice remarks…"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-900 text-white space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>Subtotal</span>
                <span className="font-mono">{formatMoney(builderTotals.subTotalMinor)}</span>
              </div>
              <div className="flex justify-between text-amber-300">
                <span>Discount</span>
                <span className="font-mono">-{formatMoney(builderTotals.discountMinor)}</span>
              </div>
              <div className="flex justify-between text-sky-300">
                <span>Tax</span>
                <span className="font-mono">{formatMoney(builderTotals.taxMinor)}</span>
              </div>
              <div className="flex justify-between text-base font-black text-emerald-400 pt-1.5 border-t border-white/15">
                <span>Grand Total</span>
                <span className="font-mono">{formatMoney(builderTotals.grandTotalMinor)}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={builderSaving || builderLines.length === 0}
              onClick={handleSaveBuilder}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 disabled:opacity-50 text-white text-xs font-black shadow-lg transition cursor-pointer flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {builderSaving
                  ? 'Saving…'
                  : docType === 'quotation'
                  ? 'Save Quotation'
                  : docType === 'credit'
                  ? 'Save Credit Invoice'
                  : 'Complete & Save Invoice'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* TAB: QUOTATIONS */}
      {activeTab === 'quotations' && (
        <div className="flex-1 rounded-2xl p-4 bg-white/85 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-white/10 overflow-y-auto space-y-2">
          {quotations.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400">
              <FileText className="w-10 h-10 mx-auto mb-2 opacity-35" />
              <p className="font-bold">No quotations saved yet.</p>
              <button
                type="button"
                onClick={() => { setDocType('quotation'); setActiveTab('create'); }}
                className="mt-3 px-4 py-1.5 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
              >
                Create First Quotation
              </button>
            </div>
          ) : (
            quotations.map((q) => (
              <div key={q.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50/80 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 text-xs">
                <div>
                  <div className="font-black text-slate-900 dark:text-white">
                    {q.quote_no} — {q.customer_name}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Date: {q.date} • Status: <span className="uppercase font-bold text-indigo-500">{q.status}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-sm">
                    {formatMoney(q.grand_total_minor || 0)}
                  </span>
                  {q.status !== 'converted' && (
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await (window as any).api?.quotations?.convert?.(q.id);
                        if (res?.ok) {
                          showToast('Quotation converted to live Invoice!', 'success');
                          loadAll();
                        }
                      }}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" /> Convert to Invoice
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* MODAL: LIVE A4 / 80mm / 58mm PREVIEW + QR + PDF + THERMAL STUDIO */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-950 text-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-white/15">
            {/* Studio Header */}
            <div className="px-5 py-3.5 bg-slate-900 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-emerald-400" />
                <span className="font-black text-sm">Invoice #{selectedInvoice.invoiceNo}</span>
                <div className="flex items-center bg-slate-800 p-0.5 rounded-lg text-[11px] font-bold ms-2">
                  {(['a4', '80mm', '58mm'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setPreviewFormat(fmt)}
                      className={`px-2.5 py-1 rounded uppercase cursor-pointer ${
                        previewFormat === fmt ? 'bg-emerald-600 text-white' : 'text-slate-400'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>
              <button onClick={() => setSelectedInvoice(null)} className="p-1 hover:bg-white/15 rounded-full cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Live Paper Preview */}
            <div className="flex-1 overflow-y-auto p-6 bg-slate-900/70 flex justify-center">
              <div
                className={`bg-white text-slate-900 rounded-xl shadow-2xl p-6 transition-all ${
                  previewFormat === 'a4' ? 'w-full max-w-2xl' : previewFormat === '80mm' ? 'w-[340px]' : 'w-[250px] p-4'
                }`}
              >
                <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3 mb-3">
                  <div className="flex items-center gap-3">
                    <img src={defaultLogo} alt={storeName} className="w-12 h-12 rounded-full object-cover border border-emerald-600" />
                    <div>
                      <div className="font-black text-base tracking-tight">{storeName}</div>
                      <div className="text-[11px] text-slate-500">{storeAddress} • {storePhone}</div>
                    </div>
                  </div>
                  <div className="text-end">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Invoice</div>
                    <div className="font-mono font-black text-lg">#{selectedInvoice.invoiceNo}</div>
                  </div>
                </div>

                <div className="flex justify-between text-xs mb-3 text-slate-600">
                  <div>
                    <strong>Customer:</strong> {selectedInvoice.customerName || 'CASH SALE'}
                  </div>
                  <div className="font-mono">{new Date(selectedInvoice.date).toLocaleString('en-PK')}</div>
                </div>

                <table className="w-full text-xs border-collapse mb-4">
                  <thead>
                    <tr className="border-y border-slate-300 text-slate-500 text-[10px] uppercase">
                      <th className="py-1.5 text-start">Item</th>
                      <th className="py-1.5 text-center">Qty</th>
                      <th className="py-1.5 text-end">Rate</th>
                      <th className="py-1.5 text-end">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(selectedInvoice.items || []).map((it, idx) => (
                      <tr key={idx}>
                        <td className="py-1.5 font-semibold">{it.description}</td>
                        <td className="py-1.5 text-center font-mono">{it.qty}</td>
                        <td className="py-1.5 text-end font-mono">{formatMoney(it.rateMinor)}</td>
                        <td className="py-1.5 text-end font-mono font-bold">{formatMoney(it.lineTotalMinor)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="border-t border-slate-300 pt-2.5 flex items-end justify-between gap-4">
                  <div className="flex items-center gap-2 text-[10px] text-slate-500">
                    <QrCode className="w-10 h-10 text-slate-800 shrink-0" />
                    <div>
                      <div className="font-bold text-slate-700">Verified Digital Receipt</div>
                      <div className="font-mono">INV-{selectedInvoice.invoiceNo}</div>
                      <div>{selectedInvoice.paymentType?.toUpperCase()}</div>
                    </div>
                  </div>

                  <div className="w-48 space-y-1 text-xs">
                    <div className="flex justify-between"><span>Subtotal</span><span className="font-mono">{formatMoney(selectedInvoice.subTotalMinor)}</span></div>
                    {(selectedInvoice.discountMinor || 0) > 0 && (
                      <div className="flex justify-between text-rose-600"><span>Discount</span><span className="font-mono">-{formatMoney(selectedInvoice.discountMinor)}</span></div>
                    )}
                    <div className="flex justify-between font-black text-sm border-t border-slate-900 pt-1">
                      <span>Total</span>
                      <span className="font-mono">{formatMoney(selectedInvoice.grandTotalMinor)}</span>
                    </div>
                    <div className="flex justify-between text-emerald-700 font-bold">
                      <span>Paid</span>
                      <span className="font-mono">{formatMoney(selectedInvoice.paidMinor || 0)}</span>
                    </div>
                    {(selectedInvoice.balanceMinor || 0) > 0 && (
                      <div className="flex justify-between text-rose-600 font-bold">
                        <span>Balance Due</span>
                        <span className="font-mono">{formatMoney(selectedInvoice.balanceMinor)}</span>
                      </div>
                    )}
                  </div>
                </div>

                {paymentHistory.length > 0 && (
                  <div className="mt-4 pt-2 border-t border-dashed border-slate-300 text-[11px] text-slate-600">
                    <strong>Payment History:</strong>{' '}
                    {paymentHistory.map((p: any, i: number) => (
                      <span key={i} className="me-3 font-mono">
                        {String(p.method || 'cash').toUpperCase()} {formatMoney(p.amount_minor || 0)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Studio Footer Actions */}
            <div className="px-5 py-3 bg-slate-900 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => handleDuplicateToPos(selectedInvoice)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-500/15 border border-blue-400/30 text-blue-300 text-xs font-bold cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" /> Duplicate to POS
              </button>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleExportPdf(selectedInvoice)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-black cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" /> Export PDF
                </button>
                <button
                  type="button"
                  onClick={() => handlePrintA4(selectedInvoice)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/10 border border-white/15 text-white text-xs font-bold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Print A4
                </button>
                <button
                  type="button"
                  disabled={isPrintingThermal}
                  onClick={() => handlePrintThermal(selectedInvoice, previewFormat === '58mm' ? '58mm' : '80mm')}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Print {previewFormat === '58mm' ? '58mm' : '80mm'} Thermal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: EDIT META */}
      {editingInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="bg-slate-900 px-5 py-3.5 text-white flex justify-between items-center">
              <h3 className="text-sm font-bold">Edit Invoice #{editingInvoice.invoiceNo}</h3>
              <button onClick={() => setEditingInvoice(null)} className="p-1 hover:bg-white/20 rounded-full"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-3">
              <div>
                <label className="block text-xs font-bold mb-1">Customer Name</label>
                <input value={editCustomerName} onChange={(e) => setEditCustomerName(e.target.value)} className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Notes</label>
                <textarea rows={3} value={editNotes} onChange={(e) => setEditNotes(e.target.value)} className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <div className="flex justify-end gap-2">
                <button onClick={() => setEditingInvoice(null)} className="px-4 py-1.5 rounded-lg border text-xs font-bold">Cancel</button>
                <button onClick={handleSaveEditMeta} className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold">Save</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: RECEIVE CREDIT PAYMENT */}
      {payingInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="bg-emerald-700 px-5 py-3.5 text-white flex justify-between items-center">
              <h3 className="text-sm font-bold">Receive Credit Payment — #{payingInvoice.invoiceNo}</h3>
              <button onClick={() => setPayingInvoice(null)} className="p-1 hover:bg-white/20 rounded-full"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-3">
              <div className="text-xs text-slate-600 dark:text-slate-300">
                Customer: <strong>{payingInvoice.customerName}</strong> • Due: <strong className="text-rose-600">{formatMoney(payingInvoice.balanceMinor)}</strong>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Amount Received (PKR)</label>
                <input type="number" min="1" value={payAmountMajor} onChange={(e) => setPayAmountMajor(e.target.value)} className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Reference / Note</label>
                <input value={payNote} onChange={(e) => setPayNote(e.target.value)} placeholder="Cash / Bank receipt #" className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <div className="flex justify-end gap-2">
                <button onClick={() => setPayingInvoice(null)} className="px-4 py-1.5 rounded-lg border text-xs font-bold">Cancel</button>
                <button onClick={handleReceiveCreditPayment} className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold">Record Payment</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: VOID CONFIRM */}
      {voidingInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="bg-rose-600 px-5 py-3.5 text-white flex justify-between items-center">
              <h3 className="text-sm font-bold">Void Invoice #{voidingInvoice.invoiceNo}</h3>
              <button onClick={() => setVoidingInvoice(null)} className="p-1 hover:bg-white/20 rounded-full"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-3">
              <p className="text-xs text-slate-600 dark:text-slate-300">This reverses the sale, restores stock, and records an audit log.</p>
              <input value={voidReason} onChange={(e) => setVoidReason(e.target.value)} className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
              <div className="flex justify-end gap-2">
                <button onClick={() => setVoidingInvoice(null)} className="px-4 py-1.5 rounded-lg border text-xs font-bold">Cancel</button>
                <button onClick={handleVoidConfirm} className="px-4 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold">Confirm Void</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
