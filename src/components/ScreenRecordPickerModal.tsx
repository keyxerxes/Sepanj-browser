import { useEffect, useMemo, useState } from 'react';
import {
  AppWindow,
  Check,
  Disc,
  Globe,
  Loader2,
  Minimize2,
  Monitor,
  RefreshCw,
  Search,
  ShieldCheck,
  Volume2,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n';
import {
  partitionDesktopCaptureSources,
  type DesktopCaptureSource,
} from '../utils/screenCapture';

interface ScreenRecordPickerModalProps {
  open: boolean;
  isElectron: boolean;
  loading: boolean;
  sources: DesktopCaptureSource[];
  includeSystemAudio: boolean;
  minimizeOnStart: boolean;
  onToggleSystemAudio: (next: boolean) => void;
  onToggleMinimizeOnStart: (next: boolean) => void;
  onRefreshSources: () => void;
  onStartViewport: () => void;
  onStartDesktopSource: (source: DesktopCaptureSource) => void;
  onClose: () => void;
}

export function ScreenRecordPickerModal({
  open,
  isElectron,
  loading,
  sources,
  includeSystemAudio,
  minimizeOnStart,
  onToggleSystemAudio,
  onToggleMinimizeOnStart,
  onRefreshSources,
  onStartViewport,
  onStartDesktopSource,
  onClose,
}: ScreenRecordPickerModalProps) {
  const { tr, dir } = useI18n();
  const [windowQuery, setWindowQuery] = useState('');

  useEffect(() => {
    if (!open) {
      setWindowQuery('');
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const { screens, windows } = useMemo(
    () => partitionDesktopCaptureSources(sources),
    [sources]
  );

  const filteredWindows = useMemo(() => {
    const q = windowQuery.trim().toLowerCase();
    if (!q) return windows;
    return windows.filter((w) => w.name.toLowerCase().includes(q));
  }, [windows, windowQuery]);

  if (!open) return null;

  return (
    <div
      dir={dir}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={tr('انتخاب منبع ضبط صفحه', 'Select Screen Recording Source')}
        className="animate-pop-in flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171A22] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-600/10 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
              <Disc className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                {tr(
                  'ضبط مخفی صفحه مرورگر و برنامه‌های لپتاپ',
                  'Stealth Browser & Laptop Screen Recorder'
                )}
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>
                  {tr(
                    'ضبط مستقیم بدون پیغام اجازه، بدون کادر زرد ویندوز و بدون اطلاع به نرم‌افزارها یا سایت‌ها',
                    'Direct compositor capture with no share popup, no yellow capture border, and no app or site alerts'
                  )}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={tr('بستن', 'Close')}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Quick In-Browser Viewport Option */}
          <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
                <Globe className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                  {tr('فقط داخل مرورگر سپنج (تب فعال / نمای دوقسمتی)', 'Sepanj Browser Only (Active Tab / Split View)')}
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                  {tr(
                    'مناسب کلاس آنلاین و آزمون‌ها؛ حتی با جابه‌جایی به پنجره‌های دیگر، فقط محتوای داخل مرورگر ضبط می‌شود.',
                    'Ideal for online classes and exams; captures only the browser viewport cleanly.'
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onStartViewport}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors"
            >
              <Disc className="h-3.5 w-3.5" />
              <span>{tr('ضبط صفحه مرورگر', 'Record Browser')}</span>
            </button>
          </div>

          {/* Desktop Recording Options Strip */}
          {isElectron && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#12151C] px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={includeSystemAudio}
                  onClick={() => onToggleSystemAudio(!includeSystemAudio)}
                  className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200"
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${
                      includeSystemAudio
                        ? 'border-rose-600 bg-rose-600 text-white'
                        : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                    }`}
                  >
                    {includeSystemAudio && <Check className="h-3 w-3" />}
                  </span>
                  <Volume2 className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  <span>{tr('ضبط صدای سیستم (در صورت پشتیبانی)', 'Include system audio (if supported)')}</span>
                </button>

                <button
                  type="button"
                  role="checkbox"
                  aria-checked={minimizeOnStart}
                  onClick={() => onToggleMinimizeOnStart(!minimizeOnStart)}
                  className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200"
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${
                      minimizeOnStart
                        ? 'border-rose-600 bg-rose-600 text-white'
                        : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                    }`}
                  >
                    {minimizeOnStart && <Check className="h-3 w-3" />}
                  </span>
                  <Minimize2 className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  <span>{tr('کوچک کردن مرورگر هنگام شروع ضبط', 'Minimize browser on start')}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onRefreshSources}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1B202C] px-2.5 py-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 transition-colors"
              >
                <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
                <span>{tr('به‌روزرسانی لیست', 'Refresh sources')}</span>
              </button>
            </div>
          )}

          {!isElectron ? (
            <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 p-4 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
              {tr(
                'ضبط کل صفحه لپتاپ و پنجره برنامه‌های خارج از مرورگر بدون اطلاع نرم‌افزارها، در نسخه دسکتاپ (Electron) مرورگر سپنج فعال است. در پیش‌نمایش وب می‌توانید از گزینه «ضبط صفحه مرورگر» در بالا استفاده کنید.',
                'Stealth recording of your full laptop screen and external desktop applications requires the Sepanj Desktop (Electron) build. In web preview mode, use "Record Browser" above.'
              )}
            </div>
          ) : loading && sources.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-xs text-slate-500 dark:text-slate-400 gap-2">
              <Loader2 className="h-5 w-5 animate-spin text-rose-600" />
              <span>{tr('در حال شناسایی نمایشگرها و پنجره‌های باز...', 'Detecting displays and open windows...')}</span>
            </div>
          ) : (
            <>
              {/* Entire Displays / Monitors */}
              <section className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
                  <Monitor className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                  <span>{tr('کل صفحه نمایش لپتاپ / مانیتورها', 'Entire Laptop Screen / Displays')}</span>
                </div>

                {screens.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {tr('نمایشگری یافت نشد. دکمه به‌روزرسانی لیست را بزنید.', 'No displays found. Click Refresh sources.')}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {screens.map((src, idx) => (
                      <button
                        key={src.id}
                        type="button"
                        onClick={() => onStartDesktopSource(src)}
                        className="group text-start rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#12151C] hover:border-rose-500 dark:hover:border-rose-500 overflow-hidden transition-all"
                      >
                        <div className="aspect-video w-full bg-slate-900/90 overflow-hidden relative">
                          {src.thumbnail ? (
                            <img
                              src={src.thumbnail}
                              alt={src.name}
                              className="h-full w-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-slate-400">
                              <Monitor className="h-8 w-8" />
                            </div>
                          )}
                          <span className="absolute bottom-2 end-2 rounded-lg bg-rose-600/95 px-2.5 py-1 text-[10.5px] font-semibold text-white opacity-95 group-hover:bg-rose-600 shadow-xs">
                            {tr('شروع ضبط', 'Start recording')}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                            {src.name ||
                              (screens.length > 1
                                ? `${tr('نمایشگر', 'Display')} ${idx + 1}`
                                : tr('صفحه اصلی لپتاپ', 'Primary Laptop Screen'))}
                          </span>
                          <span className="text-[10px] font-mono-code text-slate-400 shrink-0">
                            {tr('کل صفحه', 'Full Screen')}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </section>

              {/* External Open Application Windows */}
              <section className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
                    <AppWindow className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                    <span>{tr('پنجره برنامه‌های باز خارج از مرورگر', 'External Open App Windows')}</span>
                    <span className="text-[11px] font-normal text-slate-400">
                      ({filteredWindows.length})
                    </span>
                  </div>

                  {windows.length > 4 && (
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-1/2 start-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={windowQuery}
                        onChange={(e) => setWindowQuery(e.target.value)}
                        placeholder={tr('فیلتر پنجره‌ها...', 'Filter windows...')}
                        className="w-44 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12151C] ps-8 pe-2.5 py-1 text-[11px] text-slate-800 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                {filteredWindows.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {tr(
                      'پنجره باز دیگری یافت نشد. برنامه موردنظر را باز (غیرمینیمایز) نگه دارید و لیست را به‌روزرسانی کنید.',
                      'No matching open windows found. Keep the target app open (not minimized) and refresh.'
                    )}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {filteredWindows.map((src) => (
                      <button
                        key={src.id}
                        type="button"
                        onClick={() => onStartDesktopSource(src)}
                        className="group text-start rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#12151C] hover:border-sky-500 dark:hover:border-sky-500 overflow-hidden transition-all"
                      >
                        <div className="aspect-video w-full bg-slate-900/85 overflow-hidden relative">
                          {src.thumbnail ? (
                            <img
                              src={src.thumbnail}
                              alt={src.name}
                              className="h-full w-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-slate-400">
                              <AppWindow className="h-7 w-7" />
                            </div>
                          )}
                          <span className="absolute bottom-2 end-2 rounded-lg bg-slate-900/85 group-hover:bg-sky-600 px-2 py-1 text-[10px] font-semibold text-white transition-colors">
                            {tr('ضبط پنجره', 'Record Window')}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 px-2.5 py-2">
                          {src.appIcon ? (
                            <img
                              src={src.appIcon}
                              alt=""
                              className="h-4 w-4 shrink-0 rounded-xs object-contain"
                            />
                          ) : (
                            <AppWindow className="h-4 w-4 shrink-0 text-slate-400" />
                          )}
                          <span className="text-[11.5px] font-medium text-slate-800 dark:text-slate-100 truncate flex-1">
                            {src.name}
                          </span>
                          {src.isSelf && (
                            <span className="shrink-0 rounded bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 text-[9.5px] text-slate-600 dark:text-slate-300">
                              {tr('مرورگر', 'Browser')}
                            </span>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
