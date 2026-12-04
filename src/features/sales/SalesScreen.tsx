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
import type { Invoice } from '../../../shared/types';

export const SalesScreen: React.FC = () => {
  const { showToast } = useToast();

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'void'>('all');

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

  const handlePrintThermal = async () => {
    if (!selectedInvoice || isPrintingThermal) return;
    setIsPrintingThermal(true);
    showToast('Sending to 80mm thermal printer...', 'info');

    try {
      const res = await appApi.print.printThermalReceipt({
        invoiceId: selectedInvoice.id || selectedInvoice.invoiceNo,
        receiptUrl: `http://localhost/Store/views/admin/sales/invoice_thermal.php?id=${selectedInvoice.id || selectedInvoice.invoiceNo}`,
      });

      if (res.ok && res.data?.success) {
        setIsThermalPrinted(true);
        showToast('80mm Receipt printed successfully!', 'success');
        setTimeout(() => setIsThermalPrinted(false), 3000);
      } else {
        const msg = res.data?.error || res.error || 'Failed to print thermal receipt';
        showToast(msg, 'error');
      }
    } catch (err: any) {
      showToast(err.message || 'Thermal printing error', 'error');
    } finally {
      setIsPrintingThermal(false);
    }
  };

  /**
   * Prints ONLY the invoice content in a dedicated popup window.
   * Opens a hidden window, writes styled receipt HTML, triggers print, then closes.
   */
  const handleNormalPrint = () => {
    if (!selectedInvoice) return;

    const inv = selectedInvoice;
    const dateStr = new Date(inv.date).toLocaleDateString('en-PK', { day: '2-digit', month: 'long', year: 'numeric' });
    const logoImg = logoSrc
      ? `<div style="text-align:center;margin-bottom:10px;">
           <img src="${logoSrc}" alt="Logo" style="height:80px;width:80px;object-fit:contain;border-radius:50%;border:3px solid #16a34a;padding:2px;background:#fff;" />
         </div>`
      : '';

    const itemRows = (inv.items || []).map((it: any) => `
      <tr>
        <td style="padding:6px 4px;border-bottom:1px dotted #e5e7eb;font-weight:600;">${it.description || ''}</td>
        <td style="padding:6px 4px;border-bottom:1px dotted #e5e7eb;text-align:center;">${it.qty}</td>
        <td style="padding:6px 4px;border-bottom:1px dotted #e5e7eb;text-align:right;">${(it.rateMinor ?? it.unitPriceMinor) ? ((it.rateMinor ?? it.unitPriceMinor) / 100).toLocaleString('en-PK', { minimumFractionDigits: 2 }) : '—'}</td>
        <td style="padding:6px 4px;border-bottom:1px dotted #e5e7eb;text-align:right;font-weight:700;">${(it.lineTotalMinor / 100).toLocaleString('en-PK', { minimumFractionDigits: 2 })}</td>
      </tr>
    `).join('');

    const resolvedFontUrl = (() => {
      try {
        return new URL(jameelFontUrl, window.location.href).href;
      } catch {
        return jameelFontUrl;
      }
    })();

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Invoice #${inv.invoiceNo} – Zia Store Malakand</title>
  <style>
    @page { size: A4; margin: 20mm 18mm; }
    @font-face {
      font-family: "Jameel Noori Nastaleeq";
      src: url("${resolvedFontUrl}") format("truetype");
      font-weight: 100 900;
      font-style: normal;
      font-display: swap;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 13px; color: #111; background: #fff; }
    .receipt { max-width: 600px; margin: 0 auto; }
    /* Header */
    .header { text-align: center; border-bottom: 3px solid #16a34a; padding-bottom: 14px; margin-bottom: 14px; }
    .store-name { font-size: 22px; font-weight: 900; letter-spacing: 1px; color: #14532d; text-transform: uppercase; margin-top: 6px; }
    .store-urdu, .footer-urdu, .font-urdu, [lang="ur"] { font-family: "Jameel Noori Nastaleeq", serif !important; direction: rtl; unicode-bidi: isolate; line-height: 1.95; letter-spacing: 0 !important; }
    .store-urdu { font-size: 16px; color: #166534; font-weight: 700; margin: 2px 0; }
    .tagline { font-size: 10px; color: #22c55e; letter-spacing: 2px; text-transform: uppercase; font-weight: 600; margin-top: 2px; }
    .contact { font-size: 11px; color: #555; margin-top: 6px; }
    /* Meta */
    .meta { display: flex; justify-content: space-between; background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px 14px; margin-bottom: 14px; font-size: 12px; }
    .meta-item label { display: block; color: #9ca3af; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 2px; }
    .meta-item span { font-weight: 800; color: #111; }
    /* Items table */
    .section-title { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: #6b7280; margin-bottom: 6px; border-bottom: 2px solid #f3f4f6; padding-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; font-size: 12.5px; margin-bottom: 14px; }
    thead th { background: #14532d; color: #fff; padding: 7px 5px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
    thead th:first-child { text-align: left; border-radius: 6px 0 0 0; }
    thead th:last-child { border-radius: 0 6px 0 0; }
    thead th:not(:first-child) { text-align: right; }
    thead th:nth-child(2) { text-align: center; }
    /* Totals */
    .totals { margin-left: auto; width: 260px; font-size: 12.5px; }
    .totals tr td { padding: 4px 0; }
    .totals tr td:last-child { text-align: right; font-weight: 700; }
    .grand-total { background: linear-gradient(135deg,#16a34a,#15803d); color: #fff; border-radius: 8px; }
    .grand-total td { padding: 10px 10px !important; font-size: 15px !important; font-weight: 900 !important; }
    /* Status */
    .status-badge { display: inline-block; border-radius: 20px; padding: 3px 14px; font-size: 10px; font-weight: 800; letter-spacing: 0.8px; text-transform: uppercase; border: 1.5px solid #bbf7d0; background: #f0fdf4; color: #16a34a; }
    /* Footer */
    .footer { text-align: center; border-top: 2px dashed #86efac; margin-top: 18px; padding-top: 10px; }
    .footer-urdu { direction: rtl; color: #166534; font-size: 12px; font-weight: 700; margin-bottom: 4px; }
    .footer-thanks { color: #15803d; font-weight: 800; font-size: 13px; }
    .footer-powered { color: #9ca3af; font-size: 10px; margin-top: 4px; }
  </style>
</head>
<body>
<div class="receipt">
  <!-- Header -->
  <div class="header">
    ${logoImg}
    <div class="store-name">ZIA STORE MALAKAND</div>
    <div class="store-urdu">ضیاء اسٹور مالاکنڈ</div>
    <div class="tagline">Fresh &middot; Quality &middot; Everyday</div>
    <div class="contact">&#128205; Main Bazaar, Malakand, KPK &nbsp;&nbsp; &#128222; +92 300 1234567</div>
  </div>

  <!-- Invoice Meta -->
  <div class="meta">
    <div class="meta-item"><label>Invoice No.</label><span>#${inv.invoiceNo}</span></div>
    <div class="meta-item"><label>Date</label><span>${dateStr}</span></div>
    <div class="meta-item"><label>Customer</label><span>${inv.customerName || 'CASH SALE'}</span></div>
    <div class="meta-item"><label>Payment</label><span>${inv.paymentType || 'Cash'}</span></div>
  </div>

  <!-- Items -->
  <div class="section-title">Purchased Items</div>
  <table>
    <thead>
      <tr>
        <th style="text-align:left;">Item Description</th>
        <th style="text-align:center;">Qty</th>
        <th style="text-align:right;">Unit Rate</th>
        <th style="text-align:right;">Total</th>
      </tr>
    </thead>
    <tbody>${itemRows}</tbody>
  </table>

  <!-- Totals -->
  <table class="totals">
    <tr><td style="color:#6b7280;">Subtotal</td><td>Rs. ${(inv.subTotalMinor / 100).toLocaleString('en-PK', { minimumFractionDigits: 2 })}</td></tr>
    ${inv.discountMinor > 0 ? `<tr><td style="color:#dc2626;">Discount</td><td style="color:#dc2626;">− Rs. ${(inv.discountMinor / 100).toLocaleString('en-PK', { minimumFractionDigits: 2 })}</td></tr>` : ''}
    <tr class="grand-total"><td>GRAND TOTAL (کل رقم)</td><td>Rs. ${(inv.grandTotalMinor / 100).toLocaleString('en-PK', { minimumFractionDigits: 2 })}</td></tr>
    ${(inv as any).cashReceivedMinor !== undefined && (inv as any).cashReceivedMinor !== null ? `
    <tr><td style="color:#4b5563;">Cash Received (وصول)</td><td style="font-weight:700;">Rs. ${(((inv as any).cashReceivedMinor) / 100).toLocaleString('en-PK', { minimumFractionDigits: 2 })}</td></tr>
    <tr><td style="color:#15803d;font-weight:700;">Change (واپسی)</td><td style="color:#15803d;font-weight:800;">Rs. ${(((inv as any).changeReturnedMinor || 0) / 100).toLocaleString('en-PK', { minimumFractionDigits: 2 })}</td></tr>
    ` : ''}
    <tr><td style="color:#16a34a;font-weight:700;">Paid (${inv.paymentType || 'Cash'})</td><td style="color:#16a34a;">Rs. ${((inv.paidMinor || inv.grandTotalMinor) / 100).toLocaleString('en-PK', { minimumFractionDigits: 2 })}</td></tr>
  </table>

  <div style="text-align:right;margin-top:6px;">
    <span class="status-badge">${inv.status === 'void' ? 'VOIDED' : '✓ PAID &amp; COMPLETED'}</span>
  </div>

  <!-- Footer -->
  <div class="footer">
    <div class="footer-urdu">خریدی گئی اشیاء 7 دن کے اندر بل کے ساتھ واپس ہو سکتی ہیں</div>
    <div class="footer-thanks">*** Thank you for shopping with us! ***</div>
    <div class="footer-powered">Powered by Zia Store Malakand POS &amp; ERP</div>
  </div>
</div>
</body></html>`;

    const printWin = window.open('', '_blank', 'width=700,height=900,scrollbars=yes');
    if (!printWin) {
      showToast('Popup blocked — allow popups and try again', 'error');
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
    showToast('Opening print dialog for invoice...', 'info');
  };

  const loadInvoices = async () => {
    setIsLoading(true);
    try {
      const res = await appApi.invoices.getRecent();
      if (res.ok && res.data) {
        setInvoices(res.data);
      }
    } catch {
      showToast('Failed to load invoices', 'error');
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
      if (statusFilter !== 'all' && inv.status !== statusFilter) return false;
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
        showToast(`Invoice #${selectedInvoice.invoiceNo} voided`, 'success');
        setIsVoidModalOpen(false);
        loadInvoices();
      } else {
        showToast(res.error || 'Failed to void invoice', 'error');
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-3 gap-3 bg-[#F3F6FB]">
      {/* 1. TOP SALES METRICS */}
      <div className="grid grid-cols-4 gap-3 shrink-0">
        <KpiCard
          variant="emerald"
          title="Total Sales Revenue"
          value={formatMoney(salesMetrics.totalRevenueMinor)}
          unit="PKR"
          icon={<DollarSign className="w-5 h-5" />}
          subtitle={`${salesMetrics.completedCount} completed invoices`}
        />
        <KpiCard
          variant="blue"
          title="Invoices Completed"
          value={salesMetrics.completedCount}
          icon={<FileText className="w-5 h-5" />}
          subtitle="Successfully processed sales"
        />
        <KpiCard
          variant="indigo"
          title="Average Basket Size"
          value={formatMoney(salesMetrics.avgBasketMinor)}
          unit="PKR"
          icon={<Receipt className="w-5 h-5" />}
          subtitle="Per transaction ticket value"
        />
        <KpiCard
          variant="rose"
          title="Voided Invoices"
          value={salesMetrics.voidCount}
          icon={<AlertOctagon className="w-5 h-5" />}
          subtitle="Cancelled / reversed orders"
          badge={salesMetrics.voidCount > 0 ? { text: 'Action Required', variant: 'danger' } : { text: 'Clean', variant: 'success' }}
        />
      </div>

      {/* 2. FILTER & SEARCH BAR */}
      <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by invoice number or customer name..."
              className="w-full pl-9 pr-4 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50/50 dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1 rounded-md transition ${statusFilter === 'all' ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-2xs font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
            >
              All Invoices ({invoices.length})
            </button>
            <button
              onClick={() => setStatusFilter('completed')}
              className={`px-3 py-1 rounded-md transition ${statusFilter === 'completed' ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-2xs font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
            >
              Completed ({salesMetrics.completedCount})
            </button>
            <button
              onClick={() => setStatusFilter('void')}
              className={`px-3 py-1 rounded-md transition ${statusFilter === 'void' ? 'bg-white dark:bg-slate-700 text-red-700 dark:text-red-300 shadow-2xs font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
            >
              Voided ({salesMetrics.voidCount})
            </button>
          </div>
        </div>

        <button
          onClick={loadInvoices}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-lg transition border border-slate-200 dark:border-slate-700"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Refresh List</span>
        </button>
      </div>

      {/* 3. INVOICES DATA TABLE */}
      <div className="flex-1 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden flex flex-col">
        {/* Table Header Band */}
        <div className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 grid grid-cols-12 px-4 py-2.5 text-[11px] font-black text-slate-700 dark:text-slate-300 tracking-wider uppercase shrink-0">
          <div className="col-span-1">Inv #</div>
          <div className="col-span-2">Date / Time</div>
          <div className="col-span-3">Customer</div>
          <div className="col-span-1 text-center">Items</div>
          <div className="col-span-2 text-right">Grand Total</div>
          <div className="col-span-1 text-center">Payment</div>
          <div className="col-span-1 text-center">Status</div>
          <div className="col-span-1 text-center">Actions</div>
        </div>

        {/* Table Body */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {isLoading ? (
            <div className="text-center py-16 text-slate-400 font-medium text-sm">
              Loading sales history...
            </div>
          ) : filteredInvoices.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <Receipt className="w-12 h-12 mx-auto mb-2 opacity-40 text-slate-400" />
              <p className="font-semibold text-sm">No sales invoices found.</p>
              <p className="text-xs text-slate-400 mt-1">Completed sales will automatically appear here.</p>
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
                    #{inv.invoiceNo}
                  </div>
                  <div className="col-span-2 text-slate-500 font-mono text-[11px]">
                    {new Date(inv.date || (inv as any).createdAt || Date.now()).toLocaleString()}
                  </div>
                  <div className="col-span-3 font-bold text-slate-900 truncate">
                    {inv.customerName || 'CASH SALE'}
                  </div>
                  <div className="col-span-1 text-center font-mono font-bold text-slate-700">
                    {inv.totalQty}
                  </div>
                  <div className="col-span-2 text-right font-mono font-extrabold text-slate-900">
                    <div>{formatMoney(inv.grandTotalMinor)} <span className="text-[10px] font-normal">PKR</span></div>
                    {(inv as any).cashReceivedMinor !== undefined && (inv as any).cashReceivedMinor !== null && (
                      <div className="text-[10px] text-slate-500 font-normal">
                        Recv: {formatMoney((inv as any).cashReceivedMinor)}
                        {(inv as any).changeReturnedMinor ? ` • Chg: ${formatMoney((inv as any).changeReturnedMinor)}` : ''}
                      </div>
                    )}
                  </div>
                  <div className="col-span-1 text-center">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                      {inv.paymentType}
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
                      {inv.status}
                    </span>
                  </div>
                  <div className="col-span-1 flex items-center justify-center gap-1.5">
                    <button
                      onClick={() => {
                        setSelectedInvoice(inv);
                        setIsReceiptModalOpen(true);
                      }}
                      className="p-1 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded transition"
                      title="View Receipt"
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
                        title="Void Invoice"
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
                    Invoice #{selectedInvoice.invoiceNo}
                  </div>
                  <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: 11, marginTop: 1 }}>
                    {new Date(selectedInvoice.date).toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </div>
                </div>
              </div>
              <button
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
                fontFamily: "'Courier New', Courier, monospace",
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
                        alt="Zia Store Logo"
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
                    ZIA STORE MALAKAND
                  </div>
                  <div style={{ fontSize: 12, color: '#166534', fontWeight: 700, marginTop: 2, letterSpacing: 0.5, fontFamily: 'Tahoma, sans-serif' }}>
                    ضیاء اسٹور مالاکنڈ
                  </div>
                  <div style={{ fontSize: 10, color: '#4ade80', fontWeight: 600, marginTop: 3, letterSpacing: 2, textTransform: 'uppercase' }}>
                    Fresh · Quality · Everyday
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 8, flexWrap: 'wrap' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: '#166534' }}>
                      <MapPin style={{ width: 9, height: 9 }} />
                      Main Bazaar, Malakand, KPK
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: '#166534' }}>
                      <Phone style={{ width: 9, height: 9 }} />
                      +92 300 1234567
                    </span>
                  </div>
                </div>

                {/* ── Invoice Meta ── */}
                <div style={{ padding: '10px 14px', borderBottom: '1px dashed #d1fae5', background: '#f9fafb' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: 11, color: '#6b7280', fontWeight: 600 }}>Invoice No.</span>
                    <span style={{ fontSize: 11, fontWeight: 900, color: '#111827' }}>#{selectedInvoice.invoiceNo}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: 11, color: '#6b7280', fontWeight: 600 }}>Date & Time</span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#374151' }}>
                      {new Date(selectedInvoice.date).toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#6b7280', fontWeight: 600 }}>
                      <User style={{ width: 10, height: 10 }} />
                      Customer
                    </span>
                    <span style={{
                      fontSize: 11,
                      fontWeight: 800,
                      color: '#1d4ed8',
                      background: '#eff6ff',
                      borderRadius: 6,
                      padding: '2px 8px',
                    }}>
                      {selectedInvoice.customerName || 'CASH SALE'}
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
                    <span style={{ fontSize: 10, fontWeight: 800, color: '#374151', letterSpacing: 1.2, textTransform: 'uppercase' }}>Purchased Items</span>
                  </div>

                  {/* Column headers */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 40px 50px 60px', gap: '0 4px', marginBottom: 4 }}>
                    <span style={{ fontSize: 9, fontWeight: 800, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: 0.8 }}>Item</span>
                    <span style={{ fontSize: 9, fontWeight: 800, color: '#9ca3af', textAlign: 'center', textTransform: 'uppercase', letterSpacing: 0.8 }}>Qty</span>
                    <span style={{ fontSize: 9, fontWeight: 800, color: '#9ca3af', textAlign: 'right', textTransform: 'uppercase', letterSpacing: 0.8 }}>Rate</span>
                    <span style={{ fontSize: 9, fontWeight: 800, color: '#9ca3af', textAlign: 'right', textTransform: 'uppercase', letterSpacing: 0.8 }}>Total</span>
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
                      <span style={{ fontSize: 11, fontWeight: 700, color: '#111827', wordBreak: 'break-word' }}>{it.description}</span>
                      <span style={{ fontSize: 11, color: '#374151', textAlign: 'center', fontWeight: 700 }}>{it.qty}</span>
                      <span style={{ fontSize: 10, color: '#6b7280', textAlign: 'right' }}>
                        {it.rateMinor ? formatMoney(it.rateMinor) : '—'}
                      </span>
                      <span style={{ fontSize: 11, fontWeight: 800, color: '#111827', textAlign: 'right' }}>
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
                    <span style={{ fontSize: 11, color: '#6b7280' }}>Subtotal</span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#374151' }}>Rs. {toMajor(selectedInvoice.subTotalMinor)}</span>
                  </div>

                  {selectedInvoice.discountMinor > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                      <span style={{ fontSize: 11, color: '#dc2626' }}>Discount</span>
                      <span style={{ fontSize: 11, fontWeight: 700, color: '#dc2626' }}>− Rs. {toMajor(selectedInvoice.discountMinor)}</span>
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
                    <span style={{ fontSize: 12, fontWeight: 800, color: '#fff', letterSpacing: 0.5 }}>GRAND TOTAL (کل رقم)</span>
                    <span style={{ fontSize: 16, fontWeight: 900, color: '#fff', letterSpacing: 0.5 }}>Rs. {toMajor(selectedInvoice.grandTotalMinor)}</span>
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
                      Paid ({selectedInvoice.paymentType || 'Cash'})
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 800, color: '#16a34a' }}>Rs. {toMajor(selectedInvoice.paidMinor || selectedInvoice.grandTotalMinor)}</span>
                  </div>

                  {/* Cash Received and Change To Return */}
                  {(selectedInvoice as any).cashReceivedMinor !== undefined && (selectedInvoice as any).cashReceivedMinor !== null && (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontSize: 11, color: '#4b5563' }}>Cash Received (وصول رقم)</span>
                        <span style={{ fontSize: 11, fontWeight: 700, color: '#111827' }}>Rs. {toMajor((selectedInvoice as any).cashReceivedMinor)}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: '#15803d' }}>Change Returned (واپسی)</span>
                        <span style={{ fontSize: 11, fontWeight: 800, color: '#15803d' }}>Rs. {toMajor((selectedInvoice as any).changeReturnedMinor || 0)}</span>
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
                      {selectedInvoice.status === 'void' ? 'VOIDED' : 'PAID & COMPLETED'}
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
                    <div style={{ fontSize: 10, fontWeight: 800, color: '#374151', letterSpacing: 0.5 }}>SCAN TO VERIFY BILL</div>
                    <div style={{ fontSize: 9, color: '#9ca3af', marginTop: 2 }}>Bill #{selectedInvoice.invoiceNo} · Zia Store Malakand POS</div>
                  </div>
                </div>

                {/* ── Footer ── */}
                <div style={{
                  background: 'linear-gradient(160deg, #f0fdf4 0%, #dcfce7 100%)',
                  borderTop: '2px dashed #86efac',
                  padding: '10px 14px 14px',
                  textAlign: 'center',
                }}>
                  <div style={{ fontSize: 11, fontWeight: 800, color: '#15803d', fontFamily: 'Tahoma, sans-serif' }}>
                    خریدی گئی اشیاء 7 دن کے اندر بل کے ساتھ واپس ہو سکتی ہیں
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#166534', marginTop: 6, letterSpacing: 0.3 }}>
                    *** Thank you for shopping with us! ***
                  </div>
                  <div style={{ fontSize: 9, color: '#6b7280', marginTop: 4, letterSpacing: 0.5 }}>
                    Powered by Zia Store Malakand POS & ERP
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
                Close
              </button>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={handleNormalPrint}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '8px 14px',
                    background: 'rgba(255,255,255,0.07)',
                    border: '1px solid rgba(255,255,255,0.15)',
                    borderRadius: 10,
                    color: '#94a3b8',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.12)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.07)')}
                  title="Open standard Windows print dialog for A4/Letter"
                >
                  <Printer style={{ width: 13, height: 13 }} />
                  <span>Normal / PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintThermal}
                  disabled={isPrintingThermal}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '8px 18px',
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
                  title="Direct silent 80mm POS thermal print without dialog"
                >
                  {isThermalPrinted ? (
                    <CheckCheck style={{ width: 14, height: 14 }} />
                  ) : (
                    <Printer style={{ width: 14, height: 14 }} />
                  )}
                  <span>
                    {isPrintingThermal ? 'Printing...' : isThermalPrinted ? 'Printed ✓' : 'Print Thermal'}
                  </span>
                </button>
              </div>
            </div>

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
                <h3 className="text-base font-bold">Void Invoice #{selectedInvoice.invoiceNo}</h3>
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
                Are you sure you want to void this invoice? This will reverse the sale, restore stock quantities,
                and log an audit record.
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Reason for Void *</label>
                <select
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Customer cancellation">Customer cancellation</option>
                  <option value="Cashier entry error">Cashier entry error</option>
                  <option value="Wrong payment method selected">Wrong payment method selected</option>
                  <option value="Item defective / returned">Item defective / returned</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t">
                <button
                  onClick={() => setIsVoidModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold rounded-lg text-xs"
                >
                  Cancel
                </button>
                <button
                  onClick={handleVoidInvoice}
                  className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg text-xs shadow-sm transition"
                >
                  Confirm Void
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
