<div align="center">

<img src="assets/github-banner.png" alt="ZIA STORE MALAKAND — POS & ERP" width="100%" />

# ZIA STORE MALAKAND
### Enterprise Retail & Wholesale POS · ERP · Business Automation

![Platform](https://img.shields.io/badge/Platform-Windows-0078D4?style=for-the-badge)
![Architecture](https://img.shields.io/badge/Architecture-Offline_First-059669?style=for-the-badge)
![Languages](https://img.shields.io/badge/Languages-English_%7C_Urdu-D4AF37?style=for-the-badge)
![Status](https://img.shields.io/badge/Status-In_Development-2563EB?style=for-the-badge)

[![Contact on WhatsApp](https://img.shields.io/badge/WhatsApp-%2B92%20343%204487450-25D366?style=for-the-badge&logo=whatsapp&logoColor=white)](https://wa.me/923434487450)

**Intelligent retail. Seamless operations. Complete business control.**

[Overview](#overview) · [Capabilities](#capabilities) · [Architecture](#architecture) · [Getting Started](#getting-started) · [Roadmap](#roadmap) · [Contact](#contact--business-inquiries)

</div>

---

## Overview

ZIA STORE MALAKAND is a desktop POS and ERP project designed for retail and wholesale businesses in Pakistan. It brings checkout, product management, purchasing, customer accounts and business administration into one bilingual workspace.

The project aims to combine reliable offline operations with an ultra-premium cinematic interface and optional cloud connectivity.

## Capabilities

The following is the project capability scope, including planned enhancements. Verify implementation status against the repository before treating any capability as production-ready.

| Module | Capability scope |
|---|---|
| Sales & POS | Barcode scanning, product search, multiple invoices, hold/resume, returns, retail and wholesale pricing |
| Inventory | Product images, categories, variants, stock movements, batches, expiry alerts and barcode labels |
| Discounts | Automatic promotions, manual discounts, eligibility rules, limits and live savings |
| Payments | Cash, card, bank transfer, mobile wallets, credit and split payments |
| Purchases | Purchase orders, receiving, supplier payments and returns |
| Customers | Profiles, purchase history, credit limits, ledgers and loyalty |
| Accounting | Cashbook, expenses, double-entry ledger and financial statements |
| Cash register | Opening and closing balances, cashier shifts and reconciliation |
| Staff | Roles, permissions, attendance, payroll and audit history |
| Reports | Sales, inventory, profit, cash flow and interactive analytics |
| Communications | WhatsApp invoice and price-list sharing through supported integrations |
| Hardware | Compatible barcode scanners, thermal printers and digital scales |
| Administration | Settings, backup, recovery and optional cloud synchronization |

## Cinematic experience

The visual direction features a photorealistic retail showroom, illuminated **ZIA STORE MALAKAND** signage, emerald and midnight-navy surfaces, metallic gold accents, 3D icons, controlled glass transparency and responsive dialogs. Product imagery and desktop dropdown navigation remain central to the experience. Motion and graphics quality should adapt to device performance without compromising checkout speed or readability.

## Intelligent checkout

The intended checkout workflow provides a unified, real-time summary of subtotal, automatic and manual discounts, permitted additional discount, tax, payable amount, received payment, outstanding balance and change. Finalized invoices must preserve the applied discount breakdown and reconcile with inventory and accounting records.

## Architecture

```mermaid
flowchart TD
    A[Desktop POS and ERP] --> B[Application services]
    B --> C[(Local SQLite)]
    B --> D[Hardware adapters]
    C <--> E[Optional synchronization engine]
    E <--> F[(Supabase PostgreSQL)]
    C --> G[Verified local backups]
```

### Technology direction

- React, TypeScript and Tailwind CSS for the interface.
- Electron and Node.js for desktop integration, subject to repository verification.
- SQLite and better-sqlite3 for offline persistence.
- Supabase PostgreSQL and SDK for optional cloud synchronization; MCP for development workflows.
- Locally bundled, legally permitted Jameel Noori Nastaleeq for Urdu text.

## Getting started

Install Node.js and npm versions compatible with the repository. From the repository root, inspect `package.json` and the lockfile before installing dependencies.

```bash
npm ci
npm run
```

Use the scripts actually declared by the project. Typical script names, if available, are:

```bash
npm run dev
npm run electron
npm run build
npm run dist
```

Do not assume all scripts exist. If no npm lockfile is present, follow the repository's dependency installation instructions instead of `npm ci`.

## Offline data and security

The intended portable data layout is:

```text
data/
  zia_store.sqlite
  images/products/
  backups/
  documents/
```

Use a writable application data directory for protected installations. Keep live databases, backups, credentials and customer information out of Git. Use transactional migrations, verified backups, secure credential storage and role-based access. Cloud service-role keys must never be embedded in the client.

## Localization

English and Urdu are core interface languages. Urdu content should use locally bundled Jameel Noori Nastaleeq with appropriate RTL layout, while barcodes, prices and technical values retain appropriate LTR formatting. Currency: PKR. Business timezone: Asia/Karachi.

## Roadmap

- [ ] Verify all existing modules and complete menu coverage.
- [ ] Complete global cinematic design and responsive visibility testing.
- [ ] Validate real-time discount and payment calculations.
- [ ] Verify product image accuracy and offline persistence.
- [ ] Complete Urdu font and translation testing.
- [ ] Validate accounting, stock reconciliation and backup restoration.
- [ ] Verify optional cloud synchronization and hardware integrations.
- [ ] Complete production packaging and release testing.

## Repository assets

Place the supplied banner at `assets/github-banner.png`. Add actual application screenshots to the repository as they become available. Promotional artwork is a design concept, not proof of implemented features or live financial data.

## Contact & business inquiries

**WAQAS SOFTWARE HOUSE** — Software development, retail automation, customization and project inquiries.

**WhatsApp:** [+92 343 4487450](https://wa.me/923434487450)

[![Contact on WhatsApp](https://img.shields.io/badge/WhatsApp-%2B92%20343%204487450-25D366?style=for-the-badge&logo=whatsapp&logoColor=white)](https://wa.me/923434487450)

For inquiries, include your business requirements, preferred modules and deployment needs.

## License

Licensing terms have not been supplied. Consult the repository owner before redistribution or commercial reuse.

---

<div align="center">

### Designed & Developed by WAQAS SOFTWARE HOUSE

**ZIA STORE MALAKAND — POS & ERP**

*Built for smarter retail and wholesale management.*

[![Contact on WhatsApp](https://img.shields.io/badge/WhatsApp-%2B92%20343%204487450-25D366?style=for-the-badge&logo=whatsapp&logoColor=white)](https://wa.me/923434487450)

</div>
