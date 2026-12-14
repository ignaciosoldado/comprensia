import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { LocaleCode } from '../../shared/types';
import {
  getDictionary,
  getLocaleMeta,
  SUPPORTED_LOCALES,
  type LocaleMeta,
  type TranslationDict,
} from './locales';

interface I18nContextValue {
  locale: LocaleCode;
  meta: LocaleMeta;
  t: TranslationDict;
  setLocale: (code: LocaleCode) => void;
  formatNumber: (n: number, options?: Intl.NumberFormatOptions) => string;
  formatCurrency: (n: number) => string;
  formatDate: (date: string | Date) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

const STORAGE_KEY = 'comprensia_locale_v1';

function detectInitialLocale(): LocaleCode {
  if (typeof window === 'undefined') return 'es';
  const saved = window.localStorage.getItem(STORAGE_KEY) as LocaleCode | null;
  if (saved && SUPPORTED_LOCALES.some((l) => l.code === saved)) {
    return saved;
  }
  return 'es';
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<LocaleCode>(detectInitialLocale);

  const setLocale = (code: LocaleCode) => {
    setLocaleState(code);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, code);
    }
  };

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo<I18nContextValue>(() => {
    const meta = getLocaleMeta(locale);
    const t = getDictionary(locale);
    return {
      locale,
      meta,
      t,
      setLocale,
      formatNumber: (n, options) => new Intl.NumberFormat(locale, options).format(n),
      formatCurrency: (n) =>
        new Intl.NumberFormat(locale, {
          style: 'currency',
          currency: 'EUR',
          maximumFractionDigits: 2,
        }).format(n),
      formatDate: (d) =>
        new Intl.DateTimeFormat(locale, {
          dateStyle: 'medium',
        }).format(typeof d === 'string' ? new Date(d) : d),
    };
  }, [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}
