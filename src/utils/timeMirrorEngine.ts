import type { BrowserLanguage } from '../types/browser';
import { computeSignatureDiffPercent } from './slideSnapper';
import { getLanguageMeta, translateExtraLanguagePhrase } from '../i18n/extraLanguages';

export type BeforeEraseSensitivity = 'low' | 'medium' | 'high';
export type MirrorSplitLayout = 'side' | 'stack';

export interface BeforeEraseSnapshot {
  id: string;
  dataUrl: string;
  thumbUrl: string;
  width: number;
  height: number;
  capturedAt: number;
  /** Visual change % that triggered rescuing this frame (or 100 for manual snaps). */
  diffPercent: number;
  kind: 'erase' | 'manual';
  signature: number[];
  pinned?: boolean;
}

export interface PendingStableFrame {
  dataUrl: string;
  thumbUrl: string;
  width: number;
  height: number;
  capturedAt: number;
  signature: Uint8Array;
}

export interface BeforeEraseEngineState {
  frames: BeforeEraseSnapshot[];
  pending: PendingStableFrame | null;
  lastAutoSavedAt: number;
}

export interface BeforeEraseProcessOptions {
  /** % of sampled luma grid cells that must change to count as an erase / slide jump. */
  eraseThresholdPercent: number;
  /** Minimum ms between automatic rescued frames to prevent transition spam. */
  minGapMs: number;
  /** Minimum diff % vs the last saved frame so identical boards aren't duplicated. */
  dedupeThresholdPercent: number;
  /** Maximum frames retained in RAM (pinned frames are preserved ahead of unpinned). */
  maxFrames: number;
  now?: number;
  idFactory?: () => string;
}

export const MAX_BEFORE_ERASE_FRAMES = 40;

export const SENSITIVITY_THRESHOLDS: Record<BeforeEraseSensitivity, number> = {
  low: 18,
  medium: 12,
  high: 7,
};

export const DEFAULT_BEFORE_ERASE_OPTIONS: BeforeEraseProcessOptions = {
  eraseThresholdPercent: SENSITIVITY_THRESHOLDS.medium,
  minGapMs: 2500,
  dedupeThresholdPercent: 3.5,
  maxFrames: MAX_BEFORE_ERASE_FRAMES,
};

export function createInitialBeforeEraseState(): BeforeEraseEngineState {
  return {
    frames: [],
    pending: null,
    lastAutoSavedAt: 0,
  };
}

let frameSeq = 0;
function defaultIdFactory(): string {
  frameSeq += 1;
  return `be-${Date.now()}-${frameSeq}`;
}

/**
 * Evicts the oldest unpinned frames while keeping pinned snapshots intact
 * whenever the buffer exceeds `maxFrames`.
 */
export function pruneBeforeEraseFrames(
  frames: BeforeEraseSnapshot[],
  maxFrames: number = MAX_BEFORE_ERASE_FRAMES
): BeforeEraseSnapshot[] {
  const cap = Math.max(1, maxFrames);
  if (frames.length <= cap) return frames;

  const pinned = frames.filter((f) => f.pinned);
  const unpinned = frames.filter((f) => !f.pinned);
  const keepUnpinnedCount = Math.max(0, cap - pinned.length);
  const keptUnpinnedIds = new Set(
    unpinned.slice(unpinned.length - keepUnpinnedCount).map((f) => f.id)
  );
  const pinnedIds = new Set(pinned.map((f) => f.id));

  // If even pinned alone exceed cap, keep all pinned so user work is never lost
  return frames.filter((f) => pinnedIds.has(f.id) || keptUnpinnedIds.has(f.id));
}

/**
 * Core "Before-Erase" algorithm:
 * - Small incremental updates (< eraseThresholdPercent) simply advance `pending`,
 *   ensuring the buffered frame always holds the MOST COMPLETE state of the board.
 * - A sudden jump (>= eraseThresholdPercent) — such as clearing the whiteboard or
 *   advancing a slide — immediately rescues `pending` into `frames` BEFORE replacing it.
 */
export function processBeforeEraseFrame(
  prevState: BeforeEraseEngineState,
  nextFrame: PendingStableFrame,
  options: Partial<BeforeEraseProcessOptions> = {}
): { state: BeforeEraseEngineState; rescued: BeforeEraseSnapshot | null } {
  const cfg: BeforeEraseProcessOptions = { ...DEFAULT_BEFORE_ERASE_OPTIONS, ...options };
  const now = typeof cfg.now === 'number' ? cfg.now : nextFrame.capturedAt || Date.now();
  const makeId = cfg.idFactory || defaultIdFactory;

  if (!prevState.pending) {
    return {
      state: { ...prevState, pending: nextFrame },
      rescued: null,
    };
  }

  const jumpDiff = computeSignatureDiffPercent(prevState.pending.signature, nextFrame.signature);
  if (jumpDiff < cfg.eraseThresholdPercent) {
    // Incremental writing / cursor movement — advance pending so we capture the completed board
    return {
      state: { ...prevState, pending: nextFrame },
      rescued: null,
    };
  }

  const cooldownOk = now - prevState.lastAutoSavedAt >= cfg.minGapMs;
  const lastSaved = prevState.frames[prevState.frames.length - 1];
  const isDistinctFromLast =
    !lastSaved ||
    computeSignatureDiffPercent(lastSaved.signature, prevState.pending.signature) >=
      cfg.dedupeThresholdPercent;

  if (!cooldownOk || !isDistinctFromLast) {
    return {
      state: { ...prevState, pending: nextFrame },
      rescued: null,
    };
  }

  const rescued: BeforeEraseSnapshot = {
    id: makeId(),
    dataUrl: prevState.pending.dataUrl,
    thumbUrl: prevState.pending.thumbUrl,
    width: prevState.pending.width,
    height: prevState.pending.height,
    capturedAt: prevState.pending.capturedAt,
    diffPercent: jumpDiff,
    kind: 'erase',
    signature: Array.from(prevState.pending.signature),
    pinned: false,
  };

  const nextFrames = pruneBeforeEraseFrames([...prevState.frames, rescued], cfg.maxFrames);
  return {
    state: {
      frames: nextFrames,
      pending: nextFrame,
      lastAutoSavedAt: now,
    },
    rescued,
  };
}

export function appendManualMirrorFrame(
  prevState: BeforeEraseEngineState,
  frame: PendingStableFrame,
  maxFrames: number = MAX_BEFORE_ERASE_FRAMES,
  idFactory: () => string = defaultIdFactory
): { state: BeforeEraseEngineState; added: BeforeEraseSnapshot } {
  const added: BeforeEraseSnapshot = {
    id: idFactory(),
    dataUrl: frame.dataUrl,
    thumbUrl: frame.thumbUrl,
    width: frame.width,
    height: frame.height,
    capturedAt: frame.capturedAt,
    diffPercent: 100,
    kind: 'manual',
    signature: Array.from(frame.signature),
    pinned: false,
  };
  return {
    state: {
      ...prevState,
      pending: frame,
      frames: pruneBeforeEraseFrames([...prevState.frames, added], maxFrames),
    },
    added,
  };
}

export function togglePinBeforeEraseFrame(
  frames: BeforeEraseSnapshot[],
  frameId: string
): BeforeEraseSnapshot[] {
  return frames.map((f) => (f.id === frameId ? { ...f, pinned: !f.pinned } : f));
}

export function removeBeforeEraseFrame(
  frames: BeforeEraseSnapshot[],
  frameId: string
): BeforeEraseSnapshot[] {
  return frames.filter((f) => f.id !== frameId);
}

export function clearUnpinnedBeforeEraseFrames(
  frames: BeforeEraseSnapshot[]
): BeforeEraseSnapshot[] {
  return frames.filter((f) => Boolean(f.pinned));
}

export function formatSnapshotTime(timestamp: number, lang: BrowserLanguage): string {
  try {
    return new Intl.DateTimeFormat(getLanguageMeta(lang).locale, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date(timestamp));
  } catch {
    const d = new Date(timestamp);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
}

export function formatRelativeAge(
  timestamp: number,
  now: number,
  lang: BrowserLanguage
): string {
  const tr = (fa: string, en: string) => translateExtraLanguagePhrase(lang, fa, en);
  const diffSec = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSec < 12) {
    return tr('لحظاتی پیش', 'Just now');
  }
  if (diffSec < 60) {
    return tr(`${diffSec} ثانیه پیش`, `${diffSec}s ago`);
  }
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) {
    return tr(`${mins} دقیقه پیش`, `${mins}m ago`);
  }
  const hrs = Math.floor(mins / 60);
  return tr(`${hrs} ساعت پیش`, `${hrs}h ago`);
}

/**
 * Generates a crisp compact thumbnail data URL (~240px wide) from a full frame canvas
 * so the scrubbable filmstrip renders instantaneously with low memory overhead.
 */
export function buildCompactThumbnailDataUrl(
  sourceCanvas: HTMLCanvasElement,
  targetWidth = 240
): string {
  if (sourceCanvas.width <= 0 || sourceCanvas.height <= 0) return '';
  const scale = Math.min(1, targetWidth / sourceCanvas.width);
  const tw = Math.max(48, Math.round(sourceCanvas.width * scale));
  const th = Math.max(27, Math.round(sourceCanvas.height * scale));
  const thumbCanvas = document.createElement('canvas');
  thumbCanvas.width = tw;
  thumbCanvas.height = th;
  const ctx = thumbCanvas.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(sourceCanvas, 0, 0, tw, th);
  try {
    const webp = thumbCanvas.toDataURL('image/webp', 0.72);
    if (webp.startsWith('data:image/webp')) return webp;
  } catch {
    // fallback below
  }
  return thumbCanvas.toDataURL('image/jpeg', 0.74);
}
