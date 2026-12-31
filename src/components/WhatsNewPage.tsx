import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Download,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import type { AppUpdateState, BrowserLanguage } from '../types/browser';
import {
  type ReleaseNoteEntry,
  compareReleaseSemver,
  countEntryChanges,
  countSectionChanges,
  getReleasesSince,
  getSortedReleases,
  normalizeReleaseVersion,
  parseBilingualReleaseMarkdown,
  pickLocalizedReleaseSection,
} from '../utils/releaseNotes';
import { ReleaseNotesView } from './ReleaseNotesView';
import {
  getBaseFallbackLanguage,
  getLocaleForLanguage,
  translateExtraLanguagePhrase,
  useI18n,
} from '../i18n';

interface WhatsNewPageProps {
  currentVersion: string;
  fromVersion?: string | null;
  updateState?: AppUpdateState;
  onGoHome: () => void;
  onOpenReleasePage?: (url?: string) => void;
  onDownloadUpdate?: () => void;
  onInstallUpdate?: () => void;
}

type ViewScope = 'since' | 'latest' | 'all';

function entryToSection(entry: ReleaseNoteEntry, lang: BrowserLanguage) {
  const trItem = (idx: number, faList: string[], enList: string[]) => {
    const fa = faList[idx] ?? enList[idx] ?? '';
    const en = enList[idx] ?? faList[idx] ?? '';
    return translateExtraLanguagePhrase(lang, fa, en);
  };
  const baseLang = getBaseFallbackLanguage(lang);
  const featLen = Math.max(entry.features.fa.length, entry.features.en.length);
  const impLen = Math.max(entry.improvements.fa.length, entry.improvements.en.length);
  const fixLen = Math.max(entry.fixes.fa.length, entry.fixes.en.length);
  return {
    title: translateExtraLanguagePhrase(
      lang,
      entry.title.fa || entry.title[baseLang],
      entry.title.en || entry.title[baseLang]
    ),
    summary: translateExtraLanguagePhrase(
      lang,
      entry.summary.fa || entry.summary[baseLang],
      entry.summary.en || entry.summary[baseLang]
    ),
    features: Array.from({ length: featLen }, (_, i) =>
      trItem(i, entry.features.fa, entry.features.en)
    ).filter(Boolean),
    improvements: Array.from({ length: impLen }, (_, i) =>
      trItem(i, entry.improvements.fa, entry.improvements.en)
    ).filter(Boolean),
    fixes: Array.from({ length: fixLen }, (_, i) =>
      trItem(i, entry.fixes.fa, entry.fixes.en)
    ).filter(Boolean),
  };
}

export function WhatsNewPage({
  currentVersion,
  fromVersion = null,
  updateState,
  onGoHome,
  onOpenReleasePage,
  onDownloadUpdate,
  onInstallUpdate,
}: WhatsNewPageProps) {
  const { language: browserLang } = useI18n();
  const [pageLang, setPageLang] = useState<BrowserLanguage>(browserLang);

  // Follow browser language changes while still allowing per-page override via toggle
  useEffect(() => {
    setPageLang(browserLang);
  }, [browserLang]);

  const isEn = getBaseFallbackLanguage(pageLang) === 'en';
  const dir = isEn ? 'ltr' : 'rtl';
  const t = (fa: string, en: string) => translateExtraLanguagePhrase(pageLang, fa, en);

  const normalizedCurrent = normalizeReleaseVersion(currentVersion) || '1.4.0';
  const normalizedFrom = normalizeReleaseVersion(fromVersion);

  const allReleases = useMemo(() => getSortedReleases(), []);

  const catchUpReleases = useMemo(() => {
    if (!normalizedFrom) return [];
    if (compareReleaseSemver(normalizedCurrent, normalizedFrom) <= 0) return [];
    return getReleasesSince(normalizedFrom, normalizedCurrent, allReleases);
  }, [normalizedFrom, normalizedCurrent, allReleases]);

  const hasCatchUp = catchUpReleases.length > 1;
  const isFreshUpgrade = Boolean(
    normalizedFrom && compareReleaseSemver(normalizedCurrent, normalizedFrom) > 0
  );

  const [scope, setScope] = useState<ViewScope>(hasCatchUp ? 'since' : 'latest');

  useEffect(() => {
    setScope(hasCatchUp ? 'since' : 'latest');
  }, [hasCatchUp]);

  const latestEntry = useMemo(() => {
    const exact = allReleases.find(
      (r) => normalizeReleaseVersion(r.version) === normalizedCurrent
    );
    return exact || allReleases[0] || null;
  }, [allReleases, normalizedCurrent]);

  const visibleReleases = useMemo(() => {
    if (scope === 'all') return allReleases;
    if (scope === 'since' && catchUpReleases.length > 0) return catchUpReleases;
    return latestEntry ? [latestEntry] : [];
  }, [scope, allReleases, catchUpReleases, latestEntry]);

  const totalVisibleChanges = useMemo(
    () => visibleReleases.reduce((sum, entry) => sum + countEntryChanges(entry), 0),
    [visibleReleases]
  );

  const upcomingUpdate = useMemo(() => {
    if (
      !updateState ||
      (updateState.status !== 'available' && updateState.status !== 'downloaded') ||
      !updateState.latestVersion
    ) {
      return null;
    }
    if (compareReleaseSemver(updateState.latestVersion, normalizedCurrent) <= 0) {
      return null;
    }
    const parsed = parseBilingualReleaseMarkdown(updateState.releaseNotes);
    const picked = pickLocalizedReleaseSection(parsed, pageLang);
    return {
      version: updateState.latestVersion,
      status: updateState.status,
      isPortable: updateState.isPortable,
      downloadUrl: updateState.downloadUrl,
      markdown: updateState.releaseNotes,
      changeCount: countSectionChanges(picked.section),
    };
  }, [updateState, normalizedCurrent, pageLang]);

  const formatDate = (isoDate: string) => {
    if (!isoDate) return '';
    try {
      const parsed = new Date(`${isoDate}T00:00:00Z`);
      if (Number.isNaN(parsed.getTime())) return isoDate;
      return new Intl.DateTimeFormat(getLocaleForLanguage(pageLang), {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'UTC',
      }).format(parsed);
    } catch {
      return isoDate;
    }
  };

  const heroTitle = hasCatchUp
    ? t(
        `مرورگر سپنج از نسخه ${normalizedFrom} به ${normalizedCurrent} ارتقا یافت`,
        `Sepanj Browser updated from v${normalizedFrom} to v${normalizedCurrent}`
      )
    : isFreshUpgrade
      ? t(
          `مرورگر سپنج به نسخه ${normalizedCurrent} به‌روزرسانی شد`,
          `Sepanj Browser is now on v${normalizedCurrent}`
        )
      : t(
          `تازه‌ها و تاریخچه تغییرات مرورگر سپنج`,
          `What's New in Sepanj Browser`
        );

  const heroSubtitle = hasCatchUp
    ? t(
        `در این صفحه تمام ویژگی‌ها، بهبودها و رفع اشکال‌های ${catchUpReleases.length} نسخه اخیر که از آخرین اجرای شما منتشر شده‌اند گردآوری شده است.`,
        `Everything added, improved, and fixed across the ${catchUpReleases.length} releases since your last session, organized in one place.`
      )
    : latestEntry
      ? t(latestEntry.summary.fa, latestEntry.summary.en)
      : t(
          'مرورگر دسکتاپ امن، سبک و دوزبانه با تمرکز بر آرامش و کنترل کامل کاربر.',
          'A calm, focused desktop browser with full local control and bilingual release notes.'
        );

  const BackIcon = isEn ? ArrowLeft : ArrowRight;

  return (
    <div
      dir={dir}
      className="h-full overflow-y-auto bg-[#F8F9FB] dark:bg-[#111318] text-slate-900 dark:text-slate-100"
    >
      {/* Top Bar — 3 clean zones: Wordmark | Scope Filters | Language + Primary CTA */}
      <header className="sticky top-0 z-10 border-b border-slate-200/80 dark:border-slate-800/90 bg-[#F8F9FB]/95 dark:bg-[#111318]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 sm:gap-8 px-6 py-3.5">
          <button
            type="button"
            onClick={onGoHome}
            className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0"
          >
            {t('مرورگر سپنج', 'Sepanj Browser')}
          </button>

          <nav
            aria-label={t('انتخاب محدوده تغییرات', 'Release scope')}
            className="hidden sm:flex items-center gap-6 text-[13px] font-medium text-slate-600 dark:text-slate-400"
          >
            {hasCatchUp && (
              <button
                type="button"
                onClick={() => setScope('since')}
                className={`whitespace-nowrap shrink-0 py-0.5 transition-colors border-b ${
                  scope === 'since'
                    ? 'border-indigo-600 dark:border-indigo-400 text-slate-900 dark:text-slate-100'
                    : 'border-transparent hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {t(`از نسخه ${normalizedFrom}`, `Since v${normalizedFrom}`)}
              </button>
            )}
            <button
              type="button"
              onClick={() => setScope('latest')}
              className={`whitespace-nowrap shrink-0 py-0.5 transition-colors border-b ${
                scope === 'latest'
                  ? 'border-indigo-600 dark:border-indigo-400 text-slate-900 dark:text-slate-100'
                  : 'border-transparent hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {t(`نسخه ${normalizedCurrent}`, `v${normalizedCurrent}`)}
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`whitespace-nowrap shrink-0 py-0.5 transition-colors border-b ${
                scope === 'all'
                  ? 'border-indigo-600 dark:border-indigo-400 text-slate-900 dark:text-slate-100'
                  : 'border-transparent hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {t('همه نسخه‌ها', 'All Releases')}
            </button>
          </nav>

          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <BackIcon className="h-3.5 w-3.5" />
            <span>{t('شروع مرور', 'Start browsing')}</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-10 sm:py-14 space-y-12">
        {/* Dominant Editorial Hero */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Unboxed Metadata Line */}
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span dir="ltr" className="font-mono-code font-medium text-slate-700 dark:text-slate-300">
                v{normalizedCurrent}
              </span>
              {latestEntry?.date && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{formatDate(latestEntry.date)}</span>
                </>
              )}
              {totalVisibleChanges > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {t(`${totalVisibleChanges} تغییر`, `${totalVisibleChanges} changes`)}
                  </span>
                </>
              )}
            </div>

            {/* Dedicated Bilingual Switcher */}
            <div
              role="group"
              aria-label={t('تغییر زبان صفحه تغییرات', 'Switch release notes language')}
              className="inline-flex items-center rounded-lg bg-slate-200/70 dark:bg-slate-800 p-0.5 text-xs font-medium"
            >
              <button
                type="button"
                onClick={() => setPageLang('fa')}
                className={`rounded-md px-3 py-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  pageLang === 'fa'
                    ? 'bg-white dark:bg-[#181B22] text-slate-900 dark:text-slate-100 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                فارسی
              </button>
              <button
                type="button"
                onClick={() => setPageLang('en')}
                className={`rounded-md px-3 py-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  pageLang === 'en'
                    ? 'bg-white dark:bg-[#181B22] text-slate-900 dark:text-slate-100 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                English
              </button>
            </div>
          </div>

          <h1
            className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-50 leading-tight max-w-3xl"
            style={{ textWrap: 'balance' }}
          >
            {heroTitle}
          </h1>

          <p className="text-[15px] leading-8 text-slate-600 dark:text-slate-300 max-w-2xl">
            {heroSubtitle}
          </p>

          {/* Mobile Scope Selector */}
          <div className="flex sm:hidden items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1 w-fit text-xs font-medium">
            {hasCatchUp && (
              <button
                type="button"
                onClick={() => setScope('since')}
                className={`rounded-md px-2.5 py-1.5 whitespace-nowrap ${
                  scope === 'since'
                    ? 'bg-white dark:bg-[#181B22] text-slate-900 dark:text-slate-100 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t(`از ${normalizedFrom}`, `Since ${normalizedFrom}`)}
              </button>
            )}
            <button
              type="button"
              onClick={() => setScope('latest')}
              className={`rounded-md px-2.5 py-1.5 whitespace-nowrap ${
                scope === 'latest'
                  ? 'bg-white dark:bg-[#181B22] text-slate-900 dark:text-slate-100 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t(`نسخه ${normalizedCurrent}`, `v${normalizedCurrent}`)}
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`rounded-md px-2.5 py-1.5 whitespace-nowrap ${
                scope === 'all'
                  ? 'bg-white dark:bg-[#181B22] text-slate-900 dark:text-slate-100 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t('همه', 'All')}
            </button>
          </div>
        </section>

        {/* Optional Upcoming Release Section (Live from GitHub Releases) */}
        {upcomingUpdate && (
          <section className="rounded-xl border border-indigo-200/80 dark:border-indigo-900/60 bg-white dark:bg-[#181B22] p-6 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                  <span>
                    {upcomingUpdate.status === 'downloaded'
                      ? t('نسخه جدید آماده نصب است', 'Update ready to install')
                      : t('به‌روزرسانی جدید موجود است', 'New update available')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span dir="ltr" className="font-mono-code">
                    v{upcomingUpdate.version}
                  </span>
                  {upcomingUpdate.changeCount > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums text-slate-500 dark:text-slate-400">
                        {t(`${upcomingUpdate.changeCount} مورد`, `${upcomingUpdate.changeCount} items`)}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {upcomingUpdate.status === 'downloaded' ? (
                  <button
                    type="button"
                    onClick={() => onInstallUpdate?.()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>{t('راه‌اندازی مجدد و نصب', 'Restart & Install')}</span>
                  </button>
                ) : upcomingUpdate.isPortable ? (
                  <button
                    type="button"
                    onClick={() => onOpenReleasePage?.(upcomingUpdate.downloadUrl)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>{t('دانلود از Releases', 'Download from Releases')}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onDownloadUpdate?.()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{t('دانلود نسخه جدید', 'Download update')}</span>
                  </button>
                )}
              </div>
            </div>

            <ReleaseNotesView
              markdown={upcomingUpdate.markdown}
              lang={pageLang}
            />
          </section>
        )}

        {/* Release Timeline (Flat Editorial Dividers — Zero Nested Card Sandwiches) */}
        <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
          {visibleReleases.map((entry, idx) => {
            const isCurrent = normalizeReleaseVersion(entry.version) === normalizedCurrent;
            const section = entryToSection(entry, pageLang);
            const changeCount = countEntryChanges(entry);
            return (
              <article key={entry.version} className="py-10 space-y-6">
                <header className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span
                      dir="ltr"
                      className="font-mono-code font-semibold text-slate-900 dark:text-slate-100 text-[13px]"
                    >
                      v{entry.version}
                    </span>
                    {isCurrent && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-indigo-600 dark:text-indigo-400">
                          {t('نسخه فعلی', 'Current release')}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{formatDate(entry.date)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {t(`${changeCount} مورد`, `${changeCount} changes`)}
                    </span>
                  </div>

                  <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-50 tracking-tight">
                    {section.title}
                  </h2>

                  {/* Avoid repeating summary prose on the primary hero release when scope is latest */}
                  {(scope !== 'latest' || idx > 0 || hasCatchUp) && section.summary && (
                    <p className="text-sm leading-7 text-slate-600 dark:text-slate-300 max-w-2xl">
                      {section.summary}
                    </p>
                  )}
                </header>

                <ReleaseNotesView
                  section={{
                    title: '',
                    summary: '',
                    features: section.features,
                    improvements: section.improvements,
                    fixes: section.fixes,
                  }}
                  lang={pageLang}
                />
              </article>
            );
          })}
        </div>

        {/* Quiet Footer */}
        <footer className="border-t border-slate-200 dark:border-slate-800 pt-6 pb-8 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span>
            {t(
              'یادداشت‌های رسمی هر نسخه هم‌زمان در GitHub Releases نیز منتشر می‌شوند.',
              'Official release notes for each version are also published on GitHub Releases.'
            )}
          </span>
          <button
            type="button"
            onClick={() =>
              onOpenReleasePage?.(
                `https://github.com/keyxerxes/sepanj-browser/releases/tag/v${normalizedCurrent}`
              )
            }
            className="inline-flex items-center gap-1.5 font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0"
          >
            <span>{t('مشاهده در GitHub Releases', 'View on GitHub Releases')}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        </footer>
      </main>
    </div>
  );
}
