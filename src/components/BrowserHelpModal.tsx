import { useState, useEffect, useMemo } from 'react';
import {
  X,
  Search,
  BookOpen,
  Lightbulb,
  Keyboard,
  Store,
  SlidersHorizontal,
} from 'lucide-react';
import {
  BROWSER_HELP_TOPICS,
  type HelpCategory,
  type BrowserHelpTopic,
} from '../utils/browserHelpGuide';
import { useI18n } from '../i18n';
import {
  filterLocalizedHelpTopics,
  getLocalizedHelpCategories,
} from '../i18n/dictionaries/catalog';

interface BrowserHelpModalProps {
  open: boolean;
  onClose: () => void;
  onOpenStore?: () => void;
  onOpenToolbarSettings?: () => void;
}

export function BrowserHelpModal({
  open,
  onClose,
  onOpenStore,
  onOpenToolbarSettings,
}: BrowserHelpModalProps) {
  const { language, isEn, dir } = useI18n();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<HelpCategory>('all');
  const [selectedId, setSelectedId] = useState<string>(BROWSER_HELP_TOPICS[0].id);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const localizedCategories = useMemo(
    () => getLocalizedHelpCategories(language),
    [language]
  );

  const filtered = useMemo(
    () => filterLocalizedHelpTopics(search, category, language),
    [search, category, language]
  );

  const activeTopic: BrowserHelpTopic | null = useMemo(() => {
    if (filtered.length === 0) return null;
    return filtered.find((t) => t.id === selectedId) || filtered[0];
  }, [filtered, selectedId]);

  if (!open) return null;

  const alignClass = isEn ? 'text-left' : 'text-right';

  return (
    <div
      dir={dir}
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Sepanj Browser Help Guide' : 'راهنمای کامل مرورگر سپنج'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-2.5 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`animate-pop-in flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white dark:bg-[#161922] border border-slate-200 dark:border-slate-800 shadow-2xl ${alignClass}`}
      >
        {/* Header */}
        <header className="flex items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 px-5 py-3.5 bg-slate-50/80 dark:bg-[#12151C]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <BookOpen className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                {isEn ? 'Sepanj Browser Complete Guide' : 'راهنمای کامل کار با مرورگر سپنج'}
              </h2>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {isEn
                  ? `Step-by-step walkthrough for every feature · ${BROWSER_HELP_TOPICS.length} searchable topics`
                  : `آموزش گام‌به‌گام تمامی قابلیت‌ها · ${BROWSER_HELP_TOPICS.length} سرفصل آموزشی قابل جستجو`}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close help' : 'بستن راهنما'}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-100 transition-colors"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </header>

        {/* Search & Category Bar */}
        <div className="border-b border-slate-200/70 dark:border-slate-800 px-5 py-3 space-y-2.5 bg-white dark:bg-[#161922]">
          <div className="relative">
            <Search
              className={`pointer-events-none absolute ${isEn ? 'left-3.5' : 'right-3.5'} top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400`}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isEn
                  ? 'Search features (e.g., camera, periodic table, password, slide snapper, drag & drop, shortcuts)...'
                  : 'دنبال چه قابلیتی هستید؟ (مثلاً: دوربین، جدول تناوبی، رمز، شکارچی اسلاید، درگ و دراپ، میانبر)...'
              }
              autoFocus
              className={`w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] ${isEn ? 'pl-10 pr-3.5' : 'pr-10 pl-3.5'} py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {localizedCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`rounded-lg px-2.5 py-1.5 text-[11.5px] font-medium transition-colors whitespace-nowrap ${
                  category === cat.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Master-Detail Content */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-12">
          {/* Topic List */}
          <aside
            className={`md:col-span-4 border-b md:border-b-0 ${isEn ? 'md:border-r' : 'md:border-l'} border-slate-200/80 dark:border-slate-800 overflow-y-auto p-3 space-y-1.5 bg-slate-50/50 dark:bg-[#13161E] max-h-48 md:max-h-none`}
          >
            {filtered.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                {isEn ? 'No topics matched your search.' : 'موردی با این عبارت پیدا نشد.'}
              </p>
            ) : (
              filtered.map((topic) => {
                const active = activeTopic?.id === topic.id;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => setSelectedId(topic.id)}
                    className={`w-full rounded-xl px-3 py-2.5 ${alignClass} transition-colors ${
                      active
                        ? 'bg-indigo-600 text-white'
                        : 'hover:bg-slate-200/60 dark:hover:bg-slate-800/70 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <div className="text-xs font-semibold leading-snug">{topic.title}</div>
                    <div
                      className={`mt-0.5 text-[10.5px] ${
                        active ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {topic.categoryLabel}
                    </div>
                  </button>
                );
              })
            )}
          </aside>

          {/* Active Topic Reader */}
          <main className="md:col-span-8 overflow-y-auto p-5 sm:p-6">
            {!activeTopic ? (
              <div className="py-16 text-center space-y-2">
                <p className="text-sm text-slate-500">
                  {isEn ? 'No results found.' : 'نتیجه‌ای یافت نشد.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setCategory('all');
                  }}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs text-white"
                >
                  {isEn ? 'Clear search' : 'پاک کردن جستجو'}
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="space-y-1.5 border-b border-slate-200/70 dark:border-slate-800 pb-4">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{activeTopic.categoryLabel}</span>
                    {activeTopic.shortcut && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-mono-code text-indigo-600 dark:text-indigo-400">
                          <Keyboard className="h-3 w-3" />
                          {activeTopic.shortcut}
                        </span>
                      </>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    {activeTopic.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {activeTopic.summary}
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {isEn ? 'Steps & How to Use' : 'مراحل و نحوه استفاده'}
                  </div>
                  <ol className="space-y-2.5">
                    {activeTopic.steps.map((step, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-[#12151C] p-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200"
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-indigo-600 font-mono-code text-[11px] font-bold text-white">
                          {idx + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                {activeTopic.tips && activeTopic.tips.length > 0 && (
                  <div className="rounded-xl border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/25 p-4 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                      <Lightbulb className="h-4 w-4" />
                      <span>{isEn ? 'Helpful Tips' : 'نکات کاربردی'}</span>
                    </div>
                    <ul
                      className={`list-disc ${isEn ? 'pl-4' : 'pr-4'} space-y-1 text-xs leading-relaxed text-amber-900/90 dark:text-amber-200/90`}
                    >
                      {activeTopic.tips.map((tip, i) => (
                        <li key={i}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Quick Jump Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  {activeTopic.id === 'sepanj-webstore-extensions' && onOpenStore && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenStore();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-medium text-white transition-colors"
                    >
                      <Store className="h-3.5 w-3.5" />
                      <span>{isEn ? 'Open Sepanj Web Store' : 'باز کردن سپنج وب استور'}</span>
                    </button>
                  )}
                  {activeTopic.id === 'drag-drop-toolbar' && onOpenToolbarSettings && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenToolbarSettings();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-medium text-white transition-colors"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      <span>{isEn ? 'Go to Toolbar Layout' : 'رفتن به چیدمان نوارها'}</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
