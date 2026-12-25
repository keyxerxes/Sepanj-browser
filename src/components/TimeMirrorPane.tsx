import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Download,
  PanelBottom,
  Pin,
  PinOff,
  Rows2,
  SlidersHorizontal,
  X,
  ZoomIn,
  ZoomOut,
  Aperture,
} from 'lucide-react';
import type { BeforeEraseSnapshot, MirrorSplitLayout } from '../utils/timeMirrorEngine';
import { formatRelativeAge, formatSnapshotTime } from '../utils/timeMirrorEngine';
import { useI18n } from '../i18n';

interface TimeMirrorPaneProps {
  frames: BeforeEraseSnapshot[];
  selectedFrameId: string | null;
  layout: MirrorSplitLayout;
  stripOpen: boolean;
  capturing: boolean;
  onSelectFrame: (id: string) => void;
  onFreezeNow: () => void;
  onTogglePin: (id: string) => void;
  onDownloadFrame: (frame: BeforeEraseSnapshot) => void;
  onSendToSlideSnapper?: (frame: BeforeEraseSnapshot) => void;
  onToggleLayout: () => void;
  onToggleStrip: () => void;
  onClose: () => void;
}

const ZOOM_STEPS = [1, 1.5, 2, 2.5];

export function TimeMirrorPane({
  frames,
  selectedFrameId,
  layout,
  stripOpen,
  capturing,
  onSelectFrame,
  onFreezeNow,
  onTogglePin,
  onDownloadFrame,
  onSendToSlideSnapper,
  onToggleLayout,
  onToggleStrip,
  onClose,
}: TimeMirrorPaneProps) {
  const { language, isEn, dir, tr } = useI18n();
  const [zoomIdx, setZoomIdx] = useState(0);
  const [compareMode, setCompareMode] = useState(false);
  const [compareSplit, setCompareSplit] = useState(50);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
  }>({ active: false, startX: 0, startY: 0, scrollLeft: 0, scrollTop: 0 });

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, []);

  const currentIndex = useMemo(() => {
    if (frames.length === 0) return -1;
    const found = selectedFrameId ? frames.findIndex((f) => f.id === selectedFrameId) : -1;
    return found >= 0 ? found : frames.length - 1;
  }, [frames, selectedFrameId]);

  const activeFrame = currentIndex >= 0 ? frames[currentIndex] : null;
  const previousFrame = currentIndex > 0 ? frames[currentIndex - 1] : null;
  const zoom = ZOOM_STEPS[zoomIdx] || 1;

  useEffect(() => {
    if (!previousFrame && compareMode) {
      setCompareMode(false);
    }
  }, [previousFrame, compareMode]);

  const handleStep = (delta: -1 | 1) => {
    if (frames.length === 0 || currentIndex < 0) return;
    const nextIdx = Math.max(0, Math.min(frames.length - 1, currentIndex + delta));
    if (nextIdx !== currentIndex) {
      onSelectFrame(frames[nextIdx].id);
    }
  };

  const handlePanStart = (e: React.MouseEvent<HTMLDivElement>) => {
    if (zoom <= 1 || compareMode || !scrollRef.current) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      scrollLeft: scrollRef.current.scrollLeft,
      scrollTop: scrollRef.current.scrollTop,
    };
  };

  const handlePanMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active || !scrollRef.current) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    scrollRef.current.scrollLeft = dragStateRef.current.scrollLeft - dx;
    scrollRef.current.scrollTop = dragStateRef.current.scrollTop - dy;
  };

  const handlePanEnd = () => {
    dragStateRef.current.active = false;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handleStep(isEn ? -1 : 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleStep(isEn ? 1 : -1);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  const PrevIcon = isEn ? ChevronLeft : ChevronRight;
  const NextIcon = isEn ? ChevronRight : ChevronLeft;

  return (
    <section
      dir={dir}
      tabIndex={-1}
      onKeyDown={handleKeyDown}
      aria-label={tr('آینه زمان روی همین تب', 'Split-Time Mirror')}
      className="flex min-w-0 min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#14171F] focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60"
    >
      {/* Compact Header */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#181B22] px-3 py-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
            {tr('آینه زمان', 'Time Mirror')}
          </span>
          {activeFrame && (
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
              <span aria-hidden="true">·</span>
              <span dir="ltr" className="font-mono-code tabular-nums">
                {formatSnapshotTime(activeFrame.capturedAt, language)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">
                {formatRelativeAge(activeFrame.capturedAt, nowTick, language)}
              </span>
              {activeFrame.kind === 'erase' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap shrink-0 text-indigo-600 dark:text-indigo-400 font-medium">
                    {tr('قبل از پاک شدن', 'Before erase')}
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {frames.length > 1 && (
            <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-[#14171F] overflow-hidden me-1">
              <button
                type="button"
                disabled={currentIndex <= 0}
                onClick={() => handleStep(-1)}
                title={tr('لحظه قبل‌تر', 'Older frame')}
                aria-label={tr('لحظه قبل‌تر', 'Older frame')}
                className="p-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
              >
                <PrevIcon className="h-3.5 w-3.5" />
              </button>
              <span
                dir="ltr"
                className="px-1.5 text-[10.5px] font-mono-code tabular-nums text-slate-500 dark:text-slate-400"
              >
                {currentIndex + 1}/{frames.length}
              </span>
              <button
                type="button"
                disabled={currentIndex >= frames.length - 1}
                onClick={() => handleStep(1)}
                title={tr('لحظه جدیدتر', 'Newer frame')}
                aria-label={tr('لحظه جدیدتر', 'Newer frame')}
                className="p-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
              >
                <NextIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            disabled={capturing}
            onClick={onFreezeNow}
            title={tr('فریز همین لحظه کلاس', 'Freeze live moment now')}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 px-2.5 py-1 text-[11px] font-medium text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Camera className="h-3.5 w-3.5" />
            <span>{tr('فریز اکنون', 'Freeze now')}</span>
          </button>

          {previousFrame && (
            <button
              type="button"
              onClick={() => setCompareMode((m) => !m)}
              title={tr('مقایسه کشویی با لحظه قبلی', 'Wipe compare with previous frame')}
              aria-label={tr('مقایسه کشویی با لحظه قبلی', 'Wipe compare with previous frame')}
              className={`rounded-lg p-1.5 transition-colors ${
                compareMode
                  ? 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </button>
          )}

          {activeFrame && !compareMode && (
            <>
              <button
                type="button"
                disabled={zoomIdx <= 0}
                onClick={() => setZoomIdx((i) => Math.max(0, i - 1))}
                title={tr('کوچک‌نمایی', 'Zoom out')}
                aria-label={tr('کوچک‌نمایی', 'Zoom out')}
                className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-35"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={zoomIdx >= ZOOM_STEPS.length - 1}
                onClick={() => setZoomIdx((i) => Math.min(ZOOM_STEPS.length - 1, i + 1))}
                title={tr('بزرگ‌نمایی برای خواندن فرمول‌ها', 'Zoom in on formulas')}
                aria-label={tr('بزرگ‌نمایی', 'Zoom in')}
                className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-35"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          {activeFrame && (
            <>
              <button
                type="button"
                onClick={() => onTogglePin(activeFrame.id)}
                title={activeFrame.pinned ? tr('برداشتن سنجاق', 'Unpin frame') : tr('سنجاق برای نگه‌داشتن', 'Pin frame')}
                aria-label={activeFrame.pinned ? tr('برداشتن سنجاق', 'Unpin frame') : tr('سنجاق', 'Pin frame')}
                className={`rounded-lg p-1.5 transition-colors ${
                  activeFrame.pinned
                    ? 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                {activeFrame.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
              </button>
              {onSendToSlideSnapper && (
                <button
                  type="button"
                  onClick={() => onSendToSlideSnapper(activeFrame)}
                  title={tr('افزودن به گالری شکارچی اسلاید', 'Send to Slide Snapper deck')}
                  aria-label={tr('افزودن به شکارچی اسلاید', 'Send to Slide Snapper deck')}
                  className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                >
                  <Aperture className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onDownloadFrame(activeFrame)}
                title={tr('ذخیره تصویر', 'Save snapshot')}
                aria-label={tr('ذخیره تصویر', 'Save snapshot')}
                className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onToggleLayout}
            title={layout === 'side' ? tr('نمایش روی هم', 'Stack vertically') : tr('نمایش کنار هم', 'Split side-by-side')}
            aria-label={layout === 'side' ? tr('نمایش روی هم', 'Stack vertically') : tr('نمایش کنار هم', 'Split side-by-side')}
            className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
          >
            {layout === 'side' ? <Rows2 className="h-3.5 w-3.5" /> : <Columns2 className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={onToggleStrip}
            title={stripOpen ? tr('مخفی کردن نوار تخته‌پاک‌کن', 'Hide Before-Erase strip') : tr('نمایش نوار تخته‌پاک‌کن', 'Show Before-Erase strip')}
            aria-label={stripOpen ? tr('مخفی کردن نوار', 'Hide strip') : tr('نمایش نوار', 'Show strip')}
            className={`rounded-lg p-1.5 transition-colors ${
              stripOpen
                ? 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
            }`}
          >
            <PanelBottom className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onClose}
            title={tr('بستن آینه زمان', 'Close Time Mirror')}
            aria-label={tr('بستن آینه زمان', 'Close Time Mirror')}
            className="rounded-lg p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Frozen Canvas / Wipe Compare Body */}
      {!activeFrame ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
          <div className="max-w-xs space-y-1.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {tr('هنوز لحظه‌ای در آینه زمان ثبت نشده است', 'No frozen moment yet')}
            </h3>
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {tr(
                'با کلیک روی دکمه زیر یا با اولین پاک شدن تخته در کلاس، تصویر قبلی دقیقاً همین‌جا کنار لایو قفل می‌شود.',
                'Freeze the current board now, or let the Before-Erase watcher automatically capture the moment right before the teacher clears it.'
              )}
            </p>
          </div>
          <button
            type="button"
            disabled={capturing}
            onClick={onFreezeNow}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-medium text-white transition-colors"
          >
            <Camera className="h-4 w-4" />
            <span>{tr('فریز کردن صفحه فعلی', 'Freeze current view')}</span>
          </button>
        </div>
      ) : compareMode && previousFrame ? (
        <div className="relative flex flex-1 flex-col overflow-hidden bg-slate-950/95">
          <div className="relative flex-1 overflow-hidden flex items-center justify-center select-none">
            <img
              src={activeFrame.dataUrl}
              alt={tr('لحظه جدیدتر', 'Newer frame')}
              draggable={false}
              className="max-h-full max-w-full object-contain pointer-events-none"
            />
            <div
              className="absolute inset-0 flex items-center justify-center overflow-hidden pointer-events-none"
              style={{ clipPath: `inset(0 ${100 - compareSplit}% 0 0)` }}
            >
              <img
                src={previousFrame.dataUrl}
                alt={tr('لحظه قبل‌تر', 'Previous frame')}
                draggable={false}
                className="max-h-full max-w-full object-contain"
              />
            </div>
            <div
              aria-hidden="true"
              className="absolute inset-y-0 w-px bg-white/90 shadow-sm pointer-events-none"
              style={{ left: `${compareSplit}%` }}
            />
            <div className="absolute top-3 left-3 text-[11px] font-medium text-white bg-black/60 px-2 py-0.5 rounded-md pointer-events-none">
              <span dir="ltr" className="font-mono-code">
                {formatSnapshotTime(previousFrame.capturedAt, language)}
              </span>
            </div>
            <div className="absolute top-3 right-3 text-[11px] font-medium text-white bg-black/60 px-2 py-0.5 rounded-md pointer-events-none">
              <span dir="ltr" className="font-mono-code">
                {formatSnapshotTime(activeFrame.capturedAt, language)}
              </span>
            </div>
          </div>
          <div className="border-t border-slate-800 bg-[#14171F] px-4 py-2 flex items-center gap-3 text-[11px] text-slate-300">
            <span className="whitespace-nowrap shrink-0">{tr('اسلایدر مقایسه', 'Compare wipe')}</span>
            <input
              type="range"
              min={0}
              max={100}
              value={compareSplit}
              onChange={(e) => setCompareSplit(Number(e.target.value))}
              aria-label={tr('موقعیت خط مقایسه بین دو لحظه', 'Comparison slider position')}
              dir="ltr"
              className="w-full accent-indigo-500 cursor-pointer"
            />
          </div>
        </div>
      ) : (
        <div
          ref={scrollRef}
          onMouseDown={handlePanStart}
          onMouseMove={handlePanMove}
          onMouseUp={handlePanEnd}
          onMouseLeave={handlePanEnd}
          className={`relative flex flex-1 overflow-auto bg-[#0F1218] p-2 ${
            zoom > 1 ? 'cursor-grab active:cursor-grabbing items-start justify-start' : 'items-center justify-center'
          }`}
        >
          <img
            src={activeFrame.dataUrl}
            alt={tr(
              `تصویر ثابت‌شده از ساعت ${formatSnapshotTime(activeFrame.capturedAt, language)}`,
              `Frozen frame from ${formatSnapshotTime(activeFrame.capturedAt, language)}`
            )}
            draggable={false}
            style={
              zoom > 1
                ? {
                    width: `${zoom * 100}%`,
                    maxWidth: 'none',
                  }
                : undefined
            }
            className={
              zoom > 1
                ? 'select-none rounded-lg'
                : 'max-h-full max-w-full object-contain select-none rounded-lg'
            }
          />
          {zoom > 1 && (
            <button
              type="button"
              onClick={() => setZoomIdx(0)}
              dir="ltr"
              className="absolute bottom-3 left-3 rounded-lg bg-black/65 hover:bg-black/80 px-2.5 py-1 text-[11px] font-mono-code font-medium text-white backdrop-blur-xs"
            >
              {Math.round(zoom * 100)}%
            </button>
          )}
        </div>
      )}
    </section>
  );
}
