import type { ReactNode } from 'react';
import { useI18n } from '../../shared/hooks/useI18n';

export function useStockLocale() {
  const { isRtl: ur } = useI18n();
  return {
    ur,
    dir: ur ? 'rtl' as const : 'ltr' as const,
    copy: (en: string, urdu: string) => ur ? urdu : en,
    label: (en: ReactNode, urdu: ReactNode) => ur
      ? <span lang="ur" className="font-urdu">{urdu}</span>
      : en,
    // Isolate embedded values in plain text (toasts, confirmations, native controls).
    isolate: (value: string | number | undefined) => ur ? `\u2068${value ?? ''}\u2069` : value,
    error: (details: string | undefined, en: string, urdu: string) => ur ? urdu : details || en,
  };
}

export function StockValue({ children }: { children: ReactNode }) {
  return <bdi dir="ltr" className="font-mono">{children}</bdi>;
}
