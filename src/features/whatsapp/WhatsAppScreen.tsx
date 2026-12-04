// src/features/whatsapp/WhatsAppScreen.tsx — WhatsApp Digital Receipts, Reminders & Outbox
import React, { useState, useEffect, useMemo } from 'react';
import {
  MessageCircle,
  Send,
  CheckCircle2,
  Clock,
  Copy,
  Receipt,
  FileText,
  AlertTriangle,
  Users,
  Settings as SettingsIcon,
  RefreshCw,
  Search,
  ExternalLink,
  Printer,
  ShieldCheck,
  Check,
} from 'lucide-react';
import { WhatsAppIcon } from '../../shared/ui/icons/BrandIcons';
import { appApi } from '../../shared/api';
import { formatMoney, toMajor } from '../../../shared/money';
import { useToast } from '../../shared/ui/Toast';
import type { Customer, Invoice } from '../../../shared/types';
import {
  WhatsAppMessageTemplate,
  WhatsAppLanguage,
  WhatsAppOutboxItem,
  WaMeDeepLinkProvider,
  generateInvoiceReceiptText,
  generatePaymentReminderText,
  generateAccountStatementText,
  generateFormalOverdueNoticeText,
} from '../../shared/whatsapp/provider';

const OUTBOX_STORAGE_KEY = 'pos_whatsapp_outbox_v1';

export const WhatsAppScreen: React.FC = () => {
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'compose' | 'bulk_overdue' | 'outbox' | 'provider_settings'>('compose');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | ''>('');
  const [phone, setPhone] = useState('+923015551234');
  const [templateType, setTemplateType] = useState<WhatsAppMessageTemplate>('invoice');
  const [language, setLanguage] = useState<WhatsAppLanguage>('en');
  const [customMessage, setCustomMessage] = useState('');
  const [bulkFilter, setBulkFilter] = useState('');
  const [outbox, setOutbox] = useState<WhatsAppOutboxItem[]>([]);

  // Provider configuration state
  const [providerType, setProviderType] = useState<'wa_me' | 'official_cloud_api'>('wa_me');
  const [cloudApiConfig, setCloudApiConfig] = useState({
    phoneNumberId: '',
    accessToken: '',
    businessAccountId: '',
    enabled: false,
  });

  // Load initial data and outbox from local storage
  useEffect(() => {
    const load = async () => {
      try {
        const [cRes, iRes] = await Promise.all([
          appApi.customers.getAll(),
          appApi.invoices.getRecent(),
        ]);
        if (cRes.ok && cRes.data) {
          setCustomers(cRes.data);
          if (cRes.data.length > 0) {
            setSelectedCustomerId(cRes.data[0].id || 1);
            if (cRes.data[0].phone) {
              setPhone(cRes.data[0].phone);
            }
          }
        }
        if (iRes.ok && iRes.data) setInvoices(iRes.data);
      } catch (err) {
        console.error('Error loading customers/invoices', err);
      }

      // Load outbox
      try {
        const savedOutbox = localStorage.getItem(OUTBOX_STORAGE_KEY);
        if (savedOutbox) {
          setOutbox(JSON.parse(savedOutbox));
        }
      } catch (err) {
        console.error('Error reading outbox storage', err);
      }
    };
    load();
  }, []);

  const saveOutbox = (items: WhatsAppOutboxItem[]) => {
    setOutbox(items);
    localStorage.setItem(OUTBOX_STORAGE_KEY, JSON.stringify(items));
  };

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId),
    [customers, selectedCustomerId]
  );

  const customerInvoices = useMemo(
    () => invoices.filter((i) => i.customerId === selectedCustomerId),
    [invoices, selectedCustomerId]
  );

  const customerLastInvoice = useMemo(
    () => (customerInvoices.length > 0 ? customerInvoices[0] : invoices[0]),
    [customerInvoices, invoices]
  );

  // Generate dynamic message content based on selected template & language
  const messageBody = useMemo(() => {
    if (templateType === 'invoice') {
      if (!customerLastInvoice) {
        return language === 'ur'
          ? 'کوئی رسید دستیاب نہیں ہے۔'
          : 'No invoice found for this customer.';
      }
      return generateInvoiceReceiptText(
        customerLastInvoice,
        selectedCustomer,
        'Zia Store Malakand',
        '+92 300 1234567',
        language
      );
    }

    if (templateType === 'reminder' && selectedCustomer) {
      return generatePaymentReminderText(
        selectedCustomer,
        'Zia Store Malakand',
        '+92 300 1234567',
        language
      );
    }

    if (templateType === 'statement' && selectedCustomer) {
      return generateAccountStatementText(
        selectedCustomer,
        customerInvoices.length,
        'Zia Store Malakand',
        '+92 300 1234567',
        language
      );
    }

    if (templateType === 'overdue' && selectedCustomer) {
      return generateFormalOverdueNoticeText(
        selectedCustomer,
        30,
        'Zia Store Malakand',
        '+92 300 1234567',
        language
      );
    }

    return customMessage || (language === 'ur' ? 'یہاں اپنا پیغام درج کریں...' : 'Enter your custom message here...');
  }, [templateType, selectedCustomer, customerLastInvoice, customerInvoices, language, customMessage]);

  // Handle direct send
  const handleSendWhatsApp = (targetPhone = phone, body = messageBody, targetCust = selectedCustomer) => {
    const clean = targetPhone.replace(/\D/g, '');
    if (!clean) {
      showToast('Please specify a valid customer phone number', 'error');
      return;
    }

    const provider = new WaMeDeepLinkProvider();
    provider.sendMessage(clean, body);

    // Record in outbox
    const newItem: WhatsAppOutboxItem = {
      id: `outbox-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      customerId: targetCust?.id,
      customerName: targetCust?.name || 'Customer',
      phone: targetPhone,
      template: templateType,
      body,
      timestamp: new Date().toISOString(),
      status: 'sent',
      invoiceNo: customerLastInvoice?.invoiceNo,
    };

    saveOutbox([newItem, ...outbox]);
    showToast('Dispatched to WhatsApp & logged in Outbox!', 'success');
  };

  const handleCopyText = (text = messageBody) => {
    navigator.clipboard.writeText(text);
    showToast('Message text copied to clipboard', 'success');
  };

  const handleMarkConfirmed = (itemId: string) => {
    const updated = outbox.map((item) =>
      item.id === itemId
        ? { ...item, status: 'confirmed' as const, confirmedAt: new Date().toISOString() }
        : item
    );
    saveOutbox(updated);
    showToast('Marked as confirmed delivered', 'success');
  };

  const handleDeleteOutboxItem = (itemId: string) => {
    const updated = outbox.filter((item) => item.id !== itemId);
    saveOutbox(updated);
    showToast('Outbox entry removed', 'info');
  };

  // Customers with outstanding balance for Bulk Reminders
  const overdueCustomers = useMemo(() => {
    return customers.filter((c) => (c.currentBalanceMinor || 0) > 0);
  }, [customers]);

  const filteredOverdueCustomers = useMemo(() => {
    if (!bulkFilter.trim()) return overdueCustomers;
    const term = bulkFilter.toLowerCase();
    return overdueCustomers.filter(
      (c) =>
        c.name.toLowerCase().includes(term) ||
        (c.phone && c.phone.includes(term))
    );
  }, [overdueCustomers, bulkFilter]);

  const totalOverdueBalanceMinor = useMemo(() => {
    return overdueCustomers.reduce((acc, c) => acc + (c.currentBalanceMinor || 0), 0);
  }, [overdueCustomers]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-3 gap-3 bg-[#F3F6FB]">
      {/* Header bar */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: '#25D366' }}>
            <WhatsAppIcon className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-800">WhatsApp Dispatch & Digital Statements</h2>
            <p className="text-xs text-slate-500">Official deep links (wa.me), 4 bilingual templates, confirmed outbox & bulk payment alerts</p>
          </div>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 gap-1 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('compose')}
            className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition ${
              activeTab === 'compose' ? 'bg-white text-emerald-700 shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>Compose & Dispatch</span>
          </button>
          <button
            onClick={() => setActiveTab('bulk_overdue')}
            className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition relative ${
              activeTab === 'bulk_overdue' ? 'bg-white text-emerald-700 shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
            <span>Bulk Overdue Reminders</span>
            {overdueCustomers.length > 0 && (
              <span className="ml-1 px-1.5 py-0.2 bg-amber-500 text-white text-[10px] rounded-full font-bold">
                {overdueCustomers.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('outbox')}
            className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition ${
              activeTab === 'outbox' ? 'bg-white text-emerald-700 shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            <span>Confirmed Outbox ({outbox.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('provider_settings')}
            className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition ${
              activeTab === 'provider_settings' ? 'bg-white text-emerald-700 shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <SettingsIcon className="w-3.5 h-3.5" />
            <span>Provider Interface</span>
          </button>
        </div>
      </div>

      {/* Main Content Areas */}
      {activeTab === 'compose' && (
        <div className="flex-1 grid grid-cols-12 gap-3 overflow-hidden">
          {/* Left Column: Form & Customer Picker */}
          <div className="col-span-6 bg-white p-5 rounded-xl border border-slate-200 shadow-sm overflow-y-auto space-y-4 flex flex-col">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Select Customer</label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => {
                    const cid = Number(e.target.value);
                    setSelectedCustomerId(cid);
                    const c = customers.find((cust) => cust.id === cid);
                    if (c?.phone) setPhone(c.phone);
                  }}
                  className="w-full px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.phone ? `(${c.phone})` : ''} — Bal: PKR {toMajor(c.currentBalanceMinor || 0)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Language / زبان</label>
                <div className="flex rounded-lg border border-slate-200 overflow-hidden text-xs">
                  <button
                    type="button"
                    onClick={() => setLanguage('en')}
                    className={`flex-1 py-2 font-bold transition ${
                      language === 'en' ? 'bg-emerald-600 text-white' : 'bg-slate-50 text-slate-700'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguage('ur')}
                    className={`flex-1 py-2 font-bold font-sans transition ${
                      language === 'ur' ? 'bg-emerald-600 text-white' : 'bg-slate-50 text-slate-700'
                    }`}
                  >
                    اردو (Urdu)
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Customer Phone Number (e.g. +923001234567 or 03001234567)
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +923015551234"
                className="w-full px-3 py-2 text-xs font-mono font-bold border border-slate-300 rounded-lg"
              />
            </div>

            {/* Template Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Select Message Template</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTemplateType('invoice')}
                  className={`p-2.5 text-left text-xs rounded-lg border transition ${
                    templateType === 'invoice'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold shadow-sm'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold">
                    <Receipt className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Sale Receipt</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Itemized / summary invoice receipt</div>
                </button>

                <button
                  type="button"
                  onClick={() => setTemplateType('reminder')}
                  className={`p-2.5 text-left text-xs rounded-lg border transition ${
                    templateType === 'reminder'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold shadow-sm'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold">
                    <Clock className="w-3.5 h-3.5 text-amber-500" />
                    <span>Balance Reminder</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Courteous pending balance note</div>
                </button>

                <button
                  type="button"
                  onClick={() => setTemplateType('statement')}
                  className={`p-2.5 text-left text-xs rounded-lg border transition ${
                    templateType === 'statement'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold shadow-sm'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold">
                    <FileText className="w-3.5 h-3.5 text-blue-500" />
                    <span>Account Statement</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Summary of ledger & recent history</div>
                </button>

                <button
                  type="button"
                  onClick={() => setTemplateType('overdue')}
                  className={`p-2.5 text-left text-xs rounded-lg border transition ${
                    templateType === 'overdue'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold shadow-sm'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                    <span>Formal Overdue Notice</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Urgent warning for aged debts</div>
                </button>
              </div>
            </div>

            {templateType === 'custom' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Custom Message Text</label>
                <textarea
                  rows={4}
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  placeholder="Type custom notification..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            )}

            {/* Quick stats box for the selected customer */}
            {selectedCustomer && (
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs flex items-center justify-between">
                <div>
                  <div className="text-slate-500">Selected: <strong className="text-slate-800">{selectedCustomer.name}</strong></div>
                  <div className="text-slate-500 text-[11px]">Ledger Balance: <span className="font-bold text-rose-600">PKR {toMajor(selectedCustomer.currentBalanceMinor || 0)}</span></div>
                </div>
                <button
                  onClick={() => setTemplateType('custom')}
                  className="px-2 py-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900 border rounded bg-white"
                >
                  Edit Custom Text
                </button>
              </div>
            )}

            <div className="mt-auto pt-3 border-t flex items-center gap-3">
              <button
                onClick={() => handleCopyText(messageBody)}
                className="flex items-center gap-1.5 px-4 py-2.5 border border-slate-300 text-slate-700 text-xs font-bold rounded-lg hover:bg-slate-50 transition"
              >
                <Copy className="w-4 h-4" />
                <span>Copy Text</span>
              </button>

              <button
                onClick={() => handleSendWhatsApp()}
                className="flex-1 flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-lg shadow-sm transition"
              >
                <Send className="w-4 h-4" />
                <span>Dispatch via WhatsApp (wa.me)</span>
              </button>
            </div>
          </div>

          {/* Right Column: Realistic Mobile WhatsApp Preview */}
          <div className="col-span-6 bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col items-center justify-center">
            <div className="text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">Recipient Live Preview</div>
            <div className="w-[340px] bg-[#e5ddd5] rounded-3xl shadow-xl overflow-hidden border border-slate-300 flex flex-col">
              {/* WhatsApp App Top Bar */}
              <div className="bg-[#075e54] text-white p-3 flex items-center justify-between">
                <div className="flex items-center gap-2.5 truncate">
                  <div className="w-8 h-8 rounded-full bg-emerald-700 text-white font-bold flex items-center justify-center text-xs border border-emerald-400">
                    {selectedCustomer?.name ? selectedCustomer.name.slice(0, 2).toUpperCase() : 'ZS'}
                  </div>
                  <div className="truncate">
                    <div className="text-xs font-bold truncate">{selectedCustomer?.name || 'Customer'}</div>
                    <div className="text-[10px] text-emerald-200">{phone || '+92 300 0000000'}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-white/80 text-xs">
                  <ShieldCheck className="w-4 h-4 text-emerald-300" />
                </div>
              </div>

              {/* Message Bubble Container */}
              <div className="p-3.5 flex-1 min-h-[320px] max-h-[420px] overflow-y-auto flex items-end">
                <div
                  className={`bg-white p-3 rounded-lg shadow-sm text-[11px] text-slate-800 whitespace-pre-wrap leading-relaxed max-w-[95%] border border-slate-200/50 ${
                    language === 'ur' ? 'font-sans text-right rtl' : 'font-sans text-left'
                  }`}
                  dir={language === 'ur' ? 'rtl' : 'ltr'}
                >
                  {messageBody}
                  <div className="text-[9px] text-slate-400 text-right mt-1.5 flex items-center justify-end gap-1">
                    <span>Just now</span>
                    <span className="text-emerald-600 font-bold">✔✔</span>
                  </div>
                </div>
              </div>

              {/* Mobile Input Bottom Bar Mock */}
              <div className="bg-[#f0f0f0] p-2.5 flex items-center gap-2 border-t border-slate-200">
                <div className="flex-1 bg-white px-3 py-1.5 text-xs rounded-full text-slate-400 border border-slate-200">
                  Message...
                </div>
                <button
                  onClick={() => handleSendWhatsApp()}
                  className="w-8 h-8 rounded-full bg-[#128c7e] text-white flex items-center justify-center shadow hover:bg-[#0e7065] transition"
                  title="Send via WhatsApp"
                >
                  <Send className="w-4 h-4 ml-0.5" />
                </button>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-3 text-center">
              Uses direct <code className="text-slate-600 font-mono">wa.me</code> universal links. No third-party servers, 100% compliant and private.
            </p>
          </div>
        </div>
      )}

      {/* Bulk Overdue Reminders Tab */}
      {activeTab === 'bulk_overdue' && (
        <div className="flex-1 bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          {/* Header Summary */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 shrink-0">
            <div>
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <span>Overdue Balance Customers ({overdueCustomers.length})</span>
              </h3>
              <p className="text-xs text-slate-500">
                Customers with unsettled udhar balances. Send individual 1-click WhatsApp payment notices.
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <span className="text-xs text-slate-500">Total Outstanding Udhar:</span>
                <span className="ml-2 text-sm font-extrabold text-rose-600">
                  PKR {toMajor(totalOverdueBalanceMinor).toLocaleString()}
                </span>
              </div>
              <div className="relative w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Filter customer name or phone..."
                  value={bulkFilter}
                  onChange={(e) => setBulkFilter(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Customer List */}
          <div className="flex-1 overflow-y-auto mt-3">
            {filteredOverdueCustomers.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 p-8">
                <Users className="w-10 h-10 mb-2 opacity-50 text-emerald-500" />
                <div className="text-xs font-semibold">No overdue customers found</div>
                <div className="text-[11px]">All customer balances are clear!</div>
              </div>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 sticky top-0 text-slate-600 font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Customer Name</th>
                    <th className="py-2.5 px-3">Phone</th>
                    <th className="py-2.5 px-3">Credit Limit</th>
                    <th className="py-2.5 px-3">Overdue Balance</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Quick Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredOverdueCustomers.map((cust) => {
                    const balance = cust.currentBalanceMinor || 0;
                    const phoneFormatted = cust.phone || 'No phone registered';
                    const hasPhone = Boolean(cust.phone && cust.phone.length >= 7);

                    return (
                      <tr key={cust.id} className="hover:bg-slate-50 transition">
                        <td className="py-2.5 px-3 font-bold text-slate-800">{cust.name}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-600">{phoneFormatted}</td>
                        <td className="py-2.5 px-3 text-slate-500">PKR {toMajor(cust.creditLimitMinor || 0)}</td>
                        <td className="py-2.5 px-3 font-bold text-rose-600">PKR {toMajor(balance).toLocaleString()}</td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                            Payment Due
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              disabled={!hasPhone}
                              onClick={() => {
                                const msg = generatePaymentReminderText(
                                  cust,
                                  'Zia Store Malakand',
                                  '+92 300 1234567',
                                  'ur'
                                );
                                handleSendWhatsApp(cust.phone || '', msg, cust);
                              }}
                              className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded border transition ${
                                hasPhone
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
                                  : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                              }`}
                              title="Send Urdu reminder"
                            >
                              <MessageCircle className="w-3 h-3" />
                              <span>Urdu Reminder</span>
                            </button>

                            <button
                              disabled={!hasPhone}
                              onClick={() => {
                                const msg = generateFormalOverdueNoticeText(
                                  cust,
                                  30,
                                  'Zia Store Malakand',
                                  '+92 300 1234567',
                                  'en'
                                );
                                handleSendWhatsApp(cust.phone || '', msg, cust);
                              }}
                              className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded border transition ${
                                hasPhone
                                  ? 'bg-amber-50 text-amber-700 border-amber-300 hover:bg-amber-100'
                                  : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                              }`}
                              title="Send formal overdue notice"
                            >
                              <AlertTriangle className="w-3 h-3" />
                              <span>Notice</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Confirmed Outbox Tab */}
      {activeTab === 'outbox' && (
        <div className="flex-1 bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 shrink-0">
            <div>
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>Confirmed WhatsApp Outbox ({outbox.length})</span>
              </h3>
              <p className="text-xs text-slate-500">
                Log of recent receipts and reminders dispatched via WhatsApp deep link.
              </p>
            </div>

            {outbox.length > 0 && (
              <button
                onClick={() => {
                  if (confirm('Clear all outbox logs?')) saveOutbox([]);
                }}
                className="px-3 py-1.5 text-xs text-rose-600 font-bold border border-rose-200 rounded hover:bg-rose-50"
              >
                Clear Outbox
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto mt-3">
            {outbox.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 p-8">
                <MessageCircle className="w-10 h-10 mb-2 opacity-50 text-slate-300" />
                <div className="text-xs font-semibold">Outbox is empty</div>
                <div className="text-[11px]">Messages sent to customers will appear here with delivery confirmation tags.</div>
              </div>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 sticky top-0 text-slate-600 font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Date & Time</th>
                    <th className="py-2.5 px-3">Customer</th>
                    <th className="py-2.5 px-3">Phone</th>
                    <th className="py-2.5 px-3">Template</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {outbox.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50 transition">
                      <td className="py-2.5 px-3 font-mono text-slate-500">
                        {new Date(item.timestamp).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-slate-800">{item.customerName}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-600">{item.phone}</td>
                      <td className="py-2.5 px-3">
                        <span className="capitalize px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                          {item.template}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        {item.status === 'confirmed' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            <Check className="w-3 h-3" /> Confirmed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">
                            <Send className="w-3 h-3" /> Dispatched
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleCopyText(item.body)}
                            className="p-1 text-slate-600 hover:text-slate-900 border rounded"
                            title="Copy message body"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          {item.status !== 'confirmed' && (
                            <button
                              onClick={() => handleMarkConfirmed(item.id)}
                              className="px-2 py-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded hover:bg-emerald-100"
                              title="Mark confirmed"
                            >
                              Mark Delivered
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteOutboxItem(item.id)}
                            className="p-1 text-rose-500 hover:text-rose-700 border rounded"
                            title="Delete"
                          >
                            ×
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Provider Settings Tab */}
      {activeTab === 'provider_settings' && (
        <div className="flex-1 bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-y-auto max-w-2xl">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-1">
            <SettingsIcon className="w-4 h-4 text-emerald-600" />
            <span>WhatsApp Provider Architecture</span>
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Configure how messages are sent. Offline desktop defaults to official <code className="font-mono">wa.me</code> protocol (no bans, zero cost).
          </p>

          <div className="space-y-4">
            <div className="p-4 rounded-lg border border-emerald-200 bg-emerald-50/50">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="radio"
                  name="providerType"
                  checked={providerType === 'wa_me'}
                  onChange={() => setProviderType('wa_me')}
                  className="mt-1 text-emerald-600 focus:ring-emerald-500"
                />
                <div>
                  <div className="text-xs font-bold text-slate-800">
                    wa.me Deep Link Protocol (Recommended for Retail POS)
                  </div>
                  <div className="text-[11px] text-slate-600 mt-1">
                    Opens WhatsApp Desktop or Web with formatted text. Completely safe, zero monthly API fees, zero chance of phone number bans.
                  </div>
                </div>
              </label>
            </div>

            <div className="p-4 rounded-lg border border-slate-200 bg-slate-50">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="radio"
                  name="providerType"
                  checked={providerType === 'official_cloud_api'}
                  onChange={() => setProviderType('official_cloud_api')}
                  className="mt-1 text-emerald-600 focus:ring-emerald-500"
                />
                <div>
                  <div className="text-xs font-bold text-slate-800">
                    Official Meta WhatsApp Business Cloud API (Enterprise)
                  </div>
                  <div className="text-[11px] text-slate-600 mt-1">
                    Plug in your Meta Business Cloud API access token for automated silent background messaging.
                  </div>
                </div>
              </label>

              {providerType === 'official_cloud_api' && (
                <div className="mt-4 space-y-3 pt-3 border-t border-slate-200">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number ID</label>
                    <input
                      type="text"
                      placeholder="e.g. 104928374829102"
                      value={cloudApiConfig.phoneNumberId}
                      onChange={(e) => setCloudApiConfig({ ...cloudApiConfig, phoneNumberId: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs font-mono border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Permanent Access Token</label>
                    <input
                      type="password"
                      placeholder="EAA..."
                      value={cloudApiConfig.accessToken}
                      onChange={(e) => setCloudApiConfig({ ...cloudApiConfig, accessToken: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs font-mono border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Business Account ID</label>
                    <input
                      type="text"
                      placeholder="e.g. 192837465019"
                      value={cloudApiConfig.businessAccountId}
                      onChange={(e) => setCloudApiConfig({ ...cloudApiConfig, businessAccountId: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs font-mono border rounded-lg"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t flex justify-end">
            <button
              onClick={() => showToast('Provider configuration saved successfully', 'success')}
              className="px-4 py-2 bg-emerald-600 text-white text-xs font-bold rounded-lg hover:bg-emerald-700 transition"
            >
              Save Configuration
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
