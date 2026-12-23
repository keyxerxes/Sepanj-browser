import { useState, useEffect } from 'react';
import {
  Camera,
  Mic,
  ShieldAlert,
  Loader2,
  Radio,
  X,
  MapPin,
  Bell,
  Clipboard,
  MonitorUp,
  Music,
  MousePointer,
  ExternalLink,
  Maximize2,
  ShieldQuestion,
  Check,
} from 'lucide-react';
import type {
  CameraPolicy,
  MicPolicy,
  MicDegradeIntensity,
  PermissionPromptRequest,
  PermissionPromptDecision,
  SitePermissionKind,
} from '../types/browser';

interface PermissionModalProps {
  request: PermissionPromptRequest | null;
  defaultCameraPolicy: CameraPolicy;
  defaultMicPolicy: MicPolicy;
  defaultIntensity: MicDegradeIntensity;
  onRespond: (decision: PermissionPromptDecision) => void;
  onDismiss: () => void;
}

const GENERIC_PERMISSION_META: Record<
  Exclude<SitePermissionKind, 'camera' | 'microphone' | 'media'>,
  { title: string; description: string; icon: typeof MapPin }
> = {
  geolocation: {
    title: 'درخواست دسترسی به موقعیت مکانی',
    description: 'این وب‌سایت می‌خواهد موقعیت جغرافیایی تقریبی یا دقیق شما را بداند.',
    icon: MapPin,
  },
  notifications: {
    title: 'درخواست ارسال اعلان‌ها (Notifications)',
    description: 'این وب‌سایت می‌خواهد اعلان‌های دسکتاپ برای شما نمایش دهد.',
    icon: Bell,
  },
  'clipboard-read': {
    title: 'درخواست خواندن کلیپ‌بورد',
    description: 'این وب‌سایت می‌خواهد متن یا تصویر کپی‌شده در حافظه موقت (Clipboard) را بخواند.',
    icon: Clipboard,
  },
  'clipboard-write': {
    title: 'درخواست نوشتن در کلیپ‌بورد',
    description: 'این وب‌سایت می‌خواهد محتوا را در حافظه موقت شما کپی کند.',
    icon: Clipboard,
  },
  'display-capture': {
    title: 'درخواست اشتراک‌گذاری صفحه نمایش',
    description: 'این وب‌سایت می‌خواهد تصویر پنجره یا صفحه نمایش شما را ضبط یا به اشتراک بگذارد.',
    icon: MonitorUp,
  },
  midi: {
    title: 'درخواست دسترسی به دستگاه‌های MIDI',
    description: 'این وب‌سایت می‌خواهد به دستگاه‌های صوتی MIDI متصل به سیستم دسترسی داشته باشد.',
    icon: Music,
  },
  pointerLock: {
    title: 'درخواست قفل نشانگر ماوس',
    description: 'این وب‌سایت می‌خواهد نشانگر ماوس را در پنجره قفل کند.',
    icon: MousePointer,
  },
  openExternal: {
    title: 'درخواست باز کردن برنامه بیرونی',
    description: 'این وب‌سایت می‌خواهد یک برنامه نصب‌شده روی سیستم‌عامل شما را اجرا کند.',
    icon: ExternalLink,
  },
  fullscreen: {
    title: 'درخواست حالت تمام‌صفحه',
    description: 'این وب‌سایت می‌خواهد به حالت تمام‌صفحه وارد شود.',
    icon: Maximize2,
  },
  other: {
    title: 'درخواست دسترسی مرورگر',
    description: 'این وب‌سایت درخواست یک دسترسی سیستمی از مرورگر کرده است.',
    icon: ShieldQuestion,
  },
};

export function PermissionModal({
  request,
  defaultCameraPolicy,
  defaultMicPolicy,
  defaultIntensity,
  onRespond,
  onDismiss,
}: PermissionModalProps) {
  const [intensity, setIntensity] = useState<MicDegradeIntensity>(defaultIntensity);
  const [combinedCamera, setCombinedCamera] = useState<CameraPolicy>(
    defaultCameraPolicy === 'deny' ? 'allow' : defaultCameraPolicy
  );
  const [combinedMic, setCombinedMic] = useState<MicPolicy>(
    defaultMicPolicy === 'deny' ? 'allow' : defaultMicPolicy
  );
  const [remember, setRemember] = useState(true);

  useEffect(() => {
    setIntensity(defaultIntensity);
    setCombinedCamera(defaultCameraPolicy === 'deny' ? 'allow' : defaultCameraPolicy);
    setCombinedMic(defaultMicPolicy === 'deny' ? 'allow' : defaultMicPolicy);
    setRemember(true);
  }, [defaultIntensity, defaultCameraPolicy, defaultMicPolicy, request?.id]);

  useEffect(() => {
    if (!request) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [request, onDismiss]);

  if (!request) return null;

  const isCamera = request.kind === 'camera';
  const isMic = request.kind === 'microphone';
  const isCombinedMedia = request.kind === 'media';

  const genericMeta =
    request.kind !== 'camera' &&
    request.kind !== 'microphone' &&
    request.kind !== 'media'
      ? GENERIC_PERMISSION_META[request.kind] || GENERIC_PERMISSION_META.other
      : null;

  const HeaderIcon = isCamera
    ? Camera
    : isMic
    ? Mic
    : isCombinedMedia
    ? Camera
    : genericMeta?.icon || ShieldQuestion;

  const headerTitle = isCamera
    ? 'درخواست دسترسی به وبکم'
    : isMic
    ? 'درخواست دسترسی به میکروفون'
    : isCombinedMedia
    ? 'درخواست دسترسی به دوربین و میکروفون'
    : genericMeta?.title || 'درخواست دسترسی مرورگر';

  const headerDesc = isCamera
    ? 'این وب‌سایت می‌خواهد از دوربین شما استفاده کند. نحوه پاسخ مرورگر را انتخاب کنید:'
    : isMic
    ? 'این وب‌سایت می‌خواهد به میکروفون شما دسترسی داشته باشد. حالت ارسال صدا را انتخاب کنید:'
    : isCombinedMedia
    ? 'این وب‌سایت هم‌زمان درخواست دسترسی به دوربین و میکروفون دارد. وضعیت هرکدام را مشخص کنید:'
    : genericMeta?.description || 'آیا مایلید این دسترسی را به این وب‌سایت بدهید؟';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={headerTitle}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onDismiss();
      }}
      className="animate-fade-in fixed inset-0 z-50 flex items-center sm:items-start justify-center bg-black/25 dark:bg-black/50 backdrop-blur-[2px] p-3 sm:pt-14 sm:px-4 overflow-y-auto"
    >
      <div
        dir="rtl"
        className="animate-pop-in w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-700/90 shadow-2xl p-4 sm:p-5 text-right"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
              <HeaderIcon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {headerTitle}
              </h2>
              <p
                className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono-code truncate"
                dir="ltr"
                title={request.origin}
              >
                {request.origin}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="بستن پنجره درخواست دسترسی"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:scale-105 transition-all duration-200 shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          {headerDesc}
          {request.rawPermission && request.kind === 'other' && (
            <span className="mr-1 font-mono-code text-[11px] text-slate-500" dir="ltr">
              ({request.rawPermission})
            </span>
          )}
        </p>

        {/* Body Controls by Permission Kind */}
        {isCamera && (
          <div className="mt-3.5 flex flex-col gap-2">
            <button
              type="button"
              onClick={() =>
                onRespond({ allowed: true, cameraPolicy: 'allow', remember })
              }
              className="flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 hover:scale-[1.015] hover:shadow-sm text-white text-xs font-medium transition-all duration-200"
            >
              <span>اجازه عادی (Allow)</span>
              <span className="text-[11px] text-indigo-100">تصویر واقعی دوربین</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onRespond({ allowed: true, cameraPolicy: 'loading', remember })
              }
              className="flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200/80 dark:hover:bg-slate-800 hover:scale-[1.015] text-slate-900 dark:text-slate-100 text-xs font-medium transition-all duration-200"
            >
              <span className="flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 animate-spin" />
                فقط دایره لودینگ
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                دایره چرخان بدون هیچ متنی
              </span>
            </button>

            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'low-quality', label: 'کاهش کیفیت', sub: 'تار و فشرده' },
                  { id: 'pixelated', label: 'پیکسلی', sub: 'شطرنجی' },
                  { id: 'noisy', label: 'نویز و برفک', sub: 'برفک زنده' },
                  { id: 'glitch', label: 'قطع و وصل', sub: 'فریز و پرش فریم' },
                  { id: 'freeze', label: 'فریز طبیعی', sub: 'قفل روی آخرین فریم' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onRespond({ allowed: true, cameraPolicy: opt.id, remember })
                  }
                  className="flex flex-col items-start px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200/80 dark:hover:bg-slate-800 text-right transition-colors"
                >
                  <span className="text-xs font-medium text-slate-900 dark:text-slate-100">
                    {opt.label}
                  </span>
                  <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
                    {opt.sub}
                  </span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                onRespond({ allowed: false, cameraPolicy: 'deny', remember })
              }
              className="flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-700 dark:text-rose-400 text-xs font-medium transition-colors"
            >
              <span className="flex items-center gap-2">
                <ShieldAlert className="h-3.5 w-3.5" />
                رد کردن (Block)
              </span>
              <span className="text-[11px] opacity-80">مسدودسازی کامل دوربین</span>
            </button>
          </div>
        )}

        {isMic && (
          <div className="mt-4 flex flex-col gap-2.5">
            <div className="rounded-xl bg-slate-50 dark:bg-[#13161D] border border-slate-200/80 dark:border-slate-800 p-2.5">
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-2">
                شدت افت کیفیت و خش‌خش صدا
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'low', label: 'کم' },
                    { id: 'medium', label: 'متوسط' },
                    { id: 'high', label: 'زیاد' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setIntensity(opt.id)}
                    className={`py-1.5 px-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      intensity === opt.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() =>
                  onRespond({
                    allowed: true,
                    micPolicy: 'allow',
                    micIntensity: intensity,
                    remember,
                  })
                }
                className="flex items-center justify-between w-full px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium transition-colors"
              >
                <span>اجازه عادی (Allow)</span>
                <span className="text-[11px] text-indigo-100">صدای شفاف و بدون تغییر</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onRespond({
                    allowed: true,
                    micPolicy: 'degraded',
                    micIntensity: intensity,
                    remember,
                  })
                }
                className="flex items-center justify-between w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200/80 dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-medium transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Radio className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  حالت افت کیفیت و خش‌خش
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  فیلتر تلفنی + Bitcrusher + نویز
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onRespond({
                    allowed: false,
                    micPolicy: 'deny',
                    micIntensity: intensity,
                    remember,
                  })
                }
                className="flex items-center justify-between w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-700 dark:text-rose-400 text-xs font-medium transition-colors"
              >
                <span className="flex items-center gap-2">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  رد کردن (Block)
                </span>
                <span className="text-[11px] opacity-80">مسدودسازی میکروفون</span>
              </button>
            </div>
          </div>
        )}

        {isCombinedMedia && (
          <div className="mt-4 space-y-3">
            <div className="rounded-xl bg-slate-50 dark:bg-[#13161D] border border-slate-200/80 dark:border-slate-800 p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                <Camera className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>دوربین (وبکم)</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'allow', label: 'عادی (واقعی)' },
                    { id: 'loading', label: 'دایره لودینگ' },
                    { id: 'low-quality', label: 'کاهش کیفیت' },
                    { id: 'pixelated', label: 'پیکسلی' },
                    { id: 'noisy', label: 'نویز و برفک' },
                    { id: 'glitch', label: 'قطع و وصل' },
                    { id: 'freeze', label: 'فریز طبیعی' },
                    { id: 'deny', label: 'مسدود' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCombinedCamera(opt.id)}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-medium transition-colors ${
                      combinedCamera === opt.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-[#13161D] border border-slate-200/80 dark:border-slate-800 p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                <Mic className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>میکروفون</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'allow', label: 'اجازه عادی' },
                    { id: 'degraded', label: 'خش‌خش صدا' },
                    { id: 'deny', label: 'مسدود' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCombinedMic(opt.id)}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-medium transition-colors ${
                      combinedMic === opt.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {combinedMic === 'degraded' && (
                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  {(
                    [
                      { id: 'low', label: 'شدت کم' },
                      { id: 'medium', label: 'شدت متوسط' },
                      { id: 'high', label: 'شدت زیاد' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setIntensity(opt.id)}
                      className={`py-1 px-2 rounded-lg text-[11px] font-medium transition-colors ${
                        intensity === opt.id
                          ? 'bg-amber-600 text-white'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() =>
                  onRespond({
                    allowed: combinedCamera !== 'deny' || combinedMic !== 'deny',
                    cameraPolicy: combinedCamera,
                    micPolicy: combinedMic,
                    micIntensity: intensity,
                    remember,
                  })
                }
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 py-2.5 px-4 text-xs font-medium text-white transition-colors"
              >
                <Check className="h-3.5 w-3.5" />
                <span>اجازه و اعمال</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onRespond({
                    allowed: false,
                    cameraPolicy: 'deny',
                    micPolicy: 'deny',
                    micIntensity: intensity,
                    remember,
                  })
                }
                className="rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 py-2.5 px-4 text-xs font-medium text-rose-700 dark:text-rose-400 transition-colors"
              >
                رد کردن
              </button>
            </div>
          </div>
        )}

        {!isCamera && !isMic && !isCombinedMedia && (
          <div className="mt-5 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onRespond({ allowed: true, remember })}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 py-2.5 px-4 text-xs font-medium text-white transition-colors"
            >
              <Check className="h-3.5 w-3.5" />
              <span>اجازه دادن (Allow)</span>
            </button>
            <button
              type="button"
              onClick={() => onRespond({ allowed: false, remember })}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 py-2.5 px-4 text-xs font-medium text-rose-700 dark:text-rose-400 transition-colors"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>رد کردن (Block)</span>
            </button>
          </div>
        )}

        {/* Remember per-site preference checkbox (like Chrome) */}
        <label className="mt-4 flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="h-3.5 w-3.5 rounded accent-indigo-600"
          />
          <span>این تصمیم برای این وب‌سایت ذخیره شود</span>
        </label>
      </div>
    </div>
  );
}
