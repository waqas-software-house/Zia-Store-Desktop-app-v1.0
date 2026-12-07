// src/features/stock/StockScreen.tsx — Comprehensive Stock, Barcodes & Expiry Module
import React, { useState, useEffect, useMemo } from 'react';
import {
  Package,
  Plus,
  Search,
  Filter,
  AlertTriangle,
  ArrowUpDown,
  History,
  Barcode,
  Edit,
  Trash2,
  Download,
  Upload,
  Layers,
  TrendingUp,
  DollarSign,
  Boxes,
  Check,
  X,
  Printer,
  ChevronRight,
  ClipboardCheck,
  Calendar,
  Scan,
  Sparkles,
  Image as ImageIcon,
} from 'lucide-react';
import { appApi } from '../../shared/api';
import { formatMoney, toMinor, toMajor } from '../../../shared/money';
import { useToast } from '../../shared/ui/Toast';
import { soundPack } from '../../shared/lib/soundPack';
import type { Product, Category } from '../../../shared/types';
import { StockTakeModal } from './components/StockTakeModal';
import { ExpiryReportModal } from './components/ExpiryReportModal';
import { BarcodeGeneratorModal } from './components/BarcodeGeneratorModal';
import { ScannerSettingsModal } from './components/ScannerSettingsModal';
import { BulkPriceModal } from './components/BulkPriceModal';
import { CsvImportModal } from './components/CsvImportModal';
import { ReorderSuggestionsModal } from './components/ReorderSuggestionsModal';
import { ImageUploader } from '../../shared/ui/ImageUploader';
import { ProductImage3D } from '../../shared/ui/ProductImage3D';
import { BulkImageMatcherModal } from './components/BulkImageMatcherModal';
import { CatalogAndTransfersModal } from './components/CatalogAndTransfersModal';
import { KpiCard } from '../../shared/ui/KpiCard';
import { useStockLocale } from './stockLocale';

export const StockScreen: React.FC = () => {
  const { showToast } = useToast();
  const { dir, copy, label, isolate } = useStockLocale();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | 'all'>('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');

  // Modals state
  const [editingProduct, setEditingProduct] = useState<any | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [adjustingProduct, setAdjustingProduct] = useState<Product | null>(null);
  const [adjustQty, setAdjustQty] = useState<number>(0);
  const [adjustReason, setAdjustReason] = useState<string>('Stock take correction');
  const [ledgerProduct, setLedgerProduct] = useState<Product | null>(null);
  const [stockMovements, setStockMovements] = useState<any[]>([]);
  const [barcodeProduct, setBarcodeProduct] = useState<Product | null>(null);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#3b82f6');
  const [isSaving, setIsSaving] = useState(false);

  // Part 5 New Modals
  const [isStockTakeOpen, setIsStockTakeOpen] = useState(false);
  const [isExpiryReportOpen, setIsExpiryReportOpen] = useState(false);
  const [isScannerSettingsOpen, setIsScannerSettingsOpen] = useState(false);
  const [isBulkPriceOpen, setIsBulkPriceOpen] = useState(false);
  const [isCsvImportOpen, setIsCsvImportOpen] = useState(false);
  const [isReorderSuggestionsOpen, setIsReorderSuggestionsOpen] = useState(false);
  const [isBulkImageMatcherOpen, setIsBulkImageMatcherOpen] = useState(false);
  const [isCatalogTransfersOpen, setIsCatalogTransfersOpen] = useState(false);

  // Multiple barcodes & Variants on product form
  const [extraBarcodes, setExtraBarcodes] = useState<string[]>([]);
  const [newBarcode, setNewBarcode] = useState('');

  // Load products and categories
  const loadData = async () => {
    setIsLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        appApi.products.getAll(),
        appApi.categories.getAll(),
      ]);
      if (prodRes.ok && prodRes.data) setProducts(prodRes.data);
      if (catRes.ok && catRes.data) setCategories(catRes.data);
    } catch (err: any) {
      showToast(copy("Failed to load inventory data", "اسٹاک کی معلومات لوڈ نہیں ہو سکیں"), 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filtered products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
      if (stockFilter === 'low' && p.currentStock > p.reorderLevel) return false;
      if (stockFilter === 'out' && p.currentStock > 0) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = p.name.toLowerCase().includes(q);
        const matchesSku = p.sku.toLowerCase().includes(q);
        const matchesBarcode = p.barcode?.toLowerCase().includes(q);
        return matchesName || matchesSku || matchesBarcode;
      }
      return true;
    });
  }, [products, selectedCategory, stockFilter, searchQuery]);

  // Inventory valuation summary metrics
  const valuationMetrics = useMemo(() => {
    let totalItems = products.length;
    let totalStockUnits = 0;
    let totalCostValuationMinor = 0;
    let totalRetailValuationMinor = 0;
    let lowStockCount = 0;

    for (const p of products) {
      totalStockUnits += p.currentStock;
      totalCostValuationMinor += (p.costMinor || 0) * p.currentStock;
      totalRetailValuationMinor += (p.salePriceMinor || 0) * p.currentStock;
      if (p.currentStock <= p.reorderLevel) {
        lowStockCount++;
      }
    }

    const potentialProfitMinor = totalRetailValuationMinor - totalCostValuationMinor;

    return {
      totalItems,
      totalStockUnits,
      totalCostValuationMinor,
      totalRetailValuationMinor,
      potentialProfitMinor,
      lowStockCount,
    };
  }, [products]);

  // Save / Update Product
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct?.name || !editingProduct?.salePriceMinor) {
      showToast(copy("Please provide product name and sale price", "مصنوعات کا نام اور فروخت کی قیمت درج کریں"), 'error');
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        ...editingProduct,
        extraBarcodes,
      };

      if (editingProduct.id) {
        const res = await appApi.products.update(editingProduct.id, payload);
        if (res.ok) {
          showToast(copy(`Updated "${editingProduct.name}"`, `${isolate(editingProduct.name)} کی معلومات تبدیل ہو گئیں`), 'success');
          loadData();
          setIsEditModalOpen(false);
        } else {
          showToast(res.error || copy("Update failed", "تبدیلی محفوظ نہیں ہو سکی"), 'error');
        }
      } else {
        const res = await appApi.products.create(payload);
        if (res.ok) {
          showToast(copy(`Product "${res.data?.name}" created!`, `${isolate(res.data?.name)} کی مصنوعات درج ہو گئی`), 'success');
          loadData();
          setIsEditModalOpen(false);
        } else {
          showToast(res.error || copy("Create failed", "مصنوعات درج نہیں ہو سکی"), 'error');
        }
      }
    } catch (err: any) {
      showToast(err.message || copy("Error saving product", "مصنوعات محفوظ نہیں ہو سکی"), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // Stock Adjustment
  const handleStockAdjustment = async () => {
    if (!adjustingProduct || adjustQty === 0) return;
    try {
      const res = await appApi.products.adjustStock(adjustingProduct.id, adjustQty, adjustReason);
      if (res.ok) {
        showToast(copy(`Stock updated to ${res.data} units`, `اسٹاک کی تعداد ${isolate(res.data)} ہو گئی`), 'success');
        setAdjustingProduct(null);
        setAdjustQty(0);
        loadData();
      } else {
        showToast(res.error || copy("Failed to adjust stock", "اسٹاک کی تعداد تبدیل نہیں ہو سکی"), 'error');
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // Open Ledger
  const handleViewLedger = async (prod: Product) => {
    setLedgerProduct(prod);
    const res = await appApi.products.getMovements(prod.id);
    if (res.ok && res.data) {
      setStockMovements(res.data);
    }
  };

  // Add Category
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      const res = await appApi.categories.create(newCatName, newCatColor);
      if (res.ok) {
        showToast(copy(`Category "${newCatName}" added!`, `زمرہ ${isolate(newCatName)} شامل ہو گیا`), 'success');
        setNewCatName('');
        setIsCategoryModalOpen(false);
        loadData();
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = ['ID', 'SKU', 'Barcode', 'Name', 'Category', 'Cost (PKR)', 'Sale Price (PKR)', 'Stock', 'Reorder Level'];
    const rows = products.map((p) => [
      p.id,
      p.sku,
      p.barcode,
      `"${p.name.replace(/"/g, '""')}"`,
      p.categoryName || '',
      toMajor(p.costMinor),
      toMajor(p.salePriceMinor),
      p.currentStock,
      p.reorderLevel,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Store_Inventory_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(copy("Inventory exported to CSV successfully!", "اسٹاک کی CSV فائل برآمد ہو گئی"), 'success');
  };

  return (
    <div dir={dir} className="flex-1 flex flex-col overflow-hidden p-3 gap-3 bg-[#F3F6FB] select-none">
      {/* 1. TOP METRICS BAND */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 shrink-0">
        <KpiCard
          title={copy("Total Items", "کل مصنوعات")}
          value={valuationMetrics.totalItems}
          unit={copy("SKUs", "SKU")}
          variant="blue"
          icon={<Package className="w-5 h-5" />}
          subtitle={label("Catalog products", "فہرست میں درج مصنوعات")}
        />

        <KpiCard
          title={copy("Total Units", "کل تعداد")}
          value={valuationMetrics.totalStockUnits}
          unit={copy("Units", "عدد")}
          variant="indigo"
          icon={<Boxes className="w-5 h-5" />}
          subtitle={label("Physical inventory", "موجودہ اسٹاک")}
        />

        <KpiCard
          title={copy("Cost Valuation", "اسٹاک کی لاگت")}
          value={formatMoney(valuationMetrics.totalCostValuationMinor)}
          unit="PKR"
          variant="emerald"
          icon={<DollarSign className="w-5 h-5" />}
          subtitle={label("Purchase inventory", "خریداری کی مالیت")}
        />

        <KpiCard
          title={copy("Retail Value", "خوردہ مالیت")}
          value={formatMoney(valuationMetrics.totalRetailValuationMinor)}
          unit="PKR"
          variant="sky"
          icon={<TrendingUp className="w-5 h-5" />}
          subtitle={label("Estimated turnover", "تخمینی فروخت")}
        />

        <KpiCard
          title={copy("Low Stock Alerts", "کم اسٹاک کی تنبیہ")}
          value={valuationMetrics.lowStockCount}
          unit={copy("Items", "مصنوعات")}
          variant="amber"
          icon={<AlertTriangle className="w-5 h-5" />}
          subtitle={valuationMetrics.lowStockCount > 0 ? copy("Requires restocking", "اسٹاک دوبارہ منگوائیں") : copy("Stock level healthy", "اسٹاک مناسب ہے")}
          badge={valuationMetrics.lowStockCount > 0 ? { text: copy("Alert", "تنبیہ"), variant: 'warning' } : undefined}
        />
      </div>

      {/* 2. ACTION CONTROLS & FILTER BAR */}
      <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between gap-3 shrink-0 flex-wrap">
        <div className="flex items-center gap-2 flex-1 min-w-[300px]">
          {/* Search Box */}
          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={copy("Search by name, SKU or barcode...", "نام، SKU یا بارکوڈ سے تلاش کریں…")}
              className="w-full pl-9 pr-4 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50/50 dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          {/* Category Dropdown */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="text-xs font-semibold border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-1.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none"
          >
            <option value="all">{copy("All Categories (", "تمام زمرے (")}{categories.length})</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {/* Stock Status Filter */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold">
            <button
              onClick={() => setStockFilter('all')}
              className={`px-3 py-1 rounded-md transition ${stockFilter === 'all' ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-2xs font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
            >
              {label("All (", "سب (")}{products.length})
            </button>
            <button
              onClick={() => setStockFilter('low')}
              className={`px-3 py-1 rounded-md transition ${stockFilter === 'low' ? 'bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-300 shadow-2xs font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
            >
              {label("Low Stock", "کم اسٹاک")}
            </button>
            <button
              onClick={() => setStockFilter('out')}
              className={`px-3 py-1 rounded-md transition ${stockFilter === 'out' ? 'bg-white dark:bg-slate-700 text-red-700 dark:text-red-300 shadow-2xs font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
            >
              {label("Out of Stock", "اسٹاک ختم")}
            </button>
          </div>
        </div>

        {/* Action Buttons Toolbar */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setIsBulkImageMatcherOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white text-xs font-bold rounded-lg shadow-sm transition active:scale-97"
            title={copy("Automatically identify & complete missing product images", "مصنوعات کی گم شدہ تصاویر خود تلاش کریں")}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>{label("Complete Missing Images", "گم شدہ تصاویر مکمل کریں")}</span>
          </button>

          <button
            onClick={() => setIsCatalogTransfersOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold rounded-lg border border-emerald-200 transition shadow-2xs"
            title={copy("Subcategories, Brands, Units & Stock Transfers", "ذیلی زمرے، برانڈز، اکائیاں اور اسٹاک ٹرانسفر")}
          >
            <Layers className="w-3.5 h-3.5 text-emerald-600" />
            <span>{label("Catalog & Transfers", "برانڈز و ٹرانسفر")}</span>
          </button>

          <button
            onClick={() => setIsStockTakeOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold rounded-lg border border-teal-200 transition shadow-2xs"
            title={copy("Scan-to-count stock take", "اسکین کرکے اسٹاک گنیں")}
          >
            <ClipboardCheck className="w-3.5 h-3.5 text-teal-600" />
            <span>{label("Stock Take", "اسٹاک کی گنتی")}</span>
          </button>

          <button
            onClick={() => setIsExpiryReportOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold rounded-lg border border-amber-200 transition shadow-2xs"
            title={copy("View expiring batches & write-off", "میعاد ختم ہونے والی کھیپیں دیکھیں اور اسٹاک سے نکالیں")}
          >
            <Calendar className="w-3.5 h-3.5 text-amber-600" />
            <span>{label("Expiry (FEFO)", "میعاد (FEFO)")}</span>
          </button>

          <button
            onClick={() => setIsReorderSuggestionsOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition border border-slate-200"
            title={copy("Low stock reorder purchase orders", "کم اسٹاک والی مصنوعات کے خریداری آرڈر")}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            <span>{label("Reorder PO", "دوبارہ خریداری")}</span>
          </button>

          <button
            onClick={() => setIsBulkPriceOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition border border-slate-200"
            title={copy("Bulk adjust prices by % or PKR", "قیمتیں فی صد یا مقررہ رقم سے یکجا بدلیں")}
          >
            <DollarSign className="w-3.5 h-3.5 text-blue-600" />
            <span>{label("Bulk Price", "قیمتیں بدلیں")}</span>
          </button>

          <button
            onClick={() => setIsCsvImportOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition border border-slate-200"
            title={copy("Import inventory from CSV", "CSV سے اسٹاک درآمد کریں")}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{label("Import CSV", "CSV درآمد کریں")}</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition border border-slate-200"
            title={copy("Export inventory to CSV", "اسٹاک کی CSV فائل برآمد کریں")}
          >
            <Download className="w-3.5 h-3.5" />
            <span>{label("Export", "برآمد کریں")}</span>
          </button>

          <button
            onClick={() => setIsScannerSettingsOpen(true)}
            className="p-1.5 hover:bg-slate-100 text-slate-700 rounded-lg transition border border-slate-200"
            title={copy("Scanner Hardware Wedge Tuning", "بارکوڈ اسکینر کی ترتیبات")}
          >
            <Scan className="w-4 h-4 text-teal-700" />
          </button>

          <button
            onClick={() => {
              setEditingProduct({
                name: '',
                sku: `SKU-${Date.now().toString().slice(-4)}`,
                barcode: Math.floor(1000 + Math.random() * 9000).toString(),
                categoryId: categories[0]?.id || 1,
                costMinor: toMinor(100),
                salePriceMinor: toMinor(150),
                minPriceMinor: toMinor(120),
                currentStock: 10,
                reorderLevel: 5,
                taxRatePercent: 0,
              });
              setExtraBarcodes([]);
              setIsEditModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm transition active:scale-97"
          >
            <Plus className="w-4 h-4" />
            <span>{label("Add Product", "مصنوعات شامل کریں")}</span>
          </button>
        </div>
      </div>

      {/* 3. PRODUCTS DATA TABLE */}
      <div className="flex-1 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden flex flex-col">
        {/* Table Header Band */}
        <div className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 grid grid-cols-12 px-4 py-2.5 text-[11px] font-black text-slate-700 dark:text-slate-300 tracking-wider uppercase shrink-0">
          <div className="col-span-1">SKU</div>
          <div className="col-span-1">{label("Barcode", "بارکوڈ")}</div>
          <div className="col-span-3">{label("Item Description", "مصنوعات کی تفصیل")}</div>
          <div className="col-span-2">{label("Category", "زمرہ")}</div>
          <div className="col-span-1 text-end">{label("Cost (PKR)", "لاگت (PKR)")}</div>
          <div className="col-span-1 text-end">{label("Rate (PKR)", "قیمت (PKR)")}</div>
          <div className="col-span-1 text-center">{label("Stock", "اسٹاک")}</div>
          <div className="col-span-2 text-center">{label("Actions", "کارروائیاں")}</div>
        </div>

        {/* Table Body */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {isLoading ? (
            <div className="text-center py-16 text-slate-400 font-medium text-sm">
              {label("Loading inventory catalog...", "اسٹاک کی فہرست لوڈ ہو رہی ہے…")}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <Package className="w-12 h-12 mx-auto mb-2 opacity-40 text-slate-400" />
              <p className="font-semibold text-sm">{label("No products found matching filters.", "ان شرائط کے مطابق کوئی مصنوعات نہیں ملی۔")}</p>
              <p className="text-xs text-slate-400 mt-1">{label("Try resetting your search query or category filter.", "تلاش یا زمرے کا فلٹر بدل کر دیکھیں۔")}</p>
            </div>
          ) : (
            filteredProducts.map((p) => {
              const isLow = p.currentStock <= p.reorderLevel;
              const isOut = p.currentStock <= 0;
              return (
                <div
                  key={p.id}
                  className={`grid grid-cols-12 px-4 py-2.5 items-center text-xs font-medium transition hover:bg-blue-50/50 ${
                    isOut ? 'bg-red-50/30' : isLow ? 'bg-amber-50/20' : ''
                  }`}
                >
                  <div className="col-span-1 font-mono text-slate-600 font-bold">{p.sku}</div>
                  <div className="col-span-1 font-mono text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded w-max text-[11px]">
                    {p.barcode || '—'}
                  </div>
                  <div className="col-span-3 font-bold text-slate-900 flex items-center gap-2.5 group">
                    <ProductImage3D
                      src={p.imagePath || p.thumbPath || p.image}
                      alt={p.name}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="truncate">{p.name}</div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {p.nameAlt && <span className="text-[10px] text-teal-700 font-urdu">{p.nameAlt}</span>}
                        {p.wholesalePriceMinor ? (
                          <span className="text-[9px] bg-teal-50 text-teal-700 px-1 py-0.5 rounded border border-teal-200 font-mono">
                            {label("WS:", "تھوک:")} {formatMoney(p.wholesalePriceMinor)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                    {isOut && (
                      <span className="text-[10px] bg-red-100 text-red-700 px-1.5 py-0.2 rounded font-bold shrink-0">
                        {label("OUT", "ختم")}
                      </span>
                    )}
                    {!isOut && isLow && (
                      <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded font-bold shrink-0">
                        {label("LOW", "کم")}
                      </span>
                    )}
                  </div>
                  <div className="col-span-2">
                    <span className="bg-slate-100 text-slate-700 text-[11px] font-semibold px-2 py-0.5 rounded-full border border-slate-200">
                      {p.categoryName || categories.find((c) => c.id === p.categoryId)?.name || copy("General", "عام")}
                    </span>
                  </div>
                  <div className="col-span-1 text-end font-mono text-slate-600">
                    {formatMoney(p.costMinor)}
                  </div>
                  <div className="col-span-1 text-end font-mono font-bold text-slate-900">
                    {formatMoney(p.salePriceMinor)}
                  </div>
                  <div className="col-span-1 text-center">
                    <span
                      className={`font-mono font-bold px-2 py-0.5 rounded ${
                        isOut
                          ? 'bg-red-100 text-red-800'
                          : isLow
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {p.currentStock}
                    </span>
                  </div>
                  <div className="col-span-2 flex items-center justify-center gap-1.5">
                    {/* Quick Stock Adjust Button */}
                    <button
                      onClick={() => {
                        setAdjustingProduct(p);
                        setAdjustQty(0);
                      }}
                      className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded text-[11px] font-bold border border-emerald-200 transition"
                      title={copy("Adjust Stock Quantity", "اسٹاک کی تعداد بدلیں")}
                    >
                      {label("± Adjust", "± تعداد بدلیں")}
                    </button>

                    {/* Stock Movements Ledger */}
                    <button
                      onClick={() => handleViewLedger(p)}
                      className="p-1 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded transition"
                      title={copy("Stock Ledger History", "اسٹاک کا رجسٹر")}
                    >
                      <History className="w-4 h-4" />
                    </button>

                    {/* Barcode Label Designer */}
                    <button
                      onClick={() => setBarcodeProduct(p)}
                      className="p-1 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded transition"
                      title={copy("Print Barcode Label", "بارکوڈ لیبل چھاپیں")}
                    >
                      <Barcode className="w-4 h-4" />
                    </button>

                    {/* Edit Product */}
                    <button
                      onClick={() => {
                        setEditingProduct({ ...p });
                        setExtraBarcodes([]);
                        setIsEditModalOpen(true);
                      }}
                      className="p-1 text-slate-500 hover:text-amber-600 hover:bg-slate-100 rounded transition"
                      title={copy("Edit Product", "مصنوعات میں ترمیم کریں")}
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Table Footer with Summary */}
        <div className="bg-slate-50 border-t border-slate-200 px-4 py-2 text-xs text-slate-600 flex items-center justify-between shrink-0">
          <span>
            {label("Showing", "دکھائی جا رہی ہیں")} <strong className="text-slate-900">{filteredProducts.length}</strong> {label("of", "میں سے")}{' '}
            <strong className="text-slate-900">{products.length}</strong> {label("catalog items", "درج مصنوعات")}
          </span>
          <div className="flex items-center gap-4">
            <span>
              {label("Low Stock Items:", "کم اسٹاک والی مصنوعات:")} <strong className="text-amber-700">{valuationMetrics.lowStockCount}</strong>
            </span>
            <span>
              {label("Potential Gross Profit:", "تخمینی مجموعی منافع:")}{' '}
              <strong className="text-emerald-700 font-mono">
                {formatMoney(valuationMetrics.potentialProfitMinor)} PKR
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: ADD / EDIT PRODUCT WITH IMAGES & MULTIPLE BARCODES                */}
      {/* ========================================================================= */}
      {isEditModalOpen && editingProduct && (
        <div dir={dir} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-slate-300 dark:border-slate-700 flex flex-col max-h-[92vh]">
            {/* Modal Header */}
            <div className="bg-[#0f3b7d] px-6 py-4 text-white flex items-center justify-between shrink-0 shadow-md">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-blue-500/20 rounded-lg border border-blue-400/30">
                  <Package className="w-5 h-5 text-blue-200" />
                </div>
                <div>
                  <h3 className="text-base font-bold leading-tight">
                    {editingProduct.id ? copy(`Edit Product: ${editingProduct.name}`, `مصنوعات میں ترمیم: ${isolate(editingProduct.name)}`) : copy("Create New Product", "نئی مصنوعات درج کریں")}
                  </h3>
                  <p className="text-[11px] text-blue-200/80">
                    {editingProduct.id ? copy("Modify catalog item information, barcode, and pricing", "مصنوعات کی معلومات، بارکوڈ اور قیمت تبدیل کریں") : copy("Add a new inventory item with barcode, pricing and initial stock", "بارکوڈ، قیمت اور ابتدائی اسٹاک کے ساتھ نئی مصنوعات درج کریں")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 hover:bg-white/20 rounded-full transition text-white/90 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-4 overflow-y-auto">
              {/* Product Photo & Titles Flex Row */}
              <div className="flex flex-col sm:flex-row items-stretch gap-4 p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div className="shrink-0 w-44 flex flex-col justify-between">
                  <div>
                    <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                      {label("Product Photo", "مصنوعات کی تصویر")}
                    </label>
                    <ImageUploader
                      value={editingProduct.imagePath || editingProduct.image}
                      onChange={(savedPath: string | null) =>
                        setEditingProduct({
                          ...editingProduct,
                          imagePath: savedPath === null ? '' : savedPath,
                          thumbPath: savedPath === null ? '' : savedPath,
                        })
                      }
                      size="md"
                      preview="square"
                      productSlug={editingProduct.sku || editingProduct.name || 'product'}
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 mt-2 leading-tight">
                    {label("Shown in POS catalog grid & receipts", "فروخت کی فہرست اور رسیدوں پر دکھائی جائے گی")}
                  </p>
                </div>

                <div className="flex-1 space-y-3 w-full">
                  <div>
                    <label className="block text-xs font-black text-slate-800 dark:text-slate-200 mb-1">
                      {label("Product Title / Item Name", "مصنوعات کا نام")} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={editingProduct.name || ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                      placeholder={copy("e.g. Super Basmati Rice 5kg or Pepsi 500ml", "مثلاً سپر باسمتی چاول یا پیپسی")}
                      className="w-full px-3.5 py-2 text-xs font-bold text-slate-900 dark:text-white bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none placeholder:text-slate-400 shadow-2xs"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-black text-slate-800 dark:text-slate-200">
                        {label("Urdu / Alternate Title", "اردو یا متبادل نام")} <span className="text-[10px] font-urdu text-slate-500">(اردو نام)</span>
                      </label>
                      <span className="text-[10px] text-slate-400 font-medium">{label("Optional", "اختیاری")}</span>
                    </div>
                    <input
                      type="text"
                      dir="auto"
                      value={editingProduct.nameAlt || ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, nameAlt: e.target.value })}
                      placeholder={copy("e.g. زندہ برائلر مرغی یا بون لیس بریسٹ", "مثلاً زندہ برائلر مرغی یا بون لیس بریسٹ")}
                      className="w-full px-3.5 py-2 text-xs font-bold font-urdu text-slate-900 dark:text-white bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none placeholder:text-slate-400 shadow-2xs"
                    />
                  </div>
                </div>
              </div>

              {/* SKU & Primary Barcode */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-black text-slate-800 dark:text-slate-200">
                      {label("SKU Code", "SKU کوڈ")}
                    </label>
                    <button
                      type="button"
                      onClick={() => setEditingProduct({ ...editingProduct, sku: `SKU-${Date.now().toString().slice(-6)}` })}
                      className="text-[10px] text-blue-600 hover:text-blue-700 font-bold"
                    >
                      {label("Generate New", "نیا کوڈ بنائیں")}
                    </button>
                  </div>
                  <input dir="ltr"
                    type="text"
                    value={editingProduct.sku || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, sku: e.target.value })}
                    placeholder={copy("e.g. SKU-4342", "مثلاً SKU-4342")}
                    className="w-full px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none placeholder:text-slate-400 shadow-2xs"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-black text-slate-800 dark:text-slate-200">
                      {label("Primary Barcode", "بنیادی بارکوڈ")}
                    </label>
                    <button
                      type="button"
                      onClick={() => setEditingProduct({ ...editingProduct, barcode: Math.floor(100000 + Math.random() * 900000).toString() })}
                      className="text-[10px] text-blue-600 hover:text-blue-700 font-bold"
                    >
                      {label("Auto Barcode", "بارکوڈ بنائیں")}
                    </button>
                  </div>
                  <input dir="ltr"
                    type="text"
                    value={editingProduct.barcode || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, barcode: e.target.value })}
                    placeholder={copy("e.g. 9191 or 8964000123", "مثلاً 9191 یا 8964000123")}
                    className="w-full px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none placeholder:text-slate-400 shadow-2xs"
                  />
                </div>
              </div>

              {/* Category, Current Stock & Reorder Level */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-black text-slate-800 dark:text-slate-200">
                      {label("Category", "زمرہ")}
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsCategoryModalOpen(true)}
                      className="text-[10px] text-blue-600 hover:text-blue-700 font-bold"
                    >
                      {label("+ Add New", "+ نیا زمرہ")}
                    </button>
                  </div>
                  <select
                    value={editingProduct.categoryId}
                    onChange={(e) => {
                      const cid = Number(e.target.value);
                      const catObj = categories.find((c) => c.id === cid);
                      setEditingProduct({
                        ...editingProduct,
                        categoryId: cid,
                        categoryName: catObj?.name,
                      });
                    }}
                    className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-600 rounded-xl font-bold text-slate-900 dark:text-white bg-white dark:bg-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none shadow-2xs"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-800 dark:text-slate-200 mb-1">
                    {editingProduct.id ? copy("Current Stock Qty", "موجودہ اسٹاک کی تعداد") : copy("Opening Stock Qty", "ابتدائی اسٹاک کی تعداد")}
                  </label>
                  <input dir="ltr"
                    type="number"
                    min="0"
                    step="any"
                    value={editingProduct.currentStock ?? 0}
                    onChange={(e) => setEditingProduct({ ...editingProduct, currentStock: Number(e.target.value) })}
                    placeholder="0"
                    className="w-full px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-800 dark:text-slate-200 mb-1">
                    {label("Reorder Alert Level", "کم اسٹاک کی حد")}
                  </label>
                  <input dir="ltr"
                    type="number"
                    min="0"
                    value={editingProduct.reorderLevel ?? 5}
                    onChange={(e) => setEditingProduct({ ...editingProduct, reorderLevel: Number(e.target.value) })}
                    placeholder="5"
                    className="w-full px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none shadow-2xs"
                  />
                </div>
              </div>

              {/* Pricing Architecture (PKR) with Dynamic Profit & Margin Calculation */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {label("Pricing & Profit Margins (PKR)", "قیمتیں اور منافع (PKR)")}
                  </span>
                  {/* Dynamic Margin Indicator */}
                  {(() => {
                    const cost = toMajor(editingProduct.costMinor || 0);
                    const retail = toMajor(editingProduct.salePriceMinor || 0);
                    const profit = retail - cost;
                    const margin = retail > 0 ? ((profit / retail) * 100).toFixed(1) : '0';
                    if (retail <= 0) return null;
                    if (profit < 0) {
                      return (
                        <span className="text-[11px] font-black text-rose-600 bg-rose-50 dark:bg-rose-950/60 px-2.5 py-0.5 rounded-full border border-rose-200">
                          {label("⚠️ Selling below cost (Loss: PKR", "⚠️ لاگت سے کم قیمت (نقصان: PKR")} {Math.abs(profit).toFixed(2)})
                        </span>
                      );
                    }
                    return (
                      <span className="text-[11px] font-black text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-200">
                        {label("Profit: PKR", "منافع: PKR")} {profit.toFixed(2)} ({margin}{label("% margin)", "% منافع)")}
                      </span>
                    );
                  })()}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      {label("Cost Price (PKR)", "قیمتِ خرید (PKR)")}
                    </label>
                    <input dir="ltr"
                      type="number"
                      step="0.01"
                      value={toMajor(editingProduct.costMinor || 0)}
                      onChange={(e) => setEditingProduct({ ...editingProduct, costMinor: toMinor(Number(e.target.value)) })}
                      className="w-full px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-black text-blue-700 dark:text-blue-400 mb-1">
                      {label("Retail Rate (PKR) *", "خوردہ قیمت (PKR) *")}
                    </label>
                    <input dir="ltr"
                      type="number"
                      step="0.01"
                      required
                      value={toMajor(editingProduct.salePriceMinor || 0)}
                      onChange={(e) => setEditingProduct({ ...editingProduct, salePriceMinor: toMinor(Number(e.target.value)) })}
                      className="w-full px-3 py-2 text-xs font-mono font-black text-blue-700 dark:text-blue-300 bg-white dark:bg-slate-800 border-2 border-blue-500 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-teal-700 dark:text-teal-400 mb-1">
                      {label("Wholesale (PKR)", "تھوک کی قیمت (PKR)")}
                    </label>
                    <input dir="ltr"
                      type="number"
                      step="0.01"
                      value={toMajor(editingProduct.wholesalePriceMinor || 0)}
                      onChange={(e) => setEditingProduct({ ...editingProduct, wholesalePriceMinor: toMinor(Number(e.target.value)) })}
                      placeholder={copy("Wholesale", "تھوک")}
                      className="w-full px-3 py-2 text-xs font-mono font-bold text-teal-700 dark:text-teal-300 bg-white dark:bg-slate-800 border border-teal-400 dark:border-teal-500 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-none shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      {label("Min Price (PKR)", "کم از کم قیمت (PKR)")}
                    </label>
                    <input dir="ltr"
                      type="number"
                      step="0.01"
                      value={toMajor(editingProduct.minPriceMinor || 0)}
                      onChange={(e) => setEditingProduct({ ...editingProduct, minPriceMinor: toMinor(Number(e.target.value)) })}
                      className="w-full px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none shadow-2xs"
                    />
                  </div>
                </div>
              </div>

              {/* Multiple Alternate Barcodes */}
              <div>
                <label className="block text-xs font-black text-slate-800 dark:text-slate-200 mb-1">
                  {label("Alternate / Secondary Barcodes", "متبادل بارکوڈ")}
                </label>
                <div className="flex gap-2 mb-2">
                  <input dir="ltr"
                    type="text"
                    value={newBarcode}
                    onChange={(e) => setNewBarcode(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (newBarcode.trim() && !extraBarcodes.includes(newBarcode.trim())) {
                          setExtraBarcodes([...extraBarcodes, newBarcode.trim()]);
                          setNewBarcode('');
                        }
                      }
                    }}
                    placeholder={copy("Scan or enter alternate barcode, then press Enter...", "متبادل بارکوڈ اسکین یا درج کریں، پھر Enter دبائیں…")}
                    className="flex-1 px-3.5 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none placeholder:text-slate-400 shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newBarcode.trim() && !extraBarcodes.includes(newBarcode.trim())) {
                        setExtraBarcodes([...extraBarcodes, newBarcode.trim()]);
                        setNewBarcode('');
                      }
                    }}
                    className="px-4 py-2 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl transition shadow-2xs whitespace-nowrap"
                  >
                    {label("+ Add Code", "+ کوڈ شامل کریں")}
                  </button>
                </div>

                {extraBarcodes.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 p-2 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700">
                    {extraBarcodes.map((code, idx) => (
                      <span
                        key={idx}
                        className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200 text-xs font-mono font-bold px-3 py-1 rounded-lg flex items-center gap-2 shadow-2xs"
                      >
                        {code}
                        <button
                          type="button"
                          onClick={() => setExtraBarcodes(extraBarcodes.filter((_, i) => i !== idx))}
                          className="text-slate-400 hover:text-rose-600 transition"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Modal Footer Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-5 py-2.5 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 font-bold rounded-xl text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition shadow-2xs"
                >
                  {label("Cancel", "منسوخ کریں")}
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-md shadow-blue-500/20 active:scale-95 transition disabled:opacity-50 flex items-center gap-2"
                >
                  {isSaving && <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                  {editingProduct.id ? copy("Save Changes", "تبدیلیاں محفوظ کریں") : copy("Create Product", "مصنوعات درج کریں")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: STOCK ADJUSTMENT                                                  */}
      {/* ========================================================================= */}
      {adjustingProduct && (
        <div dir={dir} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-300">
            <div className="bg-[#15803d] px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Boxes className="w-5 h-5" />
                <h3 className="text-base font-bold">{label("Stock Adjustment", "اسٹاک کی تعداد بدلیں")}</h3>
              </div>
              <button
                onClick={() => setAdjustingProduct(null)}
                className="p-1 hover:bg-white/20 rounded-full transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <h4 className="font-extrabold text-slate-900 text-base">{adjustingProduct.name}</h4>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  {label("SKU:", "SKU:")} {adjustingProduct.sku} {label("| Barcode:", "· بارکوڈ:")} {adjustingProduct.barcode}
                </p>
                <div className="mt-2 bg-emerald-50 border border-emerald-200 p-2.5 rounded-lg flex items-center justify-between">
                  <span className="text-xs text-emerald-800 font-semibold">{label("Current On-Hand:", "موجودہ اسٹاک:")}</span>
                  <span className="text-lg font-mono font-extrabold text-emerald-700">
                    {adjustingProduct.currentStock} {label("Units", "عدد")}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {label("Quantity Change (+ to Add, - to Deduct)", "تعداد میں تبدیلی (اضافے کے لیے +، کمی کے لیے −)")}
                </label>
                <div className="flex items-center gap-3">
                  <input dir="ltr"
                    type="number"
                    value={adjustQty}
                    onChange={(e) => setAdjustQty(Number(e.target.value))}
                    className="flex-1 px-3 py-2 text-base font-mono font-extrabold border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    placeholder={copy("e.g. 5 or -2", "مثلاً 5 یا -2")}
                  />
                  <div className="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-2.5 rounded-lg border border-slate-200">
                    {label("New Balance:", "نئی تعداد:")} <span className="text-slate-900 font-mono">{adjustingProduct.currentStock + adjustQty}</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{label("Adjustment Reason", "تبدیلی کی وجہ")}</label>
                <select
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Stock take correction">{copy("Stock take correction / Audit", "اسٹاک کی گنتی کی تصحیح")}</option>
                  <option value="Damaged or expired write-off">{copy("Damaged or expired write-off", "خراب یا میعاد ختم شدہ اسٹاک نکالنا")}</option>
                  <option value="Supplier return">{copy("Supplier return", "سپلائر کو واپسی")}</option>
                  <option value="Opening stock arrival">{copy("Opening stock arrival", "ابتدائی اسٹاک کی آمد")}</option>
                  <option value="Customer return without invoice">{copy("Customer return without invoice", "انوائس کے بغیر گاہک کی واپسی")}</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  onClick={() => setAdjustingProduct(null)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold rounded-lg text-xs"
                >
                  {label("Cancel", "منسوخ کریں")}
                </button>
                <button
                  onClick={handleStockAdjustment}
                  disabled={adjustQty === 0}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-lg text-xs shadow-sm transition"
                >
                  {label("Confirm Adjustment", "تبدیلی کی تصدیق کریں")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: STOCK LEDGER MOVEMENT HISTORY                                     */}
      {/* ========================================================================= */}
      {ledgerProduct && (
        <div dir={dir} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-300">
            <div className="bg-[#0f3b7d] px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-blue-200" />
                <h3 className="text-base font-bold">{label("Stock Movement Ledger", "اسٹاک کی آمد و رفت کا رجسٹر")}</h3>
              </div>
              <button
                onClick={() => setLedgerProduct(null)}
                className="p-1 hover:bg-white/20 rounded-full transition text-blue-200 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              <div className="flex items-center justify-between border-b pb-3 mb-4">
                <div>
                  <h4 className="font-extrabold text-slate-900 text-base">{ledgerProduct.name}</h4>
                  <p className="text-xs text-slate-500 font-mono">{label("Barcode:", "بارکوڈ:")} {ledgerProduct.barcode}</p>
                </div>
                <div className="text-end">
                  <span className="text-xs text-slate-500">{label("Current Stock:", "موجودہ اسٹاک:")}</span>
                  <div className="text-xl font-mono font-extrabold text-blue-700">
                    {ledgerProduct.currentStock} {label("Units", "عدد")}
                  </div>
                </div>
              </div>

              <div className="max-h-[300px] overflow-y-auto space-y-2">
                {stockMovements.length === 0 ? (
                  <p className="text-center py-8 text-slate-400 text-xs">{label("No movement history recorded yet.", "ابھی تک اسٹاک میں کوئی تبدیلی درج نہیں ہوئی۔")}</p>
                ) : (
                  stockMovements.map((m) => (
                    <div
                      key={m.id}
                      className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              m.type.includes('add') || m.type === 'opening' || m.type === 'purchase'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {m.type}
                          </span>
                          <span className="font-semibold text-slate-800">{m.notes || m.refType}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">
                          {new Date(m.createdAt || Date.now()).toLocaleString()}
                        </div>
                      </div>

                      <div className="text-end">
                        <div
                          className={`font-mono font-bold text-sm ${
                            m.qty > 0 ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {m.qty > 0 ? `+${m.qty}` : m.qty}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {label("Balance:", "باقی تعداد:")} {ledgerProduct.currentStock}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: ADD NEW CATEGORY                                                  */}
      {/* ========================================================================= */}
      {isCategoryModalOpen && (
        <div dir={dir} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden border border-slate-300 dark:border-slate-700">
            <div className="bg-[#0f3b7d] px-5 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-blue-200" />
                <h3 className="text-sm font-bold">{label("Add New Category", "نیا زمرہ شامل کریں")}</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                className="p-1 hover:bg-white/20 rounded-full transition text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCategory} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-black text-slate-800 dark:text-slate-200 mb-1">
                  {label("Category Name", "زمرے کا نام")} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder={copy("e.g. BEVERAGES, SNACKS, DAIRY", "مثلاً مشروبات، نمکو، دودھ کی مصنوعات")}
                  className="w-full px-3 py-2 text-xs font-bold uppercase text-slate-900 dark:text-white bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none placeholder:text-slate-400 shadow-2xs"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-black text-slate-800 dark:text-slate-200 mb-1">
                  {label("Tag Color", "زمرے کا رنگ")}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={newCatColor}
                    onChange={(e) => setNewCatColor(e.target.value)}
                    className="w-10 h-8 rounded-lg cursor-pointer border border-slate-300 dark:border-slate-600 p-0.5 bg-white"
                  />
                  <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-400">
                    {newCatColor}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 font-bold rounded-xl text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition shadow-2xs"
                >
                  {label("Cancel", "منسوخ کریں")}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-md shadow-blue-500/20 active:scale-95 transition"
                >
                  {label("Create Category", "زمرہ بنائیں")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PART 5 COMPONENT MODALS                                                    */}
      {/* ========================================================================= */}
      <StockTakeModal
        isOpen={isStockTakeOpen}
        onClose={() => setIsStockTakeOpen(false)}
        products={products}
        onSuccess={() => loadData()}
      />

      <ExpiryReportModal
        isOpen={isExpiryReportOpen}
        onClose={() => setIsExpiryReportOpen(false)}
        products={products}
        onSuccess={() => loadData()}
      />

      <BarcodeGeneratorModal
        isOpen={Boolean(barcodeProduct)}
        onClose={() => setBarcodeProduct(null)}
        product={barcodeProduct}
      />

      <ScannerSettingsModal
        isOpen={isScannerSettingsOpen}
        onClose={() => setIsScannerSettingsOpen(false)}
      />

      <BulkPriceModal
        isOpen={isBulkPriceOpen}
        onClose={() => setIsBulkPriceOpen(false)}
        products={products}
        onSuccess={() => loadData()}
      />

      <CsvImportModal
        isOpen={isCsvImportOpen}
        onClose={() => setIsCsvImportOpen(false)}
        onSuccess={() => loadData()}
      />

      <ReorderSuggestionsModal
        isOpen={isReorderSuggestionsOpen}
        onClose={() => setIsReorderSuggestionsOpen(false)}
        products={products}
      />

      <BulkImageMatcherModal
        isOpen={isBulkImageMatcherOpen}
        onClose={() => setIsBulkImageMatcherOpen(false)}
        onUpdated={() => loadData()}
      />

      <CatalogAndTransfersModal
        open={isCatalogTransfersOpen}
        onClose={() => setIsCatalogTransfersOpen(false)}
        categories={categories}
        products={products}
        onInventoryChanged={() => loadData()}
      />
    </div>
  );
};
