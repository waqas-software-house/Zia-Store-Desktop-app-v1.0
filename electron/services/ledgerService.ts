// electron/services/ledgerService.ts - Double-entry ledger for customers & suppliers
import type { SqlDatabase } from '../db/database';
import log from 'electron-log';

export interface LedgerEntry {
  partyType: 'customer' | 'supplier';
  partyId: number;
  debitMinor: number;
  creditMinor: number;
  refType?: string;
  refId?: string;
  description?: string;
}

export class LedgerService {
  constructor(private db: SqlDatabase) {}

  public postEntry(entry: LedgerEntry): number {
    const prevBalance = this.getLatestBalance(entry.partyType, entry.partyId);
    const balanceAfter = prevBalance + entry.debitMinor - entry.creditMinor;

    const info = this.db.prepare(`
      INSERT INTO ledger_entries (party_type, party_id, debit_minor, credit_minor, balance_after_minor, ref_type, ref_id, description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      entry.partyType, entry.partyId,
      entry.debitMinor, entry.creditMinor,
      balanceAfter,
      entry.refType ?? null, entry.refId ?? null, entry.description ?? null
    );

    // Update running balance on party table
    if (entry.partyType === 'customer') {
      this.db.prepare('UPDATE customers SET current_balance_minor = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
        .run(balanceAfter, entry.partyId);
    } else {
      this.db.prepare('UPDATE suppliers SET current_balance_minor = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
        .run(balanceAfter, entry.partyId);
    }

    return Number(info.lastInsertRowid);
  }

  public getLatestBalance(partyType: 'customer' | 'supplier', partyId: number): number {
    const row = this.db.prepare(`
      SELECT balance_after_minor FROM ledger_entries
      WHERE party_type = ? AND party_id = ?
      ORDER BY id DESC LIMIT 1
    `).get(partyType, partyId) as any;
    return row?.balance_after_minor ?? 0;
  }

  public getLedger(partyType: 'customer' | 'supplier', partyId: number, limit = 50) {
    return this.db.prepare(`
      SELECT * FROM ledger_entries
      WHERE party_type = ? AND party_id = ?
      ORDER BY id DESC LIMIT ?
    `).all(partyType, partyId, limit);
  }

  public getCustomerStatement(customerId: number, fromDate?: string, toDate?: string) {
    let sql = `
      SELECT l.*, i.invoice_no
      FROM ledger_entries l
      LEFT JOIN invoices i ON l.ref_type = 'invoice' AND CAST(l.ref_id AS INTEGER) = i.id
      WHERE l.party_type = 'customer' AND l.party_id = ?
    `;
    const args: any[] = [customerId];
    if (fromDate) { sql += ' AND date(l.date) >= ?'; args.push(fromDate); }
    if (toDate) { sql += ' AND date(l.date) <= ?'; args.push(toDate); }
    sql += ' ORDER BY l.id ASC';
    return this.db.prepare(sql).all(...args);
  }
}

export function createLedgerService(db: SqlDatabase) {
  return new LedgerService(db);
}
