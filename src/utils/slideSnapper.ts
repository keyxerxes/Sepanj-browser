import type {
  CapturedSlideItem,
  SlideCropRect,
  SlidePdfCompressionMode,
  SlidePdfCompressionOptions,
} from '../types/browser';

const SIG_W = 48;
const SIG_H = 27;
const LUMA_PIXEL_DELTA_THRESHOLD = 16;

export const DEFAULT_SLIDE_PDF_COMPRESSION: SlidePdfCompressionOptions = {
  mode: 'auto',
  dedupeSimilar: true,
};

export interface AdaptiveSlidePdfProfile {
  mode: SlidePdfCompressionMode;
  maxWidth: number;
  jpegQuality: number;
  sharpenAmount: number;
  dedupeThreshold: number;
  reencode: boolean;
}

export interface SlidePdfOptimizationResult {
  slides: CapturedSlideItem[];
  originalBytes: number;
  optimizedBytes: number;
  removedDuplicatesCount: number;
}

export function normalizeSlideCropRect(crop: SlideCropRect | null): SlideCropRect {
  if (!crop) return { x: 0, y: 0, w: 1, h: 1 };
  const x = Math.max(0, Math.min(0.95, Number(crop.x) || 0));
  const y = Math.max(0, Math.min(0.95, Number(crop.y) || 0));
  const w = Math.max(0.05, Math.min(1 - x, Number(crop.w) || 1));
  const h = Math.max(0.05, Math.min(1 - y, Number(crop.h) || 1));
  return { x, y, w, h };
}

/**
 * Compute percentage (0..100) of sampled grid cells whose grayscale luminance
 * shifted by at least LUMA_PIXEL_DELTA_THRESHOLD compared to the previous signature.
 */
export function computeSignatureDiffPercent(
  prevSig: ArrayLike<number> | null | undefined,
  nextSig: ArrayLike<number> | null | undefined
): number {
  if (!prevSig || !nextSig || prevSig.length !== nextSig.length || nextSig.length === 0) {
    return 100;
  }
  let changed = 0;
  for (let i = 0; i < nextSig.length; i += 1) {
    if (Math.abs(nextSig[i] - prevSig[i]) >= LUMA_PIXEL_DELTA_THRESHOLD) {
      changed += 1;
    }
  }
  return Math.round((changed / nextSig.length) * 1000) / 10;
}

export function extractLumaSignatureFromCanvas(canvas: HTMLCanvasElement): Uint8Array {
  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = SIG_W;
  sampleCanvas.height = SIG_H;
  const sCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
  const sig = new Uint8Array(SIG_W * SIG_H);
  if (!sCtx || canvas.width <= 0 || canvas.height <= 0) return sig;

  sCtx.drawImage(canvas, 0, 0, SIG_W, SIG_H);
  const data = sCtx.getImageData(0, 0, SIG_W, SIG_H).data;
  for (let i = 0; i < sig.length; i += 1) {
    const p = i * 4;
    sig[i] = Math.round(data[p] * 0.299 + data[p + 1] * 0.587 + data[p + 2] * 0.114);
  }
  return sig;
}

export function estimateDataUrlBytes(dataUrl: string): number {
  const raw = String(dataUrl || '');
  const commaIdx = raw.indexOf(',');
  if (commaIdx === -1) return raw.length;
  const header = raw.slice(0, commaIdx);
  const body = raw.slice(commaIdx + 1);
  if (/;base64$/i.test(header)) {
    const padding = body.endsWith('==') ? 2 : body.endsWith('=') ? 1 : 0;
    return Math.max(0, Math.floor((body.length * 3) / 4) - padding);
  }
  try {
    return decodeURIComponent(body).length;
  } catch {
    return body.length;
  }
}

export function encodeCanvasEfficiently(canvas: HTMLCanvasElement): string {
  try {
    const webpUrl = canvas.toDataURL('image/webp', 0.9);
    if (webpUrl.startsWith('data:image/webp')) {
      return webpUrl;
    }
  } catch {
    // fallback below
  }
  return canvas.toDataURL('image/png');
}

export interface SlideCropCaptureResult {
  dataUrl: string;
  width: number;
  height: number;
  signature: Uint8Array;
  diffPercent: number;
}

export function cropCanvasAndComputeDiff(
  sourceCanvas: HTMLCanvasElement,
  crop: SlideCropRect | null,
  prevSignature: Uint8Array | null
): SlideCropCaptureResult | null {
  if (sourceCanvas.width <= 0 || sourceCanvas.height <= 0) return null;
  const norm = normalizeSlideCropRect(crop);

  const sx = Math.max(0, Math.round(norm.x * sourceCanvas.width));
  const sy = Math.max(0, Math.round(norm.y * sourceCanvas.height));
  const sw = Math.max(16, Math.min(sourceCanvas.width - sx, Math.round(norm.w * sourceCanvas.width)));
  const sh = Math.max(16, Math.min(sourceCanvas.height - sy, Math.round(norm.h * sourceCanvas.height)));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = sw;
  outCanvas.height = sh;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return null;

  outCtx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
  const signature = extractLumaSignatureFromCanvas(outCanvas);
  const diffPercent = computeSignatureDiffPercent(prevSignature, signature);
  const dataUrl = encodeCanvasEfficiently(outCanvas);

  return {
    dataUrl,
    width: sw,
    height: sh,
    signature,
    diffPercent,
  };
}

/**
 * Computes adaptive resolution, JPEG quality, subtle text-clarity sharpening,
 * and near-duplicate pruning threshold based on slide deck length and chosen preset.
 */
export function resolveAdaptiveSlidePdfProfile(
  slideCount: number,
  mode: SlidePdfCompressionMode = 'auto'
): AdaptiveSlidePdfProfile {
  const count = Math.max(1, slideCount);
  if (mode === 'original') {
    return {
      mode: 'original',
      maxWidth: 1920,
      jpegQuality: 0.94,
      sharpenAmount: 0,
      dedupeThreshold: 1.5,
      reencode: false,
    };
  }
  if (mode === 'compact') {
    return {
      mode: 'compact',
      maxWidth: count > 80 ? 1120 : 1240,
      jpegQuality: count > 80 ? 0.64 : 0.68,
      sharpenAmount: 0.36,
      dedupeThreshold: 3.0,
      reencode: true,
    };
  }

  // 'auto' (Smart Auto-Compression): tightens gently as class duration & slide count climb
  if (count <= 20) {
    return {
      mode: 'auto',
      maxWidth: 1560,
      jpegQuality: 0.84,
      sharpenAmount: 0.22,
      dedupeThreshold: 2.0,
      reencode: true,
    };
  }
  if (count <= 55) {
    return {
      mode: 'auto',
      maxWidth: 1440,
      jpegQuality: 0.8,
      sharpenAmount: 0.26,
      dedupeThreshold: 2.2,
      reencode: true,
    };
  }
  if (count <= 100) {
    return {
      mode: 'auto',
      maxWidth: 1320,
      jpegQuality: 0.76,
      sharpenAmount: 0.3,
      dedupeThreshold: 2.5,
      reencode: true,
    };
  }
  return {
    mode: 'auto',
    maxWidth: 1220,
    jpegQuality: 0.72,
    sharpenAmount: 0.34,
    dedupeThreshold: 2.8,
    reencode: true,
  };
}

/**
 * Collapses consecutive near-identical auto-captured frames while keeping the LATEST
 * snapshot in each cluster (preserving incremental teacher whiteboard annotations).
 * Manual snapshots (slide.manual === true) are never dropped.
 */
export function pruneRedundantSlides(
  slides: CapturedSlideItem[],
  dedupeThreshold: number
): { kept: CapturedSlideItem[]; removedCount: number } {
  if (slides.length <= 1 || dedupeThreshold <= 0) {
    return { kept: [...slides], removedCount: 0 };
  }

  const kept: CapturedSlideItem[] = [];
  let pending = slides[0];

  for (let i = 1; i < slides.length; i += 1) {
    const next = slides[i];
    const sigDiff =
      pending.signature && next.signature
        ? computeSignatureDiffPercent(pending.signature, next.signature)
        : next.diffPercent;

    const isNearDuplicate = sigDiff <= dedupeThreshold;
    if (isNearDuplicate && !next.manual) {
      if (!pending.manual) {
        // Keep the later frame so progressive whiteboard writing is preserved
        pending = next;
      }
      // If pending was manually captured, preserve pending and drop redundant auto duplicate
      continue;
    }

    kept.push(pending);
    pending = next;
  }

  kept.push(pending);
  return {
    kept,
    removedCount: Math.max(0, slides.length - kept.length),
  };
}

export function estimateCompressedSlidesPdfBytes(
  slides: CapturedSlideItem[],
  options: SlidePdfCompressionOptions
): {
  rawBytes: number;
  estimatedPdfBytes: number;
  rawSlideCount: number;
  estimatedSlideCount: number;
  savingsPercent: number;
} {
  if (slides.length === 0) {
    return {
      rawBytes: 0,
      estimatedPdfBytes: 0,
      rawSlideCount: 0,
      estimatedSlideCount: 0,
      savingsPercent: 0,
    };
  }

  const rawBytes = slides.reduce((sum, s) => sum + estimateDataUrlBytes(s.dataUrl), 0);
  const initialProfile = resolveAdaptiveSlidePdfProfile(slides.length, options.mode);
  const effectiveSlides = options.dedupeSimilar
    ? pruneRedundantSlides(slides, initialProfile.dedupeThreshold).kept
    : slides;
  const profile = resolveAdaptiveSlidePdfProfile(effectiveSlides.length, options.mode);

  if (!profile.reencode) {
    // Original mode: if raw images are PNG/WebP, Chromium PDF embeds Flate rasters + wrapper
    const keptBytes = effectiveSlides.reduce((sum, s) => {
      const bytes = estimateDataUrlBytes(s.dataUrl);
      const isPngOrWebp = /^data:image\/(png|webp)/i.test(s.dataUrl);
      return sum + (isPngOrWebp ? Math.round(bytes * 1.15) : bytes);
    }, 0);
    const est = keptBytes + effectiveSlides.length * 4096 + 65_536;
    const savings = rawBytes > 0 ? Math.max(0, Math.round((1 - est / rawBytes) * 100)) : 0;
    return {
      rawBytes,
      estimatedPdfBytes: est,
      rawSlideCount: slides.length,
      estimatedSlideCount: effectiveSlides.length,
      savingsPercent: savings,
    };
  }

  // Empirical JPEG bytes-per-pixel factor for lecture slides/whiteboards
  const bppFactor =
    profile.jpegQuality <= 0.66
      ? 0.052
      : profile.jpegQuality <= 0.74
        ? 0.068
        : profile.jpegQuality <= 0.8
          ? 0.084
          : 0.105;

  let estImageBytes = 0;
  for (const slide of effectiveSlides) {
    const srcW = Math.max(320, slide.width || 1280);
    const srcH = Math.max(200, slide.height || 720);
    const scale = srcW > profile.maxWidth ? profile.maxWidth / srcW : 1;
    const targetW = Math.round(srcW * scale);
    const targetH = Math.round(srcH * scale);
    const approxJpeg = Math.max(28_000, Math.round(targetW * targetH * bppFactor));
    const currentBytes = estimateDataUrlBytes(slide.dataUrl);
    const isAlreadyJpeg = /^data:image\/jpe?g/i.test(slide.dataUrl);
    estImageBytes += isAlreadyJpeg ? Math.min(currentBytes, approxJpeg) : approxJpeg;
  }

  const estimatedPdfBytes = estImageBytes + effectiveSlides.length * 3072 + 65_536;
  const savingsPercent =
    rawBytes > 0 ? Math.max(0, Math.min(98, Math.round((1 - estimatedPdfBytes / rawBytes) * 100))) : 0;

  return {
    rawBytes,
    estimatedPdfBytes,
    rawSlideCount: slides.length,
    estimatedSlideCount: effectiveSlides.length,
    savingsPercent,
  };
}

/**
 * Lightweight edge-aware luminance sharpening (ignores flat areas below threshold
 * so solid backgrounds stay completely noise-free and compress tightly in JPEG).
 */
export function applyLuminanceSharpenToCanvas(
  canvas: HTMLCanvasElement,
  amount = 0.28,
  edgeThreshold = 8
): void {
  if (amount <= 0 || canvas.width < 3 || canvas.height < 3) return;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const copy = new Uint8ClampedArray(data);

  for (let y = 1; y < h - 1; y += 1) {
    const row = y * w;
    for (let x = 1; x < w - 1; x += 1) {
      const idx = (row + x) * 4;
      const top = idx - w * 4;
      const bottom = idx + w * 4;
      const left = idx - 4;
      const right = idx + 4;

      // Fast 4-neighbor Laplacian on luminance channel only
      const cL = copy[idx] * 0.299 + copy[idx + 1] * 0.587 + copy[idx + 2] * 0.114;
      const avgL =
        (copy[top] * 0.299 +
          copy[top + 1] * 0.587 +
          copy[top + 2] * 0.114 +
          copy[bottom] * 0.299 +
          copy[bottom + 1] * 0.587 +
          copy[bottom + 2] * 0.114 +
          copy[left] * 0.299 +
          copy[left + 1] * 0.587 +
          copy[left + 2] * 0.114 +
          copy[right] * 0.299 +
          copy[right + 1] * 0.587 +
          copy[right + 2] * 0.114) *
        0.25;

      const deltaL = cL - avgL;
      if (Math.abs(deltaL) < edgeThreshold) continue;

      const boost = Math.max(-42, Math.min(42, deltaL * amount));
      data[idx] = Math.max(0, Math.min(255, Math.round(copy[idx] + boost)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(copy[idx + 1] + boost)));
      data[idx + 2] = Math.max(0, Math.min(255, Math.round(copy[idx + 2] + boost)));
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function optimizeSlidesForPdf(
  slides: CapturedSlideItem[],
  options: SlidePdfCompressionOptions = DEFAULT_SLIDE_PDF_COMPRESSION,
  onProgress?: (done: number, total: number) => void
): Promise<SlidePdfOptimizationResult> {
  const originalBytes = slides.reduce((sum, s) => sum + estimateDataUrlBytes(s.dataUrl), 0);
  if (slides.length === 0) {
    return { slides: [], originalBytes: 0, optimizedBytes: 0, removedDuplicatesCount: 0 };
  }

  const initialProfile = resolveAdaptiveSlidePdfProfile(slides.length, options.mode);
  const { kept, removedCount } = options.dedupeSimilar
    ? pruneRedundantSlides(slides, initialProfile.dedupeThreshold)
    : { kept: [...slides], removedCount: 0 };

  const profile = resolveAdaptiveSlidePdfProfile(kept.length, options.mode);
  if (!profile.reencode) {
    const keptBytes = kept.reduce((sum, s) => sum + estimateDataUrlBytes(s.dataUrl), 0);
    onProgress?.(kept.length, kept.length);
    return {
      slides: kept,
      originalBytes,
      optimizedBytes: keptBytes,
      removedDuplicatesCount: removedCount,
    };
  }

  const outSlides: CapturedSlideItem[] = [];
  const canvas = document.createElement('canvas');

  for (let i = 0; i < kept.length; i += 1) {
    const slide = kept[i];
    const img = await loadImageElement(slide.dataUrl);
    if (!img || img.naturalWidth <= 0 || img.naturalHeight <= 0) {
      outSlides.push(slide);
      onProgress?.(i + 1, kept.length);
      continue;
    }

    const srcW = img.naturalWidth;
    const srcH = img.naturalHeight;
    const scale = srcW > profile.maxWidth ? profile.maxWidth / srcW : 1;
    const dstW = Math.max(16, Math.round(srcW * scale));
    const dstH = Math.max(16, Math.round(srcH * scale));

    canvas.width = dstW;
    canvas.height = dstH;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      outSlides.push(slide);
      onProgress?.(i + 1, kept.length);
      continue;
    }

    // White backdrop guarantees clean opaque JPEG stream without black alpha artifacts
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, dstW, dstH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, dstW, dstH);

    if (profile.sharpenAmount > 0) {
      applyLuminanceSharpenToCanvas(canvas, profile.sharpenAmount, 8);
    }

    const jpegDataUrl = canvas.toDataURL('image/jpeg', profile.jpegQuality);
    const prevBytes = estimateDataUrlBytes(slide.dataUrl);
    const nextBytes = estimateDataUrlBytes(jpegDataUrl);
    const isAlreadyJpeg = /^data:image\/jpe?g/i.test(slide.dataUrl);

    // Use the optimized JPEG (always preferred over PNG/WebP for Skia PDF DCTDecode passthrough;
    // if input was already a smaller JPEG at valid width, keep whichever is smaller)
    const finalUrl = isAlreadyJpeg && prevBytes <= nextBytes && scale === 1 ? slide.dataUrl : jpegDataUrl;

    outSlides.push({
      ...slide,
      dataUrl: finalUrl,
      width: dstW,
      height: dstH,
    });

    onProgress?.(i + 1, kept.length);
    if ((i + 1) % 4 === 0) {
      await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
    }
  }

  const optimizedBytes = outSlides.reduce((sum, s) => sum + estimateDataUrlBytes(s.dataUrl), 0);
  return {
    slides: outSlides,
    originalBytes,
    optimizedBytes,
    removedDuplicatesCount: removedCount,
  };
}
