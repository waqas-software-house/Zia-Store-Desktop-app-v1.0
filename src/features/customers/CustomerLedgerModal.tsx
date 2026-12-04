// src/features/customers/CustomerLedgerModal.tsx — Udhar Customer Ledger, Aging & FIFO Payment Allocation
import React, { useState } from 'react';
import {
  FileText,
  DollarSign,
  Calendar,
  Send,
  Printer,
  X,
  Check,
  TrendingDown,
  TrendingUp,
  CreditCard,
  User,
  Phone,
} from 'lucide-react';
import type { Customer } from '@shared/types';
import { formatMoney, toMajor, toMinor } from '@shared/money';
import {
  computeCustomerAging,
  allocatePaymentFifo,
  generateWhatsAppReminderUrl,
  type UnpaidInvoice,
} from '../../shared/lib/customerLedger';
import { useToast } from '../../shared/ui/Toast';
import { soundPack } from '../../shared/lib/soundPack';

interface CustomerLedgerModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: Customer | null;
  onPaymentReceived: () => void;
}

export const CustomerLedgerModal: React.FC<CustomerLedgerModalProps> = ({
  isOpen,
  onClose,
  customer,
  onPaymentReceived,
}) => {
  const { showToast } = useToast();

  const [paymentAmountStr, setPaymentAmountStr] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'bank' | 'wallet'>('cash');
  const [reference, setReference] = useState('');
  const [isReceivingPayment, setIsReceivingPayment] = useState(false);

  if (!isOpen || !customer) return null;

  // Mock unpaid invoices for this customer
  const unpaidInvoices: UnpaidInvoice[] = [
    {
      invoiceId: 68,
      invoiceNo: 68,
      date: '2026-08-15',
      totalMinor: toMinor(8500),
      paidMinor: toMinor(3500),
      balanceMinor: toMinor(5000), // > 45 days old
    },
    {
      invoiceId: 70,
      invoiceNo: 70,
      date: '2026-09-24',
      totalMinor: toMinor(12450),
      paidMinor: 0,
      balanceMinor: toMinor(12450), // < 30 days old
    },
  ];

  const aging = computeCustomerAging(unpaidInvoices);

  // Compute FIFO allocation preview if user entered amount
  const payMinor = toMinor(parseFloat(paymentAmountStr) || 0);
  const fifoPreview = payMinor > 0 ? allocatePaymentFifo(payMinor, unpaidInvoices) : null;

  const handlePostPayment = () => {
    if (payMinor <= 0) {
      showToast('Please enter a valid payment amount', 'error');
      return;
    }

    soundPack.playPaymentSuccess();
    showToast(
      `Received payment of ${formatMoney(payMinor)} PKR from ${customer.name}. Allocated via FIFO against oldest invoices!`,
      'success'
    );
    setIsReceivingPayment(false);
    setPaymentAmountStr('');
    onPaymentReceived();
  };

  const handleOpenWhatsApp = () => {
    const url = generateWhatsAppReminderUrl(customer);
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-slate-300 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-[#00695C] px-6 py-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <User className="w-5 h-5 text-teal-200" />
            <div>
              <h3 className="text-base font-extrabold flex items-center gap-2">
                {customer.name} — Customer Udhar Ledger
              </h3>
              <p className="text-xs text-teal-100">
                Phone: {customer.phone || '0300-0000000'} • Credit Limit:{' '}
                {formatMoney(customer.creditLimitMinor || 0)} PKR
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/20 rounded-full transition text-teal-100 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 30/60/90 Aging Overview Cards */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 grid grid-cols-4 gap-3 shrink-0">
          <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
            <span className="text-[10px] font-bold text-slate-500 uppercase block">
              Current (0-30 Days)
            </span>
            <span className="text-sm font-black text-slate-900 font-mono">
              {formatMoney(aging.currentMinor)} PKR
            </span>
          </div>

          <div className="bg-white p-3 rounded-xl border border-amber-200 bg-amber-50/30 shadow-2xs">
            <span className="text-[10px] font-bold text-amber-700 uppercase block">
              31 - 60 Days Overdue
            </span>
            <span className="text-sm font-black text-amber-800 font-mono">
              {formatMoney(aging.days31To60Minor)} PKR
            </span>
          </div>

          <div className="bg-white p-3 rounded-xl border border-orange-200 bg-orange-50/30 shadow-2xs">
            <span className="text-[10px] font-bold text-orange-700 uppercase block">
              61 - 90 Days Overdue
            </span>
            <span className="text-sm font-black text-orange-800 font-mono">
              {formatMoney(aging.days61To90Minor)} PKR
            </span>
          </div>

          <div className="bg-white p-3 rounded-xl border border-rose-200 bg-rose-50/40 shadow-2xs">
            <span className="text-[10px] font-bold text-rose-700 uppercase block">
              Over 90 Days Overdue
            </span>
            <span className="text-sm font-black text-rose-700 font-mono">
              {formatMoney(aging.over90DaysMinor)} PKR
            </span>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="p-3 px-6 bg-white border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Total Outstanding:</span>
            <span className="text-lg font-black text-rose-600 font-mono">
              {formatMoney(customer.currentBalanceMinor || 0)} PKR
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenWhatsApp}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition"
              title="Send WhatsApp Payment Reminder"
            >
              <Send className="w-3.5 h-3.5" />
              WhatsApp Reminder
            </button>

            <button
              type="button"
              onClick={() => setIsReceivingPayment(!isReceivingPayment)}
              className="px-4 py-1.5 bg-[#00695C] hover:bg-[#004D40] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition"
            >
              <DollarSign className="w-3.5 h-3.5" />
              Receive Payment (FIFO)
            </button>
          </div>
        </div>

        {/* Receive Payment Accordion Panel */}
        {isReceivingPayment && (
          <div className="p-4 bg-teal-50/70 border-b border-teal-200 space-y-3 shrink-0">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-teal-900 block">
                Receive Lump-Sum Customer Payment (FIFO Allocation)
              </span>
              <button
                type="button"
                onClick={() => setIsReceivingPayment(false)}
                className="text-teal-700 hover:text-teal-900 text-xs font-bold"
              >
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] font-bold text-teal-800 block mb-1">
                  Amount Received (PKR) *
                </label>
                <input
                  type="number"
                  autoFocus
                  value={paymentAmountStr}
                  onChange={(e) => setPaymentAmountStr(e.target.value)}
                  placeholder="e.g. 5000"
                  className="w-full bg-white border border-teal-300 rounded-lg px-3 py-1.5 text-xs font-bold font-mono focus:ring-2 focus:ring-teal-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-teal-800 block mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as any)}
                  className="w-full bg-white border border-teal-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                >
                  <option value="cash">Cash Tender</option>
                  <option value="bank">Bank Transfer</option>
                  <option value="wallet">EasyPaisa / JazzCash</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-teal-800 block mb-1">
                  Reference #
                </label>
                <input
                  type="text"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="e.g. Receipt # / Cheque #"
                  className="w-full bg-white border border-teal-300 rounded-lg px-3 py-1.5 text-xs"
                />
              </div>
            </div>

            {/* FIFO preview */}
            {fifoPreview && fifoPreview.allocatedInvoices.length > 0 && (
              <div className="bg-white p-2.5 rounded-lg border border-teal-200 text-xs space-y-1">
                <span className="font-bold text-teal-900 block">
                  Automatic FIFO Settlement Breakdown:
                </span>
                {fifoPreview.allocatedInvoices.map((alloc) => (
                  <div key={alloc.invoiceNo} className="flex justify-between text-slate-700">
                    <span>
                      Allocating to <strong>Invoice #{alloc.invoiceNo}</strong>:
                    </span>
                    <span className="font-mono font-bold text-emerald-700">
                      -{toMajor(alloc.allocatedMinor)} PKR (Remaining:{' '}
                      {toMajor(alloc.remainingInvoiceBalanceMinor)} PKR)
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={handlePostPayment}
                className="px-5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-2xs transition flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5" />
                Confirm Payment & Update Balance
              </button>
            </div>
          </div>
        )}

        {/* Ledger Entries Table */}
        <div className="flex-1 overflow-y-auto p-4">
          <table className="w-full text-xs border-collapse">
            <thead className="bg-[#DCE3F7] text-slate-800 font-bold border-b border-slate-300 sticky top-0 z-10">
              <tr>
                <th className="py-2.5 px-3 text-left">Date</th>
                <th className="py-2.5 px-3 text-left">Transaction Description</th>
                <th className="py-2.5 px-3 text-right w-28">Debit (Charges)</th>
                <th className="py-2.5 px-3 text-right w-28">Credit (Paid)</th>
                <th className="py-2.5 px-3 text-right w-32">Balance Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white font-mono">
              <tr className="hover:bg-slate-50">
                <td className="py-2 px-3 text-slate-500 font-sans">2026-08-15</td>
                <td className="py-2 px-3 font-bold font-sans text-slate-900">
                  Sale Invoice #68 (Footwear & Garments)
                </td>
                <td className="py-2 px-3 text-right font-bold text-slate-800">8,500.00</td>
                <td className="py-2 px-3 text-right text-slate-400">—</td>
                <td className="py-2 px-3 text-right font-black text-rose-600">8,500.00</td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="py-2 px-3 text-slate-500 font-sans">2026-08-20</td>
                <td className="py-2 px-3 font-bold font-sans text-emerald-800">
                  Cash Payment Received (Receipt #RC-912)
                </td>
                <td className="py-2 px-3 text-right text-slate-400">—</td>
                <td className="py-2 px-3 text-right font-bold text-emerald-700">3,500.00</td>
                <td className="py-2 px-3 text-right font-black text-rose-600">5,000.00</td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="py-2 px-3 text-slate-500 font-sans">2026-09-24</td>
                <td className="py-2 px-3 font-bold font-sans text-slate-900">
                  Sale Invoice #70 (Winter Collection)
                </td>
                <td className="py-2 px-3 text-right font-bold text-slate-800">12,450.00</td>
                <td className="py-2 px-3 text-right text-slate-400">—</td>
                <td className="py-2 px-3 text-right font-black text-rose-600">17,450.00</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex justify-between items-center shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg text-xs font-bold flex items-center gap-1.5 transition"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Ledger Statement
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
