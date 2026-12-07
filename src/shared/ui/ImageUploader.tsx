// src/shared/ui/ImageUploader.tsx — Upload, drag-and-drop, camera, interactive crop & zoom, compression, replace & remove
import React, { useRef, useState, useCallback, useEffect } from 'react';
import { Upload, Camera, X, Image as ImageIcon, ZoomIn, Crop, Check, RotateCcw } from 'lucide-react';
import { resolveProductImageSrc } from '../lib/productImage';
import { appApi } from '../api';
import { useUiStore } from '../stores/uiStore';

interface ImageUploaderProps {
  value?: string;          // data/images/products/... or base64 or URL
  onChange: (savedPathOrBase64: string | null) => void;
  label?: string;
  accept?: string;
  size?: 'sm' | 'md' | 'lg';
  preview?: 'avatar' | 'banner' | 'square';
  productSlug?: string;    // when provided, saves optimized file locally to data/images/products/
}

const sizeDim = { sm: 64, md: 84, lg: 120 };

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  value,
  onChange,
  label,
  accept = 'image/*',
  size = 'md',
  preview = 'square',
  productSlug,
}) => {
  const language = useUiStore(state => state.language);
  const copy = (en: string, ur: string) => language === 'ur' ? ur : en;
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [lightbox, setLightbox] = useState(false);
  const [saving, setSaving] = useState(false);

  // Interactive crop & zoom state
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef({ x: 0, y: 0, ox: 0, oy: 0 });
  const cropImgRef = useRef<HTMLImageElement | null>(null);

  const dim = sizeDim[size];
  const resolvedValue = resolveProductImageSrc(value);

  const readFileForCrop = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      if (result) {
        setZoom(1);
        setOffset({ x: 0, y: 0 });
        setCropSrc(result);
      }
    };
    reader.readAsDataURL(file);
  }, []);

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file && file.type.startsWith('image/')) {
      readFileForCrop(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  useEffect(() => {
    if (!isPanning) return;
    const onMove = (e: MouseEvent) => {
      setOffset({
        x: panStartRef.current.ox + (e.clientX - panStartRef.current.x),
        y: panStartRef.current.oy + (e.clientY - panStartRef.current.y),
      });
    };
    const onUp = () => setIsPanning(false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [isPanning]);

  const applyCropAndSave = async () => {
    if (!cropSrc || !cropImgRef.current) return;
    setSaving(true);
    try {
      const img = cropImgRef.current;
      const outSize = 640;
      const previewBox = 280;
      const canvas = document.createElement('canvas');
      canvas.width = outSize;
      canvas.height = outSize;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, outSize, outSize);

        const natW = img.naturalWidth || outSize;
        const natH = img.naturalHeight || outSize;
        const baseScale = Math.max(previewBox / natW, previewBox / natH);
        const drawW = natW * baseScale * zoom;
        const drawH = natH * baseScale * zoom;
        const ratio = outSize / previewBox;

        const cx = (previewBox - drawW) / 2 + offset.x;
        const cy = (previewBox - drawH) / 2 + offset.y;

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, cx * ratio, cy * ratio, drawW * ratio, drawH * ratio);
      }

      const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.86);

      // Persist locally into data/images/products/ when running in Electron
      if (productSlug !== undefined || (window as any).api?.media?.saveProductImage) {
        const res = await appApi.media.saveProductImage(compressedDataUrl, productSlug || 'product');
        if (res.ok && res.data?.imagePath) {
          onChange(res.data.imagePath);
          setCropSrc(null);
          return;
        }
      }

      onChange(compressedDataUrl);
      setCropSrc(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && <span className="label">{label}</span>}
      <div className="flex items-center gap-3 w-full">
        {resolvedValue ? (
          <div className="flex items-center gap-3 w-full">
            <div
              className="relative group shrink-0 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-xs bg-white dark:bg-slate-800 flex items-center justify-center"
              style={{ width: dim, height: preview === 'banner' ? dim / 2 : dim }}
            >
              <img
                src={resolvedValue}
                alt={copy('Preview', 'تصویر کا پیش منظر')}
                className={`w-full h-full ${preview === 'square' ? 'object-cover' : 'object-cover'}`}
                style={{ borderRadius: preview === 'avatar' ? '50%' : '8px' }}
              />
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-1.5 transition-opacity">
                <button
                  type="button"
                  className="p-1.5 rounded-full bg-white/90 text-slate-800 hover:bg-white hover:scale-110 transition shadow-xs"
                  onClick={() => setLightbox(true)}
                  title={copy('Zoom / Preview', 'بڑا کریں / پیش منظر')}
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  className="p-1.5 rounded-full bg-blue-600 text-white hover:bg-blue-700 hover:scale-110 transition shadow-xs"
                  onClick={() => {
                    setZoom(1);
                    setOffset({ x: 0, y: 0 });
                    setCropSrc(resolvedValue);
                  }}
                  title={copy('Crop & Zoom', 'کاٹیں اور بڑا کریں')}
                >
                  <Crop className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  className="p-1.5 rounded-full bg-rose-600 text-white hover:bg-rose-700 hover:scale-110 transition shadow-xs"
                  onClick={() => onChange(null)}
                  title={copy('Remove image', 'تصویر ہٹائیں')}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="px-2.5 py-1 text-[11px] font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 rounded-lg border border-blue-200 dark:border-blue-800 transition flex items-center gap-1.5 whitespace-nowrap shadow-2xs"
              >
                <Upload className="w-3 h-3 shrink-0" />
                <span lang={language}>{copy('Replace', 'تبدیل کریں')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setOffset({ x: 0, y: 0 });
                  setCropSrc(resolvedValue);
                }}
                className="px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 rounded-lg border border-emerald-200 dark:border-emerald-800 transition flex items-center gap-1.5 whitespace-nowrap shadow-2xs"
              >
                <Crop className="w-3 h-3 shrink-0" />
                <span lang={language}>{copy('Crop / Zoom', 'کاٹیں / بڑا کریں')}</span>
              </button>
              <button
                type="button"
                onClick={() => onChange(null)}
                className="px-2.5 py-1 text-[11px] font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 rounded-lg border border-rose-200 dark:border-rose-800 transition flex items-center gap-1.5 whitespace-nowrap shadow-2xs"
              >
                <X className="w-3 h-3 shrink-0" />
                <span lang={language}>{copy('Remove', 'ہٹائیں')}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 w-full">
            <div
              className={`img-upload-zone flex-1 flex flex-col items-center justify-center p-3 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 bg-slate-50 dark:bg-slate-800/50 hover:bg-blue-50/50 dark:hover:bg-blue-950/30 cursor-pointer transition text-center ${
                dragging ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/50' : ''
              }`}
              style={{ minHeight: dim }}
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
            >
              <div className="flex flex-col items-center gap-1 pointer-events-none">
                <ImageIcon className="w-5 h-5 text-slate-400" />
                <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  <span lang={language}>{dragging ? copy('Drop image here', 'تصویر یہاں چھوڑیں') : copy('Drag & Drop or Upload Photo', 'تصویر گھسیٹیں یا اپ لوڈ کریں')}</span>
                </p>
                <p className="text-[9.5px] text-slate-400"><span dir="ltr" className="font-mono">JPG, PNG, WebP</span> · <span lang={language}>{copy('Auto-optimized & cropped', 'خودکار اصلاح اور تراش')}</span></p>
              </div>
            </div>

            <button
              type="button"
              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 transition shrink-0"
              title={copy('Capture from camera', 'کیمرے سے تصویر لیں')}
              onClick={() => {
                if (inputRef.current) {
                  inputRef.current.setAttribute('capture', 'environment');
                  inputRef.current.click();
                  setTimeout(() => inputRef.current?.removeAttribute('capture'), 500);
                }
              }}
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Interactive Crop & Zoom Studio Modal */}
      {cropSrc && (
        <div
          className="fixed inset-0 z-[10000] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !saving && setCropSrc(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
                <Crop className="w-4 h-4 text-emerald-500" />
                <span lang={language}>{copy('Crop, Zoom & Optimize Product Photo', 'تصویر کاٹیں، بڑی کریں اور بہتر بنائیں')}</span>
              </div>
              <button
                type="button"
                onClick={() => setCropSrc(null)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 flex flex-col items-center gap-4">
              <div
                className="relative w-[280px] h-[280px] rounded-2xl overflow-hidden border-2 border-emerald-500/80 bg-slate-100 dark:bg-slate-950 cursor-grab active:cursor-grabbing select-none shadow-inner"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setIsPanning(true);
                  panStartRef.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
                }}
              >
                <img
                  ref={cropImgRef}
                  src={cropSrc}
                  alt={copy('Crop preview', 'تراشی ہوئی تصویر کا پیش منظر')}
                  crossOrigin="anonymous"
                  draggable={false}
                  className="absolute top-1/2 left-1/2 max-w-none pointer-events-none"
                  style={{
                    minWidth: '100%',
                    minHeight: '100%',
                    transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px)) scale(${zoom})`,
                    transformOrigin: 'center center',
                  }}
                />
                {/* Rule-of-thirds crop guide */}
                <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-35">
                  <div className="border-r border-b border-white/60" />
                  <div className="border-r border-b border-white/60" />
                  <div className="border-b border-white/60" />
                  <div className="border-r border-b border-white/60" />
                  <div className="border-r border-b border-white/60" />
                  <div className="border-b border-white/60" />
                  <div className="border-r border-white/60" />
                  <div className="border-r border-white/60" />
                  <div />
                </div>
              </div>

              <div className="w-full flex items-center gap-3">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 shrink-0" lang={language}>{copy('Zoom', 'بڑا کریں')}</span>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  className="flex-1 accent-emerald-600"
                />
                <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300 w-10 text-right">
                  {zoom.toFixed(1)}x
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setOffset({ x: 0, y: 0 });
                  }}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                  title={copy('Reset position', 'مقام دوبارہ مقرر کریں')}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                <span lang={language}>{copy('Drag image to center. Saved locally as compressed 640×640 JPEG in', 'تصویر کو درمیان میں لائیں۔ فائل مقامی طور پر محفوظ ہو گی:')}</span> <code dir="ltr" className="font-mono">data/images/products/</code>
              </p>
            </div>

            <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2 bg-slate-50 dark:bg-slate-950/60">
              <button
                type="button"
                disabled={saving}
                onClick={() => setCropSrc(null)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <span lang={language}>{copy('Cancel', 'منسوخ کریں')}</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={applyCropAndSave}
                className="px-4 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 shadow-sm disabled:opacity-60"
              >
                <Check className="w-3.5 h-3.5" />
                <span lang={language}>{saving ? copy('Saving...', 'محفوظ ہو رہی ہے…') : copy('Save Optimized Photo', 'بہتر تصویر محفوظ کریں')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox */}
      {lightbox && resolvedValue && (
        <div
          className="fixed inset-0 z-[10000] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
          onClick={() => setLightbox(false)}
        >
          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <img
              src={resolvedValue}
              alt={copy('Full view', 'مکمل تصویر')}
              className="max-w-[80vw] max-h-[80vh] rounded-2xl shadow-2xl border border-white/20 bg-white"
            />
            <button
              type="button"
              className="absolute top-3 right-3 p-2 rounded-full bg-rose-600 text-white hover:bg-rose-700 shadow-lg"
              onClick={() => setLightbox(false)}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
