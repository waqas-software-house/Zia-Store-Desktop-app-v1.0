import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SettingsScreen } from '../SettingsScreen';

const fixture = vi.hoisted(() => ({ language: 'en', tab: 'general' }));
vi.mock('react', async (importOriginal) => {
  const react = await importOriginal<typeof import('react')>();
  return {
    ...react,
    useState: (initial: unknown) => react.useState(
      initial === 'general' ? fixture.tab :
      fixture.tab === 'lan' && initial && typeof initial === 'object' && 'lanMultiTerminalEnabled' in initial
        ? { ...initial, lanMultiTerminalEnabled: '1' }
        : initial,
    ),
  };
});
vi.mock('../../../shared/stores/uiStore', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../../shared/stores/uiStore')>();
  return { ...mod, useUiStore: () => ({ ...mod.useUiStore.getState(), language: fixture.language }) };
});

const render = (language: 'en' | 'ur', tab = 'general') => {
  Object.assign(fixture, { language, tab });
  return renderToStaticMarkup(React.createElement(SettingsScreen)).replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/g, '');
};

const cases = [
  ['general', 'دکان کا پروفائل', 'Store Profile'],
  ['branding', 'لوگو اور برانڈنگ', 'Logo &amp; Branding'],
  ['printer', 'حرارتی رسید پرنٹر', 'THERMAL RECEIPT PRINTER'],
  ['billing', 'رقم کو گول کرنے کا طریقہ', 'Total Amount Rounding'],
  ['tax_inventory', 'ٹیکس پالیسی اور اسٹاک کی میعاد', 'Tax Policy &amp; Stock Expiry Windows'],
  ['shortcuts', 'شارٹ کٹ کی', 'Shortcut Key'],
  ['appearance', 'انٹرفیس کی زبان', 'Interface Language'],
  ['backup', 'بیک اپ کا خودکار شیڈول', 'Automated Schedule Trigger'],
  ['diagnostics', 'ڈیٹابیس فائل کا حجم', 'Database File Size'],
  ['import', 'CSV متن چسپاں کریں', 'Paste CSV Text Data'],
  ['lan', 'اسٹیشن کا کردار', 'Station Role'],
] as const;

describe('settings localization', () => {
  it.each(cases)('localizes the %s tab without changing its English copy', (tab, urdu, english) => {
    const html = render('ur', tab);
    expect(html.includes(urdu), urdu).toBe(true);
    expect(html.includes(english), english).toBe(false);
    expect(render('en', tab).includes(english), english).toBe(true);
  });

  it('uses the selected reading direction and keeps technical fields LTR', () => {
    expect(render('ur')).toMatch(/^<div[^>]* dir="rtl"/);
    expect(render('en')).toMatch(/^<div[^>]* dir="ltr"/);
    const html = render('ur', 'lan');
    expect(html.match(/<input[^>]*placeholder="https:\/\/your-project-ref.supabase.co"[^>]*>/)?.[0]).toContain('dir="ltr"');
  });
});
