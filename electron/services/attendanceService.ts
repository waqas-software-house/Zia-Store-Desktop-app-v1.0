import type { SqlDatabase } from '../db/database';

const statuses = new Set(['present', 'late', 'absent', 'leave', 'half-day']);

function businessDate(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
}

function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function createAttendanceService(db: Pick<SqlDatabase, 'prepare'>) {
  return {
    record(staffId: number, status: string, notes?: string, clockIn?: string, clockOut?: string, specificDate?: string) {
      const date = specificDate ?? businessDate();
      if (!validDate(date)) throw new Error('Attendance date must be a valid YYYY-MM-DD date');
      if (!statuses.has(status)) throw new Error('Invalid attendance status');
      if (!Number.isSafeInteger(staffId) || staffId <= 0) throw new Error('Invalid employee ID');
      const staff = db.prepare('SELECT id FROM staff_profiles WHERE id = ? AND is_active = 1 AND deleted_at IS NULL').get(staffId);
      if (!staff) throw new Error('Active employee not found');
      const hasClock = status === 'present' || status === 'late' || status === 'half-day';
      const checkIn = hasClock ? clockIn ?? null : null;
      const checkOut = hasClock ? clockOut ?? null : null;
      if ([checkIn, checkOut].some((time) => time != null && (typeof time !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(time) || Number.isNaN(Date.parse(time))))) {
        throw new Error('Clock times must be ISO timestamps');
      }
      db.prepare(`INSERT INTO attendance (staff_id, date, status, notes, check_in, check_out)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(staff_id, date) DO UPDATE SET
          status = excluded.status, notes = COALESCE(excluded.notes, attendance.notes),
          check_in = COALESCE(excluded.check_in, CASE WHEN excluded.status IN ('absent', 'leave') THEN NULL ELSE attendance.check_in END),
          check_out = COALESCE(excluded.check_out, CASE WHEN excluded.status IN ('absent', 'leave') THEN NULL ELSE attendance.check_out END)`)
        .run(staffId, date, status, notes ?? null, checkIn, checkOut);
      return db.prepare('SELECT * FROM attendance WHERE staff_id = ? AND date = ?').get(staffId, date) as { id: number; date: string; status: string };
    },
  };
}
