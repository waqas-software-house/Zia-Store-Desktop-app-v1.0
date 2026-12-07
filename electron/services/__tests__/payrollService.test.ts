import { beforeEach, describe, expect, it } from 'vitest';
import Database from 'better-sqlite3';
import { createPayrollService } from '../payrollService';

describe('payroll disbursement', () => {
  let db: Database.Database;
  beforeEach(() => {
    db = new Database(':memory:');
    db.exec(`CREATE TABLE staff_profiles (id INTEGER PRIMARY KEY, full_name TEXT, salary_minor INTEGER,
      commission_percent REAL, user_id INTEGER, is_active INTEGER, deleted_at TEXT);
      CREATE TABLE salary_advances (id INTEGER PRIMARY KEY, staff_id INTEGER, amount_minor INTEGER,
        deducted INTEGER DEFAULT 0, created_at TEXT);
      CREATE TABLE invoices (id INTEGER PRIMARY KEY, cashier_id INTEGER, total_minor INTEGER, status TEXT, created_at TEXT);
      CREATE TABLE payroll (id INTEGER PRIMARY KEY, staff_id INTEGER, month_year TEXT, base_salary_minor INTEGER,
        commission_minor INTEGER, advance_deduction_minor INTEGER, net_payable_minor INTEGER,
        paid_at TEXT, payment_method TEXT, status TEXT, notes TEXT, UNIQUE(staff_id, month_year));
      CREATE TABLE cash_book (id INTEGER PRIMARY KEY, type TEXT, amount_minor INTEGER, category TEXT, note TEXT, shift_id INTEGER);
      CREATE TABLE audit_log (id INTEGER PRIMARY KEY, action TEXT, entity TEXT, entity_id TEXT, details_after TEXT);
      INSERT INTO staff_profiles VALUES (7, 'Employee', 3000000, 0, NULL, 1, NULL);
      INSERT INTO salary_advances VALUES (1, 7, 500000, 0, '2026-11-10');`);
  });

  it('pays once and never creates a second cash out for the same month', () => {
    const service = createPayrollService(db);
    const result = service.disburse(7, '2026-11', 'cash');
    expect(result.netPayableMinor).toBe(2500000);
    expect(() => service.disburse(7, '2026-11', 'cash')).toThrow(/already paid/i);
    expect((db.prepare('SELECT COUNT(*) AS n FROM cash_book').get() as any).n).toBe(1);
    expect((db.prepare('SELECT deducted FROM salary_advances WHERE id = 1').get() as any).deducted).toBe(1);
  });

  it('rolls back the payroll and advance deduction if cash posting fails', () => {
    db.exec(`CREATE TRIGGER fail_cash BEFORE INSERT ON cash_book BEGIN SELECT RAISE(ABORT, 'cash unavailable'); END;`);
    expect(() => createPayrollService(db).disburse(7, '2026-11', 'cash')).toThrow(/cash unavailable/);
    expect((db.prepare('SELECT COUNT(*) AS n FROM payroll').get() as any).n).toBe(0);
    expect((db.prepare('SELECT deducted FROM salary_advances WHERE id = 1').get() as any).deducted).toBe(0);
  });

  it('keeps the paid salary slip at its disbursed snapshot after staff data changes', () => {
    const service = createPayrollService(db);
    service.disburse(7, '2026-11', 'cash');
    db.exec('UPDATE staff_profiles SET salary_minor = 4000000 WHERE id = 7');
    const row = service.getPayroll('2026-11')[0];
    expect(row.baseSalaryMinor).toBe(3000000);
    expect(row.advanceDeductionMinor).toBe(500000);
    expect(row.netPayableMinor).toBe(2500000);
    expect(row.isPaid).toBe(true);
  });

  it('rejects invalid periods, methods and inactive employees without posting money', () => {
    const service = createPayrollService(db);
    expect(() => service.disburse(7, '2026-13', 'cash')).toThrow();
    expect(() => service.disburse(7, '2026-11', 'unknown')).toThrow();
    db.exec('UPDATE staff_profiles SET is_active = 0 WHERE id = 7');
    expect(() => service.disburse(7, '2026-11', 'cash')).toThrow();
    expect((db.prepare('SELECT COUNT(*) AS n FROM cash_book').get() as any).n).toBe(0);
  });
});
