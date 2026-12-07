import type { ReactNode } from 'react';
import { useI18n } from '../../shared/hooks/useI18n';

/** Ledger UI copy only: stored values and API payloads must stay untouched. */
export function useLedgerLocale() {
  const ur = useI18n().language === 'ur';
  return {
    ur,
    dir: ur ? 'rtl' as const : 'ltr' as const,
    copy: (english: string, urdu: string) => ur ? urdu : english,
    label: (english: ReactNode, urdu: ReactNode) => ur
      ? <span lang="ur" className="font-urdu leading-relaxed tracking-normal">{urdu}</span>
      : english,
    // KpiCard takes string titles and renders the currency in a separate span.
    // Scope typography and direction overrides to those rows, not the whole card.
    kpiClass: ur
      ? '[&_.uppercase]:font-urdu [&_.uppercase]:leading-relaxed [&_.uppercase]:tracking-normal [&_.uppercase]:whitespace-normal [&_.items-baseline]:[direction:ltr] [&_.items-baseline]:justify-end'
      : undefined,
  };
}

export function LedgerValue({ children }: { children: ReactNode }) {
  return <bdi dir="ltr" className="font-mono">{children}</bdi>;
}
