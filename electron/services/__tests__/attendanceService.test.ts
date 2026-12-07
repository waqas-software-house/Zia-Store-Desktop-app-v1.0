import { describe, expect, it, beforeEach } from 'vitest';
import Database from 'better-sqlite3';
import { createAttendanceService } from '../attendanceService';

describe('attendance persistence', () => {
  let db: Database.Database;
  beforeEach(() => {
    db = new Database(':memory:');
    db.exec(`CREATE TABLE staff_profiles (id INTEGER PRIMARY KEY, is_active INTEGER NOT NULL, deleted_at TEXT);
      CREATE TABLE attendance (id INTEGER PRIMARY KEY, staff_id INTEGER NOT NULL, date TEXT NOT NULL,
        status TEXT NOT NULL, notes TEXT, check_in TEXT, check_out TEXT,
        UNIQUE(staff_id, date));
      INSERT INTO staff_profiles VALUES (7, 1, NULL);`);
  });

  it('marks the requested historical day, without inventing clock times', () => {
    const service = createAttendanceService(db);
    const result = service.record(7, 'present', undefined, undefined, undefined, '2026-11-15');
    expect(result.date).toBe('2026-11-15');
    expect(db.prepare('SELECT date, status, check_in, check_out FROM attendance WHERE staff_id = 7').get())
      .toEqual({ date: '2026-11-15', status: 'present', check_in: null, check_out: null });
  });

  it('updates the same day rather than creating a duplicate or retaining invalid clock times', () => {
    const service = createAttendanceService(db);
    service.record(7, 'present', undefined, '2026-11-15T09:05:00+05:00', undefined, '2026-11-15');
    service.record(7, 'absent', undefined, undefined, undefined, '2026-11-15');
    expect(db.prepare('SELECT status, check_in FROM attendance').get())
      .toEqual({ status: 'absent', check_in: null });
    expect((db.prepare('SELECT COUNT(*) AS count FROM attendance').get() as any).count).toBe(1);
  });

  it('rejects impossible dates, unknown statuses and inactive employees', () => {
    const service = createAttendanceService(db);
    expect(() => service.record(7, 'present', undefined, undefined, undefined, '2026-02-30')).toThrow();
    expect(() => service.record(7, 'holiday', undefined, undefined, undefined, '2026-02-28')).toThrow();
    db.prepare('UPDATE staff_profiles SET is_active = 0 WHERE id = 7').run();
    expect(() => service.record(7, 'present', undefined, undefined, undefined, '2026-02-28')).toThrow();
  });
});
