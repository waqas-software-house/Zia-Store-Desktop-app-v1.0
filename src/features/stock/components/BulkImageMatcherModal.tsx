// src/features/stock/components/BulkImageMatcherModal.tsx
// Bulk "Complete Missing Product Images" workflow with progress tracking, verified source matching, and manual upload verification.
import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Upload,
  Search,
  Loader2,
  Image as ImageIcon,
  RefreshCw,
} from 'lucide-react';
import { appApi } from '../../../shared/api';
import { ProductImage3D } from '../../../shared/ui/ProductImage3D';
import { useModalEscape } from '../../../shared/lib/modalStack';
import { useStockLocale } from '../stockLocale';

interface MissingProductRow {
  id: number;
  sku: string;
  barcode?: string;
  name: string;
  nameAlt?: string;
  categoryName?: string;
  imagePath?: string;
}

interface ImageCandidate {
  url: string;
  thumbUrl: string;
  title: string;
  source: string;
  confidence: number;
  license?: string;
}

interface BulkImageMatcherModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpdated: () => void;
}

export const BulkImageMatcherModal: React.FC<BulkImageMatcherModalProps> = ({
  isOpen,
  onClose,
  onUpdated,
}) => {
  const { dir, copy, label, isolate } = useStockLocale();
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<{
    total: number;
    withImages: number;
    missingCount: number;
    missingProducts: MissingProductRow[];
  }>({ total: 0, withImages: 0, missingCount: 0, missingProducts: [] });

  const [candidatesMap, setCandidatesMap] = useState<Record<number, ImageCandidate[]>>({});
  const [statusMap, setStatusMap] = useState<Record<number, 'idle' | 'searching' | 'saving' | 'saved' | 'unmatched'>>({});
  const [savedPathMap, setSavedPathMap] = useState<Record<number, string>>({});
  const [bulkRunning, setBulkRunning] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });

  const loadSummary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await appApi.media.getMissingImagesSummary();
      if (res.ok && res.data) {
        setSummary(res.data);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useModalEscape(isOpen && !bulkRunning, onClose);

  useEffect(() => {
    if (isOpen) {
      loadSummary();
    }
  }, [isOpen, loadSummary]);

  const searchOne = async (p: MissingProductRow): Promise<ImageCandidate[]> => {
    setStatusMap((prev) => ({ ...prev, [p.id]: 'searching' }));
    const res = await appApi.media.searchProductImages(p.name, p.barcode, p.categoryName);
    const list: ImageCandidate[] = res.ok && Array.isArray(res.data) ? res.data : [];
    setCandidatesMap((prev) => ({ ...prev, [p.id]: list }));
    setStatusMap((prev) => ({ ...prev, [p.id]: list.length > 0 ? 'idle' : 'unmatched' }));
    return list;
  };

  const approveCandidate = async (p: MissingProductRow, candidate: ImageCandidate) => {
    setStatusMap((prev) => ({ ...prev, [p.id]: 'saving' }));
    const saveRes = await appApi.media.saveProductImageFromUrl(candidate.url, p.sku || p.name);
    if (saveRes.ok && saveRes.data?.imagePath) {
      await appApi.products.update(p.id, {
        imagePath: saveRes.data.imagePath,
        thumbPath: saveRes.data.thumbPath || saveRes.data.imagePath,
      });
      setSavedPathMap((prev) => ({ ...prev, [p.id]: saveRes.data!.imagePath }));
      setStatusMap((prev) => ({ ...prev, [p.id]: 'saved' }));
      onUpdated();
    } else {
      setStatusMap((prev) => ({ ...prev, [p.id]: 'unmatched' }));
    }
  };

  const handleManualUpload = async (p: MissingProductRow, file: File) => {
    setStatusMap((prev) => ({ ...prev, [p.id]: 'saving' }));
    const reader = new FileReader();
    reader.onload = async (e) => {
      const dataUrl = e.target?.result as string;
      if (!dataUrl) return;
      const saveRes = await appApi.media.saveProductImage(dataUrl, p.sku || p.name);
      if (saveRes.ok && saveRes.data?.imagePath) {
        await appApi.products.update(p.id, {
          imagePath: saveRes.data.imagePath,
          thumbPath: saveRes.data.thumbPath || saveRes.data.imagePath,
        });
        setSavedPathMap((prev) => ({ ...prev, [p.id]: saveRes.data!.imagePath }));
        setStatusMap((prev) => ({ ...prev, [p.id]: 'saved' }));
        onUpdated();
      } else {
        setStatusMap((prev) => ({ ...prev, [p.id]: 'unmatched' }));
      }
    };
    reader.readAsDataURL(file);
  };

  const runBulkMatch = async () => {
    const queue = summary.missingProducts.filter((p) => statusMap[p.id] !== 'saved');
    if (queue.length === 0) return;
    setBulkRunning(true);
    setProgress({ current: 0, total: queue.length });

    for (let i = 0; i < queue.length; i++) {
      const p = queue[i];
      setProgress({ current: i + 1, total: queue.length });
      const candidates = await searchOne(p);
      // Only auto-save high-confidence verified matches (>= 80); lower-confidence wait for manual verification
      if (candidates.length > 0 && candidates[0].confidence >= 80) {
        await approveCandidate(p, candidates[0]);
      }
    }

    setBulkRunning(false);
    await loadSummary();
  };

  if (!isOpen) return null;

  return (
    <div
      dir={dir}
      className="fixed inset-0 z-[9990] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => !bulkRunning && onClose()}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-emerald-600/10 via-blue-600/10 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-lg">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                {label("Complete Missing Product Images", "مصنوعات کی گم شدہ تصاویر مکمل کریں")}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {label("Verified matching (Open Food Facts & Wikimedia Commons) · Local offline storage in", `تصدیق شدہ تصاویر (${isolate('Open Food Facts & Wikimedia Commons')}) · آف لائن ذخیرہ:`)}{' '}
                <code className="font-mono text-emerald-600 dark:text-emerald-400">data/images/products/</code>
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={bulkRunning}
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Coverage Bar & Actions */}
        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-300">
              {label("Total Products:", "کل مصنوعات:")} <strong className="font-mono">{summary.total}</strong>
            </span>
            <span className="font-bold text-emerald-700 dark:text-emerald-400">
              {label("With Images:", "تصویر کے ساتھ:")} <strong className="font-mono">{summary.withImages}</strong>
            </span>
            <span className="font-bold text-amber-700 dark:text-amber-400">
              {label("Missing:", "تصویر کے بغیر:")} <strong className="font-mono">{summary.missingCount}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={bulkRunning}
              onClick={loadSummary}
              className="px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {label("Re-Scan", "دوبارہ جانچیں")}
            </button>
            <button
              type="button"
              disabled={bulkRunning || summary.missingCount === 0}
              onClick={runBulkMatch}
              className="px-4 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-md flex items-center gap-1.5 disabled:opacity-50"
            >
              {bulkRunning ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {label("Matching", "تصاویر ملائی جا رہی ہیں")} {progress.current} / {progress.total}...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  {label("Auto-Match Missing Images", "گم شدہ تصاویر خود تلاش کریں")}
                </>
              )}
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        {bulkRunning && progress.total > 0 && (
          <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-blue-500 transition-all duration-300"
              style={{ width: `${Math.round((progress.current / progress.total) * 100)}%` }}
            />
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
              <span className="text-xs font-bold">{label("Auditing product images in SQLite & disk...", `مصنوعات کی تصاویر ${isolate('SQLite')} اور ڈسک پر جانچی جا رہی ہیں…`)}</span>
            </div>
          ) : summary.missingProducts.length === 0 ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-12 h-12" />
              <h3 className="text-base font-extrabold">{label("100% Product Image Coverage!", "تمام مصنوعات کی تصاویر موجود ہیں!")}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {label("Every active product has a verified local image stored in", "ہر فعال مصنوعات کی تصدیق شدہ تصویر یہاں موجود ہے:")} <code className="font-mono">data/images/products/</code>.
              </p>
            </div>
          ) : (
            summary.missingProducts.map((p) => {
              const status = statusMap[p.id] || 'idle';
              const candidates = candidatesMap[p.id] || [];
              const savedPath = savedPathMap[p.id];

              return (
                <div
                  key={p.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <ProductImage3D src={savedPath || p.imagePath} alt={p.name} size="md" />
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {p.name}
                        </div>
                        {p.nameAlt && (
                          <div lang="ur" dir="rtl" className="font-urdu text-xs text-emerald-700 dark:text-emerald-400">
                            {p.nameAlt}
                          </div>
                        )}
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono">
                          <span>{label("SKU:", "SKU:")} {p.sku}</span>
                          {p.barcode && <span>{label("· Barcode:", "· بارکوڈ:")} {p.barcode}</span>}
                          {p.categoryName && <span className="font-sans">· {p.categoryName}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {status === 'saved' ? (
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> {label("Saved Locally", "مقامی طور پر محفوظ")}
                        </span>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={status === 'searching' || status === 'saving'}
                            onClick={() => searchOne(p)}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 flex items-center gap-1.5"
                          >
                            {status === 'searching' ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Search className="w-3.5 h-3.5" />
                            )}
                            {label("Find Verified Photo", "تصدیق شدہ تصویر تلاش کریں")}
                          </button>

                          <label className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 hover:bg-slate-200 cursor-pointer flex items-center gap-1.5">
                            <Upload className="w-3.5 h-3.5" />
                            {label("Upload", "اپ لوڈ کریں")}
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleManualUpload(p, f);
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Verified Candidates for Manual Approval */}
                  {candidates.length > 0 && status !== 'saved' && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200 dark:border-slate-700/60">
                      {candidates.slice(0, 4).map((cand, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => approveCandidate(p, cand)}
                          className="group p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-emerald-500 bg-white dark:bg-slate-900 flex flex-col items-center gap-1.5 text-start transition"
                        >
                          <img
                            src={cand.thumbUrl}
                            alt={cand.title}
                            loading="lazy"
                            className="w-full h-20 object-contain rounded-lg bg-slate-50 dark:bg-slate-950"
                          />
                          <div className="w-full">
                            <div className="text-[10px] font-bold text-slate-800 dark:text-slate-200 truncate">
                              {cand.title}
                            </div>
                            <div className="flex items-center justify-between text-[9px] text-slate-500">
                              <span>{cand.source}</span>
                              <span className="font-mono font-bold text-emerald-600">{cand.confidence}%</span>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {status === 'unmatched' && candidates.length === 0 && (
                    <div className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 rounded-lg border border-amber-200 dark:border-amber-800/50">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {label("No verified match found automatically — please click", "خودکار تلاش میں کوئی تصدیق شدہ تصویر نہیں ملی۔")} <strong>{label("Upload", "تصویر اپ لوڈ کریں")}</strong> {label("to add an authentic photo manually.", "کو منتخب کرکے اصل تصویر شامل کریں۔")}
                      </span>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/60">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <ImageIcon className="w-3.5 h-3.5" />
            <span>{label("All approved photos are SHA-256 deduplicated and stored locally for 100% offline POS operation.", `منظور شدہ تصاویر ${isolate('SHA-256')} سے جانچی جاتی ہیں اور مقامی طور پر محفوظ ہوتی ہیں تاکہ فروخت آف لائن جاری رہے۔`)}</span>
          </div>
          <button
            type="button"
            disabled={bulkRunning}
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-bold bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90"
          >
            {label("Done", "مکمل")}
          </button>
        </div>
      </div>
    </div>
  );
};
