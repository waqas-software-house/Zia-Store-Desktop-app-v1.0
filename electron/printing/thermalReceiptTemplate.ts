// electron/printing/thermalReceiptTemplate.ts — Production 80mm Thermal Receipt HTML Template
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { QrGenerator } from './qrGenerator';

function getBundledUrduFontFaceCss(): string {
  const candidates = [
    path.join(process.cwd(), 'assets', 'fonts', 'JameelNooriNastaleeq.ttf'),
    path.join(__dirname, '..', 'assets', 'fonts', 'JameelNooriNastaleeq.ttf'),
    path.join(__dirname, '..', '..', 'assets', 'fonts', 'JameelNooriNastaleeq.ttf'),
    path.join((process as any).resourcesPath || '', 'assets', 'fonts', 'JameelNooriNastaleeq.ttf'),
  ];
  for (const candidate of candidates) {
    try {
      if (candidate && fs.existsSync(candidate)) {
        const fontUrl = pathToFileURL(candidate).href;
        return `
    @font-face {
      font-family: "Jameel Noori Nastaleeq";
      src: url("${fontUrl}") format("truetype");
      font-weight: 100 900;
      font-style: normal;
      font-display: swap;
    }`;
      }
    } catch {
      // try next path
    }
  }
  return '';
}

export interface ThermalReceiptItem {
  name: string;
  urduName?: string;
  qty: number;
  rate: number;
  total: number;
}

export interface ThermalReceiptData {
  language?: 'en' | 'ur';
  storeName?: string;
  storeUrdu?: string;
  storeTagline?: string;
  storeAddress?: string;
  storePhone?: string;
  storeLogoBase64?: string;
  invoiceNo: string | number;
  date: string;
  time: string;
  cashierName?: string;
  customerName?: string;
  customerUrdu?: string;
  customerPhone?: string;
  items: ThermalReceiptItem[];
  subtotal: number;
  discount?: number;
  discountPercent?: number;
  tax?: number;
  grandTotal: number;
  paidAmount: number;
  paymentMethod?: string;
  changeAmount?: number;
  dueAmount?: number;
  customerRunningBalance?: number;
  qrPayload?: string;
  footerNote?: string;
}

/**
 * Generates production-ready 80mm thermal receipt HTML
 * strictly adhering to ~302px / 80mm width with dynamic auto-height.
 */
export function generateThermalReceiptHtml(data: ThermalReceiptData): string {
  const isUrdu = data.language === 'ur';
  const text = (en: string, ur: string) => isUrdu ? ur : en;
  const ltr = (value: string | number) => `<bdi dir="ltr">${escapeHtml(String(value))}</bdi>`;
  const auto = (value: string) => `<bdi dir="auto">${escapeHtml(value)}</bdi>`;
  const amount = (value: number, negative = false) => ltr(`${negative ? '- ' : ''}Rs. ${formatMoney(value)}`);
  const storeName = data.storeName || 'ZIA STORE MALAKAND';
  const storeUrdu = data.storeUrdu || 'ضیاء اسٹور مالاکنڈ';
  const storeTagline = data.storeTagline || 'معیاری اشیاء اور مناسب قیمت';
  const storeAddress = data.storeAddress || text('Main Bazaar, Malakand, KPK', 'مرکزی بازار، مالاکنڈ، خیبر پختونخوا');
  const storePhone = data.storePhone || '+92 300 1234567';
  const cashier = data.cashierName || text('Counter', 'کاؤنٹر');
  const customer = data.customerName || text('Cash Sale', 'نقد فروخت');
  const method = data.paymentMethod || 'Cash';
  const paymentLabels: Record<string, string> = { cash: 'نقد', card: 'کارڈ', bank: 'بینک', split: 'تقسیم شدہ', credit: 'ادھار', wallet: 'ڈیجیٹل بٹوہ' };
  const paymentMethod = isUrdu ? paymentLabels[method.toLowerCase()] ?? method : method;
  const footerNote = data.footerNote || 'خریدی گئی اشیاء 7 دن کے اندر بل کے ساتھ واپس ہو سکتی ہیں۔';

  // Build local QR Code verification payload
  const qrRaw = data.qrPayload || JSON.stringify({
    inv: String(data.invoiceNo),
    amt: Number(data.grandTotal).toFixed(2),
    dt: data.date,
    str: storeName,
  });

  let qrSvg = '';
  try {
    qrSvg = QrGenerator.generateSvg(qrRaw, 95, 1);
  } catch (err) {
    qrSvg = `<div style="font-size:10px;padding:4px;border:1px dashed #000;">* QR ${ltr(data.invoiceNo)} *</div>`;
  }

  const itemsRows = data.items
    .map(
      (item) => `
      <tr>
        <td class="col-item">
          <div class="item-name">${auto(item.name)}</div>
          ${item.urduName ? `<div class="item-urdu" lang="ur" dir="rtl">${escapeHtml(item.urduName)}</div>` : ''}
        </td>
        <td class="col-qty">${ltr(item.qty)}</td>
        <td class="col-rate">${ltr(formatNum(item.rate))}</td>
        <td class="col-total">${ltr(formatNum(item.total))}</td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="${isUrdu ? 'ur' : 'en'}" dir="${isUrdu ? 'rtl' : 'ltr'}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${text('Receipt', 'رسید')} #${escapeHtml(String(data.invoiceNo))}</title>
  <style>
    @page {
      size: 80mm auto;
      margin: 0;
    }
    ${getBundledUrduFontFaceCss()}

    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    html, body {
      width: 80mm;
      max-width: 80mm;
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #000000;
      font-family: 'Courier New', Courier, monospace, 'Segoe UI', Tahoma, sans-serif;
      font-size: 11.5px;
      line-height: 1.35;
      font-weight: 500;
    }

    .receipt {
      width: 80mm;
      max-width: 80mm;
      margin: 0 auto;
      padding: 3mm 4mm;
      box-sizing: border-box;
      background: #ffffff;
      overflow: hidden;
    }

    html[lang="ur"] .receipt {
      font-family: "Jameel Noori Nastaleeq", Tahoma, sans-serif;
      line-height: 1.85;
    }
    html[lang="ur"] .meta-row, html[lang="ur"] .summary-row { gap: 5px; flex-wrap: wrap; }
    bdi[dir="ltr"], .store-title {
      font-family: 'Courier New', Courier, monospace;
      white-space: nowrap;
    }
    html[lang="ur"] .qr-label { letter-spacing: 0; }
    .center { text-align: center; }
    .right { text-align: right; }
    .bold { font-weight: 700; }
    .bolder { font-weight: 800; }

    .logo-container {
      text-align: center;
      margin-bottom: 4px;
    }
    .logo-img {
      width: 46px;
      height: 46px;
      border-radius: 50%;
      border: 1.5px solid #000000;
      padding: 1px;
      object-fit: cover;
      margin: 0 auto 3px auto;
      filter: grayscale(100%) contrast(140%);
    }

    .store-title {
      font-size: 15px;
      font-weight: 800;
      letter-spacing: 0.5px;
      text-transform: uppercase;
      margin: 2px 0 1px 0;
    }

    .urdu-font {
      font-family: "Jameel Noori Nastaleeq", serif !important;
      direction: rtl;
      unicode-bidi: isolate;
      line-height: 1.95;
      letter-spacing: 0 !important;
    }

    .store-urdu {
      font-size: 13px;
      font-weight: 700;
      margin: 1px 0;
    }

    .store-tagline {
      font-size: 10.5px;
      margin: 1px 0;
    }

    .store-info {
      font-size: 10.5px;
      line-height: 1.25;
      margin-top: 1px;
    }

    .divider {
      border-top: 1px dashed #000000;
      margin: 5px 0;
      width: 100%;
    }

    .double-divider {
      border-top: 2px solid #000000;
      margin: 5px 0;
      width: 100%;
    }

    .meta-row {
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      margin-bottom: 2px;
    }

    .items-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11px;
      margin: 2px 0;
    }

    .items-table th {
      border-bottom: 1px dashed #000000;
      padding: 3px 0;
      font-weight: 700;
    }

    .items-table td {
      padding: 2.5px 0;
      vertical-align: top;
    }

    .col-item {
      width: 48%;
      text-align: start;
    }
    .col-qty {
      width: 14%;
      text-align: center;
    }
    .col-rate {
      width: 18%;
      text-align: right;
    }
    .col-total {
      width: 20%;
      text-align: right;
      font-weight: 700;
    }

    .item-name {
      word-break: break-word;
      font-weight: 600;
    }

    .item-urdu {
      font-size: 11px;
      direction: rtl;
      unicode-bidi: isolate;
      font-family: "Jameel Noori Nastaleeq", serif !important;
      line-height: 1.9;
      letter-spacing: 0 !important;
      color: #111111;
      margin-top: 1px;
    }

    .summary-row {
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      margin-bottom: 2px;
    }

    .grand-total-row {
      display: flex;
      justify-content: space-between;
      font-size: 14px;
      font-weight: 800;
      padding: 2px 0;
    }

    .due-row {
      display: flex;
      justify-content: space-between;
      font-size: 11.5px;
      font-weight: 800;
      margin-top: 2px;
    }

    .udhar-row {
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      font-weight: 700;
      margin-top: 3px;
      padding-top: 3px;
      border-top: 1px dotted #000000;
    }

    .qr-container {
      text-align: center;
      margin: 6px auto 4px auto;
    }

    .qr-box {
      width: 99px;
      margin: 0 auto;
      padding: 2px;
      background: #ffffff;
      border: 1px solid #000000;
      border-radius: 3px;
    }

    .qr-label {
      font-size: 8.5px;
      font-weight: 700;
      letter-spacing: 0.5px;
      margin-top: 3px;
      text-transform: uppercase;
    }

    .footer {
      text-align: center;
      font-size: 10.5px;
      margin-top: 4px;
      line-height: 1.3;
    }

    .footer-urdu {
      font-family: "Jameel Noori Nastaleeq", Tahoma, sans-serif;
      line-height: 1.95;
      font-size: 11px;
      margin-bottom: 3px;
    }

    .powered-by {
      font-size: 9px;
      margin-top: 4px;
      color: #444444;
    }

    .no-print {
      display: none !important;
    }

    @media print {
      body {
        width: 80mm;
        margin: 0;
        padding: 0;
      }
      .no-print {
        display: none !important;
      }
    }
  </style>
</head>
<body>
  <div class="receipt">
    <!-- Header -->
    <div class="center">
      ${data.storeLogoBase64 ? `
        <div class="logo-container">
          <img src="${data.storeLogoBase64}" alt="${text('Logo', 'لوگو')}" class="logo-img" />
        </div>` : ''}
      <div class="store-title" lang="en" dir="ltr">${escapeHtml(storeName)}</div>
      <div class="urdu-font store-urdu" lang="ur" dir="rtl">${escapeHtml(storeUrdu)}</div>
      <div class="store-tagline">${auto(storeTagline)}</div>
      <div class="store-info">${auto(storeAddress)}</div>
      <div class="store-info bold">${text('Phone', 'فون')}: ${ltr(storePhone)}</div>
    </div>

    <div class="divider"></div>

    <!-- Metadata -->
    <div class="meta-row">
      <span>${text('Inv #', 'بل نمبر')}: <strong>${ltr(data.invoiceNo)}</strong></span>
      <span>${text('Date', 'تاریخ')}: ${ltr(data.date)}</span>
    </div>
    <div class="meta-row">
      <span>${text('Time', 'وقت')}: ${ltr(data.time)}</span>
      <span>${text('Cashier', 'کیشئر')}: ${auto(cashier)}</span>
    </div>
    <div style="margin-top: 1px; font-size: 11px;">
      ${text('Customer', 'گاہک')}: <strong>${auto(customer)}</strong>
      ${data.customerUrdu ? `<bdi class="urdu-font" lang="ur" dir="rtl" style="font-size:10.5px;">(${escapeHtml(data.customerUrdu)})</bdi>` : ''}
    </div>

    <div class="divider"></div>

    <!-- Items List -->
    <table class="items-table">
      <thead>
        <tr>
          <th class="col-item">${text('Item', 'شے')}</th>
          <th class="col-qty">${text('Qty', 'مقدار')}</th>
          <th class="col-rate">${text('Rate', 'قیمت')}</th>
          <th class="col-total">${text('Total', 'کل')}</th>
        </tr>
      </thead>
      <tbody>
        ${itemsRows}
      </tbody>
    </table>

    <div class="divider"></div>

    <!-- Totals -->
    <div>
      <div class="summary-row">
        <span>${text('Subtotal', 'ذیلی کل')}:</span>
        <span>${amount(data.subtotal)}</span>
      </div>

      ${data.discount && data.discount > 0 ? `
      <div class="summary-row">
        <span>${text('Discount', 'رعایت')}${data.discountPercent ? ` ${ltr(`(${data.discountPercent}%)`)}` : ''}:</span>
        <span>${amount(data.discount, true)}</span>
      </div>` : ''}

      ${data.tax && data.tax > 0 ? `
      <div class="summary-row">
        <span>${text('Tax', 'ٹیکس')}:</span>
        <span>${amount(data.tax)}</span>
      </div>` : ''}

      <div class="divider"></div>

      <div class="grand-total-row">
        <span>${text('TOTAL (<bdi lang="ur" dir="rtl">کل رقم</bdi>)', 'کل رقم')}:</span>
        <span>${amount(data.grandTotal)}</span>
      </div>

      <div class="divider"></div>

      <div class="summary-row">
        <span>${text('Paid', 'ادا شدہ')} (${escapeHtml(paymentMethod)}):</span>
        <strong class="bolder">${amount(data.paidAmount)}</strong>
      </div>

      ${data.changeAmount && data.changeAmount > 0 ? `
      <div class="summary-row">
        <span>${text('Change Returned (<bdi lang="ur" dir="rtl">واپسی</bdi>)', 'واپس کی گئی نقدی')}:</span>
        <span>${amount(data.changeAmount)}</span>
      </div>` : ''}

      ${data.dueAmount && data.dueAmount > 0 ? `
      <div class="due-row">
        <span>${text('Remaining Due (<bdi lang="ur" dir="rtl">بقایا جات</bdi>)', 'بقایا رقم')}:</span>
        <span>${amount(data.dueAmount)}</span>
      </div>` : ''}

      ${data.customerRunningBalance && data.customerRunningBalance > 0 ? `
      <div class="udhar-row">
        <span>${text('Total Customer Udhar (<bdi lang="ur" dir="rtl">کل بقایا ادھار</bdi>)', 'گاہک کا کل بقایا ادھار')}:</span>
        <span>${amount(data.customerRunningBalance)}</span>
      </div>` : ''}
    </div>

    <div class="divider"></div>

    <!-- Verification QR Code -->
    <div class="qr-container">
      <div class="qr-box">
        ${qrSvg}
      </div>
      <div class="qr-label">${text('Scan to Verify Bill', 'بل کی تصدیق کے لیے اسکین کریں')} ${ltr(`#${data.invoiceNo}`)}</div>
    </div>

    <!-- Footer Note -->
    <div class="footer">
      <div class="footer-urdu" dir="auto">${escapeHtml(footerNote)}</div>
      <div>*** ${text('Thank you for shopping with us!', 'خریداری کا شکریہ!')} ***</div>
      <div class="powered-by">${text('Powered by', 'نظام:')} ${ltr('Zia Store Malakand POS & ERP')}</div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Generates an 80mm test receipt HTML for the "Test Print" action.
 */
export function generateThermalTestReceiptHtml(printerName: string): string {
  const now = new Date();
  const dateStr = now.toLocaleDateString();
  const timeStr = now.toLocaleTimeString();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Thermal Printer Test</title>
  <style>
    @page {
      size: 80mm auto;
      margin: 0;
    }
    ${getBundledUrduFontFaceCss()}
    * { box-sizing: border-box; }
    html, body {
      width: 80mm;
      max-width: 80mm;
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #000000;
      font-family: 'Courier New', Courier, monospace, sans-serif;
      font-size: 12px;
      line-height: 1.4;
    }
    .receipt {
      width: 80mm;
      margin: 0 auto;
      padding: 4mm;
      box-sizing: border-box;
    }
    .center { text-align: center; }
    .bold { font-weight: 700; }
    .divider { border-top: 1px dashed #000000; margin: 6px 0; }
    .double { border-top: 2px solid #000000; margin: 6px 0; }
    .row { display: flex; justify-content: space-between; margin-bottom: 2px; }
  </style>
</head>
<body>
  <div class="receipt">
    <div class="center bold" style="font-size: 15px; margin-bottom: 2px;">
      ZIA STORE MALAKAND
    </div>
    <div class="center bold" style="font-size: 13px;">
      THERMAL PRINTER TEST
    </div>
    <div class="divider"></div>

    <div class="row">
      <span>Printer:</span>
      <span class="bold">${escapeHtml(printerName || 'Default')}</span>
    </div>
    <div class="row">
      <span>Paper:</span>
      <span class="bold">80mm Roll</span>
    </div>
    <div class="row">
      <span>Mode:</span>
      <span class="bold">Direct / Silent</span>
    </div>
    <div class="row">
      <span>Date:</span>
      <span>${escapeHtml(dateStr)}</span>
    </div>
    <div class="row">
      <span>Time:</span>
      <span>${escapeHtml(timeStr)}</span>
    </div>

    <div class="double"></div>
    <div class="center bold" style="font-size: 13px; padding: 4px 0;">
      --------------------------------<br/>
      TEST PRINT SUCCESSFUL<br/>
      --------------------------------
    </div>
    <div class="double"></div>

    <div class="center" style="font-size: 10px; margin-top: 6px;">
      Direct 80mm ESC/POS hardware link operational.<br/>
      No Windows print dialogs active.
    </div>
  </div>
</body>
</html>`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatNum(n: number): string {
  return Math.round(n).toString();
}

function formatMoney(n: number): string {
  return Number(n || 0).toLocaleString('en-PK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
