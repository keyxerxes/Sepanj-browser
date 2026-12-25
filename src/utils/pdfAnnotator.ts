import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import type { PdfDocumentAnnotations } from '../types/browser';

export const PDF_HIGHLIGHT_COLORS = [
  { id: 'yellow', hex: '#FACC15', labelFa: 'زرد کلاسیک', labelEn: 'Yellow' },
  { id: 'green', hex: '#4ADE80', labelFa: 'سبز روشن', labelEn: 'Green' },
  { id: 'pink', hex: '#F472B6', labelFa: 'صورتی', labelEn: 'Pink' },
  { id: 'sky', hex: '#38BDF8', labelFa: 'آبی یخی', labelEn: 'Cyan' },
  { id: 'orange', hex: '#FB923C', labelFa: 'نارنجی', labelEn: 'Orange' },
] as const;

export const PDF_INK_COLORS = [
  { id: 'indigo', hex: '#2563EB', labelFa: 'آبی خودکار', labelEn: 'Royal Blue' },
  { id: 'rose', hex: '#DC2626', labelFa: 'قرمز تصحیح', labelEn: 'Red' },
  { id: 'emerald', hex: '#059669', labelFa: 'سبز', labelEn: 'Green' },
  { id: 'slate', hex: '#0F172A', labelFa: 'مشکی', labelEn: 'Black' },
  { id: 'amber', hex: '#D97706', labelFa: 'کهربایی', labelEn: 'Amber' },
] as const;

export function createEmptyPdfAnnotations(): PdfDocumentAnnotations {
  return {
    highlights: [],
    strokes: [],
    textNotes: [],
    stickyNotes: [],
    rotations: {},
  };
}

export function clonePdfAnnotations(doc: PdfDocumentAnnotations): PdfDocumentAnnotations {
  return {
    highlights: doc.highlights.map((h) => ({ ...h, rects: h.rects.map((r) => ({ ...r })) })),
    strokes: doc.strokes.map((s) => ({ ...s, points: s.points.map((p) => ({ ...p })) })),
    textNotes: doc.textNotes.map((t) => ({ ...t })),
    stickyNotes: doc.stickyNotes.map((n) => ({ ...n })),
    rotations: { ...doc.rotations },
  };
}

export function hasAnyPdfAnnotations(doc: PdfDocumentAnnotations): boolean {
  const hasRot = Object.values(doc.rotations || {}).some((deg) => ((deg % 360) + 360) % 360 !== 0);
  return (
    hasRot ||
    doc.highlights.length > 0 ||
    doc.strokes.length > 0 ||
    doc.textNotes.length > 0 ||
    doc.stickyNotes.length > 0
  );
}

export interface PdfAnnotationHistoryState {
  past: PdfDocumentAnnotations[];
  present: PdfDocumentAnnotations;
  future: PdfDocumentAnnotations[];
}

export function createAnnotationHistoryState(
  initial: PdfDocumentAnnotations = createEmptyPdfAnnotations()
): PdfAnnotationHistoryState {
  return {
    past: [],
    present: clonePdfAnnotations(initial),
    future: [],
  };
}

export function pushAnnotationHistory(
  hist: PdfAnnotationHistoryState,
  nextDoc: PdfDocumentAnnotations,
  maxDepth = 50
): PdfAnnotationHistoryState {
  const nextPast = [...hist.past, clonePdfAnnotations(hist.present)];
  const trimmedPast =
    nextPast.length > maxDepth ? nextPast.slice(nextPast.length - maxDepth) : nextPast;
  return {
    past: trimmedPast,
    present: clonePdfAnnotations(nextDoc),
    future: [],
  };
}

export function undoAnnotationHistory(hist: PdfAnnotationHistoryState): PdfAnnotationHistoryState {
  if (hist.past.length === 0) return hist;
  const previous = hist.past[hist.past.length - 1];
  return {
    past: hist.past.slice(0, -1),
    present: clonePdfAnnotations(previous),
    future: [clonePdfAnnotations(hist.present), ...hist.future],
  };
}

export function redoAnnotationHistory(hist: PdfAnnotationHistoryState): PdfAnnotationHistoryState {
  if (hist.future.length === 0) return hist;
  const next = hist.future[0];
  return {
    past: [...hist.past, clonePdfAnnotations(hist.present)],
    present: clonePdfAnnotations(next),
    future: hist.future.slice(1),
  };
}

export function getPdfDraftStorageKey(sourceUrl: string, title = ''): string {
  const raw = String(sourceUrl || title || 'pdf').trim();
  // Strip transient blob origin prefix while retaining deterministic key if available
  let hash = 2166136261;
  for (let i = 0; i < raw.length; i += 1) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const suffix = (hash >>> 0).toString(36);
  const label = (title || raw.split('/').pop() || 'doc')
    .replace(/[^a-zA-Z0-9\u0600-\u06FF._-]/g, '_')
    .slice(0, 32);
  return `sepanj_pdf_ann_v1_${label}_${suffix}`;
}

export function loadPdfAnnotationsDraft(storageKey: string): PdfDocumentAnnotations {
  if (typeof localStorage === 'undefined') return createEmptyPdfAnnotations();
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return createEmptyPdfAnnotations();
    const parsed = JSON.parse(raw) as Partial<PdfDocumentAnnotations>;
    return {
      highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
      strokes: Array.isArray(parsed.strokes) ? parsed.strokes : [],
      textNotes: Array.isArray(parsed.textNotes) ? parsed.textNotes : [],
      stickyNotes: Array.isArray(parsed.stickyNotes) ? parsed.stickyNotes : [],
      rotations:
        parsed.rotations && typeof parsed.rotations === 'object' ? { ...parsed.rotations } : {},
    };
  } catch {
    return createEmptyPdfAnnotations();
  }
}

export function savePdfAnnotationsDraft(storageKey: string, doc: PdfDocumentAnnotations): void {
  if (typeof localStorage === 'undefined') return;
  try {
    if (!hasAnyPdfAnnotations(doc)) {
      localStorage.removeItem(storageKey);
      return;
    }
    localStorage.setItem(storageKey, JSON.stringify(doc));
  } catch {
    // Ignore storage quota errors
  }
}

export function hexToRgb01(hex: string): { r: number; g: number; b: number } {
  const clean = String(hex || '').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return { r: 0.98, g: 0.8, b: 0.08 };
  }
  return {
    r: parseInt(full.slice(0, 2), 16) / 255,
    g: parseInt(full.slice(2, 4), 16) / 255,
    b: parseInt(full.slice(4, 6), 16) / 255,
  };
}

function visualNormToMediaPoint(
  vx: number,
  vy: number,
  mediaWidth: number,
  mediaHeight: number,
  totalRotDeg: number
): { x: number; y: number } {
  const rot = ((Math.round(totalRotDeg) % 360) + 360) % 360;
  if (rot === 90) {
    return { x: vy * mediaWidth, y: vx * mediaHeight };
  }
  if (rot === 180) {
    return { x: (1 - vx) * mediaWidth, y: vy * mediaHeight };
  }
  if (rot === 270) {
    return { x: (1 - vy) * mediaWidth, y: (1 - vx) * mediaHeight };
  }
  return { x: vx * mediaWidth, y: (1 - vy) * mediaHeight };
}

function visualNormRectToMediaBox(
  rect: { x: number; y: number; w: number; h: number },
  mediaWidth: number,
  mediaHeight: number,
  totalRotDeg: number
): { x: number; y: number; width: number; height: number } {
  const p1 = visualNormToMediaPoint(rect.x, rect.y, mediaWidth, mediaHeight, totalRotDeg);
  const p2 = visualNormToMediaPoint(
    rect.x + rect.w,
    rect.y + rect.h,
    mediaWidth,
    mediaHeight,
    totalRotDeg
  );
  const minX = Math.min(p1.x, p2.x);
  const minY = Math.min(p1.y, p2.y);
  const maxX = Math.max(p1.x, p2.x);
  const maxY = Math.max(p1.y, p2.y);
  return {
    x: minX,
    y: minY,
    width: Math.max(0.5, maxX - minX),
    height: Math.max(0.5, maxY - minY),
  };
}

function containsNonWinAnsi(text: string): boolean {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code > 255) return true;
  }
  return false;
}

export interface RenderedPngTextBlock {
  pngBytes: Uint8Array;
  widthPt: number;
  heightPt: number;
}

export function renderTextToPngCanvas(
  text: string,
  options: {
    color: string;
    fontSize: number;
    dir?: 'auto' | 'rtl' | 'ltr';
    badgeBg?: string;
    maxWidthPx?: number;
  }
): RenderedPngTextBlock | null {
  if (typeof document === 'undefined') return null;
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trimEnd());
  if (lines.length === 0) return null;

  const dpr = 2.5;
  const fontSize = Math.max(10, Math.min(48, options.fontSize || 14));
  const lineHeight = Math.round(fontSize * 1.45);
  const fontFamily = 'Vazirmatn, Tahoma, Segoe UI, Arial, sans-serif';

  const probe = document.createElement('canvas');
  const pctx = probe.getContext('2d');
  if (!pctx) return null;
  pctx.font = `600 ${fontSize}px ${fontFamily}`;

  const maxLineW = Math.max(
    40,
    ...lines.map((line) => pctx.measureText(line || ' ').width)
  );
  const padX = options.badgeBg ? 10 : 4;
  const padY = options.badgeBg ? 7 : 3;
  const widthPt = Math.min(options.maxWidthPx || 360, Math.ceil(maxLineW + padX * 2));
  const heightPt = Math.ceil(lines.length * lineHeight + padY * 2);

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(2, Math.round(widthPt * dpr));
  canvas.height = Math.max(2, Math.round(heightPt * dpr));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.scale(dpr, dpr);
  if (options.badgeBg) {
    ctx.fillStyle = options.badgeBg;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(0.5, 0.5, widthPt - 1, heightPt - 1, 6);
    } else {
      ctx.rect(0.5, 0.5, widthPt - 1, heightPt - 1);
    }
    ctx.fill();
    ctx.stroke();
  }

  const hasRtlChar = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text);
  const isRtl = options.dir === 'rtl' || (options.dir !== 'ltr' && hasRtlChar);

  ctx.fillStyle = options.color || '#0F172A';
  ctx.font = `600 ${fontSize}px ${fontFamily}`;
  ctx.textBaseline = 'top';
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.textAlign = isRtl ? 'right' : 'left';

  lines.forEach((line, idx) => {
    const drawX = isRtl ? widthPt - padX : padX;
    const drawY = padY + idx * lineHeight;
    ctx.fillText(line, drawX, drawY, widthPt - padX * 2);
  });

  const dataUrl = canvas.toDataURL('image/png');
  const b64 = dataUrl.split(',')[1] || '';
  if (!b64) return null;
  const binStr = atob(b64);
  const out = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i += 1) {
    out[i] = binStr.charCodeAt(i);
  }
  return { pngBytes: out, widthPt, heightPt };
}

export interface ExportAnnotatedPdfOptions {
  renderTextPng?: (
    text: string,
    opts: { color: string; fontSize: number; dir?: 'auto' | 'rtl' | 'ltr'; badgeBg?: string }
  ) => RenderedPngTextBlock | null;
}

/**
 * Bakes highlights, freehand ink strokes, RTL/LTR text annotations, sticky comments,
 * and user page rotations directly into real PDF bytes using pdf-lib.
 */
export async function exportAnnotatedPdfBytes(
  originalBytes: Uint8Array,
  annotations: PdfDocumentAnnotations,
  options: ExportAnnotatedPdfOptions = {}
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(originalBytes, { ignoreEncryption: true });
  const helvetica = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const pages = pdfDoc.getPages();
  const textPngRenderer = options.renderTextPng || renderTextToPngCanvas;

  for (let idx = 0; idx < pages.length; idx += 1) {
    const pageNum = idx + 1;
    const page = pages[idx];
    const intrinsicRot = page.getRotation().angle || 0;
    const deltaRot = annotations.rotations?.[pageNum] || 0;
    const totalRot = ((intrinsicRot + deltaRot) % 360 + 360) % 360;

    if (deltaRot !== 0) {
      page.setRotation(degrees(totalRot));
    }

    const { width: mediaW, height: mediaH } = page.getSize();
    const displayDim = totalRot === 90 || totalRot === 270 ? mediaH : mediaW;

    // 1. Vector Highlights
    const pageHighlights = annotations.highlights.filter((h) => h.page === pageNum);
    for (const h of pageHighlights) {
      const c = hexToRgb01(h.color);
      for (const rect of h.rects) {
        if (rect.w <= 0 || rect.h <= 0) continue;
        const box = visualNormRectToMediaBox(rect, mediaW, mediaH, totalRot);
        page.drawRectangle({
          x: box.x,
          y: box.y,
          width: box.width,
          height: box.height,
          color: rgb(c.r, c.g, c.b),
          opacity: 0.36,
        });
      }
    }

    // 2. Ink / Pen Strokes
    const pageStrokes = annotations.strokes.filter((s) => s.page === pageNum);
    for (const stroke of pageStrokes) {
      if (!stroke.points || stroke.points.length === 0) continue;
      const c = hexToRgb01(stroke.color);
      const thickness = Math.max(0.75, stroke.widthRatio * displayDim);
      const pts = stroke.points.map((pt) =>
        visualNormToMediaPoint(pt.x, pt.y, mediaW, mediaH, totalRot)
      );
      if (pts.length === 1) {
        page.drawCircle({
          x: pts[0].x,
          y: pts[0].y,
          size: Math.max(0.8, thickness / 2),
          color: rgb(c.r, c.g, c.b),
          opacity: stroke.opacity ?? 1,
        });
      } else {
        for (let i = 1; i < pts.length; i += 1) {
          page.drawLine({
            start: pts[i - 1],
            end: pts[i],
            thickness,
            color: rgb(c.r, c.g, c.b),
            opacity: stroke.opacity ?? 1,
          });
        }
      }
    }

    // 3. Text Boxes (vector Helvetica for pure ASCII, HiDPI PNG embed for Persian/Arabic/Unicode!)
    const pageTextNotes = annotations.textNotes.filter((t) => t.page === pageNum && t.text.trim());
    for (const note of pageTextNotes) {
      const c = hexToRgb01(note.color);
      const originPt = visualNormToMediaPoint(note.x, note.y, mediaW, mediaH, totalRot);
      const needsUnicode = containsNonWinAnsi(note.text);

      if (needsUnicode) {
        const rendered = textPngRenderer(note.text, {
          color: note.color,
          fontSize: note.fontSize,
          dir: note.dir,
        });
        if (rendered) {
          const img = await pdfDoc.embedPng(rendered.pngBytes);
          const scaleFactor = 0.75; // 96dpi px -> 72dpi pt
          const wPt = rendered.widthPt * scaleFactor;
          const hPt = rendered.heightPt * scaleFactor;
          const drawOrigin = visualNormToMediaPoint(
            note.x,
            note.y + hPt / (totalRot === 90 || totalRot === 270 ? mediaW : mediaH),
            mediaW,
            mediaH,
            totalRot
          );
          page.drawImage(img, {
            x: drawOrigin.x,
            y: drawOrigin.y,
            width: wPt,
            height: hPt,
            rotate: degrees(totalRot),
          });
          continue;
        }
      }

      const safeAscii = note.text.replace(/[^\x20-\x7E\r\n]/g, '?');
      const fSize = Math.max(8, Math.min(40, note.fontSize || 13));
      const drawAt = visualNormToMediaPoint(
        note.x,
        note.y + (fSize * 1.1) / (totalRot === 90 || totalRot === 270 ? mediaW : mediaH),
        mediaW,
        mediaH,
        totalRot
      );
      page.drawText(safeAscii || originPt.x.toFixed(0), {
        x: drawAt.x,
        y: drawAt.y,
        size: fSize,
        font: helvetica,
        color: rgb(c.r, c.g, c.b),
        rotate: degrees(totalRot),
      });
    }

    // 4. Sticky Comment Notes (badge pin + legible comment label)
    const pageStickies = annotations.stickyNotes.filter((n) => n.page === pageNum && n.text.trim());
    for (const sticky of pageStickies) {
      const c = hexToRgb01(sticky.color || '#F59E0B');
      const pinPt = visualNormToMediaPoint(sticky.x, sticky.y, mediaW, mediaH, totalRot);
      page.drawRectangle({
        x: pinPt.x - 6,
        y: pinPt.y - 6,
        width: 12,
        height: 12,
        color: rgb(c.r, c.g, c.b),
        borderColor: rgb(0.1, 0.1, 0.15),
        borderWidth: 0.75,
      });

      const rendered = textPngRenderer(sticky.text, {
        color: '#1E293B',
        fontSize: 11,
        dir: 'auto',
        badgeBg: '#FEF3C7',
      });
      if (rendered) {
        const img = await pdfDoc.embedPng(rendered.pngBytes);
        const wPt = rendered.widthPt * 0.72;
        const hPt = rendered.heightPt * 0.72;
        page.drawImage(img, {
          x: Math.min(Math.max(4, pinPt.x + 8), Math.max(4, mediaW - wPt - 4)),
          y: Math.min(Math.max(4, pinPt.y - hPt), Math.max(4, mediaH - hPt - 4)),
          width: wPt,
          height: hPt,
          rotate: degrees(totalRot),
        });
      }
    }
  }

  return pdfDoc.save();
}
