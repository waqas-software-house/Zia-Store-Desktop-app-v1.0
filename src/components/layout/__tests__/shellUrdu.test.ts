import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useUiStore } from '../../../shared/stores/uiStore';
import { AppShell } from '../AppShell';

// SSR reads Zustand's initial snapshot; use the current snapshot to exercise both languages.
vi.mock('../../../shared/stores/uiStore', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../../shared/stores/uiStore')>();
  const store = mod.useUiStore;
  return { ...mod, useUiStore: Object.assign((selector = (s: ReturnType<typeof store.getState>) => s) => selector(store.getState()), store) };
});

const render = () => renderToStaticMarkup(React.createElement(AppShell, {
  activeNav: 'settings', activeRail: 'settings', setActiveNav: () => {}, setActiveRail: () => {},
  children: null,
}));

beforeEach(() => vi.stubGlobal('navigator', { onLine: true }));
afterEach(() => {
  vi.unstubAllGlobals();
  useUiStore.setState({ language: 'en' });
});

describe('desktop shell localization', () => {
  it('renders Urdu navigation, accessible utility labels and RTL direction', () => {
    useUiStore.setState({ language: 'ur' });
    const html = render();
    expect(html).toContain('aria-label="مرکزی حصے"');
    expect(html).toContain('aria-label="فوری نیویگیشن"');
    expect(html).toContain('aria-label="سائیڈ بار کھولیں"');
    expect(html).toContain('title="سنک کی حالت اور لاگ"');
    expect(html).toContain('dir="rtl"');
    expect(html).not.toMatch(/Quick navigation|Expand sidebar|Sync status &amp; logs/);
  });

  it('retains English utility labels and LTR direction', () => {
    useUiStore.setState({ language: 'en' });
    const html = render();
    expect(html).toContain('aria-label="Quick navigation"');
    expect(html).toContain('dir="ltr"');
  });
});
