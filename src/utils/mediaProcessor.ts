import type { CameraPolicy, MicDegradeIntensity } from '../types/browser';

export interface ActiveMediaHandle {
  stream: MediaStream;
  analyser?: AnalyserNode;
  setCameraMode?: (mode: CameraPolicy) => void;
  stop: () => void;
}

export const CAMERA_POLICY_META: Record<
  CameraPolicy,
  { label: string; shortLabel: string; description: string }
> = {
  allow: {
    label: 'عادی (تصویر واقعی)',
    shortLabel: 'عادی',
    description: 'ارسال تصویر واقعی و شفاف دوربین بدون افکت',
  },
  loading: {
    label: 'حالت لودینگ (فقط دایره چرخان)',
    shortLabel: 'لودینگ',
    description: 'فقط یک دایره لودینگ در مرکز می‌چرخد و هیچ متنی نمایش داده نمی‌شود',
  },
  'low-quality': {
    label: 'کاهش کیفیت (تار و فشرده)',
    shortLabel: 'کاهش کیفیت',
    description: 'افت رزولوشن، تاری تصویر و کاهش نرخ فریم شبیه اینترنت ضعیف',
  },
  pixelated: {
    label: 'پیکسلی (شطرنجی)',
    shortLabel: 'پیکسلی',
    description: 'شطرنجی و پیکسلی کردن زنده تصویر وبکم',
  },
  noisy: {
    label: 'نویز و برفک تصویر',
    shortLabel: 'نویزدار',
    description: 'افزودن برفک، دانه و خطوط نویز حسگر روی تصویر دوربین',
  },
  glitch: {
    label: 'قطع و وصل (فریز و پرش)',
    shortLabel: 'قطع و وصل',
    description: 'گیر کردن متناوب فریم‌ها، پرش تصویر و لحظات کوتاه لودینگ',
  },
  freeze: {
    label: 'فریز طبیعی (ثابت روی آخرین تصویر)',
    shortLabel: 'فریز طبیعی',
    description: 'توقف تصویر روی آخرین لحظه طبیعی نشستن شما جلوی وبکم',
  },
  deny: {
    label: 'رد دسترسی (مسدود)',
    shortLabel: 'مسدود',
    description: 'مسدودسازی کامل دسترسی وب‌سایت به دوربین',
  },
};

/**
 * Patches a CanvasCaptureMediaStreamTrack so webcam diagnostic sites
 * like https://webcammictest.com/ see full hardware webcam metadata,
 * settings, capabilities, and constraints without failing.
 */
export function patchVideoTrackForWebcamTestSites(
  track: MediaStreamTrack | undefined,
  width = 640,
  height = 480
): void {
  if (!track) return;
  try {
    Object.defineProperty(track, 'label', {
      get: () => 'Integrated HD Webcam (USB 2.0)',
      configurable: true,
    });
  } catch {
    // ignore
  }

  const origGetSettings = track.getSettings ? track.getSettings.bind(track) : () => ({});
  track.getSettings = () => ({
    ...origGetSettings(),
    width,
    height,
    aspectRatio: width / height,
    frameRate: 30,
    deviceId: 'default-camera-device',
    groupId: 'default-camera-group',
    facingMode: 'user',
    resizeMode: 'none',
  });

  track.getCapabilities = () =>
    ({
      aspectRatio: { min: 0.5, max: 2.0 },
      deviceId: 'default-camera-device',
      facingMode: ['user'],
      frameRate: { min: 1, max: 60 },
      groupId: 'default-camera-group',
      height: { min: 120, max: 1080 },
      resizeMode: ['none', 'crop-and-scale'],
      width: { min: 160, max: 1920 },
    }) as MediaTrackCapabilities;

  let activeConstraints: MediaTrackConstraints = { width, height, frameRate: 30 };
  track.getConstraints = () => activeConstraints;
  track.applyConstraints = async (c?: MediaTrackConstraints) => {
    if (c) activeConstraints = c;
  };
}

/**
 * Draws ONLY a minimalist spinning circle in the center of the frame.
 * Zero text, zero captions, zero labels.
 */
function drawPureSpinningCircle(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  angle: number
) {
  ctx.fillStyle = '#0F1117';
  ctx.fillRect(0, 0, width, height);

  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.max(22, Math.min(width, height) * 0.085);
  const strokeWidth = Math.max(3.5, radius * 0.14);

  // Subtle circular track
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.13)';
  ctx.lineWidth = strokeWidth;
  ctx.stroke();

  // Smooth spinning arc (no text anywhere)
  ctx.beginPath();
  ctx.arc(cx, cy, radius, angle, angle + Math.PI * 1.3);
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = strokeWidth;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/**
 * Draws a natural synthetic camera silhouette when no physical webcam is available,
 * so camera effects (low-quality, pixelated, noisy, glitch) can be previewed anywhere.
 */
function drawSyntheticSubjectFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  t: number
) {
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, '#1E293B');
  grad.addColorStop(0.5, '#334155');
  grad.addColorStop(1, '#0F172A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Soft ambient window light in background
  ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
  ctx.fillRect(width * 0.12, height * 0.1, width * 0.24, height * 0.42);

  // Gentle breathing/swaying motion for person silhouette
  const swayX = Math.sin(t * 1.4) * 8;
  const swayY = Math.cos(t * 2.1) * 4;
  const cx = width * 0.5 + swayX;
  const cy = height * 0.52 + swayY;

  // Shoulders / torso
  ctx.fillStyle = '#4F46E5';
  ctx.beginPath();
  ctx.ellipse(cx, cy + height * 0.34, width * 0.26, height * 0.24, 0, Math.PI, 0, false);
  ctx.fill();

  // Neck
  ctx.fillStyle = '#E2A887';
  ctx.fillRect(cx - width * 0.04, cy - height * 0.02, width * 0.08, height * 0.14);

  // Head
  ctx.beginPath();
  ctx.ellipse(cx, cy - height * 0.1, width * 0.11, height * 0.16, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#F1C2A5';
  ctx.fill();

  // Hair
  ctx.beginPath();
  ctx.ellipse(cx, cy - height * 0.18, width * 0.115, height * 0.09, 0, Math.PI, 0, false);
  ctx.fillStyle = '#1E1B4B';
  ctx.fill();
}

/**
 * Creates a live, real-time processed camera MediaStream supporting:
 *  - 'loading': pure spinning circle (ZERO text)
 *  - 'low-quality': downscaled blurry low-bitrate look
 *  - 'pixelated': chunky mosaic pixelation
 *  - 'noisy': heavy analog grain + scanlines
 *  - 'glitch': periodic frame freezes, slice jitter & brief loading drops
 *  - 'allow': clean video
 */
export async function createProcessedCameraStream(
  initialMode: CameraPolicy,
  existingRealStream?: MediaStream | null
): Promise<ActiveMediaHandle> {
  let mode: CameraPolicy = initialMode;
  const width = 640;
  const height = 480;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Offscreen buffer for downscaling (pixelated / low-quality) & frame freezing (glitch)
  const bufferCanvas = document.createElement('canvas');
  bufferCanvas.width = width;
  bufferCanvas.height = height;
  const bufferCtx = bufferCanvas.getContext('2d');

  const freezeCanvas = document.createElement('canvas');
  freezeCanvas.width = width;
  freezeCanvas.height = height;
  const freezeCtx = freezeCanvas.getContext('2d');

  const hiddenVideo = document.createElement('video');
  hiddenVideo.muted = true;
  hiddenVideo.playsInline = true;
  hiddenVideo.autoplay = true;

  let realStream: MediaStream | null = existingRealStream || null;
  const ownsRealStream = !existingRealStream;
  let acquiringReal = false;
  let hardwareUnavailable = false;
  const needsCameraSource = (m: CameraPolicy) => m !== 'loading' && m !== 'deny';

  const attachRealStream = async (s: MediaStream | null) => {
    realStream = s;
    if (!s) return;
    hiddenVideo.srcObject = s;
    await hiddenVideo.play().catch(() => {});
  };

  const stopOwnedRealStream = () => {
    if (ownsRealStream && realStream) {
      realStream.getTracks().forEach((t) => t.stop());
      realStream = null;
      hiddenVideo.srcObject = null;
    }
  };

  const ensureRealStream = async () => {
    if (stopped || realStream || acquiringReal || hardwareUnavailable || !needsCameraSource(mode)) {
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      hardwareUnavailable = true;
      return;
    }
    acquiringReal = true;
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false }).catch(() => null);
      if (!s) {
        hardwareUnavailable = true;
        return;
      }
      if (stopped || !needsCameraSource(mode)) {
        s.getTracks().forEach((t) => t.stop());
      } else {
        await attachRealStream(s);
      }
    } finally {
      acquiringReal = false;
    }
  };

  if (realStream && needsCameraSource(mode)) {
    await attachRealStream(realStream);
  } else if (!realStream && needsCameraSource(mode)) {
    await ensureRealStream();
  }

  let angle = 0;
  let frameTick = 0;
  let frozenUntilFrame = 0;
  let dropSpinnerUntilFrame = 0;
  let naturalFrozenCaptured = false;
  let freezeWaitStartMs = 0;
  let stopped = false;

  const drawSourceInto = (targetCtx: CanvasRenderingContext2D, w: number, h: number) => {
    if (realStream && hiddenVideo.readyState >= 2 && hiddenVideo.videoWidth > 0) {
      targetCtx.drawImage(hiddenVideo, 0, 0, w, h);
    } else {
      drawSyntheticSubjectFrame(targetCtx, w, h, frameTick * 0.033);
    }
  };

  const renderFrame = () => {
    if (stopped || !ctx || !bufferCtx || !freezeCtx) return;

    frameTick += 1;
    angle = (angle + 0.17) % (Math.PI * 2);

    if (mode === 'loading') {
      drawPureSpinningCircle(ctx, width, height, angle);
      return;
    }

    if (mode === 'deny') {
      ctx.fillStyle = '#090B10';
      ctx.fillRect(0, 0, width, height);
      return;
    }

    if (!realStream && !acquiringReal && !hardwareUnavailable) {
      void ensureRealStream();
    }

    if (mode === 'allow') {
      ctx.filter = 'none';
      ctx.imageSmoothingEnabled = true;
      drawSourceInto(ctx, width, height);
      return;
    }

    if (mode === 'pixelated') {
      const blockCols = 28;
      const blockRows = 21;
      bufferCanvas.width = blockCols;
      bufferCanvas.height = blockRows;
      bufferCtx.imageSmoothingEnabled = false;
      drawSourceInto(bufferCtx, blockCols, blockRows);

      ctx.filter = 'none';
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(bufferCanvas, 0, 0, blockCols, blockRows, 0, 0, width, height);
      return;
    }

    if (mode === 'low-quality') {
      if (frameTick % 4 === 1 || frameTick <= 2) {
        const lowW = 96;
        const lowH = 72;
        bufferCanvas.width = lowW;
        bufferCanvas.height = lowH;
        bufferCtx.imageSmoothingEnabled = true;
        drawSourceInto(bufferCtx, lowW, lowH);

        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.filter = 'blur(1.8px) contrast(0.92) saturate(0.78)';
        ctx.drawImage(bufferCanvas, 0, 0, lowW, lowH, 0, 0, width, height);
        ctx.restore();
      }
      return;
    }

    if (mode === 'noisy') {
      ctx.filter = 'contrast(1.08) saturate(0.82)';
      ctx.imageSmoothingEnabled = true;
      drawSourceInto(ctx, width, height);
      ctx.filter = 'none';

      const imgData = ctx.getImageData(0, 0, width, height);
      const data = imgData.data;
      const stride = 4 * 2;
      for (let i = 0; i < data.length; i += stride) {
        const grain = (Math.random() - 0.5) * 95;
        data[i] = Math.max(0, Math.min(255, data[i] + grain));
        data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + grain));
        data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + grain));
      }
      ctx.putImageData(imgData, 0, 0);

      const bandY = (frameTick * 7) % height;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
      ctx.fillRect(0, bandY, width, 14);
      return;
    }

    if (mode === 'glitch') {
      if (frameTick > frozenUntilFrame && frameTick > dropSpinnerUntilFrame) {
        const roll = Math.random();
        if (roll < 0.045) {
          freezeCanvas.width = width;
          freezeCanvas.height = height;
          drawSourceInto(freezeCtx, width, height);
          frozenUntilFrame = frameTick + 18 + Math.floor(Math.random() * 24);
        } else if (roll < 0.068) {
          dropSpinnerUntilFrame = frameTick + 12 + Math.floor(Math.random() * 14);
        }
      }

      if (frameTick <= dropSpinnerUntilFrame) {
        drawPureSpinningCircle(ctx, width, height, angle);
        return;
      }

      if (frameTick <= frozenUntilFrame) {
        ctx.drawImage(freezeCanvas, 0, 0, width, height);
        if (Math.random() < 0.45) {
          const sliceY = Math.floor(Math.random() * (height - 40));
          const sliceH = 12 + Math.floor(Math.random() * 28);
          const shiftX = (Math.random() - 0.5) * 32;
          ctx.drawImage(freezeCanvas, 0, sliceY, width, sliceH, shiftX, sliceY, width, sliceH);
        }
        return;
      }

      drawSourceInto(ctx, width, height);
      return;
    }

    if (mode === 'freeze') {
      const hasLiveHardware = Boolean(
        realStream && hiddenVideo.readyState >= 2 && hiddenVideo.videoWidth > 0
      );
      if (!naturalFrozenCaptured) {
        if (!freezeWaitStartMs) freezeWaitStartMs = Date.now();
        const waitedLongEnough = hardwareUnavailable || Date.now() - freezeWaitStartMs > 900;
        if (hasLiveHardware || waitedLongEnough) {
          freezeCanvas.width = width;
          freezeCanvas.height = height;
          drawSourceInto(freezeCtx, width, height);
          naturalFrozenCaptured = true;
        } else {
          drawSourceInto(ctx, width, height);
          return;
        }
      }
      ctx.filter = 'none';
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(freezeCanvas, 0, 0, width, height);
      return;
    }
  };

  renderFrame();
  const intervalId = window.setInterval(renderFrame, 33);

  const stream =
    typeof canvas.captureStream === 'function' ? canvas.captureStream(30) : new MediaStream();
  patchVideoTrackForWebcamTestSites(stream.getVideoTracks()[0], width, height);

  return {
    stream,
    setCameraMode: (nextMode: CameraPolicy) => {
      hardwareUnavailable = false;
      if (nextMode !== 'freeze') {
        naturalFrozenCaptured = false;
        freezeWaitStartMs = 0;
      } else if (mode !== 'freeze') {
        freezeWaitStartMs = 0;
      }
      mode = nextMode;
      if (needsCameraSource(nextMode)) {
        void ensureRealStream();
      } else {
        stopOwnedRealStream();
      }
    },
    stop: () => {
      stopped = true;
      window.clearInterval(intervalId);
      realStream?.getTracks().forEach((t) => t.stop());
      stream.getTracks().forEach((t) => t.stop());
    },
  };
}

/**
 * Generates a real MediaStream from an offscreen <canvas> rendering ONLY a smooth
 * minimalist circular loading spinner at 30fps (zero text).
 */
export function createLoadingSpinnerVideoStream(): ActiveMediaHandle {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 480;
  const ctx = canvas.getContext('2d');
  let angle = 0;

  const renderSpinner = () => {
    if (!ctx) return;
    drawPureSpinningCircle(ctx, canvas.width, canvas.height, angle);
    angle = (angle + 0.17) % (Math.PI * 2);
  };

  renderSpinner();
  const intervalId = window.setInterval(renderSpinner, 33);

  const stream =
    typeof canvas.captureStream === 'function' ? canvas.captureStream(30) : new MediaStream();
  patchVideoTrackForWebcamTestSites(stream.getVideoTracks()[0], canvas.width, canvas.height);

  return {
    stream,
    stop: () => {
      window.clearInterval(intervalId);
      stream.getTracks().forEach((t) => t.stop());
    },
  };
}

export const MIC_DEGRADE_PRESETS: Record<
  MicDegradeIntensity,
  {
    label: string;
    bits: number;
    noiseGain: number;
    crackleProb: number;
    dropoutProb: number;
    lowFreq: number;
    highFreq: number;
  }
> = {
  low: {
    label: 'کم (خط تلفن ضعیف)',
    bits: 8,
    noiseGain: 0.035,
    crackleProb: 0.0018,
    dropoutProb: 0.05,
    lowFreq: 320,
    highFreq: 3100,
  },
  medium: {
    label: 'متوسط (خش‌خش و افت کیفیت)',
    bits: 5,
    noiseGain: 0.085,
    crackleProb: 0.0055,
    dropoutProb: 0.14,
    lowFreq: 380,
    highFreq: 2500,
  },
  high: {
    label: 'زیاد (قطع و وصل شدید)',
    bits: 3,
    noiseGain: 0.16,
    crackleProb: 0.014,
    dropoutProb: 0.28,
    lowFreq: 450,
    highFreq: 1900,
  },
};

export async function createDegradedMicrophoneStream(
  intensity: MicDegradeIntensity,
  useHardwareMic = true,
  monitorLocally = false
): Promise<ActiveMediaHandle & { usedFallbackTone: boolean }> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  if (ctx.state === 'suspended') {
    await ctx.resume().catch(() => {});
  }
  const preset = MIC_DEGRADE_PRESETS[intensity];

  let rawMicStream: MediaStream | null = null;
  let sourceNode: AudioNode;
  let oscNode: OscillatorNode | null = null;
  let usedFallbackTone = false;

  if (useHardwareMic && navigator.mediaDevices?.getUserMedia) {
    try {
      rawMicStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      sourceNode = ctx.createMediaStreamSource(rawMicStream);
    } catch {
      usedFallbackTone = true;
      oscNode = ctx.createOscillator();
      oscNode.type = 'sawtooth';
      oscNode.frequency.value = 185;
      const oscGain = ctx.createGain();
      oscGain.gain.value = 0.18;
      oscNode.connect(oscGain);
      oscNode.start();
      sourceNode = oscGain;
    }
  } else {
    usedFallbackTone = true;
    oscNode = ctx.createOscillator();
    oscNode.type = 'triangle';
    oscNode.frequency.value = 210;
    const oscGain = ctx.createGain();
    oscGain.gain.value = 0.2;
    oscNode.connect(oscGain);
    oscNode.start();
    sourceNode = oscGain;
  }

  // 1. Telephone Bandpass Filter
  const highpass = ctx.createBiquadFilter();
  highpass.type = 'highpass';
  highpass.frequency.value = preset.lowFreq;

  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.value = preset.highFreq;

  // 2. Bitcrusher WaveShaper
  const bitcrusher = ctx.createWaveShaper();
  const levels = Math.pow(2, preset.bits);
  const curve = new Float32Array(4096);
  for (let i = 0; i < 4096; i++) {
    const x = (i * 2) / 4096 - 1;
    curve[i] = Math.round(x * levels) / levels;
  }
  bitcrusher.curve = curve;

  // 3. White Noise + Impulsive Crackle
  const noiseLength = ctx.sampleRate * 3;
  const noiseBuffer = ctx.createBuffer(1, noiseLength, ctx.sampleRate);
  const channel = noiseBuffer.getChannelData(0);
  for (let i = 0; i < noiseLength; i++) {
    let val = (Math.random() * 2 - 1) * 0.45;
    if (Math.random() < preset.crackleProb) {
      val += (Math.random() * 2 - 1) * 2.4;
    }
    channel[i] = Math.max(-1, Math.min(1, val));
  }
  const noiseSource = ctx.createBufferSource();
  noiseSource.buffer = noiseBuffer;
  noiseSource.loop = true;

  const noiseGain = ctx.createGain();
  noiseGain.gain.value = preset.noiseGain;

  // 4. Momentary Audio Dropouts
  const dropoutGate = ctx.createGain();
  dropoutGate.gain.value = 1;

  const dropoutTimer = window.setInterval(() => {
    if (Math.random() < preset.dropoutProb) {
      const now = ctx.currentTime;
      const dropDuration = 0.06 + Math.random() * 0.16;
      dropoutGate.gain.setValueAtTime(0.06, now);
      dropoutGate.gain.setValueAtTime(1.0, now + dropDuration);
    }
  }, 260);

  // 5. Analyser & MediaStreamDestination
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 256;

  const destination = ctx.createMediaStreamDestination();

  sourceNode.connect(highpass);
  highpass.connect(lowpass);
  lowpass.connect(bitcrusher);
  bitcrusher.connect(dropoutGate);

  noiseSource.connect(noiseGain);
  noiseGain.connect(dropoutGate);

  dropoutGate.connect(analyser);
  analyser.connect(destination);

  if (monitorLocally) {
    const monitorGain = ctx.createGain();
    monitorGain.gain.value = 0.25;
    analyser.connect(monitorGain);
    monitorGain.connect(ctx.destination);
  }

  noiseSource.start();

  return {
    stream: destination.stream,
    analyser,
    usedFallbackTone,
    stop: () => {
      window.clearInterval(dropoutTimer);
      try {
        noiseSource.stop();
      } catch {
        // ignore
      }
      try {
        oscNode?.stop();
      } catch {
        // ignore
      }
      rawMicStream?.getTracks().forEach((t) => t.stop());
      destination.stream.getTracks().forEach((t) => t.stop());
      ctx.close().catch(() => {});
    },
  };
}
