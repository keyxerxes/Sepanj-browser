import { useState, useEffect } from 'react';
import {
  X,
  Shield,
  Laptop,
  Camera,
  Mic,
  Trash2,
  Plus,
  Check,
  Sun,
  Moon,
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  Search,
  Ban,
  LayoutGrid,
  Gauge,
  Info,
  RefreshCw,
  Download,
  ExternalLink,
  Sparkles,
  AlertCircle,
  Cpu,
  Zap,
  MoonStar,
  Globe,
  Wifi,
} from 'lucide-react';
import type {
  PrivacySettings,
  SpoofProfile,
  CameraPolicy,
  MicPolicy,
  MicDegradeIntensity,
  ThemeMode,
  SavedPasswordItem,
  ToolbarLayoutConfig,
  AppUpdateState,
  PerformanceSettings,
  PerformancePreset,
  BossModeSettings,
  NationalSearchEngine,
  StartupSessionMode,
} from '../types/browser';
import {
  SPOOF_PRESETS,
  NATIONAL_SEARCH_ENGINES,
  formatBytes,
  validateCustomBlockedDomain,
} from '../utils/browserEngine';
import { applyPerformancePreset } from '../utils/performanceControl';
import { ToolbarCustomizer } from './ToolbarCustomizer';
import { ReleaseNotesView } from './ReleaseNotesView';
import { EXTENDED_LANGUAGES, isExtendedLanguage, useI18n } from '../i18n';
import {
  getLocalizedCameraPolicyMeta,
  getLocalizedSpoofLabel,
} from '../i18n/dictionaries/catalog';

export type SettingsTab =
  | 'toolbar'
  | 'media'
  | 'datasaver'
  | 'performance'
  | 'passwords'
  | 'appearance'
  | 'national'
  | 'privacy'
  | 'spoof'
  | 'about';

interface SettingsModalProps {
  open: boolean;
  initialTab?: SettingsTab;
  theme: ThemeMode;
  forceDark: boolean;
  privacy: PrivacySettings;
  spoofProfile: SpoofProfile;
  cameraPolicy: CameraPolicy;
  micPolicy: MicPolicy;
  micIntensity: MicDegradeIntensity;
  toolbarLayout: ToolbarLayoutConfig;
  savedPasswords: SavedPasswordItem[];
  neverSaveOrigins: string[];
  blockedHitCount: number;
  dataSavedStats?: { requests: number; kb: number };
  onClose: () => void;
  onToggleTheme: () => void;
  onToggleForceDark: () => void;
  onUpdatePrivacy: (next: PrivacySettings) => void;
  onUpdateSpoof: (next: SpoofProfile) => void;
  onUpdateMediaPolicies: (
    camera: CameraPolicy,
    mic: MicPolicy,
    intensity: MicDegradeIntensity
  ) => void;
  onUpdateToolbarLayout: (next: ToolbarLayoutConfig) => void;
  onSavePassword: (payload: { origin: string; username: string; password: string }) => void;
  onDeletePassword: (id: string) => void;
  onRemoveNeverSaveOrigin: (origin: string) => void;
  onClearDataNow: () => void;
  performance: PerformanceSettings;
  bossMode: BossModeSettings;
  sleepingTabsCount?: number;
  openTabsCount?: number;
  onUpdatePerformance: (next: PerformanceSettings) => void;
  onUpdateBossMode: (next: BossModeSettings) => void;
  onReclaimMemoryNow?: () => Promise<{ sleptCount: number }>;
  startupMode?: StartupSessionMode;
  onUpdateStartupMode?: (mode: StartupSessionMode) => void;
  updateState?: AppUpdateState;
  isElectron?: boolean;
  onCheckForUpdates?: () => void;
  onDownloadUpdate?: () => void;
  onInstallUpdate?: () => void;
  onOpenReleasePage?: (url?: string) => void;
  onOpenWhatsNew?: () => void;
}

export function SettingsModal({
  open,
  initialTab = 'toolbar',
  theme,
  forceDark,
  privacy,
  spoofProfile,
  cameraPolicy,
  micPolicy,
  micIntensity,
  toolbarLayout,
  savedPasswords,
  neverSaveOrigins,
  blockedHitCount,
  dataSavedStats = { requests: 0, kb: 0 },
  onClose,
  onToggleTheme,
  onToggleForceDark,
  onUpdatePrivacy,
  onUpdateSpoof,
  onUpdateMediaPolicies,
  onUpdateToolbarLayout,
  onSavePassword,
  onDeletePassword,
  onRemoveNeverSaveOrigin,
  onClearDataNow,
  performance,
  bossMode,
  sleepingTabsCount = 0,
  openTabsCount = 1,
  onUpdatePerformance,
  onUpdateBossMode,
  onReclaimMemoryNow,
  startupMode = 'clean-with-restore',
  onUpdateStartupMode,
  updateState,
  isElectron = false,
  onCheckForUpdates,
  onDownloadUpdate,
  onInstallUpdate,
  onOpenReleasePage,
  onOpenWhatsNew,
}: SettingsModalProps) {
  const {
    language,
    isEn,
    dir,
    tr,
    setLanguage,
    additionalLanguagesEnabled,
    setAdditionalLanguagesEnabled,
  } = useI18n();
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [notesLang, setNotesLang] = useState<'fa' | 'en'>(isEn ? 'en' : 'fa');
  const [domainInput, setDomainInput] = useState('');
  const [domainError, setDomainError] = useState('');
  const [customUa, setCustomUa] = useState(spoofProfile.userAgent);
  const [customPlatform, setCustomPlatform] = useState(spoofProfile.platform);
  const [clearedBanner, setClearedBanner] = useState(false);
  const [reclaimStatus, setReclaimStatus] = useState<string>('');

  // Passwords Manager state
  const [pwSearch, setPwSearch] = useState('');
  const [revealedPwIds, setRevealedPwIds] = useState<Record<string, boolean>>({});
  const [copiedPwId, setCopiedPwId] = useState<string | null>(null);
  const [newPwOrigin, setNewPwOrigin] = useState('');
  const [newPwUser, setNewPwUser] = useState('');
  const [newPwPass, setNewPwPass] = useState('');
  const [pwFormError, setPwFormError] = useState('');

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

  useEffect(() => {
    setCustomUa(spoofProfile.userAgent);
    setCustomPlatform(spoofProfile.platform);
  }, [spoofProfile.userAgent, spoofProfile.platform]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleAddBlockedDomain = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateCustomBlockedDomain(domainInput, privacy.customBlockedDomains);
    if (!res.ok) {
      setDomainError(
        res.error === 'لطفاً یک دامنه معتبر وارد کنید.'
          ? tr(res.error, 'Please enter a valid domain.')
          : res.error === 'فرمت دامنه معتبر نیست (مثلاً example.com).'
            ? tr(res.error, 'Invalid domain format (e.g. example.com).')
            : res.error === 'این دامنه قبلاً به لیست سیاه اضافه شده است.'
              ? tr(res.error, 'This domain is already in the blocklist.')
              : res.error
      );
      return;
    }
    setDomainError('');
    onUpdatePrivacy({
      ...privacy,
      customBlockedDomains: [res.domain, ...privacy.customBlockedDomains],
    });
    setDomainInput('');
  };

  const handleRemoveBlockedDomain = (domain: string) => {
    onUpdatePrivacy({
      ...privacy,
      customBlockedDomains: privacy.customBlockedDomains.filter((d) => d !== domain),
    });
  };

  const handleApplyCustomSpoof = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUa.trim()) return;
    onUpdateSpoof({
      id: 'custom',
      label: tr('مشخصات دلخواه', 'Custom Profile'),
      userAgent: customUa.trim(),
      platform: customPlatform.trim() || 'Win32',
      chPlatform: customPlatform.includes('Mac')
        ? 'macOS'
        : customPlatform.includes('Linux')
          ? 'Linux'
          : 'Windows',
      platformVersion: '15.0.0',
      brands: [{ brand: 'Chromium', version: '132' }],
    });
  };

  const handleManualAddPassword = (e: React.FormEvent) => {
    e.preventDefault();
    const rawOrigin = newPwOrigin.trim();
    const user = newPwUser.trim();
    const pass = newPwPass;
    if (!rawOrigin || !user || !pass) {
      setPwFormError(
        tr(
          'آدرس سایت، نام کاربری و رمز عبور هر سه الزامی هستند.',
          'Site address, username, and password are all required.'
        )
      );
      return;
    }
    let normalizedOrigin = rawOrigin;
    try {
      const parsed = new URL(
        /^https?:\/\//i.test(rawOrigin) ? rawOrigin : `https://${rawOrigin}`
      );
      normalizedOrigin = parsed.origin;
    } catch {
      setPwFormError(
        tr(
          'آدرس سایت معتبر نیست (مثلاً github.com یا https://site.ir).',
          'Invalid site URL (e.g. github.com or https://example.com).'
        )
      );
      return;
    }
    setPwFormError('');
    onSavePassword({ origin: normalizedOrigin, username: user, password: pass });
    setNewPwOrigin('');
    setNewPwUser('');
    setNewPwPass('');
  };

  const handleClearNow = () => {
    onClearDataNow();
    const electronBridge = (
      window as unknown as {
        sepanjAPI?: { clearBrowsingData?: (opts?: { cache?: boolean; cookies?: boolean }) => Promise<unknown> };
      }
    ).sepanjAPI;
    electronBridge?.clearBrowsingData?.({ cache: true, cookies: true }).catch(() => {});
    setClearedBanner(true);
    window.setTimeout(() => setClearedBanner(false), 2500);
  };

  const filteredPasswords = savedPasswords.filter((item) => {
    const q = pwSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      item.origin.toLowerCase().includes(q) || item.username.toLowerCase().includes(q)
    );
  });

  const tabs: { id: SettingsTab; label: string; icon: typeof Shield }[] = [
    { id: 'toolbar', label: tr('چیدمان نوارها (Drag & Drop)', 'Toolbar Layout (Drag & Drop)'), icon: LayoutGrid },
    { id: 'media', label: tr('دوربین و میکروفون', 'Camera & Microphone'), icon: Camera },
    { id: 'datasaver', label: tr('بهینه‌سازی مصرف اینترنت', 'Data Saver'), icon: Gauge },
    { id: 'performance', label: tr('مدیریت رم و CPU', 'RAM & CPU Control'), icon: Cpu },
    { id: 'passwords', label: tr('رمزهای عبور', 'Passwords'), icon: KeyRound },
    { id: 'appearance', label: tr('زبان، ظاهر و کلید وحشت', 'Language, Appearance & Panic Key'), icon: Sun },
    { id: 'national', label: tr('شرایط نت ملی (بومی‌سازی)', 'National Net Mode'), icon: Wifi },
    { id: 'privacy', label: tr('حریم خصوصی (اختیاری)', 'Privacy (Optional)'), icon: Shield },
    { id: 'spoof', label: tr('هویت مرورگر (اختیاری)', 'Identity Spoof (Optional)'), icon: Laptop },
    { id: 'about', label: tr('درباره ما', 'About'), icon: Info },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={tr('تنظیمات مرورگر سپنج', 'Sepanj Browser Settings')}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/35 dark:bg-black/65 backdrop-blur-[2px] p-2.5 sm:p-4"
    >
      <div
        dir={dir}
        className={`animate-pop-in flex flex-col md:flex-row h-[88dvh] max-h-[640px] w-full max-w-3xl overflow-hidden rounded-2xl bg-white dark:bg-[#171A22] border border-slate-200 dark:border-slate-800 shadow-2xl ${isEn ? 'text-left' : 'text-right'}`}
      >
        {/* Settings Left Nav (Desktop) / Top Horizontal Tabs (Mobile) */}
        <div className={`w-full md:w-56 shrink-0 border-b md:border-b-0 ${isEn ? 'md:border-r' : 'md:border-l'} border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#13161D] p-3 md:p-4 flex flex-col justify-between`}>
          <div>
            <div className="flex items-center justify-between px-1 pb-2.5 md:px-2 md:pb-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {tr('تنظیمات مرورگر', 'Browser Settings')}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label={tr('بستن تنظیمات', 'Close settings')}
                className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 hover:scale-105 transition-all duration-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex md:flex-col gap-1.5 md:gap-1 overflow-x-auto pb-1 md:pb-0">
              {tabs.map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`flex shrink-0 md:w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-all duration-200 hover:scale-[1.02] whitespace-nowrap ${
                      active
                        ? 'bg-white dark:bg-[#1E2330] text-indigo-600 dark:text-indigo-400 shadow-2xs border border-slate-200/80 dark:border-slate-700/80'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="hidden md:block rounded-xl bg-white dark:bg-[#1A1E28] border border-slate-200/80 dark:border-slate-800 p-3 text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
            <div>{tr('درخواست‌های مسدودشده', 'Blocked requests')}</div>
            <div className="text-base font-semibold font-mono-code text-slate-900 dark:text-slate-100">
              {blockedHitCount}
            </div>
          </div>
        </div>

        {/* Settings Main Content */}
        <div className="flex flex-1 flex-col min-w-0 min-h-0">
          <div className="hidden md:flex items-center justify-between px-6 py-4 border-b border-slate-200/80 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {tabs.find((t) => t.id === activeTab)?.label}
            </h3>
            <button
              type="button"
              onClick={onClose}
              aria-label={tr('بستن تنظیمات', 'Close settings')}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
            {activeTab === 'datasaver' && (
              <div className="space-y-5">
                {/* Master Data Saver Switch */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-700/90 bg-slate-50/80 dark:bg-[#12151C] p-4 flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                        privacy.dataSaverEnabled
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <Gauge className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {tr('بهینه‌سازی مصرف اینترنت (Data Saver)', 'Data Saver (Bandwidth Optimization)')}
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                        {tr(
                          'با روشن کردن این حالت، هدر استاندارد Save-Data: on برای دریافت نسخه‌های سبک‌تر ارسال می‌شود، بارگذاری تنبل (Lazy Load) تصاویر فعال شده، لینک‌های پیش‌بارگذاری پس‌زمینه (Prefetch) حذف می‌شوند و اسکریپت‌های تبلیغاتی و ردیاب سنگین مسدود می‌گردند.',
                          'When enabled, Sepanj sends the Save-Data: on header for lighter pages, enables lazy image loading, disables background prefetching, and blocks heavy ad/tracker scripts.'
                        )}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(privacy.dataSaverEnabled)}
                    aria-label={tr('بهینه‌سازی مصرف اینترنت', 'Data Saver')}
                    onClick={() =>
                      onUpdatePrivacy({
                        ...privacy,
                        dataSaverEnabled: !privacy.dataSaverEnabled,
                      })
                    }
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 focus:outline-none ${
                      privacy.dataSaverEnabled
                        ? 'bg-emerald-600'
                        : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform duration-200 ${
                        isEn
                          ? privacy.dataSaverEnabled
                            ? 'translate-x-6'
                            : 'translate-x-1'
                          : privacy.dataSaverEnabled
                            ? '-translate-x-6'
                            : '-translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Live Bandwidth Savings Summary */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#191D26] p-3.5">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {tr('درخواست‌های سنگین حذف‌شده', 'Heavy requests trimmed')}
                    </div>
                    <div className="mt-1 text-lg font-semibold font-mono-code text-slate-900 dark:text-slate-100">
                      {dataSavedStats.requests}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#191D26] p-3.5">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {tr('صرفه‌جویی تخمینی اینترنت', 'Estimated data saved')}
                    </div>
                    <div className="mt-1 text-lg font-semibold font-mono-code text-emerald-600 dark:text-emerald-400">
                      {dataSavedStats.kb >= 1024
                        ? `${(dataSavedStats.kb / 1024).toFixed(2)} MB`
                        : `${dataSavedStats.kb} KB`}
                    </div>
                  </div>
                </div>

                {/* Granular Data Saver Controls */}
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {tr('تنظیمات جزئی صرفه‌جویی در حجم اینترنت', 'Granular Data Saver Controls')}
                  </div>
                  {(
                    [
                      {
                        key: 'dataSaverBlockMediaAutoplay',
                        defaultVal: true,
                        title: tr('توقف بارگذاری و پخش خودکار ویدیو و صوت', 'Block audio & video autoplay'),
                        desc: tr(
                          'از دانلود خودکار ویدیوهای پس‌زمینه جلوگیری می‌کند؛ ویدیوها فقط زمانی که خودتان دکمه پخش را بزنید بارگذاری می‌شوند.',
                          'Prevents automatic background media downloads; videos only load when you press play.'
                        ),
                      },
                      {
                        key: 'dataSaverBlockWebFonts',
                        defaultVal: true,
                        title: tr('مسدودسازی فونت‌های وب سنگین (.woff / .ttf)', 'Block heavy web fonts (.woff / .ttf)'),
                        desc: tr(
                          'به جای دانلود فونت‌های چندصدمگابایتی سایت‌ها، صفحات سریع‌تر با فونت استاندارد سیستم نمایش داده می‌شوند.',
                          'Uses fast system fonts instead of downloading large external web font files.'
                        ),
                      },
                      {
                        key: 'dataSaverBlockImages',
                        defaultVal: false,
                        title: tr('حالت فوق‌کم‌مصرف متنی (مسدودسازی تصاویر صفحات)', 'Text-only ultra saver (block page images)'),
                        desc: tr(
                          'مناسب برای اینترنت بسیار ضعیف یا بسته محدود؛ از دانلود عکس‌های حجیم صفحات وب جلوگیری می‌کند.',
                          'Ideal for weak or metered connections; prevents loading heavy page images.'
                        ),
                      },
                    ] as const
                  ).map((item) => {
                    const checked =
                      privacy[item.key] === undefined
                        ? item.defaultVal
                        : Boolean(privacy[item.key]);
                    return (
                      <label
                        key={item.key}
                        className={`flex items-start justify-between gap-4 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 cursor-pointer transition-colors ${
                          privacy.dataSaverEnabled
                            ? 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                            : 'opacity-65'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {item.title}
                          </div>
                          <div className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                            {item.desc}
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            onUpdatePrivacy({
                              ...privacy,
                              [item.key]: e.target.checked,
                            })
                          }
                          className="mt-0.5 h-4 w-4 accent-emerald-600 rounded"
                        />
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'performance' && (
              <div className="space-y-5">
                {/* Performance Preset Selector */}
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {tr('پروفایل مدیریت منابع (رم و پردازنده)', 'Resource Management Profile (RAM & CPU)')}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        {
                          id: 'eco' as PerformancePreset,
                          title: tr('اقتصادی (کم‌مصرف)', 'Eco (Low Usage)'),
                          desc: tr(
                            'خواب سریع تب‌ها (۵د)، بافر ۳۰ث سبک و حذف افکت‌های گرافیکی',
                            'Fast tab sleep (5m), light 30s replay buffer, and reduced UI effects'
                          ),
                        },
                        {
                          id: 'balanced' as PerformancePreset,
                          title: tr('متعادل (پیشنهادی)', 'Balanced (Recommended)'),
                          desc: tr(
                            'خواب خودکار ۱۵د، بافر ۶۰ث (۱۰ فریم) و تعادل سرعت و رم',
                            'Auto-sleep at 15m, 60s replay buffer (10 FPS), balanced speed & RAM'
                          ),
                        },
                        {
                          id: 'performance' as PerformancePreset,
                          title: tr('حداکثر قدرت', 'Maximum Performance'),
                          desc: tr(
                            'بدون خواب خودکار تب‌ها، بافر ۱۲۰ث واضح و روان (۱۵ فریم)',
                            'No auto tab sleep, crisp 120s replay buffer (15 FPS)'
                          ),
                        },
                      ] as const
                    ).map((item) => {
                      const active = performance.preset === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onUpdatePerformance(applyPerformancePreset(item.id, performance))}
                          className={`flex flex-col items-start rounded-xl border p-3 ${isEn ? 'text-left' : 'text-right'} transition-all ${
                            active
                              ? 'border-indigo-500 bg-indigo-50/75 dark:bg-indigo-950/35 shadow-2xs'
                              : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                          }`}
                        >
                          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {item.title}
                          </div>
                          <div className="mt-1 text-[10.5px] leading-relaxed text-slate-500 dark:text-slate-400">
                            {item.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Auto Tab Sleep Controls */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#13161D] p-4 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-2.5">
                      <MoonStar className="h-4.5 w-4.5 text-indigo-500 mt-0.5 shrink-0" />
                      <div>
                        <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {tr('خواب خودکار تب‌های غیرفعال (Tab Sleeping)', 'Auto Tab Sleeping')}
                        </div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                          {tr(
                            'تب‌های پس‌زمینه را پس از بیکاری به خواب می‌برد تا رم آزاد شود (تب فعال، سنجاق‌شده، دوتایی، شکار اسلاید و بازپخش هرگز خوابانده نمی‌شوند).',
                            'Suspends idle background tabs to free RAM (active, pinned, split, slide-watched, and replay tabs are always protected).'
                          )}
                        </p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      aria-label={tr('خواب خودکار تب‌های غیرفعال', 'Auto Tab Sleeping')}
                      checked={performance.autoSleepEnabled}
                      onChange={(e) =>
                        onUpdatePerformance({
                          ...performance,
                          autoSleepEnabled: e.target.checked,
                        })
                      }
                      className="mt-0.5 h-4 w-4 accent-indigo-600 rounded"
                    />
                  </div>

                  {performance.autoSleepEnabled && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                      <span className="text-[11px] text-slate-600 dark:text-slate-300">
                        {tr('زمان بیکاری قبل از خواب تب:', 'Idle time before sleeping:')}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {([5, 15, 30, 60] as const).map((mins) => (
                          <button
                            key={mins}
                            type="button"
                            onClick={() =>
                              onUpdatePerformance({
                                ...performance,
                                autoSleepMinutes: mins,
                              })
                            }
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                              performance.autoSleepMinutes === mins
                                ? 'bg-indigo-600 text-white'
                                : 'bg-white dark:bg-[#191D26] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {tr(`${mins} دقیقه`, `${mins} min`)}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* One-Click Reclaim RAM Now */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/20 p-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {tr('آزادسازی فوری رم و کش مرورگر', 'Reclaim RAM & Clear Cache Now')}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                      {tr(
                        `هم‌اکنون ${openTabsCount} تب باز و ${sleepingTabsCount} تب در خواب دارید.`,
                        `Currently ${openTabsCount} open tabs and ${sleepingTabsCount} sleeping.`
                      )}
                      {reclaimStatus ? ` — ${reclaimStatus}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await onReclaimMemoryNow?.();
                      setReclaimStatus(
                        res && res.sleptCount > 0
                          ? tr(
                              `${res.sleptCount} تب به خواب رفت و کش آزاد شد`,
                              `${res.sleptCount} tab(s) put to sleep & cache cleared`
                            )
                          : tr('کش پاک‌سازی و رم آزاد شد', 'Cache cleared & memory reclaimed')
                      );
                      window.setTimeout(() => setReclaimStatus(''), 3200);
                    }}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white shadow-2xs"
                  >
                    <Zap className="h-3.5 w-3.5" />
                    <span>{tr('آزادسازی فوری رم', 'Free RAM Now')}</span>
                  </button>
                </div>

                {/* Rolling Replay Resource Caps */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {tr(
                      'سقف مصرف رم برای بازپخش لحظات اخیر کلاس (تصویر + صدا)',
                      'RAM Cap for Class Instant Replay (Video + Audio)'
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {tr('مدت نگهداری در رم:', 'Buffer duration in RAM:')}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {([30, 60, 120] as const).map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() =>
                            onUpdatePerformance({
                              ...performance,
                              replayDurationSeconds: sec,
                            })
                          }
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                            performance.replayDurationSeconds === sec
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {tr(`${sec} ثانیه`, `${sec}s`)}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {tr('کیفیت و نرخ فریم (اثر روی CPU):', 'Quality & Frame Rate (CPU impact):')}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { fps: 8, width: 960, label: tr('کم‌مصرف (8 FPS)', 'Light (8 FPS)') },
                          { fps: 10, width: 1280, label: tr('متعادل (10 FPS)', 'Balanced (10 FPS)') },
                          { fps: 15, width: 1280, label: tr('روان (15 FPS)', 'Smooth (15 FPS)') },
                        ] as const
                      ).map((opt) => {
                        const active =
                          performance.replayFps === opt.fps &&
                          performance.replayMaxWidth === opt.width;
                        return (
                          <button
                            key={opt.fps}
                            type="button"
                            onClick={() =>
                              onUpdatePerformance({
                                ...performance,
                                replayFps: opt.fps,
                                replayMaxWidth: opt.width,
                              })
                            }
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                              active
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* UI Effects & Hardware Acceleration */}
                <div className="space-y-2.5">
                  <label className="flex items-start justify-between gap-4 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {tr('کاهش انیمیشن‌ها و افکت‌های گرافیکی رابط کاربری', 'Reduce UI Animations & Blur Effects')}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {tr(
                          'حذف بلور پس‌زمینه و انیمیشن‌ها برای کاهش مصرف CPU در لپ‌تاپ‌های ضعیف‌تر.',
                          'Disables backdrop blur and motion to lower CPU load on older laptops.'
                        )}
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={performance.reduceAnimations}
                      onChange={(e) =>
                        onUpdatePerformance({
                          ...performance,
                          reduceAnimations: e.target.checked,
                        })
                      }
                      className="mt-0.5 h-4 w-4 accent-indigo-600 rounded"
                    />
                  </label>

                  <label className="flex items-start justify-between gap-4 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {tr('شتاب‌سخت‌افزاری کارت گرافیک (Hardware Acceleration)', 'GPU Hardware Acceleration')}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {tr(
                          'در سیستم‌های دارای رم گرافیکی پایین می‌توانید خاموش کنید تا بار به CPU منتقل شود (نیازمند راه‌اندازی مجدد).',
                          'Disable on systems with limited GPU memory to shift rendering to the CPU (restart required).'
                        )}
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={performance.hardwareAcceleration}
                      onChange={(e) =>
                        onUpdatePerformance({
                          ...performance,
                          hardwareAcceleration: e.target.checked,
                        })
                      }
                      className="mt-0.5 h-4 w-4 accent-indigo-600 rounded"
                    />
                  </label>
                </div>

                {/* Startup Session Behavior */}
                {onUpdateStartupMode && (
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {tr('رفتار تب‌ها هنگام باز کردن مرورگر', 'On Browser Startup')}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {tr(
                          'تعیین کنید هنگام باز کردن سپنج، تب‌های نشست قبلی به‌صورت خودکار باز نشوند و فقط با یک کلیک قابل بازگردانی باشند یا مستقیم باز شوند.',
                          'Choose whether Sepanj starts clean with a 1-click restore option (default) or automatically reopens previous tabs.'
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(
                        [
                          {
                            id: 'clean-with-restore',
                            title: tr('شروع تمیز + دکمه بازگردانی (پیش‌فرض)', 'Clean Start + Restore Button (Default)'),
                            desc: tr(
                              'همیشه با یک تب خانه تمیز باز می‌شود و نشست قبلی با دکمه اختصاصی قابل بازیابی است.',
                              'Always opens a fresh Home tab with a 1-click button to restore the previous session.'
                            ),
                          },
                          {
                            id: 'restore-auto',
                            title: tr('بازگردانی خودکار همه تب‌ها', 'Automatically Reopen Previous Tabs'),
                            desc: tr(
                              'همه تب‌ها و گروه‌های نشست قبلی بدون نیاز به تایید دوباره باز می‌شوند.',
                              'Automatically reopens all tabs and tab groups from your last session on launch.'
                            ),
                          },
                        ] as const
                      ).map((opt) => {
                        const selected = startupMode === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onUpdateStartupMode(opt.id)}
                            className={`rounded-xl border p-3 text-start transition-colors ${
                              selected
                                ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30'
                                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                                {opt.title}
                              </span>
                              {selected && (
                                <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                              )}
                            </div>
                            <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                              {opt.desc}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'national' && (() => {
              const nationalEnabled = Boolean(privacy.nationalInternetMode);
              const selectedEngine: NationalSearchEngine = privacy.nationalSearchEngine || 'zarebin';
              return (
                <div className="space-y-4">
                  {/* Master Toggle (Default OFF) */}
                  <label className="flex items-start justify-between gap-4 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 cursor-pointer hover:bg-emerald-50/80 dark:hover:bg-emerald-950/30 transition-colors">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100">
                        <Wifi className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>
                          {tr(
                            'فعال‌سازی شرایط نت ملی (۱۰۰٪ بومی و بدون وابستگی خارجی)',
                            'Enable National Net Mode (100% Domestic & Zero Foreign Reliance)'
                          )}
                        </span>
                      </div>
                      <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                        {tr(
                          'به‌صورت پیش‌فرض خاموش است و فقط با انتخاب دستی شما فعال می‌شود. با روشن شدن این حالت، مرورگر به هیچ موتور جستجو، مترجم، فونت، CDN یا سرویس خارجی متصل نمی‌شود.',
                          'Disabled by default and activated only manually by you. When enabled, Sepanj disconnects from all foreign search engines, translators, web fonts, CDNs, and external APIs.'
                        )}
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={nationalEnabled}
                      onChange={(e) =>
                        onUpdatePrivacy({
                          ...privacy,
                          nationalInternetMode: e.target.checked,
                          nationalSearchEngine: privacy.nationalSearchEngine || 'zarebin',
                        })
                      }
                      className="mt-1 h-4 w-4 accent-emerald-600 rounded shrink-0"
                    />
                  </label>

                  {/* Active Mode Summary Banner */}
                  <div
                    className={`rounded-xl border px-3.5 py-2.5 text-[11px] leading-relaxed ${
                      nationalEnabled
                        ? 'border-emerald-300/80 dark:border-emerald-800/70 bg-emerald-50/60 dark:bg-emerald-950/25 text-emerald-900 dark:text-emerald-200'
                        : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#13161D] text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {nationalEnabled
                      ? tr(
                          'حالت نت ملی اکنون فعال است: تمام جستجوها از جویشگر بومی انجام می‌شود، درخواست‌های CDN و ردیاب‌های خارجی فوراً مسدود می‌شوند تا صفحات ایرانی معطل نمانند و ابزارهای شعر، ترجمه و اپ‌استور به‌صورت کاملاً آفلاین کار می‌کنند.',
                          'National Net Mode is ACTIVE: searches route exclusively to domestic engines, unreachable foreign CDNs/trackers fail fast without hanging Iranian sites, and poetry, translation & Sepanj Store run 100% offline.'
                        )
                      : tr(
                          'اکنون در حالت عادی اینترنت جهانی هستید (پیش‌فرض). در صورت ملی شدن اینترنت یا نیاز به استقلال کامل، کلید بالا را فعال کنید.',
                          'Standard global internet mode is active (default). Enable the switch above manually whenever you need full domestic isolation.'
                        )}
                  </div>

                  {/* Domestic Search Engine Selection */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {tr('انتخاب موتور جستجوی بومی پیش‌فرض', 'Default Domestic Search Engine')}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {NATIONAL_SEARCH_ENGINES.map((engine) => {
                        const isSelected = selectedEngine === engine.id;
                        return (
                          <button
                            key={engine.id}
                            type="button"
                            onClick={() =>
                              onUpdatePrivacy({
                                ...privacy,
                                nationalSearchEngine: engine.id,
                              })
                            }
                            className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-start transition-all ${
                              isSelected
                                ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30 ring-1 ring-emerald-500/40'
                                : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#191D26] hover:border-slate-300 dark:hover:border-slate-700'
                            }`}
                          >
                            <div className="flex w-full items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                                {isEn ? engine.nameEn : engine.nameFa}
                              </span>
                              <span dir="ltr" className="font-mono-code text-[10px] text-emerald-700 dark:text-emerald-400">
                                {engine.domain}
                              </span>
                            </div>
                            <span className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                              {isEn ? engine.descEn : engine.descFa}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* What Becomes Domestic/Offline Checklist */}
                  <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-[#13161D] p-3.5 space-y-2">
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {tr('تغییرات اعمال‌شده در شرایط نت ملی', 'Protections Applied in National Net Mode')}
                    </div>
                    <ul className="space-y-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                      <li className="flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>
                          {tr(
                            'جستجوی نوار آدرس، صفحه تب جدید و راست‌کلیک کاملاً به جویشگر بومی (ذره‌بین / پارسی‌جو / گردو / داخلی) منتقل می‌شود و گوگل، بینگ و داک‌داک‌گو حذف می‌شوند.',
                            'Address bar, New Tab search, and context-menu search route strictly to domestic engines (Zarebin / Parsijoo / Gerdoo / Local), removing Google, Bing & DuckDuckGo.'
                          )}
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>
                          {tr(
                            'درخواست‌های CDN، فونت، و سرویس‌های خارجی غیرقابل دسترس (مثل Google Fonts/Analytics/JSDelivr) بلافاصله در سطح شبکه مسدود می‌شوند تا صفحات داخلی سریع باز شوند.',
                            'Unreachable foreign CDNs, web fonts, and analytics requests (Google Fonts/Analytics/JSDelivr) are blocked immediately so domestic pages load without 30s timeouts.'
                          )}
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>
                          {tr(
                            'رباعیات خیام در تب جدید بدون اتصال به سرور خارجی از آرشیو داخلی ۱۶ رباعی خوانده می‌شود و میانبرهای تب جدید به سرویس‌های بومی (ذره‌بین، پارسی‌جو، آپارات، نشان) تغییر می‌یابند.',
                            'New Tab Khayyam poetry uses the built-in 16-rubaiyat offline archive and quick links switch to domestic platforms (Zarebin, Parsijoo, Aparat, Neshan).'
                          )}
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>
                          {tr(
                            'مترجم با واژه‌نامه آفلاین داخلی و تحلیل‌گر کامل صرف و نحو عربی بدون Google Translate یا MyMemory کار می‌کند.',
                            'Translator runs with the expanded built-in dictionary and full offline Arabic exam analyzer without Google Translate or MyMemory.'
                          )}
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>
                          {tr(
                            'بررسی خودکار آپدیت GitHub و دانلود آنلاین Chrome Web Store متوقف می‌شوند؛ ۳۲ ابزار داخلی Sepanj Store و نصب دستی CRX/پوشه بدون نیاز به اینترنت خارجی فعال می‌مانند.',
                            'Background GitHub update checks and Chrome Web Store downloads are paused while 32 built-in Sepanj Store apps and local CRX/unpacked installation stay fully operational.'
                          )}
                        </span>
                      </li>
                    </ul>
                  </div>
                </div>
              );
            })()}

            {activeTab === 'privacy' && (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20 px-3.5 py-2.5">
                  <div className="text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
                    {privacy.nationalInternetMode
                      ? tr('حالت نت ملی فعال است — تمام جستجوها و ابزارها بومی شده‌اند.', 'National Net Mode is ON — all search and tools are localized.')
                      : tr('برای قطع کامل وابستگی به گوگل و سرویس‌های خارجی، شرایط نت ملی را بررسی کنید.', 'Need zero foreign reliance? Configure National Net Mode.')}
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('national')}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-[#191D26] px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors"
                  >
                    <Wifi className="h-3 w-3" />
                    <span>{tr('تنظیمات نت ملی', 'National Net Mode')}</span>
                  </button>
                </div>
                <p className="rounded-xl bg-slate-50 dark:bg-[#13161D] border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {tr(
                    'برای سازگاری کامل با تمام سایت‌های روزمره (مانند گوگل کروم)، این فیلترها به‌صورت پیش‌فرض خاموش هستند و فقط در صورت نیاز می‌توانید هرکدام را روشن کنید. محافظت مخفی‌ماندن تعویض تب همیشه به‌طور خودکار فعال است.',
                    'For maximum compatibility with everyday websites (just like Chrome), these filters are off by default. Enable only what you need. Background tab-switch stealth stays enabled automatically.'
                  )}
                </p>
                <div className="space-y-3">
                  {(
                    [
                      {
                        key: 'httpsOnly',
                        title: tr('حالت اجباری HTTPS (HTTPS-Only Mode)', 'HTTPS-Only Mode'),
                        desc: tr('ارتقای خودکار تمام درخواست‌های HTTP به HTTPS امن.', 'Automatically upgrade HTTP requests to secure HTTPS.'),
                      },
                      {
                        key: 'adAndTrackerBlocking',
                        title: tr('مسدودسازی تبلیغات، ردیاب‌ها و سایت‌های نامناسب', 'Block Ads, Trackers & Unwanted Sites'),
                        desc: tr('فیلتر کردن دامنه‌های ردیابی، پاپ‌آپ‌ها و تبلیغات در سطح شبکه.', 'Filter tracking domains, popups, and ads at the network level.'),
                      },
                      {
                        key: 'webrtcIpProtection',
                        title: tr('محافظت از نشت IP در WebRTC', 'WebRTC IP Leak Protection'),
                        desc: tr('جلوگیری از افشای آدرس IP واقعی از طریق سوکت‌های UDP غیرپراکسی.', 'Prevent exposing your real IP address over unproxied UDP sockets.'),
                      },
                      {
                        key: 'safeSearch',
                        title: tr('اجباری‌سازی SafeSearch در موتورهای جستجو', 'Enforce SafeSearch'),
                        desc: tr('اعمال فیلتر جستجوی ایمن در گوگل، بینگ و داک‌داک‌گو.', 'Force SafeSearch filtering on Google, Bing, and DuckDuckGo.'),
                      },
                      {
                        key: 'clearDataOnExit',
                        title: tr('پاک‌سازی خودکار کوکی‌ها و کش هنگام خروج', 'Clear Cookies & Cache on Exit'),
                        desc: tr('حذف نشست‌ها، کوکی‌ها و حافظه موقت هنگام بستن مرورگر.', 'Remove sessions, cookies, and temporary cache when closing the browser.'),
                      },
                    ] as const
                  ).map((item) => {
                    const checked = Boolean(privacy[item.key]);
                    return (
                      <label
                        key={item.key}
                        className="flex items-start justify-between gap-4 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                      >
                        <div>
                          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {item.title}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                            {item.desc}
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            onUpdatePrivacy({ ...privacy, [item.key]: e.target.checked })
                          }
                          className="mt-0.5 h-4 w-4 accent-indigo-600 rounded"
                        />
                      </label>
                    );
                  })}
                </div>

                {/* Custom Blocked Domains */}
                <div className="space-y-3 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {tr('لیست سیاه دامنه‌های دلخواه', 'Custom Blocked Domains')}
                  </div>
                  <form onSubmit={handleAddBlockedDomain} className="space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={domainInput}
                        onChange={(e) => {
                          setDomainInput(e.target.value);
                          if (domainError) setDomainError('');
                        }}
                        placeholder={tr('مثلاً tracker-example.com', 'e.g. tracker-example.com')}
                        aria-label={tr('دامنه جدید برای مسدودسازی', 'New domain to block')}
                        dir="ltr"
                        className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-medium text-white transition-colors"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{tr('افزودن', 'Add')}</span>
                      </button>
                    </div>
                    {domainError && (
                      <p role="alert" className="text-[11px] text-rose-500">
                        {domainError}
                      </p>
                    )}
                  </form>

                  {privacy.customBlockedDomains.length > 0 && (
                    <div className="space-y-1.5">
                      {privacy.customBlockedDomains.map((dom) => (
                        <div
                          key={dom}
                          className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-1.5 text-xs"
                        >
                          <span className="font-mono-code text-slate-700 dark:text-slate-300" dir="ltr">
                            {dom}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveBlockedDomain(dom)}
                            aria-label={tr(`حذف دامنه ${dom}`, `Remove domain ${dom}`)}
                            className="text-slate-400 hover:text-rose-500 p-1"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Manual Clear Data */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 dark:border-slate-800">
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {tr('پاک‌سازی دستی کوکی‌ها و کش', 'Manually Clear Cookies & Cache')}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {tr('حذف فوری تاریخچه، کش و داده‌های ذخیره‌شده سایت‌ها', 'Immediately wipe history, cache, and stored site data')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearNow}
                    className="flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/50 px-3.5 py-2 text-xs font-medium text-rose-700 dark:text-rose-300 transition-colors"
                  >
                    {clearedBanner ? <Check className="h-3.5 w-3.5" /> : <Trash2 className="h-3.5 w-3.5" />}
                    <span>{clearedBanner ? tr('پاک‌سازی شد', 'Cleared') : tr('پاک‌سازی فوری', 'Clear Now')}</span>
                  </button>
                </div>
              </>
            )}

            {activeTab === 'spoof' && (
              <div className="space-y-5">
                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {tr(
                    'پروفایل انتخابی هم‌زمان روی هدرهای HTTP شبکه و مقادیر جاوااسکریپت ',
                    'The selected profile applies simultaneously to HTTP network headers and JavaScript values '
                  )}
                  (<span className="font-mono-code">navigator.userAgent</span>،{' '}
                  <span className="font-mono-code">navigator.platform</span> {tr('و', 'and')}{' '}
                  <span className="font-mono-code">userAgentData</span>)
                  {tr(' اعمال می‌شود.', '.')}
                </p>

                <div className="grid grid-cols-1 gap-2.5">
                  {SPOOF_PRESETS.map((preset) => {
                    const selected = spoofProfile.id === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          onUpdateSpoof(preset);
                          setCustomUa(preset.userAgent);
                          setCustomPlatform(preset.platform);
                        }}
                        className={`flex flex-col items-start rounded-xl border p-3.5 ${isEn ? 'text-left' : 'text-right'} transition-all duration-200 hover:scale-[1.01] hover:shadow-xs ${
                          selected
                            ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {getLocalizedSpoofLabel(preset, language)}
                          </span>
                          <span className="text-[11px] font-mono-code text-slate-500">
                            {preset.platform}
                          </span>
                        </div>
                        <div
                          dir="ltr"
                          className="mt-1.5 w-full truncate text-[11px] font-mono-code text-slate-500 dark:text-slate-400"
                        >
                          {preset.userAgent || 'Standard Native Chromium User-Agent'}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <form
                  onSubmit={handleApplyCustomSpoof}
                  className="space-y-3 pt-3 border-t border-slate-200/80 dark:border-slate-800"
                >
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {tr('مشخصات دلخواه (Custom User-Agent & Platform)', 'Custom User-Agent & Platform')}
                  </div>
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={customUa}
                      onChange={(e) => setCustomUa(e.target.value)}
                      placeholder={tr('User-Agent دلخواه', 'Custom User-Agent')}
                      dir="ltr"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] px-3 py-2 text-xs font-mono-code text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={customPlatform}
                        onChange={(e) => setCustomPlatform(e.target.value)}
                        placeholder="Win32 / MacIntel / Linux x86_64"
                        dir="ltr"
                        className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] px-3 py-2 text-xs font-mono-code text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-medium text-white transition-colors"
                      >
                        {tr('اعمال', 'Apply')}
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            )}

            {activeTab === 'media' && (
              <div className="space-y-6">
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                    <Camera className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    <span>{tr('سیاست و افکت پیش‌فرض وبکم', 'Default Webcam Policy & Effect')}</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {(
                      [
                        'allow',
                        'loading',
                        'low-quality',
                        'pixelated',
                        'noisy',
                        'glitch',
                        'freeze',
                        'deny',
                      ] as const
                    ).map((optId) => {
                      const meta = getLocalizedCameraPolicyMeta(optId, language);
                      return (
                        <button
                          key={optId}
                          type="button"
                          onClick={() => onUpdateMediaPolicies(optId, micPolicy, micIntensity)}
                          className={`rounded-xl border py-2.5 px-2 text-xs font-medium transition-all duration-200 hover:scale-[1.03] ${
                            cameraPolicy === optId
                              ? optId === 'deny'
                                ? 'border-rose-500 bg-rose-600 text-white shadow-xs'
                                : 'border-indigo-500 bg-indigo-600 text-white shadow-xs'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          {meta.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2.5 pt-4 border-t border-slate-200/80 dark:border-slate-800">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                    <Mic className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    <span>{tr('سیاست پیش‌فرض میکروفون', 'Default Microphone Policy')}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'allow', label: tr('اجازه عادی', 'Normal Allow') },
                        { id: 'degraded', label: tr('افت کیفیت و خش‌خش', 'Degraded & Crackle') },
                        { id: 'deny', label: tr('رد', 'Deny') },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateMediaPolicies(cameraPolicy, opt.id, micIntensity)}
                        className={`rounded-xl border py-2.5 text-xs font-medium transition-all duration-200 hover:scale-[1.03] ${
                          micPolicy === opt.id
                            ? 'border-indigo-500 bg-indigo-600 text-white shadow-xs'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="pt-2">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-2">
                      {tr(
                        'شدت افت کیفیت میکروفون (فیلتر تلفنی + Bitcrusher + خش‌خش)',
                        'Microphone degradation intensity (bandpass + bitcrusher + crackle)'
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'low', label: tr('کم', 'Low') },
                          { id: 'medium', label: tr('متوسط', 'Medium') },
                          { id: 'high', label: tr('زیاد', 'High') },
                        ] as const
                      ).map((lvl) => (
                        <button
                          key={lvl.id}
                          type="button"
                          onClick={() => onUpdateMediaPolicies(cameraPolicy, micPolicy, lvl.id)}
                          className={`rounded-lg border py-1.5 text-xs font-medium transition-colors ${
                            micIntensity === lvl.id
                              ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {lvl.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'toolbar' && (
              <ToolbarCustomizer
                layout={toolbarLayout}
                onChangeLayout={onUpdateToolbarLayout}
              />
            )}

            {activeTab === 'passwords' && (
              <div className="space-y-5">
                <p className="rounded-xl bg-slate-50 dark:bg-[#13161D] border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {tr(
                    'هنگام ورود به هر سایت، مرورگر سپنج (مشابه کروم) پیشنهاد ذخیره نام کاربری و رمز عبور را نمایش می‌دهد و در مراجعات بعدی فرم ورود را خودکار پر می‌کند. نشست‌های لاگین (کوکی‌ها و حافظه سایت‌ها) نیز پس از بستن مرورگر حفظ می‌شوند.',
                    'When signing into websites, Sepanj prompts to save your credentials and autofills them on future visits. Login sessions and cookies persist across restarts.'
                  )}
                </p>

                {/* Search Saved Passwords */}
                <div className="relative flex items-center">
                  <Search className={`pointer-events-none absolute ${isEn ? 'left-3' : 'right-3'} h-3.5 w-3.5 text-slate-400`} />
                  <input
                    type="text"
                    value={pwSearch}
                    onChange={(e) => setPwSearch(e.target.value)}
                    placeholder={tr('جستجو بر اساس آدرس سایت یا نام کاربری...', 'Search by site URL or username...')}
                    aria-label={tr('جستجوی رمزهای ذخیره‌شده', 'Search saved passwords')}
                    className={`w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] ${isEn ? 'pl-9 pr-3' : 'pr-9 pl-3'} py-2 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none`}
                  />
                </div>

                {/* Saved Passwords List */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-900 dark:text-slate-100">
                    <span>
                      {tr(
                        `حساب‌های ذخیره‌شده (${savedPasswords.length})`,
                        `Saved Accounts (${savedPasswords.length})`
                      )}
                    </span>
                  </div>

                  {filteredPasswords.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 py-6 text-center text-xs text-slate-400">
                      {savedPasswords.length === 0
                        ? tr('هنوز نام کاربری و رمز عبوری ذخیره نشده است.', 'No saved passwords yet.')
                        : tr('موردی مطابق جستجوی شما پیدا نشد.', 'No matching accounts found.')}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {filteredPasswords.map((item) => {
                        const revealed = Boolean(revealedPwIds[item.id]);
                        const copied = copiedPwId === item.id;
                        return (
                          <div
                            key={item.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3 bg-slate-50/50 dark:bg-[#13161D]"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div
                                dir="ltr"
                                className={`truncate text-xs font-semibold text-slate-900 dark:text-slate-100 ${isEn ? 'text-left' : 'text-right'} font-mono-code`}
                              >
                                {item.origin}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                                <span dir="ltr" className="font-mono-code text-slate-700 dark:text-slate-300">
                                  {item.username}
                                </span>
                                <span>·</span>
                                <span dir="ltr" className="font-mono-code">
                                  {revealed ? item.password : '••••••••••'}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setRevealedPwIds((prev) => ({
                                    ...prev,
                                    [item.id]: !prev[item.id],
                                  }))
                                }
                                aria-label={revealed ? tr('مخفی کردن رمز', 'Hide password') : tr('نمایش رمز', 'Show password')}
                                title={revealed ? tr('مخفی کردن', 'Hide') : tr('نمایش رمز', 'Show password')}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-slate-800"
                              >
                                {revealed ? (
                                  <EyeOff className="h-3.5 w-3.5" />
                                ) : (
                                  <Eye className="h-3.5 w-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard?.writeText(item.password).catch(() => {});
                                  setCopiedPwId(item.id);
                                  window.setTimeout(() => setCopiedPwId(null), 1600);
                                }}
                                aria-label={tr('کپی رمز عبور', 'Copy password')}
                                title={tr('کپی رمز عبور', 'Copy password')}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-200/60 dark:hover:bg-slate-800"
                              >
                                {copied ? (
                                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeletePassword(item.id)}
                                aria-label={tr(`حذف رمز ${item.origin}`, `Delete password for ${item.origin}`)}
                                title={tr('حذف رمز', 'Delete password')}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Manual Add Credential Form */}
                <form
                  onSubmit={handleManualAddPassword}
                  className="space-y-2.5 pt-4 border-t border-slate-200/80 dark:border-slate-800"
                >
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {tr('افزودن دستی حساب کاربری', 'Manually Add Account')}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={newPwOrigin}
                      onChange={(e) => {
                        setNewPwOrigin(e.target.value);
                        if (pwFormError) setPwFormError('');
                      }}
                      placeholder={tr('سایت (مثلاً github.com)', 'Site (e.g. github.com)')}
                      dir="ltr"
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] px-3 py-2 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={newPwUser}
                      onChange={(e) => {
                        setNewPwUser(e.target.value);
                        if (pwFormError) setPwFormError('');
                      }}
                      placeholder={tr('نام کاربری یا ایمیل', 'Username or email')}
                      dir="ltr"
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] px-3 py-2 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                    />
                    <input
                      type="password"
                      value={newPwPass}
                      onChange={(e) => {
                        setNewPwPass(e.target.value);
                        if (pwFormError) setPwFormError('');
                      }}
                      placeholder={tr('رمز عبور', 'Password')}
                      dir="ltr"
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] px-3 py-2 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    {pwFormError ? (
                      <p role="alert" className="text-[11px] text-rose-500">
                        {pwFormError}
                      </p>
                    ) : (
                      <span className="text-[11px] text-slate-400">
                        {tr(
                          'رمزها در نسخه دسکتاپ با رمزنگاری امن سیستم‌عامل (safeStorage) ذخیره می‌شوند.',
                          'On desktop, passwords are encrypted using OS safeStorage.'
                        )}
                      </span>
                    )}
                    <button
                      type="submit"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-medium text-white transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{tr('ذخیره', 'Save')}</span>
                    </button>
                  </div>
                </form>

                {/* Never-Save Origins List */}
                {neverSaveOrigins.length > 0 && (
                  <div className="space-y-2 pt-3 border-t border-slate-200/80 dark:border-slate-800">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                      <Ban className="h-3.5 w-3.5 text-rose-500" />
                      <span>{tr('سایت‌هایی که ذخیره رمز برای آن‌ها غیرفعال شده', 'Never-Save Websites')}</span>
                    </div>
                    <div className="space-y-1.5">
                      {neverSaveOrigins.map((origin) => (
                        <div
                          key={origin}
                          className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-1.5 text-xs"
                        >
                          <span dir="ltr" className="font-mono-code text-slate-600 dark:text-slate-300">
                            {origin}
                          </span>
                          <button
                            type="button"
                            onClick={() => onRemoveNeverSaveOrigin(origin)}
                            aria-label={tr(`بازگردانی پیشنهاد ذخیره برای ${origin}`, `Re-enable save prompt for ${origin}`)}
                            className="p-1 text-slate-400 hover:text-rose-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'appearance' && (
              <div className="space-y-4">
                {/* Offline Built-in Language Selector */}
                <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
                      <Globe className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {tr('زبان مرورگر (کاملاً آفلاین و داخلی)', 'Browser Language (100% Offline Built-in)')}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {tr(
                          'تمام متن‌ها، منوها، راهنما و وب استور به هر دو زبان در داخل مرورگر قرار دارند.',
                          'All menus, guides, tools, and Web Store apps are bundled offline in both languages.'
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setLanguage('fa')}
                      className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                        language === 'fa'
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-white dark:bg-[#191D26] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      فارسی
                    </button>
                    <button
                      type="button"
                      onClick={() => setLanguage('en')}
                      className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                        language === 'en'
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-white dark:bg-[#191D26] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      English
                    </button>
                  </div>
                </div>

                {/* Opt-in Additional Languages & Dialects (hidden from top bar; OFF by default) */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {tr('زبان‌ها و گویش‌های بیشتر', 'Additional Languages & Dialects')}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                        {tr(
                          'به‌صورت پیش‌فرض خاموش است و در دکمه سریع بالای صفحه نمایش داده نمی‌شود؛ فقط با فعال‌سازی این بخش می‌توانید از ۱۰ زبان و گویش جدید استفاده کنید.',
                          'Disabled by default and kept out of the quick top-bar toggle. Turn this on to unlock 10 extra offline languages and regional dialects.'
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={additionalLanguagesEnabled}
                      data-testid="additional-languages-toggle"
                      aria-label={tr(
                        'فعال‌سازی زبان‌ها و گویش‌های بیشتر',
                        'Enable additional languages and dialects'
                      )}
                      onClick={() => setAdditionalLanguagesEnabled(!additionalLanguagesEnabled)}
                      className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors ${
                        additionalLanguagesEnabled
                          ? 'bg-indigo-600 dark:bg-indigo-500'
                          : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                          additionalLanguagesEnabled ? 'left-[18px]' : 'left-0.5'
                        }`}
                      />
                    </button>
                  </div>

                  {additionalLanguagesEnabled && (
                    <div className="space-y-3 border-t border-slate-200/80 dark:border-slate-800 pt-3">
                      {(['regional', 'international'] as const).map((group) => {
                        const items = EXTENDED_LANGUAGES.filter((l) => l.group === group);
                        return (
                          <div key={group} className="space-y-1.5">
                            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                              {group === 'regional'
                                ? tr(
                                    'زبان‌ها و گویش‌های ایرانی و فارسی‌زبان',
                                    'Regional & Persian Dialects'
                                  )
                                : tr('زبان‌های بین‌المللی', 'International Languages')}
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                              {items.map((meta) => {
                                const active = language === meta.code;
                                return (
                                  <button
                                    key={meta.code}
                                    type="button"
                                    data-testid={`extra-lang-${meta.code}`}
                                    onClick={() => setLanguage(meta.code)}
                                    className={`flex flex-col items-start rounded-xl border px-3 py-2 text-start transition-colors ${
                                      active
                                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-200'
                                        : 'border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#191D26] text-slate-700 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-700'
                                    }`}
                                  >
                                    <span className="text-xs font-semibold">{meta.nativeName}</span>
                                    <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                                      {isEn ? meta.enLabel : meta.faLabel} · {meta.dir.toUpperCase()}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                      {isExtendedLanguage(language) && (
                        <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-relaxed">
                          {tr(
                            'بخش‌های اصلی رابط کاربری به زبان انتخاب‌شده ترجمه می‌شوند و عبارت‌های تخصصی تکمیلی به‌صورت خوانا از زبان پایه هم‌جهت نمایش داده خواهند شد.',
                            'Core interface labels use your selected language; specialized secondary strings seamlessly fall back to the matching script direction.'
                          )}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {tr('تم محیط مرورگر', 'Browser Theme')}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {tr('جابه‌جایی بین حالت روز (روشن) و شب (تاریک)', 'Switch between Light and Dark mode')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    className="flex items-center gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 px-4 py-2 text-xs font-medium text-slate-800 dark:text-slate-100"
                  >
                    {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                    <span>
                      {theme === 'dark'
                        ? tr('تم شب فعال است', 'Dark Theme Active')
                        : tr('تم روز فعال است', 'Light Theme Active')}
                    </span>
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {tr('حالت تاریک اجباری (Force Dark Mode)', 'Force Dark Mode')}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {tr(
                        'تیره کردن خودکار صفحات وب روشن بدون تغییر رنگ تصاویر و ویدیوها',
                        'Automatically darken bright web pages while preserving image and video colors'
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleForceDark}
                    aria-pressed={forceDark}
                    className={`rounded-xl px-4 py-2 text-xs font-medium transition-colors ${
                      forceDark
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {forceDark ? tr('فعال', 'On') : tr('غیرفعال', 'Off')}
                  </button>
                </div>

                {/* Boss Mode & Share-Screen Safe Mode */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {tr('کلید وحشت و حالت امن اشتراک‌گذاری صفحه (Boss Mode)', 'Panic Key & Safe Screen-Share Mode (Boss Mode)')}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {tr('با زدن کلید ', 'Press ')}
                        <kbd className="font-mono-code rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">F9</kbd>{' '}
                        {tr('یا', 'or')}{' '}
                        <kbd className="font-mono-code rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">Alt+Shift+B</kbd>{' '}
                        {tr(
                          'تمام ابزارهای خاص، نوار ضبط و آیکون‌های اضافه مخفی می‌شوند.',
                          'to instantly hide special tools, recording bars, and extra badges.'
                        )}
                      </div>
                    </div>
                  </div>
                  <label className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 cursor-pointer">
                    <span className="text-[11px] text-slate-700 dark:text-slate-300">
                      {tr(
                        'هنگام فعال‌شدن حالت امن، فوراً به صفحه تب جدید جابه‌جا شو (با F9 مجدد برمی‌گردد)',
                        'Switch immediately to a clean New Tab page in Safe Mode (press F9 again to restore)'
                      )}
                    </span>
                    <input
                      type="checkbox"
                      checked={bossMode.switchToSafeTab}
                      onChange={(e) =>
                        onUpdateBossMode({ ...bossMode, switchToSafeTab: e.target.checked })
                      }
                      className="h-4 w-4 accent-indigo-600 rounded"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <span className="text-[11px] text-slate-700 dark:text-slate-300">
                      {tr(
                        'قطع فوری صدای تب فعال هنگام زدن کلید وحشت',
                        'Instantly mute the active tab when pressing the panic key'
                      )}
                    </span>
                    <input
                      type="checkbox"
                      checked={bossMode.muteActiveAudio}
                      onChange={(e) =>
                        onUpdateBossMode({ ...bossMode, muteActiveAudio: e.target.checked })
                      }
                      className="h-4 w-4 accent-indigo-600 rounded"
                    />
                  </label>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {tr('میانبرهای صفحه‌کلید', 'Keyboard Shortcuts')}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                    <div className="flex items-center justify-between">
                      <span>{tr('تب جدید', 'New Tab')}</span>
                      <kbd className="font-mono-code rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">Ctrl+T</kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>{tr('بستن تب', 'Close Tab')}</span>
                      <kbd className="font-mono-code rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">Ctrl+W</kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>{tr('نوار آدرس', 'Address Bar')}</span>
                      <kbd className="font-mono-code rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">Ctrl+L</kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>{tr('جستجو در صفحه', 'Find in Page')}</span>
                      <kbd className="font-mono-code rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">Ctrl+F</kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>{tr('بزرگ‌نمایی / بازنشانی', 'Zoom / Reset')}</span>
                      <kbd className="font-mono-code rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">Ctrl + / - / 0</kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>{tr('بوکمارک / تاریخچه', 'Bookmarks / History')}</span>
                      <kbd className="font-mono-code rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">Ctrl+B / H</kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>{tr('کلید وحشت / حالت امن', 'Panic Key / Safe Mode')}</span>
                      <kbd className="font-mono-code rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">F9</kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>{tr('ضبط صفحه / اسکرین‌شات', 'Record / Screenshot')}</span>
                      <kbd className="font-mono-code rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">Alt+Shift+R / S</kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>{tr('بازگردانی تب بسته‌شده', 'Reopen Closed Tab')}</span>
                      <kbd className="font-mono-code rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">Ctrl+Shift+T</kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>{tr('پنجره شناور همیشه‌رو', 'Floating Mini Window')}</span>
                      <kbd className="font-mono-code rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">Alt+Shift+P</kbd>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'about' && (
              <div className="space-y-5">
                {/* Brand Header */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-l from-indigo-50/70 via-white to-slate-50 dark:from-indigo-950/25 dark:via-[#151923] dark:to-[#12151C] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      {tr('مرورگر سپنج (Sepanj Browser)', 'Sepanj Browser')}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {tr(
                        'سرپناهی امن در هیاهوی وب — طراحی و توسعه توسط KeyXerxes',
                        'A safe shelter in the noise of the web — Designed & developed by KeyXerxes'
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      dir="ltr"
                      className="font-mono-code rounded-xl border border-indigo-200 dark:border-indigo-900/70 bg-white dark:bg-[#10131A] px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300"
                    >
                      v{updateState?.currentVersion || '1.4.0'}
                    </span>
                    <span className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10131A] px-2.5 py-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                      {!isElectron
                        ? tr('نسخه وب', 'Web Preview')
                        : updateState?.isPortable
                          ? tr('نسخه پرتابل', 'Portable Build')
                          : tr('نسخه نصبی', 'Installed Build')}
                    </span>
                  </div>
                </div>

                {privacy.nationalInternetMode && (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/25 px-3.5 py-2.5 text-xs text-emerald-900 dark:text-emerald-200">
                    <div className="flex items-center gap-2">
                      <Wifi className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>
                        {tr(
                          'حالت نت ملی فعال است — بررسی خودکار آپدیت از GitHub متوقف شده است.',
                          'National Net Mode is active — GitHub update checks are paused.'
                        )}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('national')}
                      className="shrink-0 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-[#191D26] px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300"
                    >
                      {tr('مدیریت', 'Manage')}
                    </button>
                  </div>
                )}

                {/* Auto-Update Panel */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#191D26] p-4 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {tr('به‌روزرسانی خودکار (GitHub Releases)', 'Automatic Updates (GitHub Releases)')}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {updateState?.isPortable
                          ? tr(
                              'در نسخه پرتابل، پس از پیدا شدن نسخه جدید لینک دانلود مستقیم نمایش داده می‌شود.',
                              'On portable builds, a direct download link appears whenever a new release is found.'
                            )
                          : tr(
                              'فقط تغییرات نسخه جدید به‌صورت کم‌حجم در پس‌زمینه دانلود و بی‌صدا درون مرورگر اعمال می‌شود.',
                              'Only changed blocks download automatically in the background and apply silently inside the browser.'
                            )}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={
                        Boolean(privacy.nationalInternetMode) ||
                        updateState?.status === 'checking' ||
                        updateState?.status === 'downloading' ||
                        updateState?.status === 'installing'
                      }
                      onClick={() => onCheckForUpdates?.()}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed px-4 py-2 text-xs font-medium text-white shadow-xs transition-colors"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${
                          updateState?.status === 'checking' || updateState?.status === 'installing' ? 'animate-spin' : ''
                        }`}
                      />
                      <span>
                        {updateState?.status === 'checking'
                          ? tr('در حال بررسی...', 'Checking...')
                          : tr('بررسی به‌روزرسانی', 'Check for Updates')}
                      </span>
                    </button>
                  </div>

                  {/* Live Update Status Box */}
                  {updateState?.status === 'not-available' && (
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/25 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-300">
                      <Check className="h-4 w-4 shrink-0" />
                      <span>
                        {tr('شما از آخرین نسخه مرورگر سپنج (', 'You are running the latest version of Sepanj Browser (')}
                        <span dir="ltr" className="font-mono-code font-semibold">
                          v{updateState.currentVersion}
                        </span>
                        {tr(') استفاده می‌کنید.', ').')}
                      </span>
                    </div>
                  )}

                  {updateState?.status === 'error' && (
                    <div className="flex items-start gap-2 rounded-xl border border-rose-200/80 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/25 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-300">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{updateState.errorMessage || tr('خطا در بررسی به‌روزرسانی.', 'Failed to check for updates.')}</span>
                    </div>
                  )}

                  {updateState?.status === 'available' && (
                    <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/70 bg-indigo-50/50 dark:bg-indigo-950/20 p-4 space-y-3.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                          <div className="space-y-0.5">
                            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {tr('نسخه جدید موجود است:', 'New version available:')}{' '}
                              <span dir="ltr" className="font-mono-code text-indigo-600 dark:text-indigo-400">
                                v{updateState.latestVersion}
                              </span>
                            </div>
                            {updateState.isPortable && (
                              <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                                {tr(
                                  'برای به‌روزرسانی نسخه پرتابل، فایل جدید را مستقیماً از صفحه Releases گیت‌هاب دانلود کنید.',
                                  'Download the latest portable build directly from GitHub Releases.'
                                )}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      {updateState.releaseNotes ? (
                        <div className="max-h-56 overflow-y-auto border-t border-indigo-200/60 dark:border-indigo-900/50 pt-3 pe-1">
                          <ReleaseNotesView
                            markdown={updateState.releaseNotes}
                            lang={notesLang}
                            compact
                            showLanguageToggle
                            onChangeLang={setNotesLang}
                          />
                        </div>
                      ) : !updateState.isPortable ? (
                        <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                          {tr(
                            'برای دریافت نسخه جدید روی دکمه دانلود کلیک کنید.',
                            'Click Download to fetch the new version.'
                          )}
                        </p>
                      ) : null}

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        {updateState.isPortable || !isElectron ? (
                          <button
                            type="button"
                            onClick={() => onOpenReleasePage?.(updateState.downloadUrl)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-medium text-white transition-colors"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>{tr('دانلود مستقیم از Releases', 'Download from Releases')}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onDownloadUpdate?.()}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-medium text-white transition-colors"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>{tr('دانلود', 'Download')}</span>
                          </button>
                        )}
                        {onOpenWhatsNew && (
                          <button
                            type="button"
                            onClick={() => {
                              onOpenWhatsNew();
                              onClose();
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#191D26] hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
                          >
                            <span>{tr('نمایش در صفحه کامل', 'Open full changelog')}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {updateState?.status === 'downloading' && (
                    <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 p-3.5 space-y-2">
                      <div className="flex items-center justify-between text-xs font-medium text-slate-800 dark:text-slate-200">
                        <span>{tr('در حال دانلود نسخه جدید...', 'Downloading new version...')}</span>
                        <span dir="ltr" className="font-mono-code">
                          {Math.round(updateState.percent || 0)}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                        <div
                          style={{ width: `${Math.max(0, Math.min(100, updateState.percent || 0))}%` }}
                          className="h-full rounded-full bg-gradient-to-l from-indigo-500 to-emerald-500 transition-all duration-300"
                        />
                      </div>
                      <div
                        dir="ltr"
                        className="text-[11px] font-mono-code text-slate-500 dark:text-slate-400 text-left"
                      >
                        {updateState.total > 0
                          ? `${formatBytes(updateState.transferred)} / ${formatBytes(updateState.total)}`
                          : formatBytes(updateState.transferred)}
                        {updateState.bytesPerSecond > 0
                          ? ` · ${formatBytes(updateState.bytesPerSecond)}/s`
                          : ''}
                      </div>
                    </div>
                  )}

                  {updateState?.status === 'downloaded' && (
                    <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/25 p-4 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="text-xs text-emerald-900 dark:text-emerald-200">
                          {tr('نسخه', 'Version')}{' '}
                          <span dir="ltr" className="font-mono-code font-semibold">
                            v{updateState.latestVersion}
                          </span>{' '}
                          {tr(
                            'دانلود و اعتبارسنجی شد — با یک کلیک بی‌صدا جایگزین و باز راه‌اندازی می‌شود.',
                            'is downloaded and verified — click once to apply silently and restart.'
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onInstallUpdate?.()}
                          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white transition-colors"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span>{tr('راه‌اندازی مجدد و اعمال', 'Restart & Apply')}</span>
                        </button>
                      </div>
                      {updateState.releaseNotes && (
                        <div className="max-h-48 overflow-y-auto border-t border-emerald-200/70 dark:border-emerald-900/50 pt-3 pe-1">
                          <ReleaseNotesView
                            markdown={updateState.releaseNotes}
                            lang={notesLang}
                            compact
                            showLanguageToggle
                            onChangeLang={setNotesLang}
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {updateState?.status === 'installing' && (
                    <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/25 px-3.5 py-3 text-xs text-emerald-900 dark:text-emerald-200">
                      <RefreshCw className="h-4 w-4 shrink-0 animate-spin text-emerald-600 dark:text-emerald-400" />
                      <span>
                        {tr(
                          'در حال اعمال بی‌صدای به‌روزرسانی و بازگشایی مجدد مرورگر سپنج...',
                          'Applying update silently and reopening Sepanj Browser...'
                        )}
                      </span>
                    </div>
                  )}
                </div>

                {/* Repository & What's New Links */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {onOpenWhatsNew && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenWhatsNew();
                        onClose();
                      }}
                      className="flex items-center justify-between rounded-xl border border-indigo-200/80 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/20 hover:border-indigo-400 px-3.5 py-2.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 transition-colors"
                    >
                      <span>{tr('تازه‌ها و تاریخچه نسخه‌ها', "What's New & Changelog")}</span>
                      <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onOpenReleasePage?.('https://github.com/keyxerxes/sepanj-browser')
                    }
                    className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#13161D] hover:border-indigo-400 px-3.5 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
                  >
                    <span>{tr('مخزن پروژه در GitHub', 'GitHub Repository')}</span>
                    <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenReleasePage?.(
                        'https://github.com/keyxerxes/sepanj-browser/releases/latest'
                      )
                    }
                    className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#13161D] hover:border-indigo-400 px-3.5 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
                  >
                    <span>{tr('صفحه دانلود Releases', 'Releases Download Page')}</span>
                    <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
