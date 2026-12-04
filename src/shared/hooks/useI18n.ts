// src/shared/hooks/useI18n.ts — Hook for translated strings
import { useUiStore } from '../stores/uiStore';
import { dictionaries, type I18nDictionary, type SupportedLanguage } from '../i18n';

export function useI18n() {
  const language = useUiStore((s) => s.language);
  const dict = dictionaries[language];

  const t = (key: keyof I18nDictionary): string =>
    dict?.[key] ?? dictionaries.en[key] ?? String(key);

  return { t, language, isRtl: language === 'ur' };
}
