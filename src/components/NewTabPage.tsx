import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Search,
  RefreshCw,
  Image as ImageIcon,
  BookOpen,
  Globe,
  Store,
  Upload,
  HelpCircle,
  Wifi,
  Film,
  MapPin,
  ArchiveRestore,
  X,
} from 'lucide-react';
import type {
  NationalSearchEngine,
  PreviousSessionSnapshot,
  RubaiPoem,
  WallpaperOption,
} from '../types/browser';
import {
  NATIONAL_QUICK_LINKS,
  NATIONAL_SEARCH_ENGINES,
  WALLPAPER_OPTIONS,
} from '../utils/browserEngine';
import { useI18n } from '../i18n';
import { getLocalizedWallpaperName } from '../i18n/dictionaries/catalog';

interface NewTabPageProps {
  wallpaperId: string;
  customWallpaperUrl: string;
  onSelectWallpaper: (id: string) => void;
  onSetCustomWallpaper: (url: string) => void;
  onNavigate: (input: string) => void;
  safeSearch: boolean;
  nationalInternetMode?: boolean;
  nationalSearchEngine?: NationalSearchEngine;
  onOpenHelp?: () => void;
  onOpenStore?: () => void;
  previousSession?: PreviousSessionSnapshot | null;
  onRestorePreviousSession?: () => void;
  onDismissPreviousSession?: () => void;
  onOpenSessionsDrawer?: () => void;
}

const INITIAL_FALLBACK_RUBAI: RubaiPoem = {
  id: 'khayyam-initial',
  title: 'رباعیات حکیم عمر خیام',
  poet: 'حکیم عمر خیام',
  couplets: [
    ['اسرار ازل را نه تو دانی و نه من', 'وین حرف معما نه تو خوانی و نه من'],
    ['هست از پس پرده گفتگوی من و تو', 'چون پرده برافتد نه تو مانی و نه من'],
  ],
  source: 'offline',
};

const QUICK_LINKS = [
  { labelFa: 'گوگل', labelEn: 'Google', url: 'https://www.google.com', icon: Search },
  { labelFa: 'ویکی‌پدیا فارسی', labelEn: 'Wikipedia (FA)', url: 'https://fa.wikipedia.org', icon: BookOpen },
  { labelFa: 'گنجور خیام', labelEn: 'Ganjoor Khayyam', url: 'https://ganjoor.net/khayyam', icon: Globe },
];

export function NewTabPage({
  wallpaperId,
  customWallpaperUrl,
  onSelectWallpaper,
  onSetCustomWallpaper,
  onNavigate,
  safeSearch,
  nationalInternetMode = false,
  nationalSearchEngine = 'zarebin',
  onOpenHelp,
  onOpenStore,
  previousSession = null,
  onRestorePreviousSession,
  onDismissPreviousSession,
  onOpenSessionsDrawer,
}: NewTabPageProps) {
  const { language, isEn, dir, locale, tr } = useI18n();
  const [query, setQuery] = useState('');
  const [rubai, setRubai] = useState<RubaiPoem>(INITIAL_FALLBACK_RUBAI);
  const [loadingPoem, setLoadingPoem] = useState(false);
  const [wallpaperMenuOpen, setWallpaperMenuOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const wallpaperMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const tick = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(tick);
  }, []);

  useEffect(() => {
    if (!wallpaperMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (wallpaperMenuRef.current && !wallpaperMenuRef.current.contains(e.target as Node)) {
        setWallpaperMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setWallpaperMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [wallpaperMenuOpen]);

  const fetchNextRubai = useCallback(async () => {
    setLoadingPoem(true);
    try {
      const electronBridge = (
        window as unknown as {
          sepanjAPI?: { getRandomRubai?: () => Promise<RubaiPoem> };
        }
      ).sepanjAPI;

      if (electronBridge?.getRandomRubai) {
        const poem = await electronBridge.getRandomRubai();
        if (poem?.couplets?.length === 2) {
          setRubai(poem);
          return;
        }
      }

      const res = await fetch(
        nationalInternetMode ? '/api/ganjoor/random?national=1' : '/api/ganjoor/random'
      );
      if (res.ok) {
        const poem = (await res.json()) as RubaiPoem;
        if (poem?.couplets?.length === 2) {
          setRubai(poem);
        }
      }
    } catch {
      // Keep current poem gracefully
    } finally {
      setLoadingPoem(false);
    }
  }, [nationalInternetMode]);

  useEffect(() => {
    fetchNextRubai();
  }, [fetchNextRubai]);

  const activeNationalEngineMeta =
    NATIONAL_SEARCH_ENGINES.find((e) => e.id === nationalSearchEngine) || NATIONAL_SEARCH_ENGINES[0];

  const activeWallpaper: WallpaperOption =
    WALLPAPER_OPTIONS.find((w) => w.id === wallpaperId) || WALLPAPER_OPTIONS[0];
  const resolvedBgUrl =
    wallpaperId === 'custom' && customWallpaperUrl ? customWallpaperUrl : activeWallpaper.url;

  const isDarkPhoto = activeWallpaper.tone === 'dark' || wallpaperId === 'custom';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    onNavigate(query.trim());
    setQuery('');
  };

  const handleUploadWallpaper = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        const maxDim = 1920;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressed = canvas.toDataURL('image/jpeg', 0.82);
          onSetCustomWallpaper(compressed);
        } else {
          onSetCustomWallpaper(reader.result as string);
        }
        onSelectWallpaper('custom');
        setWallpaperMenuOpen(false);
      };
      img.onerror = () => {
        onSetCustomWallpaper(reader.result as string);
        onSelectWallpaper('custom');
        setWallpaperMenuOpen(false);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const timeFormatted = now.toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
  });
  const dateFormatted = now.toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <div
      dir={dir}
      className={`relative flex h-full w-full flex-col items-center justify-between sm:justify-center overflow-y-auto px-4 py-5 sm:px-6 sm:py-10 ${
        resolvedBgUrl ? '' : activeWallpaper.previewClass || ''
      }`}
    >
      {/* Background Image & Contrast Scrim */}
      {resolvedBgUrl && (
        <>
          <img
            src={resolvedBgUrl}
            alt={tr('تصویر پس‌زمینه صفحه اصلی', 'Home page wallpaper')}
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover select-none"
          />
          <div
            className={`pointer-events-none absolute inset-0 ${
              isDarkPhoto
                ? 'bg-gradient-to-b from-slate-950/45 via-slate-950/35 to-slate-950/75'
                : 'bg-gradient-to-b from-white/55 via-white/40 to-white/75 dark:from-slate-950/70 dark:via-slate-950/60 dark:to-slate-950/85'
            }`}
          />
        </>
      )}

      {/* Top-Right Wallpaper Picker Trigger */}
      <div ref={wallpaperMenuRef} className="absolute top-3 right-3 sm:top-4 sm:right-5 z-20">
        <button
          type="button"
          onClick={() => setWallpaperMenuOpen((v) => !v)}
          aria-expanded={wallpaperMenuOpen}
          className="flex items-center gap-1.5 sm:gap-2 rounded-xl bg-white/85 dark:bg-[#181B22]/85 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-[#1F2430] hover:scale-[1.03] hover:shadow-sm transition-all duration-200 whitespace-nowrap shadow-xs"
        >
          <ImageIcon className="h-3.5 w-3.5" />
          <span>{tr('پس‌زمینه', 'Wallpaper')}</span>
        </button>

        {wallpaperMenuOpen && (
          <div className="animate-pop-in mt-2 w-64 max-w-[88vw] rounded-2xl bg-white/95 dark:bg-[#181B22]/95 backdrop-blur-xl border border-slate-200 dark:border-slate-800 shadow-xl p-3">
            <div className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2.5">
              {tr('انتخاب تصویر پس‌زمینه', 'Choose wallpaper')}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {WALLPAPER_OPTIONS.map((wp) => {
                const wpName = getLocalizedWallpaperName(wp, language);
                return (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => {
                      onSelectWallpaper(wp.id);
                      setWallpaperMenuOpen(false);
                    }}
                    className={`group relative overflow-hidden rounded-xl border ${isEn ? 'text-left' : 'text-right'} transition-all duration-200 hover:scale-[1.03] hover:shadow-sm ${
                      wallpaperId === wp.id
                        ? 'border-indigo-500 ring-2 ring-indigo-500/25'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                    }`}
                  >
                    <div className={`h-14 w-full overflow-hidden ${wp.previewClass || 'bg-slate-200 dark:bg-slate-800'}`}>
                      {wp.url && (
                        <img
                          src={wp.url}
                          alt={wpName}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      )}
                    </div>
                    <div className="px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 truncate bg-white dark:bg-[#181B22]">
                      {wpName}
                    </div>
                  </button>
                );
              })}
            </div>

            <label className="mt-2.5 flex items-center justify-center gap-1.5 w-full rounded-xl border border-dashed border-slate-300 dark:border-slate-700 py-2 px-3 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:scale-[1.01] cursor-pointer transition-all duration-200">
              <Upload className="h-3.5 w-3.5" />
              <span>{tr('انتخاب تصویر دلخواه از سیستم', 'Upload custom image')}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleUploadWallpaper}
                className="sr-only"
              />
            </label>
          </div>
        )}
      </div>

      {/* Center Content Stack */}
      <div className="relative z-10 flex w-full max-w-3xl flex-col items-center gap-4 sm:gap-6 pt-7 sm:pt-0 my-auto">
        {/* Minimal Time & Date */}
        <div className="text-center space-y-1">
          <div
            className={`text-4xl sm:text-5xl font-light tracking-tight font-mono-code ${
              isDarkPhoto ? 'text-white drop-shadow-xs' : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {timeFormatted}
          </div>
          <div
            className={`text-xs sm:text-sm ${
              isDarkPhoto ? 'text-slate-200' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {dateFormatted}
          </div>
        </div>

        {/* Clean Central Search Bar */}
        <form onSubmit={handleSubmit} className="w-full max-w-2xl space-y-2">
          <div className="relative flex items-center rounded-2xl bg-white/92 dark:bg-[#181B22]/92 backdrop-blur-xl border border-slate-200/90 dark:border-slate-700/80 shadow-sm focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/10 transition-all">
            <Search className={`${isEn ? 'ml-3.5 sm:ml-4' : 'mr-3.5 sm:mr-4'} h-4 w-4 shrink-0 text-slate-400`} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                nationalInternetMode
                  ? tr(
                      `جستجوی بومی در ${activeNationalEngineMeta.nameFa.replace(' (پیشنهادی)', '')} یا وارد کردن آدرس...`,
                      `National Net search via ${activeNationalEngineMeta.nameEn.replace(' (Recommended)', '')} or enter URL...`
                    )
                  : safeSearch
                    ? tr(
                        'جستجو با فیلتر امن SafeSearch یا وارد کردن آدرس وب‌سایت...',
                        'Search with SafeSearch or enter a website address...'
                      )
                    : tr('جستجو یا وارد کردن آدرس وب‌سایت...', 'Search or enter a website address...')
              }
              aria-label={tr('جستجو در وب یا وارد کردن آدرس', 'Search the web or enter URL')}
              className={`w-full bg-transparent py-3 sm:py-3.5 ${isEn ? 'pr-3 pl-2.5' : 'pl-3 pr-2.5'} text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none`}
            />
            <button
              type="submit"
              className={`${isEn ? 'mr-2' : 'ml-2'} rounded-xl bg-indigo-600 hover:bg-indigo-700 hover:scale-[1.03] hover:shadow-sm px-3.5 sm:px-4 py-2 text-xs font-medium text-white transition-all duration-200 whitespace-nowrap shrink-0`}
            >
              {tr('جستجو', 'Search')}
            </button>
          </div>
          {nationalInternetMode && (
            <div className="flex items-center justify-center">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/90 dark:bg-emerald-950/55 px-2.5 py-1 text-[11px] font-medium text-emerald-800 dark:text-emerald-300 backdrop-blur-md">
                <Wifi className="h-3 w-3 shrink-0" />
                <span>
                  {tr(
                    `شرایط نت ملی فعال — موتور جستجو: ${activeNationalEngineMeta.nameFa.replace(' (پیشنهادی)', '')} (بدون وابستگی خارجی)`,
                    `National Internet Mode Active — Engine: ${activeNationalEngineMeta.nameEn.replace(' (Recommended)', '')} (Zero external dependencies)`
                  )}
                </span>
              </span>
            </div>
          )}
        </form>

        {/* Clean Startup: One-Click Restore Previous Session Card (Never Auto-Reopens Unasked) */}
        {previousSession && !previousSession.dismissed && previousSession.tabs.length > 0 && onRestorePreviousSession && (
          <div
            data-testid="restore-previous-session-card"
            className="animate-pop-in w-full max-w-3xl rounded-2xl bg-white/90 dark:bg-[#181B22]/90 backdrop-blur-xl border border-indigo-200/80 dark:border-indigo-900/70 px-4 py-3 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                <ArchiveRestore className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  <span>
                    {tr(
                      'نشست قبلی آماده بازگردانی است',
                      'Previous session ready to restore'
                    )}
                  </span>
                  <span className="font-mono-code tabular-nums text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                    ({tr(`${previousSession.tabs.length} تب`, `${previousSession.tabs.length} tabs`)})
                  </span>
                </div>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {previousSession.tabs
                    .slice(0, 3)
                    .map((t) => t.title || t.url)
                    .join(' · ')}
                  {previousSession.tabs.length > 3 ? ` · +${previousSession.tabs.length - 3}` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onRestorePreviousSession}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition-colors whitespace-nowrap"
              >
                <ArchiveRestore className="h-3.5 w-3.5" />
                <span>{tr('بازگردانی نشست قبلی', 'Restore Previous Session')}</span>
              </button>
              {onOpenSessionsDrawer && (
                <button
                  type="button"
                  onClick={onOpenSessionsDrawer}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-[#13161D] hover:bg-slate-100 dark:hover:bg-slate-800 px-2.5 py-2 text-[11px] font-medium text-slate-600 dark:text-slate-300 transition-colors whitespace-nowrap"
                >
                  {tr('نشست‌ها', 'Sessions')}
                </button>
              )}
              {onDismissPreviousSession && (
                <button
                  type="button"
                  onClick={onDismissPreviousSession}
                  aria-label={tr('بستن پیشنهاد بازگردانی نشست قبلی', 'Dismiss restore previous session prompt')}
                  title={tr('نادیده گرفتن', 'Dismiss')}
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Khayyam Rubaiyat Poetry Widget (Ganjoor API via Main Process / Server) */}
        <section
          aria-label={tr('رباعی حکیم عمر خیام', 'Rubaiyat of Omar Khayyam')}
          className="w-full max-w-3xl rounded-2xl bg-white/88 dark:bg-[#181B22]/88 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800/90 px-4 py-4 sm:px-6 sm:py-5 shadow-xs transition-all duration-300 hover:shadow-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/70 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {isEn ? 'Omar Khayyam' : rubai.poet}
              </span>
              <span aria-hidden="true">·</span>
              <span>{isEn ? 'Rubaiyat (Persian Poetry)' : rubai.title}</span>
              <span aria-hidden="true">·</span>
              <span>
                {rubai.source === 'ganjoor'
                  ? tr('گنجور', 'Ganjoor')
                  : tr('آرشیو آفلاین', 'Offline archive')}
              </span>
            </div>

            <button
              type="button"
              onClick={fetchNextRubai}
              disabled={loadingPoem}
              className="flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50/90 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 hover:scale-[1.03] transition-all duration-200 whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingPoem ? 'animate-spin' : ''}`} />
              <span>{tr('رباعی بعدی', 'Next Poem')}</span>
            </button>
          </div>

          <div dir="rtl" className="mt-3.5 space-y-2.5 sm:space-y-3 font-poetry text-center">
            {rubai.couplets.map((couplet, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 @md:grid-cols-2 gap-1.5 @md:gap-6 text-[15.5px] sm:text-[17.5px] @md:text-[18.5px] leading-relaxed text-slate-900 dark:text-slate-100"
              >
                <p className="text-center">{couplet[0]}</p>
                <p className="text-center">{couplet[1]}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Minimal Everyday Quick Shortcuts (Switches cleanly to domestic Iranian sites in National Mode) */}
        <nav aria-label={tr('میانبرهای سریع', 'Quick shortcuts')} className="flex flex-wrap items-center justify-center gap-2">
          {(nationalInternetMode
            ? NATIONAL_QUICK_LINKS.map((item) => ({
                labelFa: item.labelFa,
                labelEn: item.labelEn,
                url: item.url,
                icon:
                  item.kind === 'video'
                    ? Film
                    : item.kind === 'map'
                      ? MapPin
                      : item.kind === 'book'
                        ? BookOpen
                        : Search,
              }))
            : QUICK_LINKS
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.url}
                type="button"
                onClick={() => onNavigate(item.url)}
                className="flex items-center gap-1.5 rounded-xl bg-white/85 dark:bg-[#181B22]/85 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-[#202532] hover:border-indigo-300 dark:hover:border-indigo-700 hover:scale-[1.03] hover:-translate-y-0.5 hover:shadow-sm transition-all duration-200 whitespace-nowrap"
              >
                <Icon className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>{tr(item.labelFa, item.labelEn)}</span>
              </button>
            );
          })}
          {onOpenStore && (
            <button
              type="button"
              onClick={onOpenStore}
              className="flex items-center gap-1.5 rounded-xl bg-white/85 dark:bg-[#181B22]/85 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-[#202532] hover:border-indigo-300 dark:hover:border-indigo-700 hover:scale-[1.03] hover:-translate-y-0.5 hover:shadow-sm transition-all duration-200 whitespace-nowrap"
            >
              <Store className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>{tr('سپنج وب استور', 'Sepanj Web Store')}</span>
            </button>
          )}
        </nav>
      </div>

      {/* Bottom-Right Compact Searchable Help Button */}
      {onOpenHelp && (
        <div className="relative sm:absolute sm:bottom-4 sm:right-5 z-20 mt-3 sm:mt-0">
          <button
            type="button"
            onClick={onOpenHelp}
            aria-label={tr('راهنمای کامل کار با مرورگر سپنج', 'Full Sepanj Browser Guide')}
            title={tr(
              'راهنمای کامل قابلیت‌ها و آموزش کار با مرورگر (قابل جستجو)',
              'Searchable feature guide and tutorials'
            )}
            className="flex items-center gap-1.5 rounded-xl bg-white/85 dark:bg-[#181B22]/85 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-[#1F2430] hover:border-indigo-400 hover:scale-[1.04] hover:shadow-sm transition-all duration-200 whitespace-nowrap shadow-xs"
          >
            <HelpCircle className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>{tr('راهنما', 'Help')}</span>
          </button>
        </div>
      )}

      {/* Exact Required Bottom-Left Credit */}
      <footer
        className={`relative sm:absolute sm:bottom-4 sm:left-5 z-10 mt-3 sm:mt-0 text-[11px] sm:text-xs font-medium select-text text-center sm:text-left ${
          isDarkPhoto
            ? 'text-white/90 drop-shadow-xs'
            : 'text-slate-700 dark:text-slate-300'
        }`}
      >
        {tr(
          'سرپناهی امن در هیاهوی وب · طراحی و توسعه توسط KeyXerxes',
          'A safe shelter in the noise of the web · Designed & developed by KeyXerxes'
        )}
      </footer>
    </div>
  );
}
