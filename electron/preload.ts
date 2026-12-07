// electron/preload.ts — Typed, safe contextBridge API (contextIsolation ON, sandbox OFF)
import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '../shared/constants';
import type { IpcResult } from '../shared/types';

/** Safe invoke: always returns { ok, data } | { ok: false, error } */
async function invoke<T>(channel: string, ...args: unknown[]): Promise<IpcResult<T>> {
  try {
    return await ipcRenderer.invoke(channel, ...args);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'IPC invocation failed';
    return { ok: false, error: msg };
  }
}

export const api = {
  // ── Products ──────────────────────────────────────────────────────────────
  products: {
    getAll:  ()                              => invoke(IPC_CHANNELS.PRODUCTS_GET_ALL),
    search:  (q: string, catId?: number, barcode?: string) => invoke(IPC_CHANNELS.PRODUCTS_SEARCH, q, catId, barcode),
    create:  (data: unknown)                 => invoke(IPC_CHANNELS.PRODUCTS_CREATE, data),
    update:  (id: number, data: unknown)     => invoke(IPC_CHANNELS.PRODUCTS_UPDATE, id, data),
    delete:  (id: number)                    => invoke(IPC_CHANNELS.PRODUCTS_DELETE, id),
  },

  // ── Categories ────────────────────────────────────────────────────────────
  categories: {
    getAll:  ()                              => invoke(IPC_CHANNELS.CATEGORIES_GET_ALL),
    create:  (name: string, color?: string)  => invoke(IPC_CHANNELS.CATEGORIES_CREATE, name, color),
  },

  // ── Invoices ─────────────────────────────────────────────────────────────
  invoices: {
    getNextNo:    ()                                        => invoke<number>(IPC_CHANNELS.INVOICES_GET_NEXT_NO),
    create:       (payload: unknown)                        => invoke<{ invoiceId: number; invoiceNo: number }>(IPC_CHANNELS.INVOICES_CREATE, payload),
    getRecent:    ()                                        => invoke(IPC_CHANNELS.INVOICES_GET_RECENT),
    getById:      (id: number)                              => invoke(IPC_CHANNELS.INVOICES_GET_BY_ID, id),
    void:         (id: number, reason: string)              => invoke(IPC_CHANNELS.INVOICES_REVERSE, id, reason),
    getAnalysis:  (fromDate: string, toDate: string)        => invoke(IPC_CHANNELS.INVOICES_GET_ANALYSIS, fromDate, toDate),
    markDuplicate:(id: number)                              => invoke(IPC_CHANNELS.INVOICES_MARK_DUPLICATE, id),
  },

  // ── Quotations ────────────────────────────────────────────────────────────
  quotations: {
    getAll:   ()                  => invoke(IPC_CHANNELS.QUOTATIONS_GET_ALL),
    create:   (data: unknown)     => invoke(IPC_CHANNELS.QUOTATIONS_CREATE, data),
    convert:  (id: number)        => invoke(IPC_CHANNELS.QUOTATIONS_CONVERT, id),
  },

  // ── Delivery Notes ────────────────────────────────────────────────────────
  deliveryNotes: {
    getAll:   ()                  => invoke(IPC_CHANNELS.DELIVERY_NOTES_GET_ALL),
    create:   (data: unknown)     => invoke(IPC_CHANNELS.DELIVERY_NOTES_CREATE, data),
  },

  // ── Sales Returns ─────────────────────────────────────────────────────────
  salesReturns: {
    create:  (payload: unknown) => invoke(IPC_CHANNELS.SALES_RETURNS_CREATE, payload),
    getAll:  ()                 => invoke(IPC_CHANNELS.SALES_RETURNS_GET_ALL),
  },

  // ── Stock ─────────────────────────────────────────────────────────────────
  stock: {
    adjust:       (payload: unknown)       => invoke(IPC_CHANNELS.STOCK_ADJUST, payload),
    getMovements: (productId: number)      => invoke(IPC_CHANNELS.STOCK_GET_MOVEMENTS, productId),
    getBatches:   (productId: number)      => invoke(IPC_CHANNELS.STOCK_GET_BATCHES, productId),
    nearExpiry:   (daysAhead?: number)     => invoke(IPC_CHANNELS.STOCK_NEAR_EXPIRY, daysAhead),
  },

  // ── Held Invoices ─────────────────────────────────────────────────────────
  held: {
    getAll: ()              => invoke(IPC_CHANNELS.HELD_GET_ALL),
    save:   (held: unknown) => invoke(IPC_CHANNELS.HELD_SAVE, held),
    delete: (id: string)    => invoke(IPC_CHANNELS.HELD_DELETE, id),
  },

  // ── Customers ─────────────────────────────────────────────────────────────
  customers: {
    getAll:       ()                             => invoke(IPC_CHANNELS.CUSTOMERS_GET_ALL),
    create:       (data: unknown)                => invoke(IPC_CHANNELS.CUSTOMERS_CREATE, data),
    update:       (id: number, data: unknown)    => invoke(IPC_CHANNELS.CUSTOMERS_UPDATE, id, data),
    getSalesInfo: (customerId: number)           => invoke(IPC_CHANNELS.CUSTOMERS_GET_SALES_INFO, customerId),
    getLedger:    (customerId: number)           => invoke(IPC_CHANNELS.CUSTOMERS_GET_LEDGER, customerId),
    getStatement: (customerId: number, from?: string, to?: string) => invoke(IPC_CHANNELS.CUSTOMERS_GET_STATEMENT, customerId, from, to),
  },

  // ── Suppliers ─────────────────────────────────────────────────────────────
  suppliers: {
    getAll:  ()                          => invoke(IPC_CHANNELS.SUPPLIERS_GET_ALL),
    create:  (data: unknown)             => invoke(IPC_CHANNELS.SUPPLIERS_CREATE, data),
    update:  (id: number, data: unknown) => invoke(IPC_CHANNELS.SUPPLIERS_UPDATE, id, data),
  },

  // ── Purchases ─────────────────────────────────────────────────────────────
  purchases: {
    getAll:       ()                              => invoke(IPC_CHANNELS.PURCHASES_GET_ALL),
    create:       (data: unknown)                 => invoke(IPC_CHANNELS.PURCHASES_CREATE, data),
    getById:      (id: number)                    => invoke(IPC_CHANNELS.PURCHASES_GET_BY_ID, id),
    receiveGrn:   (id: number, items: unknown)    => invoke(IPC_CHANNELS.PURCHASES_RECEIVE_GRN, id, items),
    supplierPay:  (id: number, amountMinor: number, method: string) => invoke(IPC_CHANNELS.PURCHASES_SUPPLIER_PAY, id, amountMinor, method),
    return:       (payload: unknown)              => invoke(IPC_CHANNELS.PURCHASES_RETURN, payload),
  },

  // ── Accounts & Ledgers ────────────────────────────────────────────────────
  accounts: {
    getChart:            ()                          => invoke(IPC_CHANNELS.ACCOUNTS_GET_CHART),
    getLedger:           (accountId: number)         => invoke(IPC_CHANNELS.ACCOUNTS_GET_LEDGER, accountId),
    getAging:            (asOfDate?: string)         => invoke(IPC_CHANNELS.ACCOUNTS_GET_AGING, asOfDate),
    getTrialBalance:     (fromDate?: string, toDate?: string) => invoke(IPC_CHANNELS.ACCOUNTS_GET_TRIAL_BALANCE, fromDate, toDate),
    getProfitLoss:       (fromDate: string, toDate: string)   => invoke(IPC_CHANNELS.ACCOUNTS_GET_PROFIT_LOSS, fromDate, toDate),
    getBalanceSheet:     (asOfDate?: string)         => invoke(IPC_CHANNELS.ACCOUNTS_GET_BALANCE_SHEET, asOfDate),
    journalCreate:       (data: unknown)             => invoke(IPC_CHANNELS.ACCOUNTS_JOURNAL_CREATE, data),
    receiveMultiInvoice: (customerId: number, amountMinor: number, note?: string) =>
                           invoke(IPC_CHANNELS.ACCOUNTS_RECEIVE_MULTI_INVOICE, customerId, amountMinor, note),
  },

  // ── Staff & HR ─────────────────────────────────────────────────────────────
  staff: {
    getAll:          ()                                                            => invoke(IPC_CHANNELS.STAFF_GET_ALL),
    create:          (data: unknown)                                               => invoke(IPC_CHANNELS.STAFF_CREATE, data),
    update:          (id: number, data: unknown)                                   => invoke(IPC_CHANNELS.STAFF_UPDATE, id, data),
    delete:          (id: number)                                                  => invoke(IPC_CHANNELS.STAFF_DELETE, id),
    getPayroll:      (month?: string)                                              => invoke(IPC_CHANNELS.STAFF_GET_PAYROLL, month),
    processPayroll:  (staffId: number, month: string, method?: string, notes?: string) =>
                       invoke(IPC_CHANNELS.STAFF_PROCESS_PAYROLL, staffId, month, method, notes),
    getPerformance:  (range?: string)                                              => invoke(IPC_CHANNELS.STAFF_GET_PERFORMANCE, range),
    recordAttendance:(staffId: number, status: string, notes?: string, clockIn?: string, clockOut?: string, specificDate?: string) =>
                       invoke(IPC_CHANNELS.ATTENDANCE_RECORD, staffId, status, notes, clockIn, clockOut, specificDate),
    getAttendance:   (staffId?: number, month?: string)                            => invoke(IPC_CHANNELS.ATTENDANCE_GET, staffId, month),
    salaryAdvance:   (staffId: number, amountMinor: number, notes?: string)        =>
                       invoke(IPC_CHANNELS.SALARY_ADVANCE, staffId, amountMinor, notes),
  },

  // ── Audit Logs ─────────────────────────────────────────────────────────────
  audit: {
    getAll: (filters?: unknown) => invoke(IPC_CHANNELS.AUDIT_LOG_GET, filters),
    record: (payload: unknown)  => invoke(IPC_CHANNELS.AUDIT_LOG_RECORD, payload),
  },

  // ── Auth ──────────────────────────────────────────────────────────────────
  auth: {
    getLoginUsers:        ()                                                 => invoke(IPC_CHANNELS.AUTH_GET_LOGIN_USERS),
    loginPin:             (pin: string, userId?: number)                     => invoke(IPC_CHANNELS.AUTH_LOGIN_PIN, pin, userId),
    loginPassword:        (username: string, password: string)              => invoke(IPC_CHANNELS.AUTH_LOGIN_PASSWORD, username, password),
    logout:               (sessionToken: string)                             => invoke(IPC_CHANNELS.AUTH_LOGOUT, sessionToken),
    verifyManagerPin:     (pin: string)                                      => invoke(IPC_CHANNELS.AUTH_VERIFY_MANAGER_PIN, pin),
    getSession:           (token: string)                                    => invoke(IPC_CHANNELS.AUTH_GET_SESSION, token),
    getUsers:             (sessionToken: string)                             => invoke(IPC_CHANNELS.AUTH_GET_USERS, sessionToken),
    createUser:           (sessionToken: string, userData: unknown)          => invoke(IPC_CHANNELS.AUTH_CREATE_USER, sessionToken, userData),
    getRoles:             ()                                                 => invoke(IPC_CHANNELS.AUTH_GET_ROLES),
    getPermissions:       ()                                                 => invoke(IPC_CHANNELS.AUTH_GET_PERMISSIONS),
    updateRolePermissions:(sessionToken: string, roleId: number, perms: string[]) =>
                            invoke(IPC_CHANNELS.AUTH_UPDATE_ROLE_PERMISSIONS, sessionToken, roleId, perms),
  },

  // ── Devices (Phone Scanners) ───────────────────────────────────────────────
  devices: {
    getAll:    ()                                          => invoke(IPC_CHANNELS.DEVICES_GET_ALL),
    register:  (id: string, name: string, token: string)  => invoke(IPC_CHANNELS.DEVICES_REGISTER, id, name, token),
    revoke:    (id: string)                               => invoke(IPC_CHANNELS.DEVICES_REVOKE, id),
    getStatus: ()                                         => invoke(IPC_CHANNELS.DEVICES_GET_STATUS),
  },

  // ── Scanner (Realtime Barcode Push) ───────────────────────────────────────
  scanner: {
    onScan: (callback: (barcode: string, deviceId: string) => void) => {
      const listener = (_event: any, data: { barcode: string; deviceId: string }) => {
        callback(data.barcode, data.deviceId);
      };
      ipcRenderer.on('scanner:scan', listener);
      return () => {
        ipcRenderer.removeListener('scanner:scan', listener);
      };
    },
    offScan: () => {
      ipcRenderer.removeAllListeners('scanner:scan');
    },
    simulateScan: (barcode: string) => invoke('scanner:simulate', barcode),
  },

  // ── Register Sessions ─────────────────────────────────────────────────────
  register: {
    getCurrent:       ()                                                     => invoke(IPC_CHANNELS.REGISTER_GET_CURRENT),
    open:             (openingCashMinor: number, cashierName?: string, denominationsJson?: string) => invoke(IPC_CHANNELS.REGISTER_OPEN, openingCashMinor, cashierName, denominationsJson),
    close:            (sessionId: number, closingCashMinor: number, notes?: string, denominationsJson?: string, isBlindClosed?: boolean) =>
                        invoke(IPC_CHANNELS.REGISTER_CLOSE, sessionId, closingCashMinor, notes, denominationsJson, isBlindClosed),
    cashInOut:        (type: 'in' | 'out', amountMinor: number, reason: string) =>
                        invoke(IPC_CHANNELS.REGISTER_CASH_IN_OUT, type, amountMinor, reason),
    handover:         (handoverNotes: string, incomingCashier: string)      => invoke(IPC_CHANNELS.REGISTER_HANDOVER, handoverNotes, incomingCashier),
    getReconciliation:(sessionId?: number)                                   => invoke(IPC_CHANNELS.REGISTER_GET_RECONCILIATION, sessionId),
    xReport:          (sessionId: number)                                    => invoke(IPC_CHANNELS.REGISTER_X_REPORT, sessionId),
    zReport:          (sessionId: number, closingCashMinor: number)          => invoke(IPC_CHANNELS.REGISTER_Z_REPORT, sessionId, closingCashMinor),
  },

  // ── Cash Book & Bank Accounts ─────────────────────────────────────────────
  cash: {
    getBook:      (limit?: number, shiftId?: number)                   => invoke(IPC_CHANNELS.CASH_GET_BOOK, limit, shiftId),
    recordIn:     (amountMinor: number, category: string, note?: string, shiftId?: number) =>
                    invoke(IPC_CHANNELS.CASH_RECORD_IN, amountMinor, category, note, shiftId),
    recordOut:    (amountMinor: number, category: string, note?: string, shiftId?: number) =>
                    invoke(IPC_CHANNELS.CASH_RECORD_OUT, amountMinor, category, note, shiftId),
    getAccounts:  ()                                                    => invoke(IPC_CHANNELS.CASH_GET_ACCOUNTS),
    transfer:     (payload: unknown)                                    => invoke(IPC_CHANNELS.CASH_TRANSFER, payload),
  },

  // ── Reports ───────────────────────────────────────────────────────────────
  reports: {
    salesSummary:    (fromDate: string, toDate: string)      => invoke(IPC_CHANNELS.REPORTS_SALES_SUMMARY, fromDate, toDate),
    topProducts:     (fromDate: string, toDate: string, limit?: number) => invoke(IPC_CHANNELS.REPORTS_TOP_PRODUCTS, fromDate, toDate, limit),
    profitLoss:      (fromDate: string, toDate: string)      => invoke(IPC_CHANNELS.REPORTS_PROFIT_LOSS, fromDate, toDate),
    lowStock:        (threshold?: number)                    => invoke(IPC_CHANNELS.REPORTS_LOW_STOCK, threshold),
    customerAgeing:  (asOfDate?: string)                     => invoke(IPC_CHANNELS.REPORTS_CUSTOMER_AGEING, asOfDate),
    dailyTrend:      (days?: number)                         => invoke(IPC_CHANNELS.REPORTS_DAILY_TREND, days),
  },

  // ── Notifications ─────────────────────────────────────────────────────────
  notifications: {
    get:          (unreadOnly?: boolean) => invoke(IPC_CHANNELS.NOTIFICATIONS_GET, unreadOnly),
    markRead:     (id: number)           => invoke(IPC_CHANNELS.NOTIFICATIONS_MARK_READ, id),
    markAllRead:  ()                     => invoke(IPC_CHANNELS.NOTIFICATIONS_MARK_ALL_READ),
    unreadCount:  ()                     => invoke(IPC_CHANNELS.NOTIFICATIONS_UNREAD_COUNT),
  },

  // ── File Service ──────────────────────────────────────────────────────────
  file: {
    saveImage:   (base64: string, purpose: string, existingPath?: string) =>
                   invoke(IPC_CHANNELS.FILE_SAVE_IMAGE, base64, purpose, existingPath),
    delete:      (filePath: string) => invoke(IPC_CHANNELS.FILE_DELETE, filePath),
    cleanOrphans:()                 => invoke(IPC_CHANNELS.FILE_CLEAN_ORPHANS),
  },

  // ── Branding ──────────────────────────────────────────────────────────────
  branding: {
    get:  ()              => invoke(IPC_CHANNELS.BRANDING_GET),
    save: (data: unknown) => invoke(IPC_CHANNELS.BRANDING_SAVE, data),
  },

  // ── Settings ──────────────────────────────────────────────────────────────
  settings: {
    get:  ()                                     => invoke<Record<string, string>>(IPC_CHANNELS.SETTINGS_GET),
    save: (settings: Record<string, string>)     => invoke(IPC_CHANNELS.SETTINGS_SAVE, settings),
  },

  // ── Backup ────────────────────────────────────────────────────────────────
  backup: {
    create:     (targetDir?: string)  => invoke(IPC_CHANNELS.BACKUP_CREATE, targetDir),
    restore:    (backupPath: string)  => invoke(IPC_CHANNELS.BACKUP_RESTORE, backupPath),
    getHistory: ()                    => invoke(IPC_CHANNELS.BACKUP_GET_HISTORY),
    exportZip:  (destZipPath?: string)=> invoke(IPC_CHANNELS.BACKUP_EXPORT_ZIP, destZipPath),
  },

  // ── Sync Engine ───────────────────────────────────────────────────────────
  sync: {
    trigger:      ()               => invoke(IPC_CHANNELS.SYNC_TRIGGER),
    getStatus:    ()               => invoke(IPC_CHANNELS.SYNC_GET_STATUS),
    getLogs:      (limit?: number) => invoke(IPC_CHANNELS.SYNC_GET_LOGS, limit),
    updateConfig: (config: unknown)=> invoke(IPC_CHANNELS.SYNC_UPDATE_CONFIG, config),
  },

  // ── Printing & Hardware ───────────────────────────────────────────────────
  print: {
    getTemplates:          ()                                                            => invoke(IPC_CHANNELS.PRINT_GET_TEMPLATES),
    saveTemplate:          (name: string, type: string, content: string, isDef?: number) => invoke(IPC_CHANNELS.PRINT_SAVE_TEMPLATE, name, type, content, isDef),
    execute:               (opts: unknown)                                               => invoke(IPC_CHANNELS.PRINT_EXECUTE, opts),
    silent:                (opts: unknown)                                               => invoke(IPC_CHANNELS.PRINT_EXECUTE, opts),
    getPrinters:           ()                                                            => invoke(IPC_CHANNELS.PRINT_GET_PRINTERS),
    getThermalPrinter:     ()                                                            => invoke(IPC_CHANNELS.PRINT_GET_THERMAL_PRINTER),
    setThermalPrinter:     (printerName: string)                                         => invoke(IPC_CHANNELS.PRINT_SET_THERMAL_PRINTER, printerName),
    printThermalReceipt:   (opts: unknown)                                               => invoke(IPC_CHANNELS.PRINT_THERMAL_RECEIPT, opts),
    printThermalTest:      (printerName?: string)                                        => invoke(IPC_CHANNELS.PRINT_THERMAL_TEST, printerName),
    drawerKick:            (printerName?: string)                                        => invoke(IPC_CHANNELS.PRINT_DRAWER_KICK, printerName),
    toggleCustomerDisplay: ()                                                            => invoke(IPC_CHANNELS.PRINT_TOGGLE_CUSTOMER_DISPLAY),
  },

  // ── DB Utilities & Diagnostics ───────────────────────────────────────────
  db: {
    seedDemo:       () => invoke(IPC_CHANNELS.DB_SEED_DEMO),
    checkHealth:    () => invoke(IPC_CHANNELS.DB_CHECK_HEALTH),
    vacuum:         () => invoke(IPC_CHANNELS.DB_VACUUM),
    reindex:        () => invoke(IPC_CHANNELS.DB_REINDEX),
    getDiagnostics: () => invoke(IPC_CHANNELS.DB_GET_DIAGNOSTICS),
  },

  // ── Retail & Wholesale Daily Price List & Rate History ───────────────────
  dailyRates: {
    getLatest:  ()                  => invoke(IPC_CHANNELS.DAILY_RATES_GET_LATEST),
    save:       (rate: unknown)     => invoke(IPC_CHANNELS.DAILY_RATES_SAVE, rate),
    getHistory: (limit?: number)    => invoke(IPC_CHANNELS.DAILY_RATES_GET_HISTORY, limit),
  },

  // ── Legacy Data Import ───────────────────────────────────────────────────
  import: {
    legacyBatch: (payload: unknown) => invoke(IPC_CHANNELS.IMPORT_LEGACY_BATCH, payload),
  },

  // ── Product Media & Verified Image Matching ──────────────────────────────
  media: {
    saveProductImage:        (base64Data: string, slugHint?: string) => ipcRenderer.invoke('media:saveProductImage', base64Data, slugHint),
    saveProductImageFromUrl: (imageUrl: string, slugHint?: string) => ipcRenderer.invoke('media:saveProductImageFromUrl', imageUrl, slugHint),
    searchProductImages:     (query: string, barcode?: string, category?: string) => ipcRenderer.invoke('media:searchProductImages', query, barcode, category),
    getMissingImagesSummary: () => ipcRenderer.invoke('media:getMissingImagesSummary'),
  },

  // ── Native & Custom Desktop Application Menu Bar ─────────────────────────
  menu: {
    syncState: (state: unknown) => ipcRenderer.invoke('menu:syncState', state),
    windowCommand: (command: string) => ipcRenderer.invoke('menu:windowCommand', command),
    onAction: (callback: (payload: any) => void) => {
      const listener = (_event: unknown, payload: any) => callback(payload);
      ipcRenderer.on('menu:action', listener);
      return () => ipcRenderer.removeListener('menu:action', listener);
    },
  },

  // ── Enterprise ERP Modules ───────────────────────────────────────────────
  erp: {
    getDashboardSummary:     () => invoke(IPC_CHANNELS.ERP_DASHBOARD_SUMMARY),
    getSubcategories:        () => invoke(IPC_CHANNELS.ERP_SUBCATEGORIES_GET_ALL),
    createSubcategory:       (categoryId: number, name: string, description?: string) => invoke(IPC_CHANNELS.ERP_SUBCATEGORIES_CREATE, categoryId, name, description),
    getBrands:               () => invoke(IPC_CHANNELS.ERP_BRANDS_GET_ALL),
    createBrand:             (name: string, description?: string) => invoke(IPC_CHANNELS.ERP_BRANDS_CREATE, name, description),
    getUnits:                () => invoke(IPC_CHANNELS.ERP_UNITS_GET_ALL),
    createUnit:              (name: string, shortCode: string) => invoke(IPC_CHANNELS.ERP_UNITS_CREATE, name, shortCode),
    getStockTransfers:       () => invoke(IPC_CHANNELS.ERP_STOCK_TRANSFERS_GET_ALL),
    createStockTransfer:     (payload: unknown) => invoke(IPC_CHANNELS.ERP_STOCK_TRANSFERS_CREATE, payload),
    getDamagedGoods:         () => invoke(IPC_CHANNELS.ERP_DAMAGED_GOODS_GET_ALL),
    createDamagedGood:       (payload: unknown) => invoke(IPC_CHANNELS.ERP_DAMAGED_GOODS_CREATE, payload),
    getPromotions:           () => invoke(IPC_CHANNELS.ERP_PROMOTIONS_GET_ALL),
    savePromotion:           (payload: unknown) => invoke(IPC_CHANNELS.ERP_PROMOTIONS_SAVE, payload),
    togglePromotion:         (id: number, isActive: boolean) => invoke(IPC_CHANNELS.ERP_PROMOTIONS_TOGGLE, id, isActive),
    deletePromotion:         (id: number) => invoke(IPC_CHANNELS.ERP_PROMOTIONS_DELETE, id),
    getLoyaltyHistory:       (customerId?: number) => invoke(IPC_CHANNELS.ERP_LOYALTY_GET_HISTORY, customerId),
    adjustLoyaltyPoints:     (payload: unknown) => invoke(IPC_CHANNELS.ERP_LOYALTY_ADJUST, payload),
    updateInvoiceMeta:       (id: number, payload: unknown) => invoke(IPC_CHANNELS.ERP_INVOICE_UPDATE_META, id, payload),
    getInvoicePaymentHistory:(invoiceId: number) => invoke(IPC_CHANNELS.ERP_INVOICE_PAYMENT_HISTORY, invoiceId),
    exportPdf:               (html: string, defaultFilename?: string) => invoke(IPC_CHANNELS.ERP_EXPORT_PDF, html, defaultFilename),
  },
};

export const electronAPI = {
  getPrinters:         ()                    => invoke(IPC_CHANNELS.PRINT_GET_PRINTERS),
  getThermalPrinter:   ()                    => invoke(IPC_CHANNELS.PRINT_GET_THERMAL_PRINTER),
  setThermalPrinter:   (printerName: string) => invoke(IPC_CHANNELS.PRINT_SET_THERMAL_PRINTER, printerName),
  printThermalReceipt: (opts: unknown)       => invoke(IPC_CHANNELS.PRINT_THERMAL_RECEIPT, opts),
  printThermalTest:    (printerName?: string)=> invoke(IPC_CHANNELS.PRINT_THERMAL_TEST, printerName),
};

contextBridge.exposeInMainWorld('api', api);
contextBridge.exposeInMainWorld('electronAPI', electronAPI);

export type WindowApi = typeof api;
export type WindowElectronApi = typeof electronAPI;
