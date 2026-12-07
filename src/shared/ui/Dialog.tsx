// src/shared/ui/Dialog.tsx — Accessible Portal Dialog, Drawer, ConfirmDialog (nested Escape-safe)
import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, AlertTriangle } from 'lucide-react';
import { Button } from './Button';
import { useModalEscape } from '../lib/modalStack';

/* ── Generic Dialog ──────────────────────────────────────────────────────── */
export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  closeOnBackdrop?: boolean;
}

const sizeClass = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-2xl', xl: 'max-w-4xl' };

export const Dialog: React.FC<DialogProps> = ({
  open, onClose, title, children, footer, size = 'md', closeOnBackdrop = true,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);

  // Nested-safe global Escape key (closes only topmost dialog)
  useModalEscape(open, onClose);

  // Focus trap
  useEffect(() => {
    if (open) dialogRef.current?.focus();
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      className="dialog-backdrop fixed inset-0 z-[9940] flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-sm"
      onClick={closeOnBackdrop ? onClose : undefined}
      role="dialog"
      aria-modal="true"
    >
      <div
        ref={dialogRef}
        className={`dialog w-full ${sizeClass[size]} max-h-[calc(100vh-32px)] flex flex-col overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
        tabIndex={-1}
      >
        {title && (
          <div className="dialog-header shrink-0">
            <h2 className="dialog-title">{title}</h2>
            <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close (Esc)" title="Close (Esc)">
              <X className="w-4 h-4" />
            </Button>
          </div>
        )}
        <div className="flex-1 min-h-0 overflow-y-auto">{children}</div>
        {footer && <div className="dialog-footer shrink-0">{footer}</div>}
      </div>
    </div>,
    document.body
  );
};

/* ── Drawer ──────────────────────────────────────────────────────────────── */
export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const Drawer: React.FC<DrawerProps> = ({ open, onClose, title, children, footer }) => {
  useModalEscape(open, onClose);

  if (!open) return null;

  return createPortal(
    <>
      <div className="drawer-backdrop z-[9930]" onClick={onClose} />
      <div className="drawer z-[9940]" role="dialog" aria-modal="true">
        <div className="drawer-header shrink-0">
          {title && <span className="drawer-title">{title}</span>}
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close (Esc)">
            <X className="w-4 h-4" />
          </Button>
        </div>
        <div className="drawer-body flex-1 min-h-0 overflow-y-auto">{children}</div>
        {footer && <div className="drawer-footer shrink-0">{footer}</div>}
      </div>
    </>,
    document.body
  );
};

/* ── Confirm Dialog ──────────────────────────────────────────────────────── */
export interface ConfirmDialogProps {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'primary';
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open, onConfirm, onCancel, title = 'Confirm', message,
  confirmLabel = 'Confirm', cancelLabel = 'Cancel', variant = 'danger',
}) => (
  <div className="confirm-dialog">
    <Dialog open={open} onClose={onCancel} title={undefined} size="sm" closeOnBackdrop={false}>
      <div className="flex gap-4 items-start">
        <div className="p-2 rounded-lg bg-amber-50 shrink-0">
          <AlertTriangle className="w-5 h-5 text-amber-500" />
        </div>
        <div>
          <p className="font-semibold text-[--color-text] mb-1">{title}</p>
          <p className="text-sm text-[--color-text-muted]">{message}</p>
        </div>
      </div>
      <div className="dialog-footer">
        <Button variant="ghost" onClick={onCancel}>{cancelLabel}</Button>
        <Button variant={variant === 'primary' ? 'primary' : variant === 'warning' ? 'warning' : 'danger'} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  </div>
);
