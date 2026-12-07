import type { ReactNode } from 'react';
import { useI18n } from '../../shared/hooks/useI18n';

export const invoiceStatusUrdu: Readonly<Record<string, string>> = {
  all: 'تمام',
  completed: 'مکمل',
  credit: 'ادھار',
  returned: 'واپس شدہ',
  void: 'منسوخ',
  pending: 'زیرِ التوا',
  draft: 'مسودہ',
  held: 'روکی گئی',
};

export const paymentMethodUrdu: Readonly<Record<string, string>> = {
  cash: 'نقد',
  card: 'کارڈ',
  bank: 'بینک منتقلی',
  wallet: 'موبائل والیٹ',
  credit: 'ادھار',
  split: 'تقسیم شدہ ادائیگی',
  mixed: 'ملی جلی ادائیگی',
};

/** Keep the font on translated copy, never on a POS layout container. */
export function usePosLocale() {
  const { language, t } = useI18n();
  const ur = language === 'ur';
  return {
    t,
    ur,
    dir: ur ? 'rtl' as const : 'ltr' as const,
    copy: (en: string, urdu: string) => ur ? urdu : en,
    label: (en: ReactNode, urdu: ReactNode) => ur
      ? <span lang="ur" className="font-urdu leading-relaxed tracking-normal">{urdu}</span>
      : en,
  };
}

/** Technical values keep their original spelling and order in both languages. */
export function PosValue({ children }: { children: ReactNode }) {
  return <bdi dir="ltr" className="font-mono">{children}</bdi>;
}
