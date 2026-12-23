import { useEffect, useRef, useState } from 'react';
import {
  Aperture,
  Camera,
  Crop,
  Download,
  FileDown,
  Maximize2,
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
} from '../types/browser';
import { BROWSER_PDF_CREDIT_TEXT } from '../utils/cleanReader';
import { normalizeSlideCropRect } from '../utils/slideSnapper';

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
  pdfFooterOptions: PdfFooterOptions;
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
}

const INTERVAL_OPTIONS = [
  { ms: 1500, label: '۱.۵ ثانیه' },
  { ms: 2500, label: '۲.۵ ثانیه' },
  { ms: 5000, label: '۵ ثانیه' },
];

const THRESHOLD_OPTIONS = [
  { value: 1.5, label: 'حساس (۱.۵٪)', sub: 'جزئی‌ترین نوشته تخته' },
  { value: 3.5, label: 'متعادل (۳.۵٪)', sub: 'پیشنهادی برای کلاس' },
  { value: 8, label: 'تغییر کامل (۸٪)', sub: 'فقط اسلاید جدید' },
];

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
  pdfFooterOptions,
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
}: SlideSnapperModalProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [dragOrigin, setDragOrigin] = useState<{ x: number; y: number } | null>(null);
  const [draftCrop, setDraftCrop] = useState<SlideCropRect | null>(null);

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

  return (
    <div
      dir="rtl"
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="شکارچی خودکار اسلاید و تخته استاد"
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
                  شکارچی خودکار اسلاید و تخته استاد
                </h2>
                {status !== 'idle' && (
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-semibold text-white ${
                      status === 'watching' ? 'bg-emerald-600 animate-pulse' : 'bg-amber-600'
                    }`}
                  >
                    {status === 'watching' ? 'در حال پایش زنده' : 'مکث'}
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                بدون درخواست دسترسی از سایت، فقط روی کادر اسلاید حساس است: {tabTitle}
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
              <span>شکار فوری الان</span>
            </button>

            {status === 'idle' ? (
              <button
                type="button"
                onClick={onStartWatching}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white shadow-sm"
              >
                <Play className="h-3.5 w-3.5" />
                <span>شروع شکار خودکار</span>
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
                    <span>مکث</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onResumeWatching}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1.5 text-xs font-semibold text-white"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>ادامه</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onStopWatching}
                  className="inline-flex items-center gap-1 rounded-lg bg-rose-600 hover:bg-rose-700 px-2.5 py-1.5 text-xs font-semibold text-white"
                >
                  <Square className="h-3 w-3" />
                  <span>توقف</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="بستن"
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
                <span>تعیین کادر اسلاید (با ماوس روی تصویر بکشید)</span>
              </div>
              <div className="flex items-center gap-1.5">
                {crop && (
                  <button
                    type="button"
                    onClick={() => onChangeCrop(null)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Maximize2 className="h-3 w-3" />
                    <span>کل صفحه</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onRefreshPreview}
                  disabled={previewLoading}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <RefreshCw className={`h-3 w-3 ${previewLoading ? 'animate-spin' : ''}`} />
                  <span>بروزرسانی پیش‌نمایش</span>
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
                  alt="پیش‌نمایش تب فعال"
                  draggable={false}
                  className="h-full w-full object-fill pointer-events-none"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
                  {previewLoading ? 'در حال گرفتن پیش‌نمایش تب...' : 'پیش‌نمایش در دسترس نیست'}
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
                    <span className="absolute -top-5 right-0 rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-mono-code text-white whitespace-nowrap">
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
                  فاصله بررسی تغییر اسلاید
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
                  حساسیت تشخیص اسلاید جدید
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
                  پاورقی و واترمارک پایین هر صفحه PDF (بدون تداخل با تصویر)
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
                  <span>{BROWSER_PDF_CREDIT_TEXT}</span>
                  <span
                    className={`rounded px-1 py-0.5 text-[9.5px] ${
                      pdfFooterOptions.includeBrowserCredit
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {pdfFooterOptions.includeBrowserCredit ? 'فعال' : 'خاموش'}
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
                  placeholder="واترمارک اختصاصی دلخواه پایین صفحه (مثلاً نام شما، نام درس یا کانال)..."
                  aria-label="متن واترمارک اختصاصی PDF"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2.5 py-1.5 pl-7 text-[11px] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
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
                    aria-label="پاک کردن واترمارک"
                    className="absolute left-1.5 p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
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
                اسلایدهای شکارشده ({slides.length})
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
                      <span>پاک کردن همه</span>
                    </button>
                    <button
                      type="button"
                      onClick={onExportSlidesPdf}
                      disabled={exportingPdf}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 px-2.5 py-1 text-[11px] font-semibold text-white"
                    >
                      <FileDown className="h-3.5 w-3.5" />
                      <span>{exportingPdf ? 'در حال ساخت...' : 'خروجی PDF یکجا'}</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              {slides.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center py-12 px-4 space-y-2">
                  <Aperture className="h-8 w-8 text-slate-400" />
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    هنوز اسلایدی شکار نشده است
                  </p>
                  <p className="max-w-xs text-[11px] leading-relaxed text-slate-400">
                    روی تصویر سمت راست محدوده تخته یا اسلاید را بکشید و دکمه «شروع شکار خودکار» را بزنید تا هر بار استاد اسلاید را عوض کرد، عکس باکیفیت ذخیره شود.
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
                          alt={`اسلاید ${idx + 1}`}
                          className="h-full w-full object-contain"
                        />
                        <span className="absolute top-1.5 right-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-mono-code text-white">
                          #{idx + 1}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-1 px-2 py-1.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                        <span className="truncate">
                          {new Date(slide.capturedAt).toLocaleTimeString('fa-IR', {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })}{' '}
                          • تغییر {slide.diffPercent}%
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onDownloadSlide(slide)}
                            title="ذخیره عکس PNG"
                            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-indigo-600 dark:text-indigo-400"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSlide(slide.id)}
                            title="حذف اسلاید"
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
