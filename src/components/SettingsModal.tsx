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
} from '../types/browser';
import {
  SPOOF_PRESETS,
  formatBytes,
  validateCustomBlockedDomain,
} from '../utils/browserEngine';
import { applyPerformancePreset } from '../utils/performanceControl';
import { ToolbarCustomizer } from './ToolbarCustomizer';

export type SettingsTab =
  | 'toolbar'
  | 'media'
  | 'datasaver'
  | 'performance'
  | 'passwords'
  | 'appearance'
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
  updateState?: AppUpdateState;
  isElectron?: boolean;
  onCheckForUpdates?: () => void;
  onDownloadUpdate?: () => void;
  onInstallUpdate?: () => void;
  onOpenReleasePage?: (url?: string) => void;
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
  updateState,
  isElectron = false,
  onCheckForUpdates,
  onDownloadUpdate,
  onInstallUpdate,
  onOpenReleasePage,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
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
      setDomainError(res.error);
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
      label: 'مشخصات دلخواه',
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
      setPwFormError('آدرس سایت، نام کاربری و رمز عبور هر سه الزامی هستند.');
      return;
    }
    let normalizedOrigin = rawOrigin;
    try {
      const parsed = new URL(
        /^https?:\/\//i.test(rawOrigin) ? rawOrigin : `https://${rawOrigin}`
      );
      normalizedOrigin = parsed.origin;
    } catch {
      setPwFormError('آدرس سایت معتبر نیست (مثلاً github.com یا https://site.ir).');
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
    { id: 'toolbar', label: 'چیدمان نوارها (Drag & Drop)', icon: LayoutGrid },
    { id: 'media', label: 'دوربین و میکروفون', icon: Camera },
    { id: 'datasaver', label: 'بهینه‌سازی مصرف اینترنت', icon: Gauge },
    { id: 'performance', label: 'مدیریت رم و CPU', icon: Cpu },
    { id: 'passwords', label: 'رمزهای عبور', icon: KeyRound },
    { id: 'appearance', label: 'ظاهر و کلید وحشت', icon: Sun },
    { id: 'privacy', label: 'حریم خصوصی (اختیاری)', icon: Shield },
    { id: 'spoof', label: 'هویت مرورگر (اختیاری)', icon: Laptop },
    { id: 'about', label: 'درباره ما', icon: Info },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="تنظیمات مرورگر سپنج"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/35 dark:bg-black/65 backdrop-blur-[2px] p-2.5 sm:p-4"
    >
      <div
        dir="rtl"
        className="animate-pop-in flex flex-col md:flex-row h-[88dvh] max-h-[640px] w-full max-w-3xl overflow-hidden rounded-2xl bg-white dark:bg-[#171A22] border border-slate-200 dark:border-slate-800 shadow-2xl text-right"
      >
        {/* Settings Left Nav (Desktop) / Top Horizontal Tabs (Mobile) */}
        <div className="w-full md:w-56 shrink-0 border-b md:border-b-0 md:border-l border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#13161D] p-3 md:p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between px-1 pb-2.5 md:px-2 md:pb-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                تنظیمات مرورگر
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="بستن تنظیمات"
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
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="hidden md:block rounded-xl bg-white dark:bg-[#1A1E28] border border-slate-200/80 dark:border-slate-800 p-3 text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
            <div>درخواست‌های مسدودشده</div>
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
              aria-label="بستن تنظیمات"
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
                        بهینه‌سازی مصرف اینترنت (Data Saver)
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                        با روشن کردن این حالت، هدر استاندارد <span className="font-mono-code">Save-Data: on</span> برای دریافت نسخه‌های سبک‌تر ارسال می‌شود، بارگذاری تنبل (Lazy Load) تصاویر فعال شده، لینک‌های پیش‌بارگذاری پس‌زمینه (Prefetch) حذف می‌شوند و اسکریپت‌های تبلیغاتی و ردیاب سنگین مسدود می‌گردند.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(privacy.dataSaverEnabled)}
                    aria-label="بهینه‌سازی مصرف اینترنت"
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
                        privacy.dataSaverEnabled ? '-translate-x-6' : '-translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Live Bandwidth Savings Summary */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#191D26] p-3.5">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      درخواست‌های سنگین حذف‌شده
                    </div>
                    <div className="mt-1 text-lg font-semibold font-mono-code text-slate-900 dark:text-slate-100">
                      {dataSavedStats.requests}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#191D26] p-3.5">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      صرفه‌جویی تخمینی اینترنت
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
                    تنظیمات جزئی صرفه‌جویی در حجم اینترنت
                  </div>
                  {(
                    [
                      {
                        key: 'dataSaverBlockMediaAutoplay',
                        defaultVal: true,
                        title: 'توقف بارگذاری و پخش خودکار ویدیو و صوت',
                        desc: 'از دانلود خودکار ویدیوهای پس‌زمینه جلوگیری می‌کند؛ ویدیوها فقط زمانی که خودتان دکمه پخش را بزنید بارگذاری می‌شوند.',
                      },
                      {
                        key: 'dataSaverBlockWebFonts',
                        defaultVal: true,
                        title: 'مسدودسازی فونت‌های وب سنگین (.woff / .ttf)',
                        desc: 'به جای دانلود فونت‌های چندصدمگابایتی سایت‌ها، صفحات سریع‌تر با فونت استاندارد سیستم نمایش داده می‌شوند.',
                      },
                      {
                        key: 'dataSaverBlockImages',
                        defaultVal: false,
                        title: 'حالت فوق‌کم‌مصرف متنی (مسدودسازی تصاویر صفحات)',
                        desc: 'مناسب برای اینترنت بسیار ضعیف یا بسته محدود؛ از دانلود عکس‌های حجیم صفحات وب جلوگیری می‌کند.',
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
                    پروفایل مدیریت منابع (رم و پردازنده)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        {
                          id: 'eco' as PerformancePreset,
                          title: 'اقتصادی (کم‌مصرف)',
                          desc: 'خواب سریع تب‌ها (۵د)، بافر ۳۰ث سبک و حذف افکت‌های گرافیکی',
                        },
                        {
                          id: 'balanced' as PerformancePreset,
                          title: 'متعادل (پیشنهادی)',
                          desc: 'خواب خودکار ۱۵د، بافر ۶۰ث (۱۰ فریم) و تعادل سرعت و رم',
                        },
                        {
                          id: 'performance' as PerformancePreset,
                          title: 'حداکثر قدرت',
                          desc: 'بدون خواب خودکار تب‌ها، بافر ۱۲۰ث واضح و روان (۱۵ فریم)',
                        },
                      ] as const
                    ).map((item) => {
                      const active = performance.preset === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onUpdatePerformance(applyPerformancePreset(item.id, performance))}
                          className={`flex flex-col items-start rounded-xl border p-3 text-right transition-all ${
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
                          خواب خودکار تب‌های غیرفعال (Tab Sleeping)
                        </div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                          تب‌های پس‌زمینه را پس از بیکاری به خواب می‌برد تا رم آزاد شود (تب فعال، سنجاق‌شده، دوتایی، شکار اسلاید و بازپخش هرگز خوابانده نمی‌شوند).
                        </p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      aria-label="خواب خودکار تب‌های غیرفعال"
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
                        زمان بیکاری قبل از خواب تب:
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
                            {mins} دقیقه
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
                      آزادسازی فوری رم و کش مرورگر
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                      هم‌اکنون {openTabsCount} تب باز و {sleepingTabsCount} تب در خواب دارید.
                      {reclaimStatus ? ` — ${reclaimStatus}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await onReclaimMemoryNow?.();
                      setReclaimStatus(
                        res && res.sleptCount > 0
                          ? `${res.sleptCount} تب به خواب رفت و کش آزاد شد`
                          : 'کش پاک‌سازی و رم آزاد شد'
                      );
                      window.setTimeout(() => setReclaimStatus(''), 3200);
                    }}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white shadow-2xs"
                  >
                    <Zap className="h-3.5 w-3.5" />
                    <span>آزادسازی فوری رم</span>
                  </button>
                </div>

                {/* Rolling Replay Resource Caps */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    سقف مصرف رم برای بازپخش لحظات اخیر کلاس (تصویر + صدا)
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      مدت نگهداری در رم:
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
                          {sec} ثانیه
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      کیفیت و نرخ فریم (اثر روی CPU):
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { fps: 8, width: 960, label: 'کم‌مصرف (8 FPS)' },
                          { fps: 10, width: 1280, label: 'متعادل (10 FPS)' },
                          { fps: 15, width: 1280, label: 'روان (15 FPS)' },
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
                        کاهش انیمیشن‌ها و افکت‌های گرافیکی رابط کاربری
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        حذف بلور پس‌زمینه و انیمیشن‌ها برای کاهش مصرف CPU در لپ‌تاپ‌های ضعیف‌تر.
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
                        شتاب‌سخت‌افزاری کارت گرافیک (Hardware Acceleration)
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        در سیستم‌های دارای رم گرافیکی پایین می‌توانید خاموش کنید تا بار به CPU منتقل شود (نیازمند راه‌اندازی مجدد).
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
              </div>
            )}

            {activeTab === 'privacy' && (
              <>
                <p className="rounded-xl bg-slate-50 dark:bg-[#13161D] border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                  برای سازگاری کامل با تمام سایت‌های روزمره (مانند گوگل کروم)، این فیلترها به‌صورت پیش‌فرض خاموش هستند و فقط در صورت نیاز می‌توانید هرکدام را روشن کنید. محافظت مخفی‌ماندن تعویض تب همیشه به‌طور خودکار فعال است.
                </p>
                <div className="space-y-3">
                  {(
                    [
                      {
                        key: 'httpsOnly',
                        title: 'حالت اجباری HTTPS (HTTPS-Only Mode)',
                        desc: 'ارتقای خودکار تمام درخواست‌های HTTP به HTTPS امن.',
                      },
                      {
                        key: 'adAndTrackerBlocking',
                        title: 'مسدودسازی تبلیغات، ردیاب‌ها و سایت‌های نامناسب',
                        desc: 'فیلتر کردن دامنه‌های ردیابی، پاپ‌آپ‌ها و تبلیغات در سطح شبکه.',
                      },
                      {
                        key: 'webrtcIpProtection',
                        title: 'محافظت از نشت IP در WebRTC',
                        desc: 'جلوگیری از افشای آدرس IP واقعی از طریق سوکت‌های UDP غیرپراکسی.',
                      },
                      {
                        key: 'safeSearch',
                        title: 'اجباری‌سازی SafeSearch در موتورهای جستجو',
                        desc: 'اعمال فیلتر جستجوی ایمن در گوگل، بینگ و داک‌داک‌گو.',
                      },
                      {
                        key: 'clearDataOnExit',
                        title: 'پاک‌سازی خودکار کوکی‌ها و کش هنگام خروج',
                        desc: 'حذف نشست‌ها، کوکی‌ها و حافظه موقت هنگام بستن مرورگر.',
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
                    لیست سیاه دامنه‌های دلخواه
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
                        placeholder="مثلاً tracker-example.com"
                        aria-label="دامنه جدید برای مسدودسازی"
                        dir="ltr"
                        className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-medium text-white transition-colors"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>افزودن</span>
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
                            aria-label={`حذف دامنه ${dom}`}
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
                      پاک‌سازی دستی کوکی‌ها و کش
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      حذف فوری تاریخچه، کش و داده‌های ذخیره‌شده سایت‌ها
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearNow}
                    className="flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/50 px-3.5 py-2 text-xs font-medium text-rose-700 dark:text-rose-300 transition-colors"
                  >
                    {clearedBanner ? <Check className="h-3.5 w-3.5" /> : <Trash2 className="h-3.5 w-3.5" />}
                    <span>{clearedBanner ? 'پاک‌سازی شد' : 'پاک‌سازی فوری'}</span>
                  </button>
                </div>
              </>
            )}

            {activeTab === 'spoof' && (
              <div className="space-y-5">
                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  پروفایل انتخابی هم‌زمان روی هدرهای HTTP شبکه و مقادیر جاوااسکریپت
                  (<span className="font-mono-code">navigator.userAgent</span>،{' '}
                  <span className="font-mono-code">navigator.platform</span> و{' '}
                  <span className="font-mono-code">userAgentData</span>) اعمال می‌شود.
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
                        className={`flex flex-col items-start rounded-xl border p-3.5 text-right transition-all duration-200 hover:scale-[1.01] hover:shadow-xs ${
                          selected
                            ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {preset.label}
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
                    مشخصات دلخواه (Custom User-Agent & Platform)
                  </div>
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={customUa}
                      onChange={(e) => setCustomUa(e.target.value)}
                      placeholder="User-Agent دلخواه"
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
                        اعمال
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
                    <span>سیاست و افکت پیش‌فرض وبکم</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'allow', label: 'عادی (تصویر واقعی)' },
                        { id: 'loading', label: 'فقط دایره لودینگ' },
                        { id: 'low-quality', label: 'کاهش کیفیت (تار)' },
                        { id: 'pixelated', label: 'پیکسلی (شطرنجی)' },
                        { id: 'noisy', label: 'نویز و برفک' },
                        { id: 'glitch', label: 'قطع و وصل (لگ)' },
                        { id: 'freeze', label: 'فریز طبیعی (قفل تصویر)' },
                        { id: 'deny', label: 'رد دسترسی (مسدود)' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateMediaPolicies(opt.id, micPolicy, micIntensity)}
                        className={`rounded-xl border py-2.5 px-2 text-xs font-medium transition-all duration-200 hover:scale-[1.03] ${
                          cameraPolicy === opt.id
                            ? opt.id === 'deny'
                              ? 'border-rose-500 bg-rose-600 text-white shadow-xs'
                              : 'border-indigo-500 bg-indigo-600 text-white shadow-xs'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5 pt-4 border-t border-slate-200/80 dark:border-slate-800">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                    <Mic className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    <span>سیاست پیش‌فرض میکروفون</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'allow', label: 'اجازه عادی' },
                        { id: 'degraded', label: 'افت کیفیت و خش‌خش' },
                        { id: 'deny', label: 'رد' },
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
                      شدت افت کیفیت میکروفون (فیلتر تلفنی + Bitcrusher + خش‌خش)
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'low', label: 'کم' },
                          { id: 'medium', label: 'متوسط' },
                          { id: 'high', label: 'زیاد' },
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
                  هنگام ورود به هر سایت، مرورگر سپنج (مشابه کروم) پیشنهاد ذخیره نام کاربری و رمز عبور را نمایش می‌دهد و در مراجعات بعدی فرم ورود را خودکار پر می‌کند. نشست‌های لاگین (کوکی‌ها و حافظه سایت‌ها) نیز پس از بستن مرورگر حفظ می‌شوند.
                </p>

                {/* Search Saved Passwords */}
                <div className="relative flex items-center">
                  <Search className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={pwSearch}
                    onChange={(e) => setPwSearch(e.target.value)}
                    placeholder="جستجو بر اساس آدرس سایت یا نام کاربری..."
                    aria-label="جستجوی رمزهای ذخیره‌شده"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] pr-9 pl-3 py-2 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                {/* Saved Passwords List */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-900 dark:text-slate-100">
                    <span>حساب‌های ذخیره‌شده ({savedPasswords.length})</span>
                  </div>

                  {filteredPasswords.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 py-6 text-center text-xs text-slate-400">
                      {savedPasswords.length === 0
                        ? 'هنوز نام کاربری و رمز عبوری ذخیره نشده است.'
                        : 'موردی مطابق جستجوی شما پیدا نشد.'}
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
                                className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100 text-right font-mono-code"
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
                                aria-label={revealed ? 'مخفی کردن رمز' : 'نمایش رمز'}
                                title={revealed ? 'مخفی کردن' : 'نمایش رمز'}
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
                                aria-label="کپی رمز عبور"
                                title="کپی رمز عبور"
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
                                aria-label={`حذف رمز ${item.origin}`}
                                title="حذف رمز"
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
                    افزودن دستی حساب کاربری
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={newPwOrigin}
                      onChange={(e) => {
                        setNewPwOrigin(e.target.value);
                        if (pwFormError) setPwFormError('');
                      }}
                      placeholder="سایت (مثلاً github.com)"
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
                      placeholder="نام کاربری یا ایمیل"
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
                      placeholder="رمز عبور"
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
                        رمزها در نسخه دسکتاپ با رمزنگاری امن سیستم‌عامل (safeStorage) ذخیره می‌شوند.
                      </span>
                    )}
                    <button
                      type="submit"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-medium text-white transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>ذخیره</span>
                    </button>
                  </div>
                </form>

                {/* Never-Save Origins List */}
                {neverSaveOrigins.length > 0 && (
                  <div className="space-y-2 pt-3 border-t border-slate-200/80 dark:border-slate-800">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                      <Ban className="h-3.5 w-3.5 text-rose-500" />
                      <span>سایت‌هایی که ذخیره رمز برای آن‌ها غیرفعال شده</span>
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
                            aria-label={`بازگردانی پیشنهاد ذخیره برای ${origin}`}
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
                <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      تم محیط مرورگر
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      جابه‌جایی بین حالت روز (روشن) و شب (تاریک)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    className="flex items-center gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 px-4 py-2 text-xs font-medium text-slate-800 dark:text-slate-100"
                  >
                    {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                    <span>{theme === 'dark' ? 'تم شب فعال است' : 'تم روز فعال است'}</span>
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      حالت تاریک اجباری (Force Dark Mode)
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      تیره کردن خودکار صفحات وب روشن بدون تغییر رنگ تصاویر و ویدیوها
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
                    {forceDark ? 'فعال' : 'غیرفعال'}
                  </button>
                </div>

                {/* Boss Mode & Share-Screen Safe Mode */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        کلید وحشت و حالت امن اشتراک‌گذاری صفحه (Boss Mode)
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        با زدن کلید <kbd className="font-mono-code rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">F9</kbd> یا <kbd className="font-mono-code rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">Alt+Shift+B</kbd> تمام ابزارهای خاص، نوار ضبط و آیکون‌های اضافه مخفی می‌شوند.
                      </div>
                    </div>
                  </div>
                  <label className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 cursor-pointer">
                    <span className="text-[11px] text-slate-700 dark:text-slate-300">
                      هنگام فعال‌شدن حالت امن، فوراً به صفحه تب جدید جابه‌جا شو (با F9 مجدد برمی‌گردد)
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
                      قطع فوری صدای تب فعال هنگام زدن کلید وحشت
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
                    میانبرهای صفحه‌کلید
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                    <div className="flex items-center justify-between">
                      <span>تب جدید</span>
                      <kbd className="font-mono-code rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">Ctrl+T</kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>بستن تب</span>
                      <kbd className="font-mono-code rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">Ctrl+W</kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>نوار آدرس</span>
                      <kbd className="font-mono-code rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">Ctrl+L</kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>جستجو در صفحه</span>
                      <kbd className="font-mono-code rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">Ctrl+F</kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>بزرگ‌نمایی / بازنشانی</span>
                      <kbd className="font-mono-code rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">Ctrl + / - / 0</kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>بوکمارک / تاریخچه</span>
                      <kbd className="font-mono-code rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">Ctrl+B / H</kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>کلید وحشت / حالت امن</span>
                      <kbd className="font-mono-code rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">F9</kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>ضبط صفحه / اسکرین‌شات</span>
                      <kbd className="font-mono-code rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">Alt+Shift+R / S</kbd>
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
                      مرورگر سپنج (Sepanj Browser)
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      سرپناهی امن در هیاهوی وب — طراحی و توسعه توسط KeyXerxes
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      dir="ltr"
                      className="font-mono-code rounded-xl border border-indigo-200 dark:border-indigo-900/70 bg-white dark:bg-[#10131A] px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300"
                    >
                      v{updateState?.currentVersion || '1.0.0'}
                    </span>
                    <span className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10131A] px-2.5 py-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                      {!isElectron
                        ? 'نسخه وب'
                        : updateState?.isPortable
                          ? 'نسخه پرتابل'
                          : 'نسخه نصبی'}
                    </span>
                  </div>
                </div>

                {/* Auto-Update Panel */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#191D26] p-4 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        به‌روزرسانی خودکار (GitHub Releases)
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {updateState?.isPortable
                          ? 'در نسخه پرتابل، پس از پیدا شدن نسخه جدید لینک دانلود مستقیم نمایش داده می‌شود.'
                          : 'نسخه‌های جدید در پس‌زمینه بررسی شده و فقط با تایید شما دانلود و نصب می‌شوند.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={
                        updateState?.status === 'checking' ||
                        updateState?.status === 'downloading'
                      }
                      onClick={() => onCheckForUpdates?.()}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed px-4 py-2 text-xs font-medium text-white shadow-xs transition-colors"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${
                          updateState?.status === 'checking' ? 'animate-spin' : ''
                        }`}
                      />
                      <span>
                        {updateState?.status === 'checking'
                          ? 'در حال بررسی...'
                          : 'بررسی به‌روزرسانی'}
                      </span>
                    </button>
                  </div>

                  {/* Live Update Status Box */}
                  {updateState?.status === 'not-available' && (
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/25 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-300">
                      <Check className="h-4 w-4 shrink-0" />
                      <span>
                        شما از آخرین نسخه مرورگر سپنج (
                        <span dir="ltr" className="font-mono-code font-semibold">
                          v{updateState.currentVersion}
                        </span>
                        ) استفاده می‌کنید.
                      </span>
                    </div>
                  )}

                  {updateState?.status === 'error' && (
                    <div className="flex items-start gap-2 rounded-xl border border-rose-200/80 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/25 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-300">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{updateState.errorMessage || 'خطا در بررسی به‌روزرسانی.'}</span>
                    </div>
                  )}

                  {updateState?.status === 'available' && (
                    <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/70 bg-indigo-50/60 dark:bg-indigo-950/25 p-3.5 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                          <div className="space-y-0.5">
                            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                              نسخه جدید موجود است:{' '}
                              <span dir="ltr" className="font-mono-code text-indigo-600 dark:text-indigo-400">
                                v{updateState.latestVersion}
                              </span>
                            </div>
                            <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                              {updateState.isPortable
                                ? 'برای به‌روزرسانی نسخه پرتابل، فایل جدید را مستقیماً از صفحه Releases گیت‌هاب دانلود کنید.'
                                : updateState.releaseNotes ||
                                  'برای دریافت نسخه جدید روی دکمه دانلود کلیک کنید.'}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {updateState.isPortable || !isElectron ? (
                          <button
                            type="button"
                            onClick={() => onOpenReleasePage?.(updateState.downloadUrl)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-medium text-white transition-colors"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>دانلود مستقیم از Releases</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onDownloadUpdate?.()}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-medium text-white transition-colors"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>دانلود</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {updateState?.status === 'downloading' && (
                    <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 p-3.5 space-y-2">
                      <div className="flex items-center justify-between text-xs font-medium text-slate-800 dark:text-slate-200">
                        <span>در حال دانلود نسخه جدید...</span>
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
                    <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/25 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-xs text-emerald-900 dark:text-emerald-200">
                        نسخه{' '}
                        <span dir="ltr" className="font-mono-code font-semibold">
                          v{updateState.latestVersion}
                        </span>{' '}
                        با موفقیت دانلود و اعتبارسنجی شد و آماده نصب است.
                      </div>
                      <button
                        type="button"
                        onClick={() => onInstallUpdate?.()}
                        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white transition-colors"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>راه‌اندازی مجدد و نصب</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Repository Links */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenReleasePage?.('https://github.com/keyxerxes/sepanj-browser')
                    }
                    className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#13161D] hover:border-indigo-400 px-3.5 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
                  >
                    <span>مخزن پروژه در GitHub</span>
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
                    <span>صفحه دانلود Releases</span>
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
