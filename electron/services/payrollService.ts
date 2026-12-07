import type { SqlDatabase } from '../db/database';

type PayrollDb = Pick<SqlDatabase, 'prepare'> & {
  transaction: (work: () => { id: number; netPayableMinor: number }) => () => { id: number; netPayableMinor: number };
};

export function createPayrollService(db: PayrollDb) {
  return {
    getPayroll(month?: string) {
      const targetMonth = month || new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit' }).format(new Date());
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(targetMonth)) throw new Error('Invalid payroll month');
      const staffMembers = db.prepare(`SELECT * FROM staff_profiles
        WHERE deleted_at IS NULL AND is_active = 1 ORDER BY full_name ASC`).all() as any[];
      return staffMembers.map((staff) => {
        const payrollRecord = db.prepare('SELECT * FROM payroll WHERE staff_id = ? AND month_year = ?')
          .get(staff.id, targetMonth) as any;
        const advances = db.prepare(`SELECT COALESCE(SUM(amount_minor), 0) AS total FROM salary_advances
          WHERE staff_id = ? AND strftime('%Y-%m', created_at) = ? AND deducted = 0`)
          .get(staff.id, targetMonth) as any;
        const commissionPercent = staff.commission_percent || 0;
        const salesRow = commissionPercent > 0
          ? db.prepare(`SELECT COUNT(*) AS count, COALESCE(SUM(total_minor), 0) AS total
              FROM invoices WHERE strftime('%Y-%m', created_at) = ? AND status != 'void'
                AND (cashier_id = ? OR cashier_id = ?)`)
              .get(targetMonth, staff.id, staff.user_id || -1) as any
          : { count: 0, total: 0 };
        const isPaid = payrollRecord?.status === 'paid';
        const baseSalaryMinor = isPaid ? payrollRecord.base_salary_minor : (staff.salary_minor || 0);
        const advanceDeductionMinor = isPaid ? payrollRecord.advance_deduction_minor : advances.total;
        const commissionMinor = isPaid ? payrollRecord.commission_minor : Math.round(salesRow.total * commissionPercent / 100);
        return {
          staffId: staff.id, staffName: staff.full_name, designation: staff.designation,
          phone: staff.phone, monthYear: targetMonth, baseSalaryMinor, commissionPercent,
          totalSalesMinor: salesRow.total, salesCount: salesRow.count, commissionMinor,
          advanceDeductionMinor,
          netPayableMinor: isPaid ? payrollRecord.net_payable_minor : Math.max(0, baseSalaryMinor + commissionMinor - advanceDeductionMinor),
          isPaid, paidAt: payrollRecord?.paid_at || null,
          paymentMethod: payrollRecord?.payment_method || 'cash', payrollId: payrollRecord?.id || null,
        };
      });
    },
    disburse(staffId: number, monthYear: string, paymentMethod: string, notes?: string) {
      if (!Number.isSafeInteger(staffId) || staffId <= 0) throw new Error('Invalid employee ID');
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(monthYear)) throw new Error('Invalid payroll month');
      if (!['cash', 'bank_transfer', 'cheque'].includes(paymentMethod)) throw new Error('Invalid payment method');

      return db.transaction(() => {
        const staff = db.prepare('SELECT * FROM staff_profiles WHERE id = ? AND is_active = 1 AND deleted_at IS NULL').get(staffId) as any;
        if (!staff) throw new Error('Active employee not found');
        const existing = db.prepare('SELECT id, status FROM payroll WHERE staff_id = ? AND month_year = ?').get(staffId, monthYear) as any;
        if (existing?.status === 'paid') throw new Error('Salary already paid for this month');

        const baseSalaryMinor = staff.salary_minor || 0;
        const commissionPercent = staff.commission_percent || 0;
        if (!Number.isSafeInteger(baseSalaryMinor) || baseSalaryMinor < 0 || !Number.isFinite(commissionPercent) || commissionPercent < 0) {
          throw new Error('Invalid salary or commission configuration');
        }
        const advances = db.prepare(`SELECT COALESCE(SUM(amount_minor), 0) AS total
          FROM salary_advances WHERE staff_id = ? AND strftime('%Y-%m', created_at) = ? AND deducted = 0`)
          .get(staffId, monthYear) as any;
        const advancesMinor = advances.total as number;
        const sales = commissionPercent > 0
          ? db.prepare(`SELECT COALESCE(SUM(total_minor), 0) AS total FROM invoices
              WHERE strftime('%Y-%m', created_at) = ? AND status != 'void'
                AND (cashier_id = ? OR cashier_id = ?)`)
              .get(monthYear, staffId, staff.user_id || -1) as any
          : { total: 0 };
        const commissionMinor = Math.round(sales.total * commissionPercent / 100);
        const netPayableMinor = Math.max(0, baseSalaryMinor + commissionMinor - advancesMinor);
        if (!Number.isSafeInteger(netPayableMinor) || !Number.isSafeInteger(advancesMinor) || advancesMinor < 0) {
          throw new Error('Invalid payroll amount');
        }
        db.prepare(`UPDATE salary_advances SET deducted = 1
          WHERE staff_id = ? AND strftime('%Y-%m', created_at) = ? AND deducted = 0`).run(staffId, monthYear);
        db.prepare(`INSERT INTO payroll (staff_id, month_year, base_salary_minor, commission_minor,
          advance_deduction_minor, net_payable_minor, paid_at, payment_method, status, notes)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?)
          ON CONFLICT(staff_id, month_year) DO UPDATE SET
            base_salary_minor = excluded.base_salary_minor,
            commission_minor = excluded.commission_minor,
            advance_deduction_minor = excluded.advance_deduction_minor,
            net_payable_minor = excluded.net_payable_minor,
            paid_at = excluded.paid_at, payment_method = excluded.payment_method,
            status = excluded.status, notes = excluded.notes`)
          .run(staffId, monthYear, baseSalaryMinor, commissionMinor, advancesMinor,
            netPayableMinor, new Date().toISOString(), paymentMethod, notes ?? null);
        const record = db.prepare('SELECT id FROM payroll WHERE staff_id = ? AND month_year = ?').get(staffId, monthYear) as { id: number };
        db.prepare(`INSERT INTO cash_book (type, amount_minor, category, note, shift_id)
          VALUES ('out', ?, 'Salary Payment', ?, NULL)`)
          .run(netPayableMinor, `Salary payout for ${staff.full_name} (${monthYear}) via ${paymentMethod}`);
        db.prepare(`INSERT INTO audit_log (action, entity, entity_id, details_after)
          VALUES ('PAYROLL_PAID', 'payroll', ?, ?)`)
          .run(String(record.id), JSON.stringify({ staffId, monthYear, netPayableMinor, paymentMethod }));
        return { id: record.id, netPayableMinor };
      })();
    },
  };
}
