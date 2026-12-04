// src/shared/whatsapp/provider.ts — WhatsApp Provider Architecture & Templates
import { toMajor } from '../../../shared/money';
import type { Customer, Invoice } from '../../../shared/types';

export type WhatsAppMessageTemplate = 'invoice' | 'reminder' | 'statement' | 'overdue' | 'custom';
export type WhatsAppLanguage = 'en' | 'ur';

export interface WhatsAppOutboxItem {
  id: string;
  customerId?: number;
  customerName: string;
  phone: string;
  template: WhatsAppMessageTemplate;
  body: string;
  timestamp: string;
  status: 'sent' | 'queued' | 'confirmed';
  confirmedAt?: string;
  invoiceNo?: number;
}

export interface IWhatsAppProvider {
  name: string;
  sendMessage(recipientPhone: string, text: string): Promise<{ success: boolean; url?: string; error?: string }>;
}

/**
 * Standard wa.me deep-link provider (No unofficial automation, zero ban risk, fully supported)
 */
export class WaMeDeepLinkProvider implements IWhatsAppProvider {
  name = 'wa.me Deep Link';

  static formatPhone(raw: string): string {
    const digits = raw.replace(/\D/g, '');
    if (digits.startsWith('0')) {
      return `92${digits.slice(1)}`;
    }
    return digits;
  }

  static buildUrl(phone: string, text: string): string {
    const cleanPhone = WaMeDeepLinkProvider.formatPhone(phone);
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
  }

  async sendMessage(recipientPhone: string, text: string): Promise<{ success: boolean; url?: string; error?: string }> {
    try {
      const url = WaMeDeepLinkProvider.buildUrl(recipientPhone, text);
      if (typeof window !== 'undefined') {
        window.open(url, '_blank');
      }
      return { success: true, url };
    } catch (err: any) {
      return { success: false, error: err.message || 'Failed to open WhatsApp' };
    }
  }
}

/**
 * Official Meta WhatsApp Cloud API Provider (Stub ready for enterprise credentials)
 */
export interface OfficialApiConfig {
  phoneNumberId: string;
  accessToken: string;
  businessAccountId: string;
  enabled: boolean;
}

export class OfficialCloudApiStubProvider implements IWhatsAppProvider {
  name = 'Meta Cloud API (Official)';
  private config: OfficialApiConfig;

  constructor(config: OfficialApiConfig = { phoneNumberId: '', accessToken: '', businessAccountId: '', enabled: false }) {
    this.config = config;
  }

  async sendMessage(recipientPhone: string, text: string): Promise<{ success: boolean; url?: string; error?: string }> {
    if (!this.config.enabled || !this.config.accessToken) {
      // Graceful fallback to wa.me if official API is not yet provisioned
      const fallback = new WaMeDeepLinkProvider();
      return fallback.sendMessage(recipientPhone, text);
    }

    try {
      // Simulated endpoint call: https://graph.facebook.com/v19.0/{phone_number_id}/messages
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Cloud API dispatch error' };
    }
  }
}

/**
 * Template Generators with bilingual English & Urdu support
 */

export function generateInvoiceReceiptText(
  invoice: Invoice,
  customer?: Customer,
  storeName = 'Zia Store Malakand',
  storePhone = '+92 300 1234567',
  lang: WhatsAppLanguage = 'en'
): string {
  const dateStr = new Date(invoice.date).toLocaleDateString();
  const subTotal = toMajor(invoice.subTotalMinor || invoice.grandTotalMinor).toLocaleString();
  const discount = toMajor(invoice.discountMinor || 0).toLocaleString();
  const grandTotal = toMajor(invoice.grandTotalMinor).toLocaleString();
  const paid = toMajor(invoice.paidMinor || 0).toLocaleString();
  const balance = toMajor(invoice.balanceMinor || 0).toLocaleString();

  if (lang === 'ur') {
    return (
      `*${storeName} — ڈیجیٹل رسید*\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `رسید نمبر: *#${invoice.invoiceNo}*\n` +
      `تاریخ: ${dateStr}\n` +
      `گاہک کا نام: ${customer?.name || invoice.customerName || 'معزز گاہک'}\n` +
      `کل اشیاء: ${invoice.totalQty}\n` +
      (invoice.discountMinor > 0 ? `سب ٹوٹل: ${subTotal} روپے\nرعایت / بچت: *-${discount} روپے*\n` : '') +
      `*کل رقم: ${grandTotal} روپے*\n` +
      `وصول شدہ رقم: ${paid} روپے\n` +
      (invoice.balanceMinor > 0 ? `بقایا رقم: *${balance} روپے*\n` : '') +
      `ادائیگی طریقہ: ${invoice.paymentType.toUpperCase()}\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `ہم سے خریداری کا شکریہ!\n` +
      `رابطہ: ${storePhone}`
    );
  }

  return (
    `*${storeName.toUpperCase()} — DIGITAL RECEIPT*\n` +
    `----------------------------------------\n` +
    `Invoice #: *#${invoice.invoiceNo}*\n` +
    `Date: ${dateStr}\n` +
    `Customer: ${customer?.name || invoice.customerName || 'Valued Customer'}\n` +
    `Total Items: ${invoice.totalQty}\n` +
    (invoice.discountMinor > 0 ? `Subtotal: PKR ${subTotal}\nDiscount Savings: *-PKR ${discount}*\n` : '') +
    `*Grand Total: PKR ${grandTotal}*\n` +
    `Paid: PKR ${paid}\n` +
    (invoice.balanceMinor > 0 ? `*Balance Due: PKR ${balance}*\n` : '') +
    `Payment: ${invoice.paymentType.toUpperCase()}\n` +
    `----------------------------------------\n` +
    `Thank you for shopping at ${storeName}!\n` +
    `Support & Inquiries: ${storePhone}`
  );
}

export function generatePaymentReminderText(
  customer: Customer,
  storeName = 'Zia Store Malakand',
  storePhone = '+92 300 1234567',
  lang: WhatsAppLanguage = 'en'
): string {
  const balance = toMajor(customer.currentBalanceMinor || 0).toLocaleString();

  if (lang === 'ur') {
    return (
      `السلام علیکم *${customer.name}* صاحب،\n\n` +
      `امید ہے آپ خیریت سے ہوں گے۔ یہ ایک یاد دہانی برائے کھاتہ ہے بذریعہ *${storeName}*۔\n\n` +
      `آپ کے کھاتے میں کل واجب الادا رقم: *${balance} روپے* ہے۔\n\n` +
      `براہ کرم سہولت کے مطابق ادائیگی فرما کر کھاتہ کلیئر کریں۔ آپ کے تعاون کا شکریہ!\n\n` +
      `رابطہ: ${storePhone} | ${storeName}`
    );
  }

  return (
    `Assalam-o-Alaikum *${customer.name}*,\n\n` +
    `This is a polite balance reminder from *${storeName}*.\n\n` +
    `Your current pending ledger balance is: *PKR ${balance}*.\n\n` +
    `Kindly arrange payment at your earliest convenience to keep your account current. Thank you for your continued business!\n\n` +
    `Contact: ${storePhone} | Main Bazaar Malakand`
  );
}

export function generateAccountStatementText(
  customer: Customer,
  recentInvoicesCount: number,
  storeName = 'Zia Store Malakand',
  storePhone = '+92 300 1234567',
  lang: WhatsAppLanguage = 'en'
): string {
  const balance = toMajor(customer.currentBalanceMinor || 0).toLocaleString();
  const dateStr = new Date().toLocaleDateString();

  if (lang === 'ur') {
    return (
      `*${storeName} — کھاتہ اسٹیٹمنٹ*\n` +
      `تاریخ: ${dateStr}\n` +
      `معزز گاہک: *${customer.name}* (فون: ${customer.phone || 'N/A'})\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `موجودہ بقایا کھاتہ: *${balance} روپے*\n` +
      `حالیہ بلوں کی تعداد: ${recentInvoicesCount}\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `تفصیلی رسید یا کھاتہ کی نقل حاصل کرنے کے لیے دکان پر تشریف لائیں یا جواب دیں۔\n` +
      `شکریہ، ${storeName} | ${storePhone}`
    );
  }

  return (
    `*${storeName.toUpperCase()} — ACCOUNT STATEMENT*\n` +
    `Date: ${dateStr}\n` +
    `Customer: *${customer.name}* (Phone: ${customer.phone || 'N/A'})\n` +
    `----------------------------------------\n` +
    `*Total Outstanding Balance: PKR ${balance}*\n` +
    `Recent Invoices on Record: ${recentInvoicesCount}\n` +
    `----------------------------------------\n` +
    `For an itemized ledger printout or inquiries, please contact us:\n` +
    `${storeName} | Phone: ${storePhone}`
  );
}

export function generateFormalOverdueNoticeText(
  customer: Customer,
  daysOverdue = 30,
  storeName = 'Zia Store Malakand',
  storePhone = '+92 300 1234567',
  lang: WhatsAppLanguage = 'en'
): string {
  const balance = toMajor(customer.currentBalanceMinor || 0).toLocaleString();

  if (lang === 'ur') {
    return (
      `*ضروری اطلاع: واجب الادا بقایا رقم*\n` +
      `محترم *${customer.name}* صاحب،\n\n` +
      `آپ کے *${storeName}* کے کھاتے کی رقم *${balance} روپے* کافی عرصے (${daysOverdue}+ دن) سے واجب الادا ہے۔\n\n` +
      `براہ کرم مزید تاخیر کے بغیر دکان پر تشریف لا کر یا بینک اکاؤنٹ/ایزی پیسہ کے ذریعے بقایا رقم ادا فرمائیں تاکہ آئندہ ادھار کی سہولت جاری رکھی جا سکے۔\n\n` +
      `شکریہ، انتظامیہ ${storeName}\nرابطہ: ${storePhone}`
    );
  }

  return (
    `*FORMAL NOTICE: OVERDUE ACCOUNT BALANCE*\n\n` +
    `Dear *${customer.name}*,\n\n` +
    `This is an urgent notice regarding your overdue account balance of *PKR ${balance}* at *${storeName}*, which is outstanding for more than ${daysOverdue} days.\n\n` +
    `We request you to clear this overdue amount immediately to prevent any suspension of your credit line.\n\n` +
    `Payment can be made in cash at the store, or via Bank/EasyPaisa.\n\n` +
    `Sincerely,\nManagement, ${storeName}\nContact: ${storePhone}`
  );
}
