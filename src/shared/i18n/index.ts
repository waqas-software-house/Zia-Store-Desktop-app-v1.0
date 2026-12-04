// src/shared/i18n/index.ts — Complete English + Urdu dictionary with RTL support
export type SupportedLanguage = 'en' | 'ur';

export interface I18nDictionary {
  // App
  appName: string;
  posTerminal: string;
  splashLoading: string;

  // Navigation
  stock: string;
  sales: string;
  purchase: string;
  accounts: string;
  cash: string;
  register: string;
  staff: string;
  customers: string;
  suppliers: string;
  contactUs: string;
  reports: string;
  settings: string;
  whatsapp: string;
  admin: string;
  products: string;
  payments: string;
  printManager: string;

  // POS
  newInvoice: string;
  reverseSale: string;
  holdInvoice: string;
  resumeInvoice: string;
  invoiceNo: string;
  searchProducts: string;
  autoQty: string;
  description: string;
  quantity: string;
  rate: string;
  total: string;
  discount: string;
  subTotal: string;
  vat: string;
  grandTotal: string;
  totalQty: string;
  addTax: string;
  readMode: string;
  filer: string;
  nonFiler: string;
  cashSale: string;
  addCustomer: string;
  customerInfo: string;
  credit: string;
  payment: string;
  receipt: string;
  resetCustomer: string;

  // Actions
  save: string;
  cancel: string;
  delete: string;
  search: string;
  edit: string;
  add: string;
  remove: string;
  confirm: string;
  close: string;
  print: string;
  export: string;
  refresh: string;
  back: string;
  next: string;
  previous: string;
  apply: string;

  // Status
  active: string;
  inactive: string;
  open: string;
  closed: string;
  pending: string;
  paid: string;
  unpaid: string;
  partial: string;
  voided: string;
  completed: string;
  inStock: string;
  lowStock: string;
  outOfStock: string;
  nearExpiry: string;
  expired: string;

  // Auth
  login: string;
  logout: string;
  enterPin: string;
  username: string;
  password: string;
  changeLanguage: string;
  lockScreen: string;

  // Register
  openRegister: string;
  closeRegister: string;
  openingCash: string;
  closingCash: string;
  xReport: string;
  zReport: string;

  // Fields
  name: string;
  phone: string;
  address: string;
  email: string;
  balance: string;
  creditLimit: string;
  notes: string;
  date: string;
  amount: string;
  category: string;
  brand: string;
  unit: string;
  sku: string;
  barcode: string;
  costPrice: string;
  salePrice: string;
  minPrice: string;
  reorderLevel: string;
  expiryDate: string;
  batchNo: string;
  taxStatus: string;

  // Misc
  all: string;
  none: string;
  yes: string;
  no: string;
  loading: string;
  noData: string;
  error: string;
  success: string;
  warning: string;
  info: string;
  currency: string;
  notifications: string;
  markAllRead: string;
  today: string;
  thisMonth: string;
  thisYear: string;
  from: string;
  to: string;
  profitLoss: string;
  revenue: string;
  expenses: string;
  profit: string;
  loss: string;
}

const en: I18nDictionary = {
  appName: 'Zia Store Malakand',
  posTerminal: 'POS Terminal',
  splashLoading: 'Loading, please wait…',
  stock: 'Stock',
  sales: 'Sales',
  purchase: 'Purchase',
  accounts: 'Accounts',
  cash: 'Cash',
  register: 'Register',
  staff: 'Staff',
  customers: 'Customers',
  suppliers: 'Suppliers',
  contactUs: 'Contact Us',
  reports: 'Reports',
  settings: 'Settings',
  whatsapp: 'WhatsApp',
  admin: 'Admin',
  products: 'Products',
  payments: 'Payments',
  printManager: 'Print Manager',
  newInvoice: 'New Invoice',
  reverseSale: 'Reverse Sale',
  holdInvoice: 'Hold Invoice',
  resumeInvoice: 'Resume Invoice',
  invoiceNo: 'Invoice No.',
  searchProducts: 'Search products…',
  autoQty: 'Auto Qty',
  description: 'Description',
  quantity: 'Qty',
  rate: 'Rate',
  total: 'Total',
  discount: 'Discount',
  subTotal: 'Sub Total',
  vat: 'VAT %',
  grandTotal: 'Grand Total',
  totalQty: 'Total Qty',
  addTax: 'Add Tax',
  readMode: 'Read Mode',
  filer: 'Filer',
  nonFiler: 'Non-Filer',
  cashSale: 'CASH SALE',
  addCustomer: 'Add Customer',
  customerInfo: 'Customer Info',
  credit: 'Credit',
  payment: 'Payment',
  receipt: 'Receipt',
  resetCustomer: 'Reset Customer',
  save: 'Save',
  cancel: 'Cancel',
  delete: 'Delete',
  search: 'Search',
  edit: 'Edit',
  add: 'Add',
  remove: 'Remove',
  confirm: 'Confirm',
  close: 'Close',
  print: 'Print',
  export: 'Export',
  refresh: 'Refresh',
  back: 'Back',
  next: 'Next',
  previous: 'Previous',
  apply: 'Apply',
  active: 'Active',
  inactive: 'Inactive',
  open: 'Open',
  closed: 'Closed',
  pending: 'Pending',
  paid: 'Paid',
  unpaid: 'Unpaid',
  partial: 'Partial',
  voided: 'Voided',
  completed: 'Completed',
  inStock: 'In Stock',
  lowStock: 'Low Stock',
  outOfStock: 'Out of Stock',
  nearExpiry: 'Near Expiry',
  expired: 'Expired',
  login: 'Login',
  logout: 'Logout',
  enterPin: 'Enter PIN',
  username: 'Username',
  password: 'Password',
  changeLanguage: 'Language',
  lockScreen: 'Lock Screen',
  openRegister: 'Open Register',
  closeRegister: 'Close Register',
  openingCash: 'Opening Cash',
  closingCash: 'Closing Cash',
  xReport: 'X Report',
  zReport: 'Z Report',
  name: 'Name',
  phone: 'Phone',
  address: 'Address',
  email: 'Email',
  balance: 'Balance',
  creditLimit: 'Credit Limit',
  notes: 'Notes',
  date: 'Date',
  amount: 'Amount',
  category: 'Category',
  brand: 'Brand',
  unit: 'Unit',
  sku: 'SKU',
  barcode: 'Barcode',
  costPrice: 'Cost Price',
  salePrice: 'Sale Price',
  minPrice: 'Min Price',
  reorderLevel: 'Reorder Level',
  expiryDate: 'Expiry Date',
  batchNo: 'Batch No.',
  taxStatus: 'Tax Status',
  all: 'All',
  none: 'None',
  yes: 'Yes',
  no: 'No',
  loading: 'Loading…',
  noData: 'No data available',
  error: 'Error',
  success: 'Success',
  warning: 'Warning',
  info: 'Info',
  currency: 'PKR',
  notifications: 'Notifications',
  markAllRead: 'Mark all read',
  today: 'Today',
  thisMonth: 'This Month',
  thisYear: 'This Year',
  from: 'From',
  to: 'To',
  profitLoss: 'Profit & Loss',
  revenue: 'Revenue',
  expenses: 'Expenses',
  profit: 'Profit',
  loss: 'Loss',
};

const ur: I18nDictionary = {
  appName: 'ضیاء اسٹور مالاکنڈ',
  posTerminal: 'پی او ایس ٹرمینل',
  splashLoading: 'لوڈ ہو رہا ہے، انتظار کریں…',
  stock: 'اسٹاک',
  sales: 'سیلز',
  purchase: 'خریداری',
  accounts: 'کھاتے',
  cash: 'کیش بک',
  register: 'رجسٹر',
  staff: 'اسٹاف',
  customers: 'گاہک',
  suppliers: 'سپلائرز',
  contactUs: 'رابطہ کریں',
  reports: 'رپورٹس',
  settings: 'ترتیبات',
  whatsapp: 'واٹس ایپ',
  admin: 'انتظامیہ',
  products: 'مصنوعات',
  payments: 'ادائیگیاں',
  printManager: 'پرنٹ منیجر',
  newInvoice: 'نیا بل',
  reverseSale: 'واپسی',
  holdInvoice: 'روکیں',
  resumeInvoice: 'دوبارہ شروع',
  invoiceNo: 'بل نمبر',
  searchProducts: 'مصنوعات تلاش کریں…',
  autoQty: 'خودکار مقدار',
  description: 'تفصیل',
  quantity: 'تعداد',
  rate: 'قیمت',
  total: 'کل',
  discount: 'چھوٹ',
  subTotal: 'ذیلی کل',
  vat: 'ویٹ %',
  grandTotal: 'میزان کل',
  totalQty: 'کل تعداد',
  addTax: 'ٹیکس لگائیں',
  readMode: 'ریڈ موڈ',
  filer: 'فائلر',
  nonFiler: 'نان فائلر',
  cashSale: 'نقد فروخت',
  addCustomer: 'گاہک شامل کریں',
  customerInfo: 'گاہک کی معلومات',
  credit: 'ادھار',
  payment: 'ادائیگی',
  receipt: 'رسید',
  resetCustomer: 'گاہک ہٹائیں',
  save: 'محفوظ کریں',
  cancel: 'منسوخ',
  delete: 'حذف کریں',
  search: 'تلاش کریں',
  edit: 'ترمیم',
  add: 'شامل کریں',
  remove: 'ہٹائیں',
  confirm: 'تصدیق کریں',
  close: 'بند کریں',
  print: 'پرنٹ کریں',
  export: 'برآمد کریں',
  refresh: 'تازہ کریں',
  back: 'واپس',
  next: 'آگے',
  previous: 'پیچھے',
  apply: 'لاگو کریں',
  active: 'فعال',
  inactive: 'غیر فعال',
  open: 'کھلا',
  closed: 'بند',
  pending: 'زیر التواء',
  paid: 'ادا شدہ',
  unpaid: 'غیر ادا شدہ',
  partial: 'جزوی',
  voided: 'منسوخ',
  completed: 'مکمل',
  inStock: 'دستیاب',
  lowStock: 'کم اسٹاک',
  outOfStock: 'ختم',
  nearExpiry: 'قریب میعاد',
  expired: 'میعاد ختم',
  login: 'لاگ اِن',
  logout: 'لاگ آؤٹ',
  enterPin: 'پن داخل کریں',
  username: 'صارف نام',
  password: 'پاس ورڈ',
  changeLanguage: 'زبان',
  lockScreen: 'اسکرین لاک',
  openRegister: 'رجسٹر کھولیں',
  closeRegister: 'رجسٹر بند کریں',
  openingCash: 'آغاز کیش',
  closingCash: 'اختتام کیش',
  xReport: 'ایکس رپورٹ',
  zReport: 'زیڈ رپورٹ',
  name: 'نام',
  phone: 'فون',
  address: 'پتہ',
  email: 'ای میل',
  balance: 'بیلنس',
  creditLimit: 'ادھار حد',
  notes: 'نوٹس',
  date: 'تاریخ',
  amount: 'رقم',
  category: 'زمرہ',
  brand: 'برانڈ',
  unit: 'اکائی',
  sku: 'ایس کے یو',
  barcode: 'بارکوڈ',
  costPrice: 'خریداری قیمت',
  salePrice: 'فروخت قیمت',
  minPrice: 'کم از کم قیمت',
  reorderLevel: 'دوبارہ آرڈر حد',
  expiryDate: 'میعاد ختم',
  batchNo: 'بیچ نمبر',
  taxStatus: 'ٹیکس اسٹیٹس',
  all: 'سب',
  none: 'کوئی نہیں',
  yes: 'ہاں',
  no: 'نہیں',
  loading: 'لوڈ ہو رہا ہے…',
  noData: 'کوئی ڈیٹا نہیں',
  error: 'خرابی',
  success: 'کامیابی',
  warning: 'خبردار',
  info: 'معلومات',
  currency: 'PKR',
  notifications: 'اطلاعات',
  markAllRead: 'سب پڑھا ہوا نشان کریں',
  today: 'آج',
  thisMonth: 'اس مہینے',
  thisYear: 'اس سال',
  from: 'سے',
  to: 'تک',
  profitLoss: 'نفع و نقصان',
  revenue: 'آمدنی',
  expenses: 'اخراجات',
  profit: 'نفع',
  loss: 'نقصان',
};

export const dictionaries: Record<SupportedLanguage, I18nDictionary> = { en, ur };

export function getTranslation(lang: SupportedLanguage, key: keyof I18nDictionary): string {
  return dictionaries[lang]?.[key] ?? dictionaries.en[key] ?? String(key);
}

export function isRtl(lang: SupportedLanguage): boolean {
  return lang === 'ur';
}
