import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { BarcodeStudioScreen } from '../features/barcodes/BarcodeStudioScreen';

const state = vi.hoisted(() => ({ language: 'en' as 'en' | 'ur' }));
vi.mock('../shared/stores/uiStore', () => ({ useUiStore: (select: (snapshot: typeof state) => unknown) => select(state) }));

function renderIn(language: 'en' | 'ur', screen: React.ComponentType) {
  state.language = language;
  return renderToStaticMarkup(createElement(screen));
}

describe('renderer Urdu labels', () => {
  it('localizes barcode studio chrome without changing the barcode or preset', () => {
    const html = renderIn('ur', BarcodeStudioScreen);
    expect(html).toMatch(/^<div lang="ur" dir="rtl"/);
    expect(html).toContain('بارکوڈ اور تھرمل لیبل اسٹوڈیو');
    expect(html).toContain('لیبل کی ترتیب');
    expect(html).not.toContain('Live Label Preview');
    expect(html).toMatch(/<input[^>]*dir="ltr"[^>]*value="0401"/);
    expect(html).toMatch(/dir="ltr"[^>]*>0401<\//);
    expect(html).toContain('value="thermal_50x30" selected');
    expect(renderIn('en', BarcodeStudioScreen)).toContain('Live Label Preview');
  });
});
