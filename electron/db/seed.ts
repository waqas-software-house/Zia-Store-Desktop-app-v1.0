// electron/db/seed.ts - Seed database with complete initial data
import type { SqlDatabase } from './database';

export function seedDemoData(db: SqlDatabase) {
  console.log('[DB] Seeding production demo dataset...');

  const seed = db.transaction(() => {
    // 1. Roles & Permissions
    db.prepare("INSERT OR IGNORE INTO roles (id, name, description) VALUES (1, 'Admin', 'System Administrator with full access')").run();
    db.prepare("INSERT OR IGNORE INTO roles (id, name, description) VALUES (2, 'Manager', 'Store Manager with inventory & reports access')").run();
    db.prepare("INSERT OR IGNORE INTO roles (id, name, description) VALUES (3, 'Cashier', 'POS Billing & Cash Register Cashier')").run();

    // Default Users (admin, manager, cashier)
    db.prepare(`
      INSERT OR IGNORE INTO users (id, username, name, role_id, pin, lang_pref, theme_pref, is_active)
      VALUES (1, 'admin', 'Zia Admin', 1, '1234', 'en', 'light', 1)
    `).run();

    db.prepare(`
      INSERT OR IGNORE INTO users (id, username, name, role_id, pin, lang_pref, theme_pref, is_active)
      VALUES (2, 'manager', 'Asad Manager', 2, '2233', 'en', 'light', 1)
    `).run();

    db.prepare(`
      INSERT OR IGNORE INTO users (id, username, name, role_id, pin, lang_pref, theme_pref, is_active)
      VALUES (3, 'cashier', 'Tariq Cashier', 3, '5566', 'en', 'light', 1)
    `).run();

    // 2. Settings & Business Profile
    const defaultSettings = [
      ['store_name', 'Zia Store Malakand'],
      ['phone', '+92 300 1234567'],
      ['address', 'Main Bazaar, Malakand, Khyber Pakhtunkhwa'],
      ['currency', 'PKR'],
      ['currency_symbol', 'Rs'],
      ['vat_percent', '0'],
      ['auto_qty', '0'],
      ['theme', 'light'],
      ['lang', 'en'],
      ['allow_negative_stock', '0'],
    ];

    const insertSetting = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
    for (const [k, v] of defaultSettings) {
      insertSetting.run(k, v);
    }

    db.prepare(`
      INSERT OR REPLACE INTO business_profile (id, name, address, phone, email, ntn_strn, receipt_header, receipt_footer)
      VALUES (1, 'Zia Store Malakand', 'Main Bazaar, Malakand, KPK', '+92 300 1234567', 'info@ziastore.pk', 'NTN-8947291-7', 'Welcome to Zia Store Malakand', 'Thank you for shopping with us! Returns within 7 days with receipt.')
    `).run();

    db.prepare(`
      INSERT OR REPLACE INTO branding (id, splash_tagline, splash_bg, splash_duration, splash_animation)
      VALUES (1, 'Fast. Offline. Resilient POS.', '#0f172a', 2000, 'fade')
    `).run();

    // 3. Branches & Cash Registers
    db.prepare('INSERT OR IGNORE INTO branches (id, name, code, address) VALUES (1, ?, ?, ?)').run('Malakand Main Branch', 'MN01', 'Main Bazaar');
    db.prepare('INSERT OR IGNORE INTO cash_registers (id, name, branch_id) VALUES (1, ?, 1)').run('Counter 01');

    // Open active shift for testing
    db.prepare(`
      INSERT OR IGNORE INTO register_sessions (id, register_id, user_id, opening_cash_minor, status)
      VALUES (1, 1, 1, 500000, 'open')
    `).run();

    // 4. Categories (15 categories exactly as requested)
    const categories = [
      { id: 1, name: 'Soft Drink', sort_order: 1, color: '#2563eb' },
      { id: 2, name: 'Juice', sort_order: 2, color: '#f59e0b' },
      { id: 3, name: 'Cigar', sort_order: 3, color: '#78716c' },
      { id: 4, name: 'CD & Sweets', sort_order: 4, color: '#ec4899' },
      { id: 5, name: 'Others', sort_order: 5, color: '#64748b' },
      { id: 6, name: 'Clean', sort_order: 6, color: '#06b6d4' },
      { id: 7, name: 'Jackets', sort_order: 7, color: '#4f46e5' },
      { id: 8, name: 'Miry', sort_order: 8, color: '#10b981' },
      { id: 9, name: 'Rice', sort_order: 9, color: '#84cc16' },
      { id: 10, name: 'Dall', sort_order: 10, color: '#d97706' },
      { id: 11, name: 'Ladies Pant', sort_order: 11, color: '#db2777' },
      { id: 12, name: 'Urban', sort_order: 12, color: '#8b5cf6' },
      { id: 13, name: 'Nase', sort_order: 13, color: '#ea580c' },
      { id: 14, name: 'New Born', sort_order: 14, color: '#14b8a6' },
      { id: 15, name: 'Variety', sort_order: 15, color: '#6366f1' },
    ];

    const insertCat = db.prepare('INSERT OR REPLACE INTO categories (id, name, sort_order, color) VALUES (?, ?, ?, ?)');
    for (const cat of categories) {
      insertCat.run(cat.id, cat.name, cat.sort_order, cat.color);
    }

    // 5. Units
    db.prepare("INSERT OR IGNORE INTO units (id, name, short_code) VALUES (1, 'Piece', 'pcs')").run();
    db.prepare("INSERT OR IGNORE INTO units (id, name, short_code) VALUES (2, 'Kilogram', 'kg')").run();
    db.prepare("INSERT OR IGNORE INTO units (id, name, short_code) VALUES (3, 'Liter', 'ltr')").run();
    db.prepare("INSERT OR IGNORE INTO units (id, name, short_code) VALUES (4, 'Pack', 'pk')").run();

    // 6. 30 Demo Products with Pakistani Retail SKUs, Barcodes & minor units (paisa)
    const demoProducts = [
      // 1-8: Western Garments matching POS Screenshot
      { sku: 'WST-009', barcode: '0401', name: 'WESTERN 9', nameAlt: 'ویسٹرن ۹', catId: 11, cost: 240000, rate: 309900, stock: 50 },
      { sku: 'WST-010', barcode: '0402', name: 'WESTERN 10', nameAlt: 'ویسٹرن ۱۰', catId: 11, cost: 180000, rate: 239900, stock: 45 },
      { sku: 'WST-008', barcode: '0403', name: 'WESTERN 8', nameAlt: 'ویسٹرن ۸', catId: 11, cost: 140000, rate: 179900, stock: 60 },
      { sku: 'WST-007', barcode: '0404', name: 'WESTERN 7', nameAlt: 'ویسٹرن ۷', catId: 11, cost: 200000, rate: 259900, stock: 40 },
      { sku: 'WST-005', barcode: '0405', name: 'WESTERN 5', nameAlt: 'ویسٹرن ۵', catId: 7, cost: 300000, rate: 399900, stock: 35 },
      { sku: 'WST-004', barcode: '0406', name: 'WESTERN 4', nameAlt: 'ویسٹرن ۴', catId: 7, cost: 220000, rate: 289900, stock: 30 },
      { sku: 'WST-003', barcode: '0407', name: 'WESTERN 3', nameAlt: 'ویسٹرن ۳', catId: 7, cost: 290000, rate: 389900, stock: 25 },
      { sku: 'WST-002', barcode: '0408', name: 'WESTERN 2', nameAlt: 'ویسٹرن ۲', catId: 12, cost: 210000, rate: 279900, stock: 30 },
      { sku: 'WST-001', barcode: '0409', name: 'WESTERN 1', nameAlt: 'ویسٹرن ۱', catId: 12, cost: 190000, rate: 249900, stock: 28 },

      // 9-13: Soft Drinks
      { sku: 'DRK-001', barcode: '1001', name: 'Pepsi 500ml', nameAlt: 'پیپسی ۵۰۰ ملی', catId: 1, cost: 8000, rate: 10000, stock: 120 },
      { sku: 'DRK-002', barcode: '1002', name: 'Coca Cola 1.5L', nameAlt: 'کوکا کولا ۱.۵ لیٹر', catId: 1, cost: 16000, rate: 20000, stock: 85 },
      { sku: 'DRK-003', barcode: '1003', name: 'Mountain Dew 500ml', nameAlt: 'ماؤنٹین ڈیو ۵۰۰ ملی', catId: 1, cost: 8000, rate: 10000, stock: 90 },
      { sku: 'DRK-004', barcode: '1004', name: 'Sprite 500ml', nameAlt: 'سپرائٹ ۵۰۰ ملی', catId: 1, cost: 8000, rate: 10000, stock: 110 },
      { sku: 'DRK-005', barcode: '1005', name: '7Up 1.5L', nameAlt: 'سیون اپ ۱.۵ لیٹر', catId: 1, cost: 16000, rate: 20000, stock: 70 },

      // 14-16: Juices
      { sku: 'JUC-001', barcode: '2001', name: 'Mango Juice 1L', nameAlt: 'مینگو جوس ۱ لیٹر', catId: 2, cost: 28000, rate: 35000, stock: 50 },
      { sku: 'JUC-002', barcode: '2002', name: 'Apple Juice 200ml', nameAlt: 'سیب جوس ۲۰۰ ملی', catId: 2, cost: 7000, rate: 9000, stock: 150 },
      { sku: 'JUC-003', barcode: '2003', name: 'Nestle Fruita Vitals 1L', nameAlt: 'نیسلے فروٹا وائٹلز', catId: 2, cost: 35000, rate: 42000, stock: 40 },

      // 17-18: Cigars
      { sku: 'CIG-001', barcode: '5001', name: 'Gold Leaf Regular', nameAlt: 'گولڈ لیف', catId: 3, cost: 48000, rate: 55000, stock: 200 },
      { sku: 'CIG-002', barcode: '5002', name: 'Capstan Filter', nameAlt: 'کیپسٹن', catId: 3, cost: 24000, rate: 28000, stock: 180 },

      // 19-20: CD & Sweets
      { sku: 'SWT-001', barcode: '7001', name: 'Cadbury Dairy Milk 75g', nameAlt: 'کیڈبری ڈیری ملک', catId: 4, cost: 20000, rate: 25000, stock: 140 },
      { sku: 'SWT-002', barcode: '7002', name: 'Sooper Biscuit Family', nameAlt: 'سوپر بسکٹ فیملی', catId: 4, cost: 9500, rate: 12000, stock: 95 },

      // 21-22: Clean
      { sku: 'CLN-001', barcode: '6001', name: 'Surf Excel 1kg', nameAlt: 'سرف ایکسل ۱ کلو', catId: 6, cost: 55000, rate: 65000, stock: 95 },
      { sku: 'CLN-002', barcode: '6002', name: 'Dettol Soap 100g', nameAlt: 'ڈیٹول صابن', catId: 6, cost: 12000, rate: 15000, stock: 250 },

      // 23-24: Rice & Dall
      { sku: 'GRN-001', barcode: '3001', name: 'Super Basmati Rice 5kg', nameAlt: 'سپر باسمتی چاول ۵ کلو', catId: 9, cost: 155000, rate: 185000, stock: 65 },
      { sku: 'GRN-002', barcode: '3002', name: 'Kainat Basmati 1kg', nameAlt: 'کائنات باسمتی ۱ کلو', catId: 9, cost: 31000, rate: 39000, stock: 100 },
      { sku: 'DAL-001', barcode: '4001', name: 'Daal Chana 1kg', nameAlt: 'دال چنا ۱ کلو', catId: 10, cost: 26000, rate: 32000, stock: 80 },
      { sku: 'DAL-002', barcode: '4002', name: 'Daal Mash 1kg', nameAlt: 'دال ماش ۱ کلو', catId: 10, cost: 44000, rate: 52000, stock: 75 },

      // 25-27: Jackets, Urban & New Born
      { sku: 'JCK-001', barcode: '8001', name: 'Leather Biker Jacket M', nameAlt: 'لیدر جیکٹ میڈیم', catId: 7, cost: 550000, rate: 750000, stock: 15 },
      { sku: 'URB-001', barcode: '8002', name: 'Urban Denim Shirt L', nameAlt: 'اربن ڈینم شرٹ', catId: 12, cost: 220000, rate: 295000, stock: 22 },
      { sku: 'NWB-001', barcode: '9001', name: 'New Born Romper Set', nameAlt: 'نیو بارن رومپر سیٹ', catId: 14, cost: 110000, rate: 165000, stock: 35 },

      // 28-30: Miry, Nase & Variety
      { sku: 'MIR-001', barcode: '9002', name: 'Miry Shawl Special', nameAlt: 'میری شال اسپیشل', catId: 8, cost: 190000, rate: 260000, stock: 20 },
      { sku: 'NAS-001', barcode: '9003', name: 'Nase Fabric Unstitched', nameAlt: 'ناس ان سلے کپڑے', catId: 13, cost: 280000, rate: 380000, stock: 18 },
      { sku: 'VAR-001', barcode: '9004', name: 'Variety Mix Pack', nameAlt: 'ورائٹی مکس پیک', catId: 15, cost: 95000, rate: 130000, stock: 40 },
    ];

    const insertProd = db.prepare(`
      INSERT INTO products (sku, barcode, name, name_alt, category_id, cost_minor, sale_price_minor, current_stock)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const p of demoProducts) {
      insertProd.run(p.sku, p.barcode, p.name, p.nameAlt, p.catId, p.cost, p.rate, p.stock);
    }

    // 7. Customers (CASH SALE customer default walk-in + credit clients)
    const insertCustomer = db.prepare(`
      INSERT OR REPLACE INTO customers (id, name, phone, address, tax_status, credit_limit_minor, current_balance_minor, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `);
    insertCustomer.run(1, 'CASH SALE', '', 'Walk-in cash customer', 'Non-Filer', 0, 0);
    insertCustomer.run(2, 'Ahmad Khan', '0300-1112233', 'Thana, Malakand', 'Filer', 10000000, 0);
    insertCustomer.run(3, 'Zia Ur Rehman', '0345-9988776', 'Batkhela Bazaar, Malakand', 'Filer', 25000000, 150000);
    insertCustomer.run(4, 'Malakand Traders', '0312-3456789', 'Dargai Market, Malakand', 'Non-Filer', 50000000, 320000);

    // 8. Demo Suppliers
    const insertSupplier = db.prepare(`
      INSERT OR REPLACE INTO suppliers (id, name, company_name, phone, address, current_balance_minor, is_active)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `);
    insertSupplier.run(1, 'Peshawar Garments Hub', 'Peshawar Garments Ltd', '0301-5554433', 'Grain Market, Peshawar', 4500000);
    insertSupplier.run(2, 'Universal Beverages', 'Universal Bottling KPK', '0321-7778899', 'Industrial Estate, Peshawar', 1200000);

    // 9. Staff Profiles
    const insertStaff = db.prepare(`
      INSERT OR IGNORE INTO staff_profiles (id, full_name, father_name, phone, designation, salary_minor, is_active)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `);
    insertStaff.run(1, 'Muhammad Tariq', 'Abdul Rashid', '0333-1234567', 'Senior Cashier', 4500000);
    insertStaff.run(2, 'Asad Ullah', 'Gul Muhammad', '0344-9876543', 'Floor Manager', 6500000);

    // 10. Sequential Counters (Starting at #71 to match reference screen)
    db.prepare("INSERT OR REPLACE INTO invoice_counters (series, next_no) VALUES ('INV', 71)").run();

    // 11. Default Chart of Accounts
    const defaultAccounts = [
      { code: '1010', name: 'Cash on Hand', type: 'Asset' },
      { code: '1020', name: 'Bank Account', type: 'Asset' },
      { code: '1030', name: 'Accounts Receivable', type: 'Asset' },
      { code: '1040', name: 'Inventory Asset', type: 'Asset' },
      { code: '2010', name: 'Accounts Payable', type: 'Liability' },
      { code: '3010', name: 'Owner Equity', type: 'Equity' },
      { code: '4010', name: 'Sales Revenue', type: 'Revenue' },
      { code: '5010', name: 'Cost of Goods Sold', type: 'Expense' },
      { code: '5020', name: 'Operating Expenses', type: 'Expense' },
    ];
    const insertAccount = db.prepare('INSERT OR IGNORE INTO accounts (code, name, type) VALUES (?, ?, ?)');
    for (const acc of defaultAccounts) {
      insertAccount.run(acc.code, acc.name, acc.type);
    }
  });

  seed();
  console.log('[DB] Seeding completed: 3 users, 15 categories, 30 demo products, CASH SALE walk-in customer.');
}
