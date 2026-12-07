// electron/db/database.ts - Production-grade SQLite with better-sqlite3, WAL, backup-before-migration
import path from 'path';
import fs from 'fs';
import { app } from 'electron';
import log from 'electron-log';
import { createDatabaseBackup } from '../backup/backupService';
import { seedDemoData } from './seed';

export interface PreparedStatement {
  all(...params: any[]): any[];
  get(...params: any[]): any;
  run(...params: any[]): { lastInsertRowid: number | bigint; changes: number };
}

export interface SqlDatabase {
  exec(sql: string): void;
  pragma(p: string): void;
  prepare(sql: string): PreparedStatement;
  transaction<T extends (...args: any[]) => any>(fn: T): T;
  close?(): void;
}

let dbInstance: SqlDatabase | null = null;

export function getDataDirectory(): string {
  const baseDir = app?.isPackaged ? app.getPath('userData') : process.cwd();
  const dataDir = path.join(baseDir, 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  return dataDir;
}

export function getDatabasePath(): string {
  return path.join(getDataDirectory(), 'zia_store.sqlite');
}

function migrateLegacyDatabaseIfNeeded(targetDbPath: string) {
  if (fs.existsSync(targetDbPath)) return;
  const baseDir = app?.isPackaged ? app.getPath('userData') : process.cwd();
  const legacyPath = path.join(baseDir, 'pos_database.sqlite');
  if (!fs.existsSync(legacyPath)) return;

  try {
    fs.copyFileSync(legacyPath, targetDbPath);
    for (const suffix of ['-wal', '-shm']) {
      if (fs.existsSync(legacyPath + suffix)) {
        fs.copyFileSync(legacyPath + suffix, targetDbPath + suffix);
      }
    }
    log.info(`[DB] Migrated legacy database safely to: ${targetDbPath}`);
  } catch (err: any) {
    log.error('[DB] Failed to copy legacy database:', err?.message);
  }
}

export async function initDatabase(): Promise<SqlDatabase> {
  if (dbInstance) return dbInstance;

  const dbPath = getDatabasePath();
  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  // Safely preserve & migrate existing pos_database.sqlite into data/zia_store.sqlite
  migrateLegacyDatabaseIfNeeded(dbPath);
  const isFreshDatabase = !fs.existsSync(dbPath);

  // Use better-sqlite3 (native, main-process only)
  // In Electron context this always works. In pure Node (tests), also works.
  let BetterSqlite3: any;
  try {
    BetterSqlite3 = require('better-sqlite3');
    log.info('[DB] better-sqlite3 module loaded successfully');
  } catch (err: any) {
    log.error('[DB] FATAL: Failed to load better-sqlite3:', err?.message);
    log.error('[DB] Error code:', err?.code);
    log.error('[DB] Require stack:', err?.requireStack?.join('\n'));
    // Try loading the Electron-rebuilt binary directly if it exists
    try {
      const electronBuildPath = path.join(__dirname, '..', '..', 'node_modules', 'better-sqlite3', 'build', 'Release', 'better_sqlite3.node');
      log.info('[DB] Trying direct binary load from:', electronBuildPath);
      BetterSqlite3 = require(electronBuildPath);
    } catch (err2: any) {
      log.error('[DB] Direct binary load also failed:', err2?.message);
    }
    if (!BetterSqlite3) {
      throw new Error(`[DB] Cannot load better-sqlite3: ${err?.message}. Please run: npx @electron/rebuild -w better-sqlite3`);
    }
  }
  const db = new BetterSqlite3(dbPath, { verbose: undefined }) as SqlDatabase;
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.pragma('synchronous = NORMAL');
  db.pragma('cache_size = -32000'); // 32MB page cache
  db.pragma('temp_store = MEMORY');

  log.info('[DB] Connected via better-sqlite3 in WAL mode:', dbPath);

  // Verify database integrity on startup
  try {
    const integrity = db.prepare('PRAGMA integrity_check').get() as { integrity_check?: string } | undefined;
    log.info('[DB] Startup integrity_check:', integrity?.integrity_check || 'ok');
  } catch (intErr: any) {
    log.warn('[DB] Integrity check warning:', intErr?.message);
  }

  // Back up before running any pending migrations
  const hasMigrationsTable = (db.prepare(
    "SELECT 1 FROM sqlite_master WHERE type='table' AND name='_migrations'"
  ).get() as any);

  if (hasMigrationsTable || !isFreshDatabase) {
    createDatabaseBackup(dbPath, 'pre-migration', db);
  }

  runMigrations(db, dbPath);

  // Only seed an empty brand-new database; NEVER overwrite or reseed existing business data
  const productCount = (db.prepare('SELECT COUNT(*) as count FROM products WHERE deleted_at IS NULL').get() as { count: number })?.count ?? 0;
  const invoiceCount = (db.prepare('SELECT COUNT(*) as count FROM invoices').get() as { count: number })?.count ?? 0;
  if (isFreshDatabase && productCount === 0 && invoiceCount === 0) {
    log.info('[DB] Empty database detected — initializing starter catalog...');
    seedDemoData(db);
  }

  dbInstance = db;
  return db;
}

export function getDb(): SqlDatabase {
  if (!dbInstance) {
    throw new Error('[DB] Database not initialized. Call initDatabase() first.');
  }
  return dbInstance;
}

function runMigrations(db: SqlDatabase, _dbPath: string) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      executed_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Safe helper to add a column only if it doesn't already exist
  function safeAddColumn(table: string, column: string, definition: string) {
    // Check if the table exists first
    const tableExists = (db.prepare(
      `SELECT 1 FROM sqlite_master WHERE type='table' AND name=?`
    ).get(table) as any);
    if (!tableExists) {
      log.warn(`[DB] safeAddColumn skipped: table '${table}' does not exist`);
      return;
    }
    const cols = (db.prepare(`PRAGMA table_info(${table})`).all() as any[]);
    if (!cols.find((c: any) => c.name === column)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
      log.info(`[DB] Added column ${table}.${column}`);
    }
  }

  // Ensure critical tables exist across all existing database schemas
  db.exec(`
    CREATE TABLE IF NOT EXISTS invoice_requests (
      request_id TEXT PRIMARY KEY,
      payload_hash TEXT NOT NULL,
      invoice_id INTEGER NOT NULL,
      invoice_no INTEGER NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS cash_registers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL DEFAULT 'Counter 01',
      branch_id INTEGER DEFAULT 1,
      terminal_id TEXT UNIQUE,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS register_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      register_id INTEGER NOT NULL DEFAULT 1,
      user_id INTEGER NOT NULL DEFAULT 1,
      cashier_name TEXT,
      opened_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      closed_at DATETIME,
      opening_cash_minor INTEGER NOT NULL DEFAULT 0,
      closing_cash_minor INTEGER,
      expected_cash_minor INTEGER,
      difference_minor INTEGER,
      notes TEXT,
      status TEXT DEFAULT 'open',
      opening_denominations_json TEXT,
      closing_denominations_json TEXT,
      cash_in_minor INTEGER DEFAULT 0,
      cash_out_minor INTEGER DEFAULT 0,
      handover_notes TEXT,
      is_blind_closed INTEGER DEFAULT 0,
      cash_sales_minor INTEGER DEFAULT 0,
      card_sales_minor INTEGER DEFAULT 0,
      credit_sales_minor INTEGER DEFAULT 0,
      total_invoices INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS sales_returns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uuid TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
      return_no INTEGER NOT NULL,
      original_invoice_id INTEGER,
      original_invoice_no INTEGER,
      customer_id INTEGER,
      customer_name TEXT,
      return_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      items_json TEXT NOT NULL DEFAULT '[]',
      total_qty REAL NOT NULL DEFAULT 0,
      refund_minor INTEGER NOT NULL DEFAULT 0,
      refund_method TEXT DEFAULT 'cash',
      reason TEXT,
      processed_by TEXT,
      shift_id INTEGER,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS price_rate_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER,
      sku TEXT,
      product_name TEXT,
      old_cost_minor INTEGER DEFAULT 0,
      new_cost_minor INTEGER DEFAULT 0,
      old_retail_minor INTEGER DEFAULT 0,
      new_retail_minor INTEGER DEFAULT 0,
      old_wholesale_minor INTEGER DEFAULT 0,
      new_wholesale_minor INTEGER DEFAULT 0,
      reason TEXT,
      changed_by TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // CREATE TABLE IF NOT EXISTS cannot add the column needed by migration 005
  // to registers from an older or interrupted startup. Leave existing rows as-is.
  safeAddColumn('cash_registers', 'terminal_id', 'TEXT');
  db.exec("INSERT OR IGNORE INTO cash_registers (id, name, terminal_id) VALUES (1, 'Counter 01', 'POS-001')");

  // Migrate legacy data from shifts to register_sessions if needed
  try {
    const hasShifts = (db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='shifts'").get() as any);
    if (hasShifts) {
      db.exec(`
        INSERT OR IGNORE INTO register_sessions (id, register_id, user_id, opened_at, closed_at, opening_cash_minor, closing_cash_minor, expected_cash_minor, difference_minor, notes, status)
        SELECT id, register_id, user_id, opened_at, closed_at, opening_cash_minor, closing_cash_minor, expected_cash_minor, difference_minor, notes, status
        FROM shifts;
      `);
    }
  } catch (err: any) {
    log.warn('[DB] Legacy shifts migration warning:', err?.message);
  }

  // Ensure critical columns exist across all existing database schemas
  const criticalColumns = [
    { table: 'users', col: 'deleted_at', def: 'DATETIME' },
    { table: 'users', col: 'uuid', def: 'TEXT' },
    { table: 'users', col: 'lang_pref', def: "TEXT DEFAULT 'en'" },
    { table: 'users', col: 'theme_pref', def: "TEXT DEFAULT 'light'" },
    { table: 'users', col: 'device_id', def: 'TEXT' },
    { table: 'users', col: 'sync_state', def: "TEXT DEFAULT 'synced'" },
    { table: 'users', col: 'updated_at', def: 'DATETIME' },
    { table: 'categories', col: 'deleted_at', def: 'DATETIME' },
    { table: 'categories', col: 'uuid', def: 'TEXT' },
    { table: 'categories', col: 'name_alt', def: 'TEXT' },
    { table: 'categories', col: 'created_at', def: 'DATETIME' },
    { table: 'categories', col: 'updated_at', def: 'DATETIME' },
    { table: 'brands', col: 'uuid', def: 'TEXT' },
    { table: 'brands', col: 'deleted_at', def: 'DATETIME' },
    { table: 'products', col: 'deleted_at', def: 'DATETIME' },
    { table: 'products', col: 'uuid', def: 'TEXT' },
    { table: 'products', col: 'image_path', def: 'TEXT' },
    { table: 'products', col: 'thumb_path', def: 'TEXT' },
    { table: 'products', col: 'updated_at', def: 'DATETIME' },
    { table: 'customers', col: 'deleted_at', def: 'DATETIME' },
    { table: 'customers', col: 'uuid', def: 'TEXT' },
    { table: 'customers', col: 'father_name', def: 'TEXT' },
    { table: 'customers', col: 'cnic_no', def: 'TEXT' },
    { table: 'customers', col: 'cnic_front_image', def: 'TEXT' },
    { table: 'customers', col: 'cnic_back_image', def: 'TEXT' },
    { table: 'customers', col: 'photo_path', def: 'TEXT' },
    { table: 'customers', col: 'dob', def: 'DATE' },
    { table: 'customers', col: 'whatsapp', def: 'TEXT' },
    { table: 'customers', col: 'guarantor_name', def: 'TEXT' },
    { table: 'customers', col: 'guarantor_phone', def: 'TEXT' },
    { table: 'customers', col: 'due_days', def: 'INTEGER DEFAULT 30' },
    { table: 'customers', col: 'opening_balance_minor', def: 'INTEGER DEFAULT 0' },
    { table: 'customers', col: 'price_tier', def: 'TEXT' },
    { table: 'customers', col: 'notes', def: 'TEXT' },
    { table: 'customers', col: 'updated_at', def: 'DATETIME' },
    { table: 'suppliers', col: 'deleted_at', def: 'DATETIME' },
    { table: 'suppliers', col: 'uuid', def: 'TEXT' },
    { table: 'suppliers', col: 'logo_image', def: 'TEXT' },
    { table: 'suppliers', col: 'contact_persons', def: 'TEXT' },
    { table: 'suppliers', col: 'email', def: 'TEXT' },
    { table: 'suppliers', col: 'ntn_strn', def: 'TEXT' },
    { table: 'suppliers', col: 'bank_name', def: 'TEXT' },
    { table: 'suppliers', col: 'bank_account_title', def: 'TEXT' },
    { table: 'suppliers', col: 'bank_iban', def: 'TEXT' },
    { table: 'suppliers', col: 'documents', def: 'TEXT' },
    { table: 'suppliers', col: 'updated_at', def: 'DATETIME' },
    { table: 'invoices', col: 'deleted_at', def: 'DATETIME' },
    { table: 'invoices', col: 'uuid', def: 'TEXT' },
    { table: 'invoices', col: 'register_session_id', def: 'INTEGER' },
    { table: 'invoices', col: 'updated_at', def: 'DATETIME' },
    { table: 'sales_returns', col: 'deleted_at', def: 'DATETIME' },
    { table: 'sales_returns', col: 'uuid', def: 'TEXT' },
    { table: 'sales_returns', col: 'invoice_id', def: 'INTEGER' },
    { table: 'sales_returns', col: 'total_refund_minor', def: 'INTEGER DEFAULT 0' },
    { table: 'sales_returns', col: 'user_id', def: 'INTEGER' },
    { table: 'sales_returns', col: 'shift_id', def: 'INTEGER' },
    { table: 'sales_returns', col: 'refund_method', def: "TEXT DEFAULT 'cash'" },
    { table: 'sales_returns', col: 'updated_at', def: 'DATETIME' },
    { table: 'purchases', col: 'deleted_at', def: 'DATETIME' },
    { table: 'purchases', col: 'uuid', def: 'TEXT' },
    { table: 'purchases', col: 'updated_at', def: 'DATETIME' },
    { table: 'branding', col: 'logo_path', def: 'TEXT' },
    { table: 'branding', col: 'splash_image', def: 'TEXT' },
    { table: 'branding', col: 'favicon', def: 'TEXT' },
    { table: 'branding', col: 'updated_at', def: 'DATETIME' },
    { table: 'business_profile', col: 'logo_path', def: 'TEXT' },
    { table: 'accounts', col: 'is_active', def: 'INTEGER DEFAULT 1' },
    { table: 'expenses', col: 'category_id', def: 'INTEGER' },
    { table: 'expenses', col: 'created_at', def: 'DATETIME' },
    { table: 'branches', col: 'uuid', def: 'TEXT' },
    { table: 'branches', col: 'deleted_at', def: 'DATETIME' },
    { table: 'branches', col: 'device_id', def: 'TEXT' },
    { table: 'branches', col: 'sync_state', def: "TEXT DEFAULT 'synced'" },
    { table: 'categories', col: 'device_id', def: 'TEXT' },
    { table: 'categories', col: 'sync_state', def: "TEXT DEFAULT 'synced'" },
    { table: 'brands', col: 'created_at', def: 'DATETIME' },
    { table: 'brands', col: 'updated_at', def: 'DATETIME' },
    { table: 'brands', col: 'device_id', def: 'TEXT' },
    { table: 'brands', col: 'sync_state', def: "TEXT DEFAULT 'synced'" },
    { table: 'products', col: 'device_id', def: 'TEXT' },
    { table: 'products', col: 'sync_state', def: "TEXT DEFAULT 'synced'" },
    { table: 'stock_batches', col: 'uuid', def: 'TEXT' },
    { table: 'stock_batches', col: 'created_at', def: 'DATETIME' },
    { table: 'stock_batches', col: 'updated_at', def: 'DATETIME' },
    { table: 'stock_batches', col: 'deleted_at', def: 'DATETIME' },
    { table: 'stock_batches', col: 'device_id', def: 'TEXT' },
    { table: 'stock_batches', col: 'sync_state', def: "TEXT DEFAULT 'synced'" },
    { table: 'stock_movements', col: 'uuid', def: 'TEXT' },
    { table: 'customers', col: 'device_id', def: 'TEXT' },
    { table: 'customers', col: 'sync_state', def: "TEXT DEFAULT 'synced'" },
    { table: 'suppliers', col: 'device_id', def: 'TEXT' },
    { table: 'suppliers', col: 'sync_state', def: "TEXT DEFAULT 'synced'" },
    { table: 'invoices', col: 'device_id', def: 'TEXT' },
    { table: 'invoices', col: 'sync_state', def: "TEXT DEFAULT 'synced'" },
    { table: 'invoice_items', col: 'uuid', def: 'TEXT' },
    { table: 'payments', col: 'uuid', def: 'TEXT' },
    { table: 'sales_returns', col: 'device_id', def: 'TEXT' },
    { table: 'sales_returns', col: 'sync_state', def: "TEXT DEFAULT 'synced'" },
    { table: 'purchases', col: 'created_at', def: 'DATETIME' },
    { table: 'purchases', col: 'device_id', def: 'TEXT' },
    { table: 'purchases', col: 'sync_state', def: "TEXT DEFAULT 'synced'" },
    { table: 'ledger_entries', col: 'created_at', def: 'DATETIME' },
    { table: 'register_sessions', col: 'opening_denominations_json', def: 'TEXT' },
    { table: 'register_sessions', col: 'closing_denominations_json', def: 'TEXT' },
    { table: 'register_sessions', col: 'cash_in_minor', def: 'INTEGER DEFAULT 0' },
    { table: 'register_sessions', col: 'cash_out_minor', def: 'INTEGER DEFAULT 0' },
    { table: 'register_sessions', col: 'handover_notes', def: 'TEXT' },
    { table: 'register_sessions', col: 'is_blind_closed', def: 'INTEGER DEFAULT 0' },
    { table: 'register_sessions', col: 'cashier_name', def: 'TEXT' },
    { table: 'products', col: 'unit_name', def: "TEXT DEFAULT 'pcs'" },
    { table: 'products', col: 'pricing_type', def: "TEXT DEFAULT 'standard'" },
    { table: 'products', col: 'wholesale_price_minor', def: 'INTEGER DEFAULT 0' },
    { table: 'invoice_items', col: 'weight_kg', def: 'REAL DEFAULT 0' },
    { table: 'invoice_items', col: 'pricing_mode', def: "TEXT DEFAULT 'retail'" },
    { table: 'invoices', col: 'pricing_mode', def: "TEXT DEFAULT 'retail'" },
    { table: 'invoices', col: 'cash_received_minor', def: 'INTEGER DEFAULT 0' },
    { table: 'invoices', col: 'change_returned_minor', def: 'INTEGER DEFAULT 0' },
    { table: 'invoices', col: 'cash_received', def: 'INTEGER DEFAULT 0' },
    { table: 'invoices', col: 'change_returned', def: 'INTEGER DEFAULT 0' },
    { table: 'invoices', col: 'payment_method', def: "TEXT DEFAULT 'cash'" },
    { table: 'customers', col: 'loyalty_points', def: 'INTEGER DEFAULT 0' },
    { table: 'products', col: 'subcategory_id', def: 'INTEGER' },
    { table: 'products', col: 'wholesale_price_minor', def: 'INTEGER DEFAULT 0' },
  ];
  for (const c of criticalColumns) {
    safeAddColumn(c.table, c.col, c.def);
  }

  const migrationsDir = path.join(__dirname, 'migrations');
  const devMigrationsDir = path.join(process.cwd(), 'electron', 'db', 'migrations');
  const targetDir = fs.existsSync(migrationsDir) ? migrationsDir : devMigrationsDir;

  if (!fs.existsSync(targetDir)) {
    log.warn(`[DB] Migrations directory not found at ${targetDir}`);
    return;
  }

  const files = fs.readdirSync(targetDir).filter(f => f.endsWith('.sql')).sort();
  for (const file of files) {
    const alreadyRan = db.prepare('SELECT 1 FROM _migrations WHERE name = ?').get(file);
    if (!alreadyRan) {
      log.info(`[DB] Applying migration: ${file}`);
      const sql = fs.readFileSync(path.join(targetDir, file), 'utf-8');
      // Apply migration in a transaction
      const applyMigration = (db as any).transaction(() => {
        db.exec(sql);
      });
      applyMigration();
      // Handle any additional safe column additions for known migrations
      if (file === '002_fts5_and_security.sql') {
        safeAddColumn('invoices', 'invoice_hash', 'TEXT');
        safeAddColumn('invoices', 'prev_invoice_hash', 'TEXT');
      }
      if (file === '003_notifications_and_hr.sql') {
        safeAddColumn('invoice_items', 'cost_minor', 'INTEGER NOT NULL DEFAULT 0');
      }
      if (file === '004_staff_and_audit.sql') {
        safeAddColumn('staff_profiles', 'leave_date', 'DATE');
        safeAddColumn('staff_profiles', 'notes', 'TEXT');
        safeAddColumn('staff_profiles', 'user_id', 'INTEGER');
        safeAddColumn('staff_profiles', 'role', "TEXT DEFAULT 'Cashier'");
        safeAddColumn('staff_profiles', 'pin', 'TEXT');
        safeAddColumn('staff_profiles', 'password_hash', 'TEXT');
        safeAddColumn('staff_profiles', 'max_discount_percent', 'REAL DEFAULT 5');
        safeAddColumn('staff_profiles', 'can_void', 'INTEGER DEFAULT 0');
        safeAddColumn('staff_profiles', 'can_override_price', 'INTEGER DEFAULT 0');
        safeAddColumn('payroll', 'status', "TEXT DEFAULT 'pending'");
        safeAddColumn('payroll', 'notes', 'TEXT');
      }
      if (file === '005_business_modules.sql') {
        safeAddColumn('purchases', 'po_number', 'TEXT');
        safeAddColumn('purchases', 'stage', "TEXT DEFAULT 'invoice'");
        safeAddColumn('purchases', 'batch_no', 'TEXT');
        safeAddColumn('purchases', 'expiry_date', 'DATE');
        safeAddColumn('purchases', 'landed_cost_minor', 'INTEGER DEFAULT 0');
        safeAddColumn('purchase_items', 'batch_no', 'TEXT');
        safeAddColumn('purchase_items', 'expiry_date', 'DATE');
        safeAddColumn('purchase_items', 'received_qty', 'REAL DEFAULT 0');
        safeAddColumn('register_sessions', 'opening_denominations_json', 'TEXT');
        safeAddColumn('register_sessions', 'closing_denominations_json', 'TEXT');
        safeAddColumn('register_sessions', 'cash_in_minor', 'INTEGER DEFAULT 0');
        safeAddColumn('register_sessions', 'cash_out_minor', 'INTEGER DEFAULT 0');
        safeAddColumn('register_sessions', 'handover_notes', 'TEXT');
        safeAddColumn('register_sessions', 'is_blind_closed', 'INTEGER DEFAULT 0');
        safeAddColumn('invoices', 'is_duplicate_printed', 'INTEGER DEFAULT 0');
        safeAddColumn('invoices', 'void_reason', 'TEXT');
        safeAddColumn('invoices', 'cashier_name', 'TEXT');
      }
      db.prepare('INSERT INTO _migrations (name) VALUES (?)').run(file);
      log.info(`[DB] Migration applied: ${file}`);
    }
  }
}
