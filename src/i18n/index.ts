import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react';
import type { BrowserLanguage } from '../types/browser';

let currentBrowserLanguage: BrowserLanguage = 'fa';

export function getBrowserLanguage(): BrowserLanguage {
  return currentBrowserLanguage;
}

export function setGlobalBrowserLanguage(lang: BrowserLanguage): void {
  currentBrowserLanguage = lang === 'en' ? 'en' : 'fa';
}

export function getDirectionForLanguage(lang: BrowserLanguage): 'rtl' | 'ltr' {
  return lang === 'en' ? 'ltr' : 'rtl';
}

export function getLocaleForLanguage(lang: BrowserLanguage): 'fa-IR' | 'en-US' {
  return lang === 'en' ? 'en-US' : 'fa-IR';
}

export function localizePair(
  fa: string,
  en: string,
  lang: BrowserLanguage = currentBrowserLanguage
): string {
  return lang === 'en' ? en : fa;
}

export function syncDocumentLanguage(lang: BrowserLanguage): void {
  if (typeof document === 'undefined') return;
  const dir = getDirectionForLanguage(lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = dir;
  document.title = lang === 'en' ? 'Sepanj Browser' : 'مرورگر سپنج — Sepanj Browser';
}

export interface I18nContextValue {
  language: BrowserLanguage;
  isEn: boolean;
  dir: 'rtl' | 'ltr';
  locale: 'fa-IR' | 'en-US';
  tr: (fa: string, en: string) => string;
  setLanguage: (lang: BrowserLanguage) => void;
  toggleLanguage: () => void;
}

const defaultContextValue: I18nContextValue = {
  language: 'fa',
  isEn: false,
  dir: 'rtl',
  locale: 'fa-IR',
  tr: (fa) => fa,
  setLanguage: () => {},
  toggleLanguage: () => {},
};

const LanguageContext = createContext<I18nContextValue>(defaultContextValue);

interface LanguageProviderProps {
  language: BrowserLanguage;
  onChangeLanguage: (lang: BrowserLanguage) => void;
  children: ReactNode;
}

export function LanguageProvider({
  language,
  onChangeLanguage,
  children,
}: LanguageProviderProps) {
  const safeLang: BrowserLanguage = language === 'en' ? 'en' : 'fa';
  setGlobalBrowserLanguage(safeLang);

  useEffect(() => {
    setGlobalBrowserLanguage(safeLang);
    syncDocumentLanguage(safeLang);
    try {
      const bridge = (
        window as unknown as {
          sepanjAPI?: { setLanguage?: (l: BrowserLanguage) => Promise<unknown> | void };
        }
      ).sepanjAPI;
      void bridge?.setLanguage?.(safeLang);
    } catch {
      // ignore if IPC unavailable
    }
  }, [safeLang]);

  const setLanguage = useCallback(
    (next: BrowserLanguage) => {
      const normalized: BrowserLanguage = next === 'en' ? 'en' : 'fa';
      setGlobalBrowserLanguage(normalized);
      syncDocumentLanguage(normalized);
      onChangeLanguage(normalized);
    },
    [onChangeLanguage]
  );

  const toggleLanguage = useCallback(() => {
    setLanguage(safeLang === 'en' ? 'fa' : 'en');
  }, [safeLang, setLanguage]);

  const tr = useCallback(
    (fa: string, en: string) => (safeLang === 'en' ? en : fa),
    [safeLang]
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      language: safeLang,
      isEn: safeLang === 'en',
      dir: getDirectionForLanguage(safeLang),
      locale: getLocaleForLanguage(safeLang),
      tr,
      setLanguage,
      toggleLanguage,
    }),
    [safeLang, tr, setLanguage, toggleLanguage]
  );

  return createElement(LanguageContext.Provider, { value }, children);
}

export function useI18n(): I18nContextValue {
  return useContext(LanguageContext);
}
