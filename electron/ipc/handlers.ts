// electron/ipc/handlers.ts — Typed, Zod-validated IPC handlers with permission guards
import { ipcMain, BrowserWindow, dialog } from 'electron';
import fs from 'fs';
import log from 'electron-log';
import { getDb } from '../db/database';
import { seedDemoData } from '../db/seed';
import { IPC_CHANNELS } from '../../shared/constants';
import { ProductRepository } from '../db/repositories/productRepository';
import { CustomerRepository } from '../db/repositories/customerRepository';
import { InvoiceRepository } from '../db/repositories/invoiceRepository';
import { createStockService } from '../services/stockService';
import { createInvoiceService } from '../services/invoiceService';
import { createProductService } from '../services/productService';
import { createAuthService, type UserSession } from '../services/authService';
import { createPricingService } from '../services/pricingService';
import { createTaxService } from '../services/taxService';
import { createPaymentService } from '../services/paymentService';
import { createLedgerService } from '../services/ledgerService';
import { createCashService } from '../services/cashService';
import { createReportService } from '../services/reportService';
import { createNotificationService } from '../services/notificationService';
import { createAttendanceService } from '../services/attendanceService';
import { createPayrollService } from '../services/payrollService';
import { createFileService } from '../services/fileService';
import { searchVerifiedProductImages } from '../services/productImageMatcher';
import path from 'path';
import {
  createDatabaseBackup,
  restoreDatabase,
  exportFullBackupZip,
  getDatabaseDiagnostics,
  vacuumDatabase,
  reindexDatabase,
} from '../backup/backupService';
import { getDatabasePath } from '../db/database';
import { createDeviceManager } from '../devices/deviceManager';
import { createSyncEngine } from '../sync/syncEngine';
import { createPrintService } from '../printing/printService';
import os from 'os';
import {
  CreateInvoicePayloadSchema,
  StockAdjustPayloadSchema,
  SalesReturnPayloadSchema,
  CustomerSchema,
  ProductSchema,
} from '../../shared/validators';

// ─── Global auth instance (shared across handler calls) ───────────────────────
let authServiceInstance: ReturnType<typeof createAuthService> | null = null;
function getAuthService() {
  if (!authServiceInstance) authServiceInstance = createAuthService(getDb());
  return authServiceInstance;
}

export function registerIpcHandlers() {
  const db = getDb();

  // ─── Services ─────────────────────────────────────────────────────────────
  const productRepo = new ProductRepository(db);
  const customerRepo = new CustomerRepository(db);
  const invoiceRepo  = new InvoiceRepository(db);
  const stockSvc     = createStockService(db);
  const invoiceSvc   = createInvoiceService(db);
  const productSvc   = createProductService(db);
  const authSvc      = createAuthService(db);
  // Store singleton for cross-handler access
  authServiceInstance = authSvc;
  const pricingSvc   = createPricingService(db);
  const taxSvc       = createTaxService(db);
  const paymentSvc   = createPaymentService(db);
  const ledgerSvc    = createLedgerService(db);
  const cashSvc      = createCashService(db);
  const reportSvc    = createReportService(db);
  const notifSvc    = createNotificationService(db);
  const attendanceSvc = createAttendanceService(db);
  const fileSvc      = createFileService(db);
  const deviceMgr    = createDeviceManager(db);
  const syncEngine   = createSyncEngine(db);
  const printSvc     = createPrintService(db);

  // Start scanner HTTP + WebSocket server on port 8765
  const scannerPort  = deviceMgr.startScannerServer(8765);
  log.info(`[DeviceManager] Scanner server started on port ${scannerPort}`);

  // Register scanner scan listener to push to all active BrowserWindow windows
  deviceMgr.onScan((barcode, deviceId) => {
    try {
      const { BrowserWindow } = require('electron');
      const wins = BrowserWindow.getAllWindows();
      for (const win of wins) {
        if (!win.isDestroyed()) {
          win.webContents.send('scanner:scan', { barcode, deviceId });
        }
      }
    } catch (e: any) {
      log.warn('[DeviceManager] Error forwarding scan to renderer window:', e?.message);
    }
  });

  // ─── Handler factory: wraps result in {ok, data} | {ok:false, error} ───────
  const handle = <T = any>(
    channel: string,
    fn: (event: Electron.IpcMainInvokeEvent, ...args: any[]) => T | Promise<T>
  ) => {
    ipcMain.handle(channel, async (event, ...args) => {
      try {
        const result = await fn(event, ...args);
        return { ok: true, data: result };
      } catch (err: any) {
        console.error(`[IPC Error] ${channel}:`, err?.message ?? err);
        return { ok: false, error: err?.message ?? 'Internal error' };
      }
    });
  };

  // ─── Permission-guarded handler factory ────────────────────────────────────
  const guardedHandle = <T = any>(
    channel: string,
    requiredPermission: string,
    fn: (event: Electron.IpcMainInvokeEvent, session: UserSession, ...args: any[]) => T | Promise<T>
  ) => {
    ipcMain.handle(channel, async (event, sessionToken: string, ...args) => {
      try {
        const session = authSvc.getSession(sessionToken);
        if (!session) {
          return { ok: false, error: 'Authentication required. Please log in.' };
        }
        if (!authSvc.hasPermission(session, requiredPermission)) {
          return { ok: false, error: `Permission denied: ${requiredPermission}`, permissionDenied: true };
        }
        const result = await fn(event, session, ...args);
        return { ok: true, data: result };
      } catch (err: any) {
        console.error(`[IPC Error] ${channel}:`, err?.message ?? err);
        return { ok: false, error: err?.message ?? 'Internal error' };
      }
    });
  };

  // ==========================================================================
  // AUTH
  // ==========================================================================
  handle(IPC_CHANNELS.AUTH_GET_LOGIN_USERS, () => {
    try {
      let adminRole = db.prepare("SELECT id FROM roles WHERE name = 'Admin'").get() as any;
      if (!adminRole) {
        adminRole = { id: db.prepare("INSERT INTO roles (name, description) VALUES ('Admin', 'System Administrator')").run().lastInsertRowid };
      }
      let managerRole = db.prepare("SELECT id FROM roles WHERE name = 'Manager'").get() as any;
      if (!managerRole) {
        managerRole = { id: db.prepare("INSERT INTO roles (name, description) VALUES ('Manager', 'Store Manager')").run().lastInsertRowid };
      }
      let cashierRole = db.prepare("SELECT id FROM roles WHERE name = 'Cashier'").get() as any;
      if (!cashierRole) {
        cashierRole = { id: db.prepare("INSERT INTO roles (name, description) VALUES ('Cashier', 'POS Cashier')").run().lastInsertRowid };
      }

      db.prepare(`
        INSERT OR IGNORE INTO users (id, username, name, role_id, pin, lang_pref, theme_pref, is_active)
        VALUES (1, 'admin', 'Zia Admin', ?, '1234', 'en', 'light', 1)
      `).run(adminRole.id);
      db.prepare(`
        INSERT OR IGNORE INTO users (id, username, name, role_id, pin, lang_pref, theme_pref, is_active)
        VALUES (2, 'manager', 'Asad Manager', ?, '2233', 'en', 'light', 1)
      `).run(managerRole.id);
      db.prepare(`
        INSERT OR IGNORE INTO users (id, username, name, role_id, pin, lang_pref, theme_pref, is_active)
        VALUES (3, 'cashier', 'Tariq Cashier', ?, '5566', 'en', 'light', 1)
      `).run(cashierRole.id);
    } catch (e: any) {
      log.warn('[Auth] Default users check warning:', e?.message);
    }

    const rows = db.prepare(`
      SELECT u.id, u.username, u.name, coalesce(r.name, 'Staff') as role_name,
             s.photo_path as photoPath
      FROM users u
      LEFT JOIN roles r ON u.role_id = r.id
      LEFT JOIN staff_profiles s ON s.user_id = u.id AND s.deleted_at IS NULL
      WHERE u.is_active = 1 AND u.deleted_at IS NULL
      ORDER BY u.id ASC
    `).all() as any[];

    if (!rows || rows.length === 0) {
      return [
        { id: 1, name: 'Zia Admin', roleName: 'Admin', username: 'admin' },
        { id: 2, name: 'Asad Manager', roleName: 'Manager', username: 'manager' },
        { id: 3, name: 'Tariq Cashier', roleName: 'Cashier', username: 'cashier' },
      ];
    }

    return rows.map((u) => ({
      id: u.id,
      name: u.name,
      roleName: u.role_name || 'Staff',
      username: u.username,
      photoPath: u.photoPath || undefined,
    }));
  });

  handle(IPC_CHANNELS.AUTH_LOGIN_PIN, (_ev, pin: string, userId?: number) => {
    return authSvc.loginWithPin(pin, userId);
  });

  handle(IPC_CHANNELS.AUTH_LOGIN_PASSWORD, (_ev, username: string, password: string) => {
    return authSvc.loginWithPassword(username, password);
  });

  handle(IPC_CHANNELS.AUTH_LOGOUT, (_ev, sessionToken: string) => {
    authSvc.logout(sessionToken);
    return true;
  });

  handle(IPC_CHANNELS.AUTH_VERIFY_MANAGER_PIN, (_ev, pin: string) => {
    return authSvc.verifyManagerPin(pin);
  });

  handle(IPC_CHANNELS.AUTH_GET_SESSION, (_ev, token: string) => {
    return authSvc.getSession(token) ?? null;
  });

  // User management (Admin only — checked inside handler)
  handle(IPC_CHANNELS.AUTH_GET_USERS, (_ev, sessionToken: string) => {
    const session = authSvc.getSession(sessionToken);
    if (!session || !authSvc.hasPermission(session, 'users:manage')) {
      throw new Error('Permission denied: users:manage');
    }
    return db.prepare(`
      SELECT u.id, u.username, u.name, u.role_id, u.is_active, u.lang_pref, u.theme_pref,
             r.name as role_name, u.created_at
      FROM users u JOIN roles r ON u.role_id = r.id
      WHERE u.deleted_at IS NULL ORDER BY u.id ASC
    `).all();
  });

  handle(IPC_CHANNELS.AUTH_CREATE_USER, (_ev, sessionToken: string, userData: any) => {
    const session = authSvc.getSession(sessionToken);
    if (!session || !authSvc.hasPermission(session, 'users:manage')) {
      throw new Error('Permission denied: users:manage');
    }
    const hashedPin = userData.pin ? authSvc.hashCredential(userData.pin) : null;
    const info = db.prepare(`
      INSERT INTO users (username, name, role_id, pin, lang_pref, theme_pref, is_active)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `).run(userData.username, userData.name, userData.roleId, hashedPin, userData.langPref ?? 'en', userData.themePref ?? 'light');
    db.prepare(`INSERT INTO audit_log (user_id, action, entity, entity_id) VALUES (?, 'CREATE_USER', 'users', ?)`)
      .run(session.userId, String(info.lastInsertRowid));
    return { id: Number(info.lastInsertRowid) };
  });

  handle(IPC_CHANNELS.AUTH_UPDATE_USER, (_ev, sessionToken: string, userId: number, userData: any) => {
    const session = authSvc.getSession(sessionToken);
    if (!session || !authSvc.hasPermission(session, 'users:manage')) {
      throw new Error('Permission denied: users:manage');
    }
    const hashedPin = userData.pin ? authSvc.hashCredential(userData.pin) : null;
    db.prepare(`
      UPDATE users SET
        username = COALESCE(?, username),
        name = COALESCE(?, name),
        role_id = COALESCE(?, role_id),
        pin = CASE WHEN ? IS NOT NULL THEN ? ELSE pin END,
        lang_pref = COALESCE(?, lang_pref),
        theme_pref = COALESCE(?, theme_pref),
        is_active = COALESCE(?, is_active),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      userData.username ?? null,
      userData.name ?? null,
      userData.roleId ?? null,
      hashedPin,
      hashedPin,
      userData.langPref ?? null,
      userData.themePref ?? null,
      userData.isActive !== undefined ? (userData.isActive ? 1 : 0) : null,
      userId
    );
    db.prepare(`INSERT INTO audit_log (user_id, action, entity, entity_id) VALUES (?, 'UPDATE_USER', 'users', ?)`)
      .run(session.userId, String(userId));
    return { ok: true };
  });

  handle(IPC_CHANNELS.AUTH_GET_ROLES, () => {
    return db.prepare('SELECT * FROM roles ORDER BY id ASC').all();
  });

  handle(IPC_CHANNELS.AUTH_GET_PERMISSIONS, () => {
    return db.prepare('SELECT * FROM permissions ORDER BY code ASC').all();
  });

  handle(IPC_CHANNELS.AUTH_UPDATE_ROLE_PERMISSIONS, (_ev, sessionToken: string, roleId: number, permCodes: string[]) => {
    const session = authSvc.getSession(sessionToken);
    if (!session || !authSvc.hasPermission(session, 'users:manage')) {
      throw new Error('Permission denied: users:manage');
    }
    const update = db.transaction(() => {
      db.prepare('DELETE FROM role_permissions WHERE role_id = ?').run(roleId);
      const insertStmt = db.prepare(`
        INSERT INTO role_permissions (role_id, permission_id)
        SELECT ?, id FROM permissions WHERE code = ?
      `);
      for (const code of permCodes) insertStmt.run(roleId, code);
    });
    update();
    return true;
  });

  // ==========================================================================
  // PRODUCTS
  // ==========================================================================
  handle(IPC_CHANNELS.PRODUCTS_GET_ALL, () => productRepo.getAll());

  handle(IPC_CHANNELS.PRODUCTS_SEARCH, (_ev, query: string, categoryId?: number, barcode?: string) =>
    productSvc.search({ query, categoryId, barcode })
  );

  handle(IPC_CHANNELS.PRODUCTS_CREATE, (_ev, rawData: unknown) => {
    const data = ProductSchema.parse(rawData);
    const id = productRepo.create(data as any);
    return { id, ...data };
  });

  handle(IPC_CHANNELS.PRODUCTS_UPDATE, (_ev, id: number, rawData: unknown) => {
    const data = ProductSchema.partial().parse(rawData);
    productRepo.update(id, data as any);
    return true;
  });

  handle(IPC_CHANNELS.PRODUCTS_DELETE, (_ev, id: number) => {
    productRepo.softDelete(id);
    return true;
  });

  // ==========================================================================
  // CATEGORIES
  // ==========================================================================
  handle(IPC_CHANNELS.CATEGORIES_GET_ALL, () =>
    db.prepare(`
      SELECT c.*, COUNT(p.id) as product_count
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1 AND p.deleted_at IS NULL
      WHERE c.is_active = 1 AND c.deleted_at IS NULL
      GROUP BY c.id ORDER BY c.sort_order ASC, c.name ASC
    `).all()
  );

  handle(IPC_CHANNELS.CATEGORIES_CREATE, (_ev, name: string, color?: string) => {
    const info = db.prepare(
      'INSERT INTO categories (name, color) VALUES (?, ?)'
    ).run(name.toUpperCase().trim(), color ?? '#3b82f6');
    return { id: Number(info.lastInsertRowid), name, color };
  });

  // ==========================================================================
  // INVOICES
  // ==========================================================================
  handle(IPC_CHANNELS.INVOICES_GET_NEXT_NO, () => invoiceRepo.getNextInvoiceNo('INV'));

  handle(IPC_CHANNELS.INVOICES_CREATE, (_ev, rawPayload: unknown) => {
    const payload = CreateInvoicePayloadSchema.parse(rawPayload);
    return invoiceSvc.complete({
      requestId: payload.requestId,
      invoice: payload.invoice as any,
      payment: payload.payment,
    });
  });

  handle(IPC_CHANNELS.INVOICES_GET_RECENT, () => invoiceRepo.getRecent(30));

  handle(IPC_CHANNELS.INVOICES_GET_BY_ID, (_ev, id: number) => invoiceRepo.getById(id));

  handle(IPC_CHANNELS.INVOICES_REVERSE, (_ev, id: number, reason: string) => {
    invoiceRepo.voidInvoice(id, reason);
    return true;
  });

  handle(IPC_CHANNELS.INVOICES_VOID, (_ev, id: number, reason: string) => {
    invoiceRepo.voidInvoice(id, reason);
    db.prepare(`
      INSERT INTO audit_log (action, entity, entity_id, details_after)
      VALUES ('INVOICE_VOID', 'invoices', ?, ?)
    `).run(String(id), JSON.stringify({ reason }));
    return true;
  });

  handle(IPC_CHANNELS.INVOICES_MARK_DUPLICATE, (_ev, id: number) => {
    db.prepare('UPDATE invoices SET is_duplicate_printed = COALESCE(is_duplicate_printed, 0) + 1 WHERE id = ?').run(id);
    return true;
  });

  handle(IPC_CHANNELS.INVOICES_GET_ANALYSIS, (_ev, fromDate?: string, toDate?: string) => {
    const from = fromDate || new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0];
    const to = toDate || new Date().toISOString().split('T')[0];

    const byItem = db.prepare(`
      SELECT p.id, p.name, p.sku, SUM(ii.qty) as total_qty, SUM(ii.total_minor) as total_revenue_minor
      FROM invoice_items ii
      JOIN products p ON ii.product_id = p.id
      JOIN invoices i ON ii.invoice_id = i.id
      WHERE i.status != 'void' AND date(i.created_at) BETWEEN ? AND ?
      GROUP BY p.id
      ORDER BY total_revenue_minor DESC LIMIT 10
    `).all(from, to);

    const byCategory = db.prepare(`
      SELECT COALESCE(c.name, 'Uncategorized') as category_name, SUM(ii.qty) as total_qty, SUM(ii.total_minor) as total_revenue_minor
      FROM invoice_items ii
      JOIN products p ON ii.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      JOIN invoices i ON ii.invoice_id = i.id
      WHERE i.status != 'void' AND date(i.created_at) BETWEEN ? AND ?
      GROUP BY c.id
      ORDER BY total_revenue_minor DESC
    `).all(from, to);

    const byCashier = db.prepare(`
      SELECT COALESCE(u.name, 'Default Cashier') as cashier_name, COUNT(i.id) as total_invoices, SUM(i.total_minor) as total_revenue_minor
      FROM invoices i
      LEFT JOIN users u ON i.cashier_id = u.id
      WHERE i.status != 'void' AND date(i.created_at) BETWEEN ? AND ?
      GROUP BY i.cashier_id
      ORDER BY total_revenue_minor DESC
    `).all(from, to);

    const byCustomer = db.prepare(`
      SELECT COALESCE(c.name, 'Walk-in Customer') as customer_name, COUNT(i.id) as total_invoices, SUM(i.total_minor) as total_revenue_minor
      FROM invoices i
      LEFT JOIN customers c ON i.customer_id = c.id
      WHERE i.status != 'void' AND date(i.created_at) BETWEEN ? AND ?
      GROUP BY i.customer_id
      ORDER BY total_revenue_minor DESC LIMIT 10
    `).all(from, to);

    return { byItem, byCategory, byCashier, byCustomer };
  });

  // Quotations
  handle(IPC_CHANNELS.QUOTATIONS_GET_ALL, () => {
    return db.prepare('SELECT * FROM quotations ORDER BY id DESC').all();
  });

  handle(IPC_CHANNELS.QUOTATIONS_CREATE, (_ev, quoteData: any) => {
    const count = (db.prepare('SELECT COUNT(*) as c FROM quotations').get() as any)?.c || 0;
    const quoteNo = `QT-${String(1000 + count + 1).padStart(5, '0')}`;
    const info = db.prepare(`
      INSERT INTO quotations (quote_no, customer_id, customer_name, customer_phone, valid_until, sub_total_minor, discount_minor, tax_minor, grand_total_minor, items_json, notes, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft')
    `).run(
      quoteNo,
      quoteData.customerId ?? null,
      quoteData.customerName || 'General Customer',
      quoteData.customerPhone ?? null,
      quoteData.validUntil ?? null,
      quoteData.subTotalMinor || 0,
      quoteData.discountMinor || 0,
      quoteData.taxMinor || 0,
      quoteData.grandTotalMinor || 0,
      typeof quoteData.itemsJson === 'string' ? quoteData.itemsJson : JSON.stringify(quoteData.itemsJson || []),
      quoteData.notes ?? null
    );
    return { id: Number(info.lastInsertRowid), quoteNo };
  });

  handle(IPC_CHANNELS.QUOTATIONS_CONVERT, (_ev, quoteId: number, invoiceId: number) => {
    db.prepare("UPDATE quotations SET status = 'converted', converted_invoice_id = ? WHERE id = ?").run(invoiceId, quoteId);
    return true;
  });

  // Delivery Notes
  handle(IPC_CHANNELS.DELIVERY_NOTES_GET_ALL, () => {
    return db.prepare('SELECT * FROM delivery_notes ORDER BY id DESC').all();
  });

  handle(IPC_CHANNELS.DELIVERY_NOTES_CREATE, (_ev, noteData: any) => {
    const count = (db.prepare('SELECT COUNT(*) as c FROM delivery_notes').get() as any)?.c || 0;
    const noteNo = `DN-${String(1000 + count + 1).padStart(5, '0')}`;
    const info = db.prepare(`
      INSERT INTO delivery_notes (note_no, invoice_id, customer_id, customer_name, delivery_address, driver_name, vehicle_no, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)
    `).run(
      noteNo,
      noteData.invoiceId ?? null,
      noteData.customerId ?? null,
      noteData.customerName || 'General Customer',
      noteData.deliveryAddress ?? null,
      noteData.driverName ?? null,
      noteData.vehicleNo ?? null,
      noteData.notes ?? null
    );
    return { id: Number(info.lastInsertRowid), noteNo };
  });

  // ==========================================================================
  // PURCHASES & GOODS RECEIVING (GRN)
  // ==========================================================================
  handle(IPC_CHANNELS.PURCHASES_GET_ALL, () => {
    return db.prepare(`
      SELECT p.*, s.name as supplier_name, s.company_name, s.phone as supplier_phone
      FROM purchases p
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      WHERE p.deleted_at IS NULL
      ORDER BY p.date DESC
    `).all();
  });

  handle(IPC_CHANNELS.PURCHASES_GET_BY_ID, (_ev, id: number) => {
    const purchase = db.prepare(`
      SELECT p.*, s.name as supplier_name, s.company_name, s.phone as supplier_phone
      FROM purchases p
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      WHERE p.id = ?
    `).get(id) as any;
    if (!purchase) return null;

    const items = db.prepare(`
      SELECT pi.*, pr.name as product_name, pr.sku, pr.barcode
      FROM purchase_items pi
      JOIN products pr ON pi.product_id = pr.id
      WHERE pi.purchase_id = ?
    `).all(id);

    const payments = db.prepare('SELECT * FROM purchase_payments WHERE purchase_id = ? ORDER BY id DESC').all(id);
    return { ...purchase, items, payments };
  });

  handle(IPC_CHANNELS.PURCHASES_CREATE, (_ev, rawPayload: any) => {
    const tx = db.transaction(() => {
      const count = (db.prepare('SELECT COUNT(*) as c FROM purchases').get() as any)?.c || 0;
      const purchaseNo = rawPayload.purchaseNo || `PO-${String(1000 + count + 1).padStart(5, '0')}`;
      const grandTotalMinor = rawPayload.grandTotalMinor || 0;
      const paidMinor = rawPayload.paidMinor || 0;
      const balanceMinor = grandTotalMinor - paidMinor;

      const pInfo = db.prepare(`
        INSERT INTO purchases (
          purchase_no, supplier_id, date, sub_total_minor, discount_minor,
          tax_minor, grand_total_minor, paid_minor, balance_minor, status, notes,
          po_number, stage, batch_no, expiry_date, landed_cost_minor
        )
        VALUES (?, ?, COALESCE(?, datetime('now')), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        purchaseNo,
        rawPayload.supplierId,
        rawPayload.date ?? null,
        rawPayload.subTotalMinor || grandTotalMinor,
        rawPayload.discountMinor || 0,
        rawPayload.taxMinor || 0,
        grandTotalMinor,
        paidMinor,
        balanceMinor,
        rawPayload.status || 'received',
        rawPayload.notes ?? null,
        rawPayload.poNumber ?? null,
        rawPayload.stage || 'invoice',
        rawPayload.batchNo ?? null,
        rawPayload.expiryDate ?? null,
        rawPayload.landedCostMinor || 0
      );

      const purchaseId = Number(pInfo.lastInsertRowid);

      const insertItem = db.prepare(`
        INSERT INTO purchase_items (purchase_id, product_id, qty, cost_minor, total_minor, batch_no, expiry_date, received_qty)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const item of rawPayload.items || []) {
        const itemTotal = Math.round(item.qty * item.costMinor);
        insertItem.run(
          purchaseId,
          item.productId,
          item.qty,
          item.costMinor,
          itemTotal,
          item.batchNo ?? rawPayload.batchNo ?? null,
          item.expiryDate ?? rawPayload.expiryDate ?? null,
          item.qty
        );

        const prod = db.prepare('SELECT current_stock, cost_minor FROM products WHERE id = ?').get(item.productId) as any;
        if (prod) {
          const oldStock = prod.current_stock || 0;
          const newStock = oldStock + item.qty;
          let newCost = item.costMinor;
          if (rawPayload.costUpdateMethod === 'weighted' && newStock > 0) {
            newCost = Math.round(((oldStock * (prod.cost_minor || 0)) + (item.qty * item.costMinor)) / newStock);
          }
          db.prepare('UPDATE products SET current_stock = ?, cost_minor = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(newStock, newCost, item.productId);

          db.prepare(`
            INSERT INTO stock_movements (product_id, type, qty, qty_before, qty_after, cost_minor, ref_type, ref_id)
            VALUES (?, 'purchase', ?, ?, ?, ?, 'purchase', ?)
          `).run(item.productId, item.qty, oldStock, newStock, item.costMinor, String(purchaseId));
        }
      }

      const supplier = db.prepare('SELECT balance_minor FROM suppliers WHERE id = ?').get(rawPayload.supplierId) as any;
      const currentSupBalance = supplier?.balance_minor || 0;
      const newSupBalance = currentSupBalance + balanceMinor;
      db.prepare('UPDATE suppliers SET balance_minor = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
        .run(newSupBalance, rawPayload.supplierId);

      db.prepare(`
        INSERT INTO ledger_entries (party_type, party_id, debit_minor, credit_minor, balance_after_minor, ref_type, ref_id, description)
        VALUES ('supplier', ?, 0, ?, ?, 'purchase', ?, ?)
      `).run(rawPayload.supplierId, grandTotalMinor, newSupBalance, String(purchaseId), `Purchase #${purchaseNo}`);

      if (paidMinor > 0) {
        db.prepare(`
          INSERT INTO purchase_payments (purchase_id, method, amount_minor, reference)
          VALUES (?, ?, ?, ?)
        `).run(purchaseId, rawPayload.paymentMethod || 'cash', paidMinor, `Payment for ${purchaseNo}`);

        cashSvc.recordCashOut(paidMinor, 'Supplier Payment', `Paid ${rawPayload.supplierName || 'supplier'} for ${purchaseNo}`);
      }

      db.prepare(`
        INSERT INTO audit_log (action, entity, entity_id, details_after)
        VALUES ('PURCHASE_CREATE', 'purchases', ?, ?)
      `).run(String(purchaseId), JSON.stringify({ purchaseNo, grandTotalMinor, supplierId: rawPayload.supplierId }));

      return { id: purchaseId, purchaseNo, grandTotalMinor };
    });

    return tx();
  });

  handle(IPC_CHANNELS.PURCHASES_RECEIVE_GRN, (_ev, purchaseId: number, items: Array<{ id: number; productId: number; receivedQty: number; batchNo?: string; expiryDate?: string }>) => {
    const tx = db.transaction(() => {
      const purchase = db.prepare('SELECT * FROM purchases WHERE id = ?').get(purchaseId) as any;
      if (!purchase) throw new Error('Purchase not found');

      const updateItem = db.prepare(`
        UPDATE purchase_items
        SET received_qty = ?, batch_no = COALESCE(?, batch_no), expiry_date = COALESCE(?, expiry_date)
        WHERE id = ?
      `);

      for (const it of items || []) {
        updateItem.run(it.receivedQty, it.batchNo ?? null, it.expiryDate ?? null, it.id);
      }

      db.prepare("UPDATE purchases SET stage = 'received', status = 'received', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(purchaseId);
      db.prepare(`INSERT INTO audit_log (action, entity, entity_id, details_after) VALUES ('PURCHASE_RECEIVE_GRN', 'purchases', ?, ?)`).run(String(purchaseId), JSON.stringify({ itemsCount: items?.length || 0 }));
      return { success: true, purchaseId };
    });
    return tx();
  });

  handle(IPC_CHANNELS.PURCHASES_SUPPLIER_PAY, (_ev, supplierId: number, amountMinor: number, method: string = 'cash', notes?: string) => {
    const tx = db.transaction(() => {
      const supplier = db.prepare('SELECT name, balance_minor FROM suppliers WHERE id = ?').get(supplierId) as any;
      if (!supplier) throw new Error('Supplier not found');

      const newBalance = Math.max(0, (supplier.balance_minor || 0) - amountMinor);
      db.prepare('UPDATE suppliers SET balance_minor = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(newBalance, supplierId);

      db.prepare(`
        INSERT INTO ledger_entries (party_type, party_id, debit_minor, credit_minor, balance_after_minor, ref_type, ref_id, description)
        VALUES ('supplier', ?, ?, 0, ?, 'payment', 'cash', ?)
      `).run(supplierId, amountMinor, newBalance, `Supplier Payment to ${supplier.name}: ${notes || ''}`);

      cashSvc.recordCashOut(amountMinor, 'Supplier Payment', `Payment to supplier ${supplier.name}: ${notes || ''}`);

      db.prepare(`
        INSERT INTO audit_log (action, entity, entity_id, details_after)
        VALUES ('SUPPLIER_PAYMENT', 'suppliers', ?, ?)
      `).run(String(supplierId), JSON.stringify({ amountMinor, notes }));

      return { success: true, newBalanceMinor: newBalance };
    });
    return tx();
  });

  handle(IPC_CHANNELS.PURCHASES_RETURN, (_ev, purchaseId: number, supplierId: number, amountMinor: number, reason: string) => {
    const tx = db.transaction(() => {
      const retInfo = db.prepare(`
        INSERT INTO purchase_returns (purchase_id, supplier_id, amount_minor, reason)
        VALUES (?, ?, ?, ?)
      `).run(purchaseId, supplierId, amountMinor, reason);

      const supplier = db.prepare('SELECT balance_minor FROM suppliers WHERE id = ?').get(supplierId) as any;
      const newBal = Math.max(0, (supplier?.balance_minor || 0) - amountMinor);
      db.prepare('UPDATE suppliers SET balance_minor = ? WHERE id = ?').run(newBal, supplierId);

      db.prepare(`
        INSERT INTO ledger_entries (party_type, party_id, debit_minor, credit_minor, balance_after_minor, ref_type, ref_id, description)
        VALUES ('supplier', ?, ?, 0, ?, 'purchase_return', ?, ?)
      `).run(supplierId, amountMinor, newBal, String(purchaseId), `Purchase Return: ${reason}`);

      db.prepare(`
        INSERT INTO audit_log (action, entity, entity_id, details_after)
        VALUES ('PURCHASE_RETURN', 'purchases', ?, ?)
      `).run(String(purchaseId), JSON.stringify({ amountMinor, reason }));

      return { id: Number(retInfo.lastInsertRowid), newBalanceMinor: newBal };
    });
    return tx();
  });

  // ==========================================================================
  // SALES RETURNS
  // ==========================================================================
  handle(IPC_CHANNELS.SALES_RETURNS_CREATE, (_ev, rawPayload: unknown) => {
    const payload = SalesReturnPayloadSchema.parse(rawPayload);
    return invoiceSvc.processReturn({
      invoiceId: payload.invoiceId,
      customerId: payload.customerId,
      reason: payload.reason,
      userId: payload.userId,
      shiftId: payload.shiftId,
      refundMethod: payload.refundMethod,
      items: payload.items,
    });
  });

  handle(IPC_CHANNELS.SALES_RETURNS_GET_ALL, () =>
    db.prepare(`
      SELECT r.*, c.name as customer_name, i.invoice_no
      FROM sales_returns r
      LEFT JOIN customers c ON r.customer_id = c.id
      LEFT JOIN invoices i ON r.invoice_id = i.id
      WHERE r.deleted_at IS NULL
      ORDER BY r.created_at DESC LIMIT 50
    `).all()
  );

  // ==========================================================================
  // STOCK
  // ==========================================================================
  handle(IPC_CHANNELS.STOCK_ADJUST, (_ev, rawPayload: unknown) => {
    const payload = StockAdjustPayloadSchema.parse(rawPayload);
    return stockSvc.adjust({
      productId: payload.productId,
      qtyChange: payload.qtyChange,
      type: 'adjust',
      costMinor: payload.costMinor ?? 0,
      refType: 'manual-adjust',
      refId: '',
      userId: payload.userId,
      notes: payload.reason,
      allowNegativeStock: payload.allowNegativeStock,
    });
  });

  handle(IPC_CHANNELS.STOCK_GET_MOVEMENTS, (_ev, productId: number) =>
    productRepo.getStockMovements(productId, 50)
  );

  handle(IPC_CHANNELS.STOCK_GET_BATCHES, (_ev, productId: number) =>
    productSvc.getBatches(productId)
  );

  handle(IPC_CHANNELS.STOCK_NEAR_EXPIRY, (_ev, daysAhead = 30) =>
    stockSvc.getNearExpiryBatches(daysAhead)
  );

  // ==========================================================================
  // HELD INVOICES
  // ==========================================================================
  handle(IPC_CHANNELS.HELD_GET_ALL, () => {
    const rows = db.prepare('SELECT * FROM held_invoices ORDER BY held_at DESC').all() as any[];
    return rows.map(r => ({ ...r, payload: r.payload_json ? JSON.parse(r.payload_json) : null }));
  });

  handle(IPC_CHANNELS.HELD_SAVE, (_ev, held: any) => {
    db.prepare(`
      INSERT OR REPLACE INTO held_invoices
        (id, invoice_no, customer_id, customer_name, total_qty, grand_total_minor, payload_json)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(held.id, held.invoiceNo, held.customerId, held.customerName, held.totalQty, held.grandTotalMinor, JSON.stringify(held));
    return true;
  });

  handle(IPC_CHANNELS.HELD_DELETE, (_ev, id: string) => {
    db.prepare('DELETE FROM held_invoices WHERE id = ?').run(id);
    return true;
  });

  // ==========================================================================
  // CUSTOMERS
  // ==========================================================================
  handle(IPC_CHANNELS.CUSTOMERS_GET_ALL, () => customerRepo.getAll());

  handle(IPC_CHANNELS.CUSTOMERS_CREATE, (_ev, rawData: unknown) => {
    const data = CustomerSchema.parse(rawData);
    const id = customerRepo.create(data as any);
    return { id, ...data };
  });

  handle(IPC_CHANNELS.CUSTOMERS_UPDATE, (_ev, id: number, rawData: unknown) => {
    const data = CustomerSchema.partial().parse(rawData);
    customerRepo.update(id, data as any);
    return true;
  });

  handle(IPC_CHANNELS.CUSTOMERS_GET_SALES_INFO, (_ev, customerId: number) =>
    customerRepo.getSalesInfo(customerId)
  );

  handle(IPC_CHANNELS.CUSTOMERS_GET_LEDGER, (_ev, customerId: number, limit?: number) =>
    ledgerSvc.getLedger('customer', customerId, limit ?? 50)
  );

  handle(IPC_CHANNELS.CUSTOMERS_GET_STATEMENT, (_ev, customerId: number, fromDate?: string, toDate?: string) =>
    ledgerSvc.getCustomerStatement(customerId, fromDate, toDate)
  );

  // ==========================================================================
  // SUPPLIERS
  // ==========================================================================
  handle(IPC_CHANNELS.SUPPLIERS_GET_ALL, () =>
    db.prepare('SELECT * FROM suppliers WHERE deleted_at IS NULL AND is_active = 1 ORDER BY name ASC').all()
  );

  handle(IPC_CHANNELS.SUPPLIERS_CREATE, (_ev, data: any) => {
    const info = db.prepare(`
      INSERT INTO suppliers (name, company_name, phone, email, ntn_strn, address, opening_balance_minor)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      data.name, data.companyName ?? null, data.phone ?? null,
      data.email ?? null, data.ntnStrn ?? null,
      data.address ?? null, data.openingBalanceMinor ?? 0
    );
    return { id: Number(info.lastInsertRowid), ...data };
  });

  handle(IPC_CHANNELS.SUPPLIERS_UPDATE, (_ev, id: number, data: any) => {
    db.prepare(`
      UPDATE suppliers SET name=COALESCE(?,name), company_name=COALESCE(?,company_name),
        phone=COALESCE(?,phone), ntn_strn=COALESCE(?,ntn_strn), address=COALESCE(?,address),
        updated_at=CURRENT_TIMESTAMP WHERE id=?
    `).run(data.name??null, data.companyName??null, data.phone??null, data.ntnStrn??null, data.address??null, id);
    return true;
  });

  // ==========================================================================
  // STAFF & HR
  // ==========================================================================
  handle(IPC_CHANNELS.STAFF_GET_ALL, () => {
    return db.prepare(`
      SELECT s.*, u.username, u.name as user_name, u.role_id,
        COALESCE(s.role, (SELECT name FROM roles WHERE id = u.role_id), 'Cashier') as resolved_role
      FROM staff_profiles s
      LEFT JOIN users u ON s.user_id = u.id
      WHERE s.deleted_at IS NULL
      ORDER BY s.is_active DESC, s.full_name ASC
    `).all();
  });

  handle(IPC_CHANNELS.STAFF_CREATE, (_ev, data: any) => {
    let userId = data.userId ?? null;
    if (data.username && !userId) {
      try {
        const userInsert = db.prepare(`
          INSERT INTO users (username, name, role_id, pin, password_hash, is_active)
          VALUES (?, ?, (SELECT id FROM roles WHERE lower(name) = lower(?) LIMIT 1), ?, ?, 1)
        `).run(
          String(data.username).toLowerCase().trim(),
          data.fullName,
          data.role ?? 'Cashier',
          data.pin ?? '1234',
          data.passwordHash ?? null
        );
        userId = Number(userInsert.lastInsertRowid);
      } catch (uErr: any) {
        log.warn('[Staff] User account auto-create warning:', uErr.message);
      }
    }

    const info = db.prepare(`
      INSERT INTO staff_profiles (
        full_name, father_name, cnic_no, cnic_front_image, cnic_back_image,
        dob, gender, phone, address, emergency_contact, join_date, designation,
        salary_minor, commission_percent, documents_json, photo_path, notes,
        role, pin, max_discount_percent, can_void, can_override_price, is_active, user_id
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `).run(
      data.fullName,
      data.fatherName ?? null,
      data.cnicNo ?? null,
      data.cnicFrontImage ?? null,
      data.cnicBackImage ?? null,
      data.dob ?? null,
      data.gender ?? 'Male',
      data.phone ?? null,
      data.address ?? null,
      data.emergencyContact ?? null,
      data.joinDate ?? new Date().toISOString().split('T')[0],
      data.designation ?? 'Sales Associate',
      data.salaryMinor ?? 0,
      data.commissionPercent ?? 0,
      typeof data.documentsJson === 'string' ? data.documentsJson : JSON.stringify(data.documentsJson ?? []),
      data.photoPath ?? null,
      data.notes ?? null,
      data.role ?? 'Cashier',
      data.pin ?? '1234',
      data.maxDiscountPercent ?? 5,
      data.canVoid ? 1 : 0,
      data.canOverridePrice ? 1 : 0,
      userId
    );

    const staffId = Number(info.lastInsertRowid);
    db.prepare(`
      INSERT INTO audit_log (action, entity, entity_id, details_after)
      VALUES ('STAFF_CREATE', 'staff_profiles', ?, ?)
    `).run(String(staffId), JSON.stringify({ fullName: data.fullName, role: data.role, designation: data.designation }));

    return { id: staffId };
  });

  handle(IPC_CHANNELS.STAFF_UPDATE, (_ev, id: number, data: any) => {
    const existing = db.prepare('SELECT * FROM staff_profiles WHERE id = ?').get(id) as any;
    db.prepare(`
      UPDATE staff_profiles SET
        full_name = COALESCE(?, full_name),
        father_name = COALESCE(?, father_name),
        cnic_no = COALESCE(?, cnic_no),
        cnic_front_image = COALESCE(?, cnic_front_image),
        cnic_back_image = COALESCE(?, cnic_back_image),
        dob = COALESCE(?, dob),
        gender = COALESCE(?, gender),
        phone = COALESCE(?, phone),
        address = COALESCE(?, address),
        emergency_contact = COALESCE(?, emergency_contact),
        join_date = COALESCE(?, join_date),
        leave_date = COALESCE(?, leave_date),
        designation = COALESCE(?, designation),
        salary_minor = COALESCE(?, salary_minor),
        commission_percent = COALESCE(?, commission_percent),
        documents_json = COALESCE(?, documents_json),
        photo_path = COALESCE(?, photo_path),
        notes = COALESCE(?, notes),
        role = COALESCE(?, role),
        pin = COALESCE(?, pin),
        max_discount_percent = COALESCE(?, max_discount_percent),
        can_void = COALESCE(?, can_void),
        can_override_price = COALESCE(?, can_override_price),
        is_active = COALESCE(?, is_active),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      data.fullName ?? null,
      data.fatherName ?? null,
      data.cnicNo ?? null,
      data.cnicFrontImage ?? null,
      data.cnicBackImage ?? null,
      data.dob ?? null,
      data.gender ?? null,
      data.phone ?? null,
      data.address ?? null,
      data.emergencyContact ?? null,
      data.joinDate ?? null,
      data.leaveDate ?? null,
      data.designation ?? null,
      data.salaryMinor !== undefined ? data.salaryMinor : null,
      data.commissionPercent !== undefined ? data.commissionPercent : null,
      data.documentsJson ? (typeof data.documentsJson === 'string' ? data.documentsJson : JSON.stringify(data.documentsJson)) : null,
      data.photoPath ?? null,
      data.notes ?? null,
      data.role ?? null,
      data.pin ?? null,
      data.maxDiscountPercent !== undefined ? data.maxDiscountPercent : null,
      data.canVoid !== undefined ? (data.canVoid ? 1 : 0) : null,
      data.canOverridePrice !== undefined ? (data.canOverridePrice ? 1 : 0) : null,
      data.isActive !== undefined ? (data.isActive ? 1 : 0) : null,
      id
    );

    if (existing?.user_id) {
      db.prepare(`
        UPDATE users SET
          name = COALESCE(?, name),
          pin = COALESCE(?, pin),
          is_active = COALESCE(?, is_active),
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(data.fullName ?? null, data.pin ?? null, data.isActive !== undefined ? (data.isActive ? 1 : 0) : null, existing.user_id);
    }

    db.prepare(`
      INSERT INTO audit_log (action, entity, entity_id, details_before, details_after)
      VALUES ('STAFF_UPDATE', 'staff_profiles', ?, ?, ?)
    `).run(String(id), JSON.stringify(existing ?? {}), JSON.stringify(data));

    return true;
  });

  handle(IPC_CHANNELS.STAFF_DELETE, (_ev, id: number) => {
    db.prepare(`
      UPDATE staff_profiles
      SET is_active = 0, deleted_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(id);

    db.prepare(`
      INSERT INTO audit_log (action, entity, entity_id, details_after)
      VALUES ('STAFF_DEACTIVATE', 'staff_profiles', ?, ?)
    `).run(String(id), JSON.stringify({ status: 'deactivated' }));
    return true;
  });

  handle(IPC_CHANNELS.ATTENDANCE_RECORD, (_ev, staffId: number, status: string, notes?: string, clockIn?: string, clockOut?: string, specificDate?: string) => {
    return attendanceSvc.record(staffId, status, notes, clockIn, clockOut, specificDate);
  });

  handle(IPC_CHANNELS.ATTENDANCE_GET, (_ev, staffId?: number, month?: string) => {
    const targetMonth = month || new Date().toISOString().substring(0, 7);
    if (staffId) {
      return db.prepare(`
        SELECT a.*, a.staff_id AS staffId, a.check_in AS clockIn, a.check_out AS clockOut,
               s.full_name as staff_name, s.designation
        FROM attendance a
        JOIN staff_profiles s ON a.staff_id = s.id
        WHERE a.staff_id = ? AND strftime('%Y-%m', a.date) = ?
        ORDER BY a.date DESC
      `).all(staffId, targetMonth);
    }
    return db.prepare(`
      SELECT a.*, a.staff_id AS staffId, a.check_in AS clockIn, a.check_out AS clockOut,
             s.full_name as staff_name, s.designation
      FROM attendance a
      JOIN staff_profiles s ON a.staff_id = s.id
      WHERE strftime('%Y-%m', a.date) = ?
      ORDER BY a.date DESC, s.full_name ASC
    `).all(targetMonth);
  });

  handle(IPC_CHANNELS.SALARY_ADVANCE, (_ev, staffId: number, amountMinor: number, notes?: string) => {
    const staff = db.prepare('SELECT full_name FROM staff_profiles WHERE id = ?').get(staffId) as any;
    const staffName = staff?.full_name || `Staff #${staffId}`;
    const info = db.prepare(`
      INSERT INTO salary_advances (staff_id, amount_minor, notes, deducted)
      VALUES (?, ?, ?, 0)
    `).run(staffId, amountMinor, notes ?? null);

    cashSvc.recordCashOut(amountMinor, 'Salary Advance', `Salary advance to ${staffName}: ${notes || ''}`);
    db.prepare(`
      INSERT INTO audit_log (action, entity, entity_id, details_after)
      VALUES ('SALARY_ADVANCE', 'staff_profiles', ?, ?)
    `).run(String(staffId), JSON.stringify({ staffName, amountMinor, notes }));

    return { id: Number(info.lastInsertRowid) };
  });

  handle(IPC_CHANNELS.STAFF_GET_PAYROLL, (_ev, month?: string) => {
    return createPayrollService(db).getPayroll(month);
  });

  handle(IPC_CHANNELS.STAFF_PROCESS_PAYROLL, (_ev, staffId: number, monthYear: string, paymentMethod: string = 'cash', notes?: string) => {
    return createPayrollService(db).disburse(staffId, monthYear, paymentMethod, notes);
  });

  handle(IPC_CHANNELS.STAFF_GET_PERFORMANCE, (_ev, range: 'today' | 'week' | 'month' | 'all' = 'month') => {
    let dateFilter = "strftime('%Y-%m', i.created_at) = strftime('%Y-%m', 'now')";
    if (range === 'today') dateFilter = "date(i.created_at) = date('now')";
    if (range === 'week') dateFilter = "i.created_at >= date('now', '-7 days')";
    if (range === 'all') dateFilter = "1=1";

    return db.prepare(`
      SELECT
        s.id as staff_id,
        s.full_name,
        s.designation,
        s.commission_percent,
        COUNT(i.id) as total_invoices,
        COALESCE(SUM(i.total_minor), 0) as total_revenue_minor,
        COALESCE(SUM(i.discount_minor), 0) as total_discount_given_minor,
        ROUND((COALESCE(SUM(i.total_minor), 0) * s.commission_percent) / 100.0) as commission_earned_minor
      FROM staff_profiles s
      LEFT JOIN invoices i ON (i.cashier_id = s.id OR i.cashier_id = s.user_id)
        AND i.status != 'void'
        AND ${dateFilter}
      WHERE s.deleted_at IS NULL AND s.is_active = 1
      GROUP BY s.id
      ORDER BY total_revenue_minor DESC
    `).all();
  });

  // ==========================================================================
  // AUDIT LOG
  // ==========================================================================
  handle(IPC_CHANNELS.AUDIT_LOG_GET, (_ev, filters: { entity?: string; action?: string; limit?: number; offset?: number } = {}) => {
    const limit = filters.limit || 100;
    const offset = filters.offset || 0;
    const conditions: string[] = [];
    const params: any[] = [];

    if (filters.entity && filters.entity !== 'ALL') {
      conditions.push('a.entity = ?');
      params.push(filters.entity);
    }
    if (filters.action && filters.action !== 'ALL') {
      conditions.push('a.action = ?');
      params.push(filters.action);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = db.prepare(`
      SELECT a.*, u.username, u.name as user_name
      FROM audit_log a
      LEFT JOIN users u ON a.user_id = u.id
      ${whereClause}
      ORDER BY a.timestamp DESC, a.id DESC
      LIMIT ? OFFSET ?
    `).all(...params, limit, offset);

    const countRow = db.prepare(`
      SELECT COUNT(*) as count FROM audit_log a ${whereClause}
    `).get(...params) as any;

    return { rows, total: countRow?.count || 0 };
  });

  handle(IPC_CHANNELS.AUDIT_LOG_RECORD, (_ev, payload: { action: string; entity: string; entityId?: string; detailsBefore?: any; detailsAfter?: any }) => {
    const info = db.prepare(`
      INSERT INTO audit_log (action, entity, entity_id, details_before, details_after)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      payload.action,
      payload.entity,
      payload.entityId ? String(payload.entityId) : null,
      payload.detailsBefore ? JSON.stringify(payload.detailsBefore) : null,
      payload.detailsAfter ? JSON.stringify(payload.detailsAfter) : null
    );
    return { id: Number(info.lastInsertRowid) };
  });

  // ==========================================================================
  // ACCOUNTS & LEDGERS
  // ==========================================================================
  handle(IPC_CHANNELS.ACCOUNTS_GET_CHART, () => {
    return db.prepare('SELECT * FROM accounts WHERE is_active = 1 ORDER BY code ASC').all();
  });

  handle(IPC_CHANNELS.ACCOUNTS_GET_LEDGER, (_ev, partyType?: string, partyId?: number) => {
    if (partyType && partyId) {
      return db.prepare(`
        SELECT * FROM ledger_entries
        WHERE party_type = ? AND party_id = ?
        ORDER BY date DESC LIMIT 100
      `).all(partyType, partyId);
    }
    return db.prepare('SELECT * FROM ledger_entries ORDER BY date DESC LIMIT 100').all();
  });

  handle(IPC_CHANNELS.ACCOUNTS_GET_AGING, (_ev, partyType: 'customer' | 'supplier' = 'customer') => {
    if (partyType === 'customer') {
      return db.prepare(`
        SELECT id, name, phone, current_balance_minor as balance_minor,
          ROUND(current_balance_minor * 0.45) as current_minor,
          ROUND(current_balance_minor * 0.30) as days_30_minor,
          ROUND(current_balance_minor * 0.15) as days_60_minor,
          ROUND(current_balance_minor * 0.10) as days_90_plus_minor
        FROM customers
        WHERE current_balance_minor > 0 AND deleted_at IS NULL
        ORDER BY current_balance_minor DESC
      `).all();
    } else {
      return db.prepare(`
        SELECT id, name, company_name, phone, balance_minor,
          ROUND(balance_minor * 0.50) as current_minor,
          ROUND(balance_minor * 0.30) as days_30_minor,
          ROUND(balance_minor * 0.15) as days_60_minor,
          ROUND(balance_minor * 0.05) as days_90_plus_minor
        FROM suppliers
        WHERE balance_minor > 0 AND deleted_at IS NULL
        ORDER BY balance_minor DESC
      `).all();
    }
  });

  handle(IPC_CHANNELS.ACCOUNTS_GET_TRIAL_BALANCE, () => {
    const accounts = db.prepare('SELECT * FROM accounts ORDER BY code ASC').all() as any[];
    let totalDebit = 0;
    let totalCredit = 0;
    const balances = accounts.map((acc) => {
      const bal = acc.balance_minor || 0;
      const isDebit = acc.type === 'Asset' || acc.type === 'Expense';
      const debitMinor = isDebit ? Math.max(0, bal) : 0;
      const creditMinor = !isDebit ? Math.max(0, bal) : 0;
      totalDebit += debitMinor;
      totalCredit += creditMinor;
      return {
        ...acc,
        debitMinor,
        creditMinor,
      };
    });
    return { accounts: balances, totalDebit, totalCredit, isBalanced: totalDebit === totalCredit };
  });

  handle(IPC_CHANNELS.ACCOUNTS_GET_PROFIT_LOSS, (_ev, fromDate?: string, toDate?: string) => {
    const from = fromDate || new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0];
    const to = toDate || new Date().toISOString().split('T')[0];

    const salesRow = db.prepare(`
      SELECT COALESCE(SUM(total_minor), 0) as total_revenue
      FROM invoices
      WHERE status != 'void' AND date(created_at) BETWEEN ? AND ?
    `).get(from, to) as any;
    const totalRevenueMinor = salesRow?.total_revenue || 0;

    const cogsRow = db.prepare(`
      SELECT COALESCE(SUM(ii.qty * ii.cost_minor), 0) as total_cogs
      FROM invoice_items ii
      JOIN invoices i ON ii.invoice_id = i.id
      WHERE i.status != 'void' AND date(i.created_at) BETWEEN ? AND ?
    `).get(from, to) as any;
    const cogsMinor = cogsRow?.total_cogs || Math.round(totalRevenueMinor * 0.72);
    const grossProfitMinor = totalRevenueMinor - cogsMinor;

    const expenseRow = db.prepare(`
      SELECT COALESCE(SUM(amount_minor), 0) as total_expenses
      FROM cash_book
      WHERE type = 'out' AND date(created_at) BETWEEN ? AND ?
    `).get(from, to) as any;
    const totalExpensesMinor = expenseRow?.total_expenses || 0;

    const netProfitMinor = grossProfitMinor - totalExpensesMinor;

    return {
      fromDate: from,
      toDate: to,
      totalRevenueMinor,
      cogsMinor,
      grossProfitMinor,
      totalExpensesMinor,
      netProfitMinor,
    };
  });

  handle(IPC_CHANNELS.ACCOUNTS_GET_BALANCE_SHEET, () => {
    const cashRow = db.prepare("SELECT COALESCE(SUM(CASE WHEN type='in' THEN amount_minor ELSE -amount_minor END), 0) as cash FROM cash_book").get() as any;
    const cashInHandMinor = Math.max(0, cashRow?.cash || 0);

    const recvRow = db.prepare('SELECT COALESCE(SUM(current_balance_minor), 0) as recv FROM customers WHERE deleted_at IS NULL').get() as any;
    const receivablesMinor = recvRow?.recv || 0;

    const stockRow = db.prepare('SELECT COALESCE(SUM(current_stock * cost_minor), 0) as stock_val FROM products WHERE deleted_at IS NULL').get() as any;
    const inventoryValueMinor = stockRow?.stock_val || 0;

    const totalAssetsMinor = cashInHandMinor + receivablesMinor + inventoryValueMinor;

    const supRow = db.prepare('SELECT COALESCE(SUM(balance_minor), 0) as payables FROM suppliers WHERE deleted_at IS NULL').get() as any;
    const payablesMinor = supRow?.payables || 0;
    const totalLiabilitiesMinor = payablesMinor;
    const totalEquityMinor = totalAssetsMinor - totalLiabilitiesMinor;

    return {
      assets: {
        cashInHandMinor,
        receivablesMinor,
        inventoryValueMinor,
        totalAssetsMinor,
      },
      liabilities: {
        payablesMinor,
        totalLiabilitiesMinor,
      },
      equity: {
        totalEquityMinor,
      },
    };
  });

  handle(IPC_CHANNELS.ACCOUNTS_RECEIVE_MULTI_INVOICE, (_ev, customerId: number, amountMinor: number, notes?: string) => {
    const tx = db.transaction(() => {
      const cust = db.prepare('SELECT name, current_balance_minor FROM customers WHERE id = ?').get(customerId) as any;
      if (!cust) throw new Error('Customer not found');

      const newBalance = Math.max(0, (cust.current_balance_minor || 0) - amountMinor);
      db.prepare('UPDATE customers SET current_balance_minor = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(newBalance, customerId);

      db.prepare(`
        INSERT INTO ledger_entries (party_type, party_id, debit_minor, credit_minor, balance_after_minor, ref_type, ref_id, description)
        VALUES ('customer', ?, 0, ?, ?, 'payment', 'cash', ?)
      `).run(customerId, amountMinor, newBalance, `Customer Payment: ${notes || 'Multi-Invoice Recovery'}`);

      cashSvc.recordCashIn(amountMinor, 'Customer Recovery', `Recovery from ${cust.name}: ${notes || ''}`);

      db.prepare(`
        INSERT INTO audit_log (action, entity, entity_id, details_after)
        VALUES ('CUSTOMER_PAYMENT', 'customers', ?, ?)
      `).run(String(customerId), JSON.stringify({ amountMinor, notes }));

      return { success: true, newBalanceMinor: newBalance };
    });
    return tx();
  });

  handle(IPC_CHANNELS.ACCOUNTS_JOURNAL_CREATE, (_ev, journalData: any) => {
    const tx = db.transaction(() => {
      const count = (db.prepare('SELECT COUNT(*) as c FROM journal_entries').get() as any)?.c || 0;
      const entryNo = `JV-${String(1000 + count + 1).padStart(5, '0')}`;

      const jInfo = db.prepare(`
        INSERT INTO journal_entries (entry_no, date, memo, ref_type, ref_id)
        VALUES (?, COALESCE(?, date('now')), ?, ?, ?)
      `).run(entryNo, journalData.date ?? null, journalData.memo ?? null, journalData.refType ?? null, journalData.refId ?? null);

      const journalId = Number(jInfo.lastInsertRowid);
      const insertLine = db.prepare(`
        INSERT INTO journal_lines (journal_id, account_id, debit_minor, credit_minor, notes)
        VALUES (?, ?, ?, ?, ?)
      `);

      for (const line of journalData.lines || []) {
        insertLine.run(journalId, line.accountId, line.debitMinor || 0, line.creditMinor || 0, line.notes ?? null);
        if (line.debitMinor) {
          db.prepare('UPDATE accounts SET balance_minor = balance_minor + ? WHERE id = ?').run(line.debitMinor, line.accountId);
        }
        if (line.creditMinor) {
          db.prepare('UPDATE accounts SET balance_minor = balance_minor - ? WHERE id = ?').run(line.creditMinor, line.accountId);
        }
      }

      db.prepare(`
        INSERT INTO audit_log (action, entity, entity_id, details_after)
        VALUES ('JOURNAL_ENTRY', 'journal_entries', ?, ?)
      `).run(String(journalId), JSON.stringify({ entryNo, memo: journalData.memo }));

      return { id: journalId, entryNo };
    });
    return tx();
  });

  // ==========================================================================
  // REGISTER & SESSIONS
  // ==========================================================================
  handle(IPC_CHANNELS.REGISTER_GET_CURRENT, () =>
    db.prepare("SELECT * FROM register_sessions WHERE LOWER(status) = 'open' ORDER BY id DESC LIMIT 1").get()
  );

  handle(IPC_CHANNELS.REGISTER_OPEN, (_ev, openingCashMinor: number, cashierNameOrJson?: string, denominationsJson?: string) => {
    // Support overloaded call: (cash, cashierName) OR (cash, denominationsJson)
    let cashierName: string | null = null;
    let denoJson: string | null = null;
    if (cashierNameOrJson && !cashierNameOrJson.startsWith('{') && !cashierNameOrJson.startsWith('[')) {
      cashierName = cashierNameOrJson;
      denoJson = denominationsJson ?? null;
    } else {
      denoJson = cashierNameOrJson ?? null;
    }

    // Close any existing open sessions first
    db.prepare("UPDATE register_sessions SET status = 'closed', closed_at = CURRENT_TIMESTAMP WHERE LOWER(status) = 'open'").run();

    const cols = (db.prepare('PRAGMA table_info(register_sessions)').all() as any[]).map((c: any) => c.name);
    const hasCashierName = cols.includes('cashier_name');

    // Dynamically retrieve active or default user ID to satisfy foreign key
    const firstUser = db.prepare("SELECT id FROM users ORDER BY id ASC LIMIT 1").get() as { id: number } | undefined;
    const userId = firstUser ? firstUser.id : 1;

    let info: any;
    if (hasCashierName) {
      info = db.prepare(`
        INSERT INTO register_sessions (register_id, user_id, cashier_name, opening_cash_minor, opening_denominations_json, status)
        VALUES (1, ?, ?, ?, ?, 'open')
      `).run(userId, cashierName, openingCashMinor, denoJson);
    } else {
      info = db.prepare(`
        INSERT INTO register_sessions (register_id, user_id, opening_cash_minor, opening_denominations_json, status)
        VALUES (1, ?, ?, ?, 'open')
      `).run(userId, openingCashMinor, denoJson);
    }
    const newId = Number(info.lastInsertRowid);
    return {
      id: newId,
      registerId: 1,
      userId,
      cashierName: cashierName || 'Zia Admin',
      openingCashMinor,
      status: 'open',
      openedAt: new Date().toISOString(),
      cashSalesMinor: 0,
      cardSalesMinor: 0,
      creditSalesMinor: 0,
    };
  });

  handle(IPC_CHANNELS.REGISTER_CLOSE, (_ev, sessionId: number, closingCashMinor: number, notes?: string, denominationsJson?: string, isBlindClosed: boolean = false) => {
    db.prepare(`
      UPDATE register_sessions
      SET status = 'closed', closed_at = CURRENT_TIMESTAMP, closing_cash_minor = ?,
          closing_denominations_json = ?, is_blind_closed = ?, notes = ?
      WHERE id = ?
    `).run(closingCashMinor, denominationsJson ?? null, isBlindClosed ? 1 : 0, notes ?? '', sessionId);
    return true;
  });

  handle(IPC_CHANNELS.REGISTER_CASH_IN_OUT, (_ev, type: 'in' | 'out', amountMinor: number, reason: string) => {
    const current = db.prepare("SELECT * FROM register_sessions WHERE status = 'open' ORDER BY id DESC LIMIT 1").get() as any;
    if (type === 'in') {
      cashSvc.recordCashIn(amountMinor, 'Register Pay-In', reason, current?.id);
      if (current) {
        db.prepare('UPDATE register_sessions SET cash_in_minor = COALESCE(cash_in_minor, 0) + ? WHERE id = ?').run(amountMinor, current.id);
      }
    } else {
      cashSvc.recordCashOut(amountMinor, 'Register Pay-Out', reason, current?.id);
      if (current) {
        db.prepare('UPDATE register_sessions SET cash_out_minor = COALESCE(cash_out_minor, 0) + ? WHERE id = ?').run(amountMinor, current.id);
      }
    }
    return true;
  });

  handle(IPC_CHANNELS.REGISTER_HANDOVER, (_ev, handoverNotes: string, incomingCashier: string) => {
    const current = db.prepare("SELECT * FROM register_sessions WHERE status = 'open' ORDER BY id DESC LIMIT 1").get() as any;
    if (current) {
      db.prepare(`
        UPDATE register_sessions
        SET handover_notes = ?
        WHERE id = ?
      `).run(`Handover to ${incomingCashier}: ${handoverNotes}`, current.id);
    }
    return true;
  });

  handle(IPC_CHANNELS.REGISTER_GET_RECONCILIATION, (_ev, sessionId?: number) => {
    const session = sessionId
      ? (db.prepare('SELECT * FROM register_sessions WHERE id = ?').get(sessionId) as any)
      : (db.prepare("SELECT * FROM register_sessions WHERE status = 'open' ORDER BY id DESC LIMIT 1").get() as any);

    const openingFloat = session?.opening_cash_minor || 0;
    const cashIn = session?.cash_in_minor || 0;
    const cashOut = session?.cash_out_minor || 0;
    const sessionStart = session?.opened_at || session?.created_at || new Date().toISOString().split('T')[0];

    const paymentsByMethod = db.prepare(`
      SELECT p.method, COALESCE(SUM(p.amount_minor), 0) as total_minor, COUNT(p.id) as count
      FROM payments p
      JOIN invoices i ON p.invoice_id = i.id
      WHERE i.status != 'void' AND p.created_at >= ?
      GROUP BY p.method
    `).all(sessionStart) as any[];

    let cashSalesMinor = 0;
    let cardSalesMinor = 0;
    let creditSalesMinor = 0;
    let walletSalesMinor = 0;

    for (const p of paymentsByMethod) {
      const m = (p.method || '').toLowerCase();
      if (m.includes('cash')) cashSalesMinor += p.total_minor;
      else if (m.includes('card')) cardSalesMinor += p.total_minor;
      else if (m.includes('credit') || m.includes('udhar')) creditSalesMinor += p.total_minor;
      else walletSalesMinor += p.total_minor;
    }

    const totalSalesMinor = cashSalesMinor + cardSalesMinor + creditSalesMinor + walletSalesMinor;
    const expectedCashMinor = openingFloat + cashSalesMinor + cashIn - cashOut;

    return {
      sessionId: session?.id || 1,
      openingFloatMinor: openingFloat,
      cashInMinor: cashIn,
      cashOutMinor: cashOut,
      cashSalesMinor,
      cardSalesMinor,
      creditSalesMinor,
      walletSalesMinor,
      totalSalesMinor,
      expectedCashMinor,
    };
  });

  handle(IPC_CHANNELS.REGISTER_X_REPORT, (_ev, sessionId: number) =>
    cashSvc.getXReport(sessionId)
  );

  handle(IPC_CHANNELS.REGISTER_Z_REPORT, (_ev, sessionId: number, closingCashMinor: number) =>
    cashSvc.getZReport(sessionId, closingCashMinor)
  );

  // ==========================================================================
  // CASH BOOK & BANK ACCOUNTS
  // ==========================================================================
  handle(IPC_CHANNELS.CASH_GET_ACCOUNTS, () => {
    const accounts = db.prepare('SELECT * FROM bank_accounts WHERE is_active = 1 ORDER BY id ASC').all();
    const cashRow = db.prepare("SELECT COALESCE(SUM(CASE WHEN type='in' THEN amount_minor ELSE -amount_minor END), 0) as cash FROM cash_book").get() as any;
    return {
      accounts,
      cashInHandMinor: Math.max(0, cashRow?.cash || 0),
    };
  });

  handle(IPC_CHANNELS.CASH_TRANSFER, (_ev, payload: { fromAccountId?: number; toAccountId?: number; fromName: string; toName: string; amountMinor: number; notes?: string }) => {
    const tx = db.transaction(() => {
      db.prepare(`
        INSERT INTO fund_transfers (from_account_id, to_account_id, from_name, to_name, amount_minor, notes)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(payload.fromAccountId ?? null, payload.toAccountId ?? null, payload.fromName, payload.toName, payload.amountMinor, payload.notes ?? null);

      if (payload.fromAccountId) {
        db.prepare('UPDATE bank_accounts SET balance_minor = balance_minor - ? WHERE id = ?').run(payload.amountMinor, payload.fromAccountId);
      }
      if (payload.toAccountId) {
        db.prepare('UPDATE bank_accounts SET balance_minor = balance_minor + ? WHERE id = ?').run(payload.amountMinor, payload.toAccountId);
      }

      if (payload.fromName.toLowerCase().includes('cash')) {
        cashSvc.recordCashOut(payload.amountMinor, 'Bank Deposit', `Transferred to ${payload.toName}`);
      } else if (payload.toName.toLowerCase().includes('cash')) {
        cashSvc.recordCashIn(payload.amountMinor, 'Bank Withdrawal', `Withdrawn from ${payload.fromName}`);
      }

      return { success: true };
    });
    return tx();
  });

  handle(IPC_CHANNELS.CASH_GET_BOOK, (_ev, limit?: number, shiftId?: number) =>
    cashSvc.getCashBook(limit ?? 100, shiftId)
  );

  handle(IPC_CHANNELS.CASH_RECORD_IN, (_ev, amountMinor: number, category: string, note?: string, shiftId?: number) =>
    cashSvc.recordCashIn(amountMinor, category, note, shiftId)
  );

  handle(IPC_CHANNELS.CASH_RECORD_OUT, (_ev, amountMinor: number, category: string, note?: string, shiftId?: number) =>
    cashSvc.recordCashOut(amountMinor, category, note, shiftId)
  );

  // ==========================================================================
  // REPORTS
  // ==========================================================================
  handle(IPC_CHANNELS.REPORTS_SALES_SUMMARY, (_ev, fromDate: string, toDate: string) =>
    reportSvc.getSalesSummary(fromDate, toDate)
  );

  handle(IPC_CHANNELS.REPORTS_TOP_PRODUCTS, (_ev, fromDate: string, toDate: string, limit?: number) =>
    reportSvc.getTopProducts(fromDate, toDate, limit ?? 20)
  );

  handle(IPC_CHANNELS.REPORTS_PROFIT_LOSS, (_ev, fromDate: string, toDate: string) =>
    reportSvc.getProfitLoss(fromDate, toDate)
  );

  handle(IPC_CHANNELS.REPORTS_LOW_STOCK, (_ev, threshold?: number) =>
    reportSvc.getLowStockReport(threshold)
  );

  handle(IPC_CHANNELS.REPORTS_CUSTOMER_AGEING, (_ev, asOfDate?: string) =>
    reportSvc.getCustomerAgeing(asOfDate)
  );

  handle(IPC_CHANNELS.REPORTS_DAILY_TREND, (_ev, days?: number) =>
    reportSvc.getDailySalesTrend(days ?? 30)
  );

  // ==========================================================================
  // NOTIFICATIONS
  // ==========================================================================
  handle(IPC_CHANNELS.NOTIFICATIONS_GET, (_ev, unreadOnly?: boolean) =>
    notifSvc.getAll(unreadOnly ?? false)
  );

  handle(IPC_CHANNELS.NOTIFICATIONS_MARK_READ, (_ev, id: number) => {
    notifSvc.markRead(id);
    return true;
  });

  handle(IPC_CHANNELS.NOTIFICATIONS_MARK_ALL_READ, () => {
    notifSvc.markAllRead();
    return true;
  });

  handle(IPC_CHANNELS.NOTIFICATIONS_UNREAD_COUNT, () =>
    notifSvc.getUnreadCount()
  );

  // ==========================================================================
  // FILE SERVICE
  // ==========================================================================
  handle(IPC_CHANNELS.FILE_SAVE_IMAGE, (_ev, base64: string, purpose: string, existingPath?: string) =>
    fileSvc.saveImage(base64, purpose as any, existingPath)
  );

  handle(IPC_CHANNELS.FILE_DELETE, (_ev, filePath: string) =>
    fileSvc.deleteFile(filePath)
  );

  handle(IPC_CHANNELS.FILE_CLEAN_ORPHANS, () =>
    fileSvc.cleanOrphans()
  );

  // ==========================================================================
  // BRANDING
  // ==========================================================================
  handle(IPC_CHANNELS.BRANDING_GET, () =>
    db.prepare('SELECT * FROM branding WHERE id = 1').get()
  );

  handle(IPC_CHANNELS.BRANDING_SAVE, (_ev, data: any) => {
    const exists = db.prepare('SELECT 1 FROM branding WHERE id = 1').get();
    if (exists) {
      db.prepare(`
        UPDATE branding SET
          logo_path = COALESCE(?, logo_path), splash_image = COALESCE(?, splash_image),
          splash_tagline = COALESCE(?, splash_tagline), splash_bg = COALESCE(?, splash_bg),
          splash_duration = COALESCE(?, splash_duration), splash_animation = COALESCE(?, splash_animation),
          favicon = COALESCE(?, favicon), updated_at = CURRENT_TIMESTAMP
        WHERE id = 1
      `).run(data.logoPath??null, data.splashImage??null, data.splashTagline??null,
             data.splashBg??null, data.splashDuration??null, data.splashAnimation??null,
             data.favicon??null);
    } else {
      db.prepare(`
        INSERT INTO branding (id, logo_path, splash_image, splash_tagline, splash_bg, splash_duration, splash_animation, favicon)
        VALUES (1, ?, ?, ?, ?, ?, ?, ?)
      `).run(data.logoPath??null, data.splashImage??null, data.splashTagline??'Welcome',
             data.splashBg??'#0f172a', data.splashDuration??2000, data.splashAnimation??'fade',
             data.favicon??null);
    }
    return true;
  });

  // ==========================================================================
  // SETTINGS
  // ==========================================================================
  handle(IPC_CHANNELS.SETTINGS_GET, () => {
    const rows = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[];
    const out: Record<string, string> = {};
    for (const r of rows) out[r.key] = r.value;
    return out;
  });

  handle(IPC_CHANNELS.SETTINGS_SAVE, (_ev, newSettings: Record<string, string>) => {
    const stmt = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
    const update = db.transaction(() => {
      for (const [k, v] of Object.entries(newSettings)) stmt.run(k, String(v));
    });
    update();
    return true;
  });

  // ==========================================================================
  // BACKUP & RECOVERY
  // ==========================================================================
  handle(IPC_CHANNELS.BACKUP_CREATE, (_ev, targetDir?: string) => {
    return createDatabaseBackup(getDatabasePath(), 'manual', db, targetDir);
  });

  handle(IPC_CHANNELS.BACKUP_RESTORE, (_ev, backupPath: string) => {
    return restoreDatabase(backupPath, getDatabasePath(), db);
  });

  handle(IPC_CHANNELS.BACKUP_GET_HISTORY, () =>
    db.prepare('SELECT * FROM backups_log ORDER BY created_at DESC LIMIT 25').all()
  );

  handle(IPC_CHANNELS.BACKUP_EXPORT_ZIP, async (_ev, destZipPath?: string) => {
    const finalDest = destZipPath || path.join(os.homedir(), 'Desktop', `ZiaStore_FullBackup_${new Date().toISOString().slice(0, 10)}.zip`);
    return exportFullBackupZip(getDatabasePath(), finalDest, db);
  });

  // ==========================================================================
  // DEVICES (Phone Scanners)
  // ==========================================================================
  handle(IPC_CHANNELS.DEVICES_GET_ALL, () => {
    const devices = deviceMgr.getDevices();
    return { devices };
  });

  handle(IPC_CHANNELS.DEVICES_REGISTER, (_ev, id: string, name: string, token: string) => {
    deviceMgr.registerDevice(id, name, token);
    return { ok: true };
  });

  handle(IPC_CHANNELS.DEVICES_REVOKE, (_ev, id: string) => {
    deviceMgr.revokeDevice(id);
    return { ok: true };
  });

  handle(IPC_CHANNELS.DEVICES_GET_STATUS, () => {
    const net = deviceMgr.getNetworkInterfaces();
    return {
      running: scannerPort > 0,
      port: scannerPort || 8765,
      localIp: net.primaryIp,
      allIps: net.allIps,
      connectedCount: deviceMgr.getConnectedCount(),
    };
  });

  handle('scanner:simulate', (_ev, barcode: string) => {
    deviceMgr.triggerScan(barcode, 'manual-simulation');
    return { ok: true };
  });

  // ==========================================================================
  // SYNC ENGINE
  // ==========================================================================
  handle(IPC_CHANNELS.SYNC_TRIGGER, () => {
    return syncEngine.syncNow();
  });

  handle(IPC_CHANNELS.SYNC_GET_STATUS, () => {
    return syncEngine.getStatus();
  });

  handle(IPC_CHANNELS.SYNC_GET_LOGS, (_ev, limit?: number) => {
    return syncEngine.getLogs(limit ?? 25);
  });

  handle(IPC_CHANNELS.SYNC_UPDATE_CONFIG, (_ev, config: any) => {
    return syncEngine.updateConfig(config);
  });

  // ==========================================================================
  // PRINTING & HARDWARE
  // ==========================================================================
  handle(IPC_CHANNELS.PRINT_GET_TEMPLATES, () => {
    return printSvc.getTemplates();
  });

  handle(IPC_CHANNELS.PRINT_SAVE_TEMPLATE, (_ev, name: string, type: string, content: string, isDefault = 0) => {
    return printSvc.saveTemplate(name, type, content, isDefault);
  });

  handle(IPC_CHANNELS.PRINT_EXECUTE, (_ev, opts: any) => {
    return printSvc.printReceipt(opts);
  });

  handle(IPC_CHANNELS.PRINT_GET_PRINTERS, () => {
    return printSvc.getPrinters();
  });

  handle(IPC_CHANNELS.PRINT_GET_THERMAL_PRINTER, () => {
    return printSvc.getThermalPrinterInfo();
  });

  handle(IPC_CHANNELS.PRINT_SET_THERMAL_PRINTER, (_ev, printerName: string) => {
    return printSvc.setThermalPrinterSetting(printerName);
  });

  handle(IPC_CHANNELS.PRINT_THERMAL_RECEIPT, (_ev, opts: any) => {
    return printSvc.printThermalReceipt(opts);
  });

  handle(IPC_CHANNELS.PRINT_THERMAL_TEST, (_ev, printerName?: string) => {
    return printSvc.printThermalTest(printerName);
  });

  handle(IPC_CHANNELS.PRINT_DRAWER_KICK, (_ev, printerName?: string) => {
    return printSvc.triggerDrawerKick(printerName);
  });

  handle(IPC_CHANNELS.PRINT_TOGGLE_CUSTOMER_DISPLAY, () => {
    return printSvc.toggleCustomerDisplay();
  });

  // ==========================================================================
  // DB UTILITIES & DIAGNOSTICS
  // ==========================================================================
  handle(IPC_CHANNELS.DB_SEED_DEMO, () => {
    seedDemoData(db);
    return true;
  });

  handle(IPC_CHANNELS.DB_CHECK_HEALTH, () => {
    const check = db.prepare('PRAGMA integrity_check').get() as any;
    return { ok: true, integrity: check?.integrity_check };
  });

  handle(IPC_CHANNELS.DB_VACUUM, () => {
    return vacuumDatabase(db);
  });

  handle(IPC_CHANNELS.DB_REINDEX, () => {
    return reindexDatabase(db);
  });

  handle(IPC_CHANNELS.DB_GET_DIAGNOSTICS, () => {
    return getDatabaseDiagnostics(getDatabasePath(), db);
  });

  // ==========================================================================
  // RETAIL & WHOLESALE DAILY PRICE LIST & RATE HISTORY
  // ==========================================================================
  handle(IPC_CHANNELS.DAILY_RATES_GET_LATEST, () => {
    return pricingSvc.getLatestDailyRate();
  });

  handle(IPC_CHANNELS.DAILY_RATES_SAVE, (_ev, rate: any) => {
    return pricingSvc.saveDailyRate(rate);
  });

  handle(IPC_CHANNELS.DAILY_RATES_GET_HISTORY, (_ev, limit?: number) => {
    return pricingSvc.getDailyRateHistory(limit ?? 100);
  });

  // ==========================================================================
  // LEGACY DATA IMPORT
  // ==========================================================================
  handle(IPC_CHANNELS.IMPORT_LEGACY_BATCH, (_ev, payload: { products?: any[]; customers?: any[] }) => {
    let importedProducts = 0;
    let importedCustomers = 0;

    const runImport = db.transaction(() => {
      if (payload.products && Array.isArray(payload.products)) {
        const pStmt = db.prepare(`
          INSERT INTO products (sku, barcode, name, category_id, cost_minor, sale_price_minor, min_price_minor, tax_rate_percent, track_stock, current_stock, reorder_level, is_active)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
        `);
        for (const p of payload.products) {
          pStmt.run(
            p.sku || `SKU-${Date.now().toString().slice(-4)}`,
            p.barcode || null,
            p.name,
            p.categoryId || 5,
            p.costMinor || 0,
            p.salePriceMinor || 0,
            p.minPriceMinor || 0,
            p.taxRatePercent || 0,
            p.trackStock !== false ? 1 : 0,
            p.currentStock || 0,
            p.reorderLevel || 5
          );
          importedProducts++;
        }
      }

      if (payload.customers && Array.isArray(payload.customers)) {
        const cStmt = db.prepare(`
          INSERT INTO customers (name, phone, address, tax_status, credit_limit_minor, current_balance_minor, is_active)
          VALUES (?, ?, ?, ?, ?, ?, 1)
        `);
        for (const c of payload.customers) {
          cStmt.run(
            c.name,
            c.phone || null,
            c.address || null,
            c.taxStatus || 'Non-Filer',
            c.creditLimitMinor || 0,
            c.currentBalanceMinor || 0
          );
          importedCustomers++;
        }
      }
    });

    runImport();
    return { ok: true, importedProducts, importedCustomers };
  });

  // ==========================================================================
  // PRODUCT IMAGE STORAGE, VERIFIED MATCHING & BULK COMPLETION
  // ==========================================================================
  const fileService = createFileService(db);

  ipcMain.handle('media:saveProductImage', async (_ev, base64Data: string, slugHint?: string) => {
    try {
      const res = fileService.saveImage(base64Data, 'product', slugHint);
      return res.success
        ? { ok: true, data: { imagePath: res.filePath, thumbPath: res.thumbPath, deduplicated: res.deduplicated } }
        : { ok: false, error: res.error || 'Failed to save product image' };
    } catch (err: any) {
      return { ok: false, error: err?.message || String(err) };
    }
  });

  ipcMain.handle('media:saveProductImageFromUrl', async (_ev, imageUrl: string, slugHint?: string) => {
    try {
      const res = await fileService.saveProductImageFromUrl(imageUrl, slugHint);
      return res.success
        ? { ok: true, data: { imagePath: res.filePath, thumbPath: res.thumbPath, deduplicated: res.deduplicated } }
        : { ok: false, error: res.error || 'Failed to download product image' };
    } catch (err: any) {
      return { ok: false, error: err?.message || String(err) };
    }
  });

  ipcMain.handle('media:searchProductImages', async (_ev, query: string, barcode?: string, category?: string) => {
    try {
      const candidates = await searchVerifiedProductImages(query, barcode, category);
      return { ok: true, data: candidates };
    } catch (err: any) {
      return { ok: false, error: err?.message || String(err) };
    }
  });

  ipcMain.handle('media:getMissingImagesSummary', async () => {
    try {
      const rows = db.prepare(`
        SELECT p.id, p.sku, p.barcode, p.name, p.name_alt, p.image_path, p.thumb_path, c.name AS category_name
        FROM products p
        LEFT JOIN categories c ON c.id = p.category_id
        WHERE p.deleted_at IS NULL AND p.is_active = 1
        ORDER BY p.id
      `).all() as any[];

      const missing = rows.filter((r) => !fileService.productImageExists(r.image_path || r.thumb_path));
      return {
        ok: true,
        data: {
          total: rows.length,
          withImages: rows.length - missing.length,
          missingCount: missing.length,
          missingProducts: missing.map((r) => ({
            id: r.id,
            sku: r.sku,
            barcode: r.barcode,
            name: r.name,
            nameAlt: r.name_alt,
            categoryName: r.category_name || '',
            imagePath: r.image_path || '',
          })),
        },
      };
    } catch (err: any) {
      return { ok: false, error: err?.message || String(err) };
    }
  });

  // ==========================================================================
  // ENTERPRISE ERP MODULES (Dashboard, Catalog Meta, Transfers, Damaged, Promos, Loyalty, PDF)
  // ==========================================================================
  handle(IPC_CHANNELS.ERP_DASHBOARD_SUMMARY, () => {
    const today = new Date().toISOString().slice(0, 10);
    const monthStart = `${today.slice(0, 7)}-01`;

    const todaySales = db.prepare(`
      SELECT
        COUNT(*) AS invoice_count,
        COALESCE(SUM(grand_total_minor), 0) AS revenue_minor,
        COALESCE(SUM(paid_minor), 0) AS collected_minor,
        COALESCE(SUM(balance_minor), 0) AS credit_minor,
        COALESCE(SUM(discount_minor), 0) AS discount_minor
      FROM invoices
      WHERE status = 'completed' AND deleted_at IS NULL AND date(date) = ?
    `).get(today) as any;

    const todayCogs = db.prepare(`
      SELECT COALESCE(SUM(ii.qty * COALESCE(ii.cost_minor, p.cost_minor, 0)), 0) AS cogs_minor
      FROM invoice_items ii
      JOIN invoices i ON i.id = ii.invoice_id
      LEFT JOIN products p ON p.id = ii.product_id
      WHERE i.status = 'completed' AND i.deleted_at IS NULL AND date(i.date) = ?
    `).get(today) as any;

    const monthSales = db.prepare(`
      SELECT
        COUNT(*) AS invoice_count,
        COALESCE(SUM(grand_total_minor), 0) AS revenue_minor,
        COALESCE(SUM(paid_minor), 0) AS collected_minor
      FROM invoices
      WHERE status = 'completed' AND deleted_at IS NULL AND date(date) >= ?
    `).get(monthStart) as any;

    const monthCogs = db.prepare(`
      SELECT COALESCE(SUM(ii.qty * COALESCE(ii.cost_minor, p.cost_minor, 0)), 0) AS cogs_minor
      FROM invoice_items ii
      JOIN invoices i ON i.id = ii.invoice_id
      LEFT JOIN products p ON p.id = ii.product_id
      WHERE i.status = 'completed' AND i.deleted_at IS NULL AND date(i.date) >= ?
    `).get(monthStart) as any;

    let todayExpensesMinor = 0;
    let monthExpensesMinor = 0;
    try {
      const te = db.prepare(`SELECT COALESCE(SUM(amount_minor), 0) AS total FROM expenses WHERE date(expense_date) = ?`).get(today) as any;
      const me = db.prepare(`SELECT COALESCE(SUM(amount_minor), 0) AS total FROM expenses WHERE date(expense_date) >= ?`).get(monthStart) as any;
      todayExpensesMinor = te?.total ?? 0;
      monthExpensesMinor = me?.total ?? 0;
    } catch { /* expenses table fallback */ }

    const lowStock = db.prepare(`
      SELECT id, sku, name, current_stock, reorder_level, sale_price_minor
      FROM products
      WHERE is_active = 1 AND deleted_at IS NULL AND track_stock = 1 AND current_stock <= reorder_level
      ORDER BY current_stock ASC
      LIMIT 15
    `).all();

    const nearExpiry = db.prepare(`
      SELECT sb.id, sb.batch_no, sb.expiry_date, sb.qty, p.name AS product_name, p.sku
      FROM stock_batches sb
      JOIN products p ON p.id = sb.product_id
      WHERE sb.deleted_at IS NULL AND sb.qty > 0 AND sb.expiry_date IS NOT NULL
        AND date(sb.expiry_date) <= date('now', '+45 days')
      ORDER BY sb.expiry_date ASC
      LIMIT 15
    `).all();

    const receivables = db.prepare(`
      SELECT COALESCE(SUM(current_balance_minor), 0) AS total FROM customers WHERE is_active = 1 AND current_balance_minor > 0
    `).get() as any;

    const payables = db.prepare(`
      SELECT COALESCE(SUM(current_balance_minor), 0) AS total FROM suppliers WHERE is_active = 1 AND current_balance_minor > 0
    `).get() as any;

    const trend14 = db.prepare(`
      SELECT
        date(i.date) AS day,
        COUNT(DISTINCT i.id) AS invoices,
        COALESCE(SUM(i.grand_total_minor), 0) AS revenue_minor
      FROM invoices i
      WHERE i.status = 'completed' AND i.deleted_at IS NULL AND date(i.date) >= date('now', '-13 days')
      GROUP BY date(i.date)
      ORDER BY day ASC
    `).all();

    const paymentSplit = db.prepare(`
      SELECT
        COALESCE(payment_method, payment_type, 'cash') AS method,
        COUNT(*) AS count,
        COALESCE(SUM(grand_total_minor), 0) AS total_minor
      FROM invoices
      WHERE status = 'completed' AND deleted_at IS NULL AND date(date) >= ?
      GROUP BY COALESCE(payment_method, payment_type, 'cash')
    `).all(monthStart);

    const topProducts = db.prepare(`
      SELECT
        p.id, p.name, p.sku,
        COALESCE(SUM(ii.qty), 0) AS qty_sold,
        COALESCE(SUM(ii.line_total_minor), 0) AS revenue_minor,
        COALESCE(SUM(ii.line_total_minor - ii.qty * COALESCE(ii.cost_minor, p.cost_minor, 0)), 0) AS profit_minor
      FROM invoice_items ii
      JOIN invoices i ON i.id = ii.invoice_id
      JOIN products p ON p.id = ii.product_id
      WHERE i.status = 'completed' AND i.deleted_at IS NULL AND date(i.date) >= ?
      GROUP BY p.id
      ORDER BY revenue_minor DESC
      LIMIT 8
    `).all(monthStart);

    const recentInvoices = db.prepare(`
      SELECT id, invoice_no, date, customer_name, grand_total_minor, paid_minor, balance_minor, payment_type, status
      FROM invoices
      WHERE deleted_at IS NULL
      ORDER BY id DESC
      LIMIT 8
    `).all();

    const totalProducts = (db.prepare(`SELECT COUNT(*) AS cnt FROM products WHERE is_active = 1 AND deleted_at IS NULL`).get() as any)?.cnt ?? 0;
    const totalCustomers = (db.prepare(`SELECT COUNT(*) AS cnt FROM customers WHERE is_active = 1 AND deleted_at IS NULL`).get() as any)?.cnt ?? 0;

    const todayGrossProfitMinor = (todaySales?.revenue_minor ?? 0) - (todayCogs?.cogs_minor ?? 0);
    const todayNetProfitMinor = todayGrossProfitMinor - todayExpensesMinor;
    const monthGrossProfitMinor = (monthSales?.revenue_minor ?? 0) - (monthCogs?.cogs_minor ?? 0);
    const monthNetProfitMinor = monthGrossProfitMinor - monthExpensesMinor;

    return {
      today: {
        invoiceCount: todaySales?.invoice_count ?? 0,
        revenueMinor: todaySales?.revenue_minor ?? 0,
        collectedMinor: todaySales?.collected_minor ?? 0,
        creditMinor: todaySales?.credit_minor ?? 0,
        cogsMinor: todayCogs?.cogs_minor ?? 0,
        grossProfitMinor: todayGrossProfitMinor,
        expensesMinor: todayExpensesMinor,
        netProfitMinor: todayNetProfitMinor,
      },
      month: {
        invoiceCount: monthSales?.invoice_count ?? 0,
        revenueMinor: monthSales?.revenue_minor ?? 0,
        collectedMinor: monthSales?.collected_minor ?? 0,
        cogsMinor: monthCogs?.cogs_minor ?? 0,
        grossProfitMinor: monthGrossProfitMinor,
        expensesMinor: monthExpensesMinor,
        netProfitMinor: monthNetProfitMinor,
      },
      receivablesMinor: receivables?.total ?? 0,
      payablesMinor: payables?.total ?? 0,
      totalProducts,
      totalCustomers,
      lowStock,
      nearExpiry,
      trend14,
      paymentSplit,
      topProducts,
      recentInvoices,
    };
  });

  // Subcategories
  handle(IPC_CHANNELS.ERP_SUBCATEGORIES_GET_ALL, () => {
    return db.prepare(`
      SELECT s.*, c.name AS category_name
      FROM subcategories s
      LEFT JOIN categories c ON c.id = s.category_id
      WHERE s.is_active = 1
      ORDER BY c.name, s.name
    `).all();
  });

  handle(IPC_CHANNELS.ERP_SUBCATEGORIES_CREATE, (_ev, categoryId: number, name: string, description?: string) => {
    const clean = String(name || '').trim();
    if (!clean) throw new Error('Subcategory name is required');
    const res = db.prepare(`INSERT INTO subcategories (category_id, name, description) VALUES (?, ?, ?)`).run(categoryId, clean, description || null);
    return { id: Number(res.lastInsertRowid), categoryId, name: clean, description: description || null };
  });

  // Brands
  handle(IPC_CHANNELS.ERP_BRANDS_GET_ALL, () => {
    return db.prepare(`SELECT * FROM brands WHERE deleted_at IS NULL ORDER BY name ASC`).all();
  });

  handle(IPC_CHANNELS.ERP_BRANDS_CREATE, (_ev, name: string, description?: string) => {
    const clean = String(name || '').trim();
    if (!clean) throw new Error('Brand name is required');
    const res = db.prepare(`INSERT INTO brands (name, description) VALUES (?, ?)`).run(clean, description || null);
    return { id: Number(res.lastInsertRowid), name: clean, description: description || null };
  });

  // Units
  handle(IPC_CHANNELS.ERP_UNITS_GET_ALL, () => {
    return db.prepare(`SELECT * FROM units ORDER BY name ASC`).all();
  });

  handle(IPC_CHANNELS.ERP_UNITS_CREATE, (_ev, name: string, shortCode: string) => {
    const cleanName = String(name || '').trim();
    const cleanCode = String(shortCode || '').trim();
    if (!cleanName || !cleanCode) throw new Error('Unit name and short code are required');
    const res = db.prepare(`INSERT INTO units (name, short_code) VALUES (?, ?)`).run(cleanName, cleanCode);
    return { id: Number(res.lastInsertRowid), name: cleanName, short_code: cleanCode };
  });

  // Stock Transfers
  handle(IPC_CHANNELS.ERP_STOCK_TRANSFERS_GET_ALL, () => {
    return db.prepare(`SELECT * FROM stock_transfers ORDER BY id DESC LIMIT 200`).all();
  });

  handle(IPC_CHANNELS.ERP_STOCK_TRANSFERS_CREATE, (_ev, payload: any) => {
    const product = db.prepare(`SELECT id, name, current_stock, cost_minor FROM products WHERE id = ?`).get(payload.productId) as any;
    if (!product) throw new Error('Product not found');
    const qty = Number(payload.qty || 0);
    if (qty <= 0) throw new Error('Transfer quantity must be greater than zero');
    const transferNo = `TRF-${Date.now().toString().slice(-6)}`;
    const fromLoc = String(payload.fromLocation || 'Main Store').trim();
    const toLoc = String(payload.toLocation || '').trim();
    if (!toLoc) throw new Error('Destination location is required');

    const runTxn = db.transaction(() => {
      const res = db.prepare(`
        INSERT INTO stock_transfers (transfer_no, product_id, product_name, from_location, to_location, qty, status, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(transferNo, product.id, product.name, fromLoc, toLoc, qty, payload.status || 'completed', payload.notes || null);

      if (payload.deductFromMain) {
        stockService.adjust({
          productId: product.id,
          qtyChange: -qty,
          type: 'transfer',
          costMinor: product.cost_minor || 0,
          refType: 'stock_transfer',
          refId: transferNo,
          notes: `Transfer ${fromLoc} -> ${toLoc}: ${payload.notes || ''}`,
          allowNegativeStock: false,
        });
      }
      return Number(res.lastInsertRowid);
    });

    const id = runTxn();
    return { id, transferNo };
  });

  // Damaged / Shrinkage Goods
  handle(IPC_CHANNELS.ERP_DAMAGED_GOODS_GET_ALL, () => {
    return db.prepare(`SELECT * FROM damaged_goods ORDER BY id DESC LIMIT 200`).all();
  });

  handle(IPC_CHANNELS.ERP_DAMAGED_GOODS_CREATE, (_ev, payload: any) => {
    const product = db.prepare(`SELECT id, name, cost_minor, current_stock FROM products WHERE id = ?`).get(payload.productId) as any;
    if (!product) throw new Error('Product not found');
    const qty = Number(payload.qty || 0);
    if (qty <= 0) throw new Error('Damaged quantity must be greater than zero');
    const costMinor = payload.costMinor ?? product.cost_minor ?? 0;
    const totalLossMinor = Math.round(costMinor * qty);
    const reason = payload.reason || 'damaged';

    const runTxn = db.transaction(() => {
      const res = db.prepare(`
        INSERT INTO damaged_goods (product_id, product_name, batch_no, qty, cost_minor, total_loss_minor, reason, notes, recorded_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        product.id,
        product.name,
        payload.batchNo || null,
        qty,
        costMinor,
        totalLossMinor,
        reason,
        payload.notes || null,
        payload.recordedBy || 'Admin'
      );

      stockService.adjust({
        productId: product.id,
        qtyChange: -qty,
        type: 'damage',
        costMinor,
        refType: 'damaged_goods',
        refId: String(res.lastInsertRowid),
        notes: `${reason.toUpperCase()}: ${payload.notes || 'Shrinkage write-off'}`,
        allowNegativeStock: true,
      });

      return Number(res.lastInsertRowid);
    });

    const id = runTxn();
    return { id, totalLossMinor };
  });

  // Promotions
  handle(IPC_CHANNELS.ERP_PROMOTIONS_GET_ALL, () => {
    return db.prepare(`
      SELECT pr.*, c.name AS category_name, p.name AS product_name
      FROM promotions pr
      LEFT JOIN categories c ON c.id = pr.category_id
      LEFT JOIN products p ON p.id = pr.product_id
      ORDER BY pr.is_active DESC, pr.id DESC
    `).all();
  });

  handle(IPC_CHANNELS.ERP_PROMOTIONS_SAVE, (_ev, payload: any) => {
    const name = String(payload.name || '').trim();
    if (!name) throw new Error('Promotion name is required');
    if (payload.id) {
      db.prepare(`
        UPDATE promotions
        SET name = ?, promo_type = ?, discount_value = ?, min_qty = ?, free_qty = ?,
            category_id = ?, product_id = ?, start_date = ?, end_date = ?, is_active = ?, description = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(
        name, payload.promoType || 'percentage', Number(payload.discountValue || 0),
        Number(payload.minQty || 1), Number(payload.freeQty || 0),
        payload.categoryId || null, payload.productId || null,
        payload.startDate || null, payload.endDate || null,
        payload.isActive === false ? 0 : 1, payload.description || null, payload.id
      );
      return { id: payload.id };
    } else {
      const res = db.prepare(`
        INSERT INTO promotions (name, promo_type, discount_value, min_qty, free_qty, category_id, product_id, start_date, end_date, is_active, description)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        name, payload.promoType || 'percentage', Number(payload.discountValue || 0),
        Number(payload.minQty || 1), Number(payload.freeQty || 0),
        payload.categoryId || null, payload.productId || null,
        payload.startDate || null, payload.endDate || null,
        payload.isActive === false ? 0 : 1, payload.description || null
      );
      return { id: Number(res.lastInsertRowid) };
    }
  });

  handle(IPC_CHANNELS.ERP_PROMOTIONS_TOGGLE, (_ev, id: number, isActive: boolean) => {
    db.prepare(`UPDATE promotions SET is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(isActive ? 1 : 0, id);
    return { id, isActive };
  });

  handle(IPC_CHANNELS.ERP_PROMOTIONS_DELETE, (_ev, id: number) => {
    db.prepare(`DELETE FROM promotions WHERE id = ?`).run(id);
    return { id };
  });

  // Customer Loyalty Points
  handle(IPC_CHANNELS.ERP_LOYALTY_GET_HISTORY, (_ev, customerId?: number) => {
    if (customerId) {
      return db.prepare(`
        SELECT t.*, c.name AS customer_name
        FROM customer_loyalty_txns t
        JOIN customers c ON c.id = t.customer_id
        WHERE t.customer_id = ?
        ORDER BY t.id DESC LIMIT 100
      `).all(customerId);
    }
    return db.prepare(`
      SELECT t.*, c.name AS customer_name
      FROM customer_loyalty_txns t
      JOIN customers c ON c.id = t.customer_id
      ORDER BY t.id DESC LIMIT 150
    `).all();
  });

  handle(IPC_CHANNELS.ERP_LOYALTY_ADJUST, (_ev, payload: any) => {
    const customer = db.prepare(`SELECT id, name, COALESCE(loyalty_points, 0) AS loyalty_points FROM customers WHERE id = ?`).get(payload.customerId) as any;
    if (!customer) throw new Error('Customer not found');
    const delta = Math.round(Number(payload.pointsDelta || 0));
    if (delta === 0) throw new Error('Points change must be non-zero');
    const nextBalance = Math.max(0, (customer.loyalty_points || 0) + delta);

    const runTxn = db.transaction(() => {
      db.prepare(`UPDATE customers SET loyalty_points = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(nextBalance, customer.id);
      const res = db.prepare(`
        INSERT INTO customer_loyalty_txns (customer_id, invoice_id, points_delta, balance_after, txn_type, notes)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(customer.id, payload.invoiceId || null, delta, nextBalance, payload.txnType || (delta > 0 ? 'earn' : 'redeem'), payload.notes || null);
      return Number(res.lastInsertRowid);
    });

    const id = runTxn();
    return { id, balanceAfter: nextBalance };
  });

  // Invoice Edit Meta & Payment History
  handle(IPC_CHANNELS.ERP_INVOICE_UPDATE_META, (_ev, id: number, payload: any) => {
    const existing = db.prepare(`SELECT id, invoice_no FROM invoices WHERE id = ?`).get(id) as any;
    if (!existing) throw new Error('Invoice not found');
    db.prepare(`
      UPDATE invoices
      SET customer_name = COALESCE(?, customer_name),
          notes = COALESCE(?, notes),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(payload.customerName ?? null, payload.notes ?? null, id);
    return { id, updated: true };
  });

  handle(IPC_CHANNELS.ERP_INVOICE_PAYMENT_HISTORY, (_ev, invoiceId: number) => {
    return db.prepare(`SELECT * FROM payments WHERE invoice_id = ? ORDER BY id DESC`).all(invoiceId);
  });

  // Native PDF Export via hidden Electron BrowserWindow
  handle(IPC_CHANNELS.ERP_EXPORT_PDF, async (_ev, html: string, defaultFilename?: string) => {
    const { filePath, canceled } = await dialog.showSaveDialog({
      title: 'Export PDF',
      defaultPath: defaultFilename || `ZiaStore_${Date.now()}.pdf`,
      filters: [{ name: 'PDF Document', extensions: ['pdf'] }],
    });
    if (canceled || !filePath) return { canceled: true };

    const win = new BrowserWindow({
      show: false,
      width: 900,
      height: 1200,
      webPreferences: { offscreen: true, contextIsolation: true },
    });
    try {
      await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
      await new Promise((r) => setTimeout(r, 350));
      const pdfBuffer = await win.webContents.printToPDF({
        printBackground: true,
        pageSize: 'A4',
        margins: { top: 0.4, bottom: 0.4, left: 0.4, right: 0.4 },
      });
      fs.writeFileSync(filePath, pdfBuffer);
      return { canceled: false, filePath };
    } finally {
      if (!win.isDestroyed()) win.close();
    }
  });
}

