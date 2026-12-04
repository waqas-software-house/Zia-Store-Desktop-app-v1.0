// electron/services/notificationService.ts - In-app notification persistence
import type { SqlDatabase } from '../db/database';

export interface Notification {
  id: number;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
  isRead: boolean;
  createdAt: string;
}

export class NotificationService {
  constructor(private db: SqlDatabase) {}

  public create(title: string, message: string, type: Notification['type'] = 'info'): number {
    const info = this.db.prepare(`
      INSERT INTO notifications (title, message, type, is_read)
      VALUES (?, ?, ?, 0)
    `).run(title, message, type);
    return Number(info.lastInsertRowid);
  }

  public getAll(unreadOnly = false): Notification[] {
    const sql = unreadOnly
      ? 'SELECT * FROM notifications WHERE is_read = 0 ORDER BY id DESC LIMIT 50'
      : 'SELECT * FROM notifications ORDER BY id DESC LIMIT 50';
    return (this.db.prepare(sql).all() as any[]).map((r) => ({
      id: r.id,
      title: r.title,
      message: r.message,
      type: r.type,
      isRead: Boolean(r.is_read),
      createdAt: r.created_at,
    }));
  }

  public markRead(id: number) {
    this.db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ?').run(id);
  }

  public markAllRead() {
    this.db.prepare('UPDATE notifications SET is_read = 1').run();
  }

  public getUnreadCount(): number {
    const row = this.db.prepare('SELECT COUNT(*) as c FROM notifications WHERE is_read = 0').get() as any;
    return row?.c ?? 0;
  }
}

export function createNotificationService(db: SqlDatabase) {
  return new NotificationService(db);
}
