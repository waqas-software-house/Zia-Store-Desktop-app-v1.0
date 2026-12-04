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
import { KpiCard } from '../../shared/ui/KpiCard';

export const StockScreen: React.FC = () => {
  const { showToast } = useToast();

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
      showToast('Failed to load inventory data', 'error');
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
      showToast('Please provide product name and sale price', 'error');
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
          showToast(`Updated "${editingProduct.name}"`, 'success');
          loadData();
          setIsEditModalOpen(false);
        } else {
          showToast(res.error || 'Update failed', 'error');
        }
      } else {
        const res = await appApi.products.create(payload);
        if (res.ok) {
          showToast(`Product "${res.data?.name}" created!`, 'success');
          loadData();
          setIsEditModalOpen(false);
        } else {
          showToast(res.error || 'Create failed', 'error');
        }
      }
    } catch (err: any) {
      showToast(err.message || 'Error saving product', 'error');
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
        showToast(`Stock updated to ${res.data} units`, 'success');
        setAdjustingProduct(null);
        setAdjustQty(0);
        loadData();
      } else {
        showToast(res.error || 'Failed to adjust stock', 'error');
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
        showToast(`Category "${newCatName}" added!`, 'success');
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
    showToast('Inventory exported to CSV successfully!', 'success');
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-3 gap-3 bg-[#F3F6FB] select-none">
      {/* 1. TOP METRICS BAND */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 shrink-0">
        <KpiCard
          title="Total Items"
          value={valuationMetrics.totalItems}
          unit="SKUs"
          variant="blue"
          icon={<Package className="w-5 h-5" />}
          subtitle="Catalog products"
        />

        <KpiCard
          title="Total Units"
          value={valuationMetrics.totalStockUnits}
          unit="Units"
          variant="indigo"
          icon={<Boxes className="w-5 h-5" />}
          subtitle="Physical inventory"
        />

        <KpiCard
          title="Cost Valuation"
          value={formatMoney(valuationMetrics.totalCostValuationMinor)}
          unit="PKR"
          variant="emerald"
          icon={<DollarSign className="w-5 h-5" />}
          subtitle="Purchase inventory"
        />

        <KpiCard
          title="Retail Value"
          value={formatMoney(valuationMetrics.totalRetailValuationMinor)}
          unit="PKR"
          variant="sky"
          icon={<TrendingUp className="w-5 h-5" />}
          subtitle="Estimated turnover"
        />

        <KpiCard
          title="Low Stock Alerts"
          value={valuationMetrics.lowStockCount}
          unit="Items"
          variant="amber"
          icon={<AlertTriangle className="w-5 h-5" />}
          subtitle={valuationMetrics.lowStockCount > 0 ? 'Requires restocking' : 'Stock level healthy'}
          badge={valuationMetrics.lowStockCount > 0 ? { text: 'Alert', variant: 'warning' } : undefined}
        />
      </div>

      {/* 2. ACTION CONTROLS & FILTER BAR */}
      <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between gap-3 shrink-0 flex-wrap">
        <div className="flex items-center gap-2 flex-1 min-w-[300px]">
          {/* Search Box */}
          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, SKU or barcode..."
              className="w-full pl-9 pr-4 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50/50 dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          {/* Category Dropdown */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="text-xs font-semibold border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-1.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none"
          >
            <option value="all">All Categories ({categories.length})</option>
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
              All ({products.length})
            </button>
            <button
              onClick={() => setStockFilter('low')}
              className={`px-3 py-1 rounded-md transition ${stockFilter === 'low' ? 'bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-300 shadow-2xs font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
            >
              Low Stock
            </button>
            <button
              onClick={() => setStockFilter('out')}
              className={`px-3 py-1 rounded-md transition ${stockFilter === 'out' ? 'bg-white dark:bg-slate-700 text-red-700 dark:text-red-300 shadow-2xs font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
            >
              Out of Stock
            </button>
          </div>
        </div>

        {/* Action Buttons Toolbar */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setIsBulkImageMatcherOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white text-xs font-bold rounded-lg shadow-sm transition active:scale-97"
            title="Automatically identify & complete missing product images"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Complete Missing Images</span>
          </button>

          <button
            onClick={() => setIsStockTakeOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold rounded-lg border border-teal-200 transition shadow-2xs"
            title="Scan-to-count stock take"
          >
            <ClipboardCheck className="w-3.5 h-3.5 text-teal-600" />
            <span>Stock Take</span>
          </button>

          <button
            onClick={() => setIsExpiryReportOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold rounded-lg border border-amber-200 transition shadow-2xs"
            title="View expiring batches & write-off"
          >
            <Calendar className="w-3.5 h-3.5 text-amber-600" />
            <span>Expiry (FEFO)</span>
          </button>

          <button
            onClick={() => setIsReorderSuggestionsOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition border border-slate-200"
            title="Low stock reorder purchase orders"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            <span>Reorder PO</span>
          </button>

          <button
            onClick={() => setIsBulkPriceOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition border border-slate-200"
            title="Bulk adjust prices by % or PKR"
          >
            <DollarSign className="w-3.5 h-3.5 text-blue-600" />
            <span>Bulk Price</span>
          </button>

          <button
            onClick={() => setIsCsvImportOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition border border-slate-200"
            title="Import inventory from CSV"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import CSV</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition border border-slate-200"
            title="Export inventory to CSV"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>

          <button
            onClick={() => setIsScannerSettingsOpen(true)}
            className="p-1.5 hover:bg-slate-100 text-slate-700 rounded-lg transition border border-slate-200"
            title="Scanner Hardware Wedge Tuning"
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
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* 3. PRODUCTS DATA TABLE */}
      <div className="flex-1 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden flex flex-col">
        {/* Table Header Band */}
        <div className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 grid grid-cols-12 px-4 py-2.5 text-[11px] font-black text-slate-700 dark:text-slate-300 tracking-wider uppercase shrink-0">
          <div className="col-span-1">SKU</div>
          <div className="col-span-1">Barcode</div>
          <div className="col-span-3">Item Description</div>
          <div className="col-span-2">Category</div>
          <div className="col-span-1 text-right">Cost (PKR)</div>
          <div className="col-span-1 text-right">Rate (PKR)</div>
          <div className="col-span-1 text-center">Stock</div>
          <div className="col-span-2 text-center">Actions</div>
        </div>

        {/* Table Body */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {isLoading ? (
            <div className="text-center py-16 text-slate-400 font-medium text-sm">
              Loading inventory catalog...
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <Package className="w-12 h-12 mx-auto mb-2 opacity-40 text-slate-400" />
              <p className="font-semibold text-sm">No products found matching filters.</p>
              <p className="text-xs text-slate-400 mt-1">Try resetting your search query or category filter.</p>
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
                            WS: {formatMoney(p.wholesalePriceMinor)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                    {isOut && (
                      <span className="text-[10px] bg-red-100 text-red-700 px-1.5 py-0.2 rounded font-bold shrink-0">
                        OUT
                      </span>
                    )}
                    {!isOut && isLow && (
                      <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded font-bold shrink-0">
                        LOW
                      </span>
                    )}
                  </div>
                  <div className="col-span-2">
                    <span className="bg-slate-100 text-slate-700 text-[11px] font-semibold px-2 py-0.5 rounded-full border border-slate-200">
                      {p.categoryName || categories.find((c) => c.id === p.categoryId)?.name || 'General'}
                    </span>
                  </div>
                  <div className="col-span-1 text-right font-mono text-slate-600">
                    {formatMoney(p.costMinor)}
                  </div>
                  <div className="col-span-1 text-right font-mono font-bold text-slate-900">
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
                      title="Adjust Stock Quantity"
                    >
                      ± Adjust
                    </button>

                    {/* Stock Movements Ledger */}
                    <button
                      onClick={() => handleViewLedger(p)}
                      className="p-1 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded transition"
                      title="Stock Ledger History"
                    >
                      <History className="w-4 h-4" />
                    </button>

                    {/* Barcode Label Designer */}
                    <button
                      onClick={() => setBarcodeProduct(p)}
                      className="p-1 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded transition"
                      title="Print Barcode Label"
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
                      title="Edit Product"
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
            Showing <strong className="text-slate-900">{filteredProducts.length}</strong> of{' '}
            <strong className="text-slate-900">{products.length}</strong> catalog items
          </span>
          <div className="flex items-center gap-4">
            <span>
              Low Stock Items: <strong className="text-amber-700">{valuationMetrics.lowStockCount}</strong>
            </span>
            <span>
              Potential Gross Profit:{' '}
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
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-slate-300 dark:border-slate-700 flex flex-col max-h-[92vh]">
            {/* Modal Header */}
            <div className="bg-[#0f3b7d] px-6 py-4 text-white flex items-center justify-between shrink-0 shadow-md">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-blue-500/20 rounded-lg border border-blue-400/30">
                  <Package className="w-5 h-5 text-blue-200" />
                </div>
                <div>
                  <h3 className="text-base font-bold leading-tight">
                    {editingProduct.id ? `Edit Product: ${editingProduct.name}` : 'Create New Product'}
                  </h3>
                  <p className="text-[11px] text-blue-200/80">
                    {editingProduct.id ? 'Modify catalog item information, barcode, and pricing' : 'Add a new inventory item with barcode, pricing and initial stock'}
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
                      Product Photo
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
                    Shown in POS catalog grid & receipts
                  </p>
                </div>

                <div className="flex-1 space-y-3 w-full">
                  <div>
                    <label className="block text-xs font-black text-slate-800 dark:text-slate-200 mb-1">
                      Product Title / Item Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={editingProduct.name || ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                      placeholder="e.g. Super Basmati Rice 5kg or Pepsi 500ml"
                      className="w-full px-3.5 py-2 text-xs font-bold text-slate-900 dark:text-white bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none placeholder:text-slate-400 shadow-2xs"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-black text-slate-800 dark:text-slate-200">
                        Urdu / Alternate Title <span className="text-[10px] font-urdu text-slate-500">(اردو نام)</span>
                      </label>
                      <span className="text-[10px] text-slate-400 font-medium">Optional</span>
                    </div>
                    <input
                      type="text"
                      dir="auto"
                      value={editingProduct.nameAlt || ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, nameAlt: e.target.value })}
                      placeholder="e.g. زندہ برائلر مرغی یا بون لیس بریسٹ"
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
                      SKU Code
                    </label>
                    <button
                      type="button"
                      onClick={() => setEditingProduct({ ...editingProduct, sku: `SKU-${Date.now().toString().slice(-6)}` })}
                      className="text-[10px] text-blue-600 hover:text-blue-700 font-bold"
                    >
                      Generate New
                    </button>
                  </div>
                  <input
                    type="text"
                    value={editingProduct.sku || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, sku: e.target.value })}
                    placeholder="e.g. SKU-4342"
                    className="w-full px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none placeholder:text-slate-400 shadow-2xs"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-black text-slate-800 dark:text-slate-200">
                      Primary Barcode
                    </label>
                    <button
                      type="button"
                      onClick={() => setEditingProduct({ ...editingProduct, barcode: Math.floor(100000 + Math.random() * 900000).toString() })}
                      className="text-[10px] text-blue-600 hover:text-blue-700 font-bold"
                    >
                      Auto Barcode
                    </button>
                  </div>
                  <input
                    type="text"
                    value={editingProduct.barcode || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, barcode: e.target.value })}
                    placeholder="e.g. 9191 or 8964000123"
                    className="w-full px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none placeholder:text-slate-400 shadow-2xs"
                  />
                </div>
              </div>

              {/* Category, Current Stock & Reorder Level */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-black text-slate-800 dark:text-slate-200">
                      Category
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsCategoryModalOpen(true)}
                      className="text-[10px] text-blue-600 hover:text-blue-700 font-bold"
                    >
                      + Add New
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
                    {editingProduct.id ? 'Current Stock Qty' : 'Opening Stock Qty'}
                  </label>
                  <input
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
                    Reorder Alert Level
                  </label>
                  <input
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
                    Pricing & Profit Margins (PKR)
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
                          ⚠️ Selling below cost (Loss: PKR {Math.abs(profit).toFixed(2)})
                        </span>
                      );
                    }
                    return (
                      <span className="text-[11px] font-black text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-200">
                        Profit: PKR {profit.toFixed(2)} ({margin}% margin)
                      </span>
                    );
                  })()}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      Cost Price (PKR)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={toMajor(editingProduct.costMinor || 0)}
                      onChange={(e) => setEditingProduct({ ...editingProduct, costMinor: toMinor(Number(e.target.value)) })}
                      className="w-full px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-black text-blue-700 dark:text-blue-400 mb-1">
                      Retail Rate (PKR) *
                    </label>
                    <input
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
                      Wholesale (PKR)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={toMajor(editingProduct.wholesalePriceMinor || 0)}
                      onChange={(e) => setEditingProduct({ ...editingProduct, wholesalePriceMinor: toMinor(Number(e.target.value)) })}
                      placeholder="Wholesale"
                      className="w-full px-3 py-2 text-xs font-mono font-bold text-teal-700 dark:text-teal-300 bg-white dark:bg-slate-800 border border-teal-400 dark:border-teal-500 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-none shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      Min Price (PKR)
                    </label>
                    <input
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
                  Alternate / Secondary Barcodes
                </label>
                <div className="flex gap-2 mb-2">
                  <input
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
                    placeholder="Scan or enter alternate barcode, then press Enter..."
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
                    + Add Code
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
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-md shadow-blue-500/20 active:scale-95 transition disabled:opacity-50 flex items-center gap-2"
                >
                  {isSaving && <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                  {editingProduct.id ? 'Save Changes' : 'Create Product'}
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
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-300">
            <div className="bg-[#15803d] px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Boxes className="w-5 h-5" />
                <h3 className="text-base font-bold">Stock Adjustment</h3>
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
                  SKU: {adjustingProduct.sku} | Barcode: {adjustingProduct.barcode}
                </p>
                <div className="mt-2 bg-emerald-50 border border-emerald-200 p-2.5 rounded-lg flex items-center justify-between">
                  <span className="text-xs text-emerald-800 font-semibold">Current On-Hand:</span>
                  <span className="text-lg font-mono font-extrabold text-emerald-700">
                    {adjustingProduct.currentStock} Units
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Quantity Change (+ to Add, - to Deduct)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    value={adjustQty}
                    onChange={(e) => setAdjustQty(Number(e.target.value))}
                    className="flex-1 px-3 py-2 text-base font-mono font-extrabold border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    placeholder="e.g. 5 or -2"
                  />
                  <div className="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-2.5 rounded-lg border border-slate-200">
                    New Balance: <span className="text-slate-900 font-mono">{adjustingProduct.currentStock + adjustQty}</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Adjustment Reason</label>
                <select
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Stock take correction">Stock take correction / Audit</option>
                  <option value="Damaged or expired write-off">Damaged or expired write-off</option>
                  <option value="Supplier return">Supplier return</option>
                  <option value="Opening stock arrival">Opening stock arrival</option>
                  <option value="Customer return without invoice">Customer return without invoice</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  onClick={() => setAdjustingProduct(null)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold rounded-lg text-xs"
                >
                  Cancel
                </button>
                <button
                  onClick={handleStockAdjustment}
                  disabled={adjustQty === 0}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-lg text-xs shadow-sm transition"
                >
                  Confirm Adjustment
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
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-300">
            <div className="bg-[#0f3b7d] px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-blue-200" />
                <h3 className="text-base font-bold">Stock Movement Ledger</h3>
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
                  <p className="text-xs text-slate-500 font-mono">Barcode: {ledgerProduct.barcode}</p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-500">Current Stock:</span>
                  <div className="text-xl font-mono font-extrabold text-blue-700">
                    {ledgerProduct.currentStock} Units
                  </div>
                </div>
              </div>

              <div className="max-h-[300px] overflow-y-auto space-y-2">
                {stockMovements.length === 0 ? (
                  <p className="text-center py-8 text-slate-400 text-xs">No movement history recorded yet.</p>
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

                      <div className="text-right">
                        <div
                          className={`font-mono font-bold text-sm ${
                            m.qty > 0 ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {m.qty > 0 ? `+${m.qty}` : m.qty}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          Balance: {ledgerProduct.currentStock}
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
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden border border-slate-300 dark:border-slate-700">
            <div className="bg-[#0f3b7d] px-5 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-blue-200" />
                <h3 className="text-sm font-bold">Add New Category</h3>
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
                  Category Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="e.g. BEVERAGES, SNACKS, DAIRY"
                  className="w-full px-3 py-2 text-xs font-bold uppercase text-slate-900 dark:text-white bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none placeholder:text-slate-400 shadow-2xs"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-black text-slate-800 dark:text-slate-200 mb-1">
                  Tag Color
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
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-md shadow-blue-500/20 active:scale-95 transition"
                >
                  Create Category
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
    </div>
  );
};
