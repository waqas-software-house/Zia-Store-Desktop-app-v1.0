import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { describe, expect, it, vi } from 'vitest';
import type { Product } from '../../shared/types';
import { StockScreen } from '../features/stock/StockScreen';
import { BarcodeGeneratorModal } from '../features/stock/components/BarcodeGeneratorModal';
import { BulkImageMatcherModal } from '../features/stock/components/BulkImageMatcherModal';
import { BulkPriceModal } from '../features/stock/components/BulkPriceModal';
import { CsvImportModal } from '../features/stock/components/CsvImportModal';
import { ExpiryReportModal } from '../features/stock/components/ExpiryReportModal';
import { ReorderSuggestionsModal } from '../features/stock/components/ReorderSuggestionsModal';
import { StockTakeModal } from '../features/stock/components/StockTakeModal';
import { ImageUploader } from '../shared/ui/ImageUploader';
const state = vi.hoisted(() => ({ language: 'en' as 'en' | 'ur' }));
// Zustand SSR always sees the initial snapshot. Supply each persisted language here.
vi.mock('../shared/stores/uiStore', () => ({ useUiStore: (select: (snapshot: typeof state) => unknown) => select(state) }));

const product = { name: 'Rice', nameAlt: 'چاول', sku: 'RICE-001', barcode: '8964000123', salePriceMinor: 12550 } as Product;
const modal = { isOpen: true, onClose() {}, onSuccess() {}, onUpdated() {}, products: [] };

function renderIn(language: 'en' | 'ur', element: React.ReactElement) {
  state.language = language;
  return renderToStaticMarkup(element);
}

describe('stock Urdu screens', () => {
  it.each([
    ['Stock screen', createElement(StockScreen), 'Add Product', 'مصنوعات شامل کریں'],
    ['Barcode generator', createElement(BarcodeGeneratorModal, { ...modal, product }), 'Barcode Generator &amp; Label Designer', 'بارکوڈ اور لیبل بنائیں'],
    ['Image matcher', createElement(BulkImageMatcherModal, modal), 'Complete Missing Product Images', 'مصنوعات کی گم شدہ تصاویر مکمل کریں'],
    ['Bulk pricing', createElement(BulkPriceModal, modal), 'Bulk Price Adjustment', 'قیمتیں یکجا تبدیل کریں'],
    ['CSV import', createElement(CsvImportModal, modal), 'CSV / Excel Inventory Import', 'اسٹاک درآمد کریں'],
    ['Expiry report', createElement(ExpiryReportModal, modal), 'Product Expiry &amp; FEFO Batch Monitor', 'میعاد ختم ہونے کی نگرانی'],
    ['Reorder suggestions', createElement(ReorderSuggestionsModal, modal), 'Low-Stock Alerts &amp; Supplier Reorder PO', 'کم اسٹاک اور دوبارہ خریداری'],
    ['Physical stock take', createElement(StockTakeModal, modal), 'Physical Stock Take &amp; Audit Session', 'اسٹاک کی گنتی اور جانچ'],
  ] as const)('%s localizes its copy and direction', (_screen, element, english, urdu) => {
    const html = renderIn('ur', element);
    expect(html.match(/^<div[^>]*dir="rtl"/)?.[0]).toBeDefined();
    expect(html).toContain(urdu);
    expect(html).not.toContain(english);
    expect(renderIn('en', element)).toContain(english);
  });

  it('preserves the barcode input and printed barcode left to right', () => {
    const html = renderIn('ur', createElement(BarcodeGeneratorModal, { ...modal, product }));
    expect(html).toMatch(/<input[^>]*dir="ltr"[^>]*value="8964000123"/);
    expect(html).toMatch(/dir="ltr"[^>]*>8964000123<\//);
  });

  it('localizes the shared image uploader used by the product form', () => {
    const html = renderIn('ur', createElement(ImageUploader, { onChange() {} }));
    expect(html).toContain('تصویر گھسیٹیں یا اپ لوڈ کریں');
    expect(html).not.toContain('Drag &amp; Drop or Upload Photo');
  });
});
