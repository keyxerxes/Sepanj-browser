import { useEffect, useRef } from 'react';
import {
  Aperture,
  BookOpen,
  EyeOff,
  FastForward,
  FlipHorizontal2,
  FolderDown,
  History,
  PauseCircle,
  PictureInPicture2,
  Sparkles,
  Unlock,
  Volume2,
  Wand2,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import type {
  CameraPolicy,
  NetworkStutterMode,
  TabPowerToolsState,
} from '../types/browser';
import { useI18n } from '../i18n';

interface PagePowerToolsPopoverProps {
  open: boolean;
  tabTitle: string;
  tools: TabPowerToolsState;
  cameraPolicy: CameraPolicy;
  slideSnapperStatus: 'idle' | 'watching' | 'paused';
  slideCount: number;
  timeMirrorOpen?: boolean;
  beforeEraseWatching?: boolean;
  beforeEraseCount?: number;
  replayBuffering: boolean;
  replayBufferedSeconds: number;
  onClose: () => void;
  onUpdateTools: (patch: Partial<TabPowerToolsState>) => void;
  onForcePip: () => void;
  onOpenAssetGrabber: () => void;
  onOpenCleanReader: () => void;
  onOpenSlideSnapper: () => void;
  onToggleTimeMirror?: () => void;
  onOpenClassReplay: () => void;
  onToggleBossMode: () => void;
  onToggleFreezeCamera: () => void;
}

const VIDEO_SPEEDS = [1, 1.5, 2, 3, 4, 6, 8];
const TIMER_SPEEDS = [1, 2, 5, 10];
const VOLUME_PRESETS = [100, 175, 250, 400];

export function PagePowerToolsPopover({
  open,
  tabTitle,
  tools,
  cameraPolicy,
  slideSnapperStatus,
  slideCount,
  timeMirrorOpen = false,
  beforeEraseWatching = false,
  beforeEraseCount = 0,
  replayBuffering,
  replayBufferedSeconds,
  onClose,
  onUpdateTools,
  onForcePip,
  onOpenAssetGrabber,
  onOpenCleanReader,
  onOpenSlideSnapper,
  onToggleTimeMirror,
  onOpenClassReplay,
  onToggleBossMode,
  onToggleFreezeCamera,
}: PagePowerToolsPopoverProps) {
  const { isEn, dir } = useI18n();
  const boxRef = useRef<HTMLDivElement | null>(null);

  const NETWORK_MODES: { id: NetworkStutterMode; label: string; sub: string }[] = [
    { id: 'off', label: isEn ? 'Normal' : 'عادی', sub: isEn ? 'Full speed' : 'سرعت واقعی' },
    { id: 'slow-2g', label: isEn ? 'Slow (2G)' : 'کند (2G)', sub: isEn ? 'High latency' : 'تاخیر شدید' },
    { id: 'unstable', label: isEn ? 'Unstable' : 'قطع‌ووصلی', sub: isEn ? 'Packet jitter' : 'نوسان پکت' },
    { id: 'offline', label: isEn ? 'Offline' : 'آفلاین', sub: isEn ? 'Tab cut off' : 'قطع کامل تب' },
  ];

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.('[data-powertools-trigger="true"]')) return;
      if (boxRef.current && !boxRef.current.contains(target)) {
        onClose();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const currentVolume = Math.max(100, Math.min(400, Number(tools.volumeBoost) || 100));
  const isFreezeActive = cameraPolicy === 'freeze';
  const alignClass = isEn ? 'text-left' : 'text-right';

  return (
    <div
      ref={boxRef}
      dir={dir}
      role="dialog"
      aria-label={isEn ? 'Smart page tools' : 'ابزارهای هوشمند صفحه'}
      className={`animate-pop-in fixed inset-x-3 top-14 sm:inset-x-auto ${isEn ? 'sm:right-4' : 'sm:left-4 md:left-auto md:right-4'} z-50 sm:w-[376px] max-h-[84vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-700 shadow-2xl p-3.5 ${alignClass} space-y-3`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
            <Wand2 className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
            <span>{isEn ? 'Smart Tools for This Tab' : 'ابزارهای هوشمند این تب'}</span>
          </div>
          <p className="mt-0.5 truncate text-[10.5px] text-slate-400">
            {isEn ? `Applied instantly to: ${tabTitle}` : `اعمال فوری و مجزا روی: ${tabTitle}`}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={isEn ? 'Close' : 'بستن'}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 1. Per-Tab Volume Booster (100% - 400%) + Voice Clarity EQ */}
      <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-[#13161D] p-2.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
            <Volume2 className="h-3.5 w-3.5 text-indigo-500" />
            <span>{isEn ? 'Tab Volume Booster (up to 400%)' : 'تقویت صدای همین تب (تا ۴۰۰٪)'}</span>
          </div>
          <span
            dir="ltr"
            className={`rounded-md px-1.5 py-0.5 text-[10.5px] font-mono-code font-semibold ${
              currentVolume > 100
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {currentVolume}%
          </span>
        </div>

        <input
          type="range"
          min={100}
          max={400}
          step={25}
          value={currentVolume}
          onChange={(e) => onUpdateTools({ volumeBoost: Number(e.target.value) || 100 })}
          aria-label={isEn ? 'Tab volume boost percentage' : 'درصد تقویت صدای تب'}
          className="w-full accent-indigo-600 cursor-pointer"
        />

        <div dir="ltr" className="grid grid-cols-4 gap-1">
          {VOLUME_PRESETS.map((vol) => (
            <button
              key={vol}
              type="button"
              onClick={() => onUpdateTools({ volumeBoost: vol })}
              className={`rounded-lg py-1 text-[10.5px] font-mono-code font-semibold transition-colors ${
                currentVolume === vol
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
              }`}
            >
              {vol}%
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onUpdateTools({ voiceClarity: !tools.voiceClarity })}
          className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 ${alignClass} transition-all ${
            tools.voiceClarity
              ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/35'
              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] hover:border-indigo-400'
          }`}
        >
          <div className="flex items-center gap-2">
            <Sparkles
              className={`h-3.5 w-3.5 ${
                tools.voiceClarity ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
              }`}
            />
            <div>
              <div className="text-[11px] font-semibold text-slate-900 dark:text-slate-100">
                {isEn ? 'Instructor Voice Clarity EQ' : 'شفاف‌ساز صدای استاد (Voice Clarity)'}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                {isEn
                  ? 'Cuts rumble, boosts speech frequencies, and levels volume'
                  : 'حذف بم محیط، برجسته‌سازی گفتار و یکنواخت‌سازی صدا'}
              </div>
            </div>
          </div>
          <span
            className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
              tools.voiceClarity
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {tools.voiceClarity ? (isEn ? 'On' : 'فعال') : isEn ? 'Off' : 'خاموش'}
          </span>
        </button>
      </div>

      {/* 2. Classroom Smart Capture & Study Tools: Slide Snapper, Clean Reader, Freeze Cam */}
      <div className="grid grid-cols-1 gap-2">
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenSlideSnapper();
          }}
          className={`flex w-full items-center justify-between gap-2 rounded-xl border p-2.5 ${alignClass} transition-all ${
            slideSnapperStatus !== 'idle'
              ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
              : 'border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#14171F] hover:border-indigo-400'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                slideSnapperStatus !== 'idle'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400'
              }`}
            >
              <Aperture className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {isEn ? 'Auto Slide & Board Snapper' : 'شکارچی خودکار اسلاید و تخته استاد'}
              </div>
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                {isEn
                  ? 'Auto-captures on every slide change + PDF album export'
                  : 'عکس‌برداری خودکار با هر تغییر اسلاید + خروجی آلبوم PDF'}
              </div>
            </div>
          </div>
          {(slideSnapperStatus !== 'idle' || slideCount > 0) && (
            <span className="shrink-0 rounded-lg bg-emerald-600 px-2 py-0.5 text-[10.5px] font-semibold text-white">
              {slideSnapperStatus === 'watching'
                ? isEn
                  ? `Live (${slideCount})`
                  : `زنده (${slideCount})`
                : isEn
                  ? `${slideCount} slides`
                  : `${slideCount} اسلاید`}
            </span>
          )}
        </button>

        {onToggleTimeMirror && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onToggleTimeMirror();
            }}
            className={`flex w-full items-center justify-between gap-2 rounded-xl border p-2.5 ${alignClass} transition-all ${
              timeMirrorOpen || beforeEraseWatching
                ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
                : 'border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#14171F] hover:border-indigo-400'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                  timeMirrorOpen || beforeEraseWatching
                    ? 'bg-emerald-600 text-white'
                    : 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400'
                }`}
              >
                <FlipHorizontal2 className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {isEn
                    ? 'Split-Time Mirror & Before-Erase Strip'
                    : 'آینه زمان و تاریخچه قبل از پاک شدن تخته'}
                </div>
                <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                  {isEn
                    ? 'Lock past board beside live class + auto-rescue before erases'
                    : 'مقایسه تخته قبلی کنار کلاس زنده + نجات خودکار قبل از پاک شدن'}
                </div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {(beforeEraseWatching || beforeEraseCount > 0) && (
                <span className="text-[10.5px] font-mono-code font-semibold text-emerald-700 dark:text-emerald-300">
                  {beforeEraseCount}
                </span>
              )}
              <kbd className="rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono-code text-slate-600 dark:text-slate-300">
                Alt+Shift+M
              </kbd>
            </div>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenClassReplay();
          }}
          className={`flex w-full items-center justify-between gap-2 rounded-xl border p-2.5 ${alignClass} transition-all ${
            replayBuffering
              ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
              : 'border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#14171F] hover:border-indigo-400'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                replayBuffering
                  ? 'bg-emerald-600 text-white'
                  : 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400'
              }`}
            >
              <History className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {isEn ? 'Class Instant Replay (Video + Audio)' : 'بازپخش چند لحظه قبل کلاس (تصویر + صدا)'}
              </div>
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                {isEn
                  ? 'Keeps last 30–120s in RAM with one-click clip saving'
                  : 'نگهداری ۳۰ تا ۱۲۰ ثانیه اخیر کلاس در رم با امکان ذخیره'}
              </div>
            </div>
          </div>
          {(replayBuffering || replayBufferedSeconds > 0) && (
            <span className="shrink-0 rounded-lg bg-emerald-600 px-2 py-0.5 text-[10.5px] font-mono-code font-semibold text-white">
              {replayBuffering ? `${replayBufferedSeconds}s` : isEn ? 'Ready' : 'آماده'}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            onClose();
            onToggleBossMode();
          }}
          className={`flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#14171F] hover:border-indigo-400 p-2.5 ${alignClass} transition-all`}
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              <EyeOff className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {isEn ? 'Safe Screen-Share / Boss Key' : 'حالت امن اشتراک‌گذاری / کلید وحشت'}
              </div>
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                {isEn
                  ? 'Instantly hides toolbars and panels while sharing screen'
                  : 'مخفی‌سازی آنی ابزارها و نوارها هنگام اسکرین‌شیر'}
              </div>
            </div>
          </div>
          <kbd className="shrink-0 rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono-code text-slate-600 dark:text-slate-300">
            F9
          </kbd>
        </button>

        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenCleanReader();
          }}
          className={`flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#14171F] hover:border-indigo-400 p-2.5 ${alignClass} transition-all`}
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {isEn ? 'Clean Article Reader & PDF Export' : 'مقاله‌خوان تمیز و خروجی PDF'}
              </div>
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                {isEn
                  ? 'Strips ads & sidebars and generates a tidy PDF'
                  : 'حذف تبلیغات و ستون‌های مزاحم + ساخت PDF مرتب'}
              </div>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onToggleFreezeCamera}
          className={`flex w-full items-center justify-between gap-2 rounded-xl border p-2.5 ${alignClass} transition-all ${
            isFreezeActive
              ? 'border-cyan-500 bg-cyan-50/70 dark:bg-cyan-950/30'
              : 'border-slate-200/90 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-[#1D222D]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                isFreezeActive
                  ? 'bg-cyan-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <PauseCircle className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {isEn ? 'Natural Webcam Freeze (Lock Frame)' : 'فریز طبیعی تصویر وبکم (قفل روی ژست فعلی)'}
              </div>
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                {isEn
                  ? 'Freezes live camera on last frame without disconnecting'
                  : 'قفل کردن تصویر زنده دوربین روی آخرین فریم بدون قطع اتصال'}
              </div>
            </div>
          </div>
          <span
            className={`shrink-0 rounded-lg px-2 py-0.5 text-[10.5px] font-semibold ${
              isFreezeActive
                ? 'bg-cyan-600 text-white'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {isFreezeActive ? (isEn ? 'Frozen' : 'فریز فعال') : isEn ? 'Off' : 'خاموش'}
          </span>
        </button>
      </div>

      {/* 3. Unlock Copy & Right-Click */}
      <button
        type="button"
        onClick={() => onUpdateTools({ unlockCopy: !tools.unlockCopy })}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border p-2.5 ${alignClass} transition-all ${
          tools.unlockCopy
            ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
            : 'border-slate-200/90 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-[#1D222D]'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              tools.unlockCopy
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Unlock className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              {isEn ? 'Unlock Copy, Selection & Right-Click' : 'آزادسازی کپی، انتخاب متن و راست‌کلیک'}
            </div>
            <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
              {isEn
                ? 'Removes copy and text-selection locks on restricted sites'
                : 'شکستن قفل انتخاب و کپی در سایت‌های محدودشده'}
            </div>
          </div>
        </div>
        <span
          className={`shrink-0 rounded-lg px-2 py-0.5 text-[10.5px] font-semibold ${
            tools.unlockCopy
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
          }`}
        >
          {tools.unlockCopy ? (isEn ? 'On' : 'فعال') : isEn ? 'Off' : 'خاموش'}
        </span>
      </button>

      {/* 4. Element Zapper */}
      <button
        type="button"
        onClick={() => {
          const next = !tools.zapperActive;
          onUpdateTools({ zapperActive: next });
          if (next) onClose();
        }}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border p-2.5 ${alignClass} transition-all ${
          tools.zapperActive
            ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/30'
            : 'border-slate-200/90 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-[#1D222D]'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              tools.zapperActive
                ? 'bg-rose-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Wand2 className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              {isEn ? 'Element Zapper (Remove Overlays)' : 'حذف‌کننده مزاحم‌های صفحه (Zapper)'}
            </div>
            <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
              {isEn
                ? 'Removes banners, signup modals, and unlocks page scrolling'
                : 'حذف بنرها، پنجره عضویت اجباری و باز کردن اسکرول'}
            </div>
          </div>
        </div>
        <span
          className={`shrink-0 rounded-lg px-2 py-0.5 text-[10.5px] font-semibold ${
            tools.zapperActive
              ? 'bg-rose-600 text-white'
              : 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400'
          }`}
        >
          {tools.zapperActive
            ? isEn
              ? 'Picking...'
              : 'در حال انتخاب'
            : isEn
              ? 'Pick & Zap'
              : 'انتخاب و حذف'}
        </span>
      </button>

      {/* 5. Video Speed Booster (up to 8x) + Force PiP */}
      <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-[#13161D] p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
            <FastForward className="h-3.5 w-3.5 text-indigo-500" />
            <span>{isEn ? 'Force Video Speed (up to 8x)' : 'سرعت زوری ویدیو (تا 8x)'}</span>
          </div>
          <button
            type="button"
            onClick={onForcePip}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-2 py-1 text-[10.5px] font-medium text-white transition-colors"
          >
            <PictureInPicture2 className="h-3 w-3" />
            <span>{isEn ? 'Float (PiP)' : 'پنجره شناور (PiP)'}</span>
          </button>
        </div>
        <div dir="ltr" className="grid grid-cols-7 gap-1">
          {VIDEO_SPEEDS.map((spd) => (
            <button
              key={spd}
              type="button"
              onClick={() => onUpdateTools({ videoSpeed: spd })}
              className={`rounded-lg py-1 text-[10.5px] font-mono-code font-semibold transition-colors ${
                tools.videoSpeed === spd
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
              }`}
            >
              {spd}x
            </button>
          ))}
        </div>
      </div>

      {/* 6. Timer Accelerator */}
      <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-[#13161D] p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
            <Zap className="h-3.5 w-3.5 text-amber-500" />
            <span>{isEn ? 'Countdown Timer Accelerator' : 'شتاب‌دهنده تایمرهای انتظار سایت'}</span>
          </div>
          {tools.timerSpeed > 1 && (
            <span className="rounded-md bg-amber-100 dark:bg-amber-950/50 px-1.5 py-0.5 text-[10px] font-mono-code font-semibold text-amber-700 dark:text-amber-300">
              {isEn ? `${tools.timerSpeed}x faster` : `${tools.timerSpeed}x سریع‌تر`}
            </span>
          )}
        </div>
        <div dir="ltr" className="grid grid-cols-4 gap-1.5">
          {TIMER_SPEEDS.map((spd) => (
            <button
              key={spd}
              type="button"
              onClick={() => onUpdateTools({ timerSpeed: spd })}
              className={`rounded-lg py-1 text-[11px] font-mono-code font-semibold transition-colors ${
                tools.timerSpeed === spd
                  ? 'bg-amber-600 text-white'
                  : 'bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-400'
              }`}
            >
              {spd === 1 ? (isEn ? '1x Normal' : '1x عادی') : `${spd}x`}
            </button>
          ))}
        </div>
      </div>

      {/* 7. Page Asset & Media Grabber */}
      <button
        type="button"
        onClick={() => {
          onClose();
          onOpenAssetGrabber();
        }}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#14171F] hover:border-indigo-400 dark:hover:border-indigo-600 p-2.5 ${alignClass} transition-all`}
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
            <FolderDown className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              {isEn ? 'Extract Images, PDFs, Videos & Links' : 'استخراج عکس‌ها، PDFها، ویدیو و لینک‌ها'}
            </div>
            <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
              {isEn
                ? 'List and download files from this page (even restricted ones)'
                : 'لیست و دانلود فایل‌های داخل صفحه (حتی قفل‌شده‌ها)'}
            </div>
          </div>
        </div>
      </button>

      {/* 8. Fake Per-Tab Network Stutter */}
      <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-[#13161D] p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
            <WifiOff className="h-3.5 w-3.5 text-rose-500" />
            <span>{isEn ? 'Simulated Slow Network (This Tab)' : 'اینترنت کُند ساختگی (فقط همین تب)'}</span>
          </div>
          {tools.networkStutter !== 'off' && (
            <span className="rounded-md bg-rose-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
              {isEn ? 'Active' : 'فعال'}
            </span>
          )}
        </div>
        <div className="grid grid-cols-4 gap-1">
          {NETWORK_MODES.map((m) => {
            const active = tools.networkStutter === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onUpdateTools({ networkStutter: m.id })}
                className={`rounded-lg px-1 py-1.5 text-center transition-colors ${
                  active
                    ? m.id === 'off'
                      ? 'bg-slate-800 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'bg-rose-600 text-white'
                    : 'bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-rose-400'
                }`}
              >
                <div className="text-[11px] font-semibold">{m.label}</div>
                <div
                  className={`text-[9.5px] ${
                    active ? 'opacity-85' : 'text-slate-400'
                  }`}
                >
                  {m.sub}
                </div>
              </button>
            );
          })}
        </div>
        <p className="text-[10px] leading-relaxed text-slate-400">
          {isEn
            ? 'Network requests, calls, and online status are throttled only in this tab; other tabs remain at full speed.'
            : 'ترافیک شبکه، تماس و وضعیت آنلاین فقط برای این تب کند یا قطع می‌شود؛ بقیه تب‌ها با سرعت کامل کار می‌کنند.'}
        </p>
      </div>
    </div>
  );
}
