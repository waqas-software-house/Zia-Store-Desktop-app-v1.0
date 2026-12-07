// shared/constants.ts - Constants, IPC channels, and keyboard shortcuts

export const IPC_CHANNELS = {
  // Products & Inventory
  PRODUCTS_GET_ALL: 'products:getAll',
  PRODUCTS_SEARCH: 'products:search',
  PRODUCTS_CREATE: 'products:create',
  PRODUCTS_UPDATE: 'products:update',
  PRODUCTS_DELETE: 'products:delete',

  // Categories
  CATEGORIES_GET_ALL: 'categories:getAll',
  CATEGORIES_CREATE: 'categories:create',

  // Invoices & Sales
  INVOICES_GET_NEXT_NO: 'invoices:getNextNo',
  INVOICES_CREATE: 'invoices:create',
  INVOICES_GET_BY_ID: 'invoices:getById',
  INVOICES_GET_RECENT: 'invoices:getRecent',
  INVOICES_REVERSE: 'invoices:reverse',
  INVOICES_VOID: 'invoices:void',
  INVOICES_MARK_DUPLICATE: 'invoices:markDuplicate',
  INVOICES_GET_ANALYSIS: 'invoices:getAnalysis',
  QUOTATIONS_GET_ALL: 'quotations:getAll',
  QUOTATIONS_CREATE: 'quotations:create',
  QUOTATIONS_CONVERT: 'quotations:convert',
  DELIVERY_NOTES_GET_ALL: 'deliveryNotes:getAll',
  DELIVERY_NOTES_CREATE: 'deliveryNotes:create',

  // Sales Returns & Credit Notes
  SALES_RETURNS_CREATE: 'salesReturns:create',
  SALES_RETURNS_GET_ALL: 'salesReturns:getAll',

  // Purchases
  PURCHASES_GET_ALL: 'purchases:getAll',
  PURCHASES_CREATE: 'purchases:create',
  PURCHASES_GET_BY_ID: 'purchases:getById',
  PURCHASES_RECEIVE_GRN: 'purchases:receiveGrn',
  PURCHASES_SUPPLIER_PAY: 'purchases:supplierPay',
  PURCHASES_RETURN: 'purchases:return',

  // Accounts & Ledgers
  ACCOUNTS_GET_CHART: 'accounts:getChart',
  ACCOUNTS_GET_LEDGER: 'accounts:getLedger',
  ACCOUNTS_GET_AGING: 'accounts:getAging',
  ACCOUNTS_GET_TRIAL_BALANCE: 'accounts:getTrialBalance',
  ACCOUNTS_GET_PROFIT_LOSS: 'accounts:getProfitLoss',
  ACCOUNTS_GET_BALANCE_SHEET: 'accounts:getBalanceSheet',
  ACCOUNTS_JOURNAL_CREATE: 'accounts:journalCreate',
  ACCOUNTS_RECEIVE_MULTI_INVOICE: 'accounts:receiveMultiInvoice',

  // Stock
  STOCK_ADJUST: 'stock:adjust',
  STOCK_GET_MOVEMENTS: 'stock:getMovements',
  STOCK_GET_BATCHES: 'stock:getBatches',
  STOCK_NEAR_EXPIRY: 'stock:nearExpiry',

  // Held Invoices
  HELD_GET_ALL: 'held:getAll',
  HELD_SAVE: 'held:save',
  HELD_DELETE: 'held:delete',

  // Customers
  CUSTOMERS_GET_ALL: 'customers:getAll',
  CUSTOMERS_CREATE: 'customers:create',
  CUSTOMERS_UPDATE: 'customers:update',
  CUSTOMERS_GET_SALES_INFO: 'customers:getSalesInfo',
  CUSTOMERS_GET_LEDGER: 'customers:getLedger',
  CUSTOMERS_GET_STATEMENT: 'customers:getStatement',

  // Suppliers
  SUPPLIERS_GET_ALL: 'suppliers:getAll',
  SUPPLIERS_CREATE: 'suppliers:create',
  SUPPLIERS_UPDATE: 'suppliers:update',

  // Staff & HR
  STAFF_GET_ALL: 'staff:getAll',
  STAFF_CREATE: 'staff:create',
  STAFF_UPDATE: 'staff:update',
  STAFF_DELETE: 'staff:delete',
  STAFF_GET_PAYROLL: 'staff:getPayroll',
  STAFF_PROCESS_PAYROLL: 'staff:processPayroll',
  STAFF_GET_PERFORMANCE: 'staff:getPerformance',
  ATTENDANCE_RECORD: 'attendance:record',
  ATTENDANCE_GET: 'attendance:get',
  SALARY_ADVANCE: 'salary:advance',

  // Audit Logs
  AUDIT_LOG_GET: 'audit:getAll',
  AUDIT_LOG_RECORD: 'audit:record',

  // Register & Sessions
  REGISTER_GET_CURRENT: 'register:getCurrent',
  REGISTER_OPEN: 'register:open',
  REGISTER_CLOSE: 'register:close',
  REGISTER_X_REPORT: 'register:xReport',
  REGISTER_Z_REPORT: 'register:zReport',
  REGISTER_CASH_IN_OUT: 'register:cashInOut',
  REGISTER_HANDOVER: 'register:handover',
  REGISTER_GET_RECONCILIATION: 'register:getReconciliation',

  // Cash Book & Accounts
  CASH_GET_BOOK: 'cash:getBook',
  CASH_RECORD_IN: 'cash:recordIn',
  CASH_RECORD_OUT: 'cash:recordOut',
  CASH_GET_ACCOUNTS: 'cash:getAccounts',
  CASH_TRANSFER: 'cash:transfer',

  // Reports
  REPORTS_SALES_SUMMARY: 'reports:salesSummary',
  REPORTS_TOP_PRODUCTS: 'reports:topProducts',
  REPORTS_PROFIT_LOSS: 'reports:profitLoss',
  REPORTS_LOW_STOCK: 'reports:lowStock',
  REPORTS_CUSTOMER_AGEING: 'reports:customerAgeing',
  REPORTS_DAILY_TREND: 'reports:dailyTrend',

  // Auth
  AUTH_GET_LOGIN_USERS: 'auth:getLoginUsers',
  AUTH_LOGIN_PIN: 'auth:loginPin',
  AUTH_LOGIN_PASSWORD: 'auth:loginPassword',
  AUTH_LOGOUT: 'auth:logout',
  AUTH_VERIFY_MANAGER_PIN: 'auth:verifyManagerPin',
  AUTH_GET_SESSION: 'auth:getSession',
  AUTH_GET_USERS: 'auth:getUsers',
  AUTH_CREATE_USER: 'auth:createUser',
  AUTH_UPDATE_USER: 'auth:updateUser',
  AUTH_GET_ROLES: 'auth:getRoles',
  AUTH_GET_PERMISSIONS: 'auth:getPermissions',
  AUTH_UPDATE_ROLE_PERMISSIONS: 'auth:updateRolePermissions',

  // Notifications
  NOTIFICATIONS_GET: 'notifications:get',
  NOTIFICATIONS_MARK_READ: 'notifications:markRead',
  NOTIFICATIONS_MARK_ALL_READ: 'notifications:markAllRead',
  NOTIFICATIONS_UNREAD_COUNT: 'notifications:unreadCount',

  // File Service
  FILE_SAVE_IMAGE: 'file:saveImage',
  FILE_DELETE: 'file:delete',
  FILE_CLEAN_ORPHANS: 'file:cleanOrphans',

  // Branding & Splash
  BRANDING_GET: 'branding:get',
  BRANDING_SAVE: 'branding:save',

  // Devices (Phone Scanners)
  DEVICES_GET_ALL: 'devices:getAll',
  DEVICES_REVOKE: 'devices:revoke',
  DEVICES_REGISTER: 'devices:register',
  DEVICES_GET_STATUS: 'devices:getStatus',

  // Sync Engine
  SYNC_TRIGGER: 'sync:trigger',
  SYNC_GET_STATUS: 'sync:getStatus',
  SYNC_GET_LOGS: 'sync:getLogs',
  SYNC_UPDATE_CONFIG: 'sync:updateConfig',

  // Printing & Hardware
  PRINT_GET_TEMPLATES: 'print:getTemplates',
  PRINT_SAVE_TEMPLATE: 'print:saveTemplate',
  PRINT_EXECUTE: 'print:execute',
  PRINT_GET_PRINTERS: 'print:getPrinters',
  PRINT_GET_THERMAL_PRINTER: 'print:getThermalPrinter',
  PRINT_SET_THERMAL_PRINTER: 'print:setThermalPrinter',
  PRINT_THERMAL_RECEIPT: 'print:thermalReceipt',
  PRINT_THERMAL_TEST: 'print:thermalTest',
  PRINT_DRAWER_KICK: 'print:drawerKick',
  PRINT_TOGGLE_CUSTOMER_DISPLAY: 'print:toggleCustomerDisplay',

  // Backup & Recovery
  BACKUP_CREATE: 'backup:create',
  BACKUP_RESTORE: 'backup:restore',
  BACKUP_GET_HISTORY: 'backup:getHistory',
  BACKUP_EXPORT_ZIP: 'backup:exportZip',

  // Settings & DB Maintenance
  SETTINGS_GET: 'settings:get',
  SETTINGS_SAVE: 'settings:save',
  DB_SEED_DEMO: 'db:seedDemo',
  DB_CHECK_HEALTH: 'db:checkHealth',
  DB_VACUUM: 'db:vacuum',
  DB_REINDEX: 'db:reindex',
  DB_GET_DIAGNOSTICS: 'db:getDiagnostics',

  // Retail & Wholesale Daily Price List & Rate History
  DAILY_RATES_GET_LATEST: 'dailyRates:getLatest',
  DAILY_RATES_SAVE: 'dailyRates:save',
  DAILY_RATES_GET_HISTORY: 'dailyRates:getHistory',

  // Legacy Data Import
  IMPORT_LEGACY_BATCH: 'import:legacyBatch',

  // Enterprise ERP Modules (Dashboard, Subcategories, Brands, Units, Transfers, Damaged, Promos, Loyalty, PDF)
  ERP_DASHBOARD_SUMMARY: 'erp:dashboardSummary',
  ERP_SUBCATEGORIES_GET_ALL: 'erp:subcategoriesGetAll',
  ERP_SUBCATEGORIES_CREATE: 'erp:subcategoriesCreate',
  ERP_BRANDS_GET_ALL: 'erp:brandsGetAll',
  ERP_BRANDS_CREATE: 'erp:brandsCreate',
  ERP_UNITS_GET_ALL: 'erp:unitsGetAll',
  ERP_UNITS_CREATE: 'erp:unitsCreate',
  ERP_STOCK_TRANSFERS_GET_ALL: 'erp:stockTransfersGetAll',
  ERP_STOCK_TRANSFERS_CREATE: 'erp:stockTransfersCreate',
  ERP_DAMAGED_GOODS_GET_ALL: 'erp:damagedGoodsGetAll',
  ERP_DAMAGED_GOODS_CREATE: 'erp:damagedGoodsCreate',
  ERP_PROMOTIONS_GET_ALL: 'erp:promotionsGetAll',
  ERP_PROMOTIONS_SAVE: 'erp:promotionsSave',
  ERP_PROMOTIONS_TOGGLE: 'erp:promotionsToggle',
  ERP_PROMOTIONS_DELETE: 'erp:promotionsDelete',
  ERP_LOYALTY_GET_HISTORY: 'erp:loyaltyGetHistory',
  ERP_LOYALTY_ADJUST: 'erp:loyaltyAdjust',
  ERP_INVOICE_UPDATE_META: 'erp:invoiceUpdateMeta',
  ERP_INVOICE_PAYMENT_HISTORY: 'erp:invoicePaymentHistory',
  ERP_EXPORT_PDF: 'erp:exportPdf',
} as const;

export const KEYBOARD_SHORTCUTS = {
  NEW_INVOICE: 'F1',
  EDIT_QTY: 'F2',
  SEARCH_PRODUCTS: 'F3',
  LINE_DISCOUNT: 'F4',
  HOLD_INVOICE: 'F8',
  PAYMENT: 'F10',
  CREDIT_SALE: 'F12',
  FINISH_PAYMENT: 'Ctrl+Enter',
  COMMAND_PALETTE: 'Ctrl+k',
  TOGGLE_READ_MODE: 'Alt+r',
  TOGGLE_AUTO_QTY: 'Alt+a',
} as const;

export const DEFAULT_SETTINGS = {
  storeName: 'Zia Store Malakand',
  storePhone: '+92 300 1234567',
  storeAddress: 'Main Bazaar, Malakand, KPK',
  currency: 'PKR',
  currencySymbol: 'Rs',
  defaultVatPercent: 0,
  filerTaxDiscountPercent: 0,
  enableSound: true,
  autoQtyDefault: false,
  darkTheme: false,
  rtlLayout: false,
  defaultCustomerId: 1, // CASH SALE
  allowNegativeStock: false,
  thermalPrinterName: '',
};
