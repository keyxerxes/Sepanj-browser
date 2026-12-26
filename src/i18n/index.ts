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
import {
  ALL_LANGUAGES,
  ALL_LANGUAGE_CODES,
  CORE_LANGUAGES,
  EXTENDED_LANGUAGES,
  EXTENDED_LANGUAGE_CODES,
  getBaseFallbackLanguage,
  getLanguageMeta,
  isExtendedLanguage,
  isSupportedBrowserLanguage,
  normalizeBrowserLanguage,
  translateExtraLanguagePhrase,
  type ExtraLanguageGroup,
  type LanguageMetadata,
} from './extraLanguages';

export {
  ALL_LANGUAGES,
  ALL_LANGUAGE_CODES,
  CORE_LANGUAGES,
  EXTENDED_LANGUAGES,
  EXTENDED_LANGUAGE_CODES,
  getBaseFallbackLanguage,
  getLanguageMeta,
  isExtendedLanguage,
  isSupportedBrowserLanguage,
  normalizeBrowserLanguage,
  translateExtraLanguagePhrase,
  type ExtraLanguageGroup,
  type LanguageMetadata,
};

let currentBrowserLanguage: BrowserLanguage = 'fa';

export function getBrowserLanguage(): BrowserLanguage {
  return currentBrowserLanguage;
}

export function setGlobalBrowserLanguage(lang: BrowserLanguage): void {
  currentBrowserLanguage = normalizeBrowserLanguage(lang, true);
}

export function getDirectionForLanguage(lang: BrowserLanguage): 'rtl' | 'ltr' {
  return getLanguageMeta(lang).dir;
}

export function getLocaleForLanguage(lang: BrowserLanguage): string {
  return getLanguageMeta(lang).locale;
}

export function localizePair(
  fa: string,
  en: string,
  lang: BrowserLanguage = currentBrowserLanguage
): string {
  return translateExtraLanguagePhrase(lang, fa, en);
}

export function syncDocumentLanguage(lang: BrowserLanguage): void {
  if (typeof document === 'undefined') return;
  const meta = getLanguageMeta(lang);
  document.documentElement.lang = meta.code;
  document.documentElement.dir = meta.dir;
  document.title = meta.windowTitle;
}

export interface I18nContextValue {
  language: BrowserLanguage;
  /** True when the active language falls back to English/LTR base strings (en, tg, pl, ru, de). */
  isEn: boolean;
  dir: 'rtl' | 'ltr';
  locale: string;
  additionalLanguagesEnabled: boolean;
  tr: (fa: string, en: string) => string;
  setLanguage: (lang: BrowserLanguage) => void;
  setAdditionalLanguagesEnabled: (enabled: boolean) => void;
  /** Always switches strictly between Persian ('fa') and English ('en'). */
  toggleLanguage: () => void;
}

const defaultContextValue: I18nContextValue = {
  language: 'fa',
  isEn: false,
  dir: 'rtl',
  locale: 'fa-IR',
  additionalLanguagesEnabled: false,
  tr: (fa) => fa,
  setLanguage: () => {},
  setAdditionalLanguagesEnabled: () => {},
  toggleLanguage: () => {},
};

const LanguageContext = createContext<I18nContextValue>(defaultContextValue);

interface LanguageProviderProps {
  language: BrowserLanguage;
  additionalLanguagesEnabled?: boolean;
  onChangeLanguage: (lang: BrowserLanguage) => void;
  onChangeAdditionalLanguagesEnabled?: (enabled: boolean) => void;
  children: ReactNode;
}

export function LanguageProvider({
  language,
  additionalLanguagesEnabled = false,
  onChangeLanguage,
  onChangeAdditionalLanguagesEnabled,
  children,
}: LanguageProviderProps) {
  const safeLang: BrowserLanguage = normalizeBrowserLanguage(language, additionalLanguagesEnabled);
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
      const normalized = normalizeBrowserLanguage(next, additionalLanguagesEnabled);
      setGlobalBrowserLanguage(normalized);
      syncDocumentLanguage(normalized);
      onChangeLanguage(normalized);
    },
    [additionalLanguagesEnabled, onChangeLanguage]
  );

  const setAdditionalLanguagesEnabled = useCallback(
    (enabled: boolean) => {
      onChangeAdditionalLanguagesEnabled?.(enabled);
      if (!enabled && isExtendedLanguage(safeLang)) {
        const fallback = getBaseFallbackLanguage(safeLang);
        setGlobalBrowserLanguage(fallback);
        syncDocumentLanguage(fallback);
        onChangeLanguage(fallback);
      }
    },
    [onChangeAdditionalLanguagesEnabled, onChangeLanguage, safeLang]
  );

  // Quick toggle intentionally stays strictly between Persian ('fa') and English ('en').
  const toggleLanguage = useCallback(() => {
    const base = getBaseFallbackLanguage(safeLang);
    setLanguage(base === 'en' ? 'fa' : 'en');
  }, [safeLang, setLanguage]);

  const tr = useCallback(
    (fa: string, en: string) => translateExtraLanguagePhrase(safeLang, fa, en),
    [safeLang]
  );

  const isEn = getBaseFallbackLanguage(safeLang) === 'en';

  const value = useMemo<I18nContextValue>(
    () => ({
      language: safeLang,
      isEn,
      dir: getDirectionForLanguage(safeLang),
      locale: getLocaleForLanguage(safeLang),
      additionalLanguagesEnabled,
      tr,
      setLanguage,
      setAdditionalLanguagesEnabled,
      toggleLanguage,
    }),
    [
      additionalLanguagesEnabled,
      isEn,
      safeLang,
      setAdditionalLanguagesEnabled,
      setLanguage,
      toggleLanguage,
      tr,
    ]
  );

  return createElement(LanguageContext.Provider, { value }, children);
}

export function useI18n(): I18nContextValue {
  return useContext(LanguageContext);
}
