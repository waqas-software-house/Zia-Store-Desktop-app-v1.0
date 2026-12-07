import { IPC_CHANNELS, DEFAULT_SETTINGS } from '../../shared/constants';
import type {
  Product,
  Category,
  Customer,
  Invoice,
  InvoiceItem,
  PaymentDetails,
  HeldInvoice,
  IpcResult,
  PriceRateHistoryEntry,
} from '../../shared/types';
import { toMinor } from '../../shared/money';

// Initial seed products matching Malakand store screenshot & PRD v2 (30 products across 15 categories)
const DEFAULT_PRODUCTS: Product[] = [
  { id: 1, sku: 'WST-009', barcode: '0401', name: 'WESTERN 9', nameAlt: 'ویسٹرن ۹', categoryId: 11, categoryName: 'LADIES PENT', costMinor: toMinor(2400), salePriceMinor: toMinor(3099), minPriceMinor: toMinor(2800), taxRatePercent: 0, trackStock: true, currentStock: 50, reorderLevel: 5, isActive: true },
  { id: 2, sku: 'WST-010', barcode: '0402', name: 'WESTERN 10', nameAlt: 'ویسٹرن ۱۰', categoryId: 11, categoryName: 'LADIES PENT', costMinor: toMinor(1800), salePriceMinor: toMinor(2399), minPriceMinor: toMinor(2100), taxRatePercent: 0, trackStock: true, currentStock: 45, reorderLevel: 5, isActive: true },
  { id: 3, sku: 'WST-008', barcode: '0403', name: 'WESTERN 8', nameAlt: 'ویسٹرن ۸', categoryId: 11, categoryName: 'LADIES PENT', costMinor: toMinor(1400), salePriceMinor: toMinor(1799), minPriceMinor: toMinor(1600), taxRatePercent: 0, trackStock: true, currentStock: 60, reorderLevel: 5, isActive: true },
  { id: 4, sku: 'WST-007', barcode: '0404', name: 'WESTERN 7', nameAlt: 'ویسٹرن ۷', categoryId: 11, categoryName: 'LADIES PENT', costMinor: toMinor(2000), salePriceMinor: toMinor(2599), minPriceMinor: toMinor(2300), taxRatePercent: 0, trackStock: true, currentStock: 40, reorderLevel: 5, isActive: true },
  { id: 5, sku: 'WST-005', barcode: '0405', name: 'WESTERN 5', nameAlt: 'ویسٹرن ۵', categoryId: 7, categoryName: 'JUCKETS', costMinor: toMinor(3000), salePriceMinor: toMinor(3999), minPriceMinor: toMinor(3600), taxRatePercent: 0, trackStock: true, currentStock: 35, reorderLevel: 5, isActive: true },
  { id: 6, sku: 'WST-004', barcode: '0406', name: 'WESTERN 4', nameAlt: 'ویسٹرن ۴', categoryId: 7, categoryName: 'JUCKETS', costMinor: toMinor(2200), salePriceMinor: toMinor(2899), minPriceMinor: toMinor(2600), taxRatePercent: 0, trackStock: true, currentStock: 30, reorderLevel: 5, isActive: true },
  { id: 7, sku: 'WST-003', barcode: '0407', name: 'WESTERN 3', nameAlt: 'ویسٹرن ۳', categoryId: 7, categoryName: 'JUCKETS', costMinor: toMinor(2900), salePriceMinor: toMinor(3899), minPriceMinor: toMinor(3500), taxRatePercent: 0, trackStock: true, currentStock: 25, reorderLevel: 5, isActive: true },
  { id: 8, sku: 'WST-002', barcode: '0408', name: 'WESTERN 2', nameAlt: 'ویسٹرن ۲', categoryId: 12, categoryName: 'URBAN', costMinor: toMinor(2100), salePriceMinor: toMinor(2799), minPriceMinor: toMinor(2500), taxRatePercent: 0, trackStock: true, currentStock: 30, reorderLevel: 5, isActive: true },
  { id: 9, sku: 'WST-001', barcode: '0409', name: 'WESTERN 1', nameAlt: 'ویسٹرن ۱', categoryId: 12, categoryName: 'URBAN', costMinor: toMinor(1900), salePriceMinor: toMinor(2499), minPriceMinor: toMinor(2200), taxRatePercent: 0, trackStock: true, currentStock: 28, reorderLevel: 5, isActive: true },
  { id: 10, sku: 'DRK-001', barcode: '1001', name: 'Pepsi 500ml', nameAlt: 'پیپسی ۵۰۰ ملی', categoryId: 1, categoryName: 'Soft Drink', costMinor: toMinor(80), salePriceMinor: toMinor(100), minPriceMinor: toMinor(90), taxRatePercent: 0, trackStock: true, currentStock: 120, reorderLevel: 10, isActive: true },
  { id: 11, sku: 'DRK-002', barcode: '1002', name: 'Coca Cola 1.5L', nameAlt: 'کوکا کولا ۱.۵ لیٹر', categoryId: 1, categoryName: 'Soft Drink', costMinor: toMinor(160), salePriceMinor: toMinor(200), minPriceMinor: toMinor(180), taxRatePercent: 0, trackStock: true, currentStock: 85, reorderLevel: 10, isActive: true },
  { id: 12, sku: 'DRK-003', barcode: '1003', name: 'Mountain Dew 500ml', nameAlt: 'ماؤنٹین ڈیو ۵۰۰ ملی', categoryId: 1, categoryName: 'Soft Drink', costMinor: toMinor(80), salePriceMinor: toMinor(100), minPriceMinor: toMinor(90), taxRatePercent: 0, trackStock: true, currentStock: 90, reorderLevel: 10, isActive: true },
  { id: 13, sku: 'DRK-004', barcode: '1004', name: 'Sprite 500ml', nameAlt: 'سپرائٹ ۵۰۰ ملی', categoryId: 1, categoryName: 'Soft Drink', costMinor: toMinor(80), salePriceMinor: toMinor(100), minPriceMinor: toMinor(90), taxRatePercent: 0, trackStock: true, currentStock: 110, reorderLevel: 10, isActive: true },
  { id: 14, sku: 'DRK-005', barcode: '1005', name: '7Up 1.5L', nameAlt: 'سیون اپ ۱.۵ لیٹر', categoryId: 1, categoryName: 'Soft Drink', costMinor: toMinor(160), salePriceMinor: toMinor(200), minPriceMinor: toMinor(180), taxRatePercent: 0, trackStock: true, currentStock: 70, reorderLevel: 10, isActive: true },
  { id: 15, sku: 'JUC-001', barcode: '2001', name: 'Mango Juice 1L', nameAlt: 'مینگو جوس ۱ لیٹر', categoryId: 2, categoryName: 'Juice', costMinor: toMinor(280), salePriceMinor: toMinor(350), minPriceMinor: toMinor(320), taxRatePercent: 0, trackStock: true, currentStock: 50, reorderLevel: 8, isActive: true },
  { id: 16, sku: 'JUC-002', barcode: '2002', name: 'Apple Juice 200ml', nameAlt: 'سیب جوس ۲۰۰ ملی', categoryId: 2, categoryName: 'Juice', costMinor: toMinor(70), salePriceMinor: toMinor(90), minPriceMinor: toMinor(80), taxRatePercent: 0, trackStock: true, currentStock: 150, reorderLevel: 15, isActive: true },
  { id: 17, sku: 'JUC-003', barcode: '2003', name: 'Nestle Fruita Vitals 1L', nameAlt: 'نیسلے فروٹا وائٹلز', categoryId: 2, categoryName: 'Juice', costMinor: toMinor(350), salePriceMinor: toMinor(420), minPriceMinor: toMinor(390), taxRatePercent: 0, trackStock: true, currentStock: 40, reorderLevel: 5, isActive: true },
  { id: 18, sku: 'CIG-001', barcode: '5001', name: 'Gold Leaf Regular', nameAlt: 'گولڈ لیف', categoryId: 3, categoryName: 'Cigar', costMinor: toMinor(480), salePriceMinor: toMinor(550), minPriceMinor: toMinor(520), taxRatePercent: 0, trackStock: true, currentStock: 200, reorderLevel: 20, isActive: true },
  { id: 19, sku: 'CIG-002', barcode: '5002', name: 'Capstan Filter', nameAlt: 'کیپسٹن', categoryId: 3, categoryName: 'Cigar', costMinor: toMinor(240), salePriceMinor: toMinor(280), minPriceMinor: toMinor(260), taxRatePercent: 0, trackStock: true, currentStock: 180, reorderLevel: 20, isActive: true },
  { id: 20, sku: 'SWT-001', barcode: '7001', name: 'Cadbury Dairy Milk 75g', nameAlt: 'کیڈبری ڈیری ملک', categoryId: 4, categoryName: 'CD & Sweets', costMinor: toMinor(200), salePriceMinor: toMinor(250), minPriceMinor: toMinor(230), taxRatePercent: 0, trackStock: true, currentStock: 140, reorderLevel: 15, isActive: true },
  { id: 21, sku: 'SWT-002', barcode: '7002', name: 'Sooper Biscuit Family', nameAlt: 'سوپر بسکٹ فیملی', categoryId: 4, categoryName: 'CD & Sweets', costMinor: toMinor(95), salePriceMinor: toMinor(120), minPriceMinor: toMinor(110), taxRatePercent: 0, trackStock: true, currentStock: 95, reorderLevel: 10, isActive: true },
  { id: 22, sku: 'CLN-001', barcode: '6001', name: 'Surf Excel 1kg', nameAlt: 'سرف ایکسل ۱ کلو', categoryId: 6, categoryName: 'Clean', costMinor: toMinor(550), salePriceMinor: toMinor(650), minPriceMinor: toMinor(600), taxRatePercent: 0, trackStock: true, currentStock: 95, reorderLevel: 10, isActive: true },
  { id: 23, sku: 'CLN-002', barcode: '6002', name: 'Dettol Soap 100g', nameAlt: 'ڈیٹول صابن', categoryId: 6, categoryName: 'Clean', costMinor: toMinor(120), salePriceMinor: toMinor(150), minPriceMinor: toMinor(135), taxRatePercent: 0, trackStock: true, currentStock: 250, reorderLevel: 25, isActive: true },
  { id: 24, sku: 'GRN-001', barcode: '3001', name: 'Super Basmati Rice 5kg', nameAlt: 'سپر باسمتی چاول ۵ کلو', categoryId: 9, categoryName: 'Rice', costMinor: toMinor(1550), salePriceMinor: toMinor(1850), minPriceMinor: toMinor(1700), taxRatePercent: 0, trackStock: true, currentStock: 65, reorderLevel: 10, isActive: true },
  { id: 25, sku: 'GRN-002', barcode: '3002', name: 'Kainat Basmati 1kg', nameAlt: 'کائنات باسمتی ۱ کلو', categoryId: 9, categoryName: 'Rice', costMinor: toMinor(310), salePriceMinor: toMinor(390), minPriceMinor: toMinor(350), taxRatePercent: 0, trackStock: true, currentStock: 100, reorderLevel: 15, isActive: true },
  { id: 26, sku: 'DAL-001', barcode: '4001', name: 'Daal Chana 1kg', nameAlt: 'دال چنا ۱ کلو', categoryId: 10, categoryName: 'Dall', costMinor: toMinor(260), salePriceMinor: toMinor(320), minPriceMinor: toMinor(290), taxRatePercent: 0, trackStock: true, currentStock: 80, reorderLevel: 10, isActive: true },
  { id: 27, sku: 'DAL-002', barcode: '4002', name: 'Daal Mash 1kg', nameAlt: 'دال ماش ۱ کلو', categoryId: 10, categoryName: 'Dall', costMinor: toMinor(440), salePriceMinor: toMinor(520), minPriceMinor: toMinor(480), taxRatePercent: 0, trackStock: true, currentStock: 75, reorderLevel: 10, isActive: true },
  { id: 28, sku: 'JCK-001', barcode: '8001', name: 'Leather Biker Jacket M', nameAlt: 'لیدر جیکٹ میڈیم', categoryId: 7, categoryName: 'Jackets', costMinor: toMinor(5500), salePriceMinor: toMinor(7500), minPriceMinor: toMinor(6800), taxRatePercent: 0, trackStock: true, currentStock: 15, reorderLevel: 3, isActive: true },
  { id: 29, sku: 'URB-001', barcode: '8002', name: 'Urban Denim Shirt L', nameAlt: 'اربن ڈینم شرٹ', categoryId: 12, categoryName: 'Urban', costMinor: toMinor(2200), salePriceMinor: toMinor(2950), minPriceMinor: toMinor(2600), taxRatePercent: 0, trackStock: true, currentStock: 22, reorderLevel: 5, isActive: true },
  { id: 30, sku: 'NWB-001', barcode: '9001', name: 'New Born Romper Set', nameAlt: 'نیو بارن رومپر سیٹ', categoryId: 14, categoryName: 'New Born', costMinor: toMinor(1100), salePriceMinor: toMinor(1650), minPriceMinor: toMinor(1450), taxRatePercent: 0, trackStock: true, currentStock: 35, reorderLevel: 5, isActive: true },
];

const DEFAULT_CATEGORIES: Category[] = [
  { id: 1, name: 'Soft Drink', sortOrder: 1, productCount: 5, color: '#2563eb' },
  { id: 2, name: 'Juice', sortOrder: 2, productCount: 3, color: '#f59e0b' },
  { id: 3, name: 'Cigar', sortOrder: 3, productCount: 2, color: '#78716c' },
  { id: 4, name: 'CD & Sweets', sortOrder: 4, productCount: 2, color: '#ec4899' },
  { id: 5, name: 'Others', sortOrder: 5, productCount: 0, color: '#64748b' },
  { id: 6, name: 'Clean', sortOrder: 6, productCount: 2, color: '#06b6d4' },
  { id: 7, name: 'Jackets', sortOrder: 7, productCount: 4, color: '#4f46e5' },
  { id: 8, name: 'Miry', sortOrder: 8, productCount: 1, color: '#10b981' },
  { id: 9, name: 'Rice', sortOrder: 9, productCount: 2, color: '#84cc16' },
  { id: 10, name: 'Dall', sortOrder: 10, productCount: 2, color: '#d97706' },
  { id: 11, name: 'Ladies Pant', sortOrder: 11, productCount: 4, color: '#db2777' },
  { id: 12, name: 'Urban', sortOrder: 12, productCount: 3, color: '#8b5cf6' },
  { id: 13, name: 'Nase', sortOrder: 13, productCount: 1, color: '#ea580c' },
  { id: 14, name: 'New Born', sortOrder: 14, productCount: 1, color: '#14b8a6' },
  { id: 15, name: 'Variety', sortOrder: 15, productCount: 1, color: '#6366f1' },
];

const DEFAULT_CUSTOMERS: Customer[] = [
  { id: 1, name: 'CASH SALE', taxStatus: 'Non-Filer', creditLimitMinor: 0, currentBalanceMinor: 0, isActive: true, contacts: [{ id: 1, customerId: 1, contactName: 'Walk-in', phone: '0000000000' }] },
  { id: 2, name: 'Ahmad Khan', phone: '0300-1112233', address: 'Bazaar Road, Malakand', taxStatus: 'Filer', creditLimitMinor: toMinor(100000), currentBalanceMinor: toMinor(0), isActive: true, contacts: [{ id: 2, customerId: 2, contactName: 'Ahmad Personal', phone: '0300-1112233' }] },
  { id: 3, name: 'Zia Ur Rehman', phone: '0345-9988776', address: 'College Colony, Dargai', taxStatus: 'Filer', creditLimitMinor: toMinor(250000), currentBalanceMinor: toMinor(1500), isActive: true, contacts: [{ id: 3, customerId: 3, contactName: 'Shop Manager', phone: '0345-9988776' }] },
  { id: 4, name: 'Malakand Traders', phone: '0312-3456789', address: 'Main Chowk, Batkhela', taxStatus: 'Non-Filer', creditLimitMinor: toMinor(500000), currentBalanceMinor: toMinor(3200), isActive: true, contacts: [{ id: 4, customerId: 4, contactName: 'Counter', phone: '0312-3456789' }] },
];

const DEFAULT_SUPPLIERS = [
  { id: 1, name: 'Peshawar Garments Hub', phone: '0301-5554433', address: 'Hayatabad, Peshawar', company: 'Peshawar Garments Ltd', balanceMinor: toMinor(45000) },
  { id: 2, name: 'Universal Beverages', phone: '0321-7778899', address: 'Industrial Estate, Hattar', company: 'Universal Bottling KPK', balanceMinor: toMinor(12000) },
  { id: 3, name: 'Nestle Pakistan Distribution', phone: '+92 342 1122445', address: 'GT Road, Nowshera', company: 'Nestle PK', balanceMinor: toMinor(0) },
];

interface ShiftRecord {
  id: number;
  registerName: string;
  cashierName: string;
  openedAt: string;
  closedAt?: string;
  openingCashMinor: number;
  closingCashMinor?: number;
  expectedCashMinor?: number;
  differenceMinor?: number;
  notes?: string;
  status: string;
  cashSalesMinor?: number;
  cardSalesMinor?: number;
  creditSalesMinor?: number;
}

const DEFAULT_SHIFTS: ShiftRecord[] = [
  {
    id: 1,
    registerName: 'Counter 01',
    cashierName: 'Zia Admin',
    openedAt: new Date().toISOString(),
    openingCashMinor: toMinor(5000),
    status: 'open',
    expectedCashMinor: toMinor(5000),
    cashSalesMinor: 0,
    cardSalesMinor: 0,
    creditSalesMinor: 0,
  },
];

const DEFAULT_CASH_BOOK = [
  { id: 1, date: new Date().toISOString(), type: 'in', category: 'Opening Float', amountMinor: toMinor(5000), note: 'Morning register float' },
];

// Helper to get / set LocalStorage safely
function getStorage<T>(key: string, defaultVal: T): T {
  try {
    const raw = localStorage.getItem(`pos_${key}`);
    return raw ? JSON.parse(raw) : defaultVal;
  } catch {
    return defaultVal;
  }
}

function setStorage<T>(key: string, val: T): void {
  try {
    localStorage.setItem(`pos_${key}`, JSON.stringify(val));
  } catch (err) {
    console.error('Failed to save to localStorage', err);
  }
}

export function normalizeProduct(p: any): Product {
  if (!p) return p;
  const salePriceMinor = Number(p.salePriceMinor ?? p.sale_price_minor ?? 0);
  const wholesalePriceMinor = p.wholesalePriceMinor != null ? Number(p.wholesalePriceMinor) : (p.wholesale_price_minor != null ? Number(p.wholesale_price_minor) : undefined);
  const costMinor = Number(p.costMinor ?? p.cost_minor ?? 0);
  const minPriceMinor = p.minPriceMinor != null ? Number(p.minPriceMinor) : (p.min_price_minor != null ? Number(p.min_price_minor) : 0);
  const currentStock = Number(p.currentStock ?? p.current_stock ?? 0);
  return {
    ...p,
    salePriceMinor,
    wholesalePriceMinor,
    costMinor,
    minPriceMinor,
    currentStock,
    unitName: p.unitName || p.unit_name || 'pcs',
    categoryId: p.categoryId ?? p.category_id ?? 0,
    categoryName: p.categoryName || p.category_name || '',
    nameAlt: p.nameAlt || p.name_alt || '',
    sale_price_minor: salePriceMinor,
    wholesale_price_minor: wholesalePriceMinor,
    current_stock: currentStock,
  };
}

// Unified App API
export const appApi = {
  // --- PRODUCTS ---
  products: {
    async getAll(): Promise<IpcResult<Product[]>> {
      if ((window as any).api?.products?.getAll) {
        const res = await (window as any).api.products.getAll();
        if (res.ok && Array.isArray(res.data)) {
          return { ok: true, data: res.data.map(normalizeProduct) };
        }
        return res;
      }
      const prods = getStorage<Product[]>('products', DEFAULT_PRODUCTS);
      return { ok: true, data: prods.map(normalizeProduct) };
    },

    async search(query: string, categoryId?: number): Promise<IpcResult<Product[]>> {
      if ((window as any).api?.products?.search) {
        const res = await (window as any).api.products.search(query, categoryId);
        if (res.ok && Array.isArray(res.data)) {
          return { ok: true, data: res.data.map(normalizeProduct) };
        }
        return res;
      }
      const prods = getStorage<Product[]>('products', DEFAULT_PRODUCTS);
      const filtered = prods.filter((p) => {
        if (categoryId && p.categoryId !== categoryId) return false;
        if (!query.trim()) return true;
        const q = query.toLowerCase();
        return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || (p.barcode && p.barcode.includes(q));
      });
      return { ok: true, data: filtered.map(normalizeProduct) };
    },

    async create(data: Partial<Product>): Promise<IpcResult<Product>> {
      if ((window as any).api?.products?.create) {
        return (window as any).api.products.create(data);
      }
      const prods = getStorage<Product[]>('products', DEFAULT_PRODUCTS);
      const newProd: Product = {
        id: Date.now(),
        sku: data.sku || `SKU-${Date.now().toString().slice(-4)}`,
        barcode: data.barcode || Math.floor(1000 + Math.random() * 9000).toString(),
        name: data.name || 'Unnamed Product',
        nameAlt: data.nameAlt || '',
        categoryId: data.categoryId || 5,
        categoryName: data.categoryName || 'OTHERS',
        costMinor: data.costMinor || 0,
        salePriceMinor: data.salePriceMinor || 0,
        wholesalePriceMinor: data.wholesalePriceMinor || (data.minPriceMinor ? data.minPriceMinor : Math.round((data.salePriceMinor || 0) * 0.9)),
        minPriceMinor: data.minPriceMinor || 0,
        taxRatePercent: data.taxRatePercent || 0,
        trackStock: true,
        currentStock: Number(data.currentStock) || 0,
        reorderLevel: Number(data.reorderLevel) || 5,
        imagePath: data.imagePath || (data as any).image || '',
        thumbPath: data.thumbPath || data.imagePath || '',
        isActive: true,
      };
      prods.unshift(newProd);
      setStorage('products', prods);
      return { ok: true, data: newProd };
    },

    async update(id: number, data: Partial<Product>): Promise<IpcResult<Product>> {
      if ((window as any).api?.products?.update) {
        const ipcRes = await (window as any).api.products.update(id, data);
        if (!ipcRes.ok) return ipcRes;
      }
      const prods = getStorage<Product[]>('products', DEFAULT_PRODUCTS);
      const idx = prods.findIndex((p) => p.id === id);
      if (idx >= 0) {
        prods[idx] = { ...prods[idx], ...data };
        setStorage('products', prods);
        return { ok: true, data: prods[idx] };
      }
      return { ok: false, error: 'Product not found' };
    },

    async delete(id: number): Promise<IpcResult<boolean>> {
      if ((window as any).api?.products?.delete) {
        const ipcRes = await (window as any).api.products.delete(id);
        if (!ipcRes.ok) return ipcRes;
      }
      const prods = getStorage<Product[]>('products', DEFAULT_PRODUCTS);
      const updated = prods.filter((p) => p.id !== id);
      setStorage('products', updated);
      return { ok: true, data: true };
    },

    async adjustStock(productId: number, qtyChange: number, reason: string): Promise<IpcResult<number>> {
      if ((window as any).api?.stock?.adjust) {
        const ipcRes = await (window as any).api.stock.adjust({ productId, qtyChange, reason });
        if (!ipcRes.ok) return ipcRes;
      }
      const prods = getStorage<Product[]>('products', DEFAULT_PRODUCTS);
      const idx = prods.findIndex((p) => p.id === productId);
      if (idx >= 0) {
        prods[idx].currentStock += qtyChange;
        setStorage('products', prods);

        // Record stock movement
        const movements = getStorage<any[]>('stock_movements', []);
        movements.unshift({
          id: Date.now(),
          productId,
          productName: prods[idx].name,
          type: qtyChange > 0 ? 'adjust_add' : 'adjust_remove',
          qty: Math.abs(qtyChange),
          newBalance: prods[idx].currentStock,
          reason,
          date: new Date().toISOString(),
        });
        setStorage('stock_movements', movements);

        return { ok: true, data: prods[idx].currentStock };
      }
      return { ok: false, error: 'Product not found' };
    },

    async getMovements(productId?: number): Promise<IpcResult<any[]>> {
      if (productId && (window as any).api?.stock?.getMovements) {
        const ipcRes = await (window as any).api.stock.getMovements(productId);
        if (ipcRes.ok && ipcRes.data) return ipcRes;
      }
      const movements = getStorage<any[]>('stock_movements', []);
      if (productId) {
        return { ok: true, data: movements.filter((m) => m.productId === productId) };
      }
      return { ok: true, data: movements };
    },
  },

  // --- CATEGORIES ---
  categories: {
    async getAll(): Promise<IpcResult<Category[]>> {
      if ((window as any).api?.categories?.getAll) {
        return (window as any).api.categories.getAll();
      }
      const cats = getStorage<Category[]>('categories', DEFAULT_CATEGORIES);
      return { ok: true, data: cats };
    },

    async create(name: string, color?: string): Promise<IpcResult<Category>> {
      if ((window as any).api?.categories?.create) {
        return (window as any).api.categories.create(name, color);
      }
      const cats = getStorage<Category[]>('categories', DEFAULT_CATEGORIES);
      const newCat: Category = {
        id: Date.now(),
        name: name.toUpperCase().trim(),
        sortOrder: cats.length + 1,
        productCount: 0,
        color: color || '#3b82f6',
      };
      cats.push(newCat);
      setStorage('categories', cats);
      return { ok: true, data: newCat };
    },
  },

  // --- INVOICES & SALES ---
  invoices: {
    async getNextNo(): Promise<IpcResult<number>> {
      if ((window as any).api?.invoices?.getNextNo) {
        return (window as any).api.invoices.getNextNo();
      }
      const nextNo = getStorage<number>('invoice_counter', 1);
      return { ok: true, data: nextNo };
    },

    async create(payload: { invoice: Invoice; payment?: PaymentDetails }): Promise<IpcResult<{ invoiceId: number; invoiceNo: number }>> {
      if ((window as any).api?.invoices?.create) {
        return (window as any).api.invoices.create(payload);
      }
      const nextNo = getStorage<number>('invoice_counter', 1);
      setStorage('invoice_counter', nextNo + 1);

      const invoices = getStorage<Invoice[]>('invoices', []);
      const newInv: Invoice = {
        ...payload.invoice,
        id: Date.now(),
        invoiceNo: nextNo,
        date: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };
      invoices.unshift(newInv);
      setStorage('invoices', invoices);

      // Deduct product stock
      const prods = getStorage<Product[]>('products', DEFAULT_PRODUCTS);
      for (const item of newInv.items) {
        const prod = prods.find((p) => p.id === item.productId);
        if (prod) {
          prod.currentStock -= item.qty;
        }
      }
      setStorage('products', prods);

      return { ok: true, data: { invoiceId: newInv.id!, invoiceNo: nextNo } };
    },

    async getRecent(): Promise<IpcResult<Invoice[]>> {
      if ((window as any).api?.invoices?.getRecent) {
        return (window as any).api.invoices.getRecent();
      }
      const stored = getStorage<Invoice[]>('invoices', []);
      return { ok: true, data: stored };
    },

    async void(invoiceId: number, reason: string): Promise<IpcResult<boolean>> {
      if ((window as any).api?.invoices?.void) {
        return (window as any).api.invoices.void(invoiceId, reason);
      }
      const invoices = getStorage<Invoice[]>('invoices', []);
      const inv = invoices.find((i) => i.id === invoiceId);
      if (inv) {
        inv.status = 'void';
        inv.notes = (inv.notes ? inv.notes + ' | ' : '') + `Voided: ${reason}`;
        setStorage('invoices', invoices);
        return { ok: true, data: true };
      }
      return { ok: false, error: 'Invoice not found' };
    },
  },

  // --- HELD INVOICES ---
  held: {
    async getAll(): Promise<IpcResult<HeldInvoice[]>> {
      if ((window as any).api?.held?.getAll) {
        return (window as any).api.held.getAll();
      }
      const held = getStorage<HeldInvoice[]>('held_invoices', []);
      return { ok: true, data: held };
    },

    async save(item: HeldInvoice): Promise<IpcResult<boolean>> {
      if ((window as any).api?.held?.save) {
        return (window as any).api.held.save(item);
      }
      const held = getStorage<HeldInvoice[]>('held_invoices', []);
      const filtered = held.filter((h) => h.id !== item.id);
      filtered.unshift(item);
      setStorage('held_invoices', filtered);
      return { ok: true, data: true };
    },

    async delete(id: string): Promise<IpcResult<boolean>> {
      if ((window as any).api?.held?.delete) {
        return (window as any).api.held.delete(id);
      }
      const held = getStorage<HeldInvoice[]>('held_invoices', []);
      setStorage('held_invoices', held.filter((h) => h.id !== id));
      return { ok: true, data: true };
    },
  },

  // --- CUSTOMERS ---
  customers: {
    async getAll(): Promise<IpcResult<Customer[]>> {
      if ((window as any).api?.customers?.getAll) {
        return (window as any).api.customers.getAll();
      }
      const customers = getStorage<Customer[]>('customers', DEFAULT_CUSTOMERS);
      return { ok: true, data: customers };
    },

    async create(data: Partial<Customer>): Promise<IpcResult<Customer>> {
      const customers = getStorage<Customer[]>('customers', DEFAULT_CUSTOMERS);
      const newCust: Customer = {
        id: Date.now(),
        name: data.name || 'New Customer',
        phone: data.phone || '',
        address: data.address || '',
        taxStatus: data.taxStatus || 'Non-Filer',
        creditLimitMinor: data.creditLimitMinor || 0,
        currentBalanceMinor: 0,
        isActive: true,
        contacts: data.contacts || [],
      };
      customers.push(newCust);
      setStorage('customers', customers);
      return { ok: true, data: newCust };
    },

    async getSalesInfo(customerId: number): Promise<IpcResult<any>> {
      if ((window as any).api?.customers?.getSalesInfo) {
        return (window as any).api.customers.getSalesInfo(customerId);
      }
      const customers = getStorage<Customer[]>('customers', DEFAULT_CUSTOMERS);
      const customer = customers.find((c) => c.id === customerId);
      const invoices = getStorage<Invoice[]>('invoices', []).filter((i) => i.customerId === customerId);
      const totalSpentMinor = invoices.reduce((sum, i) => sum + i.grandTotalMinor, 0);
      return {
        ok: true,
        data: {
          customer,
          recentInvoices: invoices.slice(0, 10),
          totalSpentMinor,
        },
      };
    },

    async update(id: number, data: Partial<Customer>): Promise<IpcResult<Customer>> {
      if ((window as any).api?.customers?.update) {
        return (window as any).api.customers.update(id, data);
      }
      const customers = getStorage<Customer[]>('customers', DEFAULT_CUSTOMERS);
      const idx = customers.findIndex((c) => c.id === id);
      if (idx >= 0) {
        customers[idx] = { ...customers[idx], ...data };
        setStorage('customers', customers);
        return { ok: true, data: customers[idx] };
      }
      return { ok: false, error: 'Customer not found' };
    },
  },

  // --- SUPPLIERS & PURCHASES ---
  suppliers: {
    async getAll(): Promise<IpcResult<any[]>> {
      if ((window as any).api?.suppliers?.getAll) {
        return (window as any).api.suppliers.getAll();
      }
      const suppliers = getStorage('suppliers', DEFAULT_SUPPLIERS);
      return { ok: true, data: suppliers };
    },

    async create(data: any): Promise<IpcResult<any>> {
      if ((window as any).api?.suppliers?.create) {
        return (window as any).api.suppliers.create(data);
      }
      const suppliers = getStorage('suppliers', DEFAULT_SUPPLIERS);
      const newSup = { id: Date.now(), ...data, balanceMinor: data.balanceMinor || 0 };
      suppliers.push(newSup);
      setStorage('suppliers', suppliers);
      return { ok: true, data: newSup };
    },

    async update(id: number, data: any): Promise<IpcResult<any>> {
      if ((window as any).api?.suppliers?.update) {
        return (window as any).api.suppliers.update(id, data);
      }
      const suppliers = getStorage('suppliers', DEFAULT_SUPPLIERS);
      const idx = suppliers.findIndex((s: any) => s.id === id);
      if (idx >= 0) {
        suppliers[idx] = { ...suppliers[idx], ...data };
        setStorage('suppliers', suppliers);
        return { ok: true, data: suppliers[idx] };
      }
      return { ok: false, error: 'Supplier not found' };
    },
  },

  purchases: {
    async getAll(): Promise<IpcResult<any[]>> {
      if ((window as any).api?.purchases?.getAll) {
        return (window as any).api.purchases.getAll();
      }
      const purchases = getStorage('purchases', []);
      return { ok: true, data: purchases };
    },

    async create(purchase: any): Promise<IpcResult<any>> {
      if ((window as any).api?.purchases?.create) {
        return (window as any).api.purchases.create(purchase);
      }
      const purchases = getStorage<any[]>('purchases', []);
      const newPurchase = {
        id: Date.now(),
        purchaseNo: `PO-${1000 + purchases.length + 1}`,
        date: new Date().toISOString(),
        status: 'received',
        ...purchase,
      };
      purchases.unshift(newPurchase);
      setStorage('purchases', purchases);

      // Increase products stock
      const prods = getStorage<Product[]>('products', DEFAULT_PRODUCTS);
      for (const item of purchase.items || []) {
        const prod = prods.find((p) => p.id === item.productId);
        if (prod) {
          prod.currentStock += item.qty;
          if (item.costMinor) prod.costMinor = item.costMinor;
        }
      }
      setStorage('products', prods);

      return { ok: true, data: newPurchase };
    },
  },

  // --- REGISTER & SHIFTS ---
  shifts: {
    async getCurrent(): Promise<IpcResult<any>> {
      if ((window as any).api?.register?.getCurrent) {
        const res = await (window as any).api.register.getCurrent();
        if (res.ok && res.data) {
          // Normalize DB column names to camelCase for the UI
          const s = res.data;
          return { ok: true, data: {
            id: s.id,
            registerName: s.register_name || 'Counter 01',
            cashierName: s.cashier_name || 'Staff',
            openedAt: s.opened_at,
            closedAt: s.closed_at,
            openingCashMinor: s.opening_cash_minor || 0,
            closingCashMinor: s.closing_cash_minor,
            expectedCashMinor: s.expected_cash_minor,
            differenceMinor: s.difference_minor,
            notes: s.notes,
            status: s.status,
            cashSalesMinor: s.cash_sales_minor || 0,
            cardSalesMinor: s.card_sales_minor || 0,
            creditSalesMinor: s.credit_sales_minor || 0,
          }};
        }
        return res;
      }
      const shifts = getStorage('shifts', DEFAULT_SHIFTS);
      const active = shifts.find((s: any) => s.status === 'open') || null;
      return { ok: true, data: active };
    },

    async open(openingCashMinor: number, cashierName: string, denominationsJson?: string): Promise<IpcResult<any>> {
      if ((window as any).api?.register?.open) {
        return (window as any).api.register.open(openingCashMinor, cashierName, denominationsJson);
      }
      const shifts = getStorage('shifts', DEFAULT_SHIFTS);
      const newShift = {
        id: Date.now(),
        registerName: 'Counter 01',
        cashierName: cashierName || 'Zia Admin',
        openedAt: new Date().toISOString(),
        openingCashMinor,
        status: 'open',
        expectedCashMinor: openingCashMinor,
        cashSalesMinor: 0,
        cardSalesMinor: 0,
        creditSalesMinor: 0,
      };
      shifts.unshift(newShift);
      setStorage('shifts', shifts);
      return { ok: true, data: newShift };
    },

    async close(shiftId: number, countedCashMinor: number, notes?: string): Promise<IpcResult<any>> {
      if ((window as any).api?.register?.close) {
        return (window as any).api.register.close(shiftId, countedCashMinor, notes);
      }
      const shifts = getStorage('shifts', DEFAULT_SHIFTS);
      const idx = shifts.findIndex((s: any) => s.id === shiftId);
      if (idx >= 0) {
        shifts[idx].status = 'closed';
        shifts[idx].closedAt = new Date().toISOString();
        shifts[idx].closingCashMinor = countedCashMinor;
        shifts[idx].differenceMinor = countedCashMinor - (shifts[idx].expectedCashMinor || 0);
        shifts[idx].notes = notes;
        setStorage('shifts', shifts);
        return { ok: true, data: shifts[idx] };
      }
      return { ok: false, error: 'Shift not found' };
    },

    async getReconciliation(sessionId?: number): Promise<IpcResult<any>> {
      if ((window as any).api?.register?.getReconciliation) {
        return (window as any).api.register.getReconciliation(sessionId);
      }
      return { ok: true, data: { cashSalesMinor: 0, cardSalesMinor: 0, expectedCashMinor: 0 } };
    },

    async cashInOut(type: 'in' | 'out', amountMinor: number, reason: string): Promise<IpcResult<any>> {
      if ((window as any).api?.register?.cashInOut) {
        return (window as any).api.register.cashInOut(type, amountMinor, reason);
      }
      return { ok: true, data: true };
    },

    async handover(notes: string, incomingCashier: string): Promise<IpcResult<any>> {
      if ((window as any).api?.register?.handover) {
        return (window as any).api.register.handover(notes, incomingCashier);
      }
      return { ok: true, data: true };
    },
  },

  // --- CASH BOOK & CASH ACCOUNTS ---
  cashBook: {
    async getAll(): Promise<IpcResult<any[]>> {
      if ((window as any).api?.cash?.getBook) {
        return (window as any).api.cash.getBook(200);
      }
      const entries = getStorage('cash_book', DEFAULT_CASH_BOOK);
      return { ok: true, data: entries };
    },

    async add(type: 'in' | 'out', category: string, amountMinor: number, note: string): Promise<IpcResult<any>> {
      if ((window as any).api?.cash) {
        if (type === 'in') {
          return (window as any).api.cash.recordIn(amountMinor, category, note);
        } else {
          return (window as any).api.cash.recordOut(amountMinor, category, note);
        }
      }
      const entries = getStorage('cash_book', DEFAULT_CASH_BOOK);
      const newEntry = {
        id: Date.now(),
        date: new Date().toISOString(),
        type,
        category,
        amountMinor,
        note,
      };
      entries.unshift(newEntry);
      setStorage('cash_book', entries);
      return { ok: true, data: newEntry };
    },

    async getAccounts(): Promise<IpcResult<any>> {
      if ((window as any).api?.cash?.getAccounts) {
        return (window as any).api.cash.getAccounts();
      }
      return { ok: true, data: { accounts: [], cashInHandMinor: 15400000 } };
    },

    async transfer(payload: any): Promise<IpcResult<any>> {
      if ((window as any).api?.cash?.transfer) {
        return (window as any).api.cash.transfer(payload);
      }
      return { ok: true, data: { success: true } };
    },
  },

  cash: {
    async getBook(limit?: number, shiftId?: number): Promise<IpcResult<any[]>> {
      if ((window as any).api?.cash?.getBook) {
        return (window as any).api.cash.getBook(limit, shiftId);
      }
      return { ok: true, data: getStorage('cash_book', DEFAULT_CASH_BOOK) };
    },
    async getAccounts(): Promise<IpcResult<any>> {
      if ((window as any).api?.cash?.getAccounts) {
        return (window as any).api.cash.getAccounts();
      }
      return { ok: true, data: { accounts: [], cashInHandMinor: 15400000 } };
    },
    async recordIn(amountMinor: number, category: string, note?: string, shiftId?: number): Promise<IpcResult<any>> {
      return (window as any).api?.cash?.recordIn ? (window as any).api.cash.recordIn(amountMinor, category, note, shiftId) : { ok: true, data: { id: Date.now() } };
    },
    async recordOut(amountMinor: number, category: string, note?: string, shiftId?: number): Promise<IpcResult<any>> {
      return (window as any).api?.cash?.recordOut ? (window as any).api.cash.recordOut(amountMinor, category, note, shiftId) : { ok: true, data: { id: Date.now() } };
    },
    async transfer(payload: any): Promise<IpcResult<any>> {
      return (window as any).api?.cash?.transfer ? (window as any).api.cash.transfer(payload) : { ok: true, data: true };
    },
  },

  // --- ACCOUNTS & LEDGERS ---
  accounts: {
    async getChart(): Promise<IpcResult<any[]>> {
      if ((window as any).api?.accounts?.getChart) return (window as any).api.accounts.getChart();
      return { ok: true, data: [] };
    },
    async getLedger(accountId: number): Promise<IpcResult<any[]>> {
      if ((window as any).api?.accounts?.getLedger) return (window as any).api.accounts.getLedger(accountId);
      return { ok: true, data: [] };
    },
    async getAging(asOfDate?: string): Promise<IpcResult<any>> {
      if ((window as any).api?.accounts?.getAging) return (window as any).api.accounts.getAging(asOfDate);
      return { ok: true, data: {} };
    },
    async getTrialBalance(fromDate?: string, toDate?: string): Promise<IpcResult<any>> {
      if ((window as any).api?.accounts?.getTrialBalance) return (window as any).api.accounts.getTrialBalance(fromDate, toDate);
      return { ok: true, data: {} };
    },
    async getProfitLoss(fromDate: string, toDate: string): Promise<IpcResult<any>> {
      if ((window as any).api?.accounts?.getProfitLoss) return (window as any).api.accounts.getProfitLoss(fromDate, toDate);
      return { ok: true, data: { revenueMinor: 0, costMinor: 0, grossProfitMinor: 0 } };
    },
    async getBalanceSheet(asOfDate?: string): Promise<IpcResult<any>> {
      if ((window as any).api?.accounts?.getBalanceSheet) return (window as any).api.accounts.getBalanceSheet(asOfDate);
      return {
        ok: true,
        data: {
          assets: { cashMinor: 15400000, bankMinor: 45000000, receivablesMinor: 3200000, inventoryMinor: 88500000, totalMinor: 152100000 },
          liabilities: { payablesMinor: 12500000, salesTaxPayableMinor: 850000, totalMinor: 13350000 },
          equity: { capitalMinor: 120000000, retainedEarningsMinor: 18750000, totalMinor: 138750000 },
        },
      };
    },
    async journalCreate(data: any): Promise<IpcResult<any>> {
      if ((window as any).api?.accounts?.journalCreate) return (window as any).api.accounts.journalCreate(data);
      return { ok: true, data: { id: Date.now() } };
    },
    async receiveMultiInvoice(customerId: number, amountMinor: number, note?: string): Promise<IpcResult<any>> {
      if ((window as any).api?.accounts?.receiveMultiInvoice) return (window as any).api.accounts.receiveMultiInvoice(customerId, amountMinor, note);
      return { ok: true, data: { success: true } };
    },
  },

  // --- STOCK & BATCHES ---
  stock: {
    async adjust(payload: any): Promise<IpcResult<any>> {
      if ((window as any).api?.stock?.adjust) return (window as any).api.stock.adjust(payload);
      return { ok: true, data: true };
    },
    async getMovements(productId: number): Promise<IpcResult<any[]>> {
      if ((window as any).api?.stock?.getMovements) return (window as any).api.stock.getMovements(productId);
      return { ok: true, data: [] };
    },
    async getBatches(productId: number): Promise<IpcResult<any[]>> {
      if ((window as any).api?.stock?.getBatches) return (window as any).api.stock.getBatches(productId);
      return { ok: true, data: [] };
    },
    async nearExpiry(daysAhead?: number): Promise<IpcResult<any[]>> {
      if ((window as any).api?.stock?.nearExpiry) return (window as any).api.stock.nearExpiry(daysAhead);
      return {
        ok: true,
        data: [
          { id: 1, batchNo: 'LOT-DRK-101', productName: 'Pepsi 500ml Batch', expiryDate: '2026-11-10', qty: 120, daysLeft: 3 },
          { id: 2, batchNo: 'LOT-EG-204', productName: 'Farm Eggs Crate (Punjab)', expiryDate: '2026-11-20', qty: 35, daysLeft: 13 },
        ],
      };
    },
  },

  // --- SETTINGS ---
  settings: {
    async get(): Promise<IpcResult<Record<string, string>>> {
      if ((window as any).api?.settings?.get) {
        return (window as any).api.settings.get();
      }
      const settings = getStorage('settings', DEFAULT_SETTINGS as any);
      return { ok: true, data: settings };
    },

    async save(newSettings: Record<string, string>): Promise<IpcResult<boolean>> {
      if ((window as any).api?.settings?.save) {
        return (window as any).api.settings.save(newSettings);
      }
      setStorage('settings', newSettings);
      return { ok: true, data: true };
    },
  },

  // --- BRANDING ---
  branding: {
    async get(): Promise<IpcResult<any>> {
      if ((window as any).api?.branding?.get) {
        return (window as any).api.branding.get();
      }
      const data = getStorage('branding', {
        splashTagline: 'Fast. Offline. Resilient POS.',
        splashBg: '#0f172a',
        splashDuration: 2000,
        splashAnimation: 'fade',
      });
      return { ok: true, data };
    },

    async save(brandingData: any): Promise<IpcResult<boolean>> {
      if ((window as any).api?.branding?.save) {
        return (window as any).api.branding.save(brandingData);
      }
      setStorage('branding', brandingData);
      return { ok: true, data: true };
    },
  },

  // --- DEVICES (Android Scanners) ---
  devices: {
    async getAll(): Promise<IpcResult<{ devices: any[]; status: any }>> {
      if ((window as any).api?.devices?.getAll) {
        const devRes = await (window as any).api.devices.getAll();
        const statusRes = await (window as any).api.devices.getStatus?.() ?? {};
        if (devRes.ok) {
          return { ok: true, data: { devices: devRes.data?.devices ?? [], status: statusRes.data ?? {} } };
        }
      }

      // Check local HTTP scanner server directly (works in browser dev mode too!)
      try {
        const res = await fetch('http://127.0.0.1:8765/api/status');
        if (res.ok) {
          const statusData = await res.json();
          const savedDevices = getStorage('devices', []) as any[];
          return {
            ok: true,
            data: {
              devices: statusData.devices && statusData.devices.length > 0 ? statusData.devices : savedDevices,
              status: {
                running: true,
                port: statusData.port || 8765,
                localIp: statusData.localIp || '192.168.43.23',
                connectedCount: statusData.connectedCount || 0,
                allIps: statusData.allIps || [],
              },
            },
          };
        }
      } catch {}

      const devices = getStorage('devices', []) as any[];
      return {
        ok: true,
        data: {
          devices,
          status: {
            running: false,
            port: 8765,
            localIp: '192.168.43.23',
            connectedCount: 0,
            allIps: [],
          },
        },
      };
    },

    async register(id: string, name: string, token: string): Promise<IpcResult<any>> {
      if ((window as any).api?.devices?.register) {
        return (window as any).api.devices.register(id, name, token);
      }
      const devices = getStorage<any[]>('devices', []);
      devices.push({ id, name, tokenHash: token, revoked: false, lastSeen: new Date().toISOString() });
      setStorage('devices', devices);
      return { ok: true, data: { ok: true } };
    },

    async revoke(id: string): Promise<IpcResult<any>> {
      if ((window as any).api?.devices?.revoke) {
        return (window as any).api.devices.revoke(id);
      }
      const devices = getStorage<any[]>('devices', []);
      const idx = devices.findIndex((d) => d.id === id);
      if (idx >= 0) {
        devices[idx].revoked = true;
        setStorage('devices', devices);
      }
      return { ok: true, data: { ok: true } };
    },

    async getStatus(): Promise<IpcResult<any>> {
      if ((window as any).api?.devices?.getStatus) {
        return (window as any).api.devices.getStatus();
      }
      return { ok: true, data: { running: false, port: 8765, localIp: '192.168.43.23', connectedCount: 0, allIps: [] } };
    },

    async simulateScan(barcode: string): Promise<IpcResult<any>> {
      if ((window as any).api?.scanner?.simulateScan) {
        await (window as any).api.scanner.simulateScan(barcode);
      } else {
        try {
          await fetch('http://127.0.0.1:8765/api/scan', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ barcode, deviceId: 'Desktop Test Scan' }),
          });
        } catch {}
      }
      // Broadcast local custom event so POS & Scanner screens update
      window.dispatchEvent(new CustomEvent('mobile-barcode-scan', {
        detail: { barcode, deviceId: 'Desktop Test Scan' }
      }));
      return { ok: true, data: true };
    },
  },

  // --- STAFF & HR ---
  staff: {
    async getAll(): Promise<IpcResult<any[]>> {
      if ((window as any).api?.staff?.getAll) {
        return (window as any).api.staff.getAll();
      }
      const staff = getStorage('staff_profiles', [
        {
          id: 1,
          full_name: 'Zia Admin',
          father_name: 'Muhammad Aslam',
          cnic_no: '35201-1234567-1',
          phone: '0300-1234567',
          designation: 'Store Director',
          role: 'Admin',
          salary_minor: 12000000,
          commission_percent: 2.0,
          join_date: '2023-01-15',
          gender: 'Male',
          address: 'Gulberg III, Lahore',
          emergency_contact: '0321-7654321',
          pin: '1234',
          max_discount_percent: 100,
          can_void: 1,
          can_override_price: 1,
          is_active: 1,
        },
        {
          id: 2,
          full_name: 'Tariq Cashier',
          father_name: 'Abdul Ghafoor',
          cnic_no: '35202-9876543-3',
          phone: '0312-9876543',
          designation: 'Senior Cashier',
          role: 'Cashier',
          salary_minor: 4500000,
          commission_percent: 1.0,
          join_date: '2024-03-01',
          gender: 'Male',
          address: 'DHA Phase 5, Lahore',
          emergency_contact: '0333-1122334',
          pin: '5566',
          max_discount_percent: 5,
          can_void: 0,
          can_override_price: 0,
          is_active: 1,
        },
        {
          id: 3,
          full_name: 'Hamza Shift Lead',
          father_name: 'Rashid Mahmood',
          cnic_no: '37405-5544332-1',
          phone: '0345-5566778',
          designation: 'Shift Supervisor',
          role: 'Manager',
          salary_minor: 7500000,
          commission_percent: 1.5,
          join_date: '2023-08-10',
          gender: 'Male',
          address: 'Johar Town, Lahore',
          emergency_contact: '0301-9988776',
          pin: '7788',
          max_discount_percent: 20,
          can_void: 1,
          can_override_price: 1,
          is_active: 1,
        },
      ]);
      // Normalize photo_path / photoPath and name fields for every staff member
      return {
        ok: true,
        data: staff.map((s: any) => ({
          ...s,
          full_name: s.full_name || s.fullName,
          fullName: s.full_name || s.fullName,
          father_name: s.father_name || s.fatherName,
          fatherName: s.father_name || s.fatherName,
          cnic_no: s.cnic_no || s.cnicNo,
          cnicNo: s.cnic_no || s.cnicNo,
          photo_path: s.photo_path || s.photoPath || null,
          photoPath: s.photo_path || s.photoPath || null,
          salary_minor: s.salary_minor || s.salaryMinor || 0,
          salaryMinor: s.salary_minor || s.salaryMinor || 0,
          commission_percent: s.commission_percent || s.commissionPercent || 0,
          commissionPercent: s.commission_percent || s.commissionPercent || 0,
          is_active: s.is_active !== undefined ? (s.is_active ? 1 : 0) : 1,
        })),
      };
    },

    async create(data: any): Promise<IpcResult<{ id: number }>> {
      if ((window as any).api?.staff?.create) {
        return (window as any).api.staff.create(data);
      }
      const staff = getStorage<any[]>('staff_profiles', []);
      const newId = Date.now();
      const normalized = {
        id: newId,
        full_name: data.full_name || data.fullName || 'New Staff',
        fullName: data.full_name || data.fullName || 'New Staff',
        father_name: data.father_name || data.fatherName || null,
        fatherName: data.father_name || data.fatherName || null,
        cnic_no: data.cnic_no || data.cnicNo || null,
        cnicNo: data.cnic_no || data.cnicNo || null,
        phone: data.phone || null,
        designation: data.designation || 'Staff',
        role: data.role || 'Cashier',
        salary_minor: data.salary_minor || data.salaryMinor || 0,
        salaryMinor: data.salary_minor || data.salaryMinor || 0,
        commission_percent: data.commission_percent || data.commissionPercent || 0,
        commissionPercent: data.commission_percent || data.commissionPercent || 0,
        photo_path: data.photo_path || data.photoPath || null,
        photoPath: data.photo_path || data.photoPath || null,
        pin: data.pin || '1234',
        gender: data.gender || 'Male',
        address: data.address || null,
        emergency_contact: data.emergency_contact || data.emergencyContact || null,
        join_date: data.join_date || data.joinDate || new Date().toISOString().split('T')[0],
        max_discount_percent: data.max_discount_percent ?? data.maxDiscountPercent ?? 5,
        can_void: data.can_void ?? data.canVoid ? 1 : 0,
        can_override_price: data.can_override_price ?? data.canOverridePrice ? 1 : 0,
        is_active: 1,
        ...data,
      };
      staff.unshift(normalized);
      setStorage('staff_profiles', staff);
      return { ok: true, data: { id: newId } };
    },

    async update(id: number, data: any): Promise<IpcResult<boolean>> {
      if ((window as any).api?.staff?.update) {
        return (window as any).api.staff.update(id, data);
      }
      const staff = getStorage<any[]>('staff_profiles', []);
      const idx = staff.findIndex((s) => s.id === id);
      if (idx >= 0) {
        const photo = data.photo_path || data.photoPath || staff[idx].photo_path || staff[idx].photoPath || null;
        staff[idx] = {
          ...staff[idx],
          ...data,
          full_name: data.full_name || data.fullName || staff[idx].full_name,
          fullName: data.full_name || data.fullName || staff[idx].full_name,
          photo_path: photo,
          photoPath: photo,
          salary_minor: data.salary_minor !== undefined ? data.salary_minor : (data.salaryMinor !== undefined ? data.salaryMinor : staff[idx].salary_minor),
        };
        setStorage('staff_profiles', staff);
      }
      return { ok: true, data: true };
    },

    async delete(id: number): Promise<IpcResult<boolean>> {
      if ((window as any).api?.staff?.delete) {
        return (window as any).api.staff.delete(id);
      }
      const staff = getStorage<any[]>('staff_profiles', []);
      const idx = staff.findIndex((s) => s.id === id);
      if (idx >= 0) {
        staff[idx].is_active = 0;
        setStorage('staff_profiles', staff);
      }
      return { ok: true, data: true };
    },

    async getPayroll(month?: string): Promise<IpcResult<any[]>> {
      if ((window as any).api?.staff?.getPayroll) {
        return (window as any).api.staff.getPayroll(month);
      }
      const staff = (await this.getAll()).data || [];
      const m = month || new Date().toISOString().substring(0, 7);
      return {
        ok: true,
        data: staff.map((s) => ({
          staffId: s.id,
          staffName: s.full_name,
          designation: s.designation,
          phone: s.phone,
          monthYear: m,
          baseSalaryMinor: s.salary_minor || 5000000,
          commissionPercent: s.commission_percent || 0,
          totalSalesMinor: 25000000,
          salesCount: 18,
          commissionMinor: Math.round((25000000 * (s.commission_percent || 0)) / 100),
          advanceDeductionMinor: 500000,
          netPayableMinor: (s.salary_minor || 5000000) + Math.round((25000000 * (s.commission_percent || 0)) / 100) - 500000,
          isPaid: false,
          paidAt: null,
          paymentMethod: 'cash',
        })),
      };
    },

    async processPayroll(staffId: number, month: string, paymentMethod: string = 'cash', notes?: string): Promise<IpcResult<any>> {
      if ((window as any).api?.staff?.processPayroll) {
        return (window as any).api.staff.processPayroll(staffId, month, paymentMethod, notes);
      }
      return { ok: true, data: { id: Date.now(), netPayableMinor: 4500000 } };
    },

    async getPerformance(range: string = 'month'): Promise<IpcResult<any[]>> {
      if ((window as any).api?.staff?.getPerformance) {
        return (window as any).api.staff.getPerformance(range);
      }
      const staff = (await this.getAll()).data || [];
      return {
        ok: true,
        data: staff.map((s) => ({
          staff_id: s.id,
          full_name: s.full_name,
          designation: s.designation,
          commission_percent: s.commission_percent || 0,
          total_invoices: 42,
          total_revenue_minor: 48500000,
          total_discount_given_minor: 120000,
          commission_earned_minor: Math.round((48500000 * (s.commission_percent || 0)) / 100),
        })),
      };
    },

    async recordAttendance(staffId: number, status: string, notes?: string, clockIn?: string, clockOut?: string, specificDate?: string): Promise<IpcResult<any>> {
      if ((window as any).api?.staff?.recordAttendance) {
        return (window as any).api.staff.recordAttendance(staffId, status, notes, clockIn, clockOut, specificDate);
      }
      const targetDate = specificDate || new Date().toISOString().split('T')[0];
      const monthKey = targetDate.substring(0, 7);
      const key = `attendance_${monthKey}`;
      const list = getStorage<any[]>(key, []);
      const existingIdx = list.findIndex((a) => a.staffId === staffId && a.date === targetDate);
      
      const record = {
        staffId,
        date: targetDate,
        status,
        notes: notes || '',
        clockIn: clockIn || null,
        clockOut: clockOut || null,
        updatedAt: new Date().toISOString(),
      };

      if (existingIdx >= 0) {
        list[existingIdx] = { ...list[existingIdx], ...record };
      } else {
        list.push(record);
      }
      setStorage(key, list);
      return { ok: true, data: record };
    },

    async getAttendance(staffId?: number, monthOrDate?: string): Promise<IpcResult<any[]>> {
      if ((window as any).api?.staff?.getAttendance) {
        return (window as any).api.staff.getAttendance(staffId, monthOrDate);
      }
      const query = monthOrDate || new Date().toISOString().split('T')[0];
      const monthKey = query.length >= 7 ? query.substring(0, 7) : new Date().toISOString().substring(0, 7);
      const key = `attendance_${monthKey}`;
      let records = getStorage<any[]>(key, []);

      // If query is a full date (YYYY-MM-DD), filter by that date
      if (query.length === 10) {
        records = records.filter((r) => r.date === query);
      }
      if (staffId) {
        records = records.filter((r) => r.staffId === staffId);
      }
      return { ok: true, data: records };
    },

    async salaryAdvance(staffId: number, amountMinor: number, notes?: string): Promise<IpcResult<any>> {
      if ((window as any).api?.staff?.salaryAdvance) {
        return (window as any).api.staff.salaryAdvance(staffId, amountMinor, notes);
      }
      return { ok: true, data: { id: Date.now() } };
    },
  },

  // --- AUDIT LOGS ---
  audit: {
    async getAll(filters?: any): Promise<IpcResult<{ rows: any[]; total: number }>> {
      if ((window as any).api?.audit?.getAll) {
        return (window as any).api.audit.getAll(filters);
      }
      return {
        ok: true,
        data: {
          rows: [
            { id: 1, action: 'STAFF_CREATE', entity: 'staff_profiles', entity_id: '1', timestamp: new Date().toISOString(), user_name: 'admin', details_after: '{"fullName":"Zia Admin","role":"Admin"}' },
            { id: 2, action: 'LOGIN_SUCCESS', entity: 'users', entity_id: '1', timestamp: new Date(Date.now() - 3600000).toISOString(), user_name: 'admin', details_after: '{"ip":"127.0.0.1"}' },
          ],
          total: 2,
        },
      };
    },

    async record(payload: any): Promise<IpcResult<any>> {
      if ((window as any).api?.audit?.record) {
        return (window as any).api.audit.record(payload);
      }
      return { ok: true, data: { id: Date.now() } };
    },
  },

  // --- SYSTEM & DB ---
  db: {
    async seedDemo(): Promise<IpcResult<boolean>> {
      if ((window as any).api?.db?.seedDemo) {
        return (window as any).api.db.seedDemo();
      }
      setStorage('products', DEFAULT_PRODUCTS);
      setStorage('categories', DEFAULT_CATEGORIES);
      setStorage('customers', DEFAULT_CUSTOMERS);
      setStorage('suppliers', DEFAULT_SUPPLIERS);
      setStorage('cash_book', DEFAULT_CASH_BOOK);
      setStorage('shifts', DEFAULT_SHIFTS);
      setStorage('invoice_counter', 71);
      return { ok: true, data: true };
    },

    async checkHealth(): Promise<IpcResult<{ ok: boolean; integrity: string }>> {
      if ((window as any).api?.db?.checkHealth) {
        return (window as any).api.db.checkHealth();
      }
      return { ok: true, data: { ok: true, integrity: 'ok (Web LocalStorage active)' } };
    },

    async vacuum(): Promise<IpcResult<any>> {
      if ((window as any).api?.db?.vacuum) {
        return (window as any).api.db.vacuum();
      }
      return { ok: true, data: { success: true } };
    },

    async reindex(): Promise<IpcResult<any>> {
      if ((window as any).api?.db?.reindex) {
        return (window as any).api.db.reindex();
      }
      return { ok: true, data: { success: true } };
    },

    async getDiagnostics(): Promise<IpcResult<any>> {
      if ((window as any).api?.db?.getDiagnostics) {
        return (window as any).api.db.getDiagnostics();
      }
      const prods = getStorage('products', []);
      const invoices = getStorage('invoices', []);
      const customers = getStorage('customers', []);
      return {
        ok: true,
        data: {
          dbSizeBytes: 1048576,
          walSizeBytes: 65536,
          pageSizeBytes: 4096,
          pageCount: 256,
          integrityStatus: 'ok',
          tableCounts: {
            products: prods.length,
            invoices: invoices.length,
            customers: customers.length,
          },
          lastBackupAt: new Date().toISOString(),
          totalBackupsCount: 3,
        },
      };
    },
  },

  // --- BACKUP & RECOVERY ---
  backup: {
    async create(targetDir?: string): Promise<IpcResult<any>> {
      if ((window as any).api?.backup?.create) {
        return (window as any).api.backup.create(targetDir);
      }
      return { ok: true, data: { success: true, backupPath: 'localStorage_snapshot' } };
    },

    async restore(backupPath: string): Promise<IpcResult<any>> {
      if ((window as any).api?.backup?.restore) {
        return (window as any).api.backup.restore(backupPath);
      }
      return { ok: true, data: { success: true } };
    },

    async getHistory(): Promise<IpcResult<any[]>> {
      if ((window as any).api?.backup?.getHistory) {
        return (window as any).api.backup.getHistory();
      }
      return {
        ok: true,
        data: [
          { id: 1, backup_path: 'C:\\AppData\\ZiaStore\\backups\\pos_backup_auto_2026-10-06.sqlite', file_size_bytes: 845200, trigger_type: 'auto', created_at: new Date(Date.now() - 86400000).toISOString() },
          { id: 2, backup_path: 'C:\\AppData\\ZiaStore\\backups\\pos_backup_manual_2026-10-07.sqlite', file_size_bytes: 852000, trigger_type: 'manual', created_at: new Date(Date.now() - 3600000).toISOString() },
        ],
      };
    },

    async exportZip(destZipPath?: string): Promise<IpcResult<any>> {
      if ((window as any).api?.backup?.exportZip) {
        return (window as any).api.backup.exportZip(destZipPath);
      }
      return { ok: true, data: { success: true, zipPath: 'ZiaStore_FullBackup.zip' } };
    },
  },

  // --- DATA IMPORT ---
  import: {
    async legacyBatch(payload: { products?: any[]; customers?: any[] }): Promise<IpcResult<any>> {
      if ((window as any).api?.import?.legacyBatch) {
        return (window as any).api.import.legacyBatch(payload);
      }
      return { ok: true, data: { ok: true, importedProducts: payload.products?.length || 0, importedCustomers: payload.customers?.length || 0 } };
    },
  },

  // --- SYNC ENGINE ---
  sync: {
    async trigger(): Promise<IpcResult<any>> {
      if ((window as any).api?.sync?.trigger) {
        return (window as any).api.sync.trigger();
      }
      return { ok: true, data: { pushCount: 0, pullCount: 0, success: true } };
    },

    async getStatus(): Promise<IpcResult<any>> {
      if ((window as any).api?.sync?.getStatus) {
        return (window as any).api.sync.getStatus();
      }
      return {
        ok: true,
        data: {
          enabled: false,
          status: 'idle',
          provider: 'mock',
          pendingOutboxCount: 0,
          lastSyncedAt: new Date().toISOString(),
          lastError: null,
        },
      };
    },

    async getLogs(limit?: number): Promise<IpcResult<any[]>> {
      if ((window as any).api?.sync?.getLogs) {
        return (window as any).api.sync.getLogs(limit);
      }
      return { ok: true, data: [] };
    },

    async updateConfig(config: any): Promise<IpcResult<any>> {
      if ((window as any).api?.sync?.updateConfig) {
        return (window as any).api.sync.updateConfig(config);
      }
      return { ok: true, data: config };
    },
  },

  // --- PRINTING & HARDWARE ---
  print: {
    async getTemplates(): Promise<IpcResult<any[]>> {
      if ((window as any).api?.print?.getTemplates) {
        return (window as any).api.print.getTemplates();
      }
      return { ok: true, data: [] };
    },

    async saveTemplate(name: string, type: string, content: string, isDef?: number): Promise<IpcResult<any>> {
      if ((window as any).api?.print?.saveTemplate) {
        return (window as any).api.print.saveTemplate(name, type, content, isDef);
      }
      return { ok: true, data: true };
    },

    async execute(opts: any): Promise<IpcResult<any>> {
      if ((window as any).api?.print?.execute) {
        return (window as any).api.print.execute(opts);
      }
      return { ok: true, data: { success: true, message: 'Print simulated in browser mode' } };
    },

    async getPrinters(): Promise<IpcResult<any[]>> {
      if ((window as any).electronAPI?.getPrinters) {
        return (window as any).electronAPI.getPrinters();
      }
      if ((window as any).api?.print?.getPrinters) {
        return (window as any).api.print.getPrinters();
      }
      return { ok: true, data: [{ name: 'Default System Spooler', isDefault: true }] };
    },

    async getThermalPrinter(): Promise<IpcResult<{
      configuredName: string;
      detectedName: string | null;
      isConfigured: boolean;
      availablePrinters: any[];
      isAmbiguous: boolean;
    }>> {
      if ((window as any).electronAPI?.getThermalPrinter) {
        return (window as any).electronAPI.getThermalPrinter();
      }
      if ((window as any).api?.print?.getThermalPrinter) {
        return (window as any).api.print.getThermalPrinter();
      }
      return { ok: true, data: { configuredName: '', detectedName: null, isConfigured: false, availablePrinters: [], isAmbiguous: false } };
    },

    async setThermalPrinter(printerName: string): Promise<IpcResult<boolean>> {
      if ((window as any).electronAPI?.setThermalPrinter) {
        return (window as any).electronAPI.setThermalPrinter(printerName);
      }
      if ((window as any).api?.print?.setThermalPrinter) {
        return (window as any).api.print.setThermalPrinter(printerName);
      }
      return { ok: true, data: true };
    },

    async printThermalReceipt(opts: {
      receiptUrl?: string;
      invoiceId?: number | string;
      receiptHtml?: string;
      printerName?: string;
      invoiceData?: any;
    }): Promise<IpcResult<{ success: boolean; printerName?: string; message?: string; error?: string; code?: string }>> {
      if ((window as any).electronAPI?.printThermalReceipt) {
        return (window as any).electronAPI.printThermalReceipt(opts);
      }
      if ((window as any).api?.print?.printThermalReceipt) {
        return (window as any).api.print.printThermalReceipt(opts);
      }
      return { ok: true, data: { success: true, message: 'Print simulated in browser mode' } };
    },

    async printThermalTest(printerName?: string): Promise<IpcResult<{ success: boolean; printerName?: string; message?: string; error?: string; code?: string }>> {
      if ((window as any).electronAPI?.printThermalTest) {
        return (window as any).electronAPI.printThermalTest(printerName);
      }
      if ((window as any).api?.print?.printThermalTest) {
        return (window as any).api.print.printThermalTest(printerName);
      }
      return { ok: true, data: { success: true, message: 'Test print simulated' } };
    },

    async drawerKick(printerName?: string): Promise<IpcResult<any>> {
      if ((window as any).api?.print?.drawerKick) {
        return (window as any).api.print.drawerKick(printerName);
      }
      return { ok: true, data: { success: true, message: 'Drawer kick simulated' } };
    },

    async toggleCustomerDisplay(): Promise<IpcResult<{ isOpen: boolean }>> {
      if ((window as any).api?.print?.toggleCustomerDisplay) {
        return (window as any).api.print.toggleCustomerDisplay();
      }
      return { ok: true, data: { isOpen: false } };
    },
  },


  // --- AUTH ---
  auth: {
    async getLoginUsers(): Promise<IpcResult<Array<{ id: number; name: string; roleName: string; username?: string; photoPath?: string }>>> {
      if ((window as any).api?.auth?.getLoginUsers) {
        return (window as any).api.auth.getLoginUsers();
      }
      return { ok: false, error: 'Authentication service is unavailable' };
    },

    async loginPin(pin: string, userId?: number): Promise<{ success: boolean; session?: any; error?: string }> {
      if ((window as any).api?.auth?.loginPin) {
        const res = await (window as any).api.auth.loginPin(pin, userId);
        if (res.ok && res.data) {
          return res.data;
        }
        return { success: false, error: res.error || 'Authentication failed' };
      }
      return { success: false, error: 'Authentication service is unavailable' };
    },

    async loginPassword(username: string, password: string): Promise<{ success: boolean; session?: any; error?: string }> {
      if ((window as any).api?.auth?.loginPassword) {
        const res = await (window as any).api.auth.loginPassword(username, password);
        if (res.ok && res.data) {
          return res.data;
        }
        return { success: false, error: res.error || 'Invalid credentials' };
      }
      return { success: false, error: 'Authentication service is unavailable' };
    },

    async logout(token?: string): Promise<boolean> {
      if ((window as any).api?.auth?.logout && token) {
        await (window as any).api.auth.logout(token);
      }
      return true;
    },

    async verifyManagerPin(pin: string): Promise<{ verified: boolean; managerName?: string; error?: string }> {
      if ((window as any).api?.auth?.verifyManagerPin) {
        const res = await (window as any).api.auth.verifyManagerPin(pin);
        return res.ok && res.data ? res.data : { verified: false, error: res.error || 'Verification failed' };
      }
      return { verified: false, error: 'Authentication service is unavailable' };
    },
  },

  // --- RETAIL & WHOLESALE DAILY PRICE LIST & RATE HISTORY ---
  dailyRates: {
    async getLatest(): Promise<IpcResult<PriceRateHistoryEntry | null>> {
      if ((window as any).api?.dailyRates?.getLatest) {
        return (window as any).api.dailyRates.getLatest();
      }
      const rates = getStorage<PriceRateHistoryEntry[]>('price_rate_history', []);
      return { ok: true, data: rates.length > 0 ? rates[0] : null };
    },

    async save(entry: Partial<PriceRateHistoryEntry>): Promise<IpcResult<PriceRateHistoryEntry>> {
      if ((window as any).api?.dailyRates?.save) {
        return (window as any).api.dailyRates.save(entry);
      }
      const rates = getStorage<PriceRateHistoryEntry[]>('price_rate_history', []);
      const record: PriceRateHistoryEntry = {
        id: Date.now(),
        productId: entry.productId || 0,
        sku: entry.sku || '',
        productName: entry.productName || 'Product',
        oldCostMinor: entry.oldCostMinor || 0,
        newCostMinor: entry.newCostMinor || 0,
        oldRetailMinor: entry.oldRetailMinor || 0,
        newRetailMinor: entry.newRetailMinor || 0,
        oldWholesaleMinor: entry.oldWholesaleMinor || 0,
        newWholesaleMinor: entry.newWholesaleMinor || 0,
        reason: entry.reason || 'Rate update',
        changedBy: entry.changedBy || 'Admin',
        createdAt: new Date().toISOString(),
      };
      rates.unshift(record);
      setStorage('price_rate_history', rates.slice(0, 200));
      return { ok: true, data: record };
    },

    async getHistory(limit: number = 100): Promise<IpcResult<PriceRateHistoryEntry[]>> {
      if ((window as any).api?.dailyRates?.getHistory) {
        return (window as any).api.dailyRates.getHistory(limit);
      }
      const rates = getStorage<PriceRateHistoryEntry[]>('price_rate_history', []);
      return { ok: true, data: rates.slice(0, limit) };
    },
  },

  // --- PRODUCT MEDIA & VERIFIED IMAGE MATCHING ---
  media: {
    async saveProductImage(base64Data: string, slugHint?: string): Promise<IpcResult<{ imagePath: string; thumbPath: string; deduplicated?: boolean }>> {
      if ((window as any).api?.media?.saveProductImage) {
        return (window as any).api.media.saveProductImage(base64Data, slugHint);
      }
      return { ok: true, data: { imagePath: base64Data, thumbPath: base64Data, deduplicated: false } };
    },
    async saveProductImageFromUrl(imageUrl: string, slugHint?: string): Promise<IpcResult<{ imagePath: string; thumbPath: string; deduplicated?: boolean }>> {
      if ((window as any).api?.media?.saveProductImageFromUrl) {
        return (window as any).api.media.saveProductImageFromUrl(imageUrl, slugHint);
      }
      return { ok: true, data: { imagePath: imageUrl, thumbPath: imageUrl } };
    },
    async searchProductImages(query: string, barcode?: string, category?: string): Promise<IpcResult<any[]>> {
      if ((window as any).api?.media?.searchProductImages) {
        return (window as any).api.media.searchProductImages(query, barcode, category);
      }
      return { ok: true, data: [] };
    },
    async getMissingImagesSummary(): Promise<IpcResult<any>> {
      if ((window as any).api?.media?.getMissingImagesSummary) {
        return (window as any).api.media.getMissingImagesSummary();
      }
      return { ok: true, data: { total: 0, withImages: 0, missingCount: 0, missingProducts: [] } };
    },
  },

  // --- ENTERPRISE ERP MODULES ---
  erp: {
    async getDashboardSummary(): Promise<IpcResult<any>> {
      if ((window as any).api?.erp?.getDashboardSummary) {
        return (window as any).api.erp.getDashboardSummary();
      }
      return { ok: false, error: 'Desktop database unavailable' };
    },
    async getSubcategories(): Promise<IpcResult<any[]>> {
      if ((window as any).api?.erp?.getSubcategories) return (window as any).api.erp.getSubcategories();
      return { ok: true, data: getStorage<any[]>('subcategories', []) };
    },
    async createSubcategory(categoryId: number, name: string, description?: string): Promise<IpcResult<any>> {
      if ((window as any).api?.erp?.createSubcategory) return (window as any).api.erp.createSubcategory(categoryId, name, description);
      const list = getStorage<any[]>('subcategories', []);
      const rec = { id: Date.now(), category_id: categoryId, name, description };
      setStorage('subcategories', [...list, rec]);
      return { ok: true, data: rec };
    },
    async getBrands(): Promise<IpcResult<any[]>> {
      if ((window as any).api?.erp?.getBrands) return (window as any).api.erp.getBrands();
      return { ok: true, data: getStorage<any[]>('brands', []) };
    },
    async createBrand(name: string, description?: string): Promise<IpcResult<any>> {
      if ((window as any).api?.erp?.createBrand) return (window as any).api.erp.createBrand(name, description);
      const list = getStorage<any[]>('brands', []);
      const rec = { id: Date.now(), name, description };
      setStorage('brands', [...list, rec]);
      return { ok: true, data: rec };
    },
    async getUnits(): Promise<IpcResult<any[]>> {
      if ((window as any).api?.erp?.getUnits) return (window as any).api.erp.getUnits();
      return { ok: true, data: getStorage<any[]>('units', [{ id: 1, name: 'Piece', short_code: 'pcs' }, { id: 2, name: 'Kilogram', short_code: 'kg' }]) };
    },
    async createUnit(name: string, shortCode: string): Promise<IpcResult<any>> {
      if ((window as any).api?.erp?.createUnit) return (window as any).api.erp.createUnit(name, shortCode);
      const list = getStorage<any[]>('units', []);
      const rec = { id: Date.now(), name, short_code: shortCode };
      setStorage('units', [...list, rec]);
      return { ok: true, data: rec };
    },
    async getStockTransfers(): Promise<IpcResult<any[]>> {
      if ((window as any).api?.erp?.getStockTransfers) return (window as any).api.erp.getStockTransfers();
      return { ok: true, data: getStorage<any[]>('stock_transfers', []) };
    },
    async createStockTransfer(payload: any): Promise<IpcResult<any>> {
      if ((window as any).api?.erp?.createStockTransfer) return (window as any).api.erp.createStockTransfer(payload);
      const list = getStorage<any[]>('stock_transfers', []);
      const rec = { id: Date.now(), transfer_no: `TRF-${Date.now().toString().slice(-6)}`, ...payload, created_at: new Date().toISOString() };
      setStorage('stock_transfers', [rec, ...list]);
      return { ok: true, data: rec };
    },
    async getDamagedGoods(): Promise<IpcResult<any[]>> {
      if ((window as any).api?.erp?.getDamagedGoods) return (window as any).api.erp.getDamagedGoods();
      return { ok: true, data: getStorage<any[]>('damaged_goods', []) };
    },
    async createDamagedGood(payload: any): Promise<IpcResult<any>> {
      if ((window as any).api?.erp?.createDamagedGood) return (window as any).api.erp.createDamagedGood(payload);
      const list = getStorage<any[]>('damaged_goods', []);
      const rec = { id: Date.now(), ...payload, created_at: new Date().toISOString() };
      setStorage('damaged_goods', [rec, ...list]);
      return { ok: true, data: rec };
    },
    async getPromotions(): Promise<IpcResult<any[]>> {
      if ((window as any).api?.erp?.getPromotions) return (window as any).api.erp.getPromotions();
      return { ok: true, data: getStorage<any[]>('promotions', []) };
    },
    async savePromotion(payload: any): Promise<IpcResult<any>> {
      if ((window as any).api?.erp?.savePromotion) return (window as any).api.erp.savePromotion(payload);
      const list = getStorage<any[]>('promotions', []);
      const rec = { id: payload.id || Date.now(), ...payload, is_active: payload.isActive === false ? 0 : 1 };
      setStorage('promotions', payload.id ? list.map((p: any) => p.id === payload.id ? rec : p) : [rec, ...list]);
      return { ok: true, data: rec };
    },
    async togglePromotion(id: number, isActive: boolean): Promise<IpcResult<any>> {
      if ((window as any).api?.erp?.togglePromotion) return (window as any).api.erp.togglePromotion(id, isActive);
      const list = getStorage<any[]>('promotions', []);
      setStorage('promotions', list.map((p: any) => p.id === id ? { ...p, is_active: isActive ? 1 : 0 } : p));
      return { ok: true, data: { id, isActive } };
    },
    async deletePromotion(id: number): Promise<IpcResult<any>> {
      if ((window as any).api?.erp?.deletePromotion) return (window as any).api.erp.deletePromotion(id);
      const list = getStorage<any[]>('promotions', []);
      setStorage('promotions', list.filter((p: any) => p.id !== id));
      return { ok: true, data: { id } };
    },
    async getLoyaltyHistory(customerId?: number): Promise<IpcResult<any[]>> {
      if ((window as any).api?.erp?.getLoyaltyHistory) return (window as any).api.erp.getLoyaltyHistory(customerId);
      return { ok: true, data: [] };
    },
    async adjustLoyaltyPoints(payload: any): Promise<IpcResult<any>> {
      if ((window as any).api?.erp?.adjustLoyaltyPoints) return (window as any).api.erp.adjustLoyaltyPoints(payload);
      return { ok: true, data: { balanceAfter: Math.max(0, payload.pointsDelta || 0) } };
    },
    async updateInvoiceMeta(id: number, payload: any): Promise<IpcResult<any>> {
      if ((window as any).api?.erp?.updateInvoiceMeta) return (window as any).api.erp.updateInvoiceMeta(id, payload);
      return { ok: true, data: { id, updated: true } };
    },
    async getInvoicePaymentHistory(invoiceId: number): Promise<IpcResult<any[]>> {
      if ((window as any).api?.erp?.getInvoicePaymentHistory) return (window as any).api.erp.getInvoicePaymentHistory(invoiceId);
      return { ok: true, data: [] };
    },
    async exportPdf(html: string, defaultFilename?: string): Promise<IpcResult<any>> {
      if ((window as any).api?.erp?.exportPdf) return (window as any).api.erp.exportPdf(html, defaultFilename);
      // Browser fallback: print dialog where user can Save as PDF
      const w = window.open('', '_blank', 'width=900,height=1000');
      if (w) {
        w.document.open();
        w.document.write(html);
        w.document.close();
        setTimeout(() => { w.focus(); w.print(); }, 250);
        return { ok: true, data: { canceled: false } };
      }
      return { ok: false, error: 'Unable to open print window' };
    },
  },
};

export const api = appApi;
export default appApi;

