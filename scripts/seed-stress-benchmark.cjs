// scripts/seed-stress-benchmark.cjs — High-scale Stress & Performance Benchmark CLI
// Benchmarks 100,000 Products and 200,000 Invoice Line Items against PRD performance requirements
const Database = require('better-sqlite3');
const path = require('path');
const os = require('os');
const fs = require('fs');
const { performance } = require('perf_hooks');

console.log('================================================================');
console.log(' ZIA STORE MALAKAND — HIGH-SCALE STRESS & PERFORMANCE BENCHMARK');
console.log('================================================================');

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pos-benchmark-'));
const dbPath = path.join(tempDir, 'stress_benchmark.sqlite');

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('synchronous = NORMAL');
db.pragma('cache_size = -64000'); // 64MB cache
db.pragma('temp_store = MEMORY');

// Initialize schema
db.exec(`
  CREATE TABLE products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sku TEXT UNIQUE,
    barcode TEXT,
    name TEXT NOT NULL,
    category_id INTEGER DEFAULT 1,
    cost_minor INTEGER NOT NULL,
    sale_price_minor INTEGER NOT NULL,
    current_stock INTEGER DEFAULT 50,
    reorder_level INTEGER DEFAULT 5,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX idx_products_barcode ON products (barcode);
  CREATE INDEX idx_products_sku ON products (sku);
  CREATE INDEX idx_products_name ON products (name);

  CREATE TABLE invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_no INTEGER UNIQUE,
    date DATETIME DEFAULT CURRENT_TIMESTAMP,
    customer_id INTEGER DEFAULT 1,
    subtotal_minor INTEGER NOT NULL,
    discount_minor INTEGER DEFAULT 0,
    grand_total_minor INTEGER NOT NULL,
    paid_minor INTEGER NOT NULL,
    payment_type TEXT DEFAULT 'cash'
  );

  CREATE TABLE invoice_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    qty INTEGER NOT NULL,
    rate_minor INTEGER NOT NULL,
    discount_minor INTEGER DEFAULT 0,
    line_total_minor INTEGER NOT NULL
  );
  CREATE INDEX idx_items_invoice ON invoice_items (invoice_id);
  CREATE INDEX idx_items_product ON invoice_items (product_id);
`);

console.log('Schema initialized in WAL mode. Starting benchmark...');

// 1. Bulk Seed 100,000 Products
console.log('\n[1/3] Seeding 100,000 Products in batches...');
const startProd = performance.now();
const insertProduct = db.prepare(`
  INSERT INTO products (sku, barcode, name, cost_minor, sale_price_minor, current_stock)
  VALUES (?, ?, ?, ?, ?, ?)
`);

const seedBatch = db.transaction((startIdx, count) => {
  for (let i = startIdx; i < startIdx + count; i++) {
    insertProduct.run(
      `SKU-${1000000 + i}`,
      `89640000${i}`,
      `Retail Item Brand ${i}`,
      15000,
      22000,
      100
    );
  }
});

for (let b = 0; b < 100; b++) {
  seedBatch(b * 1000, 1000);
}
const elapsedProd = performance.now() - startProd;
console.log(`  ✓ 100,000 Products inserted in ${(elapsedProd / 1000).toFixed(2)}s (${Math.round(100000 / (elapsedProd / 1000))} items/sec)`);

// 2. Bulk Seed 200,000 Invoice Line Items
console.log('\n[2/3] Seeding 200,000 Invoice Line Items across 40,000 Transactions...');
const startInv = performance.now();

const insertInvoice = db.prepare(`
  INSERT INTO invoices (invoice_no, subtotal_minor, grand_total_minor, paid_minor)
  VALUES (?, ?, ?, ?)
`);

const insertItem = db.prepare(`
  INSERT INTO invoice_items (invoice_id, product_id, qty, rate_minor, line_total_minor)
  VALUES (?, ?, ?, ?, ?)
`);

const seedInvoiceBatch = db.transaction((invStart, count) => {
  for (let i = invStart; i < invStart + count; i++) {
    insertInvoice.run(i, 110000, 110000, 110000);
    // 5 items per invoice = 200,000 line items total
    for (let k = 1; k <= 5; k++) {
      insertItem.run(i, ((i * 5 + k) % 100000) + 1, 1, 22000, 22000);
    }
  }
});

for (let b = 0; b < 40; b++) {
  seedInvoiceBatch(b * 1000 + 1, 1000);
}
const elapsedInv = performance.now() - startInv;
console.log(`  ✓ 200,000 Invoice Items inserted in ${(elapsedInv / 1000).toFixed(2)}s (${Math.round(200000 / (elapsedInv / 1000))} rows/sec)`);

// 3. Performance Metrics Verification against PRD SLAs
console.log('\n[3/3] Executing PRD SLA Verification Queries...');

// Test A: Single item lookup by Barcode (< 50ms)
const lookupBarcode = db.prepare('SELECT * FROM products WHERE barcode = ?');
const t1 = performance.now();
const prodMatch = lookupBarcode.get('8964000075000');
const e1 = performance.now() - t1;

// Test B: 200,000 Line Items Financial Summary Report (< 2.0s)
const reportQuery = db.prepare(`
  SELECT 
    COUNT(*) as total_lines,
    SUM(qty) as total_qty,
    SUM(line_total_minor) as grand_total_minor,
    AVG(rate_minor) as average_unit_rate
  FROM invoice_items
`);
const t2 = performance.now();
const reportData = reportQuery.get();
const e2 = performance.now() - t2;

// Test C: Top 10 Best-Selling Products Group By Aggregation
const topProductsQuery = db.prepare(`
  SELECT product_id, COUNT(*) as sales_count, SUM(qty) as total_units
  FROM invoice_items
  GROUP BY product_id
  ORDER BY total_units DESC
  LIMIT 10
`);
const t3 = performance.now();
const topProds = topProductsQuery.all();
const e3 = performance.now() - t3;

const dbFileSize = fs.statSync(dbPath).size;

// Cleanup
db.close();
fs.rmSync(tempDir, { recursive: true, force: true });

console.log('\n================================================================');
console.log('                 PRD BENCHMARK SCORECARD');
console.log('================================================================');
console.log(`- Database Size on Disk (100k Prods + 200k Items): ${(dbFileSize / (1024 * 1024)).toFixed(2)} MB`);
console.log(`- Barcode Lookup Latency:            ${e1.toFixed(3)} ms  (Budget: < 50 ms) -> ${e1 < 50 ? 'PASS [OPTIMAL]' : 'FAIL'}`);
console.log(`- 200,000 Items Report Aggregation:  ${e2.toFixed(2)} ms (Budget: < 2000 ms) -> ${e2 < 2000 ? 'PASS [OPTIMAL]' : 'FAIL'}`);
console.log(`- Top 10 Products Aggregation:       ${e3.toFixed(2)} ms (Budget: < 1000 ms) -> ${e3 < 1000 ? 'PASS [OPTIMAL]' : 'FAIL'}`);
console.log('================================================================\n');
