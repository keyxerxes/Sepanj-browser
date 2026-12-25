import { useEffect, useRef } from 'react';
import {
  Camera,
  Columns2,
  Download,
  Pause,
  Pin,
  Play,
  Trash2,
  X,
} from 'lucide-react';
import type {
  BeforeEraseSensitivity,
  BeforeEraseSnapshot,
} from '../utils/timeMirrorEngine';
import { formatSnapshotTime } from '../utils/timeMirrorEngine';
import { useI18n } from '../i18n';

interface BeforeEraseStripProps {
  frames: BeforeEraseSnapshot[];
  selectedFrameId: string | null;
  watching: boolean;
  sensitivity: BeforeEraseSensitivity;
  mirrorOpen: boolean;
  capturing: boolean;
  onSelectFrame: (id: string) => void;
  onToggleWatching: () => void;
  onChangeSensitivity: (next: BeforeEraseSensitivity) => void;
  onCaptureNow: () => void;
  onTogglePin: (id: string) => void;
  onDownloadFrame: (frame: BeforeEraseSnapshot) => void;
  onDeleteFrame: (id: string) => void;
  onClearUnpinned: () => void;
  onToggleMirror: () => void;
  onClose: () => void;
}

export function BeforeEraseStrip({
  frames,
  selectedFrameId,
  watching,
  sensitivity,
  mirrorOpen,
  capturing,
  onSelectFrame,
  onToggleWatching,
  onChangeSensitivity,
  onCaptureNow,
  onTogglePin,
  onDownloadFrame,
  onDeleteFrame,
  onClearUnpinned,
  onToggleMirror,
  onClose,
}: BeforeEraseStripProps) {
  const { language, dir, tr } = useI18n();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pinnedCount = frames.filter((f) => f.pinned).length;
  const unpinnedCount = frames.length - pinnedCount;

  // Keep the latest rescued moment gently in view as new frames arrive
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollTo({
      left: dir === 'rtl' ? -el.scrollWidth : el.scrollWidth,
      behavior: 'smooth',
    });
  }, [frames.length, dir]);

  const sensitivities: Array<{ id: BeforeEraseSensitivity; label: string }> = [
    { id: 'low', label: tr('کم', 'Low') },
    { id: 'medium', label: tr('متوسط', 'Med') },
    { id: 'high', label: tr('زیاد', 'High') },
  ];

  return (
    <section
      dir={dir}
      aria-label={tr('نوار تاریخچه قبل از پاک شدن تخته', 'Before-Erase history strip')}
      className="shrink-0 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#14171F]"
    >
      {/* Slim Toolbar Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/90 bg-slate-50/80 dark:bg-[#181B22] px-3 py-1.5 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
            {tr('تاریخچه قبل از پاک شدن تخته', 'Before-Erase Strip')}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0">
            {frames.length === 0
              ? tr('آماده ثبت خودکار', 'Ready')
              : pinnedCount > 0
                ? tr(`${frames.length} لحظه · ${pinnedCount} سنجاق`, `${frames.length} saved · ${pinnedCount} pinned`)
                : tr(`${frames.length} لحظه`, `${frames.length} saved`)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Sensitivity segmented control */}
          <div
            role="group"
            aria-label={tr('حساسیت تشخیص پاک شدن تخته', 'Erase detection sensitivity')}
            title={tr('میزان تغییر صفحه برای ثبت خودکار لحظه قبل', 'Page change threshold to rescue the previous frame')}
            className="hidden sm:inline-flex items-center rounded-lg bg-slate-200/70 dark:bg-slate-800 p-0.5 text-[10.5px] font-medium"
          >
            {sensitivities.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeSensitivity(opt.id)}
                className={`rounded-md px-2 py-0.5 whitespace-nowrap shrink-0 transition-colors ${
                  sensitivity === opt.id
                    ? 'bg-white dark:bg-[#14171F] text-slate-900 dark:text-slate-100 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleWatching}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              watching
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#14171F] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {watching ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>{watching ? tr('پایش فعال', 'Watching') : tr('ادامه پایش', 'Resume')}</span>
          </button>

          <button
            type="button"
            disabled={capturing}
            onClick={onCaptureNow}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#14171F] hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0"
          >
            <Camera className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
            <span>{tr('ثبت دستی', 'Capture')}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMirror}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              mirrorOpen
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#14171F] text-slate-700 dark:text-slate-200 hover:border-indigo-400'
            }`}
          >
            <Columns2 className="h-3 w-3" />
            <span>{mirrorOpen ? tr('بستن آینه', 'Hide mirror') : tr('آینه زمان', 'Mirror')}</span>
          </button>

          {unpinnedCount > 0 && (
            <button
              type="button"
              onClick={onClearUnpinned}
              title={tr('حذف همه موارد بدون سنجاق', 'Clear unpinned frames')}
              aria-label={tr('حذف موارد بدون سنجاق', 'Clear unpinned frames')}
              className="rounded-lg p-1 text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            title={tr('بستن نوار', 'Close strip')}
            aria-label={tr('بستن نوار', 'Close strip')}
            className="rounded-lg p-1 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Scrubbable Thumbnail Track */}
      <div
        ref={trackRef}
        className="flex items-center gap-2 overflow-x-auto px-3 py-2 min-h-[82px]"
      >
        {frames.length === 0 ? (
          <div className="flex w-full items-center justify-center py-3 text-xs text-slate-500 dark:text-slate-400">
            {tr(
              'هر بار استاد تخته را پاک کند یا اسلاید عوض شود، آخرین تصویر کامل قبل از تغییر این‌جا نگه داشته می‌شود.',
              'Whenever the board clears or the slide jumps, the last complete frame before the change is rescued right here.'
            )}
          </div>
        ) : (
          frames.map((frame) => {
            const isSelected = frame.id === selectedFrameId && mirrorOpen;
            return (
              <div
                key={frame.id}
                className={`group relative shrink-0 w-28 overflow-hidden rounded-lg border transition-colors ${
                  isSelected
                    ? 'border-indigo-500 ring-1 ring-indigo-500/50'
                    : frame.pinned
                      ? 'border-amber-400 dark:border-amber-600'
                      : 'border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectFrame(frame.id)}
                  className="block w-full text-start focus:outline-none"
                  title={tr(
                    `باز کردن در آینه زمان (${formatSnapshotTime(frame.capturedAt, language)})`,
                    `Open in Time Mirror (${formatSnapshotTime(frame.capturedAt, language)})`
                  )}
                >
                  <div className="aspect-video w-full overflow-hidden bg-slate-900">
                    <img
                      src={frame.thumbUrl || frame.dataUrl}
                      alt={tr('تصویر ذخیره شده', 'Saved snapshot')}
                      draggable={false}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-1 bg-white dark:bg-[#181B22] px-1.5 py-0.5 text-[10px] text-slate-600 dark:text-slate-300">
                    <span dir="ltr" className="font-mono-code tabular-nums">
                      {formatSnapshotTime(frame.capturedAt, language)}
                    </span>
                    {frame.pinned && (
                      <Pin className="h-2.5 w-2.5 shrink-0 text-amber-500" />
                    )}
                  </div>
                </button>

                {/* Hover Quick Actions */}
                <div className="absolute top-1 end-1 hidden group-hover:flex items-center gap-0.5 rounded-md bg-black/70 p-0.5 backdrop-blur-xs">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTogglePin(frame.id);
                    }}
                    title={frame.pinned ? tr('برداشتن سنجاق', 'Unpin') : tr('سنجاق', 'Pin')}
                    aria-label={frame.pinned ? tr('برداشتن سنجاق', 'Unpin') : tr('سنجاق', 'Pin')}
                    className="rounded p-0.5 text-white hover:bg-white/20"
                  >
                    <Pin className="h-2.5 w-2.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDownloadFrame(frame);
                    }}
                    title={tr('دانلود', 'Save')}
                    aria-label={tr('دانلود', 'Save')}
                    className="rounded p-0.5 text-white hover:bg-white/20"
                  >
                    <Download className="h-2.5 w-2.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteFrame(frame.id);
                    }}
                    title={tr('حذف', 'Delete')}
                    aria-label={tr('حذف', 'Delete')}
                    className="rounded p-0.5 text-white hover:bg-rose-500/80"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
