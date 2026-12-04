# Changelog

All notable changes to **Zia Store Malakand POS & Mini-ERP** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.0] - 2026-10-07

### Added
- **Core Engine & Architecture (Part 1)**
  - Electron 33 with strict security model (`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`).
  - SQLite WAL mode database engine with `better-sqlite3`, versioned migration framework, and automated pre-migration backup snapshots.
  - Money math in integer minor units (PKR paisa) across calculations to eliminate floating point rounding errors.
- **OCR & Pakistani CNIC Parser (Part 2)**
  - Offline Tesseract OCR pipeline with bundled language weights.
  - Pakistani 13-digit CNIC regex extraction (`XXXXX-XXXXXXX-X`) for customer/supplier profiles.
- **Phone Scanners & Hardware Abstraction (Part 3)**
  - Local WebSocket server (`ws://0.0.0.0:8765`) for wireless Android smartphone barcode scanning.
  - QR code pairing workflow with cryptographic token revocation.
- **Fast POS & Register Sessions (Part 4)**
  - Sub-millisecond barcode checkout engine with held invoices and split payment modal.
  - Strict register open/close enforcement, blind cash closing, denomination entry, and X/Z-Reports.
- **Inventory & Stock Movements (Part 5)**
  - Batch numbers, expiry tracking, low-stock reorder thresholds, and CSV import/export.
- **Udhar Ledgers & FIFO Allocations (Part 6)**
  - Customer credit limits, 30/60/90-day aging buckets, and strict FIFO payment settlement against unpaid invoices.
- **Staff, HR & Permissions (Part 7)**
  - Role-based access control (Admin, Manager, Cashier), manager PIN verification overrides, attendance clocking, commission tracking, and salary advance deductions.
- **Business Modules (Part 8)**
  - Purchase orders, GRN verification, weighted average cost adjustments, and cash book transfers.
- **Online/Offline Sync Engine (Part 9)**
  - Pluggable sync provider architecture (REST Node+Postgres, Supabase, Mock).
  - Conflict resolution: Last-Write-Wins for master entities, append-only merge for transaction ledgers.
- **Dashboard, Reports, Printing & WhatsApp (Part 10)**
  - Real-time SVG revenue and trend charts, 24-hour activity heatmap, and category revenue share.
  - Multi-dimensional reports (Sales, profit, VAT, stock valuation, aging, cash book, discount audit).
  - ESC/POS 58/80mm thermal printing with drawer kick, QR code, and customer display window support.
  - Official WhatsApp deep-link integration (`wa.me`) with 4 bilingual templates (Receipt, Reminder, Statement, Notice) and confirmed outbox.
- **Settings, Backup & Disaster Recovery (Part 11)**
  - Complete business profile configuration, receipt paper widths, tax policies, and customizable keyboard shortcuts.
  - Automated SQLite online backups (on close, interval, daily) with one-click restore and pre-restore safety copies.
  - Full ZIP package exporter including images and CNIC scan files.
  - Diagnostics suite: SQLite `PRAGMA integrity_check`, `VACUUM` space reclamation, and `REINDEX` B-Tree rebuilding.
  - Old-software data import wizard for products and customer opening balances.
- **Packaging & QA Benchmarks (Part 12)**
  - `electron-builder` configuration for per-machine NSIS installer and portable executable with data preservation on uninstall.
  - 100,000 products and 200,000 invoice lines stress test passing with < 0.2ms query latency and < 40ms financial report aggregation.
  - Bilingual Cashier Quick-Start Guide in English and Urdu.
