// src/features/stock/components/ExpiryReportModal.tsx — Expiry Batches Report & One-Click Write-Off
import React, { useState } from 'react';
import {
  Calendar,
  AlertTriangle,
  X,
  Filter,
  Trash2,
  Check,
  ShieldAlert,
  ArrowRight,
  Download,
} from 'lucide-react';
import type { Product } from '../../../../shared/types';
import { formatMoney, toMajor } from '../../../../shared/money';
import { classifyExpiry, type BatchItem } from '../services/stockCalculations';
import { useToast } from '../../../shared/ui/Toast';
import { soundPack } from '../../../shared/lib/soundPack';
import { appApi } from '../../../shared/api';

interface ExpiryReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  onSuccess: () => void;
}

// Demo batch records
const INITIAL_DEMO_BATCHES: BatchItem[] = [
  {
    id: 1,
    productId: 7,
    productName: 'WESTERN 3',
    sku: 'SKU-0407',
    batchNo: 'BAT-2026-09A',
    expiryDate: '2026-10-15', // Near expiry (approx 14 days)
    qty: 4,
    costMinor: 290000,
  },
  {
    id: 2,
    productId: 5,
    productName: 'WESTERN 5',
    sku: 'SKU-0405',
    batchNo: 'BAT-2026-08X',
    expiryDate: '2026-09-20', // Expired (approx -10 days)
    qty: 2,
    costMinor: 300000,
  },
  {
    id: 3,
    productId: 1,
    productName: 'WESTERN 9',
    sku: 'SKU-0401',
    batchNo: 'BAT-2026-07K',
    expiryDate: '2026-11-28', // 58 days
    qty: 8,
    costMinor: 240000,
  },
  {
    id: 4,
    productId: 3,
    productName: 'WESTERN 8',
    sku: 'SKU-0403',
    batchNo: 'BAT-2026-06M',
    expiryDate: '2026-12-30', // 90 days
    qty: 12,
    costMinor: 140000,
  },
];

export const ExpiryReportModal: React.FC<ExpiryReportModalProps> = ({
  isOpen,
  onClose,
  products,
  onSuccess,
}) => {
  const { showToast } = useToast();
  const [batches, setBatches] = useState<BatchItem[]>(INITIAL_DEMO_BATCHES);
  const [windowFilter, setWindowFilter] = useState<'all' | 'expired' | '30' | '60' | '90'>('all');
  const [isWritingOff, setIsWritingOff] = useState(false);

  if (!isOpen) return null;

  const analyzedBatches = batches.map((b) => {
    const classification = classifyExpiry(b.expiryDate);
    const totalCostMinor = b.qty * b.costMinor;
    return {
      ...b,
      ...classification,
      totalCostMinor,
    };
  });

  const filtered = analyzedBatches.filter((b) => {
    if (windowFilter === 'expired') return b.isExpired;
    if (windowFilter === '30') return b.window === '30_days' || b.isExpired;
    if (windowFilter === '60') return b.window === '30_days' || b.window === '60_days' || b.isExpired;
    if (windowFilter === '90') return b.window !== 'safe';
    return true;
  });

  const expiredBatches = analyzedBatches.filter((b) => b.isExpired);
  const totalExpiredCostMinor = expiredBatches.reduce((sum, b) => sum + b.totalCostMinor, 0);

  // One-click write-off expired stock
  const handleWriteOffExpired = async () => {
    if (expiredBatches.length === 0) {
      showToast('No expired batches to write off', 'info');
      return;
    }

    if (
      !confirm(
        `Are you sure you want to write off ${expiredBatches.length} expired batches (${formatMoney(totalExpiredCostMinor)} PKR total value)? This will deduct stock from inventory.`
      )
    ) {
      return;
    }

    setIsWritingOff(true);
    try {
      for (const b of expiredBatches) {
        await appApi.products.adjustStock(
          b.productId,
          -b.qty,
          `Write-Off Expired Stock (Batch ${b.batchNo}, Expiry ${b.expiryDate})`
        );
      }

      setBatches((prev) => prev.filter((b) => !b.expiryDate || new Date(b.expiryDate).getTime() > Date.now()));
      soundPack.playRemove();
      showToast(`Written off ${expiredBatches.length} expired batches from stock!`, 'success');
      onSuccess();
    } catch (err: any) {
      soundPack.playError();
      showToast(err.message || 'Error writing off stock', 'error');
    } finally {
      setIsWritingOff(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full overflow-hidden border border-slate-300 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-[#B45309] px-6 py-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-200" />
            <div>
              <h3 className="text-base font-extrabold">Product Expiry & FEFO Batch Monitor</h3>
              <p className="text-xs text-amber-100">
                Monitor approaching expiry dates across batches and write-off expired items
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/20 rounded-full transition text-amber-100 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter bar & Metrics */}
        <div className="p-4 bg-amber-50/60 border-b border-amber-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1.5 bg-white border border-amber-300 rounded-xl p-1 text-xs">
            {[
              { id: 'all', label: 'All Batches' },
              { id: 'expired', label: `Expired (${expiredBatches.length})` },
              { id: '30', label: '≤ 30 Days' },
              { id: '60', label: '≤ 60 Days' },
              { id: '90', label: '≤ 90 Days' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setWindowFilter(tab.id as any)}
                className={`px-3 py-1 rounded-lg font-bold transition ${
                  windowFilter === tab.id
                    ? 'bg-amber-600 text-white shadow-2xs'
                    : 'text-amber-900 hover:bg-amber-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={expiredBatches.length === 0 || isWritingOff}
            onClick={handleWriteOffExpired}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Write-Off Expired ({formatMoney(totalExpiredCostMinor)} PKR)
          </button>
        </div>

        {/* Batches Table */}
        <div className="flex-1 overflow-y-auto p-4">
          <table className="w-full text-xs border-collapse">
            <thead className="bg-[#DCE3F7] text-slate-800 font-bold border-b border-slate-300 sticky top-0 z-10">
              <tr>
                <th className="py-2.5 px-3 text-left">Product / SKU</th>
                <th className="py-2.5 px-3 text-left w-32">Batch No</th>
                <th className="py-2.5 px-3 text-center w-28">Expiry Date</th>
                <th className="py-2.5 px-3 text-center w-28">Days Left</th>
                <th className="py-2.5 px-3 text-right w-20">Units</th>
                <th className="py-2.5 px-3 text-right w-28">Unit Cost</th>
                <th className="py-2.5 px-3 text-right w-32">Total Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filtered.map((b) => (
                <tr
                  key={b.id}
                  className={`hover:bg-slate-50 transition ${
                    b.isExpired ? 'bg-rose-50/50' : b.isNearExpiry ? 'bg-amber-50/40' : ''
                  }`}
                >
                  <td className="py-2.5 px-3">
                    <div className="font-bold text-slate-900">{b.productName}</div>
                    <div className="text-[10px] text-slate-400 font-mono">SKU: {b.sku}</div>
                  </td>

                  <td className="py-2.5 px-3 font-mono font-bold text-slate-700">{b.batchNo}</td>

                  <td className="py-2.5 px-3 text-center font-mono font-bold">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] ${
                        b.isExpired
                          ? 'bg-rose-600 text-white'
                          : b.isNearExpiry
                          ? 'bg-amber-100 text-amber-900 border border-amber-300'
                          : 'text-slate-700'
                      }`}
                    >
                      {b.expiryDate}
                    </span>
                  </td>

                  <td className="py-2.5 px-3 text-center font-mono font-bold">
                    {b.isExpired ? (
                      <span className="text-rose-600 font-extrabold">Expired ({Math.abs(b.daysRemaining)}d ago)</span>
                    ) : (
                      <span className={b.daysRemaining <= 30 ? 'text-amber-700' : 'text-slate-600'}>
                        {b.daysRemaining} days
                      </span>
                    )}
                  </td>

                  <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-800">{b.qty}</td>

                  <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                    {formatMoney(b.costMinor)}
                  </td>

                  <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                    {formatMoney(b.totalCostMinor)} PKR
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex justify-between items-center shrink-0">
          <span className="text-xs text-slate-500 font-medium">
            Showing {filtered.length} batch records
          </span>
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
