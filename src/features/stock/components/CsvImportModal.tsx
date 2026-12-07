// src/features/stock/components/CsvImportModal.tsx — CSV Inventory Import with Mapping & Preview
import React, { useState } from 'react';
import {
  Upload,
  X,
  FileSpreadsheet,
  Check,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import { toMinor } from '../../../../shared/money';
import { useToast } from '../../../shared/ui/Toast';
import { soundPack } from '../../../shared/lib/soundPack';
import { appApi } from '../../../shared/api';
import { useStockLocale } from '../stockLocale';

interface CsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface ParsedRow {
  name: string;
  sku: string;
  barcode: string;
  cost: number;
  salePrice: number;
  stock: number;
}

export const CsvImportModal: React.FC<CsvImportModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { showToast } = useToast();
  const { dir, copy, label, isolate } = useStockLocale();
  const [csvText, setCsvText] = useState('');
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const [isImporting, setIsImporting] = useState(false);

  if (!isOpen) return null;

  const handleParseCsv = (text: string) => {
    setCsvText(text);
    const lines = text.trim().split('\n');
    if (lines.length <= 1) {
      setParsedRows([]);
      return;
    }

    const rows: ParsedRow[] = [];
    // Skip header line
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const parts = line.split(',').map((p) => p.replace(/^"|"$/g, '').trim());
      if (parts.length >= 2) {
        rows.push({
          name: parts[0] || copy(`Imported Item ${i}`, `درآمد شدہ چیز ${isolate(i)}`),
          sku: parts[1] || `SKU-${Date.now().toString().slice(-4)}-${i}`,
          barcode: parts[2] || '',
          cost: parseFloat(parts[3]) || 0,
          salePrice: parseFloat(parts[4]) || 100,
          stock: parseInt(parts[5], 10) || 10,
        });
      }
    }
    setParsedRows(rows);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        handleParseCsv(content);
      }
    };
    reader.readAsText(file);
  };

  const handleLoadSampleData = () => {
    const sample = `Name,SKU,Barcode,Cost,SalePrice,Stock
Fresh Milk 1L,MILK-001,89640001,180,220,50
Basmati Rice 5kg,RICE-005,89640002,1200,1450,25
Cooking Oil 1L,OIL-001,89640003,500,580,40
Green Tea 100g,TEA-001,89640004,150,190,60`;
    handleParseCsv(sample);
  };

  const handleCommitImport = async () => {
    if (parsedRows.length === 0) {
      showToast(copy("No rows to import", "درآمد کے لیے کوئی قطار نہیں"), 'error');
      return;
    }

    setIsImporting(true);
    try {
      for (const row of parsedRows) {
        await appApi.products.create({
          name: row.name,
          sku: row.sku,
          barcode: row.barcode,
          costMinor: toMinor(row.cost),
          salePriceMinor: toMinor(row.salePrice),
          currentStock: row.stock,
          categoryId: 1,
          reorderLevel: 5,
        });
      }

      soundPack.playPaymentSuccess();
      showToast(copy(`Imported ${parsedRows.length} products successfully!`, `${isolate(parsedRows.length)} مصنوعات درآمد ہو گئیں`), 'success');
      onSuccess();
      onClose();
    } catch (err: any) {
      soundPack.playError();
      showToast(err.message || copy("Import error", "اسٹاک درآمد نہیں ہو سکا"), 'error');
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div dir={dir} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-300 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-[#0f766e] px-6 py-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-teal-200" />
            <div>
              <h3 className="text-base font-extrabold">{label("CSV / Excel Inventory Import", "اسٹاک درآمد کریں (CSV / Excel)")}</h3>
              <p className="text-xs text-teal-100">
                {label("Upload or paste CSV rows with Name, SKU, Barcode, Cost, SalePrice, and Stock", `فائل اپ لوڈ کریں یا یہ کالم چسپاں کریں: ${isolate('Name, SKU, Barcode, Cost, SalePrice, Stock')}`)}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={copy("Close", "بند کریں")}
            className="p-1 hover:bg-white/20 rounded-full transition text-teal-100 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto">
          {/* File Picker & Sample Loader */}
          <div className="flex items-center justify-between gap-3">
            <label className="flex-1 border-2 border-dashed border-slate-300 hover:border-teal-500 rounded-xl p-4 text-center cursor-pointer bg-slate-50 transition">
              <Upload className="w-6 h-6 text-slate-400 mx-auto mb-1" />
              <span className="text-xs font-bold text-slate-700 block">
                {label("Click to browse CSV file or drag & drop here", "CSV فائل منتخب کریں یا یہاں گھسیٹ کر چھوڑیں")}
              </span>
              <input
                type="file"
                accept=".csv,.txt"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={handleLoadSampleData}
              className="px-4 py-3 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 rounded-xl text-xs font-bold transition h-full"
            >
              {label("Load Sample Data", "نمونہ لوڈ کریں")}
            </button>
          </div>

          {/* Paste CSV Directly */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              {label("Or Paste Raw CSV Text:", "یا CSV متن چسپاں کریں:")}
            </label>
            <textarea dir="ltr"
              rows={4}
              value={csvText}
              onChange={(e) => handleParseCsv(e.target.value)}
              placeholder="Name,SKU,Barcode,Cost,SalePrice,Stock..."
              className="w-full border border-slate-300 rounded-xl p-2.5 text-xs font-mono focus:ring-2 focus:ring-teal-600 focus:outline-none"
            />
          </div>

          {/* Parsed Rows Preview */}
          {parsedRows.length > 0 && (
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-700 flex justify-between">
                <span>{label("Validated Rows Preview (", "درست قطاروں کا پیش منظر (")}{parsedRows.length} {label("items found)", "مصنوعات ملیں)")}</span>
                <span>{label("Ready to commit", "درآمد کے لیے تیار")}</span>
              </div>
              <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 text-xs">
                {parsedRows.map((r, i) => (
                  <div key={i} className="p-2 px-3 flex items-center justify-between hover:bg-slate-50">
                    <div>
                      <span className="font-bold text-slate-900">{r.name}</span>
                      <span className="text-slate-400 font-mono ms-2 text-[11px]">
                        [{r.sku} • {r.barcode || copy("No barcode", "بارکوڈ نہیں ہے")}]
                      </span>
                    </div>
                    <div className="font-mono text-slate-700 font-bold">
                      {label("Cost:", "لاگت:")} {r.cost} {label("PKR | Rate:", "PKR · قیمت:")} {r.salePrice} {label("PKR | Stock:", "PKR · اسٹاک:")} {r.stock}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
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
            disabled={parsedRows.length === 0 || isImporting}
            onClick={handleCommitImport}
            className="px-6 py-2 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition"
          >
            <Check className="w-4 h-4" />
            {isImporting ? copy("Importing...", "درآمد ہو رہی ہے…") : copy(`Import ${parsedRows.length} Products`, `${isolate(parsedRows.length)} مصنوعات درآمد کریں`)}
          </button>
        </div>
      </div>
    </div>
  );
};
