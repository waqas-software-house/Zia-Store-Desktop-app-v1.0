import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ReportsScreen } from '../features/reports/ReportsScreen';

const locale = vi.hoisted(() => ({ language: 'ur' as 'en' | 'ur' }));
vi.mock('../shared/hooks/useI18n', () => ({
  useI18n: () => ({ language: locale.language, isRtl: locale.language === 'ur' }),
}));

const render = (language: 'en' | 'ur') => {
  locale.language = language;
  return renderToStaticMarkup(React.createElement(ReportsScreen));
};

describe('reports localization', () => {
  it('uses the application language for dashboard copy and isolates the numeric timeline', () => {
    const html = render('ur');
    expect(html).toMatch(/^<div[^>]*lang="ur"[^>]*dir="rtl"/);
    expect(html).toContain('ایگزیکٹو ڈیش بورڈ اور رپورٹس');
    expect(html).toContain('فروخت کی آمدنی کا رجحان');
    expect(html).toContain('کوئی فروخت درج نہیں ہوئی');
    expect(html).toMatch(/<div dir="ltr"[^>]*font-mono[^>]*><span>\d{2}-\d{2}<\/span>/);
    expect(html).not.toContain('Sales Revenue Trend');
    expect(html).toContain('PKR');
  });

  it('keeps English copy and LTR layout in English', () => {
    const html = render('en');
    expect(html).toMatch(/^<div[^>]*lang="en"[^>]*dir="ltr"/);
    expect(html).toContain('Sales Revenue Trend');
    expect(html).not.toContain('فروخت کی آمدنی کا رجحان');
  });
});
