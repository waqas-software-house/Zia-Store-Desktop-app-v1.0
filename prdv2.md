# Offline + Online Electron POS — Build Prompts v2 
You are a senior desktop-software architect and full-stack engineer. We are building a production-grade retail POS + mini-ERP for Windows, OFFLINE-FIRST with OPTIONAL online sync.


## PART 1 — Scaffold, database & migrations

```
PART 1: Scaffold + schema.

SCAFFOLD: /electron (main, preload, ipc, services, db, migrations, printing, backup, sync, devices), /src (shell, features/{pos,stock,sales,purchase,accounts,cash,register,staff,customers,suppliers,reports,settings,branding}, shared/{ui,hooks,lib,i18n,types}), /shared, /resources (icons, sounds, fonts, ocr-data, receipt templates). Vite+Electron, strict TS, aliases, ESLint, Prettier, Vitest. Main: single-instance lock, window-state persistence, CSP, blocked navigation, electron-log crash logs. Preload: typed `window.api` + `handle(channel, schema, fn)` returning `{ok,data}|{ok:false,error}`. Renderer: hash router, error boundary, toasts, shortcut manager, lazy routes. Scripts: dev, build, typecheck, lint, test, dist.

SCHEMA (indexes, FKs, CHECKs, timestamps, soft delete; migration runner backs up DB first):
- settings, business_profile, [NEW] branding (logo_path, splash_image, splash_tagline, splash_bg, splash_duration, splash_animation, favicon)
- users, roles, permissions, role_permissions, [NEW] user language/theme prefs
- categories, units, brands, products (sku, name, name_alt Urdu, cost, sale_price, min_price, tax_rate, reorder_level, track_stock, [NEW] image_path, thumb_path), product_barcodes, product_variants
- stock_movements, [NEW] stock_batches (batch_no, expiry_date, qty, cost) 
- customers ([NEW] photo, CNIC no, CNIC front/back images, father name, DOB, address, phone/WhatsApp, guarantor, credit_limit, due_days, opening_balance, tax_status, price_tier, notes), suppliers ([NEW] logo/image, contact persons, NTN/STRN, bank details, address, documents)
- invoices, invoice_items, payments, sales_returns(+items), purchases(+items, payments, returns), ledger_entries, accounts, journal_entries/lines, cash_book, expenses(+categories), register_sessions, held_invoices, counters (sequential numbers)
- [NEW] staff_profiles (photo, full name, father name, CNIC + images, DOB, gender, phone, address, emergency contact, join date, designation, salary, commission %, documents), attendance, salary_advances, payroll
- [NEW] devices (paired phone scanners: id, name, token_hash, last_seen, revoked), sync_outbox, sync_log, notifications
- audit_log, print_templates, backups_log

Provide seed (admin, manager, cashier users, roles, categories: Soft Drink, Juice, Cigar, CD & Sweets, Others, Clean, Jackets, Miry, Rice, Dall, Ladies Pant, Urban, Nase, New Born, Variety; 30 demo products; CASH SALE customer), repositories with prepared statements, `stockService.adjust()` and `invoiceService.complete()` (stock + ledger + cash in one transaction). Tests: totals, partial payment, credit sale, return restock, negative-stock policy.
```

---

## PART 2 — Services, IPC & secure roles

```
PART 2: Backend services + typed IPC + role security.

Services: auth, product (FTS5 search <50 ms @100k), invoice (draft, line ops, hold/resume, complete, void, return), pricing (tiers, min-price guard), tax (VAT, Filer/Non-Filer rule), payment (split, credit), stock (FEFO batches), ledger, cash, report, backup, print, settings, [NEW] file (image save/replace/delete, resize, WebP thumbnails, orphan cleanup), [NEW] ocr, [NEW] notification, [NEW] sync, [NEW] device.

Requirements: permission check on every handler; gapless sequential invoice numbers via counter table; idempotent payment (double-click safe); typed DTOs; IPC table (channel, schema, output, permission).

[NEW] ROLES (editable permission matrix; defaults below, per-screen + per-action):
- Admin: full access (settings, users, backup/restore, sync, branding, cost/profit, audit, delete).
- Manager: sales, purchase, stock, customers/suppliers, staff view, reports incl. profit, discount up to manager limit, void/return approval, price override, manager-PIN approvals; NO settings/users/roles/backup-restore/license.
- Cashier: POS, hold/resume, receive payments, own-shift register, customer lookup/add, discount up to cashier limit; NO cost/profit, void, price override, stock adjust, reports (except own X-report), settings. Restricted actions prompt for manager PIN.
Login: argon2 hashing, PIN pad tiles, lockout, auto-lock, optional DB encryption (SQLCipher + recovery key), offline signed license (machine ID + expiry), invoice hash chain for tamper detection.
```

---

## PART 3 — Design system, Urdu, branding & splash

```
PART 3: UI foundation.

LOOK: light #F3F6FB background, white cards, 12px radius, periwinkle #DCE3F7 table headers, green #16A34A (Payment/Grand Total), orange #F97316 (Reverse Sale), teal secondary, red remove, blue + buttons; Inter bundled; tabular-nums. Light/dark theme, density (Comfortable/Compact/Touch, 44px targets), 1024×600 → 1920×1080. Components: Button, IconButton, Input, NumberInput, SearchInput, Combobox, Checkbox, Dialog, Drawer, Tabs, virtualized DataTable (sort, column chooser, export), Toast, Kbd, EmptyState, Skeleton, ConfirmDialog, NumPad, [NEW] ImageUploader (pick/camera/drag-drop, crop, preview, remove), [NEW] NotificationBell.
SHELL: top nav + hamburger-toggled left rail (POS, Stock, Customers, Products, Admin, WhatsApp, Reports, Purchase, Payments, Print), Ctrl+K palette, status bar (user, register, DB, last backup, Online/Offline + sync state), login with user tiles + PIN, inactivity lock.

[NEW] URDU: full English/Urdu i18n, live language switch per user, automatic RTL mirroring, bundled Noto Nastaliq Urdu + Naskh fonts, Urdu product names (name_alt) searchable and printable, Urdu/English digits option, Urdu receipts/reports, Urdu on-screen keyboard for search fields, simple wording and icon-plus-label buttons for easy use.

[NEW] BRANDING (single source of truth): Settings → Branding lets Admin upload, crop, replace, reset the logo (PNG/SVG/JPG). One logo used everywhere: splash, login, header, POS, receipts, A4 invoices, reports/PDF, barcode labels, WhatsApp messages, customer display, About. Live preview of each placement. Editable splash: image, tagline, background color/gradient, animation (fade/zoom/none), duration, loading messages, progress bar; splash shows while DB migrates. Also export a generated app icon (.ico) for the next build.
```

---

## PART 4 — POS billing screen

```
PART 4: Main POS screen (layout per screenshot).

LEFT: invoice no with prev/next arrows, live clock, product search (Urdu/English), barcode field always focused, "Auto Qty" checkbox, New Invoice, Reverse Sale. Grid: #, Description, Qty (+ button, inline edit, − on hover), Rate (permission-gated), Total, red remove; F2 qty, F3 rate, F4 line discount, Del remove, duplicate-merge, Ctrl+Z undo, low-stock/out-of-stock badge, [NEW] expiry highlight (yellow near-expiry, red expired; expired sale blocked or warned per setting; FEFO batch auto-pick), item note, item thumbnail in row.
Bottom: Customer combobox (default CASH SALE, quick-add), Contact dropdown, Reset Customer, Receipt, Set Filer toggle, Credit (F12), Customer Sales Info drawer ([NEW] shows photo, balance, credit limit, last 10 invoices, most bought), Add Tax. Totals: Total Qty, Sub Total, VAT % editable, Discount (amount/%), Grand Total (green, PKR badge).
RIGHT: Payment (F10), Add Products, Hold Invoices (F8), Search Products (F3), Read Mode checkbox, colored reorderable category tiles with counts, product tiles (image/name/price/stock), click adds, long-press quantity picker.

PAYMENT DIALOG: split cash/card/bank/wallet, quick-cash buttons, change due, partial → customer credit (credit_limit enforced), reference, Ctrl+Enter finish.
REVERSE SALE: by invoice or (permission-gated) without; item/qty, refund method, restock toggle, reason, return receipt.

[NEW] AUTOMATION: every change auto-saves the draft; crash-restore; on payment complete → auto print (silent, per-cashier default printer, print queue with retry, drawer kick) → auto open next invoice number with cursor in barcode field. Options toggle each step. Invoice search (F5 or top field): by number, customer, phone, item, date, amount, status; open/reprint/duplicate from results.
[NEW] SOUNDS: bundled professional sound pack (no internet): scan success, duplicate scan, not-found/error, item added by tile click, qty change, remove, payment success, hold, expiry warning. Volume, per-event on/off, choice of sound sets, per-user setting.
ALSO: scale/weighted EAN-13, price tiers, combos, promotions (buy X get Y, % category, time-based), manager PIN override, salesperson, loyalty points, invoice notes, 2–3 simultaneous invoice tabs.
Provide component tree, Zustand store, all code.
```










## PART 5 — Stock, barcodes & expiry

```
PART 5: Stock module.

- Products list (virtualized, filters, bulk edit, CSV/Excel import with mapping + preview, bulk price change).
- [NEW] Product images: add, edit (crop/rotate), replace, delete (file cleaned up), camera/file/drag-drop, auto-compressed WebP + thumbnail, shown in POS tiles/rows/lists.
- Product form: multiple barcodes, variants, unit conversions, cost/sale/min price, tax, reorder level, category color.
- Categories manager (drag reorder = POS tiles).
- Adjustments, opening stock, write-off, stock take (scan to count, variance, approve), stock ledger with running balance, valuation (FIFO/weighted), profit per item, dead stock.
- [NEW] EXPIRY: batch/expiry per product; configurable warning windows (e.g., 90/60/30 days); color highlight in lists and POS; notification bell + startup popup with expiring/expired counts; expiry report; FEFO selling; write-off expired in one click.
- Low-stock alerts, reorder suggestions by supplier.
- [NEW] BARCODE GENERATOR: Code128/EAN-13/EAN-8/UPC/QR; auto-generate internal codes, checksum validation, label designer (logo, name Urdu/English, price, expiry, size presets), A4 sheet + thermal roll, batch print — offline.
- [NEW] SCANNER SETTINGS: keyboard-wedge tuning (speed threshold, prefix/suffix, min length), scan sound, test-scan panel, duplicate-scan behavior, unknown-barcode → quick-create product.
Tests: valuation, FEFO, stock-take posting, expiry windows.
```

---

## PART 6 — Android scanner, customers (udhar), CNIC OCR & suppliers

```
PART 6: Devices, parties.

[NEW] ANDROID PHONE AS SCANNER:
- Local WebSocket/HTTPS server in main process (LAN only, toggleable). Phone opens a served web page (no app install) using its camera to scan barcodes; pairing via QR code with one-time token.
- Devices screen: add (pair), rename, edit permissions (scan-to-invoice / scan-to-stock-take / product lookup), remove/revoke, last seen, online status. Scans land in the active invoice or stock-take with the same sounds and unknown-barcode handling. Works with no internet on the same Wi-Fi.

[NEW] UDHAR (CREDIT) CUSTOMERS — full profile: photo (upload/camera), name, father name, CNIC no + front/back images, phone/WhatsApp, address, guarantor, credit limit, due days, notes; ledger with running balance, aging, payment history, overdue highlight, receive-payment (FIFO allocation), statement print/WhatsApp, reminders.
[NEW] CNIC SCAN + AUTO-DETECT: scan via webcam/phone camera/scanner/file → offline OCR (tesseract.js, bundled English+Urdu data) → auto-fill name, father name, CNIC number (validate 12345-1234567-1), DOB, issue/expiry, address → user reviews/edits before save; crop/deskew, keep original images, confidence warnings. CNIC images stored encrypted-at-rest and visible only to permitted roles.

[NEW] SUPPLIERS: logo/image, company + contact persons, phones, address, NTN/STRN, bank details, attached documents, purchase history, ledger, aging, supplier payments.
```

-

"completed"--

## PART 7 — Staff management

```
PART 7: Professional staff module.

- Bio-data: photo (upload/camera), full name, father name, CNIC + images (OCR auto-fill as in Part 6), DOB, gender, phone, address, emergency contact, designation, role, join/leave date, salary, documents (upload/view/delete), notes.
- Login credentials (PIN + password), role assignment, discount limit, active/suspended.
- Attendance (clock in/out, late/absent, monthly sheet), salary advances, payroll (salary − advances + commission), commission per salesperson, sales performance, printable ID card and salary slip.
- Audit log viewer (user/entity/date filter, before/after diff, export); auto-lock, manager-override PIN prompts.
```



---

## PART 8 — Sales, purchase, accounts, cash & register

```
PART 8: Business modules.

SALES: invoice list/filters (date, customer, status, payment, cashier), reprint with DUPLICATE mark, void with reason, returns, credit notes, quotations, delivery notes, sales analysis by item/category/customer/cashier.
PURCHASE: PO → GRN → purchase invoice (or direct), scan lines, cost update (last/weighted), landed cost, batch + expiry entry, partial receiving, returns, supplier payments. Increases stock, posts to ledger and cash book.
ACCOUNTS: ledgers, aging 30/60/90, multi-invoice receipts, advances, chart of accounts, journals, trial balance, P&L, balance sheet, day book, expenses.
CASH: cash book, petty cash, bank/wallet accounts, transfers, daily summary.
REGISTER: open with denominations, cash in/out, X/Z reports, expected vs counted, blind close, POS locked until open, handover.
Reconciliation test: sales by payment method = register expected totals.
```

---

## PART 9 — Online + offline sync

```
PART 9: Convert to hybrid offline/online.

- Local SQLite stays the primary store; app never waits on network.
- Sync engine (Settings toggle): outbox of uuid-based changes, incremental pull/push, retry with backoff, compression, resumable image/file upload, conflict rules (last-write-wins for master data; append-only merge for stock movements/ledger/invoices), per-table sync state, manual "Sync now", full status in status bar, sync log viewer.
- Provider interface: (a) self-hosted Node+Postgres REST server (provide it), (b) optional Supabase/Firebase adapter. Auth via device token + TLS; data encrypted in transit.
- Multi-branch/multi-device support, remote read-only web dashboard (sales, stock, receivables), online backup upload.
- Connectivity detector; behavior identical offline; queue drains when back online. Tests: offline edits on two devices → conflict-free merge.
```


"completed"--
---

## PART 10 — Dashboard, reports, printing & WhatsApp

```
PART 10.

DASHBOARD (Recharts, live): today's sales/profit/invoices/avg basket, cash in hand, receivables/payables, top 10 items, hourly heatmap, low-stock, [NEW] expiring-soon count, 7/30/90-day trend, category share.
REPORTS (filter, PDF/Excel/CSV, print, presets, scheduled export): sales (item/category/customer/cashier/hour), profit, VAT (Filer/Non-Filer), stock valuation/movement/low/[NEW] expiry, purchases, ledgers, aging, udhar/overdue customers, expenses, cash book, Z-reports, discount/void audit, returns, staff attendance/payroll. Reusable ReportViewer; Urdu output supported.
PRINTING: ESC/POS 58/80mm (USB/Serial/Network) + Windows fallback, drawer kick, receipt/A4/A5 template editor (logo from Branding, Urdu/English, QR), preview, silent print + queue, customer display window.
and also add discount feature

WHATSAPP: wa.me deep links with invoice/statement text + local PDF, templates (invoice, reminder, statement), confirmed-send outbox, bulk overdue reminders; no unofficial automation; provider interface for official API later.
```

---

## PART 11 — Settings, backup & data safety

```
PART 11.

- Settings: business profile, receipt/auto-print options, tax rules, invoice series, currency/rounding, negative stock, expiry windows, default customer, shortcut editor, theme/density, language, sounds, scanner, devices, sync, branding.
- Backups: scheduled (on close / interval / daily) via SQLite online backup, zip + optional password, rotation, USB/network path, optional cloud copy, one-click restore with safety copy, integrity check, corrupted-DB recovery. Includes the files folder (images, CNIC scans, logo).
- Old-software import wizard (products, customers, opening balances).
- Diagnostics (logs, DB size, vacuum, reindex), unsaved-invoice recovery.
- Optional LAN multi-terminal mode behind a flag. Restore test.
```

---

## PART 12 — Packaging, QA & release

```
PART 12.

1. electron-builder: NSIS per-machine + portable, custom icon (from Branding export), data in %APPDATA%/AppName, uninstaller keeps data by default, signing placeholder, versioning, changelog, offline update from USB + optional online check.
2. Performance: cold start <3 s, add item <50 ms, 100k products smooth, 1M invoice rows report <2 s.
3. Tests: Vitest (money, tax, stock, ledger, sync merge, CNIC parser, expiry); Playwright-Electron E2E: login by role (admin/manager/cashier permission checks) → open register → scan (keyboard + phone) → hold/resume → split pay → auto print → auto next invoice → return → close → Z-report → backup → restore.
4. Seed 100k products / 200k invoices, report benchmarks.
5. README, cashier quick-start (English + Urdu) with shortcut list, final checklist of anything unimplemented.
```

---

**Tips:** one part per message; if cut off say "Continue from the last file, don't repeat earlier files"; do a full manual sale test after Part 4; commit to git between parts.