// shared/types.ts - Core types for Store Desktop App with sync & multi-currency support

export interface SyncFields {
  uuid?: string;
  updatedAt?: string;
  deletedAt?: string | null;
  deviceId?: string;
  syncState?: 'pending' | 'synced' | 'conflict';
}

export interface User extends SyncFields {
  id: number;
  username: string;
  name: string;
  roleId: number;
  role?: string;
  pin?: string;
  langPref?: string;
  themePref?: string;
  isActive: boolean;
  createdAt?: string;
}

export interface Role {
  id: number;
  name: string;
  description?: string;
}

export interface Permission {
  id: number;
  code: string;
  description?: string;
}

export interface Category extends SyncFields {
  id: number;
  name: string;
  color?: string;
  sortOrder: number;
  imageUrl?: string;
  isActive?: boolean;
  productCount?: number;
}

export interface Unit {
  id: number;
  name: string;
  shortCode: string;
}

export interface Brand {
  id: number;
  name: string;
  description?: string;
}

export interface Product extends SyncFields {
  id: number;
  sku: string;
  barcode: string;
  name: string;
  nameAlt?: string; // Urdu / regional title
  categoryId: number;
  categoryName?: string;
  brandId?: number;
  unitId?: number;
  unitName?: string; // e.g. 'pcs', 'kg', 'g', 'liter', 'pack', 'box'
  pricingType?: 'standard' | 'wholesale' | 'fixed_retail';
  costMinor: number; // Stored in minor units (paisa/cents)
  salePriceMinor: number; // Stored in minor units (Retail)
  wholesalePriceMinor?: number; // Wholesale price in minor units
  minPriceMinor?: number;
  taxRatePercent: number;
  trackStock: boolean;
  currentStock: number; // Can be decimal for kg (e.g. 142.5 kg)
  reorderLevel: number;
  isActive: boolean;
  image?: string;
  imagePath?: string;
  thumbPath?: string;
}

export interface ProductBarcode {
  id?: number;
  productId: number;
  barcode: string;
  description?: string;
}

export interface ProductVariant {
  id?: number;
  productId: number;
  variantName: string;
  sku: string;
  barcode?: string;
  priceDiffMinor: number;
  stock: number;
}

export interface StockBatch {
  id?: number;
  productId: number;
  batchNo: string;
  expiryDate?: string;
  qty: number;
  costMinor: number;
  createdAt?: string;
}

export interface Customer extends SyncFields {
  id: number;
  name: string;
  fatherName?: string;
  cnicNo?: string;
  cnicFrontImage?: string;
  cnicBackImage?: string;
  photoPath?: string;
  dob?: string;
  phone?: string;
  whatsapp?: string;
  address?: string;
  guarantorName?: string;
  guarantorPhone?: string;
  creditLimitMinor: number;
  dueDays?: number;
  openingBalanceMinor?: number;
  currentBalanceMinor: number;
  taxStatus: 'Filer' | 'Non-Filer';
  priceTier?: string;
  notes?: string;
  isActive: boolean;
  contacts?: CustomerContact[];
}

export interface CustomerContact {
  id: number;
  customerId: number;
  contactName: string;
  phone: string;
}

export interface Supplier extends SyncFields {
  id: number;
  name: string;
  companyName?: string;
  logoImage?: string;
  contactPersons?: string;
  phone?: string;
  email?: string;
  ntnStrn?: string;
  bankName?: string;
  bankAccountTitle?: string;
  bankIban?: string;
  address?: string;
  documents?: string;
  openingBalanceMinor: number;
  currentBalanceMinor: number;
  isActive: boolean;
}

export interface InvoiceItem {
  id?: string | number;
  invoiceId?: number;
  productId: number;
  barcode?: string;
  description: string;
  qty: number;
  rateMinor: number;
  costMinor: number;
  lineDiscountMinor: number;
  discountPercent?: number;
  rateType?: 'retail' | 'wholesale';
  retailRateMinor?: number;
  wholesaleRateMinor?: number;
  imagePath?: string;
  lineTaxMinor: number;
  lineTotalMinor: number;
}

export interface Invoice extends SyncFields {
  id?: number;
  invoiceNo: number;
  series: string;
  date: string;
  customerId: number;
  customerName?: string;
  status: 'draft' | 'completed' | 'held' | 'void' | 'returned';
  items: InvoiceItem[];
  totalQty: number;
  subTotalMinor: number;
  discountMinor: number;
  taxRatePercent: number;
  taxMinor: number;
  grandTotalMinor: number;
  paidMinor: number;
  balanceMinor: number;
  paymentType: 'cash' | 'card' | 'bank' | 'split' | 'credit' | 'wallet';
  paymentMethod?: 'cash' | 'card' | 'bank' | 'split' | 'credit' | 'wallet';
  cashReceivedMinor?: number;
  changeReturnedMinor?: number;
  userId?: number;
  registerSessionId?: number;
  notes?: string;
  createdAt?: string;
}

export interface HeldInvoice {
  id: string;
  heldAt: string;
  invoiceNo: number;
  customerId: number;
  customerName: string;
  totalQty: number;
  subTotalMinor?: number;
  discountMinor?: number;
  taxRatePercent?: number;
  grandTotalMinor: number;
  payloadJson?: string;
  items?: InvoiceItem[];
}

export interface PaymentDetails {
  invoiceId?: number;
  method: 'cash' | 'card' | 'bank' | 'split' | 'credit' | 'wallet';
  amountMinor: number;
  cashTenderedMinor?: number;
  changeDueMinor?: number;
  reference?: string;
  splitDetails?: {
    cashMinor?: number;
    cardMinor?: number;
    bankMinor?: number;
    creditMinor?: number;
  };
}

export interface SalesReturn extends SyncFields {
  id?: number;
  returnNo: string;
  invoiceId: number;
  customerId: number;
  totalRefundMinor: number;
  reason?: string;
  userId?: number;
  items: SalesReturnItem[];
  createdAt?: string;
}

export interface SalesReturnItem {
  id?: number;
  returnId?: number;
  productId: number;
  qty: number;
  rateMinor: number;
  refundMinor: number;
  restockItem: boolean;
}

export interface StockMovement {
  id?: number;
  productId: number;
  type: 'sale' | 'return' | 'purchase' | 'adjust' | 'transfer' | 'opening';
  qty: number;
  costMinor: number;
  refType: string;
  refId: string;
  userId?: number;
  notes?: string;
  createdAt?: string;
}

export interface RegisterSession {
  id: number;
  registerId: number;
  userId: number;
  openedAt: string;
  closedAt?: string;
  openingCashMinor: number;
  closingCashMinor?: number;
  expectedCashMinor?: number;
  differenceMinor?: number;
  notes?: string;
  status: 'open' | 'closed';
}

export interface StaffProfile extends SyncFields {
  id: number;
  photoPath?: string;
  fullName: string;
  fatherName?: string;
  cnicNo?: string;
  cnicFrontImage?: string;
  cnicBackImage?: string;
  dob?: string;
  gender?: string;
  phone?: string;
  address?: string;
  emergencyContact?: string;
  joinDate?: string;
  designation?: string;
  salaryMinor: number;
  commissionPercent?: number;
  documentsJson?: string;
  isActive: boolean;
}

export interface Device {
  id: string;
  name: string;
  tokenHash: string;
  ipAddress?: string;
  lastSeen?: string;
  revoked: boolean;
  createdAt?: string;
}

export interface BrandingSettings {
  id?: number;
  logoPath?: string;
  splashImage?: string;
  splashTagline?: string;
  splashBg?: string;
  splashDuration?: number;
  splashAnimation?: string;
  favicon?: string;
  updatedAt?: string;
}

export interface Account {
  id: number;
  code: string;
  name: string;
  type: 'Asset' | 'Liability' | 'Equity' | 'Revenue' | 'Expense';
  parentId?: number;
  balanceMinor: number;
  isActive: boolean;
}

export interface LedgerEntry {
  id?: number;
  partyType: 'customer' | 'supplier';
  partyId: number;
  date?: string;
  debitMinor: number;
  creditMinor: number;
  balanceAfterMinor: number;
  refType?: string;
  refId?: string;
  description?: string;
  createdAt?: string;
}

export interface CashBookEntry {
  id?: number;
  type: 'in' | 'out';
  amountMinor: number;
  category: string;
  note?: string;
  shiftId?: number;
  createdAt?: string;
}

export interface AuditLogEntry {
  id?: number;
  userId?: number;
  action: string;
  entity: string;
  entityId?: string;
  detailsBefore?: string;
  detailsAfter?: string;
  timestamp?: string;
}

export interface IpcResult<T = any> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface Settings {
  storeName: string;
  storePhone: string;
  storeAddress: string;
  currency: string;
  currencySymbol: string;
  defaultVatPercent: number;
  filerTaxDiscountPercent: number;
  enableSound: boolean;
  autoQtyDefault: boolean;
  darkTheme: boolean;
  rtlLayout: boolean;
  defaultCustomerId: number;
  allowNegativeStock?: boolean;
}

export interface Branding {
  id?: number;
  logoPath?: string;
  splashImage?: string;
  splashTagline?: string;
  splashBg?: string;
  splashDuration?: number;
  splashAnimation?: 'fade' | 'zoom' | 'none';
  favicon?: string;
  updatedAt?: string;
}

// ─── General Retail & Wholesale Price Rate History ───────────────────────────
export interface PriceRateHistoryEntry {
  id?: number;
  productId: number;
  sku?: string;
  productName: string;
  oldCostMinor: number;
  newCostMinor: number;
  oldRetailMinor: number;
  newRetailMinor: number;
  oldWholesaleMinor: number;
  newWholesaleMinor: number;
  reason?: string;
  changedBy?: string;
  createdAt?: string;
}
