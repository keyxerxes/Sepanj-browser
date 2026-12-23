import { useState, useEffect, useMemo } from 'react';
import {
  X,
  Search,
  Store,
  Code2,
  Play,
  Plus,
  Trash2,
  Atom,
  Calculator,
  LineChart,
  Sigma,
  Zap,
  FlaskConical,
  Ruler,
  Layers,
  GraduationCap,
  BookOpen,
  Dna,
  Cpu,
  Brain,
  Languages,
  Box,
  Orbit,
  Rocket,
  Shapes,
  Blocks,
  LayoutGrid,
  Gamepad2,
  Bomb,
  Hash,
  Sparkles,
  Target,
  Table2,
  Keyboard,
  KeyRound,
  Calendar,
  Palette,
  Headphones,
} from 'lucide-react';
import type { ExtensionItem } from '../types/browser';
import {
  SEPANJ_STORE_APPS,
  type SepanjStoreApp,
  type SepanjStoreCategory,
} from '../utils/sepanjStoreCatalog';
import { ExtensionDevGuide } from './ExtensionDevGuide';
import { useI18n } from '../i18n';
import {
  filterLocalizedStoreApps,
  getLocalizedStoreCategories,
} from '../i18n/dictionaries/catalog';

interface SepanjWebStoreModalProps {
  open: boolean;
  initialTab?: 'store' | 'dev-guide';
  installedExtensions: ExtensionItem[];
  onClose: () => void;
  onInstallStoreApp: (app: SepanjStoreApp) => void;
  onRemoveStoreApp: (appId: string) => void;
  onLaunchStoreApp: (appId: string) => void;
}

export function getStoreAppIcon(iconKey: SepanjStoreApp['iconKey']) {
  const map = {
    atom: Atom,
    calculator: Calculator,
    chart: LineChart,
    sigma: Sigma,
    zap: Zap,
    flask: FlaskConical,
    ruler: Ruler,
    layers: Layers,
    gradcap: GraduationCap,
    book: BookOpen,
    dna: Dna,
    cpu: Cpu,
    brain: Brain,
    languages: Languages,
    box3d: Box,
    orbit: Orbit,
    rocket: Rocket,
    shapes: Shapes,
    blocks: Blocks,
    grid: LayoutGrid,
    gamepad: Gamepad2,
    bomb: Bomb,
    hash: Hash,
    cards: Sparkles,
    target: Target,
    table: Table2,
    keyboard: Keyboard,
    key: KeyRound,
    calendar: Calendar,
    palette: Palette,
    headphones: Headphones,
  };
  return map[iconKey] || Store;
}

export function SepanjWebStoreModal({
  open,
  initialTab = 'store',
  installedExtensions,
  onClose,
  onInstallStoreApp,
  onRemoveStoreApp,
  onLaunchStoreApp,
}: SepanjWebStoreModalProps) {
  const { language, isEn, dir } = useI18n();
  const [tab, setTab] = useState<'store' | 'dev-guide'>(initialTab);
  const [category, setCategory] = useState<SepanjStoreCategory>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const installedIds = useMemo(
    () =>
      new Set(
        installedExtensions
          .filter((e) => e.source === 'sepanj-store' && e.storeAppId)
          .map((e) => e.storeAppId!)
      ),
    [installedExtensions]
  );

  const localizedCategories = useMemo(
    () => getLocalizedStoreCategories(language),
    [language]
  );

  const filteredApps = useMemo(
    () => filterLocalizedStoreApps(search, category, language),
    [search, category, language]
  );

  if (!open) return null;

  return (
    <div
      dir={dir}
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Sepanj Web Store & Extension Guide' : 'سپنج وب استور و راهنمای ساخت افزونه'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-2.5 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-pop-in flex h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white dark:bg-[#161922] border border-slate-200 dark:border-slate-800 shadow-2xl">
        {/* Clean 3-Zone Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 px-5 py-3.5 bg-slate-50/80 dark:bg-[#12151C]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Store className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                {isEn ? 'Sepanj Web Store' : 'سپنج وب استور'}
              </h2>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {isEn
                  ? `${SEPANJ_STORE_APPS.length} offline study, 3D, game & utility apps · Installed: ${installedIds.size}`
                  : `${SEPANJ_STORE_APPS.length} افزونه آفلاین درسی، سه‌بعدی، سرگرمی و ابزار · نصب‌شده: ${installedIds.size}`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 p-1">
            <button
              type="button"
              onClick={() => setTab('store')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === 'store'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Store className="h-3.5 w-3.5" />
              <span>{isEn ? 'App Store' : 'فروشگاه افزونه‌ها'}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('dev-guide')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === 'dev-guide'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>
                {isEn ? 'Build Extensions Guide' : 'راهنمای کدنویسی و ساخت با هوش مصنوعی'}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close Sepanj Web Store' : 'بستن سپنج وب استور'}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-100 transition-colors"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </header>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {tab === 'dev-guide' ? (
            <ExtensionDevGuide />
          ) : (
            <div className="space-y-5">
              {/* Search & Category Filter */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search
                    className={`pointer-events-none absolute ${isEn ? 'left-3.5' : 'right-3.5'} top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400`}
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={
                      isEn
                        ? 'Search 32 apps (e.g., periodic table, 3D, physics, 2048)...'
                        : 'جستجو در ۳۲ افزونه (مثلاً جدول تناوبی، سه‌بعدی، فیزیک، ۲۰۴۸)...'
                    }
                    className={`w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] ${isEn ? 'pl-10 pr-3.5' : 'pr-10 pl-3.5'} py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none`}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {localizedCategories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`rounded-xl px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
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

              {/* Results Grid */}
              {filteredApps.length === 0 ? (
                <div className="py-16 text-center space-y-2">
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                    {isEn ? 'No apps matched your search.' : 'افزونه‌ای با این عبارت پیدا نشد.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setCategory('all');
                    }}
                    className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white"
                  >
                    {isEn ? 'Show all apps' : 'نمایش همه افزونه‌ها'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {filteredApps.map((app) => {
                    const Icon = getStoreAppIcon(app.iconKey);
                    const isInstalled = installedIds.has(app.id);
                    return (
                      <article
                        key={app.id}
                        className="flex flex-col justify-between rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#181B22] p-4 hover:border-indigo-300 dark:hover:border-indigo-700/80 transition-all duration-200"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start gap-3">
                            <div
                              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${app.accentBg} ${app.accentText}`}
                            >
                              <Icon className="h-5 w-5" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <h3 className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                                {app.name}
                              </h3>
                              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                                <span>{app.categoryLabel}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-code">v{app.version}</span>
                                {isInstalled && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                                      {isEn ? 'Installed' : 'نصب‌شده'}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            {app.description}
                          </p>
                        </div>

                        <div className="mt-4 flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                          <button
                            type="button"
                            onClick={() => onLaunchStoreApp(app.id)}
                            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 py-2 px-3 text-xs font-medium text-white transition-colors whitespace-nowrap"
                          >
                            <Play className="h-3.5 w-3.5" />
                            <span>{isEn ? 'Launch' : 'اجرا'}</span>
                          </button>

                          {isInstalled ? (
                            <button
                              type="button"
                              onClick={() => onRemoveStoreApp(app.id)}
                              title={isEn ? 'Remove from installed extensions' : 'حذف از لیست افزونه‌های نصب‌شده'}
                              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-rose-300 hover:text-rose-600 transition-colors whitespace-nowrap"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>{isEn ? 'Remove' : 'حذف'}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onInstallStoreApp(app)}
                              className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 dark:border-indigo-900/70 bg-indigo-50/70 dark:bg-indigo-950/35 px-3 py-2 text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors whitespace-nowrap"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              <span>{isEn ? 'Install' : 'نصب'}</span>
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
