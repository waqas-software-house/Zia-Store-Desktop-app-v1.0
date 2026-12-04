// src/shared/hooks/useKeyboardShortcuts.ts — Global POS keyboard shortcuts
import { useEffect } from 'react';

export interface ShortcutHandlers {
  onNewInvoice?: () => void;      // F1
  onReturnSale?: () => void;      // F2
  onSearchProducts?: () => void;  // F3
  onCatalog?: () => void;         // F4
  onPrintReceipt?: () => void;    // F7
  onHoldInvoice?: () => void;     // F8
  onDiscount?: () => void;        // F9
  onPayment?: () => void;         // F10
  onCreditSale?: () => void;      // F12
  onCommandSearch?: () => void;   // Ctrl+K
  onFocusBarcode?: () => void;    // Esc
  onDeleteItem?: () => void;      // Delete
  onUndo?: () => void;            // Ctrl+Z
  // backward-compat aliases
  onEditQty?: () => void;
  onEditRate?: () => void;
  onLineDiscount?: () => void;
  onSearchInvoices?: () => void;
}

export function useKeyboardShortcuts(handlers: ShortcutHandlers) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent browser default refresh or help
      if (e.key === 'F5' || e.key === 'F3' || e.key === 'F10') {
        e.preventDefault();
      }

      const target = e.target as HTMLElement;
      const isInput =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable;

      // Ctrl+K command search
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        handlers.onCommandSearch?.();
        return;
      }

      // Ctrl+Z Undo (works even in inputs if not focused on text input or if intended for POS)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (!isInput) {
          e.preventDefault();
          handlers.onUndo?.();
          return;
        }
      }

      // Functional keys (F1 - F12)
      if (e.key === 'F1') {
        e.preventDefault();
        handlers.onNewInvoice?.();
      } else if (e.key === 'F2') {
        e.preventDefault();
        if (handlers.onReturnSale) handlers.onReturnSale();
        else handlers.onEditQty?.();
      } else if (e.key === 'F3') {
        e.preventDefault();
        handlers.onSearchProducts?.();
      } else if (e.key === 'F4') {
        e.preventDefault();
        if (handlers.onCatalog) handlers.onCatalog();
        else handlers.onLineDiscount?.();
      } else if (e.key === 'F5') {
        e.preventDefault();
        handlers.onSearchInvoices?.();
      } else if (e.key === 'F7') {
        e.preventDefault();
        handlers.onPrintReceipt?.();
      } else if (e.key === 'F8') {
        e.preventDefault();
        handlers.onHoldInvoice?.();
      } else if (e.key === 'F9') {
        e.preventDefault();
        handlers.onDiscount?.();
      } else if (e.key === 'F10') {
        e.preventDefault();
        handlers.onPayment?.();
      } else if (e.key === 'F12') {
        e.preventDefault();
        handlers.onCreditSale?.();
      } else if (e.key === 'Delete') {
        if (!isInput) {
          e.preventDefault();
          handlers.onDeleteItem?.();
        }
      } else if (e.key === 'Escape') {
        handlers.onFocusBarcode?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlers]);
}
