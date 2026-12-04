// src/features/purchase/PurchaseScreen.tsx — Production-Grade Purchase Management
// PO → GRN → Purchase Invoice with batch/expiry, supplier payments, returns
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ProductImage3D } from '../../shared/ui/ProductImage3D';
import {
  Truck,
  Plus,
  Search,
  Package,
  X,
  Edit2,
  Trash2,
  DollarSign,
  Calendar,
  Building2,
  RefreshCw,
  Filter,
  ChevronDown,
  Check,
  AlertTriangle,
  Eye,
  CreditCard,
  FileText,
  Download,
  Printer,
  ArrowUpDown,
  Hash,
  CheckCircle2,
  Clock,
  BarChart3,
  Phone,
  MapPin,
} from 'lucide-react';
import { appApi } from '../../shared/api';
import { formatMoney, toMinor, toMajor } from '../../../shared/money';
import { useToast } from '../../shared/ui/Toast';
import { KpiCard } from '../../shared/ui/KpiCard';
import type { Product } from '../../../shared/types';

// ─── Types ──────────────────────────────────────────────────────────────────
interface PurchaseLine {
  productId: number;
  productName: string;
  qty: number;
  costMinor: number;
  salePriceMinor: number;
  batchNo: string;
  expiryDate: string;
  lineTotal: number;
}

interface PurchaseBill {
  id: number;
  purchaseNo: string;
  date: string;
  supplierId: number;
  supplierName: string;
  totalItems: number;
  grandTotalMinor: number;
  paidMinor: number;
  balanceMinor: number;
  status: string;
  invoiceRef: string;
  notes: string;
}

interface Supplier {
  id: number;
  name: string;
  company?: string;
  phone?: string;
  address?: string;
  ntn?: string;
  balanceMinor?: number;
}

// ─── SupplierFormModal ───────────────────────────────────────────────────────
interface SupplierFormProps {
  supplier?: Supplier | null;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
}
const SupplierFormModal: React.FC<SupplierFormProps> = ({ supplier, onClose, onSave }) => {
  const [form, setForm] = useState({
    name: supplier?.name || '',
    company: supplier?.company || '',
    phone: supplier?.phone || '',
    address: supplier?.address || '',
    ntn: supplier?.ntn || '',
  });
  const [saving, setSaving] = useState(false);
  const f = (k: string) => (v: string) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try { await onSave(form); onClose(); } finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden">
        <div className="bg-gradient-to-r from-blue-700 to-indigo-700 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5" />
            <h3 className="font-bold text-base">{supplier ? 'Edit Supplier' : 'Add New Supplier'}</h3>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-full transition"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Supplier / Contact Name *</label>
            <input required value={form.name} onChange={(e) => f('name')(e.target.value)}
              placeholder="e.g. Waqas Ahmad" className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Company / Firm Name</label>
            <input value={form.company} onChange={(e) => f('company')(e.target.value)}
              placeholder="e.g. Malakand Wholesale Distributors" className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Phone</label>
              <input value={form.phone} onChange={(e) => f('phone')(e.target.value)}
                placeholder="+92 300 0000000" className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">NTN / STRN</label>
              <input value={form.ntn} onChange={(e) => f('ntn')(e.target.value)}
                placeholder="NTN Number" className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Address / City</label>
            <input value={form.address} onChange={(e) => f('address')(e.target.value)}
              placeholder="City, District, Province" className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-bold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 transition">Cancel</button>
            <button type="submit" disabled={saving} className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition disabled:opacity-50">
              {saving ? 'Saving...' : supplier ? 'Update Supplier' : 'Save Supplier'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── NewPurchaseModal ────────────────────────────────────────────────────────
interface NewPurchaseModalProps {
  suppliers: Supplier[];
  products: Product[];
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
}
const NewPurchaseModal: React.FC<NewPurchaseModalProps> = ({ suppliers, products, onClose, onSave }) => {
  const [supplierId, setSupplierId] = useState<number>(suppliers[0]?.id || 0);
  const [invoiceRef, setInvoiceRef] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().substring(0, 10));
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<PurchaseLine[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [paymentMode, setPaymentMode] = useState<'full' | 'partial' | 'credit'>('full');

  const filteredProducts = useMemo(() =>
    products.filter(p =>
      p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
      (p.sku && p.sku.toLowerCase().includes(productSearch.toLowerCase()))
    ).slice(0, 20),
    [products, productSearch]
  );

  const addLine = (prod: Product) => {
    if (lines.find(l => l.productId === prod.id)) {
      setLines(prev => prev.map(l => l.productId === prod.id ? { ...l, qty: l.qty + 1, lineTotal: (l.qty + 1) * l.costMinor } : l));
    } else {
      const cost = prod.costMinor || toMinor(100);
      setLines(prev => [...prev, {
        productId: prod.id,
        productName: prod.name,
        qty: 1,
        costMinor: cost,
        salePriceMinor: prod.salePriceMinor || toMinor(150),
        batchNo: '',
        expiryDate: '',
        lineTotal: cost,
      }]);
    }
    setProductSearch('');
  };

  const updateLine = (idx: number, key: keyof PurchaseLine, val: any) => {
    setLines(prev => prev.map((l, i) => {
      if (i !== idx) return l;
      const updated = { ...l, [key]: val };
      updated.lineTotal = updated.qty * updated.costMinor;
      return updated;
    }));
  };

  const removeLine = (idx: number) => setLines(prev => prev.filter((_, i) => i !== idx));

  const grandTotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const paidAmount = paymentMode === 'credit' ? 0 : paymentMode === 'full' ? grandTotal : Math.floor(grandTotal / 2);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lines.length === 0) return;
    setSaving(true);
    try {
      const supplier = suppliers.find(s => s.id === supplierId);
      await onSave({
        supplierId,
        supplierName: supplier?.name || 'General Supplier',
        invoiceRef,
        purchaseDate,
        notes,
        items: lines,
        totalItems: lines.length,
        grandTotalMinor: grandTotal,
        paidMinor: paymentMode === 'full' ? grandTotal : paymentMode === 'partial' ? paidAmount : 0,
        balanceMinor: paymentMode === 'full' ? 0 : paymentMode === 'partial' ? grandTotal - paidAmount : grandTotal,
      });
      onClose();
    } catch (err: any) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-800 to-blue-900 px-6 py-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Truck className="w-5 h-5" />
            <div>
              <h3 className="font-extrabold text-base">New Purchase Bill / GRN</h3>
              <p className="text-[11px] text-slate-300">Record stock arrival and update inventory</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-white/20 rounded-full transition"><X className="w-5 h-5" /></button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          {/* Top fields */}
          <div className="p-5 border-b border-slate-200 shrink-0 grid grid-cols-4 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Supplier *</label>
              <select value={supplierId} onChange={e => setSupplierId(Number(e.target.value))}
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white font-semibold focus:ring-2 focus:ring-blue-500 outline-none">
                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name} {s.company ? `(${s.company})` : ''}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Supplier Invoice Ref</label>
              <input value={invoiceRef} onChange={e => setInvoiceRef(e.target.value)} placeholder="INV-2024-001"
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Date</label>
              <input type="date" value={purchaseDate} onChange={e => setPurchaseDate(e.target.value)}
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Payment Mode</label>
              <div className="flex rounded-lg border border-slate-300 overflow-hidden text-[11px] font-bold">
                {(['full', 'partial', 'credit'] as const).map(m => (
                  <button key={m} type="button" onClick={() => setPaymentMode(m)}
                    className={`flex-1 py-2 capitalize transition ${paymentMode === m ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}>
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Product search + lines */}
          <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-3">
            {/* Product search */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                value={productSearch}
                onChange={e => setProductSearch(e.target.value)}
                placeholder="Search products by name or SKU to add..."
                className="w-full pl-9 pr-4 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 outline-none"
              />
              {productSearch && (
                <div className="absolute top-full left-0 right-0 z-20 bg-white border border-slate-200 rounded-lg shadow-xl mt-1 max-h-48 overflow-y-auto">
                  {filteredProducts.length === 0 ? (
                    <div className="p-3 text-xs text-slate-400 text-center">No products found</div>
                  ) : (
                    filteredProducts.map(p => (
                      <button key={p.id} type="button" onClick={() => addLine(p)}
                        className="group w-full px-3 py-2 text-xs text-left hover:bg-blue-50 flex items-center justify-between border-b border-slate-100 last:border-0 gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ProductImage3D src={p.imagePath || p.thumbPath || p.image} alt={p.name} size="xs" />
                          <div className="min-w-0">
                            <span className="font-bold text-slate-900">{p.name}</span>
                            <span className="ml-2 text-slate-400 font-mono text-[10px]">{p.sku}</span>
                            {p.nameAlt && (
                              <div lang="ur" dir="rtl" className="font-urdu text-[11px] text-teal-700">
                                {p.nameAlt}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="text-slate-500 text-[11px]">
                          Stock: <span className="font-mono font-bold">{p.currentStock || 0}</span>
                          <span className="ml-2">Cost: <span className="font-mono font-bold text-blue-700">{formatMoney(p.costMinor || 0)}</span></span>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Lines table */}
            {lines.length > 0 ? (
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-[#DCE3F7] grid grid-cols-12 px-3 py-2 text-[10px] font-bold text-slate-700 uppercase tracking-wider">
                  <div className="col-span-3">Product</div>
                  <div className="col-span-1 text-center">Qty</div>
                  <div className="col-span-2 text-right">Cost/Unit</div>
                  <div className="col-span-2 text-center">Batch No</div>
                  <div className="col-span-2 text-center">Expiry</div>
                  <div className="col-span-1 text-right">Total</div>
                  <div className="col-span-1 text-center">Del</div>
                </div>
                <div className="divide-y divide-slate-100">
                  {lines.map((line, idx) => (
                    <div key={idx} className="grid grid-cols-12 px-3 py-2 items-center text-xs bg-white hover:bg-slate-50 transition">
                      <div className="col-span-3 font-semibold text-slate-900 truncate pr-2">{line.productName}</div>
                      <div className="col-span-1">
                        <input type="number" min="1" value={line.qty}
                          onChange={e => updateLine(idx, 'qty', Math.max(1, Number(e.target.value)))}
                          className="w-full px-1.5 py-1 text-xs font-mono font-bold border border-slate-300 rounded text-center focus:ring-1 focus:ring-blue-400 outline-none" />
                      </div>
                      <div className="col-span-2">
                        <input type="number" step="0.01" value={toMajor(line.costMinor)}
                          onChange={e => updateLine(idx, 'costMinor', toMinor(Number(e.target.value)))}
                          className="w-full px-1.5 py-1 text-xs font-mono border border-slate-300 rounded text-right focus:ring-1 focus:ring-blue-400 outline-none" />
                      </div>
                      <div className="col-span-2">
                        <input value={line.batchNo} onChange={e => updateLine(idx, 'batchNo', e.target.value)}
                          placeholder="Batch #" className="w-full px-1.5 py-1 text-xs font-mono border border-slate-300 rounded focus:ring-1 focus:ring-blue-400 outline-none" />
                      </div>
                      <div className="col-span-2">
                        <input type="date" value={line.expiryDate} onChange={e => updateLine(idx, 'expiryDate', e.target.value)}
                          className="w-full px-1.5 py-1 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-blue-400 outline-none" />
                      </div>
                      <div className="col-span-1 text-right font-mono font-bold text-slate-900 text-[11px]">
                        {formatMoney(line.lineTotal)}
                      </div>
                      <div className="col-span-1 flex justify-center">
                        <button type="button" onClick={() => removeLine(idx)}
                          className="p-1 text-red-500 hover:bg-red-50 rounded transition">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="border-2 border-dashed border-slate-200 rounded-xl p-12 text-center">
                <Package className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <p className="text-sm font-bold text-slate-500">No products added yet</p>
                <p className="text-xs text-slate-400 mt-1">Search for products above to add them to this purchase bill</p>
              </div>
            )}

            {/* Notes */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Notes / Remarks</label>
              <input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Optional notes..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
          </div>

          {/* Footer with totals */}
          <div className="border-t border-slate-200 px-5 py-4 bg-slate-50 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-6 text-xs">
              <div>
                <span className="text-slate-500 font-semibold">Items: </span>
                <span className="font-mono font-bold text-slate-900">{lines.length}</span>
              </div>
              <div>
                <span className="text-slate-500 font-semibold">Grand Total: </span>
                <span className="font-mono font-extrabold text-blue-900 text-sm">{formatMoney(grandTotal)} PKR</span>
              </div>
              <div>
                <span className="text-slate-500 font-semibold">Paying Now: </span>
                <span className="font-mono font-extrabold text-emerald-700">{formatMoney(paidAmount)} PKR</span>
              </div>
              {paymentMode !== 'full' && (
                <div>
                  <span className="text-slate-500 font-semibold">Balance: </span>
                  <span className="font-mono font-extrabold text-rose-600">{formatMoney(grandTotal - paidAmount)} PKR</span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={onClose}
                className="px-4 py-2 text-xs font-bold text-slate-700 border border-slate-300 rounded-lg hover:bg-white transition">Cancel</button>
              <button type="submit" disabled={saving || lines.length === 0}
                className="px-6 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg shadow-sm transition flex items-center gap-1.5">
                <Check className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save & Update Stock'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── PurchaseDetailModal ─────────────────────────────────────────────────────
interface PurchaseDetailProps {
  purchase: PurchaseBill;
  onClose: () => void;
}
const PurchaseDetailModal: React.FC<PurchaseDetailProps> = ({ purchase, onClose }) => (
  <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden">
      <div className="bg-gradient-to-r from-slate-800 to-slate-700 px-6 py-4 text-white flex items-center justify-between">
        <div>
          <div className="font-extrabold text-base">Purchase #{purchase.purchaseNo}</div>
          <div className="text-[11px] text-slate-300">{new Date(purchase.date).toLocaleDateString('en-GB', { dateStyle: 'full' })}</div>
        </div>
        <button onClick={onClose} className="p-1.5 hover:bg-white/20 rounded-full transition"><X className="w-5 h-5" /></button>
      </div>
      <div className="p-5 space-y-4">
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="p-3 bg-slate-50 rounded-lg">
            <div className="text-slate-500 font-semibold mb-1">Supplier</div>
            <div className="font-bold text-slate-900">{purchase.supplierName}</div>
          </div>
          <div className="p-3 bg-slate-50 rounded-lg">
            <div className="text-slate-500 font-semibold mb-1">Invoice Reference</div>
            <div className="font-mono font-bold text-slate-900">{purchase.invoiceRef || '—'}</div>
          </div>
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
            <div className="text-emerald-700 font-semibold mb-1">Grand Total</div>
            <div className="font-mono font-extrabold text-emerald-900 text-base">{formatMoney(purchase.grandTotalMinor)} PKR</div>
          </div>
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="text-blue-700 font-semibold mb-1">Amount Paid</div>
            <div className="font-mono font-extrabold text-blue-900 text-base">{formatMoney(purchase.paidMinor)} PKR</div>
          </div>
        </div>
        {(purchase.balanceMinor || 0) > 0 && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-center justify-between text-xs">
            <span className="font-bold text-rose-800">Balance Due to Supplier:</span>
            <span className="font-mono font-extrabold text-rose-800 text-sm">{formatMoney(purchase.balanceMinor)} PKR</span>
          </div>
        )}
        {purchase.notes && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
            <span className="font-bold">Notes: </span>{purchase.notes}
          </div>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-4 py-2 text-xs font-bold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 transition">Close</button>
          <button className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-slate-700 hover:bg-slate-800 rounded-lg transition">
            <Printer className="w-3.5 h-3.5" /> Print GRN
          </button>
        </div>
      </div>
    </div>
  </div>
);

// ─── Main Component ─────────────────────────────────────────────────────────
export const PurchaseScreen: React.FC = () => {
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'purchases' | 'suppliers' | 'analytics'>('purchases');
  const [purchases, setPurchases] = useState<PurchaseBill[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [isNewPurchaseOpen, setIsNewPurchaseOpen] = useState(false);
  const [isSupplierFormOpen, setIsSupplierFormOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [viewingPurchase, setViewingPurchase] = useState<PurchaseBill | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [supplierFilter, setSupplierFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [purRes, supRes, prodRes] = await Promise.all([
        appApi.purchases.getAll(),
        appApi.suppliers.getAll(),
        appApi.products.getAll(),
      ]);
      if (purRes.ok && purRes.data) setPurchases(purRes.data as PurchaseBill[]);
      if (supRes.ok && supRes.data) setSuppliers(supRes.data as Supplier[]);
      if (prodRes.ok && prodRes.data) setProducts(prodRes.data as Product[]);
    } catch {
      showToast('Error loading purchase data', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { loadData(); }, [loadData]);

  const filteredPurchases = useMemo(() => purchases.filter(p => {
    const matchSearch = !searchQuery || p.purchaseNo?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.supplierName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.invoiceRef?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = statusFilter === 'ALL' || p.status === statusFilter;
    const matchSupplier = supplierFilter === 'ALL' || String(p.supplierId) === supplierFilter;
    return matchSearch && matchStatus && matchSupplier;
  }), [purchases, searchQuery, statusFilter, supplierFilter]);

  const filteredSuppliers = useMemo(() => suppliers.filter(s =>
    !searchQuery || s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (s.company && s.company.toLowerCase().includes(searchQuery.toLowerCase()))
  ), [suppliers, searchQuery]);

  const handleCreatePurchase = async (data: any) => {
    const res = await appApi.purchases.create(data);
    if (res.ok) {
      showToast('Purchase bill recorded & stock updated!', 'success');
      loadData();
    } else throw new Error(res.error || 'Failed to create purchase');
  };

  const handleSaveSupplier = async (data: any) => {
    if (editingSupplier) {
      const res = await appApi.suppliers.update?.(editingSupplier.id, data);
      if (res?.ok) { showToast('Supplier updated', 'success'); loadData(); }
      else throw new Error('Update failed');
    } else {
      const res = await appApi.suppliers.create(data);
      if (res.ok) { showToast('Supplier added', 'success'); loadData(); }
      else throw new Error(res.error || 'Failed to add supplier');
    }
  };

  // Analytics
  const totalPurchasesMinor = purchases.reduce((s, p) => s + (p.grandTotalMinor || 0), 0);
  const totalPaidMinor = purchases.reduce((s, p) => s + (p.paidMinor || 0), 0);
  const totalBalanceMinor = purchases.reduce((s, p) => s + (p.balanceMinor || 0), 0);
  const thisMonthPurchases = purchases.filter(p => {
    const d = new Date(p.date);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });

  const statusColor = (s: string) => {
    if (s === 'received' || s === 'paid') return 'bg-emerald-100 text-emerald-800';
    if (s === 'partial') return 'bg-amber-100 text-amber-800';
    if (s === 'pending') return 'bg-blue-100 text-blue-800';
    return 'bg-slate-100 text-slate-700';
  };

  const tabs = [
    { id: 'purchases', label: 'Purchase Bills', icon: FileText, badge: purchases.length },
    { id: 'suppliers', label: 'Suppliers', icon: Building2, badge: suppliers.length },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  ];

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-3 gap-3 bg-[#F3F6FB]">
      {/* ═══ TOP BANNER ═════════════════════════════════════════════════════════ */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-blue-700 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold text-slate-900 tracking-tight">Purchase Management</h2>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">GRN System</span>
            </div>
            <p className="text-xs text-slate-500">PO → Goods Received → Stock Updated → Ledger Posted</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => { setEditingSupplier(null); setIsSupplierFormOpen(true); }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-bold rounded-lg transition">
            <Building2 className="w-3.5 h-3.5" /> Add Supplier
          </button>
          <button onClick={() => setIsNewPurchaseOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm transition">
            <Plus className="w-4 h-4" /> New Purchase Bill
          </button>
        </div>
      </div>

      {/* ═══ STATS ROW ══════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-4 gap-3 shrink-0">
        <KpiCard
          variant="blue"
          title="Total Purchased"
          value={formatMoney(totalPurchasesMinor)}
          unit="PKR"
          icon={<Package className="w-5 h-5" />}
          subtitle={`${purchases.length} purchase bills`}
        />
        <KpiCard
          variant="emerald"
          title="Total Paid"
          value={formatMoney(totalPaidMinor)}
          unit="PKR"
          icon={<CheckCircle2 className="w-5 h-5" />}
          subtitle="Amount disbursed to suppliers"
        />
        <KpiCard
          variant="rose"
          title="Payable Balance"
          value={formatMoney(totalBalanceMinor)}
          unit="PKR"
          icon={<Clock className="w-5 h-5" />}
          subtitle="Outstanding due to suppliers"
          badge={totalBalanceMinor > 0 ? { text: 'Due', variant: 'danger' } : { text: 'Settled', variant: 'success' }}
        />
        <KpiCard
          variant="amber"
          title="This Month"
          value={formatMoney(thisMonthPurchases.reduce((s, p) => s + (p.grandTotalMinor || 0), 0))}
          unit="PKR"
          icon={<Calendar className="w-5 h-5" />}
          subtitle={`${thisMonthPurchases.length} purchases this month`}
        />
      </div>

      {/* ═══ TABS + FILTERS ═════════════════════════════════════════════════════ */}
      <div className="bg-white px-3 py-1 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between shrink-0">
        <div className="flex space-x-0.5">
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => { setActiveTab(tab.id as any); setSearchQuery(''); }}
              className={`py-2.5 px-3 border-b-2 flex items-center gap-1.5 text-xs font-bold transition whitespace-nowrap ${activeTab === tab.id ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-900'}`}>
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
              {tab.badge !== undefined && (
                <span className={`text-[10px] px-1.5 rounded-full font-mono ${activeTab === tab.id ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-600'}`}>{tab.badge}</span>
              )}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-slate-400" />
            <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              placeholder={activeTab === 'purchases' ? 'Search bills...' : 'Search suppliers...'}
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 outline-none w-48" />
          </div>
          {activeTab === 'purchases' && (
            <>
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                className="px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-semibold focus:ring-1 focus:ring-blue-400 outline-none">
                <option value="ALL">All Status</option>
                <option value="received">Received</option>
                <option value="partial">Partial</option>
                <option value="pending">Pending</option>
              </select>
              <select value={supplierFilter} onChange={e => setSupplierFilter(e.target.value)}
                className="px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-semibold focus:ring-1 focus:ring-blue-400 outline-none">
                <option value="ALL">All Suppliers</option>
                {suppliers.map(s => <option key={s.id} value={String(s.id)}>{s.name}</option>)}
              </select>
            </>
          )}
          <button onClick={loadData} className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-50 transition" title="Refresh">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 1: PURCHASE BILLS                                                 */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'purchases' && (
        <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-0">
          {/* Table header */}
          <div className="bg-[#DCE3F7] border-b border-slate-300 grid grid-cols-12 px-4 py-2 text-[11px] font-bold text-slate-800 tracking-wider uppercase shrink-0">
            <div className="col-span-2">Purchase #</div>
            <div className="col-span-1">Date</div>
            <div className="col-span-3">Supplier</div>
            <div className="col-span-1 text-center">Items</div>
            <div className="col-span-2 text-right">Grand Total</div>
            <div className="col-span-1 text-right">Balance</div>
            <div className="col-span-1 text-center">Status</div>
            <div className="col-span-1 text-center">View</div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 min-h-0">
            {loading ? (
              <div className="p-8 text-center">
                <div className="w-7 h-7 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                <p className="text-xs text-slate-400">Loading purchases...</p>
              </div>
            ) : filteredPurchases.length === 0 ? (
              <div className="p-12 text-center">
                <Truck className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                <p className="font-bold text-slate-600 text-sm">No purchase bills found</p>
                <p className="text-xs text-slate-400 mt-1">Create your first purchase bill to get started</p>
              </div>
            ) : (
              filteredPurchases.map(p => (
                <div key={p.id} className="grid grid-cols-12 px-4 py-3 items-center text-xs font-medium hover:bg-slate-50/80 transition">
                  <div className="col-span-2 font-mono font-bold text-blue-900">{p.purchaseNo}</div>
                  <div className="col-span-1 font-mono text-[11px] text-slate-500">{new Date(p.date).toLocaleDateString('en-GB')}</div>
                  <div className="col-span-3">
                    <div className="font-bold text-slate-900 truncate">{p.supplierName}</div>
                    {p.invoiceRef && <div className="text-[10px] text-slate-400 font-mono">Ref: {p.invoiceRef}</div>}
                  </div>
                  <div className="col-span-1 text-center font-mono font-bold text-slate-700">{p.totalItems || 0}</div>
                  <div className="col-span-2 text-right font-mono font-extrabold text-slate-900">{formatMoney(p.grandTotalMinor)} PKR</div>
                  <div className="col-span-1 text-right font-mono font-bold text-rose-600">{(p.balanceMinor || 0) > 0 ? `${formatMoney(p.balanceMinor)} PKR` : '—'}</div>
                  <div className="col-span-1 text-center">
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${statusColor(p.status)}`}>{p.status || 'received'}</span>
                  </div>
                  <div className="col-span-1 flex justify-center">
                    <button onClick={() => setViewingPurchase(p)}
                      className="p-1.5 text-slate-400 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition" title="View Details">
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {filteredPurchases.length > 0 && (
            <div className="px-4 py-2 border-t border-slate-100 bg-slate-50 shrink-0 flex justify-between items-center text-[11px] text-slate-500 font-medium">
              <span>Showing {filteredPurchases.length} of {purchases.length} bills</span>
              <span className="font-mono font-bold text-blue-900">Total: {formatMoney(filteredPurchases.reduce((s, p) => s + p.grandTotalMinor, 0))} PKR</span>
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 2: SUPPLIERS                                                      */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'suppliers' && (
        <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-0">
          <div className="bg-[#DCE3F7] border-b border-slate-300 grid grid-cols-12 px-4 py-2 text-[11px] font-bold text-slate-800 tracking-wider uppercase shrink-0">
            <div className="col-span-3">Supplier Name</div>
            <div className="col-span-3">Company / Firm</div>
            <div className="col-span-2">Phone</div>
            <div className="col-span-2">City / Address</div>
            <div className="col-span-1 text-right">Payable</div>
            <div className="col-span-1 text-center">Actions</div>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 min-h-0">
            {filteredSuppliers.length === 0 ? (
              <div className="p-12 text-center">
                <Building2 className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                <p className="font-bold text-slate-600 text-sm">No suppliers found</p>
              </div>
            ) : (
              filteredSuppliers.map(s => (
                <div key={s.id} className="grid grid-cols-12 px-4 py-3 items-center text-xs font-medium hover:bg-slate-50/80 transition">
                  <div className="col-span-3">
                    <div className="font-extrabold text-slate-900">{s.name}</div>
                    {s.ntn && <div className="text-[10px] font-mono text-slate-400">NTN: {s.ntn}</div>}
                  </div>
                  <div className="col-span-3 text-slate-600 font-semibold">{s.company || '—'}</div>
                  <div className="col-span-2 font-mono text-slate-700 flex items-center gap-1">
                    {s.phone && <><Phone className="w-3 h-3 text-slate-400" />{s.phone}</>}
                    {!s.phone && '—'}
                  </div>
                  <div className="col-span-2 text-slate-500 truncate flex items-center gap-1">
                    {s.address && <><MapPin className="w-3 h-3 text-slate-400 shrink-0" />{s.address}</>}
                    {!s.address && '—'}
                  </div>
                  <div className="col-span-1 text-right font-mono font-extrabold">
                    <span className={(s.balanceMinor || 0) > 0 ? 'text-rose-600' : 'text-slate-400'}>
                      {(s.balanceMinor || 0) > 0 ? `${formatMoney(s.balanceMinor || 0)}` : 'Nil'}
                    </span>
                  </div>
                  <div className="col-span-1 flex justify-center gap-1">
                    <button onClick={() => { setEditingSupplier(s); setIsSupplierFormOpen(true); }}
                      className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg transition" title="Edit">
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
          {filteredSuppliers.length > 0 && (
            <div className="px-4 py-2 border-t border-slate-100 bg-slate-50 shrink-0 flex justify-between items-center text-[11px] text-slate-500 font-medium">
              <span>{filteredSuppliers.length} suppliers</span>
              <span className="text-rose-600 font-bold">Total Payable: {formatMoney(suppliers.reduce((s, sup) => s + (sup.balanceMinor || 0), 0))} PKR</span>
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 3: ANALYTICS                                                      */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'analytics' && (
        <div className="flex-1 overflow-y-auto min-h-0 space-y-4">
          {/* Top Suppliers by Purchase Volume */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h3 className="text-sm font-extrabold text-slate-800 mb-4 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-blue-600" /> Top Suppliers by Purchase Volume
            </h3>
            <div className="space-y-3">
              {suppliers.map(s => {
                const supplierPurchases = purchases.filter(p => p.supplierId === s.id);
                const total = supplierPurchases.reduce((acc, p) => acc + (p.grandTotalMinor || 0), 0);
                const maxTotal = Math.max(...suppliers.map(sup => {
                  const sp = purchases.filter(p => p.supplierId === sup.id);
                  return sp.reduce((a, p) => a + (p.grandTotalMinor || 0), 0);
                }));
                if (total === 0) return null;
                return (
                  <div key={s.id} className="flex items-center gap-3">
                    <div className="w-28 text-xs font-bold text-slate-700 truncate shrink-0">{s.name}</div>
                    <div className="flex-1 bg-slate-100 rounded-full h-5 overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full transition-all duration-500 flex items-center pl-2"
                        style={{ width: `${Math.max(5, (total / maxTotal) * 100)}%` }}>
                        <span className="text-[9px] text-white font-bold truncate">{formatMoney(total)}</span>
                      </div>
                    </div>
                    <div className="text-xs font-mono font-bold text-slate-700 w-28 text-right shrink-0">{formatMoney(total)} PKR</div>
                  </div>
                );
              }).filter(Boolean)}
              {purchases.length === 0 && <p className="text-xs text-slate-400 text-center py-6">No purchase data yet</p>}
            </div>
          </div>

          {/* Monthly Summary */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h3 className="text-sm font-extrabold text-slate-800 mb-4 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600" /> Purchase Summary by Status
            </h3>
            <div className="grid grid-cols-3 gap-4">
              {(['received', 'partial', 'pending'] as const).map(status => {
                const statusBills = purchases.filter(p => (p.status || 'received') === status);
                const statusTotal = statusBills.reduce((s, p) => s + (p.grandTotalMinor || 0), 0);
                const colors = { received: 'emerald', partial: 'amber', pending: 'blue' };
                const c = colors[status];
                return (
                  <div key={status} className={`p-4 bg-${c}-50 border border-${c}-200 rounded-xl`}>
                    <div className={`text-[10px] font-bold uppercase text-${c}-700 mb-1`}>{status}</div>
                    <div className={`text-xl font-extrabold font-mono text-${c}-900`}>{statusBills.length}</div>
                    <div className={`text-xs font-semibold text-${c}-700 mt-1`}>{formatMoney(statusTotal)} PKR</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ═══ MODALS ══════════════════════════════════════════════════════════ */}
      {isNewPurchaseOpen && (
        <NewPurchaseModal
          suppliers={suppliers}
          products={products}
          onClose={() => setIsNewPurchaseOpen(false)}
          onSave={handleCreatePurchase}
        />
      )}
      {isSupplierFormOpen && (
        <SupplierFormModal
          supplier={editingSupplier}
          onClose={() => { setIsSupplierFormOpen(false); setEditingSupplier(null); }}
          onSave={handleSaveSupplier}
        />
      )}
      {viewingPurchase && (
        <PurchaseDetailModal purchase={viewingPurchase} onClose={() => setViewingPurchase(null)} />
      )}
    </div>
  );
};
