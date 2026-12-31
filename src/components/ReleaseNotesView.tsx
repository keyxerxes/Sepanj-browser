import { useMemo } from 'react';
import { Check, Plus, SlidersHorizontal } from 'lucide-react';
import type { BrowserLanguage } from '../types/browser';
import {
  type LocalizedReleaseSection,
  parseBilingualReleaseMarkdown,
  pickLocalizedReleaseSection,
} from '../utils/releaseNotes';
import { getBaseFallbackLanguage, translateExtraLanguagePhrase } from '../i18n';

interface ReleaseNotesViewProps {
  /** Either structured localized section or raw markdown (from GitHub Releases). */
  section?: LocalizedReleaseSection;
  markdown?: string;
  lang: BrowserLanguage;
  compact?: boolean;
  maxItemsPerCategory?: number;
  showLanguageToggle?: boolean;
  onChangeLang?: (next: 'fa' | 'en') => void;
}

export function ReleaseNotesView({
  section: directSection,
  markdown,
  lang,
  compact = false,
  maxItemsPerCategory,
  showLanguageToggle = false,
  onChangeLang,
}: ReleaseNotesViewProps) {
  const resolved = useMemo(() => {
    if (directSection) {
      return {
        section: directSection,
        effectiveLang: lang,
        hasBoth: false,
        isFallback: false,
      };
    }
    const parsed = parseBilingualReleaseMarkdown(markdown || '');
    const picked = pickLocalizedReleaseSection(parsed, lang);
    return {
      section: picked.section,
      effectiveLang: picked.effectiveLang,
      hasBoth: parsed.hasFa && parsed.hasEn,
      isFallback: picked.isFallback,
    };
  }, [directSection, markdown, lang]);

  const { section, effectiveLang, hasBoth, isFallback } = resolved;
  const isEn = getBaseFallbackLanguage(effectiveLang) === 'en';
  const dir = isEn ? 'ltr' : 'rtl';
  const tr = (fa: string, en: string) => translateExtraLanguagePhrase(effectiveLang, fa, en);

  const sliceList = (items: string[]) =>
    maxItemsPerCategory && items.length > maxItemsPerCategory
      ? items.slice(0, maxItemsPerCategory)
      : items;

  const groupCandidates: Array<{
    key: 'features' | 'improvements' | 'fixes';
    label: string;
    items: string[];
    icon: typeof Plus;
    iconClass: string;
  }> = [
    {
      key: 'features',
      label: tr('ویژگی‌های جدید', 'New Features'),
      items: sliceList(section.features),
      icon: Plus,
      iconClass: 'text-indigo-600 dark:text-indigo-400',
    },
    {
      key: 'improvements',
      label: tr('بهبودها', 'Improvements'),
      items: sliceList(section.improvements),
      icon: SlidersHorizontal,
      iconClass: 'text-sky-600 dark:text-sky-400',
    },
    {
      key: 'fixes',
      label: tr('رفع اشکال‌ها', 'Bug Fixes'),
      items: sliceList(section.fixes),
      icon: Check,
      iconClass: 'text-emerald-600 dark:text-emerald-400',
    },
  ];
  const groups = groupCandidates.filter((g) => g.items.length > 0);

  const hasContent = Boolean(section.title || section.summary || groups.length > 0);
  if (!hasContent) return null;

  return (
    <div dir={dir} className={compact ? 'space-y-2.5' : 'space-y-5'}>
      {(showLanguageToggle && hasBoth && onChangeLang) || section.title || section.summary ? (
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              {section.title && (
                <div
                  className={
                    compact
                      ? 'text-xs font-semibold text-slate-900 dark:text-slate-100'
                      : 'text-sm font-semibold text-slate-900 dark:text-slate-100'
                  }
                >
                  {section.title}
                </div>
              )}
              {isFallback && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {getBaseFallbackLanguage(lang) === 'fa'
                    ? tr('یادداشت این نسخه فقط به زبان انگلیسی منتشر شده است.', 'This release note is currently available in English only.')
                    : tr('یادداشت این نسخه فعلاً فقط به فارسی موجود است.', 'These release notes are currently available in Persian only.')}
                </div>
              )}
            </div>

            {showLanguageToggle && hasBoth && onChangeLang && (
              <div
                role="group"
                aria-label={tr('زبان یادداشت تغییرات', 'Release notes language')}
                className="inline-flex shrink-0 items-center rounded-lg bg-slate-100 dark:bg-slate-800/90 p-0.5 text-[11px] font-medium"
              >
                <button
                  type="button"
                  onClick={() => onChangeLang('fa')}
                  className={`rounded-md px-2 py-1 whitespace-nowrap shrink-0 transition-colors ${
                    lang === 'fa'
                      ? 'bg-white dark:bg-[#181B22] text-slate-900 dark:text-slate-100 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  فارسی
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLang('en')}
                  className={`rounded-md px-2 py-1 whitespace-nowrap shrink-0 transition-colors ${
                    lang === 'en'
                      ? 'bg-white dark:bg-[#181B22] text-slate-900 dark:text-slate-100 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  English
                </button>
              </div>
            )}
          </div>

          {section.summary && (
            <p
              className={
                compact
                  ? 'text-[11.5px] leading-relaxed text-slate-600 dark:text-slate-300'
                  : 'text-sm leading-relaxed text-slate-600 dark:text-slate-300 max-w-2xl'
              }
            >
              {section.summary}
            </p>
          )}
        </div>
      ) : null}

      {groups.length > 0 && (
        <div className={compact ? 'space-y-2.5' : 'grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6'}>
          {groups.map((group) => {
            const Icon = group.icon;
            return (
              <section
                key={group.key}
                className={
                  compact
                    ? 'space-y-1.5'
                    : group.key === 'features'
                      ? 'space-y-2.5 md:col-span-2'
                      : 'space-y-2.5'
                }
              >
                <h4
                  className={`flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100 ${
                    compact ? 'text-[11.5px]' : 'text-[13px]'
                  }`}
                >
                  <Icon className={`${compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} shrink-0 ${group.iconClass}`} />
                  <span>{group.label}</span>
                  <span className="text-slate-400 dark:text-slate-500 font-normal font-mono-code text-[11px]">
                    · {group.items.length}
                  </span>
                </h4>
                <ul className={compact ? 'space-y-1' : 'space-y-2'}>
                  {group.items.map((item, idx) => (
                    <li
                      key={`${group.key}-${idx}`}
                      className={`flex items-start gap-2.5 text-slate-700 dark:text-slate-300 ${
                        compact ? 'text-[11.5px] leading-relaxed' : 'text-[13.5px] leading-7'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`shrink-0 rounded-full bg-slate-300 dark:bg-slate-600 ${
                          compact ? 'mt-2 h-1 w-1' : 'mt-3 h-1.5 w-1.5'
                        }`}
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
