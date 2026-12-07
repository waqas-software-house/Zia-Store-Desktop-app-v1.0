// src/features/sales/SalesScreen.tsx - Sales History, Invoices Registry & Returns
import React, { useState, useEffect, useMemo } from 'react';
import jameelFontUrl from '../../../assets/fonts/JameelNooriNastaleeq.ttf';
import {
  TrendingUp,
  Search,
  Filter,
  Eye,
  RotateCcw,
  Printer,
  FileText,
  DollarSign,
  Calendar,
  X,
  CheckCircle2,
  AlertOctagon,
  Copy,
  Receipt,
  MapPin,
  Phone,
  User,
  ShoppingBag,
  CreditCard,
  CheckCheck,
  QrCode,
  Store,
} from 'lucide-react';
import { appApi } from '../../shared/api';
import { formatMoney, toMajor } from '../../../shared/money';
import { useToast } from '../../shared/ui/Toast';
import { KpiCard } from '../../shared/ui/KpiCard';
import { useI18n } from '../../shared/hooks/useI18n';
import { invoiceText, invoicePayment, invoiceStatus } from './invoiceLanguage';
import { generateInvoicePrintHtml } from './invoicePrintTemplate';
import { usePosStore } from '../pos/posStore';
import type { Invoice } from '../../../shared/types';

export const SalesScreen: React.FC = () => {
  const { showToast } = useToast();
  const { language, isRtl } = useI18n();
  const tr = invoiceText(language);
  const { addItem, clearCart } = usePosStore();

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'credit' | 'void'>('all');
  const [thermalWidth, setThermalWidth] = useState<'80mm' | '58mm'>('80mm');
  const [paymentHistory, setPaymentHistory] = useState<any[]>([]);
  const [isEditMetaOpen, setIsEditMetaOpen] = useState(false);
  const [editCustomerName, setEditCustomerName] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [quotations, setQuotations] = useState<any[]>([]);
  const [isQuotesModalOpen, setIsQuotesModalOpen] = useState(false);

  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [isVoidModalOpen, setIsVoidModalOpen] = useState(false);
  const [voidReason, setVoidReason] = useState('Customer cancellation');
  const [isPrintingThermal, setIsPrintingThermal] = useState(false);
  const [isThermalPrinted, setIsThermalPrinted] = useState(false);
  const [logoSrc, setLogoSrc] = useState<string | null>(null);

  // Load store logo once on mount for receipt preview
  useEffect(() => {
    fetch('./logo.jpg')
      .then((r) => r.blob())
      .then((blob) => {
        const reader = new FileReader();
        reader.onloadend = () => setLogoSrc(reader.result as string);
        reader.readAsDataURL(blob);
      })
      .catch(() => setLogoSrc(null));
  }, []);

  const handlePrintThermal = async (widthOverride?: '58mm' | '80mm') => {
    if (!selectedInvoice || isPrintingThermal) return;
    const width = widthOverride || thermalWidth;
    setIsPrintingThermal(true);
    showToast(`${tr("Sending to 80mm thermal printer...")} (${width})`, 'info');

    try {
      const res = await appApi.print.printThermalReceipt({
        invoiceData: {
          language,
          paperWidth: width,
          invoiceNo: selectedInvoice.invoiceNo,
          date: new Date(selectedInvoice.date).toLocaleDateString('en-PK'),
          time: new Date(selectedInvoice.date).toLocaleTimeString('en-PK'),
          customerName: selectedInvoice.customerName,
          items: (selectedInvoice.items || []).map(item => ({
            name: item.description, qty: item.qty, rate: toMajor(item.rateMinor), total: toMajor(item.lineTotalMinor),
          })),
          subtotal: toMajor(selectedInvoice.subTotalMinor),
          discount: toMajor(selectedInvoice.discountMinor),
          tax: toMajor(selectedInvoice.taxMinor),
          grandTotal: toMajor(selectedInvoice.grandTotalMinor),
          paidAmount: toMajor(selectedInvoice.paidMinor ?? selectedInvoice.grandTotalMinor),
          paymentMethod: selectedInvoice.paymentType,
          changeAmount: toMajor(selectedInvoice.changeReturnedMinor ?? 0),
          dueAmount: toMajor(selectedInvoice.balanceMinor),
        },
      });

      if (res.ok && res.data?.success) {
        setIsThermalPrinted(true);
        showToast(`${width} ${tr("80mm Receipt printed successfully!")}`, 'success');
        setTimeout(() => setIsThermalPrinted(false), 3000);
      } else {
        const msg = res.data?.error || res.error || tr("Failed to print thermal receipt");
        showToast(msg, 'error');
      }
    } catch (err: any) {
      showToast(err.message || tr("Thermal printing error"), 'error');
    } finally {
      setIsPrintingThermal(false);
    }
  };

  const handleExportPdf = async () => {
    if (!selectedInvoice) return;
    const resolvedFontUrl = (() => {
      try { return new URL(jameelFontUrl, window.location.href).href; } catch { return jameelFontUrl; }
    })();
    const html = generateInvoicePrintHtml(selectedInvoice, language, resolvedFontUrl, logoSrc);
    const res = await appApi.erp.exportPdf(html, `ZiaStore_Invoice_${selectedInvoice.invoiceNo}.pdf`);
    if (res.ok && !res.data?.canceled) {
      showToast(isRtl ? 'پی ڈی ایف انوائس محفوظ ہو گئی' : `Invoice #${selectedInvoice.invoiceNo} exported to PDF!`, 'success');
    } else if (!res.ok) {
      showToast(res.error || 'PDF export failed', 'error');
    }
  };

  const handleDuplicateToPos = (inv: Invoice) => {
    clearCart();
    for (const item of inv.items || []) {
      addItem({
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
      } as any, item.qty);
    }
    showToast(isRtl ? `بل #${inv.invoiceNo} کی اشیاء پی او ایس کارٹ میں شامل ہو گئیں` : `Invoice #${inv.invoiceNo} items duplicated into POS Cart!`, 'success');
  };

  const handleSaveMeta = async () => {
    if (!selectedInvoice?.id) return;
    const res = await appApi.erp.updateInvoiceMeta(selectedInvoice.id, {
      customerName: editCustomerName,
      notes: editNotes,
    });
    if (res.ok) {
      showToast(isRtl ? 'انوائس کی تفصیلات اپڈیٹ ہو گئیں' : 'Invoice details updated', 'success');
      setSelectedInvoice({ ...selectedInvoice, customerName: editCustomerName, notes: editNotes });
      setIsEditMetaOpen(false);
      loadInvoices();
    } else {
      showToast(res.error || 'Failed to update invoice', 'error');
    }
  };

  const openQuotations = async () => {
    setIsQuotesModalOpen(true);
    const qApi = (window as any).api?.quotations;
    if (qApi?.getAll) {
      const res = await qApi.getAll();
      if (res.ok && Array.isArray(res.data)) setQuotations(res.data);
    }
  };

  useEffect(() => {
    if (isReceiptModalOpen && selectedInvoice?.id) {
      appApi.erp.getInvoicePaymentHistory(selectedInvoice.id).then((res) => {
        if (res.ok && Array.isArray(res.data)) setPaymentHistory(res.data);
        else setPaymentHistory([]);
      }).catch(() => setPaymentHistory([]));
    }
  }, [isReceiptModalOpen, selectedInvoice]);

  /**
   * Prints ONLY the invoice content in a dedicated popup window.
   * Opens a hidden window, writes styled receipt HTML, triggers print, then closes.
   */
  const handleNormalPrint = () => {
    if (!selectedInvoice) return;

    const resolvedFontUrl = (() => {
      try {
        return new URL(jameelFontUrl, window.location.href).href;
      } catch {
        return jameelFontUrl;
      }
    })();

    const html = generateInvoicePrintHtml(selectedInvoice, language, resolvedFontUrl, logoSrc);

    const printWin = window.open('', '_blank', 'width=700,height=900,scrollbars=yes');
    if (!printWin) {
      showToast(tr("Popup blocked — allow popups and try again"), 'error');
      return;
    }
    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
    // Wait for images/fonts to load then print
    printWin.onload = () => {
      setTimeout(() => {
        printWin.focus();
        printWin.print();
        setTimeout(() => printWin.close(), 1000);
      }, 300);
    };
    showToast(tr("Opening print dialog for invoice..."), 'info');
  };

  const loadInvoices = async () => {
    setIsLoading(true);
    try {
      const res = await appApi.invoices.getRecent();
      if (res.ok && res.data) {
        setInvoices(res.data);
      }
    } catch {
      showToast(tr("Failed to load invoices"), 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadInvoices();
  }, []);

  // Filtered invoices
  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      if (statusFilter === 'credit') {
        if (inv.status !== 'completed' || (inv.balanceMinor || 0) <= 0) return false;
      } else if (statusFilter !== 'all' && inv.status !== statusFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesNo = String(inv.invoiceNo).includes(q);
        const matchesCustomer = (inv.customerName || '').toLowerCase().includes(q);
        return matchesNo || matchesCustomer;
      }
      return true;
    });
  }, [invoices, statusFilter, searchQuery]);

  // Aggregate metrics
  const salesMetrics = useMemo(() => {
    let completedCount = 0;
    let totalRevenueMinor = 0;
    let totalDiscountMinor = 0;
    let voidCount = 0;

    for (const inv of invoices) {
      if (inv.status === 'completed') {
        completedCount++;
        totalRevenueMinor += inv.grandTotalMinor;
        totalDiscountMinor += inv.discountMinor || 0;
      } else if (inv.status === 'void') {
        voidCount++;
      }
    }

    const avgBasketMinor = completedCount > 0 ? Math.round(totalRevenueMinor / completedCount) : 0;

    return {
      completedCount,
      totalRevenueMinor,
      totalDiscountMinor,
      voidCount,
      avgBasketMinor,
    };
  }, [invoices]);

  // Void an invoice
  const handleVoidInvoice = async () => {
    if (!selectedInvoice) return;
    try {
      const res = await appApi.invoices.void(selectedInvoice.id || selectedInvoice.invoiceNo, voidReason);
      if (res.ok) {
        showToast(`${tr("Invoice")} ⁦#${selectedInvoice.invoiceNo}⁩ ${tr("voided")}`, 'success');
        setIsVoidModalOpen(false);
        loadInvoices();
      } else {
        showToast(res.error || tr("Failed to void invoice"), 'error');
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div lang={language} dir={isRtl ? 'rtl' : 'ltr'} className="flex-1 flex flex-col overflow-hidden p-3 gap-3 bg-[#F3F6FB]">
      {/* 1. TOP SALES METRICS */}
      <div className="grid grid-cols-4 gap-3 shrink-0">
        <KpiCard
          variant="emerald"
          title={tr("Total Sales Revenue")}
          value={formatMoney(salesMetrics.totalRevenueMinor)}
          unit="PKR"
          icon={<DollarSign className="w-5 h-5" />}
          subtitle={<><bdi dir="ltr">{salesMetrics.completedCount}</bdi> {tr("completed invoices")}</>}
        />
        <KpiCard
          variant="blue"
          title={tr("Invoices Completed")}
          value={salesMetrics.completedCount}
          icon={<FileText className="w-5 h-5" />}
          subtitle={tr("Successfully processed sales")}
        />
        <KpiCard
          variant="indigo"
          title={tr("Average Basket Size")}
          value={formatMoney(salesMetrics.avgBasketMinor)}
          unit="PKR"
          icon={<Receipt className="w-5 h-5" />}
          subtitle={tr("Per transaction ticket value")}
        />
        <KpiCard
          variant="rose"
          title={tr("Voided Invoices")}
          value={salesMetrics.voidCount}
          icon={<AlertOctagon className="w-5 h-5" />}
          subtitle={tr("Cancelled / reversed orders")}
          badge={salesMetrics.voidCount > 0 ? { text: tr("Action Required"), variant: 'danger' } : { text: tr("Clean"), variant: 'success' }}
        />
      </div>

      {/* 2. FILTER & SEARCH BAR */}
      <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tr("Search by invoice number or customer name...")}
              className="w-full ps-9 pe-4 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50/50 dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1 rounded-md transition ${statusFilter === 'all' ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-2xs font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
            >
              {tr("All Invoices")} <bdi dir="ltr">({invoices.length})</bdi>
            </button>
            <button
              onClick={() => setStatusFilter('completed')}
              className={`px-3 py-1 rounded-md transition ${statusFilter === 'completed' ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-2xs font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
            >
              {tr("Completed")} <bdi dir="ltr">({salesMetrics.completedCount})</bdi>
            </button>
            <button
              onClick={() => setStatusFilter('credit')}
              className={`px-3 py-1 rounded-md transition ${statusFilter === 'credit' ? 'bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-300 shadow-2xs font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
            >
              {isRtl ? 'ادھار بل' : 'Credit'} <bdi dir="ltr">({invoices.filter(i => i.status === 'completed' && (i.balanceMinor || 0) > 0).length})</bdi>
            </button>
            <button
              onClick={() => setStatusFilter('void')}
              className={`px-3 py-1 rounded-md transition ${statusFilter === 'void' ? 'bg-white dark:bg-slate-700 text-red-700 dark:text-red-300 shadow-2xs font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
            >
              {tr("Voided")} <bdi dir="ltr">({salesMetrics.voidCount})</bdi>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openQuotations}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold rounded-lg transition border border-indigo-200 dark:border-indigo-800 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{isRtl ? 'کوٹیشنز' : 'Quotations'}</span>
          </button>
          <button
            onClick={loadInvoices}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-lg transition border border-slate-200 dark:border-slate-700"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{tr("Refresh List")}</span>
          </button>
        </div>
      </div>

      {/* 3. INVOICES DATA TABLE */}
      <div className="flex-1 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden flex flex-col">
        {/* Table Header Band */}
        <div className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 grid grid-cols-12 px-4 py-2.5 text-[11px] font-black text-slate-700 dark:text-slate-300 tracking-wider uppercase shrink-0">
          <div className="col-span-1">{tr("Inv #")}</div>
          <div className="col-span-2">{tr("Date / Time")}</div>
          <div className="col-span-3">{tr("Customer")}</div>
          <div className="col-span-1 text-center">{tr("Items")}</div>
          <div className="col-span-2 text-end">{tr("Grand Total")}</div>
          <div className="col-span-1 text-center">{tr("Payment")}</div>
          <div className="col-span-1 text-center">{tr("Status")}</div>
          <div className="col-span-1 text-center">{tr("Actions")}</div>
        </div>

        {/* Table Body */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {isLoading ? (
            <div className="text-center py-16 text-slate-400 font-medium text-sm">
              {tr("Loading sales history...")}
            </div>
          ) : filteredInvoices.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <Receipt className="w-12 h-12 mx-auto mb-2 opacity-40 text-slate-400" />
              <p className="font-semibold text-sm">{tr("No sales invoices found.")}</p>
              <p className="text-xs text-slate-400 mt-1">{tr("Completed sales will automatically appear here.")}</p>
            </div>
          ) : (
            filteredInvoices.map((inv) => {
              const isVoid = inv.status === 'void';
              return (
                <div
                  key={inv.id || inv.invoiceNo}
                  className={`grid grid-cols-12 px-4 py-2.5 items-center text-xs font-medium transition hover:bg-blue-50/50 ${
                    isVoid ? 'bg-red-50/40 text-slate-400' : ''
                  }`}
                >
                  <div className="col-span-1 font-mono font-extrabold text-blue-900">
                    <bdi dir="ltr">#{inv.invoiceNo}</bdi>
                  </div>
                  <div className="col-span-2 text-slate-500 font-mono text-[11px]">
                    <bdi dir="ltr">{new Date(inv.date || inv.createdAt || Date.now()).toLocaleString('en-PK')}</bdi>
                  </div>
                  <div className="col-span-3 font-bold text-slate-900 truncate">
                    <bdi>{inv.customerName || tr("CASH SALE")}</bdi>
                  </div>
                  <div className="col-span-1 text-center font-mono font-bold text-slate-700">
                    {inv.totalQty}
                  </div>
                  <div className="col-span-2 text-end font-extrabold text-slate-900">
                    <div><bdi dir="ltr" className="font-mono">{formatMoney(inv.grandTotalMinor)} <span className="text-[10px] font-normal">PKR</span></bdi></div>
                    {inv.cashReceivedMinor !== undefined && inv.cashReceivedMinor !== null && (
                      <div className="text-[10px] text-slate-500 font-normal">
                        {tr("Recv")}: <bdi dir="ltr">{formatMoney(inv.cashReceivedMinor)}</bdi>
                        {inv.changeReturnedMinor ? <> • {tr('Chg')}: <bdi dir="ltr">{formatMoney(inv.changeReturnedMinor)}</bdi></> : ''}
                      </div>
                    )}
                  </div>
                  <div className="col-span-1 text-center">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                      {invoicePayment(inv.paymentType, language)}
                    </span>
                  </div>
                  <div className="col-span-1 text-center">
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        isVoid
                          ? 'bg-red-100 text-red-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {invoiceStatus(inv.status, language)}
                    </span>
                  </div>
                  <div className="col-span-1 flex items-center justify-center gap-1.5">
                    <button
                      onClick={() => {
                        setSelectedInvoice(inv);
                        setIsReceiptModalOpen(true);
                      }}
                      className="p-1 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded transition"
                      title={tr("View Receipt")}
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    {!isVoid && (
                      <button
                        onClick={() => {
                          setSelectedInvoice(inv);
                          setIsVoidModalOpen(true);
                        }}
                        className="p-1 text-slate-400 hover:text-red-600 hover:bg-slate-100 rounded transition"
                        title={tr("Void Invoice")}
                      >
                        <AlertOctagon className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL: PREMIUM THERMAL RECEIPT PREVIEW                                    */}
      {/* ========================================================================= */}
      {isReceiptModalOpen && selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(10,15,30,0.75)', backdropFilter: 'blur(8px)' }}>
          <div style={{
            width: '100%',
            maxWidth: '380px',
            borderRadius: '20px',
            overflow: 'hidden',
            boxShadow: '0 32px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.08)',
            background: '#0f1623',
            display: 'flex',
            flexDirection: 'column',
            maxHeight: '92vh',
          }}>

            {/* ── Header Bar ── */}
            <div style={{
              background: 'linear-gradient(135deg, #16a34a 0%, #15803d 50%, #166534 100%)',
              padding: '14px 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexShrink: 0,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  background: 'rgba(255,255,255,0.18)',
                  borderRadius: 10,
                  padding: '6px 8px',
                  display: 'flex',
                  alignItems: 'center',
                }}>
                  <Receipt style={{ width: 16, height: 16, color: '#fff' }} />
                </div>
                <div>
                  <div style={{ color: '#fff', fontWeight: 800, fontSize: 14, letterSpacing: 0.3 }}>
                    {tr("Invoice")} <bdi dir="ltr">#{selectedInvoice.invoiceNo}</bdi>
                  </div>
                  <div dir="ltr" style={{ color: 'rgba(255,255,255,0.7)', fontSize: 11, marginTop: 1 }}>
                    {new Date(selectedInvoice.date).toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </div>
                </div>
              </div>
              <button
                aria-label={tr("Close")}
                onClick={() => setIsReceiptModalOpen(false)}
                style={{
                  background: 'rgba(255,255,255,0.15)',
                  border: 'none',
                  borderRadius: 8,
                  padding: '6px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  transition: 'background 0.15s',
                }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.28)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.15)')}
              >
                <X style={{ width: 16, height: 16, color: '#fff' }} />
              </button>
            </div>

            {/* ── Receipt Paper ── */}
            <div style={{ overflowY: 'auto', flex: 1, padding: '0 16px 12px' }}>
              {/* Paper card */}
              <div style={{
                background: '#fff',
                borderRadius: '0 0 16px 16px',
                overflow: 'hidden',
                boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                fontFamily: isRtl ? undefined : "'Courier New', Courier, monospace",
              }}>

                {/* ── Store Branding ── */}
                <div style={{
                  background: 'linear-gradient(160deg, #f0fdf4 0%, #dcfce7 100%)',
                  borderBottom: '2px dashed #86efac',
                  padding: '18px 16px 14px',
                  textAlign: 'center',
                }}>
                  {/* Logo */}
                  {logoSrc ? (
                    <div style={{ marginBottom: 10 }}>
                      <img
                        src={logoSrc}
                        alt={tr("Zia Store Logo")}
                        style={{
                          height: 72,
                          width: 72,
                          objectFit: 'contain',
                          borderRadius: '50%',
                          border: '3px solid #16a34a',
                          boxShadow: '0 4px 16px rgba(22,163,74,0.25)',
                          background: '#fff',
                          padding: 2,
                        }}
                      />
                    </div>
                  ) : (
                    <div style={{
                      width: 64,
                      height: 64,
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg,#16a34a,#15803d)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 10px',
                    }}>
                      <Store style={{ width: 32, height: 32, color: '#fff' }} />
                    </div>
                  )}
                  <div style={{ fontSize: 15, fontWeight: 900, letterSpacing: 1.5, color: '#14532d', textTransform: 'uppercase' }}>
                    <bdi dir="ltr" lang="en">ZIA STORE MALAKAND</bdi>
                  </div>
                  <div lang="ur" dir="rtl" style={{ fontSize: 12, color: '#166534', fontWeight: 700, marginTop: 2, letterSpacing: 0.5, fontFamily: 'Tahoma, sans-serif' }}>
                    ضیاء اسٹور مالاکنڈ
                  </div>
                  <div style={{ fontSize: 10, color: '#4ade80', fontWeight: 600, marginTop: 3, letterSpacing: 2, textTransform: 'uppercase' }}>
                    {tr("Fresh · Quality · Everyday")}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 8, flexWrap: 'wrap' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: '#166534' }}>
                      <MapPin style={{ width: 9, height: 9 }} />
                      {tr("Main Bazaar, Malakand, KPK")}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: '#166534' }}>
                      <Phone style={{ width: 9, height: 9 }} />
                      <bdi dir="ltr">+92 300 1234567</bdi>
                    </span>
                  </div>
                </div>

                {/* ── Invoice Meta ── */}
                <div style={{ padding: '10px 14px', borderBottom: '1px dashed #d1fae5', background: '#f9fafb' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: 11, color: '#6b7280', fontWeight: 600 }}>{tr("Invoice No.")}</span>
                    <span style={{ fontSize: 11, fontWeight: 900, color: '#111827' }}><bdi dir="ltr">#{selectedInvoice.invoiceNo}</bdi></span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: 11, color: '#6b7280', fontWeight: 600 }}>{tr("Date & Time")}</span>
                    <span dir="ltr" style={{ fontSize: 11, fontWeight: 700, color: '#374151' }}>
                      {new Date(selectedInvoice.date).toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#6b7280', fontWeight: 600 }}>
                      <User style={{ width: 10, height: 10 }} />
                      {tr("Customer")}
                    </span>
                    <span style={{
                      fontSize: 11,
                      fontWeight: 800,
                      color: '#1d4ed8',
                      background: '#eff6ff',
                      borderRadius: 6,
                      padding: '2px 8px',
                    }}>
                      <bdi>{selectedInvoice.customerName || tr("CASH SALE")}</bdi>
                    </span>
                  </div>
                </div>

                {/* ── Items Table ── */}
                <div style={{ padding: '10px 14px 6px' }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    marginBottom: 8,
                    paddingBottom: 6,
                    borderBottom: '2px solid #f3f4f6',
                  }}>
                    <ShoppingBag style={{ width: 12, height: 12, color: '#6b7280' }} />
                    <span style={{ fontSize: 10, fontWeight: 800, color: '#374151', letterSpacing: 1.2, textTransform: 'uppercase' }}>{tr("Purchased Items")}</span>
                  </div>

                  {/* Column headers */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 40px 50px 60px', gap: '0 4px', marginBottom: 4 }}>
                    <span style={{ fontSize: 9, fontWeight: 800, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: 0.8 }}>{tr("Item")}</span>
                    <span style={{ fontSize: 9, fontWeight: 800, color: '#9ca3af', textAlign: 'center', textTransform: 'uppercase', letterSpacing: 0.8 }}>{tr("Qty")}</span>
                    <span style={{ fontSize: 9, fontWeight: 800, color: '#9ca3af', textAlign: 'end', textTransform: 'uppercase', letterSpacing: 0.8 }}>{tr("Rate")}</span>
                    <span style={{ fontSize: 9, fontWeight: 800, color: '#9ca3af', textAlign: 'end', textTransform: 'uppercase', letterSpacing: 0.8 }}>{tr("Total")}</span>
                  </div>

                  {selectedInvoice.items?.map((it, idx) => (
                    <div key={idx} style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 40px 50px 60px',
                      gap: '0 4px',
                      padding: '5px 0',
                      borderBottom: idx < (selectedInvoice.items?.length ?? 0) - 1 ? '1px dotted #e5e7eb' : 'none',
                      alignItems: 'center',
                    }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: '#111827', wordBreak: 'break-word' }}><bdi>{it.description}</bdi></span>
                      <span dir="ltr" style={{ fontSize: 11, color: '#374151', textAlign: 'center', fontWeight: 700 }}>{it.qty}</span>
                      <span dir="ltr" style={{ fontSize: 10, color: '#6b7280', textAlign: 'end' }}>
                        {it.rateMinor ? formatMoney(it.rateMinor) : '—'}
                      </span>
                      <span dir="ltr" style={{ fontSize: 11, fontWeight: 800, color: '#111827', textAlign: 'end' }}>
                        {formatMoney(it.lineTotalMinor)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* ── Totals ── */}
                <div style={{
                  margin: '6px 14px 0',
                  borderTop: '2px dashed #d1fae5',
                  paddingTop: 10,
                }}>
                  {/* Subtotal */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                    <span style={{ fontSize: 11, color: '#6b7280' }}>{tr("Subtotal")}</span>
                    <span dir="ltr" style={{ fontSize: 11, fontWeight: 700, color: '#374151' }}>Rs. {toMajor(selectedInvoice.subTotalMinor)}</span>
                  </div>

                  {selectedInvoice.discountMinor > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                      <span style={{ fontSize: 11, color: '#dc2626' }}>{tr("Discount")}</span>
                      <span dir="ltr" style={{ fontSize: 11, fontWeight: 700, color: '#dc2626' }}>− Rs. {toMajor(selectedInvoice.discountMinor)}</span>
                    </div>
                  )}

                  {/* Grand Total Banner */}
                  <div style={{
                    background: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)',
                    borderRadius: 10,
                    padding: '10px 14px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    margin: '8px 0',
                    boxShadow: '0 4px 12px rgba(22,163,74,0.3)',
                  }}>
                    <span style={{ fontSize: 12, fontWeight: 800, color: '#fff', letterSpacing: 0.5 }}>{tr("GRAND TOTAL (کل رقم)")}</span>
                    <span dir="ltr" style={{ fontSize: 16, fontWeight: 900, color: '#fff', letterSpacing: 0.5 }}>Rs. {toMajor(selectedInvoice.grandTotalMinor)}</span>
                  </div>

                  {/* Paid row */}
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 5,
                  }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#374151' }}>
                      <CreditCard style={{ width: 11, height: 11, color: '#16a34a' }} />
                      {tr("Paid")} ({invoicePayment(selectedInvoice.paymentType || 'Cash', language)})
                    </span>
                    <span dir="ltr" style={{ fontSize: 12, fontWeight: 800, color: '#16a34a' }}>Rs. {toMajor(selectedInvoice.paidMinor ?? selectedInvoice.grandTotalMinor)}</span>
                  </div>

                  {/* Cash Received and Change To Return */}
                  {(selectedInvoice as any).cashReceivedMinor !== undefined && (selectedInvoice as any).cashReceivedMinor !== null && (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontSize: 11, color: '#4b5563' }}>{tr("Cash Received (وصول رقم)")}</span>
                        <span dir="ltr" style={{ fontSize: 11, fontWeight: 700, color: '#111827' }}>Rs. {toMajor((selectedInvoice as any).cashReceivedMinor)}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: '#15803d' }}>{tr("Change Returned (واپسی)")}</span>
                        <span dir="ltr" style={{ fontSize: 11, fontWeight: 800, color: '#15803d' }}>Rs. {toMajor((selectedInvoice as any).changeReturnedMinor || 0)}</span>
                      </div>
                    </>
                  )}

                  {/* Status badge */}
                  <div style={{ display: 'flex', justifyContent: 'center', margin: '8px 0' }}>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      background: selectedInvoice.status === 'void' ? '#fef2f2' : '#f0fdf4',
                      color: selectedInvoice.status === 'void' ? '#dc2626' : '#16a34a',
                      border: `1px solid ${selectedInvoice.status === 'void' ? '#fecaca' : '#bbf7d0'}`,
                      borderRadius: 20,
                      padding: '4px 14px',
                      fontSize: 10,
                      fontWeight: 800,
                      letterSpacing: 0.8,
                      textTransform: 'uppercase',
                    }}>
                      <CheckCheck style={{ width: 11, height: 11 }} />
                      {selectedInvoice.status === 'void' ? tr('VOIDED') : selectedInvoice.status === 'completed' ? tr('PAID & COMPLETED') : invoiceStatus(selectedInvoice.status, language)}
                    </span>
                  </div>
                </div>

                {/* ── QR / Scan ── */}
                <div style={{
                  borderTop: '1px dashed #d1fae5',
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  background: '#f9fafb',
                }}>
                  <div style={{
                    width: 52,
                    height: 52,
                    background: '#fff',
                    border: '2px solid #e5e7eb',
                    borderRadius: 8,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    <QrCode style={{ width: 34, height: 34, color: '#374151' }} />
                  </div>
                  <div>
                    <div style={{ fontSize: 10, fontWeight: 800, color: '#374151', letterSpacing: 0.5 }}>{tr("SCAN TO VERIFY BILL")}</div>
                    <div style={{ fontSize: 9, color: '#9ca3af', marginTop: 2 }}>{tr("Bill")} <bdi dir="ltr">#{selectedInvoice.invoiceNo} · Zia Store Malakand POS</bdi></div>
                  </div>
                </div>

                {/* ── Footer ── */}
                <div style={{
                  background: 'linear-gradient(160deg, #f0fdf4 0%, #dcfce7 100%)',
                  borderTop: '2px dashed #86efac',
                  padding: '10px 14px 14px',
                  textAlign: 'center',
                }}>
                  <div lang="ur" dir="rtl" style={{ fontSize: 11, fontWeight: 800, color: '#15803d', fontFamily: 'Tahoma, sans-serif' }}>
                    خریدی گئی اشیاء 7 دن کے اندر بل کے ساتھ واپس ہو سکتی ہیں
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#166534', marginTop: 6, letterSpacing: 0.3 }}>
                    *** {tr("Thank you for shopping with us!")} ***
                  </div>
                  <div style={{ fontSize: 9, color: '#6b7280', marginTop: 4, letterSpacing: 0.5 }}>
                    {tr("Powered by")} <bdi dir="ltr">Zia Store Malakand POS &amp; ERP</bdi>
                  </div>
                </div>

              </div>{/* end paper */}
            </div>

            {/* ── Action Buttons ── */}
            <div style={{
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
              background: '#0f1623',
              borderTop: '1px solid rgba(255,255,255,0.06)',
              flexShrink: 0,
            }}>
              <button
                onClick={() => setIsReceiptModalOpen(false)}
                style={{
                  padding: '8px 18px',
                  background: 'rgba(255,255,255,0.07)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: 10,
                  color: '#cbd5e1',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.12)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.07)')}
              >
                {tr("Close")}
              </button>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                <select
                  value={thermalWidth}
                  onChange={(e) => setThermalWidth(e.target.value as '58mm' | '80mm')}
                  style={{
                    padding: '7px 10px',
                    background: '#1e293b',
                    border: '1px solid rgba(255,255,255,0.15)',
                    borderRadius: 10,
                    color: '#e2e8f0',
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  <option value="80mm">80mm Thermal</option>
                  <option value="58mm">58mm Thermal</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setEditCustomerName(selectedInvoice.customerName || '');
                    setEditNotes(selectedInvoice.notes || '');
                    setIsEditMetaOpen(true);
                  }}
                  style={{
                    padding: '8px 12px',
                    background: 'rgba(255,255,255,0.07)',
                    border: '1px solid rgba(255,255,255,0.15)',
                    borderRadius: 10,
                    color: '#cbd5e1',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {isRtl ? 'ترمیم' : 'Edit'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDuplicateToPos(selectedInvoice)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '8px 12px',
                    background: 'rgba(59,130,246,0.16)',
                    border: '1px solid rgba(59,130,246,0.35)',
                    borderRadius: 10,
                    color: '#93c5fd',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Copy style={{ width: 13, height: 13 }} />
                  <span>{isRtl ? 'نقل (POS)' : 'Duplicate'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportPdf}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '8px 12px',
                    background: 'rgba(245,158,11,0.16)',
                    border: '1px solid rgba(245,158,11,0.35)',
                    borderRadius: 10,
                    color: '#fcd34d',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <FileText style={{ width: 13, height: 13 }} />
                  <span>{isRtl ? 'PDF محفوظ' : 'Export PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleNormalPrint}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '8px 12px',
                    background: 'rgba(255,255,255,0.07)',
                    border: '1px solid rgba(255,255,255,0.15)',
                    borderRadius: 10,
                    color: '#94a3b8',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                  }}
                  title={tr("Open standard Windows print dialog for A4/Letter")}
                >
                  <Printer style={{ width: 13, height: 13 }} />
                  <span>{tr("Normal / PDF")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handlePrintThermal(thermalWidth)}
                  disabled={isPrintingThermal}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '8px 16px',
                    background: isThermalPrinted
                      ? 'linear-gradient(135deg,#065f46,#047857)'
                      : isPrintingThermal
                      ? '#475569'
                      : 'linear-gradient(135deg,#16a34a,#15803d)',
                    border: 'none',
                    borderRadius: 10,
                    color: '#fff',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: isPrintingThermal ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 14px rgba(22,163,74,0.4)',
                    transition: 'all 0.15s',
                    letterSpacing: 0.3,
                  }}
                  title={tr("Direct silent 80mm POS thermal print without dialog")}
                >
                  {isThermalPrinted ? (
                    <CheckCheck style={{ width: 14, height: 14 }} />
                  ) : (
                    <Printer style={{ width: 14, height: 14 }} />
                  )}
                  <span>
                    {isPrintingThermal ? tr('Printing...') : isThermalPrinted ? tr('Printed ✓') : `${tr('Print Thermal')} (${thermalWidth})`}
                  </span>
                </button>
              </div>
            </div>

            {paymentHistory.length > 0 && (
              <div style={{ padding: '8px 20px', background: '#0b1120', borderTop: '1px solid rgba(255,255,255,0.06)', color: '#cbd5e1', fontSize: 11 }}>
                <strong style={{ color: '#34d399' }}>{isRtl ? 'ادائیگی کی تاریخ:' : 'Payment History:'}</strong>{' '}
                {paymentHistory.map((p: any, i: number) => (
                  <span key={p.id || i} style={{ marginInlineEnd: 12 }}>
                    {String(p.method || 'cash').toUpperCase()} {formatMoney(p.amount_minor || 0)}
                  </span>
                ))}
              </div>
            )}

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: VOID INVOICE CONFIRMATION                                          */}
      {/* ========================================================================= */}
      {isVoidModalOpen && selectedInvoice && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className="bg-red-600 px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertOctagon className="w-5 h-5" />
                <h3 className="text-base font-bold">{tr("Void Invoice")} <bdi dir="ltr">#{selectedInvoice.invoiceNo}</bdi></h3>
              </div>
              <button
                onClick={() => setIsVoidModalOpen(false)}
                className="p-1 hover:bg-white/20 rounded-full transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-600">
                {tr("Are you sure you want to void this invoice? This will reverse the sale, restore stock quantities, and log an audit record.")}
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{tr("Reason for Void *")}</label>
                <select
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Customer cancellation">{tr("Customer cancellation")}</option>
                  <option value="Cashier entry error">{tr("Cashier entry error")}</option>
                  <option value="Wrong payment method selected">{tr("Wrong payment method selected")}</option>
                  <option value="Item defective / returned">{tr("Item defective / returned")}</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t">
                <button
                  onClick={() => setIsVoidModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold rounded-lg text-xs"
                >
                  {tr("Cancel")}
                </button>
                <button
                  onClick={handleVoidInvoice}
                  className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg text-xs shadow-sm transition"
                >
                  {tr("Confirm Void")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: EDIT INVOICE META */}
      {isEditMetaOpen && selectedInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200 dark:border-slate-700">
            <div className="bg-slate-900 px-5 py-3.5 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">{isRtl ? 'انوائس میں ترمیم' : `Edit Invoice #${selectedInvoice.invoiceNo}`}</h3>
              <button onClick={() => setIsEditMetaOpen(false)} className="p-1 hover:bg-white/20 rounded-full"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{isRtl ? 'گاہک کا نام' : 'Customer Name'}</label>
                <input
                  value={editCustomerName}
                  onChange={(e) => setEditCustomerName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{isRtl ? 'نوٹس' : 'Invoice Notes'}</label>
                <textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button onClick={() => setIsEditMetaOpen(false)} className="px-4 py-1.5 rounded-lg border text-xs font-semibold">{tr("Cancel")}</button>
                <button onClick={handleSaveMeta} className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold">{isRtl ? 'محفوظ کریں' : 'Save Changes'}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: QUOTATIONS REGISTRY */}
      {isQuotesModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200 dark:border-slate-700">
            <div className="bg-indigo-900 px-5 py-3.5 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-300" />
                <h3 className="text-sm font-bold">{isRtl ? 'کوٹیشنز اور تخمینے' : 'Quotations & Estimates'}</h3>
              </div>
              <button onClick={() => setIsQuotesModalOpen(false)} className="p-1 hover:bg-white/20 rounded-full"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 max-h-[65vh] overflow-y-auto space-y-2">
              {quotations.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  {isRtl ? 'ابھی کوئی کوٹیشن محفوظ نہیں ہے' : 'No quotations found yet. Create quotations from POS or Quotes API.'}
                </div>
              ) : (
                quotations.map((q: any) => (
                  <div key={q.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">{q.quote_no} — {q.customer_name}</div>
                      <div className="text-[11px] text-slate-500">{q.date} • Status: {q.status}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-emerald-600">{formatMoney(q.grand_total_minor || 0)}</span>
                      {q.status !== 'converted' && (
                        <button
                          onClick={async () => {
                            const res = await (window as any).api?.quotations?.convert?.(q.id);
                            if (res?.ok) {
                              showToast(isRtl ? 'کوٹیشن انوائس میں تبدیل ہو گئی' : 'Quotation converted to Invoice!', 'success');
                              openQuotations();
                              loadInvoices();
                            }
                          }}
                          className="px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px] font-bold"
                        >
                          {isRtl ? 'بل بنائیں' : 'Convert to Invoice'}
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
