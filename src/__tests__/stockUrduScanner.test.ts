import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ScannerSettingsModal } from '../features/stock/components/ScannerSettingsModal';
const state = vi.hoisted(() => ({ language: 'en' as 'en' | 'ur' }));
// Zustand SSR always sees the initial snapshot. Supply each persisted language here.
vi.mock('../shared/stores/uiStore', () => ({ useUiStore: (select: (snapshot: typeof state) => unknown) => select(state) }));

function renderScanner(language: 'en' | 'ur') {
  state.language = language;
  return renderToStaticMarkup(createElement(ScannerSettingsModal, { isOpen: true, onClose() {} }));
}

describe('stock scanner settings', () => {
  it('renders Urdu controls in RTL without translating keyboard tokens', () => {
    const html = renderScanner('ur');
    expect(html).toMatch(/^<div[^>]*dir="rtl"/);
    expect(html).toContain('ترتیبات محفوظ کریں');
    expect(html).not.toContain('Save Configuration');
    expect(html).toContain('Enter (CR/LF)');
    expect(html).toMatch(/<input[^>]*dir="ltr"[^>]*placeholder="[^"]*[\u0600-\u06ff]/);
    expect(renderScanner('en')).toContain('Save Configuration');
  });
});
