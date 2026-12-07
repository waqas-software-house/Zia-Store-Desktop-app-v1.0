import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { CashScreen } from '../features/cash/CashScreen';
import { AccountsScreen } from '../features/accounts/AccountsScreen';
import { CustomersScreen } from '../features/customers/CustomersScreen';
import { CustomerLedgerModal } from '../features/customers/CustomerLedgerModal';
import { CustomerProfileModal } from '../features/customers/CustomerProfileModal';
import { CnicScanModal } from '../features/customers/CnicScanModal';
import { SuppliersScreen } from '../features/suppliers/SuppliersScreen';
import type { Customer } from '../../shared/types';

vi.mock('@shared/money', () => import('../../shared/money'));

const locale = vi.hoisted(() => ({ language: 'ur' as 'ur' | 'en' }));
vi.mock('../shared/hooks/useI18n', () => ({
  useI18n: () => ({ language: locale.language, isRtl: locale.language === 'ur' }),
}));

function render(screen: React.ComponentType, language: 'ur' | 'en' = 'ur') {
  locale.language = language;
  return renderToStaticMarkup(createElement(screen));
}

function renderCash(language: 'ur' | 'en' = 'ur') {
  return render(CashScreen, language);
}

describe('cash book language', () => {
  it('shows Urdu cash journal actions and headings only in Urdu mode', () => {
    const html = renderCash();
    expect(html).toContain('نقد لین دین کا رجسٹر');
    expect(html).toContain('نقد اندراج کریں');
    expect(html).toContain('کل نقد وصولی');
    expect(html).not.toContain('Record Cash Entry');
    expect(renderCash('en')).toContain('Record Cash Entry');
  });

  it('gives the cash KPI value-and-currency row an LTR visual order', () => {
    expect(renderCash()).toContain('[&amp;_.items-baseline]:[direction:ltr]');
  });
});

describe('account directories', () => {
  it.each([
    [AccountsScreen, 'کھاتے اور لیجر', 'Accounts &amp; Ledgers'],
    [CustomersScreen, 'گاہک شامل کریں', 'Add Customer'],
    [SuppliersScreen, 'سپلائر شامل کریں', 'Add Supplier'],
  ] as const)('localizes the %p workflow without changing English', (screen, urdu, english) => {
    const html = render(screen);
    expect(html).toMatch(/^<div dir="rtl"/);
    expect(html).toContain(urdu);
    expect(html).not.toContain(english);
    expect(render(screen, 'en')).toContain(english);
  });

  it('places a customer search icon at the logical start of its input', () => {
    expect(render(CustomersScreen)).toMatch(/<svg[^>]*absolute start-3/);
    expect(render(CustomersScreen)).toMatch(/<input[^>]*ps-9 pe-3/);
  });
});

describe('customer dialogs', () => {
  const customer = { id: 1, name: 'بلال', phone: '0300-1234567', creditLimitMinor: 125050 } as Customer;
  const noop = () => {};

  it('isolates the phone number and currency in an Urdu ledger', () => {
    locale.language = 'ur';
    const html = renderToStaticMarkup(createElement(CustomerLedgerModal, { customer, isOpen: true, onClose: noop, onPaymentReceived: noop }));
    expect(html).toContain('گاہک کا ادھار کھاتہ');
    expect(html).toMatch(/<bdi dir="ltr"[^>]*>0300-1234567<\/bdi>/);
    expect(html).toMatch(/<bdi dir="ltr"[^>]*>1,250\.50 PKR<\/bdi>/);
  });

  it('keeps the profile CNIC and phone inputs LTR without changing their values', () => {
    locale.language = 'ur';
    const html = renderToStaticMarkup(createElement(CustomerProfileModal, { isOpen: true, onClose: noop, onSaved: noop, customer: { ...customer, cnicNo: '15402-1234567-1' } }));
    expect(html).toContain('گاہک کا پروفائل');
    expect(html).toMatch(/<input[^>]*dir="ltr"[^>]*placeholder="15402-1234567-1"/);
    expect(html).toMatch(/<input[^>]*dir="ltr"[^>]*placeholder="0300-1234567"/);
    expect(html).toMatch(/<option value="Non-Filer"[^>]*>نان فائلر<\/option>/);
  });

  it('localizes the scanner instructions and keeps the CNIC field LTR', () => {
    locale.language = 'ur';
    const html = renderToStaticMarkup(createElement(CnicScanModal, { isOpen: true, onClose: noop, onCnicDetected: noop }));
    expect(html).toContain('شناختی کارڈ اسکین کریں');
    expect(html).toMatch(/<input[^>]*dir="ltr"[^>]*placeholder="15402-1234567-1"/);
    expect(html).toMatch(/<option value="Female"[^>]*>خاتون<\/option>/);
  });
});
