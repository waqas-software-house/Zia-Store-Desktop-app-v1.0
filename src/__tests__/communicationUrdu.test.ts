import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { ContactScreen } from '../features/contact/ContactScreen';
import { AndroidScannerScreen } from '../features/scanners/AndroidScannerScreen';

const locale = vi.hoisted(() => ({ language: 'en' as 'en' | 'ur' }));
// Supply the current locale from the persisted store when rendering on the server.
vi.mock('../shared/stores/uiStore', () => ({
  useUiStore: (select: (state: typeof locale) => unknown) => select(locale),
}));

function renderIn(language: 'en' | 'ur', screen: React.FC) {
  locale.language = language;
  return renderToStaticMarkup(createElement(screen));
}

it('localizes contact details without reversing phone numbers, email or hours', () => {
  const html = renderIn('ur', ContactScreen);
  expect(html).toMatch(/^<div[^>]*dir="rtl"/);
  expect(html).toContain('تکنیکی معاونت اور رابطہ');
  expect(html).toContain('اوقاتِ کار');
  expect(html).toContain('پیر تا اتوار');
  for (const value of ['+92 300 1234567', '+92 345 9876543', 'support@ziastore.pk', '08:00 AM – 11:00 PM']) {
    expect(html).toContain(`<bdi dir="ltr">${value}</bdi>`);
  }
  expect(renderIn('en', ContactScreen)).toContain('Technical Support &amp; Contact');
});

it('localizes scanner controls while preserving the LAN address and test barcode', () => {
  const html = renderIn('ur', AndroidScannerScreen);
  expect(html).toContain('وائرلیس فون بارکوڈ اسکینر');
  expect(html.slice(0, html.indexOf('>') + 1)).toContain('dir="rtl"');
  expect(html).toContain('title="لنک نقل کریں"');
  expect(html).toContain('<bdi dir="ltr">http://192.168.43.23:8765/scanner</bdi>');
  expect(html).toMatch(/<input[^>]*dir="ltr"[^>]*value="0401"/);
  expect(renderIn('en', AndroidScannerScreen)).toContain('Wireless Phone Barcode Scanners');
});
