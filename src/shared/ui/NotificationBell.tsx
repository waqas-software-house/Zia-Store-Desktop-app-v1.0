// src/shared/ui/NotificationBell.tsx — Bell icon with badge and dropdown panel
import React, { useState, useRef, useEffect } from 'react';
import { Bell, Check, CheckCheck } from 'lucide-react';
import { useI18n } from '../hooks/useI18n';

export interface AppNotification {
  id: number;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
  isRead: boolean;
  createdAt: string;
}

interface NotificationBellProps {
  notifications: AppNotification[];
  onMarkRead: (id: number) => void;
  onMarkAllRead: () => void;
}

const typeColors: Record<AppNotification['type'], string> = {
  info:    'border-s-blue-500 bg-blue-50',
  success: 'border-s-green-500 bg-green-50',
  warning: 'border-s-amber-500 bg-amber-50',
  error:   'border-s-red-500 bg-red-50',
};

export const NotificationBell: React.FC<NotificationBellProps> = ({
  notifications, onMarkRead, onMarkAllRead,
}) => {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const unread = notifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        className="btn btn-ghost btn-icon relative"
        onClick={() => setOpen((o) => !o)}
        aria-label={t('notifications')}
        title={t('notifications')}
      >
        <Bell className="w-4.5 h-4.5" />
        {unread > 0 && (
          <span className="notif-bell-badge">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="notif-panel">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-2 border-b border-[--color-border]">
            <span className="font-semibold text-sm">{t('notifications')}</span>
            {unread > 0 && (
              <button
                type="button"
                className="text-[11px] text-[--color-primary] hover:underline flex items-center gap-1"
                onClick={onMarkAllRead}
              >
                <CheckCheck className="w-3.5 h-3.5" />
                {t('markAllRead')}
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-72 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="empty-state py-8">
                <Bell className="w-8 h-8" />
                <p>{t('noData')}</p>
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`px-4 py-3 border-b border-[--color-border] border-s-4 ${typeColors[n.type]} ${n.isRead ? 'opacity-60' : ''} flex items-start gap-3`}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{n.title}</p>
                    <p className="text-xs text-[--color-text-muted] mt-0.5 line-clamp-2">{n.message}</p>
                    <p className="text-[10px] text-[--color-text-faint] mt-1">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>
                  {!n.isRead && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon btn-sm shrink-0"
                      onClick={() => onMarkRead(n.id)}
                      title="Mark read"
                    >
                      <Check className="w-3.5 h-3.5 text-[--color-success]" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
