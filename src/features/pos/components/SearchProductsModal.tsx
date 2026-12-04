// src/features/pos/components/SearchProductsModal.tsx
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { X, Search, Plus, Package, Check, Tag } from 'lucide-react';
import { formatPosNumber, toMajor } from '../../../../shared/money';
import { ProductImage3D } from '../../../shared/ui/ProductImage3D';
import { usePosStore } from '../posStore';
import { useToast } from '../../../shared/ui/Toast';
import type { Product, Category } from '../../../../shared/types';

interface SearchProductsModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  categories: Category[];
}

export const SearchProductsModal: React.FC<SearchProductsModalProps> = ({
  isOpen,
  onClose,
  products,
  categories,
}) => {
  const { addItem, readMode } = usePosStore();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [selectedCatId, setSelectedCatId] = useState<number | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setSearch('');
      setSelectedCatId(null);
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (selectedCatId && p.categoryId !== selectedCatId) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          (p.barcode && p.barcode.toLowerCase().includes(q)) ||
          p.sku.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, selectedCatId, search]);

  const handleSelectProduct = (p: Product) => {
    if (readMode) {
      showToast('Read mode active: cannot add products', 'info');
      return;
    }
    addItem(p, 1);
    showToast(`Added: ${p.name}`, 'success');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.min(filteredProducts.length - 1, prev + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.max(0, prev - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredProducts[selectedIndex]) {
        handleSelectProduct(filteredProducts[selectedIndex]);
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 select-none">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full flex flex-col max-h-[85vh] overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-[#00695C] px-6 py-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Search className="w-5 h-5" />
            <div>
              <h3 className="text-base font-bold">Search Products Catalog (F3)</h3>
              <p className="text-[11px] text-teal-100">Use arrow keys and Enter to add items to invoice</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/20 rounded-full transition"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Category Filter Bar */}
        <div className="p-4 border-b border-slate-200 bg-slate-50 space-y-3 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setSelectedIndex(0);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Search by product name, barcode, or SKU..."
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white"
            />
          </div>

          {/* Category Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            <button
              onClick={() => setSelectedCatId(null)}
              className={`px-3 py-1 rounded-full font-bold whitespace-nowrap transition ${
                selectedCatId === null
                  ? 'bg-teal-700 text-white'
                  : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              All Categories
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCatId(selectedCatId === c.id ? null : c.id)}
                className={`px-3 py-1 rounded-full font-semibold whitespace-nowrap transition ${
                  selectedCatId === c.id
                    ? 'bg-teal-700 text-white'
                    : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-4 divide-y divide-slate-100">
          {filteredProducts.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <Package className="w-10 h-10 mx-auto text-slate-300 mb-2" />
              <p className="text-sm font-semibold">No products found</p>
              <p className="text-xs mt-1">Try a different search term or category filter.</p>
            </div>
          ) : (
            filteredProducts.map((p, idx) => {
              const isHighlighted = idx === selectedIndex;
              return (
                <div
                  key={p.id}
                  onClick={() => handleSelectProduct(p)}
                  className={`py-2.5 px-3 rounded-lg flex items-center justify-between cursor-pointer transition ${
                    isHighlighted ? 'bg-teal-50 border border-teal-300' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <ProductImage3D
                      src={p.imagePath || p.thumbPath || p.image}
                      alt={p.name}
                      size="sm"
                    />
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{p.name}</h4>
                      {p.nameAlt && (
                        <div lang="ur" dir="rtl" className="font-urdu text-xs text-teal-700">
                          {p.nameAlt}
                        </div>
                      )}
                      <div className="flex items-center gap-3 text-xs text-slate-500 mt-0.5">
                        <span className="font-mono">Code: {p.barcode || p.sku}</span>
                        <span>•</span>
                        <span>Stock: <strong className={p.currentStock <= 5 ? 'text-amber-600' : 'text-slate-700'}>{p.currentStock}</strong></span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-sm font-black text-slate-900 font-mono">
                        {toMajor(p.salePriceMinor)} PKR
                      </div>
                      <div className="text-[10px] text-slate-400 font-medium">Retail Price</div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectProduct(p);
                      }}
                      className="w-8 h-8 rounded-full bg-teal-600 hover:bg-teal-700 text-white flex items-center justify-center shadow-sm transition"
                      title="Add to invoice"
                    >
                      <Plus className="w-4 h-4 stroke-[3]" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <span>Found {filteredProducts.length} product(s)</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-200 rounded-lg transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
