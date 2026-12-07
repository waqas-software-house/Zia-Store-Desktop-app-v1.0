import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';
import { describe, expect, it, vi } from 'vitest';
import type { Product } from '../../shared/types';
import { QuantityPickerModal } from '../features/pos/components/QuantityPickerModal';

const locale = vi.hoisted(() => ({ language: 'ur' as 'en' | 'ur' }));
vi.mock('../shared/hooks/useI18n', () => ({
  useI18n: () => ({ language: locale.language, isRtl: locale.language === 'ur' }),
}));

function renderQuantity(language: 'ur' | 'en') {
  locale.language = language;
  return renderToStaticMarkup(createElement(QuantityPickerModal, {
    isOpen: true,
    onClose: () => {},
    onConfirm: () => {},
    product: { name: 'Rice', nameAlt: 'چاول', salePriceMinor: 12550, unitName: 'kg' } as Product,
  }));
}

describe('POS quantity picker localization', () => {
  it('renders Urdu action labels without applying the Urdu font to the whole picker', () => {
    const html = renderQuantity('ur');
    expect(html).toContain('lang="ur"');
    expect(html).toContain('کارٹ میں شامل کریں');
    expect(html).toContain('منسوخ کریں');
    expect(html).not.toContain('Add to Cart');
    expect(html).not.toMatch(/^<div[^>]*lang="ur"/);
    expect(renderQuantity('en')).toContain('Add to Cart');
  });

  it('keeps the keypad and currency value left to right in Urdu', () => {
    const html = renderQuantity('ur');
    expect(html).toMatch(/<bdi dir="ltr"[^>]*>125\.5 PKR<\/bdi>/);
    expect(html).toMatch(/<div dir="ltr"[^>]*grid-cols-3[^>]*>/);
  });
});

describe('POS static UI copy', () => {
  const pos = resolve('src/features/pos');
  const screens = ['PosScreen.tsx', ...readdirSync(resolve(pos, 'components')).filter(name => name.endsWith('Modal.tsx')).map(name => `components/${name}`)];

  it.each(screens)('%s does not render hard-coded English JSX copy', (name) => {
    const source = ts.createSourceFile(name, readFileSync(resolve(pos, name), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const leaked: string[] = [];
    const inspect = (node: ts.Node) => {
      const text = ts.isJsxText(node) ? node.getText(source).trim()
        : ts.isJsxAttribute(node) && /^(placeholder|title|alt|aria-label)$/.test(node.name.getText(source)) && node.initializer && ts.isStringLiteral(node.initializer) ? node.initializer.text
        : '';
      // Currency codes and keyboard keys are technical tokens, not UI copy.
      if (/[A-Za-z]{2,}/.test(text) && !/^(PKR|\(PKR\)|-?\s*Rs|[+·]?\s*(Ctrl|Alt|Enter|Esc|Tab|Backspace|Shift)(\+\w+)?\s*[·+]?)$/.test(text)) leaked.push(text);
      ts.forEachChild(node, inspect);
    };
    inspect(source);
    expect(leaked).toEqual([]);
  });

  it('keeps payment references and the manager keypad explicitly LTR', () => {
    const payment = readFileSync(resolve(pos, 'components/PaymentModal.tsx'), 'utf8');
    const pin = readFileSync(resolve(pos, 'components/ManagerPinModal.tsx'), 'utf8');
    expect(payment).toMatch(/<input\s+dir="ltr"[^>]*value=\{reference\}/s);
    expect(pin).toMatch(/<div dir="ltr" className="grid grid-cols-3/);
  });
});
