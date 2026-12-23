import { useEffect, useRef, useState } from 'react';
import {
  Aperture,
  Camera,
  Crop,
  Download,
  FileDown,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RefreshCw,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CapturedSlideItem,
  PdfFooterOptions,
  SlideCropRect,
  SlidePdfCompressionMode,
  SlidePdfCompressionOptions,
} from '../types/browser';
import { BROWSER_PDF_CREDIT_TEXT } from '../utils/cleanReader';
import { formatBytes } from '../utils/browserEngine';
import {
  estimateCompressedSlidesPdfBytes,
  normalizeSlideCropRect,
} from '../utils/slideSnapper';
import { useI18n } from '../i18n';

interface SlideSnapperModalProps {
  open: boolean;
  tabTitle: string;
  status: 'idle' | 'watching' | 'paused';
  crop: SlideCropRect | null;
  intervalMs: number;
  threshold: number;
  previewDataUrl: string | null;
  previewLoading: boolean;
  slides: CapturedSlideItem[];
  exportingPdf: boolean;
  pdfExportProgress?: { done: number; total: number } | null;
  pdfFooterOptions: PdfFooterOptions;
  pdfCompression: SlidePdfCompressionOptions;
  onClose: () => void;
  onRefreshPreview: () => void;
  onChangeCrop: (crop: SlideCropRect | null) => void;
  onChangeInterval: (ms: number) => void;
  onChangeThreshold: (threshold: number) => void;
  onStartWatching: () => void;
  onPauseWatching: () => void;
  onResumeWatching: () => void;
  onStopWatching: () => void;
  onSnapNow: () => void;
  onDeleteSlide: (id: string) => void;
  onClearSlides: () => void;
  onDownloadSlide: (slide: CapturedSlideItem) => void;
  onExportSlidesPdf: () => void;
  onChangePdfFooterOptions: (next: PdfFooterOptions) => void;
  onChangePdfCompression: (next: SlidePdfCompressionOptions) => void;
}

export function SlideSnapperModal({
  open,
  tabTitle,
  status,
  crop,
  intervalMs,
  threshold,
  previewDataUrl,
  previewLoading,
  slides,
  exportingPdf,
  pdfExportProgress,
  pdfFooterOptions,
  pdfCompression,
  onClose,
  onRefreshPreview,
  onChangeCrop,
  onChangeInterval,
  onChangeThreshold,
  onStartWatching,
  onPauseWatching,
  onResumeWatching,
  onStopWatching,
  onSnapNow,
  onDeleteSlide,
  onClearSlides,
  onDownloadSlide,
  onExportSlidesPdf,
  onChangePdfFooterOptions,
  onChangePdfCompression,
}: SlideSnapperModalProps) {
  const { isEn, dir, locale } = useI18n();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [dragOrigin, setDragOrigin] = useState<{ x: number; y: number } | null>(null);
  const [draftCrop, setDraftCrop] = useState<SlideCropRect | null>(null);

  const INTERVAL_OPTIONS = [
    { ms: 1500, label: isEn ? '1.5s' : '۱.۵ ثانیه' },
    { ms: 2500, label: isEn ? '2.5s' : '۲.۵ ثانیه' },
    { ms: 5000, label: isEn ? '5s' : '۵ ثانیه' },
  ];

  const THRESHOLD_OPTIONS = [
    {
      value: 1.5,
      label: isEn ? 'Fine (1.5%)' : 'حساس (۱.۵٪)',
      sub: isEn ? 'Small whiteboard edits' : 'جزئی‌ترین نوشته تخته',
    },
    {
      value: 3.5,
      label: isEn ? 'Balanced (3.5%)' : 'متعادل (۳.۵٪)',
      sub: isEn ? 'Recommended for classes' : 'پیشنهادی برای کلاس',
    },
    {
      value: 8,
      label: isEn ? 'Full (8%)' : 'تغییر کامل (۸٪)',
      sub: isEn ? 'Only full slide changes' : 'فقط اسلاید جدید',
    },
  ];

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!dragOrigin) return;
    const toRelPoint = (clientX: number, clientY: number) => {
      const box = stageRef.current?.getBoundingClientRect();
      if (!box || box.width <= 0 || box.height <= 0) return { x: 0, y: 0 };
      const x = Math.max(0, Math.min(1, (clientX - box.left) / box.width));
      const y = Math.max(0, Math.min(1, (clientY - box.top) / box.height));
      return { x, y };
    };

    const onMove = (e: MouseEvent) => {
      const pt = toRelPoint(e.clientX, e.clientY);
      const x = Math.min(dragOrigin.x, pt.x);
      const y = Math.min(dragOrigin.y, pt.y);
      const w = Math.abs(pt.x - dragOrigin.x);
      const h = Math.abs(pt.y - dragOrigin.y);
      setDraftCrop({ x, y, w, h });
    };

    const onUp = (e: MouseEvent) => {
      const pt = toRelPoint(e.clientX, e.clientY);
      const x = Math.min(dragOrigin.x, pt.x);
      const y = Math.min(dragOrigin.y, pt.y);
      const w = Math.abs(pt.x - dragOrigin.x);
      const h = Math.abs(pt.y - dragOrigin.y);
      if (w >= 0.06 && h >= 0.06) {
        onChangeCrop(normalizeSlideCropRect({ x, y, w, h }));
      }
      setDragOrigin(null);
      setDraftCrop(null);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [dragOrigin, onChangeCrop]);

  if (!open) return null;

  const activeCrop = draftCrop || crop;
  const creditLabel = isEn ? 'Captured with Sepanj Browser' : BROWSER_PDF_CREDIT_TEXT;
  const sizeEstimate = estimateCompressedSlidesPdfBytes(slides, pdfCompression);
  const removedDupesEstimate = Math.max(0, sizeEstimate.rawSlideCount - sizeEstimate.estimatedSlideCount);

  const COMPRESSION_PRESETS: Array<{
    mode: SlidePdfCompressionMode;
    label: string;
    sub: string;
  }> = [
    {
      mode: 'auto',
      label: isEn ? 'Smart Auto' : 'هوشمند (خودکار)',
      sub: isEn ? 'Balanced size & crisp text' : 'کاهش بالا با حفظ وضوح متن',
    },
    {
      mode: 'compact',
      label: isEn ? 'Compact (90m+)' : 'فشرده (کلاس طولانی)',
      sub: isEn ? 'Smallest PDF size' : 'حداقل حجم برای کلاس ۱.۵ ساعته',
    },
    {
      mode: 'original',
      label: isEn ? 'Original' : 'کیفیت اصلی',
      sub: isEn ? 'No recompression' : 'بدون فشرده‌سازی مجدد',
    },
  ];

  return (
    <div
      dir={dir}
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={isEn ? 'Auto Slide & Board Snapper' : 'شکارچی خودکار اسلاید و تخته استاد'}
        onClick={(e) => e.stopPropagation()}
        className="animate-pop-in flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-700 shadow-2xl"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Aperture className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {isEn ? 'Auto Slide & Board Snapper' : 'شکارچی خودکار اسلاید و تخته استاد'}
                </h2>
                {status !== 'idle' && (
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-semibold text-white ${
                      status === 'watching' ? 'bg-emerald-600 animate-pulse' : 'bg-amber-600'
                    }`}
                  >
                    {status === 'watching'
                      ? isEn
                        ? 'Live monitoring'
                        : 'در حال پایش زنده'
                      : isEn
                        ? 'Paused'
                        : 'مکث'}
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                {isEn
                  ? `Needs zero site permissions; watches only the slide region of: ${tabTitle}`
                  : `بدون درخواست دسترسی از سایت، فقط روی کادر اسلاید حساس است: ${tabTitle}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onSnapNow}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Camera className="h-3.5 w-3.5 text-indigo-500" />
              <span>{isEn ? 'Snap Now' : 'شکار فوری الان'}</span>
            </button>

            {status === 'idle' ? (
              <button
                type="button"
                onClick={onStartWatching}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white shadow-sm"
              >
                <Play className="h-3.5 w-3.5" />
                <span>{isEn ? 'Start Auto-Snap' : 'شروع شکار خودکار'}</span>
              </button>
            ) : (
              <>
                {status === 'watching' ? (
                  <button
                    type="button"
                    onClick={onPauseWatching}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-600 hover:bg-amber-700 px-2.5 py-1.5 text-xs font-semibold text-white"
                  >
                    <Pause className="h-3.5 w-3.5" />
                    <span>{isEn ? 'Pause' : 'مکث'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onResumeWatching}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1.5 text-xs font-semibold text-white"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>{isEn ? 'Resume' : 'ادامه'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onStopWatching}
                  className="inline-flex items-center gap-1 rounded-lg bg-rose-600 hover:bg-rose-700 px-2.5 py-1.5 text-xs font-semibold text-white"
                >
                  <Square className="h-3 w-3" />
                  <span>{isEn ? 'Stop' : 'توقف'}</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label={isEn ? 'Close' : 'بستن'}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Main Body */}
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Region Crop + Settings */}
          <div className="lg:col-span-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <Crop className="h-3.5 w-3.5 text-indigo-500" />
                <span>
                  {isEn
                    ? 'Select slide area (drag across the preview)'
                    : 'تعیین کادر اسلاید (با ماوس روی تصویر بکشید)'}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {crop && (
                  <button
                    type="button"
                    onClick={() => onChangeCrop(null)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Maximize2 className="h-3 w-3" />
                    <span>{isEn ? 'Full page' : 'کل صفحه'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onRefreshPreview}
                  disabled={previewLoading}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <RefreshCw className={`h-3 w-3 ${previewLoading ? 'animate-spin' : ''}`} />
                  <span>{isEn ? 'Refresh preview' : 'بروزرسانی پیش‌نمایش'}</span>
                </button>
              </div>
            </div>

            {/* Interactive Stage */}
            <div
              ref={stageRef}
              onMouseDown={(e) => {
                if (!previewDataUrl) return;
                const box = stageRef.current?.getBoundingClientRect();
                if (!box || box.width <= 0 || box.height <= 0) return;
                const x = Math.max(0, Math.min(1, (e.clientX - box.left) / box.width));
                const y = Math.max(0, Math.min(1, (e.clientY - box.top) / box.height));
                setDragOrigin({ x, y });
                setDraftCrop({ x, y, w: 0, h: 0 });
              }}
              className="relative aspect-video w-full select-none overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-950 cursor-crosshair"
            >
              {previewDataUrl ? (
                <img
                  src={previewDataUrl}
                  alt={isEn ? 'Active tab preview' : 'پیش‌نمایش تب فعال'}
                  draggable={false}
                  className="h-full w-full object-fill pointer-events-none"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
                  {previewLoading
                    ? isEn
                      ? 'Capturing tab preview...'
                      : 'در حال گرفتن پیش‌نمایش تب...'
                    : isEn
                      ? 'Preview unavailable'
                      : 'پیش‌نمایش در دسترس نیست'}
                </div>
              )}

              {activeCrop && (
                <>
                  <div
                    className="pointer-events-none absolute border-2 border-indigo-400 bg-indigo-500/10 shadow-[0_0_0_9999px_rgba(2,6,23,0.52)]"
                    style={{
                      left: `${activeCrop.x * 100}%`,
                      top: `${activeCrop.y * 100}%`,
                      width: `${activeCrop.w * 100}%`,
                      height: `${activeCrop.h * 100}%`,
                    }}
                  >
                    <span
                      className={`absolute -top-5 ${isEn ? 'left-0' : 'right-0'} rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-mono-code text-white whitespace-nowrap`}
                    >
                      {Math.round(activeCrop.w * 100)}% × {Math.round(activeCrop.h * 100)}%
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* Detection Settings */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#13161D] p-2.5 space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  {isEn ? 'Check interval' : 'فاصله بررسی تغییر اسلاید'}
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {INTERVAL_OPTIONS.map((opt) => (
                    <button
                      key={opt.ms}
                      type="button"
                      onClick={() => onChangeInterval(opt.ms)}
                      className={`rounded-lg py-1.5 text-[11px] font-medium transition-colors ${
                        intervalMs === opt.ms
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#13161D] p-2.5 space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  {isEn ? 'Change sensitivity' : 'حساسیت تشخیص اسلاید جدید'}
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {THRESHOLD_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      title={opt.sub}
                      onClick={() => onChangeThreshold(opt.value)}
                      className={`rounded-lg py-1.5 text-[10.5px] font-medium transition-colors ${
                        threshold === opt.value
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* PDF Footer Credit & Custom Watermark Controls */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#13161D] p-2.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  {isEn
                    ? 'PDF footer credit & custom watermark (never overlaps slides)'
                    : 'پاورقی و واترمارک پایین هر صفحه PDF (بدون تداخل با تصویر)'}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={pdfFooterOptions.includeBrowserCredit}
                  onClick={() =>
                    onChangePdfFooterOptions({
                      ...pdfFooterOptions,
                      includeBrowserCredit: !pdfFooterOptions.includeBrowserCredit,
                    })
                  }
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    pdfFooterOptions.includeBrowserCredit
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <span>{creditLabel}</span>
                  <span
                    className={`rounded px-1 py-0.5 text-[9.5px] ${
                      pdfFooterOptions.includeBrowserCredit
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {pdfFooterOptions.includeBrowserCredit
                      ? isEn
                        ? 'On'
                        : 'فعال'
                      : isEn
                        ? 'Off'
                        : 'خاموش'}
                  </span>
                </button>
              </div>
              <div className="relative flex items-center">
                <input
                  type="text"
                  maxLength={120}
                  value={pdfFooterOptions.customWatermark}
                  onChange={(e) =>
                    onChangePdfFooterOptions({
                      ...pdfFooterOptions,
                      customWatermark: e.target.value,
                    })
                  }
                  placeholder={
                    isEn
                      ? 'Optional custom footer watermark (your name, course, or channel)...'
                      : 'واترمارک اختصاصی دلخواه پایین صفحه (مثلاً نام شما، نام درس یا کانال)...'
                  }
                  aria-label={isEn ? 'Custom PDF watermark text' : 'متن واترمارک اختصاصی PDF'}
                  className={`w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2.5 py-1.5 ${isEn ? 'pr-7' : 'pl-7'} text-[11px] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none`}
                />
                {pdfFooterOptions.customWatermark && (
                  <button
                    type="button"
                    onClick={() =>
                      onChangePdfFooterOptions({
                        ...pdfFooterOptions,
                        customWatermark: '',
                      })
                    }
                    aria-label={isEn ? 'Clear watermark' : 'پاک کردن واترمارک'}
                    className={`absolute ${isEn ? 'right-1.5' : 'left-1.5'} p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right: Gallery & PDF Export */}
          <div className="lg:col-span-6 flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#13161D] overflow-hidden min-h-[320px]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 px-3.5 py-2.5">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {isEn
                  ? `Captured Slides (${slides.length})`
                  : `اسلایدهای شکارشده (${slides.length})`}
              </div>
              <div className="flex items-center gap-1.5">
                {slides.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={onClearSlides}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>{isEn ? 'Clear all' : 'پاک کردن همه'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onExportSlidesPdf}
                      disabled={exportingPdf}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 px-2.5 py-1 text-[11px] font-semibold text-white"
                    >
                      <FileDown className="h-3.5 w-3.5" />
                      <span>
                        {exportingPdf
                          ? pdfExportProgress && pdfExportProgress.total > 0
                            ? isEn
                              ? `Optimizing ${pdfExportProgress.done}/${pdfExportProgress.total}...`
                              : `بهینه‌سازی ${pdfExportProgress.done}/${pdfExportProgress.total}...`
                            : isEn
                              ? 'Building PDF...'
                              : 'در حال ساخت PDF...'
                          : isEn
                            ? 'Export PDF Album'
                            : 'خروجی PDF یکجا'}
                      </span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Automatic PDF Compression & Deduplication Bar */}
            <div className="border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-[#161922] px-3.5 py-2.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  <Minimize2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    {isEn ? 'Auto PDF Size Reduction' : 'کاهش حجم خودکار خروجی PDF'}
                  </span>
                </div>
                {slides.length > 0 && (
                  <div
                    dir="ltr"
                    className="font-mono-code rounded-md border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300"
                  >
                    {formatBytes(sizeEstimate.rawBytes)} → ~{formatBytes(sizeEstimate.estimatedPdfBytes)}
                    {sizeEstimate.savingsPercent > 0 ? ` (-${sizeEstimate.savingsPercent}%)` : ''}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {COMPRESSION_PRESETS.map((preset) => (
                  <button
                    key={preset.mode}
                    type="button"
                    title={preset.sub}
                    onClick={() =>
                      onChangePdfCompression({
                        ...pdfCompression,
                        mode: preset.mode,
                        dedupeSimilar:
                          preset.mode === 'original'
                            ? false
                            : pdfCompression.mode === 'original'
                              ? true
                              : pdfCompression.dedupeSimilar,
                      })
                    }
                    className={`rounded-lg px-2 py-1.5 text-center transition-colors ${
                      pdfCompression.mode === preset.mode
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-50 dark:bg-[#1D212C] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="text-[10.5px] font-semibold leading-tight">{preset.label}</div>
                    <div
                      className={`mt-0.5 truncate text-[9px] ${
                        pdfCompression.mode === preset.mode
                          ? 'text-emerald-50'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {preset.sub}
                    </div>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none text-[10.5px] text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={pdfCompression.dedupeSimilar}
                    onChange={(e) =>
                      onChangePdfCompression({
                        ...pdfCompression,
                        dedupeSimilar: e.target.checked,
                      })
                    }
                    className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>
                    {isEn
                      ? 'Auto-skip near-duplicate frames (keeps latest board writing)'
                      : 'حذف خودکار فریم‌های مشابه و تکراری (حفظ آخرین نوشته تخته)'}
                  </span>
                </label>
                {removedDupesEstimate > 0 && (
                  <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400">
                    {isEn
                      ? `-${removedDupesEstimate} duplicate(s)`
                      : `حذف ${removedDupesEstimate} فریم تکراری`}
                  </span>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              {slides.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center py-12 px-4 space-y-2">
                  <Aperture className="h-8 w-8 text-slate-400" />
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {isEn ? 'No slides captured yet' : 'هنوز اسلایدی شکار نشده است'}
                  </p>
                  <p className="max-w-xs text-[11px] leading-relaxed text-slate-400">
                    {isEn
                      ? 'Drag a box over the board or slide on the preview, then press "Start Auto-Snap" to save a crisp shot every time the slide changes.'
                      : 'روی تصویر سمت راست محدوده تخته یا اسلاید را بکشید و دکمه «شروع شکار خودکار» را بزنید تا هر بار استاد اسلاید را عوض کرد، عکس باکیفیت ذخیره شود.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  {slides.map((slide, idx) => (
                    <div
                      key={slide.id}
                      className="group overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22]"
                    >
                      <div className="relative aspect-video bg-slate-900">
                        <img
                          src={slide.dataUrl}
                          alt={isEn ? `Slide ${idx + 1}` : `اسلاید ${idx + 1}`}
                          className="h-full w-full object-contain"
                        />
                        <span
                          className={`absolute top-1.5 ${isEn ? 'left-1.5' : 'right-1.5'} rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-mono-code text-white`}
                        >
                          #{idx + 1}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-1 px-2 py-1.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                        <span className="truncate">
                          {new Date(slide.capturedAt).toLocaleTimeString(locale, {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })}{' '}
                          • {isEn ? `Δ ${slide.diffPercent}%` : `تغییر ${slide.diffPercent}%`}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onDownloadSlide(slide)}
                            title={isEn ? 'Save slide image' : 'ذخیره تصویر اسلاید'}
                            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-indigo-600 dark:text-indigo-400"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSlide(slide.id)}
                            title={isEn ? 'Delete slide' : 'حذف اسلاید'}
                            className="p-1 rounded hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
