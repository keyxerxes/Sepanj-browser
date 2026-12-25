/**
 * Pure Print Settings, Page-Range Validation & Electron Option Builder
 * Shared by the dedicated in-app Print Preview overlay, PDF Studio, and unit tests.
 */

import type { BrowserLanguage, PdfDocumentAnnotations } from '../types/browser';

export type PrintPaperSize = 'A4' | 'A3' | 'A5' | 'Letter' | 'Legal';
export type PrintOrientation = 'portrait' | 'landscape';
export type PrintMarginMode = 'default' | 'none' | 'minimum' | 'custom';
export type PrintColorMode = 'color' | 'grayscale';
export type PrintDuplexMode = 'simplex' | 'longEdge' | 'shortEdge';
export type PrintPageRangeMode = 'all' | 'current' | 'custom';

export interface PrintMarginsMm {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface PrintPrinterInfo {
  name: string;
  displayName: string;
  isDefault: boolean;
  description?: string;
}

export interface PrintSettings {
  destination: string;
  copies: number;
  pageRangeMode: PrintPageRangeMode;
  customPageRange: string;
  orientation: PrintOrientation;
  paperSize: PrintPaperSize;
  marginMode: PrintMarginMode;
  customMarginsMm: PrintMarginsMm;
  colorMode: PrintColorMode;
  scalePercent: number;
  headersFooters: boolean;
  backgroundGraphics: boolean;
  includeAnnotations: boolean;
  duplexMode: PrintDuplexMode;
}

export interface PrintPreviewPdfPayload {
  kind: 'pdf';
  title: string;
  url: string;
  currentPage: number;
  numPages: number;
  rawBytes: Uint8Array;
  annotations: PdfDocumentAnnotations;
}

export interface PrintPreviewWebPayload {
  kind: 'web';
  tabId: string;
  title: string;
  url: string;
  isNativeElectronTab: boolean;
}

export type PrintPreviewPayload = PrintPreviewPdfPayload | PrintPreviewWebPayload;

export interface ParsedPageRangeResult {
  ok: boolean;
  pages: number[];
  error?: string;
}

export const SAVE_AS_PDF_PRINTER_ID = '__sepanj_save_as_pdf__';

export const PAPER_SIZES_MM: Record<PrintPaperSize, { w: number; h: number; label: string }> = {
  A4: { w: 210, h: 297, label: 'A4 (210 × 297 mm)' },
  A3: { w: 297, h: 420, label: 'A3 (297 × 420 mm)' },
  A5: { w: 148, h: 210, label: 'A5 (148 × 210 mm)' },
  Letter: { w: 215.9, h: 279.4, label: 'Letter (8.5 × 11 in)' },
  Legal: { w: 215.9, h: 355.6, label: 'Legal (8.5 × 14 in)' },
};

export const DEFAULT_PRINT_SETTINGS: PrintSettings = {
  destination: SAVE_AS_PDF_PRINTER_ID,
  copies: 1,
  pageRangeMode: 'all',
  customPageRange: '',
  orientation: 'portrait',
  paperSize: 'A4',
  marginMode: 'default',
  customMarginsMm: { top: 12, right: 12, bottom: 12, left: 12 },
  colorMode: 'color',
  scalePercent: 100,
  headersFooters: false,
  backgroundGraphics: true,
  includeAnnotations: true,
  duplexMode: 'simplex',
};

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function normalizeDigitsForPrint(raw: string): string {
  return String(raw || '')
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)))
    .replace(/،/g, ',')
    .replace(/[–—−]/g, '-');
}

export function clampPrintNumber(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function getPaperDimensionsMm(
  paperSize: PrintPaperSize,
  orientation: PrintOrientation
): { widthMm: number; heightMm: number } {
  const base = PAPER_SIZES_MM[paperSize] || PAPER_SIZES_MM.A4;
  return orientation === 'landscape'
    ? { widthMm: base.h, heightMm: base.w }
    : { widthMm: base.w, heightMm: base.h };
}

export function resolveMarginsMm(settings: Pick<PrintSettings, 'marginMode' | 'customMarginsMm'>): PrintMarginsMm {
  switch (settings.marginMode) {
    case 'none':
      return { top: 0, right: 0, bottom: 0, left: 0 };
    case 'minimum':
      return { top: 5, right: 5, bottom: 5, left: 5 };
    case 'custom': {
      const m = settings.customMarginsMm || { top: 12, right: 12, bottom: 12, left: 12 };
      return {
        top: clampPrintNumber(m.top, 0, 50, 12),
        right: clampPrintNumber(m.right, 0, 50, 12),
        bottom: clampPrintNumber(m.bottom, 0, 50, 12),
        left: clampPrintNumber(m.left, 0, 50, 12),
      };
    }
    case 'default':
    default:
      return { top: 12, right: 12, bottom: 12, left: 12 };
  }
}

export function parsePrintPageRanges(
  rawInput: string,
  totalPages: number,
  lang: BrowserLanguage = 'fa'
): ParsedPageRangeResult {
  const safeTotal = Math.max(0, Math.floor(Number(totalPages) || 0));
  const tr = (fa: string, en: string) => (lang === 'en' ? en : fa);

  if (safeTotal <= 0) {
    return {
      ok: false,
      pages: [],
      error: tr('صفحه‌ای برای چاپ موجود نیست.', 'No printable pages available.'),
    };
  }

  const normalized = normalizeDigitsForPrint(rawInput).trim();
  if (!normalized) {
    return {
      ok: false,
      pages: [],
      error: tr('محدوده صفحات را وارد کنید (مثلاً 1-3, 5).', 'Enter a page range (e.g. 1-3, 5).'),
    };
  }

  const tokens = normalized.split(',').map((s) => s.trim());
  const selected = new Set<number>();

  for (const token of tokens) {
    if (!token) {
      return {
        ok: false,
        pages: [],
        error: tr('فرمت محدوده صفحات معتبر نیست (مثلاً 1-3, 5).', 'Invalid page range format (e.g. 1-3, 5).'),
      };
    }

    if (token.includes('-')) {
      const parts = token.split('-').map((p) => p.trim());
      if (parts.length !== 2 || !/^\d+$/.test(parts[0]) || !/^\d+$/.test(parts[1])) {
        return {
          ok: false,
          pages: [],
          error: tr(`محدوده «${token}» معتبر نیست.`, `Invalid range "${token}".`),
        };
      }
      const start = Number(parts[0]);
      const end = Number(parts[1]);
      if (start < 1 || end < 1 || start > safeTotal || end > safeTotal) {
        return {
          ok: false,
          pages: [],
          error: tr(
            `شماره صفحات باید بین ۱ تا ${safeTotal} باشد.`,
            `Page numbers must be between 1 and ${safeTotal}.`
          ),
        };
      }
      if (start > end) {
        return {
          ok: false,
          pages: [],
          error: tr(
            `در محدوده «${token}»، عدد شروع بزرگ‌تر از پایان است.`,
            `In range "${token}", start page is greater than end page.`
          ),
        };
      }
      for (let p = start; p <= end; p += 1) {
        selected.add(p);
      }
    } else {
      if (!/^\d+$/.test(token)) {
        return {
          ok: false,
          pages: [],
          error: tr(`مقدار «${token}» شماره صفحه معتبر نیست.`, `"${token}" is not a valid page number.`),
        };
      }
      const pageNum = Number(token);
      if (pageNum < 1 || pageNum > safeTotal) {
        return {
          ok: false,
          pages: [],
          error: tr(
            `صفحه ${pageNum} خارج از محدوده ۱ تا ${safeTotal} است.`,
            `Page ${pageNum} is outside 1–${safeTotal}.`
          ),
        };
      }
      selected.add(pageNum);
    }
  }

  const pages = Array.from(selected).sort((a, b) => a - b);
  return { ok: pages.length > 0, pages };
}

export function resolveSelectedPages(
  settings: Pick<PrintSettings, 'pageRangeMode' | 'customPageRange'>,
  totalPages: number,
  currentPage = 1,
  lang: BrowserLanguage = 'fa'
): ParsedPageRangeResult {
  const safeTotal = Math.max(0, Math.floor(Number(totalPages) || 0));
  if (safeTotal <= 0) {
    return {
      ok: false,
      pages: [],
      error: lang === 'en' ? 'No printable pages available.' : 'صفحه‌ای برای چاپ موجود نیست.',
    };
  }

  if (settings.pageRangeMode === 'current') {
    const safeCurrent = clampPrintNumber(currentPage, 1, safeTotal, 1);
    return { ok: true, pages: [safeCurrent] };
  }

  if (settings.pageRangeMode === 'custom') {
    return parsePrintPageRanges(settings.customPageRange, safeTotal, lang);
  }

  return {
    ok: true,
    pages: Array.from({ length: safeTotal }, (_, i) => i + 1),
  };
}

export function compressPagesToRanges(pages: number[]): Array<{ from: number; to: number }> {
  const sorted = Array.from(new Set(pages.filter((n) => Number.isInteger(n) && n >= 1))).sort((a, b) => a - b);
  if (sorted.length === 0) return [];
  const ranges: Array<{ from: number; to: number }> = [];
  let start = sorted[0];
  let end = sorted[0];
  for (let i = 1; i < sorted.length; i += 1) {
    if (sorted[i] === end + 1) {
      end = sorted[i];
    } else {
      ranges.push({ from: start - 1, to: end - 1 });
      start = sorted[i];
      end = sorted[i];
    }
  }
  ranges.push({ from: start - 1, to: end - 1 });
  return ranges;
}

export function estimatePhysicalSheets(
  pageCount: number,
  copies: number,
  duplexMode: PrintDuplexMode,
  isSaveAsPdf: boolean
): number {
  if (pageCount <= 0) return 0;
  const sheetsPerCopy = duplexMode === 'simplex' ? pageCount : Math.ceil(pageCount / 2);
  if (isSaveAsPdf) return pageCount;
  return sheetsPerCopy * clampPrintNumber(copies, 1, 99, 1);
}

export function sanitizePrintFilename(rawTitle: string): string {
  const cleaned = String(rawTitle || 'document')
    .trim()
    .replace(/\.pdf$/i, '')
    .replace(/[\\/:*?"<>|\u0000-\u001F]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 72);
  return `${cleaned || 'document'}.pdf`;
}

export interface ElectronPrintJobOptions {
  silent: boolean;
  deviceName?: string;
  copies: number;
  landscape: boolean;
  pageSize: PrintPaperSize;
  marginsMm: PrintMarginsMm;
  color: boolean;
  scaleFactor: number;
  duplexMode: PrintDuplexMode;
  printBackground: boolean;
  displayHeaderFooter: boolean;
  pageRanges?: Array<{ from: number; to: number }>;
  headerTitle?: string;
  footerUrl?: string;
}

export function buildElectronPrintOptions(
  settings: PrintSettings,
  totalPages: number,
  currentPage = 1,
  meta?: { title?: string; url?: string }
): ElectronPrintJobOptions {
  const isSaveAsPdf = !settings.destination || settings.destination === SAVE_AS_PDF_PRINTER_ID;
  const selected = resolveSelectedPages(settings, totalPages, currentPage);
  const ranges =
    selected.ok && settings.pageRangeMode !== 'all'
      ? compressPagesToRanges(selected.pages)
      : undefined;

  return {
    silent: false,
    deviceName: isSaveAsPdf ? undefined : settings.destination,
    copies: clampPrintNumber(settings.copies, 1, 99, 1),
    landscape: settings.orientation === 'landscape',
    pageSize: PAPER_SIZES_MM[settings.paperSize] ? settings.paperSize : 'A4',
    marginsMm: resolveMarginsMm(settings),
    color: settings.colorMode !== 'grayscale',
    scaleFactor: clampPrintNumber(settings.scalePercent, 25, 200, 100),
    duplexMode:
      settings.duplexMode === 'longEdge' || settings.duplexMode === 'shortEdge'
        ? settings.duplexMode
        : 'simplex',
    printBackground: Boolean(settings.backgroundGraphics),
    displayHeaderFooter: Boolean(settings.headersFooters),
    pageRanges: ranges && ranges.length > 0 ? ranges : undefined,
    headerTitle: meta?.title ? String(meta.title).slice(0, 120) : undefined,
    footerUrl: meta?.url ? String(meta.url).slice(0, 180) : undefined,
  };
}
