// electron/db/repositories/customerRepository.ts
import type { SqlDatabase } from '../database';
import type { Customer, LedgerEntry } from '../../../shared/types';

export class CustomerRepository {
  constructor(private readonly db: SqlDatabase) {}

  getAll(): Customer[] {
    const customers = this.db.prepare(`
      SELECT * FROM customers WHERE deleted_at IS NULL AND is_active = 1 ORDER BY id ASC
    `).all() as Customer[];

    const contacts = this.db.prepare('SELECT * FROM customer_contacts').all() as any[];

    return customers.map(c => ({
      ...c,
      contacts: contacts.filter(con => con.customer_id === (c as any).id),
    }));
  }

  getById(id: number): Customer | null {
    const customer = this.db.prepare(
      'SELECT * FROM customers WHERE id = ? AND deleted_at IS NULL'
    ).get(id) as Customer | undefined;
    return customer ?? null;
  }

  create(data: Omit<Customer, 'id' | 'contacts'>): number {
    const info = this.db.prepare(`
      INSERT INTO customers
        (name, father_name, cnic_no, cnic_front_image, cnic_back_image, photo_path,
         dob, phone, whatsapp, address, guarantor_name, guarantor_phone,
         credit_limit_minor, due_days, opening_balance_minor, current_balance_minor,
         tax_status, price_tier, notes, is_active)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      data.name,
      data.fatherName ?? null,
      data.cnicNo ?? null,
      data.cnicFrontImage ?? null,
      data.cnicBackImage ?? null,
      data.photoPath ?? null,
      data.dob ?? null,
      data.phone ?? null,
      data.whatsapp ?? null,
      data.address ?? null,
      data.guarantorName ?? null,
      data.guarantorPhone ?? null,
      data.creditLimitMinor ?? 0,
      data.dueDays ?? 30,
      data.openingBalanceMinor ?? 0,
      data.currentBalanceMinor ?? 0,
      data.taxStatus ?? 'Non-Filer',
      data.priceTier ?? null,
      data.notes ?? null,
      data.isActive !== false ? 1 : 0
    );
    return Number(info.lastInsertRowid);
  }

  update(id: number, data: Partial<Customer>): boolean {
    this.db.prepare(`
      UPDATE customers SET
        name            = COALESCE(?, name),
        father_name     = COALESCE(?, father_name),
        cnic_no         = COALESCE(?, cnic_no),
        phone           = COALESCE(?, phone),
        whatsapp        = COALESCE(?, whatsapp),
        address         = COALESCE(?, address),
        credit_limit_minor = COALESCE(?, credit_limit_minor),
        tax_status      = COALESCE(?, tax_status),
        price_tier      = COALESCE(?, price_tier),
        notes           = COALESCE(?, notes),
        updated_at      = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      data.name ?? null,
      data.fatherName ?? null,
      data.cnicNo ?? null,
      data.phone ?? null,
      data.whatsapp ?? null,
      data.address ?? null,
      data.creditLimitMinor ?? null,
      data.taxStatus ?? null,
      data.priceTier ?? null,
      data.notes ?? null,
      id
    );
    return true;
  }

  addToBalance(id: number, amountMinor: number): void {
    this.db.prepare(
      'UPDATE customers SET current_balance_minor = current_balance_minor + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(amountMinor, id);
  }

  subtractFromBalance(id: number, amountMinor: number): void {
    this.db.prepare(
      'UPDATE customers SET current_balance_minor = MAX(0, current_balance_minor - ?), updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(amountMinor, id);
  }

  getLedger(customerId: number): LedgerEntry[] {
    return this.db.prepare(`
      SELECT * FROM ledger_entries
      WHERE party_type = 'customer' AND party_id = ?
      ORDER BY date DESC, id DESC
    `).all(customerId) as LedgerEntry[];
  }

  getLatestBalance(customerId: number): number {
    const row = this.db.prepare(`
      SELECT balance_after_minor FROM ledger_entries
      WHERE party_type = 'customer' AND party_id = ?
      ORDER BY id DESC LIMIT 1
    `).get(customerId) as { balance_after_minor: number } | undefined;
    return row?.balance_after_minor ?? 0;
  }

  insertLedgerEntry(entry: Omit<LedgerEntry, 'id'>): number {
    const info = this.db.prepare(`
      INSERT INTO ledger_entries
        (party_type, party_id, date, debit_minor, credit_minor, balance_after_minor, ref_type, ref_id, description)
      VALUES ('customer', ?, CURRENT_TIMESTAMP, ?, ?, ?, ?, ?, ?)
    `).run(
      entry.partyId,
      entry.debitMinor,
      entry.creditMinor,
      entry.balanceAfterMinor,
      entry.refType ?? null,
      entry.refId ?? null,
      entry.description ?? null
    );
    return Number(info.lastInsertRowid);
  }

  getSalesInfo(customerId: number) {
    const customer = this.getById(customerId);
    const recentInvoices = this.db.prepare(`
      SELECT * FROM invoices WHERE customer_id = ? ORDER BY id DESC LIMIT 10
    `).all(customerId);
    const totalSpent = (this.db.prepare(`
      SELECT COALESCE(SUM(grand_total_minor), 0) as total FROM invoices
      WHERE customer_id = ? AND status = 'completed'
    `).get(customerId) as any)?.total ?? 0;
    return { customer, recentInvoices, totalSpentMinor: totalSpent };
  }
}
