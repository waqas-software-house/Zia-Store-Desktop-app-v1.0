// src/shared/lib/modalStack.ts — Global nested-safe Escape (Esc) dialog stack manager
import { useEffect, useRef } from 'react';

interface ModalEntry {
  id: number;
  close: () => void;
}

const stack: ModalEntry[] = [];
let nextId = 1;
let listenerAttached = false;

/**
 * Fallback for legacy dialogs that are not registered with useModalEscape():
 * finds the topmost fixed full-screen overlay and triggers its own close control
 * (X / Close / Cancel button), otherwise clicks its backdrop. Never touches app state directly.
 */
function closeTopUnregisteredOverlay(): boolean {
  if (typeof document === 'undefined') return false;
  const overlays = Array.from(
    document.querySelectorAll<HTMLElement>('.fixed.inset-0, .dialog-backdrop, [role="dialog"][aria-modal="true"]')
  ).filter((el) => {
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    const rect = el.getBoundingClientRect();
    if (rect.width < window.innerWidth * 0.5 || rect.height < window.innerHeight * 0.5) return false;
    // ignore decorative non-interactive backdrops (cinematic background)
    if (style.pointerEvents === 'none') return false;
    return (parseInt(style.zIndex, 10) || 0) >= 40;
  });
  if (overlays.length === 0) return false;

  const top = overlays[overlays.length - 1];
  const buttons = Array.from(top.querySelectorAll<HTMLButtonElement>('button'));
  const closeBtn =
    buttons.find((b) => /close|esc/i.test(`${b.getAttribute('aria-label') || ''} ${b.title || ''}`)) ||
    buttons.find((b) => /^(close|cancel|done|\u00d7|x)$/i.test((b.textContent || '').trim())) ||
    buttons.find((b) => !(b.textContent || '').trim() && b.querySelector('svg'));
  if (closeBtn) {
    closeBtn.click();
    return true;
  }
  top.click();
  return true;
}

function handleGlobalKeyDown(e: KeyboardEvent) {
  if (e.key !== 'Escape') return;

  if (stack.length > 0) {
    // Close ONLY the topmost registered modal
    const top = stack[stack.length - 1];
    e.preventDefault();
    e.stopImmediatePropagation();
    top.close();
    return;
  }

  if (closeTopUnregisteredOverlay()) {
    e.preventDefault();
    e.stopImmediatePropagation();
  }
}

function ensureGlobalListener() {
  if (!listenerAttached && typeof window !== 'undefined') {
    window.addEventListener('keydown', handleGlobalKeyDown, true);
    listenerAttached = true;
  }
}

/** Call once at app boot so Escape also works for legacy dialogs. */
export function installGlobalModalEscape() {
  ensureGlobalListener();
}

export function hasOpenModal(): boolean {
  return stack.length > 0;
}

/**
 * Registers an open dialog/modal on the global Escape stack.
 * Pressing Escape closes ONLY the topmost active dialog without losing cart or form state.
 */
export function useModalEscape(isOpen: boolean, onClose: () => void) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    ensureGlobalListener();
    const id = nextId++;
    stack.push({ id, close: () => closeRef.current() });

    return () => {
      const idx = stack.findIndex((entry) => entry.id === id);
      if (idx !== -1) stack.splice(idx, 1);
    };
  }, [isOpen]);
}
