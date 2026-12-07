import type { Invoice } from '../../../shared/types';
import type { SupportedLanguage } from '../../shared/i18n';
import { invoiceText, invoicePayment, invoiceStatus } from './invoiceLanguage';

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char] ?? char);

export function generateInvoicePrintHtml(inv: Invoice, language: SupportedLanguage, resolvedFontUrl: string, logoSrc?: string | null): string {
  const tr = invoiceText(language);
  const ltr = (value: string | number) => `<bdi dir="ltr">${escapeHtml(String(value))}</bdi>`;
  const auto = (value: string) => `<bdi dir="auto">${escapeHtml(value)}</bdi>`;
  const dateStr = new Date(inv.date).toLocaleDateString('en-PK', { day: '2-digit', month: 'long', year: 'numeric' });
  const logoImg = logoSrc
    ? `<div style="text-align:center;margin-bottom:10px;">
         <img src="${escapeHtml(logoSrc)}" alt="${escapeHtml(tr('Zia Store Logo'))}" style="height:80px;width:80px;object-fit:contain;border-radius:50%;border:3px solid #16a34a;padding:2px;background:#fff;" />
       </div>`
    : '';

  const itemRows = (inv.items || []).map((it: Invoice['items'][number] & { unitPriceMinor?: number }) => `
    <tr>
      <td style="padding:6px 4px;border-bottom:1px dotted #e5e7eb;font-weight:600;">${auto(it.description || '')}</td>
      <td style="padding:6px 4px;border-bottom:1px dotted #e5e7eb;text-align:center;">${ltr(it.qty)}</td>
      <td style="padding:6px 4px;border-bottom:1px dotted #e5e7eb;text-align:end;">${ltr((it.rateMinor ?? it.unitPriceMinor) ? ((it.rateMinor ?? it.unitPriceMinor) / 100).toLocaleString('en-PK', { minimumFractionDigits: 2 }) : '—')}</td>
      <td style="padding:6px 4px;border-bottom:1px dotted #e5e7eb;text-align:end;font-weight:700;">${ltr((it.lineTotalMinor / 100).toLocaleString('en-PK', { minimumFractionDigits: 2 }))}</td>
    </tr>
  `).join('');

  return `<!DOCTYPE html>
<html lang="${language}" dir="${language === 'ur' ? 'rtl' : 'ltr'}">
<head>
  <meta charset="utf-8" />
  <title>${tr("Invoice")} #${escapeHtml(String(inv.invoiceNo))} – Zia Store Malakand</title>
  <style>
@page { size: A4; margin: 20mm 18mm; }
@font-face {
  font-family: "Jameel Noori Nastaleeq";
  src: url("${escapeHtml(resolvedFontUrl)}") format("truetype");
  font-weight: 100 900;
  font-style: normal;
  font-display: swap;
}
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 13px; color: #111; background: #fff; }
bdi[dir="ltr"], .store-name { font-family: 'Segoe UI', Arial, sans-serif; white-space: nowrap; }
    html[lang="ur"] * { letter-spacing: 0 !important; }
    .receipt { max-width: 600px; margin: 0 auto; }
/* Header */
.header { text-align: center; border-bottom: 3px solid #16a34a; padding-bottom: 14px; margin-bottom: 14px; }
.store-name { font-size: 22px; font-weight: 900; letter-spacing: 1px; color: #14532d; text-transform: uppercase; margin-top: 6px; }
.store-urdu, .footer-urdu, html[lang="ur"] body { font-family: "Jameel Noori Nastaleeq", serif !important; direction: rtl; unicode-bidi: isolate; line-height: 1.95; letter-spacing: 0 !important; }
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
thead th:first-child { text-align: start; border-start-start-radius: 6px; }
thead th:last-child { border-start-end-radius: 6px; }
thead th:not(:first-child) { text-align: end; }
thead th:nth-child(2) { text-align: center; }
/* Totals */
.totals { margin-inline-start: auto; width: 260px; font-size: 12.5px; }
.totals tr td { padding: 4px 0; }
.totals tr td:last-child { text-align: end; font-weight: 700; }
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
<div dir="ltr" lang="en" class="store-name">ZIA STORE MALAKAND</div>
<div dir="rtl" lang="ur" class="store-urdu">ضیاء اسٹور مالاکنڈ</div>
<div class="tagline">${tr("Fresh · Quality · Everyday")}</div>
<div class="contact">&#128205; ${tr("Main Bazaar, Malakand, KPK")} &nbsp;&nbsp; &#128222; ${ltr("+92 300 1234567")}</div>
  </div>

  <!-- Invoice Meta -->
  <div class="meta">
<div class="meta-item"><label>${tr("Invoice No.")}</label><span>${ltr(`#${inv.invoiceNo}`)}</span></div>
<div class="meta-item"><label>${tr("Date")}</label><span>${ltr(dateStr)}</span></div>
<div class="meta-item"><label>${tr("Customer")}</label><span>${auto(inv.customerName || tr("CASH SALE"))}</span></div>
<div class="meta-item"><label>${tr("Payment")}</label><span>${auto(invoicePayment(inv.paymentType || 'Cash', language))}</span></div>
  </div>

  <!-- Items -->
  <div class="section-title">${tr("Purchased Items")}</div>
  <table>
<thead>
  <tr>
    <th style="text-align:start;">${tr("Item Description")}</th>
    <th style="text-align:center;">${tr("Qty")}</th>
    <th style="text-align:end;">${tr("Unit Rate")}</th>
    <th style="text-align:end;">${tr("Total")}</th>
  </tr>
</thead>
<tbody>${itemRows}</tbody>
  </table>

  <!-- Totals -->
  <table class="totals">
<tr><td style="color:#6b7280;">${tr("Subtotal")}</td><td>${ltr(`Rs. ${(inv.subTotalMinor / 100).toLocaleString('en-PK', { minimumFractionDigits: 2 })}`)}</td></tr>
${inv.discountMinor > 0 ? `<tr><td style="color:#dc2626;">${tr("Discount")}</td><td style="color:#dc2626;">${ltr(`− Rs. ${(inv.discountMinor / 100).toLocaleString('en-PK', { minimumFractionDigits: 2 })}`)}</td></tr>` : ''}
<tr class="grand-total"><td>${tr("GRAND TOTAL (کل رقم)")}</td><td>${ltr(`Rs. ${(inv.grandTotalMinor / 100).toLocaleString('en-PK', { minimumFractionDigits: 2 })}`)}</td></tr>
${inv.cashReceivedMinor !== undefined && inv.cashReceivedMinor !== null ? `
<tr><td style="color:#4b5563;">${tr("Cash Received (وصول)")}</td><td style="font-weight:700;">${ltr(`Rs. ${((inv.cashReceivedMinor) / 100).toLocaleString('en-PK', { minimumFractionDigits: 2 })}`)}</td></tr>
<tr><td style="color:#15803d;font-weight:700;">${tr("Change (واپسی)")}</td><td style="color:#15803d;font-weight:800;">${ltr(`Rs. ${((inv.changeReturnedMinor || 0) / 100).toLocaleString('en-PK', { minimumFractionDigits: 2 })}`)}</td></tr>
` : ''}
<tr><td style="color:#16a34a;font-weight:700;">${tr("Paid")} (${escapeHtml(invoicePayment(inv.paymentType || 'Cash', language))})</td><td style="color:#16a34a;">${ltr(`Rs. ${((inv.paidMinor ?? inv.grandTotalMinor) / 100).toLocaleString('en-PK', { minimumFractionDigits: 2 })}`)}</td></tr>
  </table>

  <div style="text-align:end;margin-top:6px;">
<span class="status-badge">${inv.status === 'void' ? tr('VOIDED') : inv.status === 'completed' ? `✓ ${escapeHtml(tr('PAID & COMPLETED'))}` : escapeHtml(invoiceStatus(inv.status, language))}</span>
  </div>

  <!-- Footer -->
  <div class="footer">
<div dir="rtl" lang="ur" class="footer-urdu">خریدی گئی اشیاء 7 دن کے اندر بل کے ساتھ واپس ہو سکتی ہیں</div>
<div class="footer-thanks">*** ${tr("Thank you for shopping with us!")} ***</div>
<div class="footer-powered">${tr("Powered by")} ${ltr("Zia Store Malakand POS & ERP")}</div>
  </div>
</div>
</body></html>`;
}
