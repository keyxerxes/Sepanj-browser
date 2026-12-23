import type { SlideCropRect } from '../types/browser';

const SIG_W = 48;
const SIG_H = 27;
const LUMA_PIXEL_DELTA_THRESHOLD = 16;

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
  prevSig: Uint8Array | null,
  nextSig: Uint8Array
): number {
  if (!prevSig || prevSig.length !== nextSig.length || nextSig.length === 0) {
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
  const dataUrl = outCanvas.toDataURL('image/png');

  return {
    dataUrl,
    width: sw,
    height: sh,
    signature,
    diffPercent,
  };
}
