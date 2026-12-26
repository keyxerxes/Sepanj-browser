/**
 * Pure Print Settings, Page-Range Validation & Electron Option Builder
 * Shared by the dedicated in-app Print Preview overlay, PDF Studio, and unit tests.
 */

import type { BrowserLanguage, PdfDocumentAnnotations } from '../types/browser';
import { getBaseFallbackLanguage } from '../i18n/extraLanguages';

export type PrintPaperSize = 'A4' | 'A3' | 'A5' | 'Letter' | 'Legal';
export type PrintOrientation = 'portrait' | 'landscape';
export type PrintMarginMode = 'default' | 'none' | 'minimum' | 'custom';
export type PrintColorMode = 'color' | 'grayscale';
export type PrintDuplexMode = 'simplex' | 'longEdge' | 'shortEdge';
export type PrintPageRangeMode = 'all' | 'current' | 'custom';
export type PrintQualityPreset = 'best' | 'normal' | 'eco' | 'draft';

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
  qualityPreset: PrintQualityPreset;
  inkDensityPercent: number;
  lightenHeavyFills: boolean;
  documentScan: boolean;
  scanThreshold: number;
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

export const MIN_INK_DENSITY_PERCENT = 45;
export const MAX_INK_DENSITY_PERCENT = 100;
export const MIN_SCAN_THRESHOLD = 10;
export const MAX_SCAN_THRESHOLD = 90;
export const DEFAULT_SCAN_THRESHOLD = 52;

export const PRINT_QUALITY_PRESETS: Record<
  PrintQualityPreset,
  {
    inkDensityPercent: number;
    lightenHeavyFills: boolean;
    renderWidth: number;
    jpegQuality: number;
  }
> = {
  best: { inkDensityPercent: 100, lightenHeavyFills: false, renderWidth: 1850, jpegQuality: 0.96 },
  normal: { inkDensityPercent: 100, lightenHeavyFills: false, renderWidth: 1480, jpegQuality: 0.92 },
  eco: { inkDensityPercent: 78, lightenHeavyFills: true, renderWidth: 1480, jpegQuality: 0.9 },
  draft: { inkDensityPercent: 62, lightenHeavyFills: true, renderWidth: 1200, jpegQuality: 0.84 },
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
  qualityPreset: 'normal',
  inkDensityPercent: 100,
  lightenHeavyFills: false,
  documentScan: false,
  scanThreshold: DEFAULT_SCAN_THRESHOLD,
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
  const tr = (fa: string, en: string) => (getBaseFallbackLanguage(lang) === 'en' ? en : fa);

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
      error:
        getBaseFallbackLanguage(lang) === 'en'
          ? 'No printable pages available.'
          : 'صفحه‌ای برای چاپ موجود نیست.',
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

export interface ResolvedInkProfile {
  qualityPreset: PrintQualityPreset;
  grayscale: boolean;
  inkDensityPercent: number;
  densityFactor: number;
  lightenHeavyFills: boolean;
  documentScan: boolean;
  scanThreshold: number;
  cssContrast: number;
  cssBrightness: number;
  cssFilter: string;
  renderWidth: number;
  jpegQuality: number;
  isLosslessDefault: boolean;
  estimatedInkSavingsPercent: number;
}

export function normalizeQualityPreset(value: unknown): PrintQualityPreset {
  if (value === 'best' || value === 'eco' || value === 'draft' || value === 'normal') {
    return value;
  }
  return 'normal';
}

export function estimateInkSavingsPercent(
  settings: Pick<
    PrintSettings,
    'colorMode' | 'inkDensityPercent' | 'lightenHeavyFills' | 'backgroundGraphics'
  > & { documentScan?: boolean }
): number {
  const density = clampPrintNumber(
    settings.inkDensityPercent,
    MIN_INK_DENSITY_PERCENT,
    MAX_INK_DENSITY_PERCENT,
    100
  );
  let savings = 0;
  if (settings.colorMode === 'grayscale' || settings.documentScan) savings += 10;
  savings += Math.round((100 - density) * 0.72);
  if (settings.documentScan) savings += 26;
  if (settings.lightenHeavyFills && !settings.documentScan) savings += 11;
  else if (settings.lightenHeavyFills && settings.documentScan) savings += 6;
  if (!settings.backgroundGraphics) savings += 9;
  return Math.max(0, Math.min(settings.documentScan ? 75 : 65, savings));
}

/**
 * Resolves exact linear ink-coverage scaling parameters and optional CamScanner-style
 * pure black-and-white document scan mode.
 *
 * Normal ink scaling CSS chain `contrast(c) brightness(b)` with c = d/(2-d) and b = 2-d maps:
 *   white (1.0) -> 1.0 (zero background tint)
 *   black (0.0) -> 1 - d (exact d ink coverage, e.g. 78% => crisp #383838)
 */
export function resolveInkProfile(
  settings: Pick<
    PrintSettings,
    'colorMode' | 'qualityPreset' | 'inkDensityPercent' | 'lightenHeavyFills' | 'backgroundGraphics'
  > & { documentScan?: boolean; scanThreshold?: number }
): ResolvedInkProfile {
  const qualityPreset = normalizeQualityPreset(settings.qualityPreset);
  const presetSpec = PRINT_QUALITY_PRESETS[qualityPreset];
  const documentScan = Boolean(settings.documentScan);
  const scanThreshold = clampPrintNumber(
    Number(settings.scanThreshold ?? DEFAULT_SCAN_THRESHOLD),
    MIN_SCAN_THRESHOLD,
    MAX_SCAN_THRESHOLD,
    DEFAULT_SCAN_THRESHOLD
  );
  const grayscale = documentScan || settings.colorMode === 'grayscale';
  const inkDensityPercent = clampPrintNumber(
    settings.inkDensityPercent,
    MIN_INK_DENSITY_PERCENT,
    MAX_INK_DENSITY_PERCENT,
    presetSpec.inkDensityPercent
  );
  const densityFactor = inkDensityPercent / 100;
  const lightenHeavyFills = Boolean(settings.lightenHeavyFills);

  // Exact linear ink scaling in CSS: pure white stays #FFFFFF while blacks lighten cleanly
  const cssContrast = Number((densityFactor / (2 - densityFactor)).toFixed(4));
  const cssBrightness = Number((2 - densityFactor).toFixed(4));

  const filters: string[] = [];
  if (documentScan) {
    // High-contrast B&W scan approximation for live CSS preview & native web print
    // Higher scanThreshold => brighter threshold => picks up fainter handwriting/strokes
    const scanBrightness = Number((1.0 + ((scanThreshold - 30) / 100) * 0.72).toFixed(4));
    filters.push('grayscale(100%)');
    filters.push(`brightness(${scanBrightness})`);
    filters.push('contrast(4.2)');
    if (inkDensityPercent < 100) {
      filters.push(`contrast(${cssContrast})`);
      filters.push(`brightness(${cssBrightness})`);
    }
  } else {
    if (grayscale) filters.push('grayscale(100%)');
    if (inkDensityPercent < 100) {
      filters.push(`contrast(${cssContrast})`);
      filters.push(`brightness(${cssBrightness})`);
    }
    if (!settings.backgroundGraphics && !grayscale && inkDensityPercent === 100) {
      filters.push('brightness(1.03)');
    }
  }

  return {
    qualityPreset,
    grayscale,
    inkDensityPercent,
    densityFactor,
    lightenHeavyFills,
    documentScan,
    scanThreshold,
    cssContrast,
    cssBrightness,
    cssFilter: filters.length > 0 ? filters.join(' ') : 'none',
    renderWidth: documentScan ? Math.max(1480, presetSpec.renderWidth) : presetSpec.renderWidth,
    jpegQuality: documentScan ? Math.max(0.92, presetSpec.jpegQuality) : presetSpec.jpegQuality,
    isLosslessDefault:
      !documentScan && !grayscale && inkDensityPercent === 100 && !lightenHeavyFills,
    estimatedInkSavingsPercent: estimateInkSavingsPercent({
      colorMode: settings.colorMode,
      inkDensityPercent,
      lightenHeavyFills,
      backgroundGraphics: settings.backgroundGraphics,
      documentScan,
    }),
  };
}

/**
 * Applies either:
 *  1) CamScanner-style adaptive local thresholding (pure white paper #FFFFFF + crisp dark ink), OR
 *  2) Exact linear ink-density scaling with optional edge-aware heavy-fill softening.
 *
 * Uses an O(W*H) integral image so photos with uneven lighting, shadows, or tinted paper
 * turn cleanly into pure white-and-black without blacking out shadowed corners.
 */
export function applyInkSaverToRgba(
  src: Uint8ClampedArray,
  out: Uint8ClampedArray,
  width: number,
  height: number,
  profile: Pick<ResolvedInkProfile, 'grayscale' | 'densityFactor' | 'lightenHeavyFills'> & {
    documentScan?: boolean;
    scanThreshold?: number;
  }
): void {
  const safeW = Math.max(0, Math.floor(width));
  const safeH = Math.max(0, Math.floor(height));
  const totalPixels = safeW * safeH;
  if (totalPixels === 0 || src.length < totalPixels * 4 || out.length < totalPixels * 4) return;

  const density = Math.max(0.45, Math.min(1, profile.densityFactor));
  const toGray = Boolean(profile.grayscale);
  const softenFills = Boolean(profile.lightenHeavyFills);
  const docScan = Boolean(profile.documentScan);

  if (docScan) {
    const threshold = clampPrintNumber(
      Number(profile.scanThreshold ?? DEFAULT_SCAN_THRESHOLD),
      MIN_SCAN_THRESHOLD,
      MAX_SCAN_THRESHOLD,
      DEFAULT_SCAN_THRESHOLD
    );
    // Map threshold 10..90 -> local-mean offset bias:
    // Lower threshold (e.g. 15) => larger bias (~28) => only very dark strokes become black (ultra-clean paper)
    // Higher threshold (e.g. 85) => tiny bias (~4) => captures faint pencil/handwriting strokes too
    const bias = Math.max(3, Math.round(32 - ((threshold - MIN_SCAN_THRESHOLD) / (MAX_SCAN_THRESHOLD - MIN_SCAN_THRESHOLD)) * 27));
    // Output ink value respects inkDensityPercent (100% => pure #000000, 78% => crisp #383838)
    const baseInkVal = Math.round(255 * (1 - density));
    const fillInkVal = softenFills ? Math.round(255 * (1 - Math.max(0.28, density * 0.56))) : baseInkVal;

    const luma = new Uint8Array(totalPixels);
    for (let i = 0; i < totalPixels; i += 1) {
      const o = i * 4;
      luma[i] = Math.round(0.299 * src[o] + 0.587 * src[o + 1] + 0.114 * src[o + 2]);
    }

    // Integral image of size (safeW + 1) x (safeH + 1) for O(1) local mean calculation
    const iw = safeW + 1;
    const integral = new Float64Array(iw * (safeH + 1));
    for (let y = 0; y < safeH; y += 1) {
      let rowSum = 0;
      const rowOff = y * safeW;
      const intRow = (y + 1) * iw;
      const prevRow = y * iw;
      for (let x = 0; x < safeW; x += 1) {
        rowSum += luma[rowOff + x];
        integral[intRow + x + 1] = integral[prevRow + x + 1] + rowSum;
      }
    }

    const radius = Math.max(2, Math.min(28, Math.round(Math.min(safeW, safeH) * 0.04)));
    const binary = new Uint8Array(totalPixels); // 1 = ink, 0 = pure white paper
    const darkFloor = 42; // Protect solid black text interiors inside large headings/fills

    for (let y = 0; y < safeH; y += 1) {
      const y0 = Math.max(0, y - radius);
      const y1 = Math.min(safeH - 1, y + radius);
      const topRow = y0 * iw;
      const botRow = (y1 + 1) * iw;
      const rowOff = y * safeW;
      for (let x = 0; x < safeW; x += 1) {
        const x0 = Math.max(0, x - radius);
        const x1 = Math.min(safeW - 1, x + radius);
        const count = (x1 - x0 + 1) * (y1 - y0 + 1);
        const sum =
          integral[botRow + x1 + 1] -
          integral[topRow + x1 + 1] -
          integral[botRow + x0] +
          integral[topRow + x0];
        const mean = sum / count;
        const idx = rowOff + x;
        const lum = luma[idx];
        // Pure paper stays strictly 0 (white #FFFFFF); true ink/strokes become 1 (black)
        const isInk = lum < mean - bias || (lum < darkFloor && mean < 105 && !softenFills);
        binary[idx] = isInk ? 1 : 0;
      }
    }

    // Write pure white background (#FFFFFF) and pure/density-scaled ink strokes
    for (let y = 0; y < safeH; y += 1) {
      const rowOff = y * safeW;
      const interiorY = y > 0 && y < safeH - 1;
      for (let x = 0; x < safeW; x += 1) {
        const idx = rowOff + x;
        const o = idx * 4;
        if (binary[idx] === 0) {
          out[o] = 255;
          out[o + 1] = 255;
          out[o + 2] = 255;
        } else {
          let val = baseInkVal;
          if (softenFills && interiorY && x > 0 && x < safeW - 1) {
            // Interior of large solid black fill => lighten to save toner while keeping thin text sharp
            if (
              binary[idx - safeW] === 1 &&
              binary[idx + safeW] === 1 &&
              binary[idx - 1] === 1 &&
              binary[idx + 1] === 1
            ) {
              val = fillInkVal;
            }
          }
          out[o] = val;
          out[o + 1] = val;
          out[o + 2] = val;
        }
        out[o + 3] = src[o + 3];
      }
    }
    return;
  }

  if (!toGray && density >= 0.999 && !softenFills) {
    out.set(src.subarray(0, totalPixels * 4));
    return;
  }

  // Precompute luminance only when softening solid dark fills
  let luma: Uint8Array | null = null;
  if (softenFills && safeW >= 3 && safeH >= 3) {
    luma = new Uint8Array(totalPixels);
    for (let i = 0; i < totalPixels; i += 1) {
      const o = i * 4;
      luma[i] = Math.round(0.299 * src[o] + 0.587 * src[o + 1] + 0.114 * src[o + 2]);
    }
  }

  for (let y = 0; y < safeH; y += 1) {
    const rowOff = y * safeW;
    const interiorY = y > 0 && y < safeH - 1;
    for (let x = 0; x < safeW; x += 1) {
      const idx = rowOff + x;
      const o = idx * 4;
      const r = src[o];
      const g = src[o + 1];
      const b = src[o + 2];
      const a = src[o + 3];

      let pixelDensity = density;
      if (luma && interiorY && x > 0 && x < safeW - 1) {
        const lum = luma[idx];
        // Only soften genuinely dark interior fill pixels surrounded on all 4 sides by dark pixels.
        // Thin text strokes touch bright background on >=1 side, keeping text crisp & readable.
        if (lum < 155) {
          const nUp = luma[idx - safeW];
          const nDown = luma[idx + safeW];
          const nLeft = luma[idx - 1];
          const nRight = luma[idx + 1];
          if (nUp < 165 && nDown < 165 && nLeft < 165 && nRight < 165) {
            pixelDensity = Math.max(0.28, density * 0.56);
          }
        }
      }

      if (toGray) {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const nextVal = Math.round(255 - (255 - lum) * pixelDensity);
        out[o] = nextVal;
        out[o + 1] = nextVal;
        out[o + 2] = nextVal;
      } else {
        out[o] = Math.round(255 - (255 - r) * pixelDensity);
        out[o + 1] = Math.round(255 - (255 - g) * pixelDensity);
        out[o + 2] = Math.round(255 - (255 - b) * pixelDensity);
      }
      out[o + 3] = a;
    }
  }
}

export function buildWebPrintFilterCss(options: {
  color?: boolean;
  inkDensityPercent?: number;
  lightenHeavyFills?: boolean;
  documentScan?: boolean;
  scanThreshold?: number;
  printBackground?: boolean;
}): string {
  const docScan = Boolean(options.documentScan);
  const grayscale = docScan || options.color === false;
  const density = clampPrintNumber(
    Number(options.inkDensityPercent ?? 100),
    MIN_INK_DENSITY_PERCENT,
    MAX_INK_DENSITY_PERCENT,
    100
  );
  const scanThreshold = clampPrintNumber(
    Number(options.scanThreshold ?? DEFAULT_SCAN_THRESHOLD),
    MIN_SCAN_THRESHOLD,
    MAX_SCAN_THRESHOLD,
    DEFAULT_SCAN_THRESHOLD
  );
  const lightenFills = Boolean(options.lightenHeavyFills);
  const stripBackground = options.printBackground === false || lightenFills || docScan;

  if (!grayscale && density === 100 && !stripBackground && !docScan) {
    return '';
  }

  const d = density / 100;
  const c = (d / (2 - d)).toFixed(4);
  const b = (2 - d).toFixed(4);
  const filterParts: string[] = [];
  if (docScan) {
    const scanB = (1.0 + ((scanThreshold - 30) / 100) * 0.72).toFixed(4);
    filterParts.push('grayscale(100%)');
    filterParts.push(`brightness(${scanB})`);
    filterParts.push('contrast(4.2)');
    if (density < 100) {
      filterParts.push(`contrast(${c})`);
      filterParts.push(`brightness(${b})`);
    }
  } else {
    if (grayscale) filterParts.push('grayscale(100%)');
    if (density < 100) {
      filterParts.push(`contrast(${c})`);
      filterParts.push(`brightness(${b})`);
    }
  }

  const rules: string[] = [];
  if (filterParts.length > 0) {
    rules.push(`html { filter: ${filterParts.join(' ')} !important; }`);
  }
  if (lightenFills || docScan) {
    rules.push(
      `*, *::before, *::after { box-shadow: none !important; text-shadow: none !important; }`
    );
    rules.push(
      `html, body, main, article, section, header, footer, nav, aside, div { background-image: none !important; }`
    );
  }
  if (stripBackground) {
    rules.push(
      `body, main, article, section, header, footer, nav, aside, table, thead, tbody, tr, td, th { background-color: #ffffff !important; }`
    );
    if (lightenFills || docScan) {
      rules.push(
        `th, td, blockquote, pre, code { border-color: ${docScan ? '#000000' : '#cbd5e1'} !important; }`
      );
    }
  }
  return `@media print { ${rules.join(' ')} }`;
}

export interface ElectronPrintJobOptions {
  silent: boolean;
  deviceName?: string;
  copies: number;
  landscape: boolean;
  pageSize: PrintPaperSize;
  marginsMm: PrintMarginsMm;
  color: boolean;
  qualityPreset: PrintQualityPreset;
  inkDensityPercent: number;
  lightenHeavyFills: boolean;
  documentScan: boolean;
  scanThreshold: number;
  estimatedInkSavingsPercent: number;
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
  const inkProfile = resolveInkProfile(settings);

  return {
    silent: false,
    deviceName: isSaveAsPdf ? undefined : settings.destination,
    copies: clampPrintNumber(settings.copies, 1, 99, 1),
    landscape: settings.orientation === 'landscape',
    pageSize: PAPER_SIZES_MM[settings.paperSize] ? settings.paperSize : 'A4',
    marginsMm: resolveMarginsMm(settings),
    color: !inkProfile.grayscale,
    qualityPreset: inkProfile.qualityPreset,
    inkDensityPercent: inkProfile.inkDensityPercent,
    lightenHeavyFills: inkProfile.lightenHeavyFills,
    documentScan: inkProfile.documentScan,
    scanThreshold: inkProfile.scanThreshold,
    estimatedInkSavingsPercent: inkProfile.estimatedInkSavingsPercent,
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
