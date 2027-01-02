/**
 * Sepanj Browser — Zero-Permission Viewport Screenshot & Screen Recorder
 *
 * Captures & records ONLY what is displayed inside the browser viewport without
 * calling navigator.mediaDevices.getDisplayMedia(), without OS picker popups,
 * and without asking or notifying websites (unblockable by Permissions-Policy or site JS).
 */

import type { BrowserLanguage } from '../types/browser';
import { getBrowserLanguage, translateExtraLanguagePhrase } from '../i18n';

export interface ElectronViewportPane {
  x: number;
  y: number;
  width: number;
  height: number;
  mime: string;
  bytes: Uint8Array;
}

export interface ElectronViewportFrame {
  kind: 'single' | 'composite';
  width: number;
  height: number;
  mime?: string;
  bytes?: Uint8Array;
  base?: {
    mime: string;
    bytes: Uint8Array;
  } | null;
  panes?: ElectronViewportPane[];
}

export type DesktopCaptureKind = 'screen' | 'window';

export interface DesktopCaptureSource {
  id: string;
  name: string;
  kind: DesktopCaptureKind;
  displayId?: string;
  thumbnail?: string;
  appIcon?: string;
  isSelf?: boolean;
}

export interface CaptureBridge {
  isElectron?: boolean;
  captureViewportFrame?: (options: {
    tabId?: string;
    format?: 'png' | 'jpeg';
    maxWidth?: number;
    fullWindow?: boolean;
    preferTabWebContents?: boolean;
  }) => Promise<ElectronViewportFrame | null>;
  getDesktopSources?: (options?: {
    types?: DesktopCaptureKind[];
    thumbnailWidth?: number;
    thumbnailHeight?: number;
    fetchWindowIcons?: boolean;
  }) => Promise<DesktopCaptureSource[]>;
  captureDesktopFrame?: (options: {
    sourceId: string;
    format?: 'png' | 'jpeg';
    maxWidth?: number;
  }) => Promise<ElectronViewportFrame | null>;
  minimizeWindow?: () => Promise<boolean>;
}

export type RecordingStatus = 'recording' | 'paused';
export type RecordingMode = 'viewport' | 'desktop';

export interface ViewportRecorderController {
  mode: RecordingMode;
  sourceName?: string;
  pause: () => void;
  resume: () => void;
  stopAndSave: () => void;
  cancel: () => void;
  getStatus: () => RecordingStatus;
  captureSnapshotDataUrl?: () => Promise<string | null>;
}

export function isValidDesktopSourceId(sourceId: unknown): sourceId is string {
  return typeof sourceId === 'string' && /^(screen|window):[a-zA-Z0-9:_-]{1,64}$/.test(sourceId);
}

export function normalizeDesktopCaptureSource(raw: unknown): DesktopCaptureSource | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<DesktopCaptureSource>;
  if (!isValidDesktopSourceId(candidate.id)) return null;
  const kind: DesktopCaptureKind =
    candidate.kind === 'screen' || candidate.id.startsWith('screen:') ? 'screen' : 'window';
  const rawName = typeof candidate.name === 'string' ? candidate.name.trim() : '';
  return {
    id: candidate.id,
    name: rawName || (kind === 'screen' ? 'Screen' : 'Window'),
    kind,
    displayId: typeof candidate.displayId === 'string' ? candidate.displayId : '',
    thumbnail: typeof candidate.thumbnail === 'string' ? candidate.thumbnail : '',
    appIcon: typeof candidate.appIcon === 'string' ? candidate.appIcon : '',
    isSelf: Boolean(candidate.isSelf),
  };
}

export function partitionDesktopCaptureSources(sources: unknown[]): {
  screens: DesktopCaptureSource[];
  windows: DesktopCaptureSource[];
} {
  const screens: DesktopCaptureSource[] = [];
  const windows: DesktopCaptureSource[] = [];
  const seen = new Set<string>();

  for (const item of sources) {
    const normalized = normalizeDesktopCaptureSource(item);
    if (!normalized || seen.has(normalized.id)) continue;
    seen.add(normalized.id);
    if (normalized.kind === 'screen') {
      screens.push(normalized);
    } else {
      windows.push(normalized);
    }
  }

  windows.sort((a, b) => Number(Boolean(a.isSelf)) - Number(Boolean(b.isSelf)));
  return { screens, windows };
}

export function buildDesktopCaptureConstraints(
  sourceId: string,
  includeSystemAudio = false
): MediaStreamConstraints {
  return {
    audio: includeSystemAudio
      ? ({
          mandatory: {
            chromeMediaSource: 'desktop',
          },
        } as unknown as MediaTrackConstraints)
      : false,
    video: {
      mandatory: {
        chromeMediaSource: 'desktop',
        chromeMediaSourceId: sourceId,
        maxWidth: 1920,
        maxHeight: 1080,
        maxFrameRate: 30,
      },
    } as unknown as MediaTrackConstraints,
  };
}

function toUint8Array(bytes: Uint8Array | ArrayBuffer | number[]): Uint8Array {
  if (bytes instanceof Uint8Array) return bytes;
  if (bytes instanceof ArrayBuffer) return new Uint8Array(bytes);
  return new Uint8Array(bytes);
}

async function decodeBytesToBitmap(bytes: Uint8Array | ArrayBuffer | number[], mime: string): Promise<ImageBitmap> {
  const arr = toUint8Array(bytes);
  const copy = new Uint8Array(arr.byteLength);
  copy.set(arr);
  const blob = new Blob([copy.buffer], { type: mime || 'image/jpeg' });
  return createImageBitmap(blob);
}

function makeEvenDimension(val: number, min = 320, max = 1920): number {
  const clamped = Math.max(min, Math.min(max, Math.round(val)));
  return clamped % 2 === 0 ? clamped : clamped - 1;
}

function drawBitmapContain(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number
) {
  if (srcW === dstW && srcH === dstH) {
    ctx.drawImage(source, 0, 0, dstW, dstH);
    return;
  }
  ctx.fillStyle = '#0F1218';
  ctx.fillRect(0, 0, dstW, dstH);
  const scale = Math.min(dstW / Math.max(1, srcW), dstH / Math.max(1, srcH));
  const drawW = Math.round(srcW * scale);
  const drawH = Math.round(srcH * scale);
  const dx = Math.round((dstW - drawW) / 2);
  const dy = Math.round((dstH - drawH) / 2);
  ctx.drawImage(source, dx, dy, drawW, drawH);
}

async function drawElectronFrameToCanvas(
  frame: ElectronViewportFrame,
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  lockDimensions: boolean
): Promise<boolean> {
  if (frame.kind === 'single' && frame.bytes) {
    const bmp = await decodeBytesToBitmap(frame.bytes, frame.mime || 'image/png');
    try {
      if (!lockDimensions || canvas.width === 0 || canvas.height === 0) {
        canvas.width = lockDimensions
          ? makeEvenDimension(bmp.width, 320, 1600)
          : Math.max(1, bmp.width);
        canvas.height = lockDimensions
          ? makeEvenDimension(bmp.height, 240, 1000)
          : Math.max(1, bmp.height);
      }
      drawBitmapContain(ctx, bmp, bmp.width, bmp.height, canvas.width, canvas.height);
      return true;
    } finally {
      bmp.close();
    }
  }

  if (frame.kind === 'composite') {
    const targetW = lockDimensions
      ? makeEvenDimension(frame.width || 1280, 320, 1600)
      : Math.max(1, frame.width || 1280);
    const targetH = lockDimensions
      ? makeEvenDimension(frame.height || 720, 240, 1000)
      : Math.max(1, frame.height || 720);

    if (!lockDimensions || canvas.width === 0 || canvas.height === 0) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = Math.max(1, frame.width || targetW);
    tempCanvas.height = Math.max(1, frame.height || targetH);
    const tempCtx = tempCanvas.getContext('2d');
    if (!tempCtx) return false;

    tempCtx.fillStyle = '#0F1218';
    tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);

    const baseBmp = frame.base?.bytes
      ? await decodeBytesToBitmap(frame.base.bytes, frame.base.mime || 'image/jpeg').catch(() => null)
      : null;

    const paneBmps = await Promise.all(
      (frame.panes || []).map(async (pane) => ({
        pane,
        bmp: await decodeBytesToBitmap(pane.bytes, pane.mime || 'image/jpeg').catch(() => null),
      }))
    );

    try {
      if (baseBmp) {
        tempCtx.drawImage(baseBmp, 0, 0, tempCanvas.width, tempCanvas.height);
      }
      for (const item of paneBmps) {
        if (item.bmp) {
          tempCtx.drawImage(
            item.bmp,
            item.pane.x,
            item.pane.y,
            item.pane.width,
            item.pane.height
          );
        }
      }
      drawBitmapContain(ctx, tempCanvas, tempCanvas.width, tempCanvas.height, canvas.width, canvas.height);
      return true;
    } finally {
      baseBmp?.close();
      for (const item of paneBmps) item.bmp?.close();
    }
  }

  return false;
}

function collectSafeCssText(doc: Document): string {
  const chunks: string[] = [];
  for (const sheet of Array.from(doc.styleSheets)) {
    try {
      const rules = sheet.cssRules;
      if (!rules) continue;
      for (let i = 0; i < rules.length; i += 1) {
        const text = rules[i].cssText;
        // Skip external @import or cross-origin font/image url(...) rules that might taint canvas
        if (
          text &&
          !/@import/i.test(text) &&
          !/url\(\s*['"]?https?:/i.test(text)
        ) {
          chunks.push(text);
        }
      }
    } catch {
      // Cross-origin stylesheet: skip safely
    }
  }
  return chunks.join('\n');
}

function isSameOriginOrInlineUrl(rawUrl: string | null, baseOrigin: string): boolean {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  if (
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('#')
  ) {
    return true;
  }
  try {
    const parsed = new URL(trimmed, baseOrigin);
    return parsed.origin === baseOrigin;
  } catch {
    return false;
  }
}

function cloneUntaintedSubtree(rootEl: HTMLElement, doc: Document): HTMLElement {
  const clone = rootEl.cloneNode(true) as HTMLElement;
  const baseOrigin = doc.defaultView?.location?.origin || window.location.origin;

  // Sync form values into attributes so serialized HTML matches live UI
  const origInputs = rootEl.querySelectorAll('input, textarea, select');
  const cloneInputs = clone.querySelectorAll('input, textarea, select');
  origInputs.forEach((origNode, idx) => {
    const targetNode = cloneInputs[idx];
    if (!targetNode) return;
    if (origNode instanceof HTMLInputElement && targetNode instanceof HTMLInputElement) {
      if (origNode.type === 'checkbox' || origNode.type === 'radio') {
        if (origNode.checked) targetNode.setAttribute('checked', 'checked');
        else targetNode.removeAttribute('checked');
      } else {
        targetNode.setAttribute('value', origNode.value);
      }
    } else if (origNode instanceof HTMLTextAreaElement && targetNode instanceof HTMLTextAreaElement) {
      targetNode.textContent = origNode.value;
    }
  });

  // Remove scripts & iframes inside clone; strip external image/bg urls that could taint canvas
  clone.querySelectorAll('script, iframe, video, canvas').forEach((node) => {
    if (node.tagName === 'SCRIPT') {
      node.remove();
    } else if (node.tagName === 'VIDEO' || node.tagName === 'CANVAS') {
      // Clear inner content; live <video>/<canvas> frames are composited directly on top
      node.innerHTML = '';
    } else if (node.tagName === 'IFRAME') {
      const placeholder = doc.createElement('div');
      placeholder.setAttribute(
        'style',
        'width:100%;height:100%;background:#0f172a0d;display:flex;align-items:center;justify-content:center;'
      );
      node.replaceWith(placeholder);
    }
  });

  clone.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src');
    if (src && !isSameOriginOrInlineUrl(src, baseOrigin)) {
      img.removeAttribute('src');
      img.style.backgroundColor = 'rgba(148,163,184,0.18)';
    }
    img.removeAttribute('srcset');
  });

  clone.querySelectorAll<HTMLElement>('[style]').forEach((el) => {
    const inlineBg = el.style.backgroundImage;
    if (inlineBg && /url\(\s*['"]?https?:/i.test(inlineBg)) {
      // Only allow same-origin background URLs
      const match = inlineBg.match(/url\(\s*['"]?(https?:[^'")]+)['"]?\s*\)/i);
      if (match && !isSameOriginOrInlineUrl(match[1], baseOrigin)) {
        el.style.backgroundImage = 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)';
      }
    }
  });

  return clone;
}

function drawLiveMediaOverlays(
  containerEl: HTMLElement,
  containerRect: DOMRect,
  ctx: CanvasRenderingContext2D,
  scaleX: number,
  scaleY: number
) {
  const mediaEls = containerEl.querySelectorAll<HTMLVideoElement | HTMLCanvasElement>('video, canvas');
  mediaEls.forEach((media) => {
    const r = media.getBoundingClientRect();
    if (r.width <= 1 || r.height <= 1) return;
    const dx = (r.left - containerRect.left) * scaleX;
    const dy = (r.top - containerRect.top) * scaleY;
    const dw = r.width * scaleX;
    const dh = r.height * scaleY;
    try {
      if (media instanceof HTMLVideoElement) {
        if (media.readyState >= 2 && media.videoWidth > 0) {
          ctx.drawImage(media, dx, dy, dw, dh);
        }
      } else if (media instanceof HTMLCanvasElement) {
        if (media.width > 0 && media.height > 0) {
          ctx.drawImage(media, dx, dy, dw, dh);
        }
      }
    } catch {
      // Ignore tainted sub-media safely
    }
  });
}

async function renderSvgForeignObject(
  rootEl: HTMLElement,
  doc: Document,
  width: number,
  height: number,
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D
): Promise<boolean> {
  const cssText = collectSafeCssText(doc);
  const cloned = cloneUntaintedSubtree(rootEl, doc);
  cloned.style.margin = '0';
  cloned.style.width = `${width}px`;
  cloned.style.height = `${height}px`;

  const xhtmlWrapper = doc.createElement('div');
  xhtmlWrapper.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
  xhtmlWrapper.style.width = `${width}px`;
  xhtmlWrapper.style.height = `${height}px`;
  xhtmlWrapper.style.overflow = 'hidden';
  if (doc.documentElement.classList.contains('dark')) {
    xhtmlWrapper.classList.add('dark');
  }
  const styleTag = doc.createElement('style');
  styleTag.textContent = cssText;
  xhtmlWrapper.appendChild(styleTag);
  xhtmlWrapper.appendChild(cloned);

  const serialized = new XMLSerializer().serializeToString(xhtmlWrapper);
  const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><foreignObject width="100%" height="100%">${serialized}</foreignObject></svg>`;
  const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;

  return new Promise<boolean>((resolve) => {
    let settled = false;
    const done = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(ok);
    };
    const timer = window.setTimeout(() => done(false), 3000);
    const img = new Image();
    img.onload = () => {
      try {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        done(true);
      } catch {
        done(false);
      }
    };
    img.onerror = () => done(false);
    img.src = svgUrl;
  });
}

function findVisibleSameOriginIframe(viewportEl: HTMLElement): HTMLIFrameElement | null {
  const iframes = Array.from(viewportEl.querySelectorAll('iframe'));
  for (const frame of iframes) {
    const rect = frame.getBoundingClientRect();
    if (rect.width < 40 || rect.height < 40) continue;
    // Skip hidden background tab stacks
    let node: HTMLElement | null = frame;
    let hidden = false;
    while (node && node !== viewportEl) {
      const style = window.getComputedStyle(node);
      if (style.visibility === 'hidden' || style.display === 'none') {
        hidden = true;
        break;
      }
      node = node.parentElement;
    }
    if (!hidden) return frame;
  }
  return null;
}

async function drawDomViewportToCanvas(
  viewportEl: HTMLElement,
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  lockDimensions: boolean
): Promise<boolean> {
  const rect = viewportEl.getBoundingClientRect();
  const srcW = Math.max(320, Math.round(rect.width));
  const srcH = Math.max(240, Math.round(rect.height));

  if (!lockDimensions || canvas.width === 0 || canvas.height === 0) {
    canvas.width = lockDimensions ? makeEvenDimension(srcW, 320, 1440) : srcW;
    canvas.height = lockDimensions ? makeEvenDimension(srcH, 240, 960) : srcH;
  }

  const scaleX = canvas.width / srcW;
  const scaleY = canvas.height / srcH;

  // Prefer live same-origin proxied iframe document when visible (web preview mode)
  const visibleIframe = findVisibleSameOriginIframe(viewportEl);
  if (visibleIframe) {
    try {
      const iframeDoc = visibleIframe.contentDocument;
      if (iframeDoc?.body) {
        const frameRect = visibleIframe.getBoundingClientRect();
        const fw = Math.max(320, Math.round(frameRect.width));
        const fh = Math.max(240, Math.round(frameRect.height));
        const ok = await renderSvgForeignObject(
          iframeDoc.documentElement,
          iframeDoc,
          fw,
          fh,
          canvas,
          ctx
        );
        drawLiveMediaOverlays(
          iframeDoc.body,
          new DOMRect(0, 0, fw, fh),
          ctx,
          canvas.width / fw,
          canvas.height / fh
        );
        if (ok) return true;
      }
    } catch {
      // Cross-origin direct iframe fallback
    }
  }

  // Render active React DOM viewport (internal pages, Split View, Media Lab, Store, etc.)
  const bg = window.getComputedStyle(viewportEl).backgroundColor || '#14171F';
  ctx.fillStyle = bg === 'rgba(0, 0, 0, 0)' ? '#14171F' : bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await renderSvgForeignObject(viewportEl, document, srcW, srcH, canvas, ctx);
  drawLiveMediaOverlays(viewportEl, rect, ctx, scaleX, scaleY);
  return true;
}

/**
 * Render a single viewport frame into an existing HTMLCanvasElement (useful for continuous low-GC recording loops).
 */
export async function renderViewportFrameToCanvas(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  options: {
    tabId?: string;
    bridge?: CaptureBridge | null;
    viewportEl?: HTMLElement | null;
    preferTabWebContents?: boolean;
    maxWidth?: number;
    lockDimensions?: boolean;
  }
): Promise<boolean> {
  const {
    tabId,
    bridge,
    viewportEl,
    preferTabWebContents = false,
    maxWidth = 1280,
    lockDimensions = true,
  } = options;

  try {
    if (bridge?.isElectron && bridge.captureViewportFrame) {
      const frame = await bridge.captureViewportFrame({
        tabId,
        format: 'jpeg',
        maxWidth,
        preferTabWebContents,
      });
      if (frame) {
        return await drawElectronFrameToCanvas(frame, canvas, ctx, lockDimensions);
      }
    }
    if (viewportEl) {
      return await drawDomViewportToCanvas(viewportEl, canvas, ctx, lockDimensions);
    }
  } catch {
    return false;
  }
  return false;
}

/**
 * Capture a viewport frame directly into a fresh HTMLCanvasElement without prompting sites.
 */
export async function captureViewportToCanvas(options: {
  tabId?: string;
  bridge?: CaptureBridge | null;
  viewportEl?: HTMLElement | null;
  preferTabWebContents?: boolean;
  maxWidth?: number;
}): Promise<HTMLCanvasElement | null> {
  const {
    tabId,
    bridge,
    viewportEl,
    preferTabWebContents = false,
    maxWidth = 0,
  } = options;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  if (bridge?.isElectron && bridge.captureViewportFrame) {
    const frame = await bridge.captureViewportFrame({
      tabId,
      format: 'png',
      maxWidth,
      preferTabWebContents,
    });
    if (frame) {
      const ok = await drawElectronFrameToCanvas(frame, canvas, ctx, false);
      if (ok) return canvas;
    }
  }

  if (viewportEl) {
    const ok = await drawDomViewportToCanvas(viewportEl, canvas, ctx, false);
    if (ok) return canvas;
  }

  return null;
}

/**
 * Capture an immediate PNG screenshot of whatever is currently displayed in the browser viewport
 * without prompting the site for any permission.
 */
export async function captureViewportScreenshotDataUrl(options: {
  tabId?: string;
  bridge?: CaptureBridge | null;
  viewportEl?: HTMLElement | null;
}): Promise<string | null> {
  const canvas = await captureViewportToCanvas(options);
  return canvas ? canvas.toDataURL('image/png') : null;
}

/**
 * Start a direct, zero-permission screen recording of the displayed browser viewport.
 */
export async function startViewportRecording(options: {
  tabIdRef: { current: string };
  bridge?: CaptureBridge | null;
  getViewportEl: () => HTMLElement | null;
  targetFps?: number;
  onStatusChange?: (status: RecordingStatus) => void;
  onSaved: (blob: Blob, filename: string) => void;
  onCancel?: () => void;
  onError: (message: string) => void;
  lang?: BrowserLanguage;
}): Promise<ViewportRecorderController | null> {
  const {
    tabIdRef,
    bridge,
    getViewportEl,
    targetFps = 18,
    onStatusChange,
    onSaved,
    onCancel,
    onError,
    lang,
  } = options;
  const activeLang = lang ?? getBrowserLanguage();
  const tr = (fa: string, en: string) => translateExtraLanguagePhrase(activeLang, fa, en);

  if (typeof MediaRecorder === 'undefined') {
    onError(
      tr(
        'مرورگر از MediaRecorder برای ضبط ویدیو پشتیبانی نمی‌کند.',
        'The browser does not support MediaRecorder for video capture.'
      )
    );
    return null;
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    onError(
      tr(
        'امکان ایجاد بوم ضبط ویدیو وجود ندارد.',
        'Unable to create a video recording canvas.'
      )
    );
    return null;
  }

  const captureOneFrame = async (): Promise<boolean> => {
    try {
      if (bridge?.isElectron && bridge.captureViewportFrame) {
        const frame = await bridge.captureViewportFrame({
          tabId: tabIdRef.current,
          format: 'jpeg',
          maxWidth: 1600,
        });
        if (frame) {
          return await drawElectronFrameToCanvas(frame, canvas, ctx, true);
        }
      }
      const viewportEl = getViewportEl();
      if (viewportEl) {
        return await drawDomViewportToCanvas(viewportEl, canvas, ctx, true);
      }
    } catch {
      return false;
    }
    return false;
  };

  // Capture initial frame BEFORE starting MediaRecorder so canvas dimensions are valid and locked
  const firstOk = await captureOneFrame();
  if (!firstOk || canvas.width === 0 || canvas.height === 0) {
    canvas.width = 1280;
    canvas.height = 720;
    ctx.fillStyle = '#0F1218';
    ctx.fillRect(0, 0, 1280, 720);
  }

  const stream = canvas.captureStream(targetFps);
  const mimeCandidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  const selectedMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m));

  let recorder: MediaRecorder;
  try {
    recorder = selectedMime
      ? new MediaRecorder(stream, {
          mimeType: selectedMime,
          videoBitsPerSecond: 3_500_000,
        })
      : new MediaRecorder(stream);
  } catch {
    onError(
      tr(
        'راه‌اندازی ضبط ویدیو با خطا مواجه شد.',
        'Failed to start video recording.'
      )
    );
    stream.getTracks().forEach((t) => t.stop());
    return null;
  }

  const chunks: BlobPart[] = [];
  let status: RecordingStatus = 'recording';
  let stopped = false;
  let discard = false;
  let loopTimer: number | null = null;
  const frameIntervalMs = Math.max(40, Math.round(1000 / targetFps));

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  recorder.onstop = () => {
    stopped = true;
    if (loopTimer !== null) {
      window.clearTimeout(loopTimer);
      loopTimer = null;
    }
    stream.getTracks().forEach((t) => t.stop());
    if (discard) {
      onCancel?.();
      return;
    }
    const outputBlob = new Blob(chunks, { type: selectedMime || 'video/webm' });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    onSaved(outputBlob, `sepanj-recording-${stamp}.webm`);
  };

  recorder.onerror = () => {
    if (!stopped) {
      discard = true;
      try {
        recorder.stop();
      } catch {}
    }
    onError(
      tr(
        'ضبط صفحه با خطای غیرمنتظره متوقف شد.',
        'Screen recording stopped due to an unexpected error.'
      )
    );
  };

  const scheduleNextFrame = () => {
    if (stopped) return;
    loopTimer = window.setTimeout(async () => {
      if (stopped) return;
      const start = performance.now();
      if (status === 'recording') {
        await captureOneFrame();
      }
      if (!stopped) {
        const elapsed = performance.now() - start;
        const delay = Math.max(8, frameIntervalMs - elapsed);
        loopTimer = window.setTimeout(scheduleNextFrameStep, delay);
      }
    }, 0);
  };

  const scheduleNextFrameStep = async () => {
    if (stopped) return;
    const start = performance.now();
    if (status === 'recording') {
      await captureOneFrame();
    }
    if (!stopped) {
      const elapsed = performance.now() - start;
      const delay = Math.max(8, frameIntervalMs - elapsed);
      loopTimer = window.setTimeout(scheduleNextFrameStep, delay);
    }
  };

  recorder.start(1000);
  onStatusChange?.('recording');
  scheduleNextFrame();

  return {
    mode: 'viewport',
    pause: () => {
      if (stopped || status === 'paused') return;
      status = 'paused';
      try {
        if (recorder.state === 'recording') recorder.pause();
      } catch {}
      onStatusChange?.('paused');
    },
    resume: () => {
      if (stopped || status === 'recording') return;
      status = 'recording';
      try {
        if (recorder.state === 'paused') recorder.resume();
      } catch {}
      onStatusChange?.('recording');
    },
    stopAndSave: () => {
      if (stopped) return;
      discard = false;
      stopped = true;
      try {
        if (recorder.state !== 'inactive') recorder.stop();
      } catch {}
    },
    cancel: () => {
      if (stopped) return;
      discard = true;
      stopped = true;
      try {
        if (recorder.state !== 'inactive') recorder.stop();
      } catch {
        stream.getTracks().forEach((t) => t.stop());
        onCancel?.();
      }
    },
    getStatus: () => status,
  };
}

/**
 * Record an external laptop display or desktop app window outside Sepanj Browser
 * without calling getDisplayMedia(), without OS share popups, and without notifying
 * target applications or websites inside browser tabs.
 */
export async function startDesktopRecording(options: {
  sourceId: string;
  sourceName?: string;
  includeSystemAudio?: boolean;
  bridge?: CaptureBridge | null;
  targetFps?: number;
  onStatusChange?: (status: RecordingStatus) => void;
  onSaved: (blob: Blob, filename: string, meta?: { audioIncluded: boolean; method: 'stream' | 'frames' }) => void;
  onCancel?: () => void;
  onError: (message: string) => void;
  lang?: BrowserLanguage;
}): Promise<ViewportRecorderController | null> {
  const {
    sourceId,
    sourceName = '',
    includeSystemAudio = false,
    bridge,
    targetFps = 20,
    onStatusChange,
    onSaved,
    onCancel,
    onError,
    lang,
  } = options;
  const activeLang = lang ?? getBrowserLanguage();
  const tr = (fa: string, en: string) => translateExtraLanguagePhrase(activeLang, fa, en);

  if (!isValidDesktopSourceId(sourceId)) {
    onError(tr('منبع ضبط انتخاب‌شده معتبر نیست.', 'Selected recording source is invalid.'));
    return null;
  }

  if (typeof MediaRecorder === 'undefined') {
    onError(
      tr(
        'مرورگر از MediaRecorder برای ضبط ویدیو پشتیبانی نمی‌کند.',
        'The browser does not support MediaRecorder for video capture.'
      )
    );
    return null;
  }

  let desktopStream: MediaStream | null = null;
  let audioIncluded = false;

  if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
    try {
      desktopStream = await navigator.mediaDevices.getUserMedia(
        buildDesktopCaptureConstraints(sourceId, includeSystemAudio)
      );
      audioIncluded = includeSystemAudio && desktopStream.getAudioTracks().length > 0;
    } catch {
      if (includeSystemAudio) {
        try {
          desktopStream = await navigator.mediaDevices.getUserMedia(
            buildDesktopCaptureConstraints(sourceId, false)
          );
          audioIncluded = false;
        } catch {
          desktopStream = null;
        }
      }
    }
  }

  const mimeCandidates = audioIncluded
    ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
    : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  const selectedMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m));

  // Preferred path: smooth hardware-accelerated desktop stream (no WGC border, no getDisplayMedia)
  if (desktopStream) {
    let recorder: MediaRecorder;
    try {
      recorder = selectedMime
        ? new MediaRecorder(desktopStream, {
            mimeType: selectedMime,
            videoBitsPerSecond: 4_500_000,
          })
        : new MediaRecorder(desktopStream);
    } catch {
      desktopStream.getTracks().forEach((t) => t.stop());
      onError(
        tr(
          'راه‌اندازی ضبط ویدیو از صفحه لپتاپ با خطا مواجه شد.',
          'Failed to initialize desktop screen recording.'
        )
      );
      return null;
    }

    const previewVideo = document.createElement('video');
    previewVideo.muted = true;
    previewVideo.playsInline = true;
    previewVideo.srcObject = desktopStream;
    void previewVideo.play().catch(() => {});

    const chunks: BlobPart[] = [];
    let status: RecordingStatus = 'recording';
    let stopped = false;
    let discard = false;

    const cleanupStream = () => {
      try {
        previewVideo.pause();
        previewVideo.srcObject = null;
      } catch {}
      desktopStream?.getTracks().forEach((t) => t.stop());
    };

    const videoTrack = desktopStream.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.onended = () => {
        if (!stopped && recorder.state !== 'inactive') {
          discard = false;
          stopped = true;
          try {
            recorder.stop();
          } catch {}
        }
      };
    }

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        chunks.push(ev.data);
      }
    };

    recorder.onstop = () => {
      stopped = true;
      cleanupStream();
      if (discard) {
        onCancel?.();
        return;
      }
      const outputBlob = new Blob(chunks, { type: selectedMime || 'video/webm' });
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      onSaved(outputBlob, `sepanj-desktop-recording-${stamp}.webm`, {
        audioIncluded,
        method: 'stream',
      });
    };

    recorder.onerror = () => {
      if (!stopped) {
        discard = true;
        try {
          recorder.stop();
        } catch {
          cleanupStream();
        }
      } else {
        cleanupStream();
      }
      onError(
        tr(
          'ضبط صفحه با خطای غیرمنتظره متوقف شد.',
          'Screen recording stopped due to an unexpected error.'
        )
      );
    };

    recorder.start(1000);
    onStatusChange?.('recording');

    return {
      mode: 'desktop',
      sourceName,
      pause: () => {
        if (stopped || status === 'paused') return;
        status = 'paused';
        try {
          if (recorder.state === 'recording') recorder.pause();
        } catch {}
        onStatusChange?.('paused');
      },
      resume: () => {
        if (stopped || status === 'recording') return;
        status = 'recording';
        try {
          if (recorder.state === 'paused') recorder.resume();
        } catch {}
        onStatusChange?.('recording');
      },
      stopAndSave: () => {
        if (stopped) return;
        discard = false;
        stopped = true;
        try {
          if (recorder.state !== 'inactive') recorder.stop();
        } catch {
          cleanupStream();
        }
      },
      cancel: () => {
        if (stopped) return;
        discard = true;
        stopped = true;
        try {
          if (recorder.state !== 'inactive') recorder.stop();
        } catch {
          cleanupStream();
          onCancel?.();
        }
      },
      getStatus: () => status,
      captureSnapshotDataUrl: async () => {
        try {
          if (previewVideo.videoWidth > 0 && previewVideo.videoHeight > 0) {
            const snapCanvas = document.createElement('canvas');
            snapCanvas.width = previewVideo.videoWidth;
            snapCanvas.height = previewVideo.videoHeight;
            const snapCtx = snapCanvas.getContext('2d');
            if (snapCtx) {
              snapCtx.drawImage(previewVideo, 0, 0, snapCanvas.width, snapCanvas.height);
              return snapCanvas.toDataURL('image/png');
            }
          }
          if (bridge?.captureDesktopFrame) {
            const frame = await bridge.captureDesktopFrame({
              sourceId,
              format: 'png',
              maxWidth: 1920,
            });
            if (frame && frame.bytes) {
              const snapCanvas = document.createElement('canvas');
              const snapCtx = snapCanvas.getContext('2d');
              if (snapCtx && (await drawElectronFrameToCanvas(frame, snapCanvas, snapCtx, false))) {
                return snapCanvas.toDataURL('image/png');
              }
            }
          }
        } catch {}
        return null;
      },
    };
  }

  // Fallback path: main-process frame polling if desktop getUserMedia stream is restricted
  if (!bridge?.captureDesktopFrame) {
    onError(
      tr(
        'دسترسی به منبع ضبط صفحه خارج از مرورگر در دسترس نیست.',
        'External desktop capture source is not available.'
      )
    );
    return null;
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    onError(
      tr(
        'امکان ایجاد بوم ضبط ویدیو وجود ندارد.',
        'Unable to create a video recording canvas.'
      )
    );
    return null;
  }

  const captureOneDesktopFrame = async (): Promise<boolean> => {
    try {
      const frame = await bridge.captureDesktopFrame?.({
        sourceId,
        format: 'jpeg',
        maxWidth: 1600,
      });
      if (!frame) return false;
      return await drawElectronFrameToCanvas(frame, canvas, ctx, true);
    } catch {
      return false;
    }
  };

  const firstOk = await captureOneDesktopFrame();
  if (!firstOk || canvas.width === 0 || canvas.height === 0) {
    onError(
      tr(
        'پنجره یا نمایشگر انتخاب‌شده تصویر فعالی برنگرداند.',
        'Selected window or display did not return an active frame.'
      )
    );
    return null;
  }

  const fallbackStream = canvas.captureStream(targetFps);
  const fallbackMime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((m) =>
    MediaRecorder.isTypeSupported(m)
  );
  let fallbackRecorder: MediaRecorder;
  try {
    fallbackRecorder = fallbackMime
      ? new MediaRecorder(fallbackStream, {
          mimeType: fallbackMime,
          videoBitsPerSecond: 3_500_000,
        })
      : new MediaRecorder(fallbackStream);
  } catch {
    fallbackStream.getTracks().forEach((t) => t.stop());
    onError(
      tr(
        'راه‌اندازی ضبط ویدیو با خطا مواجه شد.',
        'Failed to start video recording.'
      )
    );
    return null;
  }

  const chunks: BlobPart[] = [];
  let status: RecordingStatus = 'recording';
  let stopped = false;
  let discard = false;
  let loopTimer: number | null = null;
  const frameIntervalMs = Math.max(45, Math.round(1000 / targetFps));

  fallbackRecorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  fallbackRecorder.onstop = () => {
    stopped = true;
    if (loopTimer !== null) {
      window.clearTimeout(loopTimer);
      loopTimer = null;
    }
    fallbackStream.getTracks().forEach((t) => t.stop());
    if (discard) {
      onCancel?.();
      return;
    }
    const outputBlob = new Blob(chunks, { type: fallbackMime || 'video/webm' });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    onSaved(outputBlob, `sepanj-desktop-recording-${stamp}.webm`, {
      audioIncluded: false,
      method: 'frames',
    });
  };

  fallbackRecorder.onerror = () => {
    if (!stopped) {
      discard = true;
      try {
        fallbackRecorder.stop();
      } catch {}
    }
    onError(
      tr(
        'ضبط صفحه با خطای غیرمنتظره متوقف شد.',
        'Screen recording stopped due to an unexpected error.'
      )
    );
  };

  const stepFrame = async () => {
    if (stopped) return;
    const start = performance.now();
    if (status === 'recording') {
      await captureOneDesktopFrame();
    }
    if (!stopped) {
      const elapsed = performance.now() - start;
      const delay = Math.max(10, frameIntervalMs - elapsed);
      loopTimer = window.setTimeout(stepFrame, delay);
    }
  };

  fallbackRecorder.start(1000);
  onStatusChange?.('recording');
  loopTimer = window.setTimeout(stepFrame, frameIntervalMs);

  return {
    mode: 'desktop',
    sourceName,
    pause: () => {
      if (stopped || status === 'paused') return;
      status = 'paused';
      try {
        if (fallbackRecorder.state === 'recording') fallbackRecorder.pause();
      } catch {}
      onStatusChange?.('paused');
    },
    resume: () => {
      if (stopped || status === 'recording') return;
      status = 'recording';
      try {
        if (fallbackRecorder.state === 'paused') fallbackRecorder.resume();
      } catch {}
      onStatusChange?.('recording');
    },
    stopAndSave: () => {
      if (stopped) return;
      discard = false;
      stopped = true;
      try {
        if (fallbackRecorder.state !== 'inactive') fallbackRecorder.stop();
      } catch {}
    },
    cancel: () => {
      if (stopped) return;
      discard = true;
      stopped = true;
      try {
        if (fallbackRecorder.state !== 'inactive') fallbackRecorder.stop();
      } catch {
        fallbackStream.getTracks().forEach((t) => t.stop());
        onCancel?.();
      }
    },
    getStatus: () => status,
    captureSnapshotDataUrl: async () => {
      try {
        return canvas.width > 0 ? canvas.toDataURL('image/png') : null;
      } catch {
        return null;
      }
    },
  };
}
