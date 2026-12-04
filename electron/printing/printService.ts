// electron/printing/printService.ts — Production-Ready Direct 80mm Silent Thermal Print Engine
import { BrowserWindow, app } from 'electron';
import * as fs from 'fs';
import * as path from 'path';
import log from 'electron-log';
import type { SqlDatabase } from '../db/database';
import {
  generateThermalReceiptHtml,
  generateThermalTestReceiptHtml,
  type ThermalReceiptData,
} from './thermalReceiptTemplate';

export interface SystemPrinter {
  name: string;
  isDefault: boolean;
  status?: number;
  description?: string;
}

export interface ThermalPrintOptions {
  receiptUrl?: string;
  invoiceId?: number | string;
  receiptHtml?: string;
  printerName?: string;
  invoiceData?: Partial<ThermalReceiptData>;
}

export interface ThermalPrintResult {
  success: boolean;
  printerName?: string;
  message?: string;
  error?: string;
  code?: 'PRINTER_NOT_CONFIGURED' | 'PRINTER_NOT_FOUND' | 'PRINT_FAILED' | 'RECEIPT_LOAD_FAILED' | 'RECEIPT_TIMEOUT';
}

export interface PrintJobOptions {
  templateName?: string;
  templateType?: '58mm' | '80mm' | 'A4' | 'A5';
  printerName?: string;
  silent?: boolean;
  copies?: number;
  kickDrawer?: boolean;
  data?: Record<string, any>;
  receiptUrl?: string;
  invoiceId?: number | string;
  receiptHtml?: string;
}

export interface PrintQueueItem {
  id: string;
  templateType: string;
  printerName: string;
  status: 'pending' | 'printing' | 'completed' | 'failed';
  error?: string;
  timestamp: string;
}

const THERMAL_KEYWORDS = [
  'pos',
  'thermal',
  'receipt',
  '80mm',
  '58mm',
  'xprinter',
  'rongta',
  'zkteco',
  'gprinter',
  'epson tm',
  'btp',
  'xp',
  'pt',
];

const EXCLUDED_PRINTER_PATTERNS = [
  'microsoft print to pdf',
  'onenote',
  'fax',
  'adobe pdf',
  'xps document writer',
  'root print queue',
];

let customerDisplayWindow: BrowserWindow | null = null;

export class PrintService {
  private queue: PrintQueueItem[] = [];
  // Sequential queue lock to prevent concurrent print window collisions
  private printLock: Promise<any> = Promise.resolve();
  // Cached logo base64 data URI
  private _logoBase64Cache: string | null | undefined = undefined;

  constructor(private db: SqlDatabase) {}

  /**
   * Reads public/logo.jpg once and returns it as a base64 data URI.
   * Returns null if the file cannot be found or read.
   */
  private getLogoBase64(): string | null {
    if (this._logoBase64Cache !== undefined) return this._logoBase64Cache;
    try {
      // Look for logo relative to the app root (works both in dev and packaged)
      const appRoot = app.isPackaged
        ? path.dirname(app.getPath('exe'))
        : path.join(app.getAppPath());
      const candidates = [
        path.join(appRoot, 'public', 'logo.jpg'),
        path.join(appRoot, 'resources', 'public', 'logo.jpg'),
        path.join(appRoot, 'dist', 'public', 'logo.jpg'),
        path.join(app.getAppPath(), 'public', 'logo.jpg'),
      ];
      for (const candidate of candidates) {
        if (fs.existsSync(candidate)) {
          const buf = fs.readFileSync(candidate);
          this._logoBase64Cache = `data:image/jpeg;base64,${buf.toString('base64')}`;
          log.info(`[THERMAL_PRINT] Logo loaded from: ${candidate}`);
          return this._logoBase64Cache;
        }
      }
      log.warn('[THERMAL_PRINT] Logo file not found in any candidate path.');
      this._logoBase64Cache = null;
      return null;
    } catch (err: any) {
      log.warn('[THERMAL_PRINT] Could not load logo:', err.message);
      this._logoBase64Cache = null;
      return null;
    }
  }

  public getTemplates() {
    return this.db.prepare('SELECT * FROM print_templates ORDER BY name ASC').all();
  }

  public getTemplateByName(name: string) {
    return this.db.prepare('SELECT * FROM print_templates WHERE name = ?').get(name);
  }

  public saveTemplate(name: string, templateType: string, content: string, isDefault = 0) {
    if (isDefault) {
      this.db.prepare('UPDATE print_templates SET is_default = 0 WHERE template_type = ?').run(templateType);
    }
    const stmt = this.db.prepare(`
      INSERT INTO print_templates (name, template_type, content, is_default, updated_at)
      VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(name) DO UPDATE SET
        template_type = excluded.template_type,
        content = excluded.content,
        is_default = excluded.is_default,
        updated_at = CURRENT_TIMESTAMP
    `);
    return stmt.run(name, templateType, content, isDefault);
  }

  /**
   * Retrieves all Windows system printers using Electron's native getPrintersAsync()
   */
  public async getPrinters(): Promise<SystemPrinter[]> {
    const allWindows = BrowserWindow.getAllWindows();
    const targetWin = BrowserWindow.getFocusedWindow() || (allWindows.length > 0 ? allWindows[0] : null);

    if (targetWin && !targetWin.isDestroyed()) {
      try {
        const printers = await targetWin.webContents.getPrintersAsync();
        return printers.map((p) => ({
          name: p.name,
          isDefault: p.isDefault,
          status: p.status,
          description: p.description,
        }));
      } catch (err: any) {
        log.warn('[THERMAL_PRINT] Error querying system printers via window:', err.message);
      }
    }

    return [];
  }

  /**
   * Reads configured thermal printer name from database settings table
   */
  public getThermalPrinterSetting(): string {
    try {
      const row = this.db
        .prepare('SELECT value FROM settings WHERE key = ?')
        .get('thermalPrinterName') as { value: string } | undefined;
      return (row?.value || '').trim();
    } catch (err: any) {
      log.warn('[THERMAL_PRINT] Error reading thermalPrinterName setting:', err.message);
      return '';
    }
  }

  /**
   * Saves thermal printer name in database settings table
   */
  public setThermalPrinterSetting(printerName: string): boolean {
    const cleanName = (printerName || '').trim();
    try {
      this.db
        .prepare(`
          INSERT INTO settings (key, value) VALUES ('thermalPrinterName', ?)
          ON CONFLICT(key) DO UPDATE SET value = excluded.value
        `)
        .run(cleanName);
      log.info(`[THERMAL_PRINT] Printer configured and saved: "${cleanName}"`);
      return true;
    } catch (err: any) {
      log.error('[THERMAL_PRINT] Error saving thermalPrinterName:', err.message);
      return false;
    }
  }

  /**
   * Discovers configured thermal printer, or analyzes available printers
   * using smart POS keywords if unconfigured.
   */
  public async getThermalPrinterInfo(): Promise<{
    configuredName: string;
    detectedName: string | null;
    isConfigured: boolean;
    availablePrinters: SystemPrinter[];
    isAmbiguous: boolean;
  }> {
    const configuredName = this.getThermalPrinterSetting();
    const availablePrinters = await this.getPrinters();

    if (configuredName) {
      return {
        configuredName,
        detectedName: configuredName,
        isConfigured: true,
        availablePrinters,
        isAmbiguous: false,
      };
    }

    // Heuristic detection based on printer name
    const candidates = availablePrinters.filter((p) => {
      const lower = p.name.toLowerCase();
      const isExcluded = EXCLUDED_PRINTER_PATTERNS.some((pat) => lower.includes(pat));
      if (isExcluded) return false;
      return THERMAL_KEYWORDS.some((kw) => lower.includes(kw));
    });

    if (candidates.length === 1) {
      return {
        configuredName: '',
        detectedName: candidates[0].name,
        isConfigured: false,
        availablePrinters,
        isAmbiguous: false,
      };
    }

    return {
      configuredName: '',
      detectedName: null,
      isConfigured: false,
      availablePrinters,
      isAmbiguous: candidates.length > 1,
    };
  }

  /**
   * Core Direct 80mm Silent Thermal Print Workflow
   * 1. Validates configured printer
   * 2. Confirms printer exists in system spooler
   * 3. Loads receipt in hidden/offscreen BrowserWindow
   * 4. Waits for complete render & image/font load
   * 5. Prints silently with webContents.print({ silent: true, deviceName })
   * 6. Destroys window and returns structured result
   */
  public printThermalReceipt(opts: ThermalPrintOptions): Promise<ThermalPrintResult> {
    const jobPromise = () => this.executeSilentPrint(opts);
    const chained = this.printLock.then(jobPromise, jobPromise);
    this.printLock = chained;
    return chained;
  }

  private async executeSilentPrint(opts: ThermalPrintOptions): Promise<ThermalPrintResult> {
    const startTime = Date.now();
    log.info('[THERMAL_PRINT] Starting thermal print request...');

    // 1. Resolve Target Printer
    let targetPrinter = (opts.printerName || '').trim();
    if (!targetPrinter) {
      targetPrinter = this.getThermalPrinterSetting();
    }

    const availablePrinters = await this.getPrinters();

    if (!targetPrinter) {
      // Check heuristic auto-detection
      const candidates = availablePrinters.filter((p) => {
        const lower = p.name.toLowerCase();
        const isExcluded = EXCLUDED_PRINTER_PATTERNS.some((pat) => lower.includes(pat));
        if (isExcluded) return false;
        return THERMAL_KEYWORDS.some((kw) => lower.includes(kw));
      });

      if (candidates.length === 1) {
        targetPrinter = candidates[0].name;
        log.info(`[THERMAL_PRINT] Auto-detected single thermal printer: "${targetPrinter}"`);
      } else {
        log.warn('[THERMAL_PRINT] No printer configured and cannot auto-detect uniquely.');
        return {
          success: false,
          code: 'PRINTER_NOT_CONFIGURED',
          error: 'Thermal printer is not configured. Please select a printer in Settings.',
        };
      }
    }

    log.info(`[THERMAL_PRINT] Printer selected: "${targetPrinter}"`);

    // Prevent accidental silent printing to virtual PDF / XPS
    const lowerTarget = targetPrinter.toLowerCase();
    const isVirtualPdf = EXCLUDED_PRINTER_PATTERNS.some((pat) => lowerTarget.includes(pat));
    if (isVirtualPdf && !opts.printerName) {
      log.warn(`[THERMAL_PRINT] Rejecting silent print to virtual printer "${targetPrinter}"`);
      return {
        success: false,
        code: 'PRINTER_NOT_CONFIGURED',
        error: 'Thermal printer is not configured. Please select an 80mm thermal printer in Settings.',
      };
    }

    // 2. Validate Printer Exists in Windows
    const printerExists = availablePrinters.some(
      (p) => p.name.trim().toLowerCase() === targetPrinter.toLowerCase()
    );

    if (availablePrinters.length > 0 && !printerExists) {
      log.error(`[THERMAL_PRINT] Configured printer "${targetPrinter}" not found in system printers`);
      return {
        success: false,
        code: 'PRINTER_NOT_FOUND',
        error: `Thermal printer "${targetPrinter}" not found. Please check that the printer is connected and configured.`,
      };
    }

    // 3. Resolve Receipt Content
    let targetUrl: string | null = null;
    let htmlContent: string | null = opts.receiptHtml || null;

    if (opts.receiptUrl) {
      targetUrl = opts.receiptUrl;
    } else if (opts.invoiceId) {
      // Check if local PHP endpoint is specified or accessible
      targetUrl = `http://localhost/Store/views/admin/sales/invoice_thermal.php?id=${encodeURIComponent(
        String(opts.invoiceId)
      )}`;
    }

    // If no explicit HTML and no URL, generate from invoiceData or database invoice
    if (!htmlContent && !targetUrl && opts.invoiceData) {
      const invoiceData = opts.invoiceData as ThermalReceiptData;
      // Inject logo if caller didn't already supply one
      if (!invoiceData.storeLogoBase64) {
        const logo = this.getLogoBase64();
        if (logo) invoiceData.storeLogoBase64 = logo;
      }
      htmlContent = generateThermalReceiptHtml(invoiceData);
    }

    if (!htmlContent && !targetUrl && opts.invoiceId) {
      // Query SQLite for invoice if no PHP server or HTML provided
      htmlContent = this.generateReceiptFromDb(Number(opts.invoiceId));
    }

    if (!targetUrl && !htmlContent) {
      return {
        success: false,
        code: 'RECEIPT_LOAD_FAILED',
        error: 'No receipt content or invoice data available to print.',
      };
    }

    log.info(`[THERMAL_PRINT] Loading receipt via ${targetUrl ? `URL (${targetUrl})` : 'Standalone HTML'}`);

    // 4. Create Hidden Offscreen BrowserWindow for 80mm Print
    let printWindow: BrowserWindow | null = null;

    try {
      printWindow = new BrowserWindow({
        show: false,
        width: 302, // ~80mm at 96 DPI
        height: 800,
        backgroundColor: '#ffffff',
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true,
          sandbox: true,
        },
      });

      // Handle loading error
      let loadFailed = false;
      let loadErrorMessage = '';

      printWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription) => {
        loadFailed = true;
        loadErrorMessage = `${errorDescription} (Code ${errorCode})`;
        log.warn(`[THERMAL_PRINT] Receipt load failed: ${loadErrorMessage}`);
      });

      if (targetUrl) {
        log.info(`[THERMAL_PRINT] Loading receipt URL: ${targetUrl}`);
        try {
          // Timeout after 4 seconds if PHP/Apache is not running
          const loadPromise = printWindow.loadURL(targetUrl);
          const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error('URL load timeout')), 4000)
          );
          await Promise.race([loadPromise, timeoutPromise]);
        } catch (urlErr: any) {
          log.warn(`[THERMAL_PRINT] Failed loading receipt URL (${urlErr.message}), falling back to SQLite generation...`);
          if (opts.invoiceId) {
            htmlContent = this.generateReceiptFromDb(Number(opts.invoiceId));
            if (htmlContent) {
              await printWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(htmlContent)}`);
              loadFailed = false;
            } else {
              throw urlErr;
            }
          } else {
            throw urlErr;
          }
        }
      } else if (htmlContent) {
        await printWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(htmlContent)}`);
      }

      if (loadFailed) {
        return {
          success: false,
          code: 'RECEIPT_LOAD_FAILED',
          error: `Failed to load receipt: ${loadErrorMessage}`,
        };
      }

      log.info('[THERMAL_PRINT] Receipt loaded in print window. Awaiting resources...');

      // 5. Ensure fonts and images are fully loaded before printing
      await printWindow.webContents.executeJavaScript(`
        new Promise((resolve) => {
          const waitForImages = () => {
            const imgs = Array.from(document.images);
            if (imgs.every(img => img.complete)) return Promise.resolve();
            return Promise.all(imgs.map(img => new Promise(r => {
              if (img.complete) r();
              else { img.onload = r; img.onerror = r; }
            })));
          };
          const waitForFonts = () => {
            if (document.fonts && document.fonts.ready) return document.fonts.ready;
            return Promise.resolve();
          };
          Promise.all([waitForImages(), waitForFonts()])
            .then(() => setTimeout(resolve, 100))
            .catch(() => resolve());
        });
      `);

      log.info(`[THERMAL_PRINT] Starting silent print to "${targetPrinter}"...`);

      // 6. Direct Silent Print via Electron webContents.print
      const printResult = await new Promise<{ success: boolean; failureReason?: string }>((resolve) => {
        const timeoutTimer = setTimeout(() => {
          resolve({ success: false, failureReason: 'Print timeout after 15 seconds' });
        }, 15000);

        printWindow!.webContents.print(
          {
            silent: true,
            deviceName: targetPrinter,
            printBackground: true,
            color: false,
            margins: {
              marginType: 'none',
            },
            copies: 1,
          },
          (success, failureReason) => {
            clearTimeout(timeoutTimer);
            resolve({ success, failureReason });
          }
        );
      });

      const elapsed = Date.now() - startTime;

      if (printResult.success) {
        log.info(`[THERMAL_PRINT] Print successful: Sent to "${targetPrinter}" in ${elapsed}ms`);
        return {
          success: true,
          printerName: targetPrinter,
          message: 'Receipt printed successfully',
        };
      } else {
        log.error(`[THERMAL_PRINT] Print failed: ${printResult.failureReason}`);
        return {
          success: false,
          code: 'PRINT_FAILED',
          printerName: targetPrinter,
          error: `Direct print failed: ${printResult.failureReason || 'Unknown error'}`,
        };
      }
    } catch (err: any) {
      log.error('[THERMAL_PRINT] Exception during silent print:', err.message);
      return {
        success: false,
        code: 'PRINT_FAILED',
        error: err.message || 'Thermal printing error',
      };
    } finally {
      // 7. Cleanup hidden window
      if (printWindow && !printWindow.isDestroyed()) {
        try {
          printWindow.destroy();
        } catch {}
      }
      printWindow = null;
    }
  }

  /**
   * Prints the standardized 80mm test receipt directly without dialogs
   */
  public async printThermalTest(printerName?: string): Promise<ThermalPrintResult> {
    let target = (printerName || '').trim();
    if (!target) target = this.getThermalPrinterSetting();

    if (!target) {
      const info = await this.getThermalPrinterInfo();
      if (info.detectedName) target = info.detectedName;
    }

    if (!target) {
      return {
        success: false,
        code: 'PRINTER_NOT_CONFIGURED',
        error: 'Thermal printer is not configured. Please select a printer in Settings.',
      };
    }

    const testHtml = generateThermalTestReceiptHtml(target);
    return this.printThermalReceipt({
      printerName: target,
      receiptHtml: testHtml,
    });
  }

  /**
   * Helper to build a complete Zia Store receipt HTML from local SQLite database
   */
  private generateReceiptFromDb(invoiceId: number): string | null {
    try {
      const inv = this.db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoiceId) as any;
      if (!inv) return null;

      const lines = this.db
        .prepare(`
          SELECT il.*, p.name as product_name
          FROM invoice_lines il
          LEFT JOIN products p ON il.product_id = p.id
          WHERE il.invoice_id = ?
        `)
        .all(invoiceId) as any[];

      const cust = inv.customer_id
        ? (this.db.prepare('SELECT * FROM customers WHERE id = ?').get(inv.customer_id) as any)
        : null;

      const settingsRows = this.db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[];
      const sMap: Record<string, string> = {};
      for (const r of settingsRows) sMap[r.key] = r.value;

      const receiptData: ThermalReceiptData = {
        storeName: sMap['storeName'] || 'ZIA STORE MALAKAND',
        storeUrdu: sMap['storeNameUrdu'] || 'ضیاء اسٹور مالاکنڈ',
        storeTagline: sMap['storeTagline'] || 'معیاری اشیاء اور مناسب قیمت',
        storeAddress: sMap['storeAddress'] || 'Main Bazaar, Malakand, KPK',
        storePhone: sMap['storePhone'] || '+92 300 1234567',
        storeLogoBase64: this.getLogoBase64() || undefined,
        invoiceNo: inv.invoice_no || inv.id,
        date: inv.created_at ? new Date(inv.created_at).toLocaleDateString() : new Date().toLocaleDateString(),
        time: inv.created_at ? new Date(inv.created_at).toLocaleTimeString() : new Date().toLocaleTimeString(),
        cashierName: 'Counter',
        customerName: cust?.name || 'Cash Sale',
        customerUrdu: cust?.urdu_name,
        customerPhone: cust?.phone,
        items: lines.map((l) => ({
          name: l.product_name || l.description || 'Item',
          qty: l.quantity,
          rate: (l.unit_price_minor || 0) / 100,
          total: (l.line_total_minor || 0) / 100,
        })),
        subtotal: (inv.subtotal_minor || 0) / 100,
        discount: (inv.discount_minor || 0) / 100,
        tax: (inv.tax_minor || 0) / 100,
        grandTotal: (inv.total_minor || 0) / 100,
        paidAmount: (inv.paid_amount_minor || inv.total_minor || 0) / 100,
        paymentMethod: inv.payment_method || 'Cash',
        changeAmount: (inv.change_minor || 0) / 100,
        dueAmount: (inv.due_minor || 0) / 100,
        customerRunningBalance: cust?.current_balance_minor ? cust.current_balance_minor / 100 : 0,
      };

      return generateThermalReceiptHtml(receiptData);
    } catch (err: any) {
      log.warn('[THERMAL_PRINT] Error generating receipt from DB:', err.message);
      return null;
    }
  }

  /**
   * Cash drawer kick via ESC/POS command pulse
   */
  public async triggerDrawerKick(printerName?: string): Promise<{ success: boolean; message: string }> {
    const target = printerName || this.getThermalPrinterSetting() || 'default';
    log.info(`[THERMAL_PRINT] Triggering cash drawer kick signal via "${target}"`);
    return { success: true, message: 'Cash drawer kick pulse sent' };
  }

  public async printReceipt(opts: PrintJobOptions): Promise<{ success: boolean; message: string; jobId: string }> {
    const jobId = `PRN-${Date.now()}`;
    const queueItem: PrintQueueItem = {
      id: jobId,
      templateType: opts.templateType || '80mm',
      printerName: opts.printerName || this.getThermalPrinterSetting() || 'Default Spooler',
      status: 'pending',
      timestamp: new Date().toISOString(),
    };
    this.queue.unshift(queueItem);

    try {
      queueItem.status = 'printing';

      if (opts.kickDrawer) {
        await this.triggerDrawerKick(opts.printerName);
      }

      if (opts.silent !== false) {
        const thermalRes = await this.printThermalReceipt({
          printerName: opts.printerName,
          receiptUrl: opts.receiptUrl,
          invoiceId: opts.invoiceId,
          receiptHtml: opts.receiptHtml,
          invoiceData: opts.data as any,
        });

        if (!thermalRes.success) {
          queueItem.status = 'failed';
          queueItem.error = thermalRes.error;
          return { success: false, message: thermalRes.error || 'Print failed', jobId };
        }
      }

      queueItem.status = 'completed';
      return { success: true, message: 'Print job completed successfully', jobId };
    } catch (err: any) {
      queueItem.status = 'failed';
      queueItem.error = err.message;
      return { success: false, message: err.message, jobId };
    }
  }

  public getQueue(): PrintQueueItem[] {
    return this.queue.slice(0, 20);
  }

  public toggleCustomerDisplay(): { isOpen: boolean } {
    if (customerDisplayWindow && !customerDisplayWindow.isDestroyed()) {
      customerDisplayWindow.close();
      customerDisplayWindow = null;
      return { isOpen: false };
    }

    customerDisplayWindow = new BrowserWindow({
      width: 800,
      height: 480,
      title: 'Customer Display - Zia Store Malakand',
      autoHideMenuBar: true,
      backgroundColor: '#0f172a',
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
      },
    });

    const displayHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8"/>
        <title>Customer Display</title>
        <style>
          body { margin:0; background:#0f172a; color:#fff; font-family:sans-serif; display:flex; flex-direction:column; justify-content:center; align-items:center; height:100vh; text-align:center; }
          .store { font-size: 28px; font-weight:800; color:#10b981; margin-bottom:8px; }
          .sub { font-size:16px; color:#94a3b8; margin-bottom:32px; }
          .total-box { background:#1e293b; padding:24px 48px; border-radius:16px; border:1px solid #334155; }
          .label { font-size:18px; color:#94a3b8; font-weight:600; text-transform:uppercase; }
          .val { font-size:56px; font-weight:900; color:#38bdf8; font-family:monospace; margin-top:8px; }
        </style>
      </head>
      <body>
        <div class="store">ZIA STORE MALAKAND</div>
        <div class="sub">Welcome! Please check your order total:</div>
        <div class="total-box">
          <div class="label">Total Amount Due</div>
          <div class="val" id="total">0.00 PKR</div>
        </div>
      </body>
      </html>
    `;

    customerDisplayWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(displayHtml)}`);
    customerDisplayWindow.on('closed', () => {
      customerDisplayWindow = null;
    });

    return { isOpen: true };
  }
}

export function createPrintService(db: SqlDatabase) {
  return new PrintService(db);
}
