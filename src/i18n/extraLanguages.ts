import type {
  BrowserLanguage,
  CoreBrowserLanguage,
  ExtendedBrowserLanguage,
} from '../types/browser';
import { SOURCE_PAIRS, TEMPLATE_RULES, type TemplateRule } from './packs/sourceManifest';
import { PRS_PACK } from './packs/prs';
import { TG_PACK } from './packs/tg';
import { PL_PACK } from './packs/pl';
import { RU_PACK } from './packs/ru';
import { DE_PACK } from './packs/de';
import { AZ_IR_PACK } from './packs/azIR';
import { CKB_PACK } from './packs/ckb';
import { LRC_PACK } from './packs/lrc';
import { BAL_PACK } from './packs/bal';
import { GLK_PACK } from './packs/glk';

export type ExtraLanguageGroup = 'international' | 'regional';

export interface LanguageMetadata {
  code: BrowserLanguage;
  nativeName: string;
  faLabel: string;
  enLabel: string;
  dir: 'rtl' | 'ltr';
  locale: string;
  group: 'core' | ExtraLanguageGroup;
  baseFallback: CoreBrowserLanguage;
  windowTitle: string;
}

export const CORE_LANGUAGES: readonly LanguageMetadata[] = [
  {
    code: 'fa',
    nativeName: 'فارسی',
    faLabel: 'فارسی',
    enLabel: 'Persian',
    dir: 'rtl',
    locale: 'fa-IR',
    group: 'core',
    baseFallback: 'fa',
    windowTitle: 'مرورگر سپنج — Sepanj Browser',
  },
  {
    code: 'en',
    nativeName: 'English',
    faLabel: 'انگلیسی',
    enLabel: 'English',
    dir: 'ltr',
    locale: 'en-US',
    group: 'core',
    baseFallback: 'en',
    windowTitle: 'Sepanj Browser',
  },
] as const;

export const EXTENDED_LANGUAGES: readonly LanguageMetadata[] = [
  {
    code: 'prs',
    nativeName: 'دری',
    faLabel: 'دری (افغانستان)',
    enLabel: 'Dari',
    dir: 'rtl',
    locale: 'fa-AF',
    group: 'regional',
    baseFallback: 'fa',
    windowTitle: 'مرورگر سپنج — Sepanj Browser',
  },
  {
    code: 'tg',
    nativeName: 'Тоҷикӣ',
    faLabel: 'تاجیکی',
    enLabel: 'Tajik',
    dir: 'ltr',
    locale: 'tg-TJ',
    group: 'international',
    baseFallback: 'en',
    windowTitle: 'Браузери Сепанҷ — Sepanj Browser',
  },
  {
    code: 'pl',
    nativeName: 'Polski',
    faLabel: 'لهستانی',
    enLabel: 'Polish',
    dir: 'ltr',
    locale: 'pl-PL',
    group: 'international',
    baseFallback: 'en',
    windowTitle: 'Przeglądarka Sepanj — Sepanj Browser',
  },
  {
    code: 'ru',
    nativeName: 'Русский',
    faLabel: 'روسی',
    enLabel: 'Russian',
    dir: 'ltr',
    locale: 'ru-RU',
    group: 'international',
    baseFallback: 'en',
    windowTitle: 'Браузер Сепандж — Sepanj Browser',
  },
  {
    code: 'de',
    nativeName: 'Deutsch',
    faLabel: 'آلمانی',
    enLabel: 'German',
    dir: 'ltr',
    locale: 'de-DE',
    group: 'international',
    baseFallback: 'en',
    windowTitle: 'Sepanj-Browser',
  },
  {
    code: 'az-IR',
    nativeName: 'آذربایجان تورکجه‌سی',
    faLabel: 'آذری ایرانی',
    enLabel: 'Azerbaijani (Iran)',
    dir: 'rtl',
    locale: 'az-IR',
    group: 'regional',
    baseFallback: 'fa',
    windowTitle: 'سپنج مرورگری — Sepanj Browser',
  },
  {
    code: 'ckb',
    nativeName: 'کوردیی سۆرانی',
    faLabel: 'کردی سورانی',
    enLabel: 'Kurdish (Sorani)',
    dir: 'rtl',
    locale: 'ckb-IQ',
    group: 'regional',
    baseFallback: 'fa',
    windowTitle: 'وێبگەڕی سپەنج — Sepanj Browser',
  },
  {
    code: 'lrc',
    nativeName: 'لُری',
    faLabel: 'لری',
    enLabel: 'Luri',
    dir: 'rtl',
    locale: 'lrc-IR',
    group: 'regional',
    baseFallback: 'fa',
    windowTitle: 'مرورگر سپنج — Sepanj Browser',
  },
  {
    code: 'bal',
    nativeName: 'بلوچی',
    faLabel: 'بلوچی',
    enLabel: 'Balochi',
    dir: 'rtl',
    locale: 'bal-IR',
    group: 'regional',
    baseFallback: 'fa',
    windowTitle: 'سپنج براؤزر — Sepanj Browser',
  },
  {
    code: 'glk',
    nativeName: 'گیلکی',
    faLabel: 'گیلکی',
    enLabel: 'Gilaki',
    dir: 'rtl',
    locale: 'glk-IR',
    group: 'regional',
    baseFallback: 'fa',
    windowTitle: 'سپنج مرورگر — Sepanj Browser',
  },
] as const;

export const ALL_LANGUAGES: readonly LanguageMetadata[] = [
  ...CORE_LANGUAGES,
  ...EXTENDED_LANGUAGES,
];

const LANGUAGE_META_MAP = new Map<string, LanguageMetadata>(
  ALL_LANGUAGES.map((meta) => [meta.code, meta])
);

export const EXTENDED_LANGUAGE_CODES: readonly ExtendedBrowserLanguage[] = EXTENDED_LANGUAGES.map(
  (m) => m.code as ExtendedBrowserLanguage
);

export const ALL_LANGUAGE_CODES: readonly BrowserLanguage[] = ALL_LANGUAGES.map((m) => m.code);

export function isExtendedLanguage(value: unknown): value is ExtendedBrowserLanguage {
  return typeof value === 'string' && EXTENDED_LANGUAGE_CODES.includes(value as ExtendedBrowserLanguage);
}

export function isSupportedBrowserLanguage(value: unknown): value is BrowserLanguage {
  return typeof value === 'string' && LANGUAGE_META_MAP.has(value);
}

export function normalizeBrowserLanguage(
  value: unknown,
  allowExtended = true
): BrowserLanguage {
  if (value === 'en') return 'en';
  if (value === 'fa') return 'fa';
  if (isExtendedLanguage(value)) {
    return allowExtended ? value : LANGUAGE_META_MAP.get(value)!.baseFallback;
  }
  return 'fa';
}

export function getLanguageMeta(lang: BrowserLanguage): LanguageMetadata {
  return LANGUAGE_META_MAP.get(lang) || CORE_LANGUAGES[0];
}

export function getBaseFallbackLanguage(lang: BrowserLanguage): CoreBrowserLanguage {
  return getLanguageMeta(lang).baseFallback;
}

export interface LanguagePackData {
  readonly staticValues: readonly string[];
  readonly templateValues: Readonly<Record<string, string>>;
}

export const LANGUAGE_PACKS: Record<ExtendedBrowserLanguage, LanguagePackData> = {
  prs: PRS_PACK,
  tg: TG_PACK,
  pl: PL_PACK,
  ru: RU_PACK,
  de: DE_PACK,
  'az-IR': AZ_IR_PACK,
  ckb: CKB_PACK,
  lrc: LRC_PACK,
  bal: BAL_PACK,
  glk: GLK_PACK,
};

interface CompiledLanguagePack {
  readonly baseFallback: CoreBrowserLanguage;
  readonly pairMap: ReadonlyMap<string, string>;
  readonly phraseDict: Readonly<Record<string, string>>;
  readonly templateValues: Readonly<Record<string, string>>;
}

function buildCompiledPack(lang: ExtendedBrowserLanguage, pack: LanguagePackData): CompiledLanguagePack {
  const meta = getLanguageMeta(lang);
  const pairMap = new Map<string, string>();
  const phraseDict: Record<string, string> = {};

  // Populate exact (fa, en) pair lookup first so shared homographs resolve unambiguously.
  const count = Math.min(SOURCE_PAIRS.length, pack.staticValues.length);
  for (let i = 0; i < count; i += 1) {
    const [fa, en] = SOURCE_PAIRS[i];
    const translated = pack.staticValues[i];
    if (!translated) continue;
    const pairKey = `${fa}\0${en}`;
    if (!pairMap.has(pairKey)) {
      pairMap.set(pairKey, translated);
    }
  }

  // Build single-key phrase map giving priority to the pack's primary direction (`en` vs `fa`),
  // while still indexing secondary keys so recursive template args & single-key callers succeed.
  const addSecondary = (i: number) => {
    const [fa, en] = SOURCE_PAIRS[i];
    const translated = pack.staticValues[i];
    if (!translated) return;
    const secondary = meta.baseFallback === 'en' ? fa : en;
    if (secondary && !(secondary in phraseDict)) {
      phraseDict[secondary] = translated;
    }
  };
  const addPrimary = (i: number) => {
    const [fa, en] = SOURCE_PAIRS[i];
    const translated = pack.staticValues[i];
    if (!translated) return;
    const primary = meta.baseFallback === 'en' ? en : fa;
    if (primary && !(primary in phraseDict)) {
      phraseDict[primary] = translated;
    }
  };

  for (let i = 0; i < count; i += 1) addPrimary(i);
  for (let i = 0; i < count; i += 1) addSecondary(i);

  return {
    baseFallback: meta.baseFallback,
    pairMap,
    phraseDict,
    templateValues: pack.templateValues,
  };
}

const COMPILED_PACKS: Record<ExtendedBrowserLanguage, CompiledLanguagePack> = {
  prs: buildCompiledPack('prs', PRS_PACK),
  tg: buildCompiledPack('tg', TG_PACK),
  pl: buildCompiledPack('pl', PL_PACK),
  ru: buildCompiledPack('ru', RU_PACK),
  de: buildCompiledPack('de', DE_PACK),
  'az-IR': buildCompiledPack('az-IR', AZ_IR_PACK),
  ckb: buildCompiledPack('ckb', CKB_PACK),
  lrc: buildCompiledPack('lrc', LRC_PACK),
  bal: buildCompiledPack('bal', BAL_PACK),
  glk: buildCompiledPack('glk', GLK_PACK),
};

/**
 * Full offline phrase dictionaries for all 10 opt-in languages & dialects.
 */
export const EXTRA_LANGUAGE_PHRASES: Record<ExtendedBrowserLanguage, Readonly<Record<string, string>>> = {
  prs: COMPILED_PACKS.prs.phraseDict,
  tg: COMPILED_PACKS.tg.phraseDict,
  pl: COMPILED_PACKS.pl.phraseDict,
  ru: COMPILED_PACKS.ru.phraseDict,
  de: COMPILED_PACKS.de.phraseDict,
  'az-IR': COMPILED_PACKS['az-IR'].phraseDict,
  ckb: COMPILED_PACKS.ckb.phraseDict,
  lrc: COMPILED_PACKS.lrc.phraseDict,
  bal: COMPILED_PACKS.bal.phraseDict,
  glk: COMPILED_PACKS.glk.phraseDict,
};

function ruleSpecificityScore(rule: TemplateRule): number {
  const faStatic = rule.faTpl.replace(/\{\d+\}/g, '').length;
  const enStatic = rule.enTpl.replace(/\{\d+\}/g, '').length;
  return faStatic + enStatic;
}

const ORDERED_TEMPLATE_RULES: readonly TemplateRule[] = [...TEMPLATE_RULES].sort(
  (a, b) => ruleSpecificityScore(b) - ruleSpecificityScore(a)
);

function extractCapturedArgs(match: RegExpMatchArray): string[] {
  const out: string[] = [];
  for (let i = 1; i < match.length; i += 1) {
    if (match[i] !== undefined) {
      out.push(match[i]);
    }
  }
  return out;
}

function formatTemplateWithArgs(
  lang: ExtendedBrowserLanguage,
  tpl: string,
  faArgs: readonly string[],
  enArgs: readonly string[],
  translateArgIndices: readonly number[] | undefined,
  depth: number
): string {
  return tpl.replace(/\{(\d+)\}/g, (_whole, idxStr) => {
    const idx = Number(idxStr);
    const primaryArgs = getBaseFallbackLanguage(lang) === 'en' ? enArgs : faArgs;
    const rawPrimary = primaryArgs[idx] ?? enArgs[idx] ?? faArgs[idx] ?? '';
    if (!translateArgIndices?.includes(idx) || depth >= 2) {
      return rawPrimary;
    }
    const faSub = faArgs[idx] ?? rawPrimary;
    const enSub = enArgs[idx] ?? rawPrimary;
    return translateExtraPhraseInternal(lang, faSub, enSub, depth + 1);
  });
}

function matchDynamicTemplate(
  lang: ExtendedBrowserLanguage,
  compiled: CompiledLanguagePack,
  fa: string,
  en: string,
  depth: number
): string | null {
  // Pass 1: Require BOTH faRegex and enRegex to match when both inputs are non-empty,
  // avoiding false positives on shared patterns with differing intent.
  if (fa && en && fa !== en) {
    for (const rule of ORDERED_TEMPLATE_RULES) {
      const faMatch = fa.match(rule.faRegex);
      if (!faMatch) continue;
      const enMatch = en.match(rule.enRegex);
      if (!enMatch) continue;
      const tpl = compiled.templateValues[rule.key];
      if (!tpl) continue;
      return formatTemplateWithArgs(
        lang,
        tpl,
        extractCapturedArgs(faMatch),
        extractCapturedArgs(enMatch),
        rule.translateArgs,
        depth
      );
    }
  }

  // Pass 2: Fall back to single-language regex matching in primary -> secondary order.
  for (const rule of ORDERED_TEMPLATE_RULES) {
    const primaryMatch =
      compiled.baseFallback === 'en'
        ? en.match(rule.enRegex) || fa.match(rule.faRegex)
        : fa.match(rule.faRegex) || en.match(rule.enRegex);
    if (!primaryMatch) continue;
    const tpl = compiled.templateValues[rule.key];
    if (!tpl) continue;
    const faMatch = fa.match(rule.faRegex);
    const enMatch = en.match(rule.enRegex);
    const fallbackArgs = extractCapturedArgs(primaryMatch);
    return formatTemplateWithArgs(
      lang,
      tpl,
      faMatch ? extractCapturedArgs(faMatch) : fallbackArgs,
      enMatch ? extractCapturedArgs(enMatch) : fallbackArgs,
      rule.translateArgs,
      depth
    );
  }

  return null;
}

function translateExtraPhraseInternal(
  lang: BrowserLanguage,
  fa: string,
  en: string,
  depth: number
): string {
  if (lang === 'fa') return fa;
  if (lang === 'en') return en;

  const compiled = COMPILED_PACKS[lang];
  if (!compiled) {
    return getBaseFallbackLanguage(lang) === 'en' ? en : fa;
  }

  const exact = compiled.pairMap.get(`${fa}\0${en}`);
  if (exact) return exact;

  const dict = compiled.phraseDict;
  const primary = compiled.baseFallback === 'en' ? en : fa;
  const secondary = compiled.baseFallback === 'en' ? fa : en;
  if (primary && primary in dict) return dict[primary];
  if (secondary && secondary in dict) return dict[secondary];

  if (depth < 2) {
    const tplMatched = matchDynamicTemplate(lang, compiled, fa, en, depth);
    if (tplMatched) return tplMatched;
  }

  return compiled.baseFallback === 'en' ? en : fa;
}

export function translateExtraLanguagePhrase(
  lang: BrowserLanguage,
  fa: string,
  en: string
): string {
  return translateExtraPhraseInternal(lang, fa, en, 0);
}
