// src/shared/lib/posAutomation.ts — POS automation, print queue & drawer kick simulation
import type { Invoice, Customer } from '../../../shared/types';
import { formatMoney, toMajor } from '../../../shared/money';
import { appApi } from '../api';
import jameelFontUrl from '../../../assets/fonts/JameelNooriNastaleeq.ttf';

export interface PrintQueueItem {
  id: string;
  invoiceNo: number;
  customerName: string;
  grandTotalMinor: number;
  timestamp: string;
  status: 'pending' | 'printing' | 'completed' | 'failed';
  retries: number;
  htmlContent: string;
}

class PosAutomationService {
  private queue: PrintQueueItem[] = [];
  private isProcessing = false;

  /** Direct 80mm silent thermal printing without dialogs */
  public async printDirectThermal(invoice: any): Promise<{ success: boolean; error?: string; message?: string }> {
    try {
      const html = this.generateReceiptHtml(invoice, invoice.storeName || 'ZIA STORE MALAKAND');
      const res = await appApi.print.printThermalReceipt({
        invoiceId: invoice.invoiceNo || invoice.id,
        receiptHtml: html,
        invoiceData: invoice,
      });
      if (res.ok && res.data?.success) {
        return { success: true, message: res.data.message || 'Receipt printed successfully' };
      }
      return { success: false, error: res.data?.error || res.error || 'Thermal print failed' };
    } catch (err: any) {
      return { success: false, error: err.message || 'Thermal print error' };
    }
  }

  /** Kick the cash drawer open using ESC/POS code simulation or USB serial bridge */
  public kickDrawer(): void {
    console.log('[POS Drawer] Kicking cash drawer open via ESC/POS command (0x1B 0x70 0x00 0x19 0xFA)...');
    appApi.print.drawerKick().catch(() => {});
  }

  /** Formats a clean thermal receipt HTML matching 80mm / 58mm printer roll */
  public generateReceiptHtml(invoice: any, storeName = 'RETAIL POS STORE'): string {
    const itemsHtml = (invoice.items || [])
      .map(
        (item: any, idx: number) => `
        <tr>
          <td style="padding: 2px 0;">${idx + 1}. ${item.description || item.name}</td>
          <td style="text-align: right; padding: 2px 0;">${item.qty} x ${toMajor(item.rateMinor)}</td>
          <td style="text-align: right; padding: 2px 0; font-weight: bold;">${toMajor(item.lineTotalMinor)}</td>
        </tr>`
      )
      .join('');

    const resolvedFontUrl = (() => {
      try {
        return typeof window !== 'undefined' ? new URL(jameelFontUrl, window.location.href).href : jameelFontUrl;
      } catch {
        return jameelFontUrl;
      }
    })();

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <title>Receipt #${invoice.invoiceNo}</title>
        <style>
          @font-face {
            font-family: "Jameel Noori Nastaleeq";
            src: url("${resolvedFontUrl}") format("truetype");
            font-weight: 100 900;
            font-style: normal;
            font-display: swap;
          }
          body {
            font-family: 'Courier New', Courier, monospace;
            font-size: 12px;
            margin: 0;
            padding: 8px;
            width: 72mm;
            color: #000;
          }
          .font-urdu, [lang="ur"] {
            font-family: "Jameel Noori Nastaleeq", serif !important;
            direction: rtl;
            unicode-bidi: isolate;
            line-height: 1.95;
            letter-spacing: 0 !important;
          }
          .center { text-align: center; }
          .divider { border-top: 1px dashed #000; margin: 6px 0; }
          .double-divider { border-top: 2px solid #000; margin: 6px 0; }
          .row { display: flex; justify-content: space-between; }
          .bold { font-weight: bold; }
          table { width: 100%; font-size: 11px; border-collapse: collapse; }
        </style>
      </head>
      <body>
        <div class="center bold" style="font-size: 15px;">${storeName}</div>
        <div class="center" style="font-size: 10px;">Tax / NTN: 1234567-8</div>
        <div class="center" style="font-size: 10px;">Tel: 0300-1234567</div>
        <div class="divider"></div>
        <div class="row"><span>Inv #: ${invoice.invoiceNo}</span><span>${new Date().toLocaleTimeString()}</span></div>
        <div class="row"><span>Date: ${new Date().toLocaleDateString()}</span><span>Cust: ${invoice.customerName || 'CASH'}</span></div>
        <div class="divider"></div>
        <table>
          <thead>
            <tr style="border-bottom: 1px solid #000;">
              <th style="text-align: left;">Item</th>
              <th style="text-align: right;">Rate</th>
              <th style="text-align: right;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>
        <div class="divider"></div>
        <div class="row"><span>Total Qty:</span><span>${invoice.totalQty || 0}</span></div>
        <div class="row"><span>Sub Total:</span><span>${toMajor(invoice.subTotalMinor || 0)} PKR</span></div>
        ${invoice.discountMinor ? `<div class="row"><span>Discount:</span><span>-${toMajor(invoice.discountMinor)} PKR</span></div>` : ''}
        ${invoice.taxMinor ? `<div class="row"><span>Tax/VAT:</span><span>${toMajor(invoice.taxMinor)} PKR</span></div>` : ''}
        <div class="double-divider"></div>
        <div class="row bold" style="font-size: 14px;">
          <span>GRAND TOTAL:</span>
          <span>${toMajor(invoice.grandTotalMinor || 0)} PKR</span>
        </div>
        ${invoice.cashReceivedMinor !== undefined && invoice.cashReceivedMinor !== null ? `
        <div class="row" style="margin-top: 4px;">
          <span>Cash Received:</span>
          <span>${toMajor(invoice.cashReceivedMinor)} PKR</span>
        </div>
        <div class="row bold">
          <span>Change:</span>
          <span>${toMajor(invoice.changeReturnedMinor || 0)} PKR</span>
        </div>` : ''}
        <div class="divider"></div>
        <div class="center" style="font-size: 10px; margin-top: 8px;">THANK YOU FOR SHOPPING!</div>
        <div class="center" style="font-size: 9px;">Goods once sold can be returned within 7 days with original receipt.</div>
      </body>
      </html>
    `;
  }

  /** Queue a print job and process it asynchronously */
  public enqueuePrintJob(invoice: any, silent = false): void {
    const htmlContent = this.generateReceiptHtml(invoice);
    const job: PrintQueueItem = {
      id: `print-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      invoiceNo: invoice.invoiceNo,
      customerName: invoice.customerName || 'CASH',
      grandTotalMinor: invoice.grandTotalMinor,
      timestamp: new Date().toLocaleTimeString(),
      status: 'pending',
      retries: 0,
      htmlContent,
    };

    this.queue.push(job);
    this.processQueue(silent);
  }

  private processQueue(silent = false): void {
    if (this.isProcessing || this.queue.length === 0) return;
    this.isProcessing = true;

    const job = this.queue.find((j) => j.status === 'pending');
    if (!job) {
      this.isProcessing = false;
      return;
    }

    job.status = 'printing';

    try {
      // Create hidden iframe or print window
      const printFrame = document.createElement('iframe');
      printFrame.style.position = 'fixed';
      printFrame.style.right = '0';
      printFrame.style.bottom = '0';
      printFrame.style.width = '0';
      printFrame.style.height = '0';
      printFrame.style.border = '0';
      document.body.appendChild(printFrame);

      const frameDoc = printFrame.contentWindow?.document;
      if (frameDoc) {
        frameDoc.open();
        frameDoc.write(job.htmlContent);
        frameDoc.close();

        if (!silent) {
          setTimeout(() => {
            printFrame.contentWindow?.focus();
            printFrame.contentWindow?.print();
            setTimeout(() => {
              if (document.body.contains(printFrame)) document.body.removeChild(printFrame);
            }, 1000);
          }, 200);
        } else {
          // Direct print: Execute silently through electron 80mm thermal engine
          appApi.print.printThermalReceipt({
            invoiceId: job.invoiceNo,
            receiptHtml: job.htmlContent,
          }).catch((err) => console.warn('Silent thermal print error:', err));
          setTimeout(() => {
            if (document.body.contains(printFrame)) document.body.removeChild(printFrame);
          }, 300);
        }
      }

      job.status = 'completed';
    } catch (err) {
      console.warn('Print job error:', err);
      job.retries += 1;
      job.status = job.retries < 3 ? 'pending' : 'failed';
    } finally {
      this.isProcessing = false;
      // Process next
      setTimeout(() => this.processQueue(silent), 200);
    }
  }

  public getQueue(): PrintQueueItem[] {
    return [...this.queue];
  }
}

export const posAutomation = new PosAutomationService();
