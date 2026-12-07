import { PosValue, usePosLocale } from '../posLocale';
// src/features/pos/components/ReverseSaleModal.tsx — Comprehensive Customer Return & Sale Reversal
import React, { useState } from 'react';
import {
  RotateCcw,
  X,
  Search,
  Check,
  AlertTriangle,
  Receipt,
  ShieldAlert,
  ArrowRight,
  Package,
} from 'lucide-react';
import { formatMoney, toMajor, toMinor } from '../../../../shared/money';
import { useToast } from '../../../shared/ui/Toast';
import { soundPack } from '../../../shared/lib/soundPack';
import { ManagerPinModal } from './ManagerPinModal';
import { posAutomation } from '../../../shared/lib/posAutomation';
import { appApi } from '../../../shared/api';
import { usePosStore } from '../posStore';

interface ReverseSaleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

interface ReturnLineItem {
  id: string;
  description: string;
  soldQty: number;
  returnQty: number;
  rateMinor: number;
  restockItem: boolean;
}

export const ReverseSaleModal: React.FC<ReverseSaleModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const { copy, label, dir, ur } = usePosLocale();
  const { showToast } = useToast();

  const [mode, setMode] = useState<'with_invoice' | 'without_invoice'>('with_invoice');
  const [invoiceQuery, setInvoiceQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [loadedInvoice, setLoadedInvoice] = useState<any | null>(null);

  // Return items
  const [returnItems, setReturnItems] = useState<ReturnLineItem[]>([]);
  const [refundMethod, setRefundMethod] = useState<'cash' | 'credit' | 'bank' | 'exchange'>('cash');
  const [reason, setReason] = useState('Customer changed mind');
  const [notes, setNotes] = useState('');

  // Manager PIN modal state
  const [isPinOpen, setIsPinOpen] = useState(false);
  const [pendingModeSwitch, setPendingModeSwitch] = useState(false);

  if (!isOpen) return null;

  // Real SQLite invoice search
  const handleSearchInvoice = async () => {
    const q = invoiceQuery.trim();
    if (!q) {
      showToast(copy("Enter an invoice number to search", "تلاش کے لیے انوائس نمبر درج کریں۔"), 'error');
      return;
    }

    setIsSearching(true);
    try {
      const res = await appApi.invoices.getRecent();
      const all = res.ok && Array.isArray(res.data) ? res.data : [];
      const found = all.find(
        (inv) =>
          String(inv.invoiceNo) === q ||
          String(inv.id) === q ||
          `INV-${inv.invoiceNo}`.toLowerCase() === q.toLowerCase()
      );

      if (!found) {
        soundPack.playError();
        setLoadedInvoice(null);
        setReturnItems([]);
        showToast(copy(`Invoice #${q} not found in database`, `انوائس نمبر ${q} ڈیٹابیس میں نہیں ملی۔`), 'error');
        return;
      }

      if (found.status === 'void') {
        soundPack.playError();
        showToast(copy(`Invoice #${found.invoiceNo} is already voided`, `انوائس نمبر ${found.invoiceNo} پہلے ہی منسوخ ہے۔`), 'error');
        return;
      }

      const items: ReturnLineItem[] = (found.items || []).map((item: any, idx: number) => ({
        id: String(item.id || item.productId || idx),
        description: item.description || `Item #${item.productId}`,
        soldQty: Number(item.qty) || 1,
        returnQty: Number(item.qty) || 1,
        rateMinor: Number(item.rateMinor) || 0,
        restockItem: true,
      }));

      setLoadedInvoice({
        id: found.id,
        invoiceNo: found.invoiceNo,
        date: found.date ? new Date(found.date).toLocaleDateString() : new Date().toLocaleDateString(),
        customerName: found.customerName || 'CASH SALE',
        customerId: found.customerId || 1,
      });
      setReturnItems(items);
      soundPack.playScanSuccess();
      showToast(copy(`Loaded Invoice #${found.invoiceNo}`, `انوائس نمبر ${found.invoiceNo} لوڈ ہو گئی۔`), 'success');
    } catch (err: any) {
      soundPack.playError();
      showToast(err?.message || copy("Error searching invoice", "انوائس کی تلاش میں خرابی ہوئی۔"), 'error');
    } finally {
      setIsSearching(false);
    }
  };

  const handleReturnWithoutInvoice = () => {
    // Permission gated
    setPendingModeSwitch(true);
    setIsPinOpen(true);
  };

  const totalRefundMinor = returnItems.reduce(
    (sum, item) => sum + item.returnQty * item.rateMinor,
    0
  );

  const handleProcessReturn = async () => {
    if (returnItems.every((i) => i.returnQty === 0)) {
      soundPack.playError();
      showToast(copy("Please select at least 1 item and quantity to return", "واپسی کے لیے کم از کم ایک آئٹم اور مقدار منتخب کریں۔"), 'error');
      return;
    }

    try {
      const fullReason = `${reason}${notes ? ` — ${notes}` : ''} (Refund: ${refundMethod.toUpperCase()})`;
      if (loadedInvoice?.id) {
        const voidRes = await appApi.invoices.void(loadedInvoice.id, fullReason);
        if (!voidRes.ok) {
          soundPack.playError();
          showToast(voidRes.error || copy("Could not reverse invoice", "انوائس واپس نہیں کی جا سکی۔"), 'error');
          return;
        }
      }
      if (refundMethod === 'cash' && totalRefundMinor > 0) {
        await appApi.cashBook
          .add('out', 'Sales Return', totalRefundMinor, `Return Invoice #${loadedInvoice?.invoiceNo || 'Manual'}: ${reason}`)
          .catch(() => {});
      } else if (refundMethod === 'exchange' && totalRefundMinor > 0) {
        usePosStore.getState().setDiscountAmount(totalRefundMinor);
      }

      soundPack.playPaymentSuccess();
      posAutomation.kickDrawer();

      showToast(
        refundMethod === 'exchange'
          ? copy(
              `Exchange credit Rs ${formatMoney(totalRefundMinor)} applied to active POS cart! Scan replacement items now.`,
              `تبدیلی کا کریڈٹ Rs ${formatMoney(totalRefundMinor)} موجودہ پی او ایس کارٹ میں شامل ہو گیا! اب متبادل اشیاء اسکین کریں۔`
            )
          : copy(`Return recorded. Refund: Rs ${formatMoney(totalRefundMinor)} via ${refundMethod.toUpperCase()}`, `واپسی درج ہو گئی۔ رقم: Rs ${formatMoney(totalRefundMinor)}، طریقہ: ${refundMethod === 'cash' ? 'نقد' : refundMethod === 'credit' ? 'کسٹمر کا کھاتہ' : 'بینک'}۔`),
        'success'
      );

      if (onSuccess) onSuccess();
      onClose();
    } catch (err: any) {
      soundPack.playError();
      showToast(err?.message || copy("Failed to process return", "واپسی مکمل نہیں ہو سکی۔"), 'error');
    }
  };

  return (
    <>
      <div dir={dir} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
        <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-300 flex flex-col max-h-[90vh]">
          {/* Header */}
          <div className="bg-[#EA580C] px-6 py-4 text-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <RotateCcw className="w-5 h-5 text-amber-200" />
              <div>
                <h3 className="text-base font-extrabold">{label("Reverse Sale / Customer Return", "فروخت کی واپسی / کسٹمر کی واپسی")}</h3>
                <p className="text-xs text-orange-100">
                  {label("Restore inventory stock & refund customer cash or ledger", "اشیا اسٹاک میں واپس شامل کریں اور رقم نقد یا کسٹمر کے کھاتے میں واپس کریں")}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              aria-label={copy("Close", "بند کریں")}
            className="p-1 hover:bg-white/20 rounded-full transition text-orange-100 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 overflow-y-auto space-y-4">
            {/* Mode switch */}
            <div className="flex items-center justify-between bg-slate-100 p-1.5 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setMode('with_invoice')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition ${
                  mode === 'with_invoice'
                    ? 'bg-white shadow-xs text-slate-900'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label("Return with Original Invoice", "اصل انوائس کے ساتھ واپسی")}
              </button>
              <button
                type="button"
                onClick={handleReturnWithoutInvoice}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  mode === 'without_invoice'
                    ? 'bg-white shadow-xs text-slate-900'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                {label("Return Without Invoice (PIN Required)", "انوائس کے بغیر واپسی (پن ضروری)")}
              </button>
            </div>

            {/* Invoice Search Input */}
            {mode === 'with_invoice' && (
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <input
                    dir="ltr"
                    type="text"
                    value={invoiceQuery}
                    onChange={(e) => setInvoiceQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearchInvoice()}
                    placeholder={copy("Enter Invoice # (e.g. 70 or 71)...", "انوائس نمبر درج کریں (مثلاً 70 یا 71)…")}
                    className="w-full ps-9 pe-3 py-2 text-xs font-bold border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:outline-none"
                    autoFocus
                  />
                  <Search className="w-4 h-4 text-slate-400 absolute start-3 top-2.5" />
                </div>
                <button
                  type="button"
                  onClick={handleSearchInvoice}
                  disabled={isSearching}
                  className="px-5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
                >
                  {isSearching ? label('Searching...', 'تلاش جاری ہے…') : label('Lookup Invoice', 'انوائس تلاش کریں')}
                </button>
              </div>
            )}

            {/* Loaded Invoice details */}
            {loadedInvoice && (
              <div className="bg-orange-50/60 border border-orange-200 rounded-xl p-3 flex justify-between items-center text-xs">
                <div>
                  <span className="font-bold text-orange-900">
                    {label("Original Invoice", "اصل انوائس")} <PosValue>#{loadedInvoice.invoiceNo}</PosValue>
                  </span>
                  <span className="text-orange-700 ms-2">{label("Date:", "تاریخ:")} <PosValue>{loadedInvoice.date}</PosValue></span>
                </div>
                <div className="font-semibold text-slate-700">
                  {label("Customer:", "کسٹمر:")} <span className="font-bold text-slate-900">{loadedInvoice.customerName === 'CASH SALE' ? label('CASH SALE', 'نقد فروخت') : loadedInvoice.customerName === 'COUNTER RETURN' ? label('COUNTER RETURN', 'کاؤنٹر پر واپسی') : <bdi>{loadedInvoice.customerName}</bdi>}</span>
                </div>
              </div>
            )}

            {/* Return line items grid */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">
                {label("Select Items and Return Quantities", "اشیا اور واپسی کی مقدار منتخب کریں")}
              </label>
              {returnItems.length === 0 ? (
                <div className="p-8 border border-dashed border-slate-300 rounded-xl text-center text-slate-400 text-xs">
                  {label("Lookup an invoice above to view returnable items", "واپسی کے قابل اشیا دیکھنے کے لیے اوپر انوائس تلاش کریں")}
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                      <tr>
                        <th className="py-2 px-3 text-start">{label("Item Description", "آئٹم کی تفصیل")}</th>
                        <th className="py-2 px-2 text-center w-20">{label("Sold Qty", "فروخت شدہ مقدار")}</th>
                        <th className="py-2 px-2 text-center w-24">{label("Return Qty", "واپسی کی مقدار")}</th>
                        <th className="py-2 px-3 text-end w-24">{label("Rate", "قیمت")}</th>
                        <th className="py-2 px-3 text-end w-24">{label("Refund", "واپسی کی رقم")}</th>
                        <th className="py-2 px-3 text-center w-24">{label("Restock", "اسٹاک میں واپس")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {returnItems.map((item, idx) => (
                        <tr key={item.id} className="hover:bg-slate-50/60">
                          <td className="py-2.5 px-3 font-bold text-slate-800">{item.description === 'General Returned Item' ? label(item.description, 'واپس کیا گیا عام آئٹم') : <bdi>{item.description}</bdi>}</td>
                          <td className="py-2.5 px-2 text-center font-mono text-slate-500">
                            {item.soldQty}
                          </td>
                          <td className="py-2.5 px-2 text-center">
                            <input
                              dir="ltr"
                              type="number"
                              min="0"
                              max={item.soldQty}
                              value={item.returnQty}
                              onChange={(e) => {
                                const val = Math.min(
                                  item.soldQty,
                                  Math.max(0, parseInt(e.target.value, 10) || 0)
                                );
                                const next = [...returnItems];
                                next[idx].returnQty = val;
                                setReturnItems(next);
                              }}
                              className="w-16 text-center font-bold border border-slate-300 rounded py-1 focus:ring-1 focus:ring-orange-500 focus:outline-none"
                            />
                          </td>
                          <td className="py-2.5 px-3 text-end font-mono text-slate-600">
                            {formatMoney(item.rateMinor)}
                          </td>
                          <td className="py-2.5 px-3 text-end font-mono font-bold text-orange-700">
                            {formatMoney(item.returnQty * item.rateMinor)}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={item.restockItem}
                              onChange={(e) => {
                                const next = [...returnItems];
                                next[idx].restockItem = e.target.checked;
                                setReturnItems(next);
                              }}
                              title={copy("Check to return item back to inventory", "آئٹم اسٹاک میں واپس شامل کرنے کے لیے نشان لگائیں")}
                              className="w-4 h-4 rounded text-orange-600 cursor-pointer"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Return Reason and Refund Method */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">{label("Return Reason", "واپسی کی وجہ")}</label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold bg-white focus:outline-none"
                >
                  <option value="Customer changed mind">{copy("Customer changed mind", "کسٹمر نے ارادہ بدل لیا")}</option>
                  <option value="Defective / Damaged product">{copy("Defective / Damaged product", "خراب یا نقصان زدہ پروڈکٹ")}</option>
                  <option value="Expired or near expiry">{copy("Expired or near expiry", "میعاد ختم یا ختم ہونے کے قریب")}</option>
                  <option value="Wrong item or size delivered">{copy("Wrong item or size delivered", "غلط آئٹم یا سائز دیا گیا")}</option>
                  <option value="Billing error / duplicate scan">{copy("Billing error / duplicate scan", "بلنگ میں غلطی یا دوبارہ اسکین")}</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">{label("Refund Method", "رقم کی واپسی کا طریقہ")}</label>
                <select
                  value={refundMethod}
                  onChange={(e) => setRefundMethod(e.target.value as any)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold bg-white focus:outline-none"
                >
                  <option value="cash">{copy("Cash Refund", "نقد واپسی")}</option>
                  <option value="exchange">{copy("Exchange (Credit to Active POS Cart)", "تبدیلی (نئے بل میں کریڈٹ)")}</option>
                  <option value="credit">{copy("Credit to Customer Ledger", "کسٹمر کے کھاتے میں واپسی")}</option>
                  <option value="bank">{copy("Bank / Online Refund", "بینک / آن لائن واپسی")}</option>
                </select>
              </div>
            </div>

            {/* Total Refund Banner */}
            <div className="bg-orange-50 border border-orange-200 rounded-xl p-3.5 flex justify-between items-center">
              <div>
                <span className="text-xs font-bold text-orange-800 block">{label("Total Refund Amount", "واپسی کی کل رقم")}</span>
                <span className="text-xs text-orange-700">{label("Restocking approved items to warehouse", "منظور شدہ اشیا اسٹاک میں واپس شامل ہوں گی")}</span>
              </div>
              <div className="text-2xl font-black text-orange-700 font-mono">
                {formatMoney(totalRefundMinor)} <span className="text-sm font-bold text-orange-600">PKR</span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
            >
              {label("Cancel", "منسوخ کریں")}
            </button>
            <button
              type="button"
              onClick={handleProcessReturn}
              disabled={totalRefundMinor <= 0}
              className="px-6 py-2 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white rounded-xl text-xs font-extrabold flex items-center gap-2 shadow-sm transition"
            >
              <Check className="w-4 h-4" />
              {label("Process Return & Print Note", "واپسی مکمل کریں اور پرچی پرنٹ کریں")}
            </button>
          </div>
        </div>
      </div>

      {/* Manager PIN for returning without invoice */}
      <ManagerPinModal
        isOpen={isPinOpen}
        onClose={() => setIsPinOpen(false)}
        title={copy("Manager Return Override", "واپسی کے لیے منیجر کی منظوری")}
        reason="Processing a customer return without an original invoice requires supervisor PIN authorization."
        onSuccess={() => {
          setIsPinOpen(false);
          setMode('without_invoice');
          setLoadedInvoice({
            invoiceNo: 'MANUAL',
            date: new Date().toLocaleDateString(),
            customerName: 'COUNTER RETURN',
            customerId: 1,
          });
          setReturnItems([
            {
              id: 'manual-1',
              description: 'General Returned Item',
              soldQty: 10,
              returnQty: 1,
              rateMinor: toMinor(1000),
              restockItem: true,
            },
          ]);
        }}
      />
    </>
  );
};
