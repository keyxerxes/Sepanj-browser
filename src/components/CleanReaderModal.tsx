import { useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  FileDown,
  Minus,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import type { CleanArticleData, PdfFooterOptions } from '../types/browser';
import {
  BROWSER_PDF_CREDIT_TEXT,
  formatArticleAsPlainText,
  isSafeArticleImageUrl,
} from '../utils/cleanReader';
import { useI18n } from '../i18n';

interface CleanReaderModalProps {
  open: boolean;
  loading: boolean;
  article: CleanArticleData | null;
  exportingPdf: boolean;
  pdfFooterOptions: PdfFooterOptions;
  onClose: () => void;
  onRefresh: () => void;
  onExportPdf: () => void;
  onChangePdfFooterOptions: (next: PdfFooterOptions) => void;
}

type ReaderTheme = 'light' | 'sepia' | 'dark';

const THEME_STYLES: Record<
  ReaderTheme,
  {
    labelFa: string;
    labelEn: string;
    container: string;
    header: string;
    meta: string;
    quote: string;
    btn: string;
  }
> = {
  light: {
    labelFa: 'روشن',
    labelEn: 'Light',
    container: 'bg-white text-slate-800',
    header: 'bg-slate-50 border-slate-200 text-slate-900',
    meta: 'text-slate-500 border-slate-200',
    quote: 'bg-indigo-50/70 border-indigo-500 text-slate-700',
    btn: 'border-slate-200 text-slate-700 hover:bg-slate-100',
  },
  sepia: {
    labelFa: 'کاغذی',
    labelEn: 'Sepia',
    container: 'bg-[#F8F1E3] text-[#3B2F23]',
    header: 'bg-[#F1E7D2] border-[#DFD2B8] text-[#2F2419]',
    meta: 'text-[#6E5C48] border-[#DFD2B8]',
    quote: 'bg-[#EFE3CC] border-[#9A6B37] text-[#453628]',
    btn: 'border-[#D4C3A3] text-[#3B2F23] hover:bg-[#EAE0C8]',
  },
  dark: {
    labelFa: 'شب',
    labelEn: 'Dark',
    container: 'bg-[#12151C] text-slate-200',
    header: 'bg-[#181C26] border-slate-800 text-slate-100',
    meta: 'text-slate-400 border-slate-800',
    quote: 'bg-slate-800/70 border-indigo-400 text-slate-300',
    btn: 'border-slate-700 text-slate-200 hover:bg-slate-800',
  },
};

export function CleanReaderModal({
  open,
  loading,
  article,
  exportingPdf,
  pdfFooterOptions,
  onClose,
  onRefresh,
  onExportPdf,
  onChangePdfFooterOptions,
}: CleanReaderModalProps) {
  const { isEn, dir, locale } = useI18n();
  const [readerTheme, setReaderTheme] = useState<ReaderTheme>('sepia');
  const [fontSize, setFontSize] = useState(16);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const t = THEME_STYLES[readerTheme];
  const creditLabel = isEn ? 'Captured with Sepanj Browser' : BROWSER_PDF_CREDIT_TEXT;

  const handleCopyText = async () => {
    if (!article) return;
    try {
      await navigator.clipboard.writeText(formatArticleAsPlainText(article));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {}
  };

  return (
    <div
      dir={dir}
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={isEn ? 'Clean Article Reader & PDF Export' : 'مقاله‌خوان تمیز و خروجی PDF'}
        onClick={(e) => e.stopPropagation()}
        className={`animate-pop-in flex h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl ${t.container}`}
      >
        {/* Top Controls */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 ${t.header}`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <BookOpen className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs sm:text-sm font-semibold truncate">
                {isEn
                  ? 'Clean Reader (Ads & Clutter Removed)'
                  : 'مقاله‌خوان تمیز (حذف تبلیغات و حاشیه‌ها)'}
              </h2>
              {article && (
                <p className="text-[10.5px] opacity-70 truncate">
                  {isEn
                    ? `${article.readingMinutes} min read • ${article.wordCount.toLocaleString(locale)} words`
                    : `${article.readingMinutes} دقیقه مطالعه • ${article.wordCount.toLocaleString(locale)} کلمه`}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Theme */}
            <div className="flex items-center rounded-lg border border-current/15 overflow-hidden">
              {(['light', 'sepia', 'dark'] as ReaderTheme[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setReaderTheme(mode)}
                  className={`px-2 py-1 text-[11px] font-medium transition-colors ${
                    readerTheme === mode
                      ? 'bg-indigo-600 text-white'
                      : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  {isEn ? THEME_STYLES[mode].labelEn : THEME_STYLES[mode].labelFa}
                </button>
              ))}
            </div>

            {/* Font size */}
            <div className="flex items-center rounded-lg border border-current/15">
              <button
                type="button"
                onClick={() => setFontSize((s) => Math.max(13, s - 1))}
                title={isEn ? 'Decrease font size' : 'کوچک‌تر کردن قلم'}
                className="p-1.5 opacity-80 hover:opacity-100"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="px-1.5 text-[11px] font-mono-code">{fontSize}</span>
              <button
                type="button"
                onClick={() => setFontSize((s) => Math.min(24, s + 1))}
                title={isEn ? 'Increase font size' : 'بزرگ‌تر کردن قلم'}
                className="p-1.5 opacity-80 hover:opacity-100"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${t.btn}`}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{isEn ? 'Refresh' : 'بروزرسانی'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyText}
              disabled={!article || loading}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium disabled:opacity-40 ${t.btn}`}
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? (isEn ? 'Copied' : 'کپی شد') : isEn ? 'Copy text' : 'کپی متن'}</span>
            </button>

            <button
              type="button"
              onClick={onExportPdf}
              disabled={!article || loading || exportingPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-white shadow-sm"
            >
              <FileDown className="h-3.5 w-3.5" />
              <span>
                {exportingPdf
                  ? isEn
                    ? 'Building PDF...'
                    : 'در حال ساخت PDF...'
                  : isEn
                    ? 'Export Clean PDF'
                    : 'خروجی PDF تمیز'}
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={isEn ? 'Close' : 'بستن'}
              className="p-1.5 rounded-lg opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* PDF Footer Credit & Custom Watermark Bar */}
        <div
          className={`flex flex-wrap items-center gap-2 border-b px-4 py-2 text-[11px] ${t.header}`}
        >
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
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-semibold transition-colors ${
              pdfFooterOptions.includeBrowserCredit
                ? 'bg-indigo-600 text-white'
                : `border ${t.btn}`
            }`}
          >
            <span>
              {isEn
                ? `PDF footer: "${creditLabel}"`
                : `پایین هر صفحه PDF: «${creditLabel}»`}
            </span>
            <span
              className={`rounded px-1 py-0.5 text-[9.5px] ${
                pdfFooterOptions.includeBrowserCredit
                  ? 'bg-white/20 text-white'
                  : 'bg-current/10'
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

          <div className="relative flex-1 min-w-[200px]">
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
                  ? 'Optional custom PDF footer watermark...'
                  : 'واترمارک اختصاصی دلخواه پایین صفحات PDF (اختیاری)...'
              }
              aria-label={isEn ? 'Custom PDF watermark text' : 'متن واترمارک اختصاصی PDF'}
              className={`w-full rounded-lg border border-current/20 bg-white/70 dark:bg-black/25 px-2.5 py-1 ${isEn ? 'pr-6' : 'pl-6'} text-[11px] focus:border-indigo-500 focus:outline-none`}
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
                className={`absolute ${isEn ? 'right-1.5' : 'left-1.5'} top-1/2 -translate-y-1/2 p-0.5 opacity-60 hover:opacity-100`}
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        {/* Reading Body */}
        <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-10 sm:py-8">
          {loading ? (
            <div className="mx-auto max-w-2xl py-20 text-center text-sm opacity-70">
              {isEn
                ? 'Extracting the main article text and removing ads and sidebars...'
                : 'در حال استخراج متن اصلی صفحه و پاک‌سازی تبلیغات و ستون‌های مزاحم...'}
            </div>
          ) : !article || article.blocks.length === 0 ? (
            <div className="mx-auto max-w-xl py-20 text-center space-y-2">
              <p className="text-sm font-medium">
                {isEn
                  ? 'No readable article content was found on this page.'
                  : 'محتوای متنی قابل‌استخراجی در این صفحه پیدا نشد.'}
              </p>
              <p className="text-xs opacity-70">
                {isEn
                  ? 'If the page is still loading or uses a restricted external frame, click Refresh once.'
                  : 'اگر صفحه هنوز کامل بارگذاری نشده یا از فریم خارجی بدون دسترسی استفاده می‌کند، یک بار دکمه بروزرسانی را بزنید.'}
              </p>
            </div>
          ) : (
            <article
              dir={article.dir}
              className="mx-auto max-w-2xl space-y-4 leading-[1.95]"
              style={{ fontSize: `${fontSize}px` }}
            >
              <header className={`pb-4 border-b ${t.meta}`}>
                <h1 className="text-xl sm:text-2xl font-bold leading-snug">
                  {article.title}
                </h1>
                {(article.siteName || article.byline) && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs opacity-80">
                    {article.siteName && <span>{article.siteName}</span>}
                    {article.siteName && article.byline && <span>•</span>}
                    {article.byline && <span>{article.byline}</span>}
                  </div>
                )}
              </header>

              {article.blocks.map((block, idx) => {
                if (block.type === 'heading' && block.text) {
                  const headingClass =
                    block.level === 2
                      ? 'text-lg sm:text-xl font-bold mt-6 pt-2'
                      : 'text-base sm:text-lg font-semibold mt-4';
                  return (
                    <h2 key={idx} className={headingClass}>
                      {block.text}
                    </h2>
                  );
                }
                if (block.type === 'paragraph' && block.text) {
                  return (
                    <p key={idx} className="text-justify opacity-95">
                      {block.text}
                    </p>
                  );
                }
                if (block.type === 'quote' && block.text) {
                  return (
                    <blockquote
                      key={idx}
                      className={`rounded-xl border-s-4 px-4 py-3 text-[0.95em] italic ${t.quote}`}
                    >
                      {block.text}
                    </blockquote>
                  );
                }
                if (block.type === 'code' && block.text) {
                  return (
                    <pre
                      key={idx}
                      dir="ltr"
                      className="overflow-x-auto rounded-xl bg-slate-900 text-slate-100 p-3.5 text-xs font-mono-code leading-relaxed"
                    >
                      <code>{block.text}</code>
                    </pre>
                  );
                }
                if (block.type === 'list' && block.items?.length) {
                  return (
                    <ul key={idx} className="list-disc ps-6 space-y-1.5 opacity-95">
                      {block.items.map((item, liIdx) => (
                        <li key={liIdx}>{item}</li>
                      ))}
                    </ul>
                  );
                }
                if (
                  block.type === 'image' &&
                  block.src &&
                  isSafeArticleImageUrl(block.src)
                ) {
                  return (
                    <figure key={idx} className="my-5 text-center">
                      <img
                        src={block.src}
                        alt={block.alt || ''}
                        loading="lazy"
                        className="mx-auto max-h-96 rounded-xl object-contain shadow-sm"
                      />
                      {block.alt && (
                        <figcaption className="mt-1.5 text-xs opacity-65">
                          {block.alt}
                        </figcaption>
                      )}
                    </figure>
                  );
                }
                return null;
              })}
            </article>
          )}
        </div>
      </div>
    </div>
  );
}
