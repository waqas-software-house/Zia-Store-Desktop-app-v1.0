import { describe, it, expect, afterEach, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
const fixture = vi.hoisted(() => ({ language: 'en' as 'en' | 'ur' }));
vi.mock('../shared/hooks/useI18n', () => ({
  useI18n: () => ({ language: fixture.language, t: (key: string) => key }),
}));
import { LoginScreen } from '../features/auth/LoginScreen';

const users = [{ id: 1, name: 'Zia Admin', roleName: 'Admin' }];
const render = () => renderToStaticMarkup(React.createElement(LoginScreen, {
  users,
  onLogin: async () => ({ success: false }),
  onPasswordLogin: async () => ({ success: false }),
}));

afterEach(() => { fixture.language = 'en'; });

describe('login language switching', () => {
  it('localizes human labels in Urdu while retaining branding, numerals and technical values in Latin', () => {
    fixture.language = 'ur';
    const markup = render();
    expect(markup).toContain('کیشئر یا عملہ منتخب کریں');
    expect(markup).toContain('سیکیورٹی پن درج کریں');
    expect(markup).toContain('ZIA STORE MALAKAND');
    expect(markup).toContain('Counter 01');
    expect(markup).not.toContain('Select Cashier / Staff');
    expect(markup).not.toContain('Enter Security PIN');
    expect(markup).toContain('انتظامیہ');
    expect(markup).not.toContain('>Admin</span>');
    for (const translated of ['فوری پن', 'صارف نام اور پاس ورڈ', 'صاف کریں', 'ٹرمینل میں لاگ اِن کریں', 'اسٹیشن موڈ', 'ڈیٹابیس ہم آہنگی']) {
      expect(markup).toContain(translated);
    }
    for (const untranslated of ['Quick PIN', 'Username &amp; Password', '>Clear<', 'Log In to Terminal', 'Station Mode', 'Database Sync']) {
      expect(markup).not.toContain(untranslated);
    }
  });

  it('preserves the existing English labels when switched back', () => {
    fixture.language = 'en';
    const markup = render();
    expect(markup).toContain('Select Cashier / Staff');
    expect(markup).toContain('Enter Security PIN');
  });

  it('allows the stacked login panels to scroll on short windows', () => {
    const markup = render();
    expect(markup).toMatch(/class="fixed inset-0[^\"]*overflow-y-auto/);
    expect(markup).not.toMatch(/<main[^>]*min-h-0/);
  });
});
