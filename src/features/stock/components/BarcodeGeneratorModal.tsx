// src/features/stock/components/BarcodeGeneratorModal.tsx — Barcode Generator & Label Designer
import React, { useState } from 'react';
import {
  Barcode,
  Printer,
  X,
  Check,
  RefreshCw,
  Sliders,
  LayoutGrid,
  FileText,
  DollarSign,
  Calendar,
} from 'lucide-react';
import type { Product } from '../../../../shared/types';
import { toMajor } from '../../../../shared/money';
import { generateInternalEan13, calculateEan13Checksum } from '../services/stockCalculations';
import { useToast } from '../../../shared/ui/Toast';
import { soundPack } from '../../../shared/lib/soundPack';

interface BarcodeGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
}

export type BarcodeFormat = 'CODE128' | 'EAN13' | 'EAN8' | 'UPCA' | 'QR';
export type LabelPreset = 'thermal_50x30' | 'thermal_40x25' | 'a4_sheet_24' | 'a4_sheet_40';

export const BarcodeGeneratorModal: React.FC<BarcodeGeneratorModalProps> = ({
  isOpen,
  onClose,
  product,
}) => {
  const { showToast } = useToast();

  const [barcodeValue, setBarcodeValue] = useState(product?.barcode || '0401');
  const [format, setFormat] = useState<BarcodeFormat>('EAN13');
  const [preset, setPreset] = useState<LabelPreset>('thermal_50x30');
  const [copies, setCopies] = useState(1);

  // Label content toggles
  const [showStoreName, setShowStoreName] = useState(true);
  const [showUrduName, setShowUrduName] = useState(true);
  const [showPrice, setShowPrice] = useState(true);
  const [showExpiry, setShowExpiry] = useState(false);
  const [customStoreName, setCustomStoreName] = useState('ZIA STORE MALAKAND');

  if (!isOpen || !product) return null;

  const handleGenerateEan = () => {
    const ean = generateInternalEan13(product.id);
    setBarcodeValue(ean);
    setFormat('EAN13');
    soundPack.playScanSuccess();
    showToast(`Generated valid internal EAN-13: ${ean}`, 'success');
  };

  const handlePrint = () => {
    soundPack.playPaymentSuccess();
    showToast(`Printing ${copies} barcode labels...`, 'success');
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-300 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-[#312E81] px-6 py-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <Barcode className="w-5 h-5 text-indigo-300" />
            <div>
              <h3 className="text-base font-extrabold">Barcode Generator & Label Designer</h3>
              <p className="text-xs text-indigo-200">
                Generate standard barcodes and design thermal rolls or A4 sticker sheets
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/20 rounded-full transition text-indigo-200 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4 grid grid-cols-12 gap-4">
          {/* Left Column: Settings & Controls */}
          <div className="col-span-7 space-y-3">
            {/* Barcode code & Generate action */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Barcode Value / Data</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={barcodeValue}
                  onChange={(e) => setBarcodeValue(e.target.value)}
                  className="flex-1 border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-mono font-bold focus:ring-2 focus:ring-indigo-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleGenerateEan}
                  className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold flex items-center gap-1 transition"
                  title="Auto generate valid EAN-13"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Auto EAN-13
                </button>
              </div>
            </div>

            {/* Symbology & Preset Selection */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Symbology</label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as any)}
                  className="w-full border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-semibold bg-white"
                >
                  <option value="EAN13">EAN-13 (Standard Retail)</option>
                  <option value="CODE128">Code 128 (Alphanumeric)</option>
                  <option value="EAN8">EAN-8 (Compact)</option>
                  <option value="UPCA">UPC-A (US Grocery)</option>
                  <option value="QR">QR Code (2D Data)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Label Layout Preset</label>
                <select
                  value={preset}
                  onChange={(e) => setPreset(e.target.value as any)}
                  className="w-full border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-semibold bg-white"
                >
                  <option value="thermal_50x30">Thermal 50mm × 30mm</option>
                  <option value="thermal_40x25">Thermal 40mm × 25mm</option>
                  <option value="a4_sheet_24">A4 Sheet (24 labels/page)</option>
                  <option value="a4_sheet_40">A4 Sheet (40 labels/page)</option>
                </select>
              </div>
            </div>

            {/* Label Elements Toggles */}
            <div className="border border-slate-200 rounded-xl p-3 bg-slate-50 space-y-2">
              <span className="text-[11px] font-bold text-slate-600 block uppercase">
                Included Elements
              </span>
              <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-700">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showStoreName}
                    onChange={(e) => setShowStoreName(e.target.checked)}
                    className="w-3.5 h-3.5 rounded text-indigo-600"
                  />
                  <span>Store Name Header</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showUrduName}
                    onChange={(e) => setShowUrduName(e.target.checked)}
                    className="w-3.5 h-3.5 rounded text-indigo-600"
                  />
                  <span>Urdu / Alt Name</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showPrice}
                    onChange={(e) => setShowPrice(e.target.checked)}
                    className="w-3.5 h-3.5 rounded text-indigo-600"
                  />
                  <span>Retail Price (PKR)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showExpiry}
                    onChange={(e) => setShowExpiry(e.target.checked)}
                    className="w-3.5 h-3.5 rounded text-indigo-600"
                  />
                  <span>Expiry Date</span>
                </label>
              </div>
            </div>

            {/* Print Quantity */}
            <div className="flex items-center gap-3">
              <label className="text-xs font-bold text-slate-700">Copies to Print:</label>
              <input
                type="number"
                min="1"
                max="500"
                value={copies}
                onChange={(e) => setCopies(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-20 border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-bold font-mono text-center"
              />
            </div>
          </div>

          {/* Right Column: Live Thermal / Sheet Label Preview */}
          <div className="col-span-5 flex flex-col items-center justify-center p-4 bg-slate-100 rounded-2xl border border-slate-200">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
              Live Label Preview ({preset})
            </span>

            {/* 50x30mm thermal label mock */}
            <div className="w-56 p-3 bg-white border-2 border-slate-800 rounded-lg shadow-md text-center flex flex-col items-center justify-between min-h-[140px]">
              {showStoreName && (
                <div className="text-[10px] font-black text-slate-900 tracking-wider uppercase border-b pb-0.5 w-full">
                  {customStoreName}
                </div>
              )}

              <div className="font-extrabold text-xs text-slate-900 mt-1 line-clamp-1 w-full">
                {product.name}
              </div>

              {showUrduName && product.nameAlt && (
                <div className="text-[10px] text-slate-700 font-urdu">{product.nameAlt}</div>
              )}

              {/* Barcode Lines Display */}
              <div className="my-1.5 w-full flex flex-col items-center">
                <div className="flex items-end justify-center gap-[2px] h-9 w-full px-2">
                  {[2, 4, 1, 3, 5, 2, 4, 1, 3, 5, 2, 4, 1, 3, 2, 5, 4, 2, 1, 4, 3, 2, 5, 1].map((h, i) => (
                    <div
                      key={i}
                      className="bg-black"
                      style={{
                        width: i % 3 === 0 ? '3px' : '1.5px',
                        height: `${h * 6 + 6}px`,
                      }}
                    />
                  ))}
                </div>
                <span className="font-mono font-bold text-[10px] text-slate-900 tracking-widest mt-0.5">
                  {barcodeValue}
                </span>
              </div>

              <div className="flex items-center justify-between w-full border-t pt-1 text-[10px]">
                {showPrice && (
                  <span className="font-mono font-black text-slate-900 text-xs">
                    {toMajor(product.salePriceMinor)} PKR
                  </span>
                )}
                {showExpiry && (
                  <span className="font-mono text-slate-600">Exp: 10/2026</span>
                )}
              </div>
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
            Cancel
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition"
          >
            <Printer className="w-4 h-4" />
            Print {copies} Labels
          </button>
        </div>
      </div>
    </div>
  );
};
