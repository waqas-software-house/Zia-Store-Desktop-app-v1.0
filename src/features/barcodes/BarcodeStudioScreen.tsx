// src/features/barcodes/BarcodeStudioScreen.tsx — Professional Barcode Generator & Label Printing Studio
import React, { useState, useEffect, useMemo } from 'react';
import {
  Barcode,
  Printer,
  RefreshCw,
  Search,
  Package,
  Layers,
  Sparkles,
  Check,
  Sliders,
  DollarSign,
  Tag,
  Copy,
  ChevronRight,
  ShieldCheck,
  FileText,
} from 'lucide-react';
import { appApi } from '../../shared/api';
import { formatMoney, toMajor } from '../../../shared/money';
import { useToast } from '../../shared/ui/Toast';
import { soundPack } from '../../shared/lib/soundPack';
import { generateInternalEan13, calculateEan13Checksum } from '../stock/services/stockCalculations';
import { encodeCode128B } from '../../shared/lib/code128Svg';
import { ProductImage3D } from '../../shared/ui/ProductImage3D';
import type { Product } from '../../../shared/types';

export type BarcodeFormat = 'EAN13' | 'CODE128' | 'EAN8' | 'UPCA' | 'QR';
export type LabelPreset = 'thermal_50x30' | 'thermal_40x25' | 'a4_sheet_24' | 'a4_sheet_40';

export const BarcodeStudioScreen: React.FC = () => {
  const { showToast } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Barcode Designer State
  const [barcodeValue, setBarcodeValue] = useState('0401');
  const [format, setFormat] = useState<BarcodeFormat>('EAN13');
  const [preset, setPreset] = useState<LabelPreset>('thermal_50x30');
  const [copies, setCopies] = useState<number>(2);

  // Content toggles
  const [showStoreName, setShowStoreName] = useState(true);
  const [showUrduName, setShowUrduName] = useState(true);
  const [showPrice, setShowPrice] = useState(true);
  const [showWholesalePrice, setShowWholesalePrice] = useState(false);
  const [showExpiry, setShowExpiry] = useState(false);
  const [customStoreName, setCustomStoreName] = useState('ZIA STORE MALAKAND');
  const [isPrinting, setIsPrinting] = useState(false);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    setIsLoading(true);
    try {
      const res = await appApi.products.getAll();
      if (res.ok && res.data && res.data.length > 0) {
        setProducts(res.data);
        const first = res.data[0];
        setSelectedProduct(first);
        setBarcodeValue(first.barcode || generateInternalEan13(first.id));
      }
    } catch {
      showToast('Error loading products for barcode studio', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const filteredProducts = useMemo(() => {
    if (!searchQuery.trim()) return products;
    const q = searchQuery.toLowerCase();
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.barcode && p.barcode.toLowerCase().includes(q)) ||
        p.sku.toLowerCase().includes(q)
    );
  }, [products, searchQuery]);

  const handleSelectProduct = (prod: Product) => {
    setSelectedProduct(prod);
    setBarcodeValue(prod.barcode || generateInternalEan13(prod.id));
    soundPack.playTileClick();
  };

  const handleAutoGenerateEan = () => {
    const id = selectedProduct ? selectedProduct.id : Math.floor(1000 + Math.random() * 9000);
    const newEan = generateInternalEan13(id);
    setBarcodeValue(newEan);
    setFormat('EAN13');
    soundPack.playScanSuccess();
    showToast(`Generated valid internal EAN-13: ${newEan}`, 'success');
  };

  const handleDirectPrint = async () => {
    setIsPrinting(true);
    soundPack.playPaymentSuccess();
    try {
      const printFn = (window as any).api?.print?.silent || (window as any).api?.print?.execute;
      if (printFn) {
        await printFn({
          type: 'barcode_label',
          barcode: barcodeValue,
          format,
          preset,
          copies,
          title: selectedProduct?.name || 'Item',
          price: selectedProduct ? toMajor(selectedProduct.salePriceMinor) : 0,
        });
        showToast(`Dispatched ${copies} labels directly to thermal printer!`, 'success');
      } else {
        showToast(`Printing ${copies} barcode labels...`, 'success');
        window.print();
      }
    } catch (e: any) {
      showToast(e.message || 'Error printing barcode labels', 'error');
    } finally {
      setIsPrinting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F3F6FB] overflow-hidden p-3 gap-3 select-none min-h-0">
      {/* Top Banner */}
      <div className="bg-white border border-slate-300 rounded-xl p-3 shadow-2xs flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shadow-2xs">
            <Barcode className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <span>🏷️ Professional Barcode Generator & Thermal Label Studio</span>
              <span className="text-[10px] bg-purple-100 text-purple-800 font-bold px-2 py-0.5 rounded-full border border-purple-200">
                Direct Thermal / A4 Print
              </span>
            </h1>
            <p className="text-xs text-slate-500">
              Generate standardized retail barcodes (EAN-13, Code 128, QR), design labels, and print in one click without popup dialogs.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleAutoGenerateEan}
            className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-bold flex items-center gap-1.5 transition"
          >
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <span>Generate Valid EAN-13</span>
          </button>
          <button
            type="button"
            onClick={handleDirectPrint}
            disabled={isPrinting}
            className="px-4 py-1.5 bg-[#4338CA] hover:bg-[#3730A3] text-white rounded-lg text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition"
          >
            <Printer className="w-4 h-4" />
            <span>Direct Print ({copies} Copies)</span>
          </button>
        </div>
      </div>

      {/* Main 3-Column Studio Workspace */}
      <div className="flex-1 grid grid-cols-12 gap-3 overflow-hidden min-h-0">
        {/* Left Column: Product Catalog Picker (4 Cols) */}
        <div className="col-span-4 bg-white rounded-xl border border-slate-300 shadow-2xs flex flex-col overflow-hidden min-h-0">
          <div className="p-3 border-b border-slate-200 bg-slate-50/70 shrink-0">
            <h2 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Package className="w-4 h-4 text-slate-600" />
              <span>Select Product to Label</span>
            </h2>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search catalog by name or code..."
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {isLoading ? (
              <div className="p-8 text-center text-xs text-slate-400">Loading catalog items...</div>
            ) : filteredProducts.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">No matching products found.</div>
            ) : (
              filteredProducts.map((p) => {
                const isSelected = selectedProduct?.id === p.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => handleSelectProduct(p)}
                    className={`p-2.5 flex items-center justify-between cursor-pointer transition text-xs ${
                      isSelected ? 'bg-indigo-50/80 border-l-4 border-indigo-600' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 group">
                      <ProductImage3D
                        src={p.imagePath || p.thumbPath || p.image}
                        alt={p.name}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 truncate">{p.name}</div>
                        <div className="text-[10px] text-slate-500 font-mono flex items-center gap-2">
                          <span>Code: {p.barcode || p.sku}</span>
                          <span>Stock: {p.currentStock}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-extrabold text-blue-700 font-mono">
                        {toMajor(p.salePriceMinor)} PKR
                      </div>
                      {p.wholesalePriceMinor ? (
                        <div className="text-[10px] text-teal-700 font-mono">
                          WS: {toMajor(p.wholesalePriceMinor)}
                        </div>
                      ) : null}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Center Column: Label Options & Symbology Designer (4 Cols) */}
        <div className="col-span-4 bg-white rounded-xl border border-slate-300 shadow-2xs p-4 flex flex-col space-y-4 overflow-y-auto min-h-0">
          <div>
            <h2 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-indigo-600" />
              <span>Label Configuration</span>
            </h2>
          </div>

          {/* Barcode Value */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Barcode Value / Data Payload *</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={barcodeValue}
                onChange={(e) => setBarcodeValue(e.target.value)}
                className="flex-1 border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-mono font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAutoGenerateEan}
                className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-lg text-xs font-bold flex items-center gap-1 transition"
                title="Generate EAN-13"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Symbology and Preset */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Symbology</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as BarcodeFormat)}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold bg-white"
              >
                <option value="EAN13">EAN-13 (Standard Retail)</option>
                <option value="CODE128">Code 128 (Alphanumeric)</option>
                <option value="EAN8">EAN-8 (Compact)</option>
                <option value="UPCA">UPC-A (US Standard)</option>
                <option value="QR">QR Code (2D Data)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Label Layout Preset</label>
              <select
                value={preset}
                onChange={(e) => setPreset(e.target.value as LabelPreset)}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold bg-white"
              >
                <option value="thermal_50x30">Thermal 50mm × 30mm</option>
                <option value="thermal_40x25">Thermal 40mm × 25mm</option>
                <option value="a4_sheet_24">A4 Sheet (24 labels/page)</option>
                <option value="a4_sheet_40">A4 Sheet (40 labels/page)</option>
              </select>
            </div>
          </div>

          {/* Store Name Header */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Store Name on Label</label>
            <input
              type="text"
              value={customStoreName}
              onChange={(e) => setCustomStoreName(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-bold focus:outline-none"
            />
          </div>

          {/* Label Elements Included */}
          <div className="border border-slate-200 rounded-xl p-3 bg-slate-50 space-y-2.5">
            <span className="text-[11px] font-bold text-slate-700 block uppercase tracking-wider">
              Included Elements on Label
            </span>
            <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-700">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showStoreName}
                  onChange={(e) => setShowStoreName(e.target.checked)}
                  className="w-3.5 h-3.5 rounded text-indigo-600"
                />
                <span>Store Header</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showUrduName}
                  onChange={(e) => setShowUrduName(e.target.checked)}
                  className="w-3.5 h-3.5 rounded text-indigo-600"
                />
                <span>Urdu / Alt Title</span>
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
                  checked={showWholesalePrice}
                  onChange={(e) => setShowWholesalePrice(e.target.checked)}
                  className="w-3.5 h-3.5 rounded text-indigo-600"
                />
                <span>Wholesale Rate</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showExpiry}
                  onChange={(e) => setShowExpiry(e.target.checked)}
                  className="w-3.5 h-3.5 rounded text-indigo-600"
                />
                <span>Expiry Date Tag</span>
              </label>
            </div>
          </div>

          {/* Print Copies */}
          <div className="flex items-center justify-between p-3 bg-indigo-50/50 border border-indigo-100 rounded-xl">
            <div>
              <div className="text-xs font-bold text-slate-800">Print Quantity (Copies)</div>
              <div className="text-[10px] text-slate-500">Number of barcode stickers to output</div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCopies((c) => Math.max(1, c - 1))}
                className="w-7 h-7 rounded bg-white border border-slate-300 font-bold hover:bg-slate-100"
              >
                -
              </button>
              <input
                type="number"
                min="1"
                max="1000"
                value={copies}
                onChange={(e) => setCopies(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-14 text-center border border-slate-300 rounded font-mono font-bold text-xs py-1"
              />
              <button
                type="button"
                onClick={() => setCopies((c) => c + 1)}
                className="w-7 h-7 rounded bg-white border border-slate-300 font-bold hover:bg-slate-100"
              >
                +
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Live Thermal / Sheet Label Preview (4 Cols) */}
        <div className="col-span-4 bg-white rounded-xl border border-slate-300 shadow-2xs p-5 flex flex-col items-center justify-between min-h-0">
          <div className="w-full flex items-center justify-between border-b pb-2">
            <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <span>👁️ Live Label Preview</span>
              <span className="text-[10px] text-slate-400 font-normal">({preset})</span>
            </span>
            <span className="text-[10px] font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-600">
              Format: {format}
            </span>
          </div>

          {/* Label Card Representation */}
          <div className="w-full flex-1 flex flex-col items-center justify-center p-4">
            <div className="w-64 p-3.5 bg-white border-2 border-slate-900 rounded-xl shadow-lg text-center flex flex-col items-center justify-between min-h-[160px]">
              {showStoreName && (
                <div className="text-[11px] font-black text-slate-900 tracking-wider uppercase border-b border-slate-300 pb-1 w-full">
                  {customStoreName}
                </div>
              )}

              <div className="font-extrabold text-xs text-slate-900 mt-1 line-clamp-1 w-full">
                {selectedProduct ? selectedProduct.name : 'Sample Product'}
              </div>

              {showUrduName && selectedProduct?.nameAlt && (
                <div className="text-[11px] text-slate-700 font-urdu">{selectedProduct.nameAlt}</div>
              )}

              {/* Real ISO/IEC 15417 Scannable Code-128B SVG Barcode */}
              <div className="my-2 w-full flex flex-col items-center">
                {(() => {
                  const encoded = encodeCode128B(barcodeValue);
                  return (
                    <svg
                      viewBox={`0 0 ${encoded.totalWidth} 48`}
                      preserveAspectRatio="none"
                      className="w-full h-12 bg-white"
                      role="img"
                      aria-label={`Barcode ${encoded.value}`}
                    >
                      <rect x="0" y="0" width={encoded.totalWidth} height="48" fill="#ffffff" />
                      {encoded.bars.map((bar, i) => (
                        <rect
                          key={i}
                          x={bar.x}
                          y="2"
                          width={bar.width}
                          height="44"
                          fill="#000000"
                        />
                      ))}
                    </svg>
                  );
                })()}
                <span dir="ltr" className="font-mono font-bold text-xs text-slate-900 tracking-widest mt-1">
                  {barcodeValue}
                </span>
              </div>

              {/* Price & Wholesale Details */}
              <div className="flex items-center justify-between w-full border-t border-slate-300 pt-1 text-[11px]">
                {showPrice && (
                  <span className="font-mono font-black text-slate-900 text-xs">
                    {selectedProduct ? `${toMajor(selectedProduct.salePriceMinor)} PKR` : '3,099 PKR'}
                  </span>
                )}
                {showWholesalePrice && selectedProduct?.wholesalePriceMinor && (
                  <span className="font-mono text-teal-800 font-bold text-[10px]">
                    WS: {toMajor(selectedProduct.wholesalePriceMinor)}
                  </span>
                )}
                {showExpiry && (
                  <span className="font-mono text-slate-600 text-[10px]">Exp: 10/2026</span>
                )}
              </div>
            </div>
          </div>

          {/* Action Button */}
          <div className="w-full pt-3 border-t">
            <button
              type="button"
              onClick={handleDirectPrint}
              disabled={isPrinting}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 shadow-md transition"
            >
              <Printer className="w-4 h-4" />
              <span>Direct Print ({copies} Labels)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
