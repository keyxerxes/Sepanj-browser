import type { BrowserLanguage, ReplaySegmentItem } from '../types/browser';
import { getBrowserLanguage, translateExtraLanguagePhrase } from '../i18n';
import { renderViewportFrameToCanvas, type CaptureBridge } from './screenCapture';

export const REPLAY_SEGMENT_DURATION_MS = 10_000;

/**
 * Prunes older rolling replay segments once cumulative buffered duration exceeds maxDurationMs.
 * Always keeps at least the newest segment if one exists, returning kept + evicted segments
 * so callers can revoke Blob object URLs without leaking RAM.
 */
export function pruneReplaySegments<
  T extends { durationMs: number; url?: string }
>(
  segments: T[],
  maxDurationMs: number
): { kept: T[]; evicted: T[] } {
  if (segments.length <= 1) {
    return { kept: [...segments], evicted: [] };
  }
  const safeMax = Math.max(REPLAY_SEGMENT_DURATION_MS, maxDurationMs);
  let total = 0;
  let keepFromIdx = segments.length - 1;
  for (let i = segments.length - 1; i >= 0; i -= 1) {
    total += Math.max(0, segments[i].durationMs);
    keepFromIdx = i;
    if (total >= safeMax) {
      break;
    }
  }
  return {
    kept: segments.slice(keepFromIdx),
    evicted: segments.slice(0, keepFromIdx),
  };
}

export function sumReplayBytes(segments: { sizeBytes: number }[]): number {
  return segments.reduce((sum, s) => sum + (s.sizeBytes || 0), 0);
}

export function sumReplayDurationMs(segments: { durationMs: number }[]): number {
  return segments.reduce((sum, s) => sum + (s.durationMs || 0), 0);
}

export function formatReplayClock(ms: number): string {
  const totalSec = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function decodeInt16Base64ToFloat32(b64: string): Float32Array | null {
  if (!b64) return null;
  try {
    const bin = atob(b64);
    const byteLen = bin.length - (bin.length % 2);
    if (byteLen <= 0) return null;
    const bytes = new Uint8Array(byteLen);
    for (let i = 0; i < byteLen; i += 1) {
      bytes[i] = bin.charCodeAt(i);
    }
    const int16 = new Int16Array(bytes.buffer);
    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i += 1) {
      float32[i] = int16[i] / 32768;
    }
    return float32;
  } catch {
    return null;
  }
}

export interface ClassReplayController {
  tabId: string;
  pushAudioChunk: (b64: string, sampleRate: number) => void;
  flushCurrentSegment: () => Promise<ReplaySegmentItem[]>;
  getSegments: () => ReplaySegmentItem[];
  stop: () => void;
}

export async function startClassReplayBuffer(options: {
  tabId: string;
  bridge?: CaptureBridge | null;
  getViewportEl: () => HTMLElement | null;
  maxDurationSeconds: number;
  fps: number;
  maxWidth: number;
  onSegmentsChange: (segments: ReplaySegmentItem[], hasLiveAudio: boolean) => void;
  onError: (message: string) => void;
  lang?: BrowserLanguage;
}): Promise<ClassReplayController | null> {
  const {
    tabId,
    bridge,
    getViewportEl,
    maxDurationSeconds,
    fps,
    maxWidth,
    onSegmentsChange,
    onError,
    lang,
  } = options;
  const activeLang = lang ?? getBrowserLanguage();
  const tr = (fa: string, en: string) => translateExtraLanguagePhrase(activeLang, fa, en);

  if (typeof MediaRecorder === 'undefined') {
    onError(
      tr(
        'مرورگر از MediaRecorder برای ضبط حاشیه‌ای ویدیو پشتیبانی نمی‌کند.',
        'The browser does not support MediaRecorder for rolling video replay.'
      )
    );
    return null;
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    onError(
      tr(
        'امکان ساخت بوم ضبط کلاس وجود ندارد.',
        'Unable to create a class replay canvas.'
      )
    );
    return null;
  }

  // Capture initial frame cleanly to lock dimensions before stream starts
  const firstOk = await renderViewportFrameToCanvas(canvas, ctx, {
    tabId,
    bridge,
    viewportEl: getViewportEl(),
    preferTabWebContents: true,
    maxWidth,
    lockDimensions: true,
  });

  if (!firstOk || canvas.width === 0 || canvas.height === 0) {
    canvas.width = Math.min(1280, maxWidth);
    canvas.height = Math.round((canvas.width * 9) / 16);
    ctx.fillStyle = '#0F1218';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  // Build mixed Web Audio MediaStreamDestination so tab audio + video stay synchronized
  let audioCtx: AudioContext | null = null;
  let audioDest: MediaStreamAudioDestinationNode | null = null;
  let keepAliveOsc: OscillatorNode | null = null;
  let keepAliveGain: GainNode | null = null;
  let nextAudioTime = 0;
  let hasLiveAudio = false;

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      audioDest = audioCtx.createMediaStreamDestination();
      // Ultra-quiet carrier keeps WebM audio muxer continuous even during teacher pauses
      keepAliveOsc = audioCtx.createOscillator();
      keepAliveGain = audioCtx.createGain();
      keepAliveGain.gain.value = 0.00001;
      keepAliveOsc.connect(keepAliveGain);
      keepAliveGain.connect(audioDest);
      keepAliveOsc.start();
    }
  } catch {
    audioCtx = null;
    audioDest = null;
  }

  const videoStream = canvas.captureStream(fps);
  const combinedTracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];
  if (audioDest?.stream) {
    combinedTracks.push(...audioDest.stream.getAudioTracks());
  }
  const combinedStream = new MediaStream(combinedTracks);

  const mimeCandidates =
    audioDest?.stream
      ? [
          'video/webm;codecs=vp9,opus',
          'video/webm;codecs=vp8,opus',
          'video/webm;codecs=vp8',
          'video/webm',
        ]
      : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  const selectedMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';

  let segments: ReplaySegmentItem[] = [];
  let disposed = false;
  let activeRecorder: MediaRecorder | null = null;
  let rotateTimer: number | null = null;
  let frameTimer: number | null = null;
  let pendingFlushResolvers: ((segs: ReplaySegmentItem[]) => void)[] = [];

  const maxDurationMs = Math.max(20_000, maxDurationSeconds * 1000);
  const frameIntervalMs = Math.max(55, Math.round(1000 / Math.max(5, fps)));
  const videoBitrate = maxWidth <= 960 ? 1_100_000 : 1_800_000;

  const flushPendingResolvers = () => {
    if (pendingFlushResolvers.length > 0) {
      const resolvers = pendingFlushResolvers;
      pendingFlushResolvers = [];
      resolvers.forEach((res) => res(segments));
    }
  };

  const commitSegment = (blob: Blob, startedAt: number, endedAt: number) => {
    if (disposed || blob.size < 256) {
      flushPendingResolvers();
      return;
    }
    const item: ReplaySegmentItem = {
      id: `replay-${startedAt}-${Math.random().toString(36).slice(2, 6)}`,
      startedAt,
      endedAt,
      durationMs: Math.max(500, endedAt - startedAt),
      blob,
      url: URL.createObjectURL(blob),
      mimeType: blob.type || selectedMime,
      sizeBytes: blob.size,
      hasAudio: hasLiveAudio || Boolean(audioDest),
    };
    const { kept, evicted } = pruneReplaySegments([...segments, item], maxDurationMs);
    for (const old of evicted) {
      try {
        URL.revokeObjectURL(old.url);
      } catch {}
    }
    segments = kept;
    onSegmentsChange(segments, hasLiveAudio);
    flushPendingResolvers();
  };

  const startRecorderSegment = () => {
    if (disposed) return null;
    const startedAt = Date.now();
    const chunks: BlobPart[] = [];
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(combinedStream, {
        mimeType: selectedMime,
        videoBitsPerSecond: videoBitrate,
        audioBitsPerSecond: 64_000,
      });
    } catch {
      try {
        rec = new MediaRecorder(combinedStream);
      } catch {
        return null;
      }
    }

    rec.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        chunks.push(ev.data);
      }
    };

    rec.onstop = () => {
      const endedAt = Date.now();
      const blob = new Blob(chunks, { type: selectedMime });
      commitSegment(blob, startedAt, endedAt);
    };

    rec.start(1000);
    return rec;
  };

  const rotateSegment = () => {
    if (disposed) return;
    const prev = activeRecorder;
    // Start next standalone MediaRecorder slightly BEFORE stopping previous to preserve seamless overlap
    const next = startRecorderSegment();
    activeRecorder = next;
    if (prev && prev.state !== 'inactive') {
      window.setTimeout(() => {
        try {
          if (prev.state !== 'inactive') prev.stop();
        } catch {}
      }, 60);
    }
  };

  activeRecorder = startRecorderSegment();
  if (!activeRecorder) {
    combinedTracks.forEach((t) => t.stop());
    try {
      keepAliveOsc?.stop();
      audioCtx?.close();
    } catch {}
    onError(
      tr(
        'راه‌اندازی ضبط حاشیه‌ای ویدیو+صدا با خطا مواجه شد.',
        'Failed to initialize rolling audio+video replay buffer.'
      )
    );
    return null;
  }

  rotateTimer = window.setInterval(rotateSegment, REPLAY_SEGMENT_DURATION_MS);

  const scheduleFrameLoop = async () => {
    if (disposed) return;
    const started = performance.now();
    await renderViewportFrameToCanvas(canvas, ctx, {
      tabId,
      bridge,
      viewportEl: getViewportEl(),
      preferTabWebContents: true,
      maxWidth,
      lockDimensions: true,
    });
    if (disposed) return;
    const elapsed = performance.now() - started;
    const delay = Math.max(12, frameIntervalMs - elapsed);
    frameTimer = window.setTimeout(scheduleFrameLoop, delay);
  };
  frameTimer = window.setTimeout(scheduleFrameLoop, frameIntervalMs);

  return {
    tabId,
    pushAudioChunk: (b64: string, sampleRate: number) => {
      if (disposed || !audioCtx || !audioDest) return;
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      const samples = decodeInt16Base64ToFloat32(b64);
      if (!samples || samples.length === 0) return;
      hasLiveAudio = true;
      try {
        const rate = Math.max(8000, Math.min(48000, sampleRate || 24000));
        const audioBuf = audioCtx.createBuffer(1, samples.length, rate);
        audioBuf.copyToChannel(new Float32Array(samples), 0);
        const src = audioCtx.createBufferSource();
        src.buffer = audioBuf;
        src.connect(audioDest);

        const now = audioCtx.currentTime;
        if (nextAudioTime < now + 0.02 || nextAudioTime > now + 0.6) {
          nextAudioTime = now + 0.04;
        }
        src.start(nextAudioTime);
        nextAudioTime += audioBuf.duration;
      } catch {
        // Ignore transient WebAudio scheduling glitches
      }
    },
    flushCurrentSegment: () => {
      if (disposed) return Promise.resolve(segments);
      if (!activeRecorder || activeRecorder.state === 'inactive') {
        return Promise.resolve(segments);
      }
      return new Promise<ReplaySegmentItem[]>((resolve) => {
        const timeout = window.setTimeout(() => resolve(segments), 900);
        pendingFlushResolvers.push((segs) => {
          window.clearTimeout(timeout);
          resolve(segs);
        });
        rotateSegment();
      });
    },
    getSegments: () => segments,
    stop: () => {
      if (disposed) return;
      disposed = true;
      if (rotateTimer !== null) window.clearInterval(rotateTimer);
      if (frameTimer !== null) window.clearTimeout(frameTimer);
      try {
        if (activeRecorder && activeRecorder.state !== 'inactive') {
          activeRecorder.stop();
        }
      } catch {}
      activeRecorder = null;
      combinedTracks.forEach((t) => {
        try {
          t.stop();
        } catch {}
      });
      try {
        keepAliveOsc?.stop();
        audioCtx?.close();
      } catch {}
      for (const seg of segments) {
        try {
          URL.revokeObjectURL(seg.url);
        } catch {}
      }
      segments = [];
      pendingFlushResolvers = [];
    },
  };
}
