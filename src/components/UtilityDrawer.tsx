import { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  Trash2,
  ExternalLink,
  Languages,
  Upload,
  FolderOpen,
  Plus,
  Download,
  Copy,
  Check,
  AppWindow,
  Pin,
  PinOff,
  Puzzle,
  Loader2,
  Store,
  Code2,
  ChevronDown,
  BookOpen,
  GraduationCap,
  Table2,
  AlertCircle,
  AlertTriangle,
  HelpCircle,
  Wifi,
  ArchiveRestore,
  RotateCw,
  BookmarkPlus,
  Layers,
} from 'lucide-react';
import {
  analyzeArabicExamText,
  ARABIC_EXAM_QUICK_EXAMPLES,
  ARABIC_EXAM_CHEATSHEET,
} from '../utils/arabicExamAnalyzer';
import type {
  SidebarUtility,
  DownloadItem,
  BookmarkItem,
  HistoryItem,
  ExtensionItem,
  ClosedTabEntry,
  PreviousSessionSnapshot,
  SavedSessionSnapshot,
} from '../types/browser';
import {
  formatBytes,
  formatTimerSeconds,
  extractChromeStoreId,
} from '../utils/browserEngine';
import { useI18n } from '../i18n';
import { getLocalizedBookmarkTitle } from '../i18n/dictionaries/catalog';

interface UtilityDrawerProps {
  activeUtility: SidebarUtility;
  scratchpad: string;
  onChangeScratchpad: (value: string) => void;
  translateInput: string;
  translateTrigger: number;
  onChangeTranslateInput: (value: string) => void;
  downloads: DownloadItem[];
  onPauseDownload: (id: string) => void;
  onResumeDownload: (id: string) => void;
  onCancelDownload: (id: string) => void;
  bookmarks: BookmarkItem[];
  onRemoveBookmark: (id: string) => void;
  history: HistoryItem[];
  onClearHistory: () => void;
  extensions: ExtensionItem[];
  onAddExtension: (ext: ExtensionItem) => void;
  onToggleExtension: (id: string) => void;
  onRemoveExtension: (id: string) => void;
  onOpenExtensionPopup: (ext: ExtensionItem) => void;
  onTogglePinExtension: (id: string) => void;
  onInstallExtensionFromStore?: (input: string) => Promise<{ ok: boolean; error?: string }>;
  onInstallExtensionFromCrxDialog?: () => Promise<{ ok: boolean; error?: string }>;
  onLoadUnpackedExtension?: () => Promise<{ ok: boolean; error?: string }>;
  onOpenSepanjStore?: (tab?: 'store' | 'dev-guide') => void;
  nationalInternetMode?: boolean;
  onOpenNationalSettings?: () => void;
  previousSession?: PreviousSessionSnapshot | null;
  closedTabs?: ClosedTabEntry[];
  savedSessions?: SavedSessionSnapshot[];
  openTabsCount?: number;
  isGuestWorkspace?: boolean;
  onRestorePreviousSession?: () => void;
  onDismissPreviousSession?: () => void;
  onReopenLastClosedTab?: () => void;
  onReopenClosedTabEntry?: (entryId: string) => void;
  onClearClosedTabs?: () => void;
  onSaveSessionSnapshot?: (name: string) => void;
  onRestoreSavedSession?: (sessionId: string, mode: 'replace' | 'merge') => void;
  onDeleteSavedSession?: (sessionId: string) => void;
  onNavigate: (url: string) => void;
  onClose: () => void;
}

export function UtilityDrawer({
  activeUtility,
  scratchpad,
  onChangeScratchpad,
  translateInput,
  translateTrigger,
  onChangeTranslateInput,
  downloads,
  onPauseDownload,
  onResumeDownload,
  onCancelDownload,
  bookmarks,
  onRemoveBookmark,
  history,
  onClearHistory,
  extensions,
  onAddExtension,
  onToggleExtension,
  onRemoveExtension,
  onOpenExtensionPopup,
  onTogglePinExtension,
  onInstallExtensionFromStore,
  onInstallExtensionFromCrxDialog,
  onLoadUnpackedExtension,
  onOpenSepanjStore,
  nationalInternetMode = false,
  onOpenNationalSettings,
  previousSession = null,
  closedTabs = [],
  savedSessions = [],
  openTabsCount = 1,
  isGuestWorkspace = false,
  onRestorePreviousSession,
  onDismissPreviousSession,
  onReopenLastClosedTab,
  onReopenClosedTabEntry,
  onClearClosedTabs,
  onSaveSessionSnapshot,
  onRestoreSavedSession,
  onDeleteSavedSession,
  onNavigate,
  onClose,
}: UtilityDrawerProps) {
  const { language, isEn, dir, tr } = useI18n();
  const [sessionNameInput, setSessionNameInput] = useState('');
  // Focus Timer State
  const [timerDuration, setTimerDuration] = useState(25 * 60);
  const [timerRemaining, setTimerRemaining] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  // Quick Translate State
  const [translatedText, setTranslatedText] = useState('');
  const [translating, setTranslating] = useState(false);
  const [copiedTranslation, setCopiedTranslation] = useState(false);
  const [targetLang, setTargetLang] = useState<'ar-exam' | 'fa' | 'en'>('ar-exam');
  const [expandedTables, setExpandedTables] = useState<Record<number, boolean>>({});
  const translateSeqRef = useRef(0);

  const arabicAnalysis = useMemo(() => {
    if (activeUtility !== 'translate' || targetLang !== 'ar-exam') return null;
    if (!translateInput.trim()) return null;
    return analyzeArabicExamText(translateInput);
  }, [activeUtility, targetLang, translateInput]);

  useEffect(() => {
    setExpandedTables({});
  }, [translateInput]);

  // Extensions Installer Form
  const [storeInput, setStoreInput] = useState('');
  const [extError, setExtError] = useState('');
  const [extInstalling, setExtInstalling] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setTimerRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning]);

  useEffect(() => {
    if (timerRunning && timerRemaining === 0) {
      setTimerRunning(false);
    }
  }, [timerRunning, timerRemaining]);

  const handleTranslate = async (
    textOverride?: string,
    langOverride?: 'ar-exam' | 'fa' | 'en',
    sourceOverride?: 'auto' | 'en' | 'fa' | 'ar'
  ) => {
    const query = (textOverride ?? translateInput).trim();
    const resolvedMode = langOverride ?? targetLang;
    if (!query) return;
    const resolvedTarget: 'fa' | 'en' = resolvedMode === 'en' ? 'en' : 'fa';
    const resolvedSource = sourceOverride ?? (resolvedMode === 'ar-exam' ? 'ar' : undefined);

    const reqSeq = ++translateSeqRef.current;
    setTranslating(true);
    try {
      const electronApi = (
        window as unknown as {
          sepanjAPI?: {
            translateText?: (
              text: string,
              targetLang?: 'fa' | 'en',
              sourceLang?: 'auto' | 'en' | 'fa' | 'ar'
            ) => Promise<{ translated?: string }>;
          };
        }
      ).sepanjAPI;

      if (electronApi?.translateText) {
        const data = await electronApi.translateText(query, resolvedTarget, resolvedSource);
        if (reqSeq === translateSeqRef.current) {
          setTranslatedText(data?.translated || '');
        }
        return;
      }

      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: query,
          targetLang: resolvedTarget,
          sourceLang: resolvedSource,
          nationalMode: Boolean(nationalInternetMode),
        }),
      });
      if (res.ok && reqSeq === translateSeqRef.current) {
        const data = (await res.json()) as { translated?: string };
        setTranslatedText(data.translated || '');
      } else if (reqSeq === translateSeqRef.current) {
        setTranslatedText(tr('خطا در دریافت ترجمه.', 'Failed to fetch translation.'));
      }
    } catch {
      if (reqSeq === translateSeqRef.current) {
        setTranslatedText(tr('خطا در ارتباط با سرویس ترجمه.', 'Could not reach translation service.'));
      }
    } finally {
      if (reqSeq === translateSeqRef.current) {
        setTranslating(false);
      }
    }
  };

  useEffect(() => {
    if (translateTrigger > 0 && activeUtility === 'translate' && translateInput.trim()) {
      const hasArabicMarkers = /[\u064B-\u065F\u0629\u064A\u0643\u0623\u0625\u0622]/.test(
        translateInput
      );
      if (hasArabicMarkers || targetLang === 'ar-exam') {
        setTargetLang('ar-exam');
        setTranslatedText('');
        return;
      }
      const isPersian = /[\u0600-\u06FF]/.test(translateInput);
      const nextLang: 'fa' | 'en' = isPersian ? 'en' : 'fa';
      setTargetLang(nextLang);
      handleTranslate(translateInput, nextLang);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [translateTrigger]);

  if (!activeUtility) return null;

  const titles: Record<Exclude<SidebarUtility, null>, string> = {
    scratchpad: tr('دفترچه یادداشت سریع', 'Quick Scratchpad'),
    timer: tr('تایمر تمرکز', 'Focus Timer'),
    sessions: tr('نشست‌ها و تب‌های بسته‌شده', 'Sessions & Tab Trash'),
    translate: tr('مترجم سریع', 'Quick Translate'),
    downloads: tr('مدیریت دانلودها', 'Downloads'),
    bookmarks: tr('بوکمارک‌ها', 'Bookmarks'),
    history: tr('تاریخچه مرور', 'Browsing History'),
    extensions: tr('افزونه‌ها و وب استور', 'Extensions & Web Store'),
  };

  const handleInstallStoreExt = async (e: React.FormEvent) => {
    e.preventDefault();
    setExtError('');
    if (nationalInternetMode) {
      setExtError(
        tr(
          'در شرایط نت ملی نصب از Chrome Web Store غیرفعال است؛ از سپنج وب استور آفلاین یا فایل .crx استفاده کنید.',
          'Chrome Web Store is disabled in National Internet Mode. Use Sepanj Web Store or local .crx files.'
        )
      );
      return;
    }
    const id = extractChromeStoreId(storeInput);
    if (!id) {
      setExtError(
        tr(
          'لینک یا شناسه ۳۲ کاراکتری Chrome Web Store معتبر وارد کنید.',
          'Enter a valid Chrome Web Store link or 32-character ID.'
        )
      );
      return;
    }

    if (onInstallExtensionFromStore) {
      setExtInstalling(true);
      try {
        const res = await onInstallExtensionFromStore(storeInput.trim());
        if (!res.ok) {
          setExtError(
            res.error ||
              tr(
                'خطا در دانلود و نصب افزونه از Chrome Web Store.',
                'Failed to download and install extension from Chrome Web Store.'
              )
          );
        } else {
          setStoreInput('');
        }
      } finally {
        setExtInstalling(false);
      }
      return;
    }

    onAddExtension({
      id,
      name: tr(`افزونه کروم (${id.slice(0, 8)})`, `Chrome Extension (${id.slice(0, 8)})`),
      version: '1.0.0',
      description: tr(
        'نصب‌شده از Chrome Web Store از طریق پردازشگر CRX3',
        'Installed from Chrome Web Store via CRX3 processor'
      ),
      source: 'webstore',
      enabled: true,
      permissions: ['activeTab', 'storage'],
      storeUrl: `https://chromewebstore.google.com/detail/${id}`,
      pinned: true,
      installed: true,
    });
    setStoreInput('');
  };

  const handleCrxFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onAddExtension({
      id: `crx-${Date.now()}`,
      name: file.name.replace(/\.(crx|zip)$/i, ''),
      version: '1.0.0',
      description: tr(
        `بسته محلی بارگذاری‌شده (${formatBytes(file.size)})`,
        `Local package loaded (${formatBytes(file.size)})`
      ),
      source: 'crx',
      enabled: true,
      permissions: ['scripting', 'storage'],
      pinned: true,
      installed: true,
    });
    e.target.value = '';
  };

  const handleElectronCrxDialog = async () => {
    if (!onInstallExtensionFromCrxDialog) return;
    setExtError('');
    setExtInstalling(true);
    try {
      const res = await onInstallExtensionFromCrxDialog();
      if (!res.ok && res.error) setExtError(res.error);
    } finally {
      setExtInstalling(false);
    }
  };

  const handleLoadUnpacked = async () => {
    if (onLoadUnpackedExtension) {
      setExtError('');
      setExtInstalling(true);
      try {
        const res = await onLoadUnpackedExtension();
        if (!res.ok && res.error) setExtError(res.error);
      } finally {
        setExtInstalling(false);
      }
      return;
    }
    onAddExtension({
      id: `unpacked-${Date.now()}`,
      name: tr('افزونه آنپک‌شده محلی', 'Local Unpacked Extension'),
      version: '0.1.0',
      description: tr(
        'بارگذاری‌شده از پوشه توسعه (Manifest V3)',
        'Loaded from development folder (Manifest V3)'
      ),
      source: 'unpacked',
      enabled: true,
      permissions: ['tabs', 'storage'],
      pinned: false,
      installed: true,
    });
  };

  const progressRatio = timerDuration > 0 ? (timerDuration - timerRemaining) / timerDuration : 0;

  const isArabicExamWide = activeUtility === 'translate' && targetLang === 'ar-exam';

  return (
    <section
      dir={dir}
      aria-label={titles[activeUtility]}
      className={`animate-drawer-in fixed inset-x-0 bottom-0 top-[52px] z-40 flex w-full md:static md:z-20 md:h-full ${
        isArabicExamWide ? 'md:w-[390px]' : 'md:w-[300px]'
      } shrink-0 flex-col bg-white dark:bg-[#171A22] border-t md:border-t-0 md:border-r border-slate-200 dark:border-slate-800 ${isEn ? 'text-left' : 'text-right'} shadow-2xl md:shadow-none transition-[width] duration-200`}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200/80 dark:border-slate-800">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {titles[activeUtility]}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={tr('بستن پنل ابزار', 'Close tool panel')}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:scale-105 transition-all duration-200"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {/* 0. SESSIONS, PREVIOUS SESSION RESTORE & TAB TRASH (Ctrl+Shift+T) */}
        {activeUtility === 'sessions' && (
          <div className="space-y-4">
            {/* Previous Session Restore Banner */}
            {previousSession && !previousSession.dismissed && previousSession.tabs.length > 0 && (
              <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/70 bg-indigo-50/70 dark:bg-indigo-950/30 p-3 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <ArchiveRestore className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {tr('نشست قبلی موجود است', 'Previous Session Available')}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-code tabular-nums">
                        {tr(`${previousSession.tabs.length} تب`, `${previousSession.tabs.length} tab(s)`)}
                      </div>
                    </div>
                  </div>
                  {onDismissPreviousSession && (
                    <button
                      type="button"
                      onClick={onDismissPreviousSession}
                      aria-label={tr('بستن', 'Dismiss')}
                      className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2">
                  {previousSession.tabs.map((t) => t.title || t.url).join(' · ')}
                </div>
                {onRestorePreviousSession && (
                  <button
                    type="button"
                    onClick={onRestorePreviousSession}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 py-1.5 text-xs font-semibold text-white transition-colors"
                  >
                    <ArchiveRestore className="h-3.5 w-3.5" />
                    <span>{tr('بازگردانی نشست قبلی', 'Restore Previous Session')}</span>
                  </button>
                )}
              </div>
            )}

            {/* Recently Closed Tabs (Tab Trash + Ctrl+Shift+T) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {tr('تب‌های بسته‌شده اخیر', 'Recently Closed Tabs')}
                  {closedTabs.length > 0 && (
                    <span className="mx-1 text-[11px] font-mono-code tabular-nums text-slate-400">
                      ({closedTabs.length})
                    </span>
                  )}
                </div>
                {closedTabs.length > 0 && onClearClosedTabs && (
                  <button
                    type="button"
                    onClick={onClearClosedTabs}
                    className="text-[11px] text-rose-500 hover:underline"
                  >
                    {tr('پاک‌سازی', 'Clear')}
                  </button>
                )}
              </div>

              {onReopenLastClosedTab && (
                <button
                  type="button"
                  disabled={closedTabs.length === 0}
                  onClick={onReopenLastClosedTab}
                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-45 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    <RotateCw className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>{tr('بازگردانی آخرین تب', 'Reopen Last Closed Tab')}</span>
                  </span>
                  <kbd dir="ltr" className="font-mono-code text-[10px] rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 text-slate-500">
                    Ctrl+Shift+T
                  </kbd>
                </button>
              )}

              {closedTabs.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 py-4 px-3 text-center text-[11px] text-slate-400">
                  {tr(
                    'تب بسته‌شده‌ای در سطل نیست. با Ctrl+Shift+T تب‌های بسته‌شده را سریع برگردانید.',
                    'Tab Trash is empty. Close a tab and press Ctrl+Shift+T anytime to reopen it.'
                  )}
                </p>
              ) : (
                <div className="space-y-1.5 max-h-52 overflow-y-auto pr-0.5">
                  {closedTabs.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => onReopenClosedTabEntry?.(entry.id)}
                      className={`w-full rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-[#12151C] hover:border-indigo-400 dark:hover:border-indigo-700 px-2.5 py-2 ${isEn ? 'text-left' : 'text-right'} transition-colors group`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-medium text-slate-800 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                          {entry.tab.title || entry.tab.url}
                        </span>
                        <span className="shrink-0 text-[10px] font-mono-code tabular-nums text-slate-400">
                          {new Date(entry.closedAt).toLocaleTimeString(isEn ? 'en-US' : 'fa-IR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <span dir="ltr" className="truncate text-[10.5px] font-mono-code text-slate-400">
                          {entry.tab.url}
                        </span>
                        {entry.groupSnapshot && (
                          <span className="inline-flex shrink-0 items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                            <Layers className="h-2.5 w-2.5" />
                            <span>{entry.groupSnapshot.title}</span>
                          </span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Named Session Snapshots */}
            <div className="space-y-2.5 pt-3 border-t border-slate-200/80 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {tr('نشست‌های ذخیره‌شده (مجموعه تب‌ها)', 'Saved Session Snapshots')}
              </div>

              {isGuestWorkspace ? (
                <p className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#12151C] px-3 py-2 text-[11px] text-slate-500 dark:text-slate-400">
                  {tr(
                    'در فضای مهمان (ناشناس) نشست‌ها ذخیره نمی‌شوند.',
                    'Sessions cannot be saved from an ephemeral Guest workspace.'
                  )}
                </p>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!onSaveSessionSnapshot) return;
                    onSaveSessionSnapshot(sessionNameInput);
                    setSessionNameInput('');
                  }}
                  className="flex gap-1.5"
                >
                  <input
                    type="text"
                    value={sessionNameInput}
                    onChange={(e) => setSessionNameInput(e.target.value)}
                    placeholder={tr(
                      `نام نشست (${openTabsCount} تب فعلی)...`,
                      `Session name (${openTabsCount} tabs)...`
                    )}
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 text-xs font-medium text-white transition-colors"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" />
                    <span>{tr('ذخیره', 'Save')}</span>
                  </button>
                </form>
              )}

              {savedSessions.length === 0 ? (
                <p className="text-[11px] text-slate-400 py-1">
                  {tr(
                    'هنوز نشستی ذخیره نکرده‌اید؛ تب‌های درس یا کار را نام‌گذاری و ذخیره کنید.',
                    'No saved snapshots yet. Save your current set of tabs under a custom name.'
                  )}
                </p>
              ) : (
                <div className="space-y-2">
                  {savedSessions.map((snap) => (
                    <div
                      key={snap.id}
                      className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-[#13161D] p-2.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {snap.name}
                          </div>
                          <div className="text-[10.5px] font-mono-code tabular-nums text-slate-400">
                            {tr(`${snap.tabs.length} تب`, `${snap.tabs.length} tabs`)} ·{' '}
                            {new Date(snap.createdAt).toLocaleDateString(isEn ? 'en-US' : 'fa-IR')}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteSavedSession?.(snap.id)}
                          aria-label={tr(`حذف نشست ${snap.name}`, `Delete session ${snap.name}`)}
                          className="p-1 rounded-md text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onRestoreSavedSession?.(snap.id, 'replace')}
                          className="flex-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 py-1 px-2 text-[11px] font-medium text-white transition-colors"
                        >
                          {tr('باز کردن', 'Open')}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRestoreSavedSession?.(snap.id, 'merge')}
                          className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] hover:bg-slate-100 dark:hover:bg-slate-800 py-1 px-2 text-[11px] font-medium text-slate-700 dark:text-slate-200 transition-colors"
                        >
                          {tr('افزودن به تب‌ها', 'Merge')}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 1. SCRATCHPAD */}
        {activeUtility === 'scratchpad' && (
          <div className="flex h-full flex-col gap-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tr(
                'یادداشت‌ها به‌صورت خودکار در حافظه مرورگر ذخیره می‌شوند.',
                'Notes are saved automatically in browser storage.'
              )}
            </p>
            <textarea
              value={scratchpad}
              onChange={(e) => onChangeScratchpad(e.target.value)}
              placeholder={tr(
                'یادداشت‌ها، لینک‌ها یا ایده‌های سریع خود را اینجا بنویسید...',
                'Write quick notes, links, or ideas here...'
              )}
              aria-label={tr('متن دفترچه یادداشت سریع', 'Quick scratchpad text')}
              className="flex-1 min-h-[280px] w-full resize-none rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] p-3 text-sm leading-relaxed text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
            />
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono-code">
              <span>{tr(`${scratchpad.length} کاراکتر`, `${scratchpad.length} chars`)}</span>
              <button
                type="button"
                onClick={() => onChangeScratchpad('')}
                className="text-rose-500 hover:underline font-sans"
              >
                {tr('پاک کردن', 'Clear')}
              </button>
            </div>
          </div>
        )}

        {/* 2. FOCUS TIMER */}
        {activeUtility === 'timer' && (
          <div className="flex flex-col items-center gap-5 pt-2">
            <div className="relative flex h-44 w-44 items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  className="text-slate-200 dark:text-slate-800"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 52}
                  strokeDashoffset={2 * Math.PI * 52 * (1 - progressRatio)}
                  className="text-indigo-600 dark:text-indigo-400 transition-all duration-300"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-semibold font-mono-code text-slate-900 dark:text-slate-100">
                  {formatTimerSeconds(timerRemaining)}
                </span>
                <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {timerRunning ? tr('در حال تمرکز', 'Focusing') : tr('آماده شروع', 'Ready')}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 w-full">
              {[
                { mins: 25, label: tr('۲۵ دقیقه', '25 min') },
                { mins: 15, label: tr('۱۵ دقیقه', '15 min') },
                { mins: 5, label: tr('۵ دقیقه', '5 min') },
              ].map((preset) => (
                <button
                  key={preset.mins}
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerDuration(preset.mins * 60);
                    setTimerRemaining(preset.mins * 60);
                  }}
                  className={`py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    timerDuration === preset.mins * 60
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 w-full">
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 hover:scale-[1.02] hover:shadow-sm py-2.5 text-xs font-medium text-white transition-all duration-200"
              >
                {timerRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                <span>{timerRunning ? tr('توقف', 'Pause') : tr('شروع تمرکز', 'Start Focus')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setTimerRemaining(timerDuration);
                }}
                aria-label={tr('بازنشانی تایمر', 'Reset timer')}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:scale-105 transition-all duration-200"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* 3. QUICK TRANSLATE & DETERMINISTIC ARABIC EXAM ANALYZER */}
        {activeUtility === 'translate' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {tr('حالت مترجم', 'Translator Mode')}
              </span>
              <div className="flex flex-wrap items-center gap-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setTargetLang('ar-exam');
                    setTranslatedText('');
                  }}
                  title={tr('نسخه آزمایشی — ممکن است اشتباه کند', 'Experimental — may make mistakes')}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                    targetLang === 'ar-exam'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  <span>{tr('عربی (امتحانی)', 'Arabic Exam')}</span>
                  <span
                    className={`inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[9.5px] font-bold leading-none ${
                      targetLang === 'ar-exam'
                        ? 'bg-amber-300/95 text-amber-950'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200'
                    }`}
                  >
                    <AlertTriangle className="h-2.5 w-2.5" />
                    {tr('آزمایشی', 'Beta')}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTargetLang('fa');
                    if (translateInput.trim()) handleTranslate(translateInput, 'fa');
                  }}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                    targetLang === 'fa'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  فارسی
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTargetLang('en');
                    if (translateInput.trim()) handleTranslate(translateInput, 'en');
                  }}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                    targetLang === 'en'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  English
                </button>
              </div>
            </div>

            {nationalInternetMode && (
              <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/75 dark:bg-emerald-950/25 px-3 py-2 flex items-start gap-2 text-[11px] leading-relaxed text-emerald-900 dark:text-emerald-200">
                <Wifi className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  {tr(
                    'شرایط نت ملی فعال است: مترجم به Google / MyMemory متصل نمی‌شود و فقط از واژه‌نامه آفلاین و تحلیل‌گر آفلاین عربی استفاده می‌کند.',
                    'National Net Mode is active: translator runs offline using the built-in dictionary & Arabic analyzer only.'
                  )}
                </div>
              </div>
            )}

            {nationalInternetMode && (
              <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/75 dark:bg-emerald-950/25 px-3 py-2 flex items-start gap-2 text-[11px] leading-relaxed text-emerald-900 dark:text-emerald-200">
                <Wifi className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  {tr(
                    'شرایط نت ملی فعال است: مترجم به Google / MyMemory متصل نمی‌شود و فقط از واژه‌نامه آفلاین و تحلیل‌گر آفلاین عربی استفاده می‌کند.',
                    'National Net Mode is active: translator runs offline using the built-in dictionary & Arabic analyzer only.'
                  )}
                </div>
              </div>
            )}

            {targetLang === 'ar-exam' && (
              <div dir="rtl" className="space-y-2 text-right">
                <div className="rounded-xl border border-amber-300/90 dark:border-amber-700/70 bg-amber-50/90 dark:bg-amber-950/35 px-3 py-2.5 flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="text-[11px] leading-relaxed text-amber-950 dark:text-amber-100">
                    <div className="font-bold">
                      {tr(
                        'هشدار: نسخه آزمایشی — به نتایج آن کاملاً اعتماد نکنید!',
                        'Beta warning: verify Arabic grammar results with your textbook.'
                      )}
                    </div>
                    <p className="mt-0.5 text-amber-900/90 dark:text-amber-200/90">
                      این بخش هنوز در حال توسعه و رفع باگ است و{' '}
                      <strong>ممکن است اشتباه کند</strong> (در تشخیص صیغه، باب، ریشه یا ترجمه).
                      برای امتحان حتماً پاسخ‌ها را با کتاب درسی، جزوه یا معلم بررسی کنید.
                    </p>
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/70 dark:bg-emerald-950/25 px-3 py-2 flex items-start gap-2">
                  <GraduationCap className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div className="text-[11px] leading-relaxed text-emerald-900 dark:text-emerald-200">
                    تحلیل‌گر <strong>آفلاین و ۱۰۰٪ بدون هوش مصنوعی</strong> برای تمرین عربی: با
                    وارد کردن <strong>یک کلمه</strong>، صیغه، ریشه، باب، وزن، ضمایر، نقش و نکات
                    رفع اشکال را ببینید.
                  </div>
                </div>
              </div>
            )}

            <textarea
              value={translateInput}
              dir={targetLang === 'ar-exam' ? 'rtl' : 'auto'}
              onChange={(e) => {
                onChangeTranslateInput(e.target.value);
                if (targetLang === 'ar-exam' && translatedText) {
                  setTranslatedText('');
                }
              }}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault();
                  if (targetLang !== 'ar-exam') handleTranslate();
                }
              }}
              placeholder={
                targetLang === 'ar-exam'
                  ? tr(
                      'یک کلمه یا جمله عربی بنویسید (با یا بدون اعراب)، مثلاً: يَكتُبونَ، اِستَغفِروا، لَم يَذهَبْ، ضُرِبَ...',
                      'Enter an Arabic word or sentence (e.g. يَكتُبونَ, اِستَغفِروا)...'
                    )
                  : tr(
                      'متن را بنویسید یا در صفحه وب انتخاب کنید...',
                      'Type text or select words on any page...'
                    )
              }
              aria-label={tr('متن برای ترجمه', 'Text to translate')}
              rows={targetLang === 'ar-exam' ? 3 : 4}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] p-3 text-sm text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
            />

            {targetLang === 'ar-exam' ? (
              <div className="space-y-3">
                {/* Quick Sample Chips */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>نمونه‌های آماده امتحانی (کلیک کنید):</span>
                    {translateInput.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          onChangeTranslateInput('');
                          setTranslatedText('');
                        }}
                        className="text-rose-500 hover:underline"
                      >
                        پاک کردن
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ARABIC_EXAM_QUICK_EXAMPLES.map((sample) => (
                      <button
                        key={sample}
                        type="button"
                        onClick={() => {
                          onChangeTranslateInput(sample);
                          setTranslatedText('');
                        }}
                        className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
                          translateInput.trim() === sample
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                            : 'border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#12151C] text-slate-700 dark:text-slate-200 hover:border-emerald-400'
                        }`}
                      >
                        {sample}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Deterministic Analysis Output */}
                {arabicAnalysis && (
                  <div className="space-y-3">
                    {/* 1. Final Exam Translation */}
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#12151C] p-3 space-y-2">
                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>
                            {arabicAnalysis.mode === 'word'
                              ? 'ترجمه تقریبی و امتحانی کلمه (آزمایشی)'
                              : 'ترجمه تحت‌اللفظی و امتحانی جمله (آزمایشی)'}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard
                              ?.writeText(arabicAnalysis.examTranslationFa)
                              .catch(() => {});
                            setCopiedTranslation(true);
                            window.setTimeout(() => setCopiedTranslation(false), 1800);
                          }}
                          className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          {copiedTranslation ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          <span>{copiedTranslation ? 'کپی شد' : 'کپی'}</span>
                        </button>
                      </div>

                      <div className="text-sm font-semibold leading-relaxed text-slate-900 dark:text-slate-100">
                        {arabicAnalysis.examTranslationFa}
                      </div>

                      {arabicAnalysis.mode === 'sentence' && (
                        <div className="pt-1 border-t border-slate-200/70 dark:border-slate-800 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                          {arabicAnalysis.literalFlowFa}
                        </div>
                      )}

                      <div className="pt-1 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleTranslate(translateInput, 'ar-exam', 'ar')}
                          disabled={translating || nationalInternetMode}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#171A22] px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
                        >
                          <Languages className="h-3 w-3 text-indigo-500" />
                          <span>
                            {nationalInternetMode
                              ? 'ترجمه آنلاین در شرایط نت ملی متوقف است (تحلیلگر آفلاین فعال)'
                              : translating
                                ? 'در حال دریافت...'
                                : 'ترجمه آنلاین جمله کامل (کمکی، بدون AI)'}
                          </span>
                        </button>
                      </div>

                      {translatedText && (
                        <div className="rounded-lg border border-indigo-200/70 dark:border-indigo-900/50 bg-indigo-50/50 dark:bg-indigo-950/20 p-2 text-xs leading-relaxed text-slate-800 dark:text-slate-100">
                          <span className="text-[10.5px] font-semibold text-indigo-600 dark:text-indigo-400 block mb-0.5">
                            ترجمه آنلاین جمله:
                          </span>
                          {translatedText}
                        </div>
                      )}
                    </div>

                    {/* 2. Sentence-level Exam Rules */}
                    {arabicAnalysis.sentenceRules.length > 0 && (
                      <div className="rounded-xl border border-amber-200/90 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/20 p-3 space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                          <AlertCircle className="h-3.5 w-3.5" />
                          <span>نکات طلایی و رفع اشکال جمله</span>
                        </div>
                        <div className="space-y-2">
                          {arabicAnalysis.sentenceRules.map((rule, rIdx) => (
                            <div
                              key={`${rule.title}-${rIdx}`}
                              className="rounded-lg bg-white/80 dark:bg-[#171A22]/80 border border-amber-200/60 dark:border-amber-900/40 p-2 space-y-1"
                            >
                              <div className="text-[11px] font-bold text-amber-900 dark:text-amber-200">
                                {rule.title}
                              </div>
                              <div className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                                {rule.explanation}
                              </div>
                              <div className="text-[10.5px] font-medium text-emerald-700 dark:text-emerald-400">
                                {rule.matchedText}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 3. Detailed Word-by-Word Morphological Cards */}
                    <div className="space-y-2.5">
                      <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        تحلیل دقیق صرفی و نحوی ({arabicAnalysis.words.length} واژه)
                      </div>

                      {arabicAnalysis.words.map((word, wIdx) => {
                        const isTableOpen = Boolean(expandedTables[wIdx]);
                        return (
                          <div
                            key={`${word.original}-${wIdx}`}
                            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#13161D] p-3 space-y-2.5"
                          >
                            {/* Word Header */}
                            <div className="flex items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                              <div>
                                <div className="text-base font-bold text-slate-900 dark:text-slate-100">
                                  {word.original}
                                </div>
                                <div className="mt-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                                  معنی: {word.translationFa}
                                </div>
                              </div>
                              <span className="rounded-md bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/70 dark:border-indigo-900/50 px-2 py-0.5 text-[10.5px] font-medium text-indigo-700 dark:text-indigo-300 shrink-0">
                                {word.categoryLabelFa}
                              </span>
                            </div>

                            {/* Prefixes & Attached Pronouns Breakdown */}
                            {(word.prefixes.length > 0 || word.attachedPronoun) && (
                              <div className="flex flex-wrap gap-1.5">
                                {word.prefixes.map((pr, pIdx) => (
                                  <span
                                    key={`${pr.text}-${pIdx}`}
                                    className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10.5px] text-slate-700 dark:text-slate-200"
                                  >
                                    پیشوند «{pr.text}» ({pr.grammaticalRole}
                                    {pr.meaningFa ? `: ${pr.meaningFa}` : ''})
                                  </span>
                                ))}
                                {word.attachedPronoun && (
                                  <span className="rounded-md bg-purple-50 dark:bg-purple-950/40 border border-purple-200/70 dark:border-purple-900/50 px-2 py-0.5 text-[10.5px] text-purple-800 dark:text-purple-300">
                                    {word.attachedPronoun.label} —{' '}
                                    {word.category === 'verb'
                                      ? word.attachedPronoun.roleWithVerb
                                      : word.category === 'particle'
                                        ? word.attachedPronoun.roleWithPrep
                                        : word.attachedPronoun.roleWithNoun}
                                  </span>
                                )}
                              </div>
                            )}

                            {/* Verb Full Morphological Breakdown */}
                            {word.verb && (
                              <div className="space-y-2">
                                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                                  <div className="rounded-lg bg-slate-50 dark:bg-[#171A22] p-2">
                                    <div className="text-[10px] text-slate-400">صیغه فعل</div>
                                    <div className="font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                                      صیغه {word.verb.sighahNo}: {word.verb.sighahLabel}
                                    </div>
                                  </div>
                                  <div className="rounded-lg bg-slate-50 dark:bg-[#171A22] p-2">
                                    <div className="text-[10px] text-slate-400">فاعل / ضمیر</div>
                                    <div className="font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                                      {word.verb.pronounFa} ({word.verb.numberLabel})
                                    </div>
                                  </div>
                                  <div className="rounded-lg bg-slate-50 dark:bg-[#171A22] p-2">
                                    <div className="text-[10px] text-slate-400">ریشه ثلاثی</div>
                                    <div className="font-bold text-indigo-700 dark:text-indigo-300 mt-0.5">
                                      {word.verb.rootLetters}
                                    </div>
                                  </div>
                                  <div className="rounded-lg bg-slate-50 dark:bg-[#171A22] p-2">
                                    <div className="text-[10px] text-slate-400">باب و وزن</div>
                                    <div className="font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                                      {word.verb.babNameFa} ({word.verb.wazn})
                                    </div>
                                  </div>
                                  <div className="rounded-lg bg-slate-50 dark:bg-[#171A22] p-2">
                                    <div className="text-[10px] text-slate-400">زمان و معلوم/مجهول</div>
                                    <div className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                                      {word.verb.tenseLabelFa} · {word.verb.voiceLabelFa}
                                    </div>
                                  </div>
                                  <div className="rounded-lg bg-slate-50 dark:bg-[#171A22] p-2">
                                    <div className="text-[10px] text-slate-400">سلامت و اعلال</div>
                                    <div className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                                      {word.verb.weakType}
                                    </div>
                                  </div>
                                </div>

                                <div className="rounded-lg bg-indigo-50/60 dark:bg-indigo-950/20 px-2.5 py-1.5 text-[10.5px] leading-relaxed text-slate-700 dark:text-slate-300">
                                  <strong>فرمول باب:</strong> {word.verb.babFormula} —{' '}
                                  {word.verb.babMeaningNote}
                                </div>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedTables((prev) => ({
                                      ...prev,
                                      [wIdx]: !prev[wIdx],
                                    }))
                                  }
                                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/25 py-1.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/70 dark:hover:bg-indigo-950/40 transition-colors"
                                >
                                  <Table2 className="h-3.5 w-3.5" />
                                  <span>
                                    {isTableOpen
                                      ? 'بستن جدول صرف ۱۴ صیغه'
                                      : 'نمایش صرف کامل ۱۴ صیغه این فعل'}
                                  </span>
                                </button>

                                {isTableOpen && (
                                  <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                                    <table className="w-full text-[10.5px] text-right">
                                      <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                        <tr>
                                          <th className="px-1.5 py-1">#</th>
                                          <th className="px-1.5 py-1">ضمیر</th>
                                          <th className="px-1.5 py-1">ماضی</th>
                                          <th className="px-1.5 py-1">مضارع</th>
                                          <th className="px-1.5 py-1">امر</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {word.verb.conjugationTable.map((row) => {
                                          const isCurrent = row.sighahNo === word.verb?.sighahNo;
                                          return (
                                            <tr
                                              key={row.sighahNo}
                                              className={`border-t border-slate-100 dark:border-slate-800 ${
                                                isCurrent
                                                  ? 'bg-emerald-50 dark:bg-emerald-950/35 font-bold text-emerald-900 dark:text-emerald-200'
                                                  : 'text-slate-700 dark:text-slate-300'
                                              }`}
                                            >
                                              <td className="px-1.5 py-1">{row.sighahNo}</td>
                                              <td className="px-1.5 py-1 whitespace-nowrap">
                                                {row.pronounFa}
                                              </td>
                                              <td className="px-1.5 py-1 whitespace-nowrap">
                                                {row.madi}
                                              </td>
                                              <td className="px-1.5 py-1 whitespace-nowrap">
                                                {row.mudari}
                                              </td>
                                              <td className="px-1.5 py-1 whitespace-nowrap">
                                                {row.amrOrNahy}
                                              </td>
                                            </tr>
                                          );
                                        })}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Noun Full Morphological Breakdown */}
                            {word.noun && (
                              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                                <div className="rounded-lg bg-slate-50 dark:bg-[#171A22] p-2">
                                  <div className="text-[10px] text-slate-400">ساختار و مشتق</div>
                                  <div className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5">
                                    {word.noun.derivationFa}
                                  </div>
                                </div>
                                <div className="rounded-lg bg-slate-50 dark:bg-[#171A22] p-2">
                                  <div className="text-[10px] text-slate-400">تعداد و جنس</div>
                                  <div className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5">
                                    {word.noun.numberLabel} · {word.noun.genderLabel}
                                  </div>
                                </div>
                                <div className="rounded-lg bg-slate-50 dark:bg-[#171A22] p-2 col-span-2">
                                  <div className="text-[10px] text-slate-400">اعراب، معرفه/نکره و نقش</div>
                                  <div className="text-slate-700 dark:text-slate-200 mt-0.5 leading-relaxed">
                                    {word.noun.definiteness} — {word.noun.caseHint}
                                    {word.noun.rootGuess ? ` (ریشه: ${word.noun.rootGuess})` : ''}
                                  </div>
                                </div>
                              </div>
                            )}

                            {/* Role Hint + Alternate Exam Interpretations + Exam Trap Notes */}
                            {!word.verb && !word.noun && (
                              <div className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                                <strong>نقش دستوری:</strong> {word.grammaticalRoleHint}
                              </div>
                            )}

                            {word.alternateMeanings.length > 0 && (
                              <div className="rounded-lg bg-slate-50 dark:bg-[#171A22] px-2.5 py-1.5 text-[10.5px] leading-relaxed text-slate-600 dark:text-slate-300">
                                <strong>احتمالات دیگر در امتحان:</strong>{' '}
                                {word.alternateMeanings.join(' | ')}
                              </div>
                            )}

                            {word.examNotes.length > 0 && (
                              <div className="space-y-1">
                                {word.examNotes.map((note, nIdx) => (
                                  <div
                                    key={nIdx}
                                    className="rounded-lg bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 px-2.5 py-1.5 text-[10.5px] leading-relaxed text-amber-900 dark:text-amber-200"
                                  >
                                    {note}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 4. Quick Exam Cheatsheet Accordion */}
                <details className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#12151C]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 select-none">
                    <span className="inline-flex items-center gap-1.5">
                      <HelpCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>تقلب‌نامه سریع رفع اشکال امتحان عربی</span>
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400 transition-transform duration-200 group-open:rotate-180" />
                  </summary>
                  <div className="space-y-2 border-t border-slate-200/70 dark:border-slate-800 p-3">
                    {ARABIC_EXAM_CHEATSHEET.map((item) => (
                      <div
                        key={item.title}
                        className="rounded-lg bg-white dark:bg-[#171A22] border border-slate-200/70 dark:border-slate-800 p-2.5 space-y-1"
                      >
                        <div className="text-[11px] font-bold text-slate-900 dark:text-slate-100">
                          {item.title}
                        </div>
                        <div className="text-[10.5px] leading-relaxed text-slate-600 dark:text-slate-300">
                          {item.rule}
                        </div>
                        <div className="text-[10.5px] font-medium text-emerald-700 dark:text-emerald-400">
                          مثال: {item.example}
                        </div>
                      </div>
                    ))}
                  </div>
                </details>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleTranslate()}
                  disabled={translating || !translateInput.trim()}
                  className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 hover:scale-[1.02] hover:shadow-sm py-2 text-xs font-medium text-white transition-all duration-200 disabled:opacity-50"
                >
                  <Languages className="h-4 w-4" />
                  <span>{translating ? tr('در حال ترجمه...', 'Translating...') : tr('ترجمه سریع', 'Quick Translate')}</span>
                </button>

                {translatedText && (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#12151C] p-3 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>{tr('نتیجه ترجمه', 'Translation')}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(translatedText).catch(() => {});
                          setCopiedTranslation(true);
                          window.setTimeout(() => setCopiedTranslation(false), 1800);
                        }}
                        aria-label={tr('کپی ترجمه', 'Copy translation')}
                        className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        {copiedTranslation ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        <span>{copiedTranslation ? tr('کپی شد', 'Copied') : tr('کپی', 'Copy')}</span>
                      </button>
                    </div>
                    <div
                      dir={targetLang === 'en' ? 'ltr' : 'rtl'}
                      className={`text-sm leading-relaxed text-slate-800 dark:text-slate-100 ${
                        targetLang === 'en' ? 'text-left' : 'text-right'
                      }`}
                    >
                      {translatedText}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* 4. DOWNLOADS MANAGER */}
        {activeUtility === 'downloads' && (
          <div className="flex flex-col gap-3">
            {downloads.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800/80 text-slate-400">
                  <Download className="h-5 w-5" />
                </div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {tr('هنوز فایلی دانلود نشده است', 'No downloads yet')}
                </p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-relaxed max-w-[210px]">
                  {tr(
                    'فایل‌هایی که از وب دانلود می‌کنید به‌صورت خودکار اینجا نمایش داده می‌شوند.',
                    'Files you download from the web will appear here automatically.'
                  )}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {downloads.map((item) => {
                  const pct =
                    item.totalBytes > 0
                      ? Math.min(100, Math.round((item.receivedBytes / item.totalBytes) * 100))
                      : 0;
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#12151C] p-3 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                            {item.filename}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500 font-mono-code">
                            {formatBytes(item.receivedBytes)} / {formatBytes(item.totalBytes)} · {pct}%
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {item.state === 'progressing' && (
                            <button
                              type="button"
                              onClick={() => onPauseDownload(item.id)}
                              aria-label={tr('توقف دانلود', 'Pause download')}
                              className="p-1 rounded-md text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
                            >
                              <Pause className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {item.state === 'paused' && (
                            <button
                              type="button"
                              onClick={() => onResumeDownload(item.id)}
                              aria-label={tr('ادامه دانلود', 'Resume download')}
                              className="p-1 rounded-md text-indigo-600 hover:bg-slate-200 dark:hover:bg-slate-800"
                            >
                              <Play className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {(item.state === 'progressing' || item.state === 'paused') && (
                            <button
                              type="button"
                              onClick={() => onCancelDownload(item.id)}
                              aria-label={tr('لغو دانلود', 'Cancel download')}
                              className="p-1 rounded-md text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                        <div
                          style={{ width: `${pct}%` }}
                          className={`h-full transition-all duration-200 ${
                            item.state === 'cancelled'
                              ? 'bg-rose-500'
                              : item.state === 'completed'
                                ? 'bg-emerald-500'
                                : 'bg-indigo-600'
                          }`}
                        />
                      </div>

                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {item.state === 'completed' && tr('تکمیل شد', 'Completed')}
                        {item.state === 'paused' && tr('متوقف شده', 'Paused')}
                        {item.state === 'cancelled' && tr('لغو شد', 'Canceled')}
                        {item.state === 'progressing' && tr('در حال دریافت...', 'Downloading...')}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 5. BOOKMARKS */}
        {activeUtility === 'bookmarks' && (
          <div className="space-y-2">
            {bookmarks.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                {tr('بوکمارکی ذخیره نشده است.', 'No bookmarks saved.')}
              </p>
            ) : (
              bookmarks.map((bm) => {
                const title = getLocalizedBookmarkTitle(bm, language);
                return (
                <div
                  key={bm.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 dark:border-slate-800 p-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onNavigate(bm.url)}
                    className={`min-w-0 flex-1 ${isEn ? 'text-left' : 'text-right'}`}
                  >
                    <div className="truncate text-xs font-medium text-slate-800 dark:text-slate-100">
                      {title}
                    </div>
                    <div className="truncate text-[11px] text-slate-400 font-mono-code" dir="ltr">
                      {bm.url}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveBookmark(bm.id)}
                    aria-label={tr(`حذف بوکمارک ${title}`, `Remove bookmark ${title}`)}
                    className="p-1 rounded-md text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                );
              })
            )}
          </div>
        )}

        {/* 6. HISTORY */}
        {activeUtility === 'history' && (
          <div className="space-y-3">
            {history.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 py-1.5 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
              >
                {tr('پاک‌سازی کامل تاریخچه', 'Clear all history')}
              </button>
            )}
            {history.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                {tr('تاریخچه مرور خالی است.', 'Browsing history is empty.')}
              </p>
            ) : (
              <div className="space-y-1.5">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.url)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 ${isEn ? 'text-left' : 'text-right'} hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors`}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium text-slate-800 dark:text-slate-100">
                        {item.title}
                      </div>
                      <div className="truncate text-[11px] text-slate-400 font-mono-code" dir="ltr">
                        {item.url}
                      </div>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 7. CHROME EXTENSIONS & SEPANJ WEB STORE */}
        {activeUtility === 'extensions' && (
          <div className="space-y-4">
            {onOpenSepanjStore && (
              <div className="rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 bg-indigo-50/60 dark:bg-indigo-950/25 p-3 space-y-2.5">
                <div>
                  <div className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                    {tr('سپنج وب استور', 'Sepanj Web Store')}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                    {tr(
                      'بیش از ۳۰ افزونه درسی (جدول تناوبی، ریاضی، فیزیک، زیست)، بازی‌های سه‌بعدی و ابزار آفلاین.',
                      '30+ offline study extensions (periodic table, math, physics, biology), 3D games, and utilities.'
                    )}
                  </p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenSepanjStore('store')}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 py-2 px-3 text-xs font-semibold text-white transition-colors"
                  >
                    <Store className="h-3.5 w-3.5" />
                    <span>{tr('باز کردن سپنج وب استور (۳۲ افزونه)', 'Open Sepanj Web Store (32 apps)')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenSepanjStore('dev-guide')}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800/80 bg-white dark:bg-[#181B22] hover:bg-indigo-50 dark:hover:bg-indigo-950/40 py-1.5 px-3 text-[11px] font-medium text-indigo-700 dark:text-indigo-300 transition-colors"
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    <span>{tr('راهنمای کدنویسی و ساخت افزونه با AI', 'Extension Developer Guide')}</span>
                  </button>
                </div>
              </div>
            )}

            <details className="group rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/60 dark:bg-[#12151C]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 select-none">
                <span>{tr('نصب افزونه کروم (فروشگاه / CRX / آنپک)', 'Install Chrome Extension (Store / CRX / Unpacked)')}</span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400 transition-transform duration-200 group-open:rotate-180" />
              </summary>
              <div className="space-y-2.5 px-3 pb-3 pt-1 border-t border-slate-200/70 dark:border-slate-800">
                {nationalInternetMode && (
                  <div className="rounded-lg border border-amber-200/90 dark:border-amber-900/50 bg-amber-50/80 dark:bg-amber-950/30 p-2 text-[11px] leading-relaxed text-amber-900 dark:text-amber-200 flex items-start justify-between gap-2">
                    <span>
                      {tr(
                        'در شرایط نت ملی نصب آنلاین از فروشگاه کروم متوقف است. ۳۲ ابزار سپنج وب استور و فایل‌های .crx کاملاً آفلاین کار می‌کنند.',
                        'Chrome Web Store downloads are paused in National Net Mode. All 32 Sepanj Web Store apps and local .crx files work offline.'
                      )}
                    </span>
                    {onOpenNationalSettings && (
                      <button
                        type="button"
                        onClick={onOpenNationalSettings}
                        className="shrink-0 underline font-medium text-amber-800 dark:text-amber-300"
                      >
                        {tr('تنظیمات', 'Settings')}
                      </button>
                    )}
                  </div>
                )}
                <form onSubmit={handleInstallStoreExt} className="space-y-1.5">
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={storeInput}
                      onChange={(e) => setStoreInput(e.target.value)}
                      placeholder={tr('لینک یا شناسه Chrome Web Store...', 'Chrome Web Store URL or ID...')}
                      dir="ltr"
                      disabled={extInstalling || nationalInternetMode}
                      className="min-w-0 flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#171A22] px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none disabled:opacity-60"
                    />
                    <button
                      type="submit"
                      disabled={extInstalling || nationalInternetMode}
                      aria-label={tr('نصب افزونه از فروشگاه کروم', 'Install extension from Chrome Web Store')}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60"
                    >
                      {extInstalling ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Plus className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {extError && <p className="text-[11px] text-rose-500">{extError}</p>}
                </form>

                <div className="grid grid-cols-2 gap-1.5">
                  {onInstallExtensionFromCrxDialog ? (
                    <button
                      type="button"
                      disabled={extInstalling}
                      onClick={handleElectronCrxDialog}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#171A22] py-1.5 px-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-60"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>{tr('فایل crx.', '.crx file')}</span>
                    </button>
                  ) : (
                    <label className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#171A22] py-1.5 px-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors">
                      <Upload className="h-3.5 w-3.5" />
                      <span>{tr('فایل crx.', '.crx file')}</span>
                      <input
                        type="file"
                        accept=".crx,.zip"
                        onChange={handleCrxFileUpload}
                        className="sr-only"
                      />
                    </label>
                  )}
                  <button
                    type="button"
                    disabled={extInstalling}
                    onClick={handleLoadUnpacked}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#171A22] py-1.5 px-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-60"
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    <span>{tr('پوشه آنپک', 'Unpacked')}</span>
                  </button>
                </div>
              </div>
            </details>

            <div className="space-y-2.5 pt-1">
              {extensions.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 py-7 px-4 text-center space-y-1.5">
                  <Puzzle className="mx-auto h-5 w-5 text-slate-400" />
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {tr('هنوز افزونه‌ای نصب نشده است', 'No extensions installed yet')}
                  </p>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-relaxed">
                    {tr(
                      'از سپنج وب استور یا بخش نصب افزونه کروم در بالا استفاده کنید.',
                      'Use the Sepanj Web Store or Chrome extension installer above.'
                    )}
                  </p>
                </div>
              ) : (
                extensions.map((ext) => {
                return (
                  <div
                    key={ext.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2 bg-slate-50/40 dark:bg-[#13161D]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {ext.iconDataUrl ? (
                          <img
                            src={ext.iconDataUrl}
                            alt=""
                            className="h-7 w-7 rounded-lg shrink-0 object-contain"
                          />
                        ) : (
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
                            <Puzzle className="h-4 w-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {ext.name}
                          </div>
                          <div className="text-[10.5px] text-slate-400 font-mono-code">
                            v{ext.version} · {ext.source}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onTogglePinExtension(ext.id)}
                          aria-label={ext.pinned ? tr('برداشتن از نوار ابزار', 'Unpin from toolbar') : tr('سنجاق به نوار ابزار', 'Pin to toolbar')}
                          title={ext.pinned ? tr('برداشتن از نوار بالا', 'Unpin from top bar') : tr('سنجاق به نوار بالا', 'Pin to top bar')}
                          className={`p-1 rounded-md transition-colors ${
                            ext.pinned
                              ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40'
                              : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                          }`}
                        >
                          {ext.pinned ? (
                            <Pin className="h-3.5 w-3.5" />
                          ) : (
                            <PinOff className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveExtension(ext.id)}
                          aria-label={tr(`حذف افزونه ${ext.name}`, `Remove extension ${ext.name}`)}
                          className="p-1 rounded-md text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                      {ext.description}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        disabled={!ext.enabled}
                        onClick={() => onOpenExtensionPopup(ext)}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 hover:scale-[1.02] py-1.5 px-2.5 text-[11px] font-medium text-white shadow-2xs transition-all duration-200 disabled:opacity-40"
                      >
                        <AppWindow className="h-3.5 w-3.5" />
                        <span>{tr('باز کردن صفحه افزونه', 'Open extension')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleExtension(ext.id)}
                        aria-pressed={ext.enabled}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${
                          ext.enabled
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-900/60'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                        }`}
                      >
                        {ext.enabled ? tr('فعال', 'Enabled') : tr('غیرفعال', 'Disabled')}
                      </button>
                    </div>
                  </div>
                );
              })
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
