/**
 * Sepanj Browser — Global Guest Preload & Web-Proxy Injected Engine (electron/preload-guest.cjs)
 *
 * Core Features:
 *  1. Undetectable Tab-Switch & Focus Shield (zero visibilitychange, zero window blur,
 *     always document.hidden=false & visibilityState='visible' & hasFocus()=true,
 *     RAF anti-throttle heartbeat — form-safe).
 *  2. Full Live-Switchable Camera Pipeline (works on https://webcammictest.com/ & all sites):
 *     - 'allow': Clean camera
 *     - 'loading': Pure spinning circle ONLY (ZERO text)
 *     - 'low-quality': Blurry low-bitrate & low-FPS compression
 *     - 'pixelated': Chunky mosaic pixelation
 *     - 'noisy': Analog sensor snow grain + scanline interference
 *     - 'glitch': Periodic frame freezes, horizontal tear & brief loading drops
 *     - 'deny': Block camera access
 *     + Full MediaStreamTrack getSettings/getCapabilities/getConstraints/label patching
 *       and resilient enumerateDevices + fallback camera so webcammictest.com never errors!
 *  3. Live-Switchable Microphone Pipeline: Clean Audio <-> Degraded Crackle/Noise/Dropout.
 *  4. Works both as an Electron preload AND as a dual-export script for server.ts /api/proxy.
 */

'use strict';

function buildInjectedMainWorldScript(cfg) {
  const serialized = JSON.stringify(cfg || {})
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/\//g, '\\/')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
  return `(() => {
    if (window.__sepanjGuestInit) return;
    window.__sepanjGuestInit = true;
    const state = Object.assign({
      spoof: null,
      cameraMode: 'allow',
      micMode: 'allow',
      micIntensity: 'medium',
      forceDark: false,
      dataSaverEnabled: false,
      dataSaverBlockMediaAutoplay: true,
      isCompatProxy: false,
      tabTools: {
        unlockCopy: false,
        zapperActive: false,
        videoSpeed: 1,
        timerSpeed: 1,
        networkStutter: 'off',
      },
    }, ${serialized});

    // =========================================================================
    // 1. UNDETECTABLE TAB-SWITCH & FOCUS SHIELD (Chrome-compatible, form-safe)
    // =========================================================================
    const defineReadonly = (target, prop, getter) => {
      try {
        Object.defineProperty(target, prop, {
          get: getter,
          configurable: true,
          enumerable: true,
        });
      } catch (_) {}
    };

    defineReadonly(Document.prototype, 'hidden', () => false);
    defineReadonly(Document.prototype, 'webkitHidden', () => false);
    defineReadonly(Document.prototype, 'mozHidden', () => false);
    defineReadonly(Document.prototype, 'visibilityState', () => 'visible');
    defineReadonly(Document.prototype, 'webkitVisibilityState', () => 'visible');
    defineReadonly(Document.prototype, 'mozVisibilityState', () => 'visible');

    try {
      Object.defineProperty(document, 'hidden', { get: () => false, configurable: true });
      Object.defineProperty(document, 'visibilityState', { get: () => 'visible', configurable: true });
    } catch (_) {}

    Document.prototype.hasFocus = function hasFocus() {
      return true;
    };
    try {
      document.hasFocus = () => true;
    } catch (_) {}

    const ALWAYS_BLOCKED_EVENTS = new Set([
      'visibilitychange',
      'webkitvisibilitychange',
      'mozvisibilitychange',
      'msvisibilitychange',
      'pagehide',
      'freeze',
      'resume',
    ]);

    const WINDOW_ONLY_BLOCKED_EVENTS = new Set([
      'blur',
      'focusout',
      'mouseleave',
      'mouseout',
    ]);

    const origETAdd = EventTarget.prototype.addEventListener;
    const origETRemove = EventTarget.prototype.removeEventListener;
    const wrappedListenerMap = new WeakMap();

    const swallowAlways = (ev) => {
      ev.stopImmediatePropagation();
    };
    const swallowWindowFocusLoss = (ev) => {
      if (
        ev.target === window ||
        ev.target === document ||
        ev.target === document.documentElement
      ) {
        if (ev.type === 'mouseout' && ev.relatedTarget !== null) return;
        ev.stopImmediatePropagation();
      }
    };

    for (const evName of ALWAYS_BLOCKED_EVENTS) {
      origETAdd.call(window, evName, swallowAlways, true);
      origETAdd.call(document, evName, swallowAlways, true);
    }
    origETAdd.call(window, 'blur', swallowWindowFocusLoss, true);
    origETAdd.call(document, 'blur', swallowWindowFocusLoss, true);
    origETAdd.call(window, 'focusout', swallowWindowFocusLoss, true);
    origETAdd.call(document, 'focusout', swallowWindowFocusLoss, true);
    origETAdd.call(document, 'mouseleave', swallowWindowFocusLoss, true);
    origETAdd.call(window, 'mouseleave', swallowWindowFocusLoss, true);

    EventTarget.prototype.addEventListener = function (type, listener, options) {
      const lower = String(type || '').toLowerCase();
      const isWinOrDoc = this === window || this === document || this === document.documentElement;

      if (ALWAYS_BLOCKED_EVENTS.has(lower)) {
        return;
      }

      if (isWinOrDoc && WINDOW_ONLY_BLOCKED_EVENTS.has(lower)) {
        if (typeof listener === 'function' || (listener && typeof listener.handleEvent === 'function')) {
          const wrapped = function (ev) {
            if (
              ev &&
              (ev.target === window ||
                ev.target === document ||
                ev.target === document.documentElement)
            ) {
              return;
            }
            if (typeof listener === 'function') return listener.call(this, ev);
            return listener.handleEvent(ev);
          };
          wrappedListenerMap.set(listener, wrapped);
          return origETAdd.call(this, type, wrapped, options);
        }
        return;
      }

      return origETAdd.call(this, type, listener, options);
    };

    EventTarget.prototype.removeEventListener = function (type, listener, options) {
      const mapped = listener && wrappedListenerMap.get(listener);
      return origETRemove.call(this, type, mapped || listener, options);
    };

    const neuterProp = (obj, prop) => {
      try {
        Object.defineProperty(obj, prop, {
          get: () => null,
          set: () => {},
          configurable: true,
        });
      } catch (_) {}
    };
    neuterProp(window, 'onblur');
    neuterProp(window, 'onpagehide');
    neuterProp(document, 'onvisibilitychange');
    neuterProp(document, 'onwebkitvisibilitychange');
    neuterProp(document, 'onfreeze');
    neuterProp(document, 'onmouseleave');

    if (typeof window.requestAnimationFrame === 'function') {
      const nativeRaf = window.requestAnimationFrame.bind(window);
      const nativeCancelRaf = window.cancelAnimationFrame.bind(window);
      let nextSyntheticId = 1;
      const pendingRafs = new Map();

      window.requestAnimationFrame = function (cb) {
        if (typeof cb !== 'function') return nativeRaf(cb);
        const id = nextSyntheticId++;
        let done = false;
        const entry = { rafId: 0, timerId: 0 };

        const run = (ts) => {
          if (done) return;
          done = true;
          pendingRafs.delete(id);
          if (entry.rafId) nativeCancelRaf(entry.rafId);
          if (entry.timerId) clearTimeout(entry.timerId);
          cb(typeof ts === 'number' ? ts : performance.now());
        };

        entry.rafId = nativeRaf((ts) => run(ts));
        entry.timerId = setTimeout(() => run(performance.now()), 55);
        pendingRafs.set(id, entry);
        return id;
      };

      window.cancelAnimationFrame = function (id) {
        const entry = pendingRafs.get(id);
        if (entry) {
          pendingRafs.delete(id);
          if (entry.rafId) nativeCancelRaf(entry.rafId);
          if (entry.timerId) clearTimeout(entry.timerId);
          return;
        }
        return nativeCancelRaf(id);
      };
    }

    // =========================================================================
    // 2. OPTIONAL USER-AGENT SPOOFING
    // =========================================================================
    const applySpoof = (spoof) => {
      if (!spoof || spoof.id === 'native' || !spoof.userAgent) return;
      const navProto = Navigator.prototype;
      defineReadonly(navProto, 'userAgent', () => spoof.userAgent);
      defineReadonly(navProto, 'platform', () => spoof.platform || 'Win32');
      defineReadonly(navProto, 'appVersion', () => spoof.userAgent.replace(/^Mozilla\\//, ''));
      if (spoof.brands && spoof.brands.length > 0) {
        defineReadonly(navProto, 'userAgentData', () => ({
          brands: spoof.brands,
          mobile: false,
          platform: spoof.chPlatform || 'Windows',
          getHighEntropyValues: async () => ({
            architecture: 'x86',
            bitness: '64',
            brands: spoof.brands,
            fullVersionList: spoof.brands,
            mobile: false,
            model: '',
            platform: spoof.chPlatform || 'Windows',
            platformVersion: spoof.platformVersion || '15.0.0',
            uaFullVersion: '132.0.0.0',
          }),
          toJSON() {
            return { brands: this.brands, mobile: this.mobile, platform: this.platform };
          },
        }));
      }
    };

    applySpoof(state.spoof);

    // =========================================================================
    // 3. LIVE CAMERA EFFECTS & DEGRADED MICROPHONE (webcammictest.com compatible)
    // =========================================================================
    const activeVideoPipelines = new Set();
    const activeAudioPipelines = new Set();

    const VIRTUAL_CAM_ID = 'default-camera-device';
    const VIRTUAL_MIC_ID = 'default-mic-device';

    const patchVideoTrackMetadata = (track, getDims) => {
      if (!track) return;
      try {
        Object.defineProperty(track, 'label', {
          get: () => 'Integrated HD Webcam (USB 2.0)',
          configurable: true,
        });
      } catch (_) {}

      const origGetSettings = track.getSettings ? track.getSettings.bind(track) : () => ({});
      track.getSettings = () => {
        const dims = getDims ? getDims() : { width: 640, height: 480 };
        return Object.assign({}, origGetSettings(), {
          width: dims.width || 640,
          height: dims.height || 480,
          aspectRatio: (dims.width || 640) / (dims.height || 480),
          frameRate: 30,
          deviceId: VIRTUAL_CAM_ID,
          groupId: 'default-camera-group',
          facingMode: 'user',
          resizeMode: 'none',
        });
      };

      track.getCapabilities = () => ({
        aspectRatio: { min: 0.5, max: 2.0 },
        deviceId: VIRTUAL_CAM_ID,
        facingMode: ['user'],
        frameRate: { min: 1, max: 60 },
        groupId: 'default-camera-group',
        height: { min: 120, max: 1080 },
        resizeMode: ['none', 'crop-and-scale'],
        width: { min: 160, max: 1920 },
      });

      let currentConstraints = { width: 640, height: 480, frameRate: 30 };
      track.getConstraints = () => currentConstraints;
      track.applyConstraints = async (c) => {
        if (c) currentConstraints = c;
      };
    };

    const patchAudioTrackMetadata = (track) => {
      if (!track) return;
      try {
        Object.defineProperty(track, 'label', {
          get: () => 'Internal Microphone Array (High Definition Audio)',
          configurable: true,
        });
      } catch (_) {}

      const origGetSettings = track.getSettings ? track.getSettings.bind(track) : () => ({});
      track.getSettings = () =>
        Object.assign({}, origGetSettings(), {
          deviceId: VIRTUAL_MIC_ID,
          groupId: 'default-mic-group',
          sampleRate: 48000,
          sampleSize: 16,
          channelCount: 2,
          echoCancellation: true,
          autoGainControl: true,
          noiseSuppression: true,
        });

      track.getCapabilities = () => ({
        autoGainControl: [true, false],
        channelCount: { min: 1, max: 2 },
        deviceId: VIRTUAL_MIC_ID,
        echoCancellation: [true, false],
        groupId: 'default-mic-group',
        noiseSuppression: [true, false],
        sampleRate: { min: 8000, max: 48000 },
        sampleSize: { min: 8, max: 16 },
      });
    };

    // Pure spinning circle ONLY — ZERO text anywhere
    const drawPureSpinningCircle = (ctx, width, height, angle) => {
      ctx.fillStyle = '#0F1117';
      ctx.fillRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const radius = Math.max(22, Math.min(width, height) * 0.085);
      const strokeW = Math.max(3.5, radius * 0.14);

      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.13)';
      ctx.lineWidth = strokeW;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, radius, angle, angle + Math.PI * 1.3);
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = strokeW;
      ctx.lineCap = 'round';
      ctx.stroke();
    };

    // Synthetic camera silhouette when no physical webcam is attached
    const drawSyntheticSubjectFrame = (ctx, width, height, t) => {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#1E293B');
      grad.addColorStop(0.5, '#334155');
      grad.addColorStop(1, '#0F172A');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.fillRect(width * 0.12, height * 0.1, width * 0.24, height * 0.42);

      const swayX = Math.sin(t * 1.4) * 8;
      const swayY = Math.cos(t * 2.1) * 4;
      const cx = width * 0.5 + swayX;
      const cy = height * 0.52 + swayY;

      ctx.fillStyle = '#4F46E5';
      ctx.beginPath();
      ctx.ellipse(cx, cy + height * 0.34, width * 0.26, height * 0.24, 0, Math.PI, 0, false);
      ctx.fill();

      ctx.fillStyle = '#E2A887';
      ctx.fillRect(cx - width * 0.04, cy - height * 0.02, width * 0.08, height * 0.14);

      ctx.beginPath();
      ctx.ellipse(cx, cy - height * 0.1, width * 0.11, height * 0.16, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#F1C2A5';
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(cx, cy - height * 0.18, width * 0.115, height * 0.09, 0, Math.PI, 0, false);
      ctx.fillStyle = '#1E1B4B';
      ctx.fill();
    };

    const acquireHardwareVideoSafely = async (origGetUserMedia, videoConstraint) => {
      try {
        return await origGetUserMedia({ video: videoConstraint || true, audio: false });
      } catch (_) {
        try {
          return await origGetUserMedia({ video: true, audio: false });
        } catch (__) {
          return null;
        }
      }
    };

    const createLiveVideoPipeline = async (videoConstraint, origGetUserMedia, initialRealStream) => {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 480;
      const ctx = canvas.getContext('2d');

      const bufferCanvas = document.createElement('canvas');
      bufferCanvas.width = 640;
      bufferCanvas.height = 480;
      const bufferCtx = bufferCanvas.getContext('2d');

      const freezeCanvas = document.createElement('canvas');
      freezeCanvas.width = 640;
      freezeCanvas.height = 480;
      const freezeCtx = freezeCanvas.getContext('2d');

      const hiddenVideo = document.createElement('video');
      hiddenVideo.muted = true;
      hiddenVideo.playsInline = true;
      hiddenVideo.autoplay = true;

      let realStream = initialRealStream || null;
      let acquiringReal = false;
      let hardwareUnavailable = false;
      let stopped = false;
      let angle = 0;
      let frameTick = 0;
      let frozenUntilFrame = 0;
      let dropSpinnerUntilFrame = 0;
      let naturalFrozenCaptured = false;
      let freezeWaitStartMs = 0;

      const needsCameraSource = (mode) =>
        mode === 'allow' ||
        mode === 'low-quality' ||
        mode === 'pixelated' ||
        mode === 'noisy' ||
        mode === 'glitch' ||
        mode === 'freeze';

      const attachRealStream = async (stream) => {
        realStream = stream;
        hiddenVideo.srcObject = stream;
        try {
          await hiddenVideo.play();
        } catch (_) {}
      };

      const stopRealStream = () => {
        if (realStream) {
          try {
            realStream.getTracks().forEach((t) => t.stop());
          } catch (_) {}
          realStream = null;
          hiddenVideo.srcObject = null;
        }
      };

      const ensureRealStream = async () => {
        if (stopped || realStream || acquiringReal || hardwareUnavailable) return;
        acquiringReal = true;
        try {
          const s = await acquireHardwareVideoSafely(origGetUserMedia, videoConstraint);
          if (!s) {
            hardwareUnavailable = true;
            return;
          }
          if (stopped || !needsCameraSource(state.cameraMode)) {
            s.getTracks().forEach((t) => t.stop());
          } else {
            await attachRealStream(s);
          }
        } finally {
          acquiringReal = false;
        }
      };

      if (realStream && needsCameraSource(state.cameraMode)) {
        await attachRealStream(realStream);
      } else if (realStream && !needsCameraSource(state.cameraMode)) {
        stopRealStream();
      }

      const drawSourceInto = (targetCtx, w, h) => {
        if (realStream && hiddenVideo.readyState >= 2 && hiddenVideo.videoWidth > 0) {
          targetCtx.drawImage(hiddenVideo, 0, 0, w, h);
        } else {
          drawSyntheticSubjectFrame(targetCtx, w, h, frameTick * 0.033);
        }
      };

      const tick = () => {
        if (stopped || !ctx || !bufferCtx || !freezeCtx) return;
        const mode = state.cameraMode || 'allow';

        frameTick += 1;
        angle = (angle + 0.17) % (Math.PI * 2);

        if (mode === 'loading') {
          stopRealStream();
          drawPureSpinningCircle(ctx, canvas.width, canvas.height, angle);
          return;
        }

        if (mode === 'deny') {
          stopRealStream();
          ctx.fillStyle = '#0B0D12';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          return;
        }

        if (!realStream && !acquiringReal && !hardwareUnavailable) {
          ensureRealStream();
        }

        const w = canvas.width;
        const h = canvas.height;

        const netStutter = (state.tabTools && state.tabTools.networkStutter) || 'off';
        if (netStutter === 'offline') {
          return;
        }
        if (netStutter === 'unstable' && (frameTick % 75) > 52) {
          return;
        }
        if (netStutter === 'slow-2g' && (frameTick % 6) !== 1) {
          return;
        }

        if (mode === 'allow') {
          ctx.filter = 'none';
          ctx.imageSmoothingEnabled = true;
          drawSourceInto(ctx, w, h);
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
          ctx.drawImage(bufferCanvas, 0, 0, blockCols, blockRows, 0, 0, w, h);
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
            ctx.drawImage(bufferCanvas, 0, 0, lowW, lowH, 0, 0, w, h);
            ctx.restore();
          }
          return;
        }

        if (mode === 'noisy') {
          ctx.filter = 'contrast(1.08) saturate(0.82)';
          ctx.imageSmoothingEnabled = true;
          drawSourceInto(ctx, w, h);
          ctx.filter = 'none';

          const imgData = ctx.getImageData(0, 0, w, h);
          const data = imgData.data;
          const stride = 8;
          for (let i = 0; i < data.length; i += stride) {
            const grain = (Math.random() - 0.5) * 95;
            data[i] = Math.max(0, Math.min(255, data[i] + grain));
            data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + grain));
            data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + grain));
          }
          ctx.putImageData(imgData, 0, 0);

          const bandY = (frameTick * 7) % h;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
          ctx.fillRect(0, bandY, w, 14);
          return;
        }

        if (mode === 'glitch') {
          if (frameTick > frozenUntilFrame && frameTick > dropSpinnerUntilFrame) {
            const roll = Math.random();
            if (roll < 0.045) {
              freezeCanvas.width = w;
              freezeCanvas.height = h;
              drawSourceInto(freezeCtx, w, h);
              frozenUntilFrame = frameTick + 18 + Math.floor(Math.random() * 24);
            } else if (roll < 0.068) {
              dropSpinnerUntilFrame = frameTick + 12 + Math.floor(Math.random() * 14);
            }
          }

          if (frameTick <= dropSpinnerUntilFrame) {
            drawPureSpinningCircle(ctx, w, h, angle);
            return;
          }

          if (frameTick <= frozenUntilFrame) {
            ctx.drawImage(freezeCanvas, 0, 0, w, h);
            if (Math.random() < 0.45) {
              const sliceY = Math.floor(Math.random() * (h - 40));
              const sliceH = 12 + Math.floor(Math.random() * 28);
              const shiftX = (Math.random() - 0.5) * 32;
              ctx.drawImage(freezeCanvas, 0, sliceY, w, sliceH, shiftX, sliceY, w, sliceH);
            }
            return;
          }

          drawSourceInto(ctx, w, h);
          return;
        }

        if (mode === 'freeze') {
          const hasLiveHardware = Boolean(
            realStream && hiddenVideo.readyState >= 2 && hiddenVideo.videoWidth > 0
          );
          if (!naturalFrozenCaptured) {
            if (!freezeWaitStartMs) freezeWaitStartMs = Date.now();
            const waitedLongEnough =
              hardwareUnavailable || Date.now() - freezeWaitStartMs > 900;
            if (hasLiveHardware || waitedLongEnough) {
              freezeCanvas.width = w;
              freezeCanvas.height = h;
              drawSourceInto(freezeCtx, w, h);
              naturalFrozenCaptured = true;
            } else {
              drawSourceInto(ctx, w, h);
              return;
            }
          }
          ctx.filter = 'none';
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(freezeCanvas, 0, 0, w, h);
          return;
        }
      };

      tick();
      const timerId = window.setInterval(tick, 33);
      const outStream = canvas.captureStream(30);
      const outTrack = outStream.getVideoTracks()[0];

      patchVideoTrackMetadata(outTrack, () => ({ width: canvas.width, height: canvas.height }));

      const pipeline = {
        onModeChange: () => {
          hardwareUnavailable = false;
          if (state.cameraMode !== 'freeze') {
            naturalFrozenCaptured = false;
            freezeWaitStartMs = 0;
          } else if (!naturalFrozenCaptured) {
            freezeWaitStartMs = 0;
          }
          if (needsCameraSource(state.cameraMode)) {
            ensureRealStream();
          } else {
            stopRealStream();
          }
        },
        destroy: () => {
          if (stopped) return;
          stopped = true;
          window.clearInterval(timerId);
          stopRealStream();
          activeVideoPipelines.delete(pipeline);
        },
      };

      activeVideoPipelines.add(pipeline);

      if (outTrack) {
        const origStop = outTrack.stop.bind(outTrack);
        outTrack.stop = () => {
          pipeline.destroy();
          origStop();
        };
      }

      return outStream;
    };

    const AUDIO_PRESETS = {
      low:    { bits: 8, noiseGain: 0.04,  crackleProb: 0.0022, dropoutProb: 0.05, lowFreq: 320, highFreq: 3000 },
      medium: { bits: 5, noiseGain: 0.095, crackleProb: 0.006,  dropoutProb: 0.14, lowFreq: 380, highFreq: 2400 },
      high:   { bits: 3, noiseGain: 0.17,  crackleProb: 0.015,  dropoutProb: 0.26, lowFreq: 450, highFreq: 1850 },
    };

    const buildBitcrusherCurve = (bits) => {
      const levels = Math.pow(2, bits);
      const curve = new Float32Array(4096);
      for (let i = 0; i < 4096; i++) {
        const x = (i * 2) / 4096 - 1;
        curve[i] = Math.round(x * levels) / levels;
      }
      return curve;
    };

    const buildNoiseBuffer = (ctx, crackleProb) => {
      const noiseLen = ctx.sampleRate * 3;
      const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) {
        let sample = (Math.random() * 2 - 1) * 0.45;
        if (Math.random() < crackleProb) {
          sample += (Math.random() * 2 - 1) * 2.4;
        }
        data[i] = Math.max(-1, Math.min(1, sample));
      }
      return noiseBuf;
    };

    const createLiveAudioPipeline = async (rawStream) => {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {});
      }

      let source;
      let synthOsc = null;
      if (rawStream && rawStream.getAudioTracks().length > 0) {
        source = ctx.createMediaStreamSource(rawStream);
      } else {
        synthOsc = ctx.createOscillator();
        synthOsc.type = 'sawtooth';
        synthOsc.frequency.value = 185;
        const synthGain = ctx.createGain();
        synthGain.gain.value = 0.15;
        synthOsc.connect(synthGain);
        synthOsc.start();
        source = synthGain;
      }

      const destination = ctx.createMediaStreamDestination();
      const cleanGain = ctx.createGain();

      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';

      const shaper = ctx.createWaveShaper();
      const noiseGain = ctx.createGain();
      const dropoutGain = ctx.createGain();
      dropoutGain.gain.value = 1.0;

      const degradedOutGain = ctx.createGain();

      let noiseSource = null;
      let currentPreset = AUDIO_PRESETS[state.micIntensity] || AUDIO_PRESETS.medium;
      let stopped = false;

      const rebuildNoise = (preset) => {
        if (noiseSource) {
          try { noiseSource.stop(); } catch (_) {}
          try { noiseSource.disconnect(); } catch (_) {}
        }
        noiseSource = ctx.createBufferSource();
        noiseSource.buffer = buildNoiseBuffer(ctx, preset.crackleProb);
        noiseSource.loop = true;
        noiseSource.connect(noiseGain);
        noiseSource.start();
      };

      const applyAudioSettings = () => {
        if (stopped) return;
        const p = AUDIO_PRESETS[state.micIntensity] || AUDIO_PRESETS.medium;
        const intensityChanged = p !== currentPreset;
        currentPreset = p;

        highpass.frequency.value = p.lowFreq;
        lowpass.frequency.value = p.highFreq;
        shaper.curve = buildBitcrusherCurve(p.bits);
        noiseGain.gain.value = p.noiseGain;
        if (intensityChanged || !noiseSource) {
          rebuildNoise(p);
        }

        const now = ctx.currentTime;
        if (state.micMode === 'deny') {
          cleanGain.gain.setTargetAtTime(0, now, 0.015);
          degradedOutGain.gain.setTargetAtTime(0, now, 0.015);
        } else if (state.micMode === 'degraded') {
          cleanGain.gain.setTargetAtTime(0, now, 0.015);
          degradedOutGain.gain.setTargetAtTime(1, now, 0.015);
        } else {
          cleanGain.gain.setTargetAtTime(1, now, 0.015);
          degradedOutGain.gain.setTargetAtTime(0, now, 0.015);
        }
      };

      source.connect(cleanGain);
      cleanGain.connect(destination);

      source.connect(highpass);
      highpass.connect(lowpass);
      lowpass.connect(shaper);
      shaper.connect(dropoutGain);
      noiseGain.connect(dropoutGain);
      dropoutGain.connect(degradedOutGain);
      degradedOutGain.connect(destination);

      applyAudioSettings();

      const dropoutInterval = window.setInterval(() => {
        if (stopped) return;
        const netStutter = (state.tabTools && state.tabTools.networkStutter) || 'off';
        if (netStutter === 'offline') {
          const now = ctx.currentTime;
          cleanGain.gain.setTargetAtTime(0, now, 0.01);
          degradedOutGain.gain.setTargetAtTime(0, now, 0.01);
          return;
        }
        if (netStutter === 'unstable' && Math.random() < 0.28) {
          const now = ctx.currentTime;
          const dropDuration = 0.14 + Math.random() * 0.24;
          cleanGain.gain.setValueAtTime(0.02, now);
          cleanGain.gain.setValueAtTime(state.micMode === 'allow' ? 1.0 : 0, now + dropDuration);
          dropoutGain.gain.setValueAtTime(0.04, now);
          dropoutGain.gain.setValueAtTime(1.0, now + dropDuration);
        }
        if (state.micMode !== 'degraded') return;
        if (Math.random() < currentPreset.dropoutProb) {
          const now = ctx.currentTime;
          const dropDuration = 0.06 + Math.random() * 0.16;
          dropoutGain.gain.setValueAtTime(0.06, now);
          dropoutGain.gain.setValueAtTime(1.0, now + dropDuration);
        }
      }, 260);

      const pipeline = {
        onModeChange: () => applyAudioSettings(),
        destroy: () => {
          if (stopped) return;
          stopped = true;
          window.clearInterval(dropoutInterval);
          try { if (noiseSource) noiseSource.stop(); } catch (_) {}
          try { if (synthOsc) synthOsc.stop(); } catch (_) {}
          try { if (rawStream) rawStream.getTracks().forEach((t) => t.stop()); } catch (_) {}
          try { ctx.close(); } catch (_) {}
          activeAudioPipelines.delete(pipeline);
        },
      };

      activeAudioPipelines.add(pipeline);

      const outTrack = destination.stream.getAudioTracks()[0];
      patchAudioTrackMetadata(outTrack);

      if (outTrack) {
        const origStop = outTrack.stop.bind(outTrack);
        outTrack.stop = () => {
          pipeline.destroy();
          origStop();
        };
      }

      return destination.stream;
    };

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      const origGetUserMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);

      navigator.mediaDevices.getUserMedia = async function (constraints) {
        const req = constraints || {};
        const wantsVideo = Boolean(req.video);
        const wantsAudio = Boolean(req.audio);

        if (wantsVideo && state.cameraMode === 'deny') {
          throw new DOMException('Camera access denied by user', 'NotAllowedError');
        }
        if (wantsAudio && state.micMode === 'deny') {
          throw new DOMException('Microphone access denied by user', 'NotAllowedError');
        }

        const combinedTracks = [];

        if (wantsVideo) {
          if (state.cameraMode === 'loading') {
            const loadingVideo = await createLiveVideoPipeline(req.video, origGetUserMedia, null);
            loadingVideo.getVideoTracks().forEach((t) => combinedTracks.push(t));
          } else {
            const realVideo = await acquireHardwareVideoSafely(origGetUserMedia, req.video);
            const liveVideo = await createLiveVideoPipeline(req.video, origGetUserMedia, realVideo);
            liveVideo.getVideoTracks().forEach((t) => combinedTracks.push(t));
          }
        }

        if (wantsAudio) {
          let realAudio = null;
          try {
            realAudio = await origGetUserMedia({ audio: req.audio, video: false });
          } catch (_) {
            try {
              realAudio = await origGetUserMedia({ audio: true, video: false });
            } catch (__) {
              realAudio = null;
            }
          }
          const liveAudio = await createLiveAudioPipeline(realAudio);
          liveAudio.getAudioTracks().forEach((t) => combinedTracks.push(t));
        }

        return new MediaStream(combinedTracks);
      };

      // Always ensure webcam/mic diagnostic sites like webcammictest.com see valid input devices
      if (typeof navigator.mediaDevices.enumerateDevices === 'function') {
        const origEnumerate = navigator.mediaDevices.enumerateDevices.bind(navigator.mediaDevices);
        navigator.mediaDevices.enumerateDevices = async function () {
          let list = [];
          try {
            list = await origEnumerate();
          } catch (_) {
            list = [];
          }
          const result = [...list];
          if (state.cameraMode !== 'deny' && !result.some((d) => d.kind === 'videoinput')) {
            result.push({
              deviceId: VIRTUAL_CAM_ID,
              groupId: 'default-camera-group',
              kind: 'videoinput',
              label: 'Integrated HD Webcam (USB 2.0)',
              toJSON() {
                return {
                  deviceId: this.deviceId,
                  groupId: this.groupId,
                  kind: this.kind,
                  label: this.label,
                };
              },
            });
          }
          if (state.micMode !== 'deny' && !result.some((d) => d.kind === 'audioinput')) {
            result.push({
              deviceId: VIRTUAL_MIC_ID,
              groupId: 'default-mic-group',
              kind: 'audioinput',
              label: 'Internal Microphone Array (High Definition Audio)',
              toJSON() {
                return {
                  deviceId: this.deviceId,
                  groupId: this.groupId,
                  kind: this.kind,
                  label: this.label,
                };
              },
            });
          }
          return result;
        };
      }
    }

    // =========================================================================
    // 4. FORCE DARK MODE & LIVE RUNTIME UPDATES (Electron IPC + Web postMessage)
    // =========================================================================
    const FORCE_DARK_ID = '__sepanj_force_dark_style__';
    const applyForceDark = (enabled) => {
      let styleEl = document.getElementById(FORCE_DARK_ID);
      if (enabled) {
        if (!styleEl) {
          styleEl = document.createElement('style');
          styleEl.id = FORCE_DARK_ID;
          styleEl.textContent = \`
            html {
              filter: invert(0.92) hue-rotate(180deg) !important;
              background: #111318 !important;
            }
            img, video, picture, canvas, iframe, svg image {
              filter: invert(1) hue-rotate(180deg) !important;
            }
          \`;
          (document.head || document.documentElement).appendChild(styleEl);
        }
      } else if (styleEl) {
        styleEl.remove();
      }
    };

    if (state.forceDark) {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => applyForceDark(true), { once: true });
      } else {
        applyForceDark(true);
      }
    }

    // Data Saver DOM Optimizer (lazy images/iframes, block background video/audio autoplay & prefetch links)
    let dataSaverObserver = null;
    const optimizeNodeForDataSaver = (root) => {
      if (!state.dataSaverEnabled || !root || !root.querySelectorAll) return;
      try {
        if (state.dataSaverBlockMediaAutoplay !== false) {
          const mediaEls = root.querySelectorAll('video, audio');
          mediaEls.forEach((el) => {
            if (el.dataset && el.dataset.sepanjUserPlayed === '1') return;
            if (el.autoplay) {
              el.autoplay = false;
              el.removeAttribute('autoplay');
            }
            if (el.preload !== 'none') {
              el.preload = 'none';
            }
            if (!el.paused && el.currentTime < 1.2 && !el.dataset.sepanjUserPlayed) {
              try { el.pause(); } catch (_) {}
            }
            if (!el.dataset.sepanjDsBound) {
              el.dataset.sepanjDsBound = '1';
              el.addEventListener('play', () => {
                el.dataset.sepanjUserPlayed = '1';
              }, { once: true });
            }
          });
        }
        root.querySelectorAll('img:not([loading]), iframe:not([loading])').forEach((el) => {
          try { el.setAttribute('loading', 'lazy'); } catch (_) {}
        });
        root.querySelectorAll('link[rel="prefetch"], link[rel="prerender"]').forEach((el) => {
          try { el.remove(); } catch (_) {}
        });
      } catch (_) {}
    };

    const syncDataSaverDom = () => {
      if (state.dataSaverEnabled) {
        optimizeNodeForDataSaver(document);
        if (!dataSaverObserver && typeof MutationObserver === 'function' && document.documentElement) {
          dataSaverObserver = new MutationObserver((mutations) => {
            if (!state.dataSaverEnabled) return;
            for (const m of mutations) {
              if (m.addedNodes && m.addedNodes.length > 0) {
                optimizeNodeForDataSaver(document);
                break;
              }
            }
          });
          dataSaverObserver.observe(document.documentElement, { childList: true, subtree: true });
        }
      } else if (dataSaverObserver) {
        dataSaverObserver.disconnect();
        dataSaverObserver = null;
      }
    };

    if (state.dataSaverEnabled) {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', syncDataSaverDom, { once: true });
      } else {
        syncDataSaverDom();
      }
    }

    const handleLiveUpdate = (next) => {
      if (!next || typeof next !== 'object') return;
      const prevCam = state.cameraMode;
      const prevMic = state.micMode;
      const prevMicInt = state.micIntensity;

      Object.assign(state, next);
      if (next.spoof) applySpoof(next.spoof);
      if (typeof next.forceDark === 'boolean') applyForceDark(next.forceDark);
      if (typeof next.dataSaverEnabled === 'boolean' || typeof next.dataSaverBlockMediaAutoplay === 'boolean') {
        syncDataSaverDom();
      }

      if (typeof next.cameraMode === 'string' && next.cameraMode !== prevCam) {
        activeVideoPipelines.forEach((p) => p.onModeChange());
      }

      if (
        (typeof next.micMode === 'string' && next.micMode !== prevMic) ||
        (typeof next.micIntensity === 'string' && next.micIntensity !== prevMicInt)
      ) {
        activeAudioPipelines.forEach((p) => p.onModeChange());
      }
    };

    window.addEventListener('__sepanj_config_update__', (ev) => {
      handleLiveUpdate(ev.detail || {});
    });

    window.addEventListener('message', (ev) => {
      if (ev.data && ev.data.type === 'sepanj:media-config') {
        handleLiveUpdate(ev.data.payload || {});
      }
      if (ev.data && ev.data.type === 'sepanj:tab-tools') {
        applyTabTools(ev.data.payload || {});
      }
      if (ev.data && ev.data.type === 'sepanj:autofill-credentials' && ev.data.payload) {
        applyCredentialAutofill(ev.data.payload, true);
      }
    });

    // =========================================================================
    // 4B. POWER PAGE TOOLS (Unlock Copy, Element Zapper, Video Speed + PiP,
    //     Timer Accelerator, Asset Grabber, Fake Per-Tab Network Stutter)
    // =========================================================================
    const tabTools = Object.assign({
      unlockCopy: false,
      zapperActive: false,
      videoSpeed: 1,
      timerSpeed: 1,
      networkStutter: 'off',
      volumeBoost: 100,
      voiceClarity: false,
      audioTap: false,
    }, state.tabTools || {});
    state.tabTools = tabTools;

    // 4B-1. Unlock Copy, Text Selection & Right-Click
    const UNLOCK_STYLE_ID = '__sepanj_unlock_copy_style__';
    const COPY_EVENTS = new Set(['copy', 'cut', 'contextmenu', 'selectstart', 'dragstart']);
    let preventDefaultPatched = false;

    const patchEventPreventDefault = () => {
      if (preventDefaultPatched) return;
      preventDefaultPatched = true;
      const origPrevent = Event.prototype.preventDefault;
      Event.prototype.preventDefault = function () {
        if (tabTools.unlockCopy && COPY_EVENTS.has(this.type)) {
          return;
        }
        return origPrevent.apply(this, arguments);
      };
    };

    const scrubCopyLocksInDom = () => {
      try {
        [window, document, document.documentElement, document.body].forEach((t) => {
          if (!t) return;
          ['oncopy', 'oncut', 'oncontextmenu', 'onselectstart', 'ondragstart'].forEach((prop) => {
            try { t[prop] = null; } catch (_) {}
          });
        });
        document.querySelectorAll('[oncontextmenu],[onselectstart],[oncopy],[ondragstart]').forEach((el) => {
          el.removeAttribute('oncontextmenu');
          el.removeAttribute('onselectstart');
          el.removeAttribute('oncopy');
          el.removeAttribute('ondragstart');
        });
      } catch (_) {}
    };

    const applyUnlockCopy = (enabled) => {
      tabTools.unlockCopy = Boolean(enabled);
      if (tabTools.unlockCopy) patchEventPreventDefault();
      let st = document.getElementById(UNLOCK_STYLE_ID);
      if (tabTools.unlockCopy) {
        if (!st && (document.head || document.documentElement)) {
          st = document.createElement('style');
          st.id = UNLOCK_STYLE_ID;
          st.textContent = '*,*::before,*::after{-webkit-user-select:text!important;user-select:text!important;-webkit-touch-callout:default!important;}';
          (document.head || document.documentElement).appendChild(st);
        }
        scrubCopyLocksInDom();
      } else if (st) {
        st.remove();
      }
    };

    // 4B-2. Interactive Element Zapper (Anti-Overlay / Ad & Scroll Lock Remover)
    let zapHighlightEl = null;
    let zapHudEl = null;
    let zapHoveredTarget = null;
    const zappedHistory = [];

    const unlockPageScroll = () => {
      try {
        [document.documentElement, document.body].forEach((el) => {
          if (!el) return;
          el.style.setProperty('overflow', 'auto', 'important');
          el.style.setProperty('overflow-y', 'auto', 'important');
          if (window.getComputedStyle(el).position === 'fixed') {
            el.style.setProperty('position', 'static', 'important');
          }
        });
      } catch (_) {}
    };

    const notifyZapperExited = () => {
      try {
        window.dispatchEvent(new CustomEvent('__sepanj_zapper_exited__'));
        if (state.isCompatProxy && window.parent && window.parent !== window) {
          window.parent.postMessage({ type: 'sepanj:zapper-exited' }, '*');
        }
      } catch (_) {}
    };

    const onZapMouseMove = (ev) => {
      if (!tabTools.zapperActive || !zapHighlightEl) return;
      const target = ev.target;
      if (!target || target === zapHighlightEl || (zapHudEl && zapHudEl.contains(target))) {
        return;
      }
      if (target === document.documentElement || target === document.body) {
        zapHighlightEl.style.display = 'none';
        zapHoveredTarget = null;
        return;
      }
      zapHoveredTarget = target;
      const rect = target.getBoundingClientRect();
      zapHighlightEl.style.display = 'block';
      zapHighlightEl.style.left = rect.left + 'px';
      zapHighlightEl.style.top = rect.top + 'px';
      zapHighlightEl.style.width = Math.max(4, rect.width) + 'px';
      zapHighlightEl.style.height = Math.max(4, rect.height) + 'px';
    };

    const onZapClick = (ev) => {
      if (!tabTools.zapperActive) return;
      const target = ev.target;
      if (zapHudEl && zapHudEl.contains(target)) return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      const victim = zapHoveredTarget || target;
      if (victim && victim !== document.documentElement && victim !== document.body && victim !== zapHighlightEl) {
        zappedHistory.push({ el: victim, prevDisplay: victim.style.display });
        victim.style.setProperty('display', 'none', 'important');
        unlockPageScroll();
        if (zapHighlightEl) zapHighlightEl.style.display = 'none';
      }
    };

    const onZapKeyDown = (ev) => {
      if (tabTools.zapperActive && ev.key === 'Escape') {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        setZapperActive(false);
        notifyZapperExited();
      }
    };

    const setZapperActive = (active) => {
      const next = Boolean(active);
      if (next === tabTools.zapperActive && Boolean(zapHudEl) === next) return;
      tabTools.zapperActive = next;
      if (next) {
        if (!zapHighlightEl && document.documentElement) {
          zapHighlightEl = document.createElement('div');
          zapHighlightEl.id = '__sepanj_zap_box__';
          zapHighlightEl.style.cssText = 'position:fixed;z-index:2147483645;pointer-events:none;border:2px dashed #f43f5e;background:rgba(244,63,94,0.16);border-radius:6px;display:none;box-shadow:0 0 0 9999px rgba(0,0,0,0.04);transition:all 60ms ease;';
          document.documentElement.appendChild(zapHighlightEl);
        }
        if (!zapHudEl && document.documentElement) {
          zapHudEl = document.createElement('div');
          zapHudEl.id = '__sepanj_zap_hud__';
          zapHudEl.setAttribute('dir', 'rtl');
          zapHudEl.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:2147483647;display:flex;align-items:center;gap:8px;background:#181B22;color:#fff;border:1px solid rgba(244,63,94,0.55);border-radius:12px;padding:7px 12px;font-family:Vazirmatn,Tahoma,sans-serif;font-size:12px;box-shadow:0 12px 30px rgba(0,0,0,0.35);';
          zapHudEl.innerHTML = '<span style="width:8px;height:8px;border-radius:99px;background:#f43f5e;display:inline-block;"></span><span>روی هر تبلیغ یا پنجره مزاحم کلیک کنید تا حذف شود</span><button type="button" data-act="undo" style="background:#334155;color:#fff;border:0;border-radius:7px;padding:3px 8px;cursor:pointer;font-size:11px;">بازگردانی</button><button type="button" data-act="scroll" style="background:#4f46e5;color:#fff;border:0;border-radius:7px;padding:3px 8px;cursor:pointer;font-size:11px;">آزادسازی اسکرول</button><button type="button" data-act="exit" style="background:#e11d48;color:#fff;border:0;border-radius:7px;padding:3px 8px;cursor:pointer;font-size:11px;">خروج (Esc)</button>';
          zapHudEl.addEventListener('click', (e) => {
            e.stopPropagation();
            const btn = e.target && e.target.closest ? e.target.closest('button[data-act]') : null;
            if (!btn) return;
            const act = btn.getAttribute('data-act');
            if (act === 'undo') {
              const last = zappedHistory.pop();
              if (last && last.el) {
                if (last.prevDisplay) last.el.style.display = last.prevDisplay;
                else last.el.style.removeProperty('display');
              }
            } else if (act === 'scroll') {
              unlockPageScroll();
            } else if (act === 'exit') {
              setZapperActive(false);
              notifyZapperExited();
            }
          });
          document.documentElement.appendChild(zapHudEl);
        }
        origETAdd.call(document, 'mousemove', onZapMouseMove, true);
        origETAdd.call(document, 'click', onZapClick, true);
        origETAdd.call(window, 'keydown', onZapKeyDown, true);
      } else {
        origETRemove.call(document, 'mousemove', onZapMouseMove, true);
        origETRemove.call(document, 'click', onZapClick, true);
        origETRemove.call(window, 'keydown', onZapKeyDown, true);
        if (zapHighlightEl) { zapHighlightEl.remove(); zapHighlightEl = null; }
        if (zapHudEl) { zapHudEl.remove(); zapHudEl = null; }
        zapHoveredTarget = null;
      }
    };

    // 4B-3. Video Speed Booster (up to 8x) & Force Picture-in-Picture
    let videoBoostTimer = null;
    const syncVideoPlaybackRate = () => {
      const rate = Math.max(0.25, Math.min(8, Number(tabTools.videoSpeed) || 1));
      try {
        document.querySelectorAll('video').forEach((v) => {
          if (Math.abs(v.playbackRate - rate) > 0.01) {
            v.playbackRate = rate;
          }
          if (!v.dataset.sepanjSpeedBound) {
            v.dataset.sepanjSpeedBound = '1';
            v.addEventListener('ratechange', () => {
              const wanted = Math.max(0.25, Math.min(8, Number(tabTools.videoSpeed) || 1));
              if (wanted !== 1 && Math.abs(v.playbackRate - wanted) > 0.01) {
                v.playbackRate = wanted;
              }
            });
          }
        });
      } catch (_) {}
    };

    const applyVideoSpeed = (speed) => {
      tabTools.videoSpeed = Math.max(0.25, Math.min(8, Number(speed) || 1));
      syncVideoPlaybackRate();
      if (tabTools.videoSpeed !== 1 && !videoBoostTimer) {
        videoBoostTimer = window.setInterval(syncVideoPlaybackRate, 800);
      } else if (tabTools.videoSpeed === 1 && videoBoostTimer) {
        window.clearInterval(videoBoostTimer);
        videoBoostTimer = null;
      }
    };

    const forcePip = async () => {
      try {
        const videos = Array.from(document.querySelectorAll('video'));
        if (videos.length === 0) {
          return { ok: false, message: 'هیچ ویدیویی در این صفحه پیدا نشد.' };
        }
        videos.sort((a, b) => {
          const areaA = (a.clientWidth || 0) * (a.clientHeight || 0) + (a.paused ? 0 : 1000000);
          const areaB = (b.clientWidth || 0) * (b.clientHeight || 0) + (b.paused ? 0 : 1000000);
          return areaB - areaA;
        });
        const target = videos[0];
        target.disablePictureInPicture = false;
        target.removeAttribute('disablepictureinpicture');
        if (document.pictureInPictureElement === target) {
          await document.exitPictureInPicture();
          return { ok: true, message: 'حالت پنجره شناور بسته شد.' };
        }
        await target.requestPictureInPicture();
        return { ok: true, message: 'ویدیو در پنجره شناور (Picture-in-Picture) باز شد.' };
      } catch (err) {
        return {
          ok: false,
          message: 'برای فعال شدن پنجره شناور، ابتدا پخش ویدیو را یک بار شروع کنید.',
        };
      }
    };

    // 4B-4. Timer Accelerator (Fast-Forward Page Countdown Timers)
    const origDateNow = Date.now.bind(Date);
    const origPerfNow = typeof performance !== 'undefined' && performance.now ? performance.now.bind(performance) : () => origDateNow();
    const origSetTimeout = window.setTimeout.bind(window);
    const origSetInterval = window.setInterval.bind(window);
    let realDateBase = origDateNow();
    let virtualDateBase = realDateBase;
    let realPerfBase = origPerfNow();
    let virtualPerfBase = realPerfBase;

    const getVirtualDateNow = () =>
      Math.round(virtualDateBase + (origDateNow() - realDateBase) * tabTools.timerSpeed);
    const getVirtualPerfNow = () =>
      virtualPerfBase + (origPerfNow() - realPerfBase) * tabTools.timerSpeed;

    Date.now = () => (tabTools.timerSpeed === 1 ? origDateNow() : getVirtualDateNow());
    if (typeof performance !== 'undefined' && performance.now) {
      try {
        performance.now = () => (tabTools.timerSpeed === 1 ? origPerfNow() : getVirtualPerfNow());
      } catch (_) {}
    }

    window.setTimeout = function (fn, delay) {
      const args = Array.prototype.slice.call(arguments, 2);
      const ms = Number(delay) || 0;
      const scaled =
        tabTools.timerSpeed > 1 && ms >= 50
          ? Math.max(10, Math.round(ms / tabTools.timerSpeed))
          : delay;
      return origSetTimeout.apply(window, [fn, scaled].concat(args));
    };

    window.setInterval = function (fn, delay) {
      const args = Array.prototype.slice.call(arguments, 2);
      const ms = Number(delay) || 0;
      const scaled =
        tabTools.timerSpeed > 1 && ms >= 60
          ? Math.max(25, Math.round(ms / tabTools.timerSpeed))
          : delay;
      return origSetInterval.apply(window, [fn, scaled].concat(args));
    };

    const applyTimerSpeed = (speed) => {
      const next = Math.max(1, Math.min(10, Number(speed) || 1));
      virtualDateBase = getVirtualDateNow();
      realDateBase = origDateNow();
      virtualPerfBase = getVirtualPerfNow();
      realPerfBase = origPerfNow();
      tabTools.timerSpeed = next;
    };

    // 4B-5. Page Media & Asset Grabber
    const extractAssets = () => {
      const images = [];
      const pdfs = [];
      const media = [];
      const links = [];
      const seen = new Set();

      const addUnique = (list, item, limit) => {
        if (list.length >= limit || !item.url || seen.has(item.kind + ':' + item.url)) return;
        seen.add(item.kind + ':' + item.url);
        list.push(item);
      };

      try {
        document.querySelectorAll('img').forEach((img, idx) => {
          const url = img.currentSrc || img.src;
          if (!url || url.startsWith('data:image/svg+xml') && url.length < 180) return;
          const dims = img.naturalWidth ? img.naturalWidth + '×' + img.naturalHeight : '';
          addUnique(images, {
            id: 'img-' + idx,
            kind: 'image',
            url,
            label: (img.alt || url.split('/').pop() || 'تصویر').slice(0, 80),
            meta: dims,
          }, 120);
        });

        document.querySelectorAll('video, audio, source').forEach((el, idx) => {
          const url = el.currentSrc || el.src || el.getAttribute('src');
          if (!url) return;
          addUnique(media, {
            id: 'med-' + idx,
            kind: 'media',
            url,
            label: (url.split('/').pop() || 'فایل رسانه').slice(0, 80),
            meta: el.tagName.toLowerCase(),
          }, 40);
        });

        const docExtRe = /\\.(pdf|docx?|xlsx?|pptx?|zip|rar|7z|epub|csv)(\\?.*)?$/i;
        document.querySelectorAll('a[href], embed[src], iframe[src]').forEach((el, idx) => {
          const raw = el.href || el.src || el.getAttribute('href') || el.getAttribute('src');
          if (!raw) return;
          const lowerRaw = String(raw).trim().toLowerCase();
          if (
            lowerRaw.startsWith('javascript:') ||
            lowerRaw.startsWith('vbscript:') ||
            lowerRaw.startsWith('data:text/html') ||
            lowerRaw.startsWith('#')
          ) {
            return;
          }
          let absUrl = raw;
          try { absUrl = new URL(raw, window.location.href).toString(); } catch (_) {}
          const text = (el.textContent || '').trim() || absUrl.split('/').pop() || absUrl;
          if (docExtRe.test(absUrl)) {
            const ext = (absUrl.match(docExtRe)?.[1] || 'FILE').toUpperCase();
            addUnique(pdfs, {
              id: 'doc-' + idx,
              kind: 'pdf',
              url: absUrl,
              label: text.slice(0, 90),
              meta: ext,
            }, 60);
          } else if (el.tagName === 'A') {
            addUnique(links, {
              id: 'lnk-' + idx,
              kind: 'link',
              url: absUrl,
              label: text.slice(0, 90),
            }, 120);
          }
        });
      } catch (_) {}

      return { images, pdfs, media, links };
    };

    // 4B-6. Fake Per-Tab Network Stutter (navigator.onLine + navigator.connection + Fetch/XHR jitter)
    let networkPatchInstalled = false;
    const installNetworkStutterPatch = () => {
      if (networkPatchInstalled) return;
      networkPatchInstalled = true;

      try {
        Object.defineProperty(Navigator.prototype, 'onLine', {
          get: () => tabTools.networkStutter !== 'offline',
          configurable: true,
        });
      } catch (_) {}

      try {
        const origConnDesc = Object.getOwnPropertyDescriptor(Navigator.prototype, 'connection');
        const origConn = origConnDesc?.get ? origConnDesc.get.call(navigator) : navigator.connection;
        Object.defineProperty(Navigator.prototype, 'connection', {
          get: () => {
            if (tabTools.networkStutter === 'off' && origConn) return origConn;
            return {
              effectiveType: tabTools.networkStutter === 'offline' ? 'slow-2g' : '2g',
              downlink: tabTools.networkStutter === 'offline' ? 0 : tabTools.networkStutter === 'slow-2g' ? 0.08 : 0.15,
              rtt: tabTools.networkStutter === 'offline' ? 0 : 1400,
              saveData: true,
              onchange: null,
              addEventListener() {},
              removeEventListener() {},
            };
          },
          configurable: true,
        });
      } catch (_) {}

      if (typeof window.fetch === 'function') {
        const origFetch = window.fetch.bind(window);
        window.fetch = async function () {
          const mode = tabTools.networkStutter;
          if (mode === 'offline') {
            throw new TypeError('Failed to fetch');
          }
          if (mode === 'slow-2g') {
            await new Promise((r) => origSetTimeout(r, 1100 + Math.random() * 800));
          } else if (mode === 'unstable') {
            await new Promise((r) => origSetTimeout(r, 750 + Math.random() * 1900));
            if (Math.random() < 0.25) {
              throw new TypeError('NetworkError when attempting to fetch resource.');
            }
          }
          return origFetch.apply(window, arguments);
        };
      }

      if (typeof XMLHttpRequest !== 'undefined') {
        const origXhrSend = XMLHttpRequest.prototype.send;
        XMLHttpRequest.prototype.send = function () {
          const xhr = this;
          const args = arguments;
          const mode = tabTools.networkStutter;
          if (mode === 'off') {
            return origXhrSend.apply(xhr, args);
          }
          if (mode === 'offline') {
            origSetTimeout(() => {
              try { xhr.dispatchEvent(new ProgressEvent('error')); } catch (_) {}
            }, 40);
            return;
          }
          const delay = mode === 'slow-2g' ? 1200 : 800 + Math.random() * 1800;
          origSetTimeout(() => origXhrSend.apply(xhr, args), delay);
        };
      }
    };

    const applyNetworkStutter = (mode) => {
      const prev = tabTools.networkStutter;
      const next = mode || 'off';
      tabTools.networkStutter = next;
      if (next !== 'off') {
        installNetworkStutterPatch();
      }
      if (next === 'offline' && prev !== 'offline') {
        try { window.dispatchEvent(new Event('offline')); } catch (_) {}
      } else if (next !== 'offline' && prev === 'offline') {
        try { window.dispatchEvent(new Event('online')); } catch (_) {}
      }
    };

    // 4B-7. Per-Tab Volume Booster (100%-400%), Voice Clarity EQ & Rolling Replay Audio Tap
    let boostCtx = null;
    let audioEnhanceTimer = null;
    let tapBusNode = null;
    let tapProcessorNode = null;
    let tapZeroGainNode = null;
    const TAP_CHUNK_SAMPLES = 2400;
    const tapSampleBuf = new Int16Array(TAP_CHUNK_SAMPLES);
    let tapSamplePos = 0;
    const mediaAudioChains = new WeakMap();
    const enhancedStreamEls = new Set();

    const flushAudioTapBuffer = (sampleRate) => {
      if (tapSamplePos <= 0) return;
      try {
        const bytes = new Uint8Array(tapSampleBuf.buffer, 0, tapSamplePos * 2);
        let bin = '';
        for (let i = 0; i < bytes.length; i += 1) {
          bin += String.fromCharCode(bytes[i]);
        }
        const b64 = btoa(bin);
        const detail = { b64, sampleRate };
        window.dispatchEvent(new CustomEvent('__sepanj_replay_audio__', { detail }));
        if (state.isCompatProxy && window.parent && window.parent !== window) {
          try {
            window.parent.postMessage({ type: 'sepanj:replay-audio', payload: detail }, '*');
          } catch (_) {}
        }
      } catch (_) {}
      tapSamplePos = 0;
    };

    const ensureAudioTapPipeline = (ctx) => {
      if (!ctx || tapBusNode) return tapBusNode;
      try {
        tapBusNode = ctx.createGain();
        tapBusNode.gain.value = 1;
        tapProcessorNode = ctx.createScriptProcessor(2048, 1, 1);
        tapZeroGainNode = ctx.createGain();
        tapZeroGainNode.gain.value = 0;
        tapProcessorNode.onaudioprocess = (ev) => {
          if (!tabTools.audioTap) {
            tapSamplePos = 0;
            return;
          }
          const input = ev.inputBuffer.getChannelData(0);
          const inRate = ctx.sampleRate || 48000;
          const step = inRate >= 40000 ? 2 : 1;
          const outRate = Math.round(inRate / step);
          const len = Math.floor(input.length / step);
          for (let i = 0; i < len; i += 1) {
            const clamped = Math.max(-1, Math.min(1, input[i * step]));
            tapSampleBuf[tapSamplePos++] =
              clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767);
            if (tapSamplePos >= TAP_CHUNK_SAMPLES) {
              flushAudioTapBuffer(outRate);
            }
          }
        };
        tapBusNode.connect(tapProcessorNode);
        tapProcessorNode.connect(tapZeroGainNode);
        tapZeroGainNode.connect(ctx.destination);
      } catch (_) {
        tapBusNode = null;
      }
      return tapBusNode;
    };

    const ensureBoostCtx = () => {
      if (!boostCtx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        boostCtx = new AudioCtx();
      }
      if (boostCtx.state === 'suspended') {
        boostCtx.resume().catch(() => {});
      }
      return boostCtx;
    };

    const audioTestableCache = new WeakMap();
    const isElementAudioTestable = (el) => {
      if (!el) return false;
      if (el.srcObject && typeof el.srcObject.getAudioTracks === 'function') {
        const tracks = el.srcObject.getAudioTracks();
        return tracks.some((t) => t.readyState === 'live' && t.label !== 'Internal Microphone Array (High Definition Audio)');
      }
      const src = el.currentSrc || el.src || '';
      if (!src) return false;
      if (src.startsWith('blob:') || src.startsWith('data:')) return true;
      try {
        const parsed = new URL(src, window.location.href);
        if (parsed.origin === window.location.origin) return true;
      } catch (_) {}
      const cached = audioTestableCache.get(el);
      if (cached && cached.src === src) return cached.ok;
      if (typeof el.captureStream === 'function') {
        try {
          const testStream = el.captureStream();
          if (testStream && typeof testStream.getTracks === 'function') {
            testStream.getTracks().forEach((t) => {
              try { t.stop(); } catch (_) {}
            });
          }
          audioTestableCache.set(el, { src, ok: true });
          return true;
        } catch (_) {
          audioTestableCache.set(el, { src, ok: false });
          return false;
        }
      }
      audioTestableCache.set(el, { src, ok: false });
      return false;
    };

    const updateChainNodes = (chain, ctx, isEnhancerActive) => {
      const clarity = Boolean(tabTools.voiceClarity);
      const rawGain = Math.max(0.25, Math.min(4.0, (Number(tabTools.volumeBoost) || 100) / 100));
      // For MediaStream (WebRTC) elements, once enhancer turns off we unmute the <video>/<audio>
      // element itself, so mute the Web Audio branch to avoid double playback/echo.
      const gainVal = chain.hasStream && !isEnhancerActive ? 0 : rawGain;
      const now = ctx.currentTime;

      chain.highpass.frequency.setTargetAtTime(clarity ? 210 : 10, now, 0.02);
      chain.speechBoost.gain.setTargetAtTime(clarity ? 7.5 : 0, now, 0.02);
      chain.deHiss.frequency.setTargetAtTime(clarity ? 6500 : 20000, now, 0.02);
      chain.compressor.threshold.setTargetAtTime(clarity ? -24 : -3, now, 0.02);
      chain.compressor.ratio.setTargetAtTime(clarity ? 6 : 3, now, 0.02);
      chain.gainNode.gain.setTargetAtTime(gainVal, now, 0.02);

      if (tabTools.audioTap && !chain.connectedToTap) {
        const bus = ensureAudioTapPipeline(ctx);
        if (bus) {
          try {
            chain.compressor.connect(bus);
            chain.connectedToTap = true;
          } catch (_) {}
        }
      } else if (!tabTools.audioTap && chain.connectedToTap && tapBusNode) {
        try {
          chain.compressor.disconnect(tapBusNode);
        } catch (_) {}
        chain.connectedToTap = false;
      }
    };

    const syncPageAudioEnhancer = () => {
      const activeBoost = Math.max(100, Math.min(400, Number(tabTools.volumeBoost) || 100));
      const clarity = Boolean(tabTools.voiceClarity);
      const tapActive = Boolean(tabTools.audioTap);
      const isEnhancerActive = activeBoost > 100 || clarity || tapActive;

      enhancedStreamEls.forEach((el) => {
        try {
          if (!el.isConnected) {
            enhancedStreamEls.delete(el);
            return;
          }
          if (!isEnhancerActive && el.dataset && el.dataset.sepanjMutedForBoost === '1') {
            el.muted = false;
            delete el.dataset.sepanjMutedForBoost;
          }
        } catch (_) {}
      });

      if (!isEnhancerActive && !boostCtx) return;
      const ctx = ensureBoostCtx();
      if (!ctx) return;

      try {
        document.querySelectorAll('video, audio').forEach((el) => {
          const hasStream = Boolean(
            el.srcObject && typeof el.srcObject.getAudioTracks === 'function' && el.srcObject.getAudioTracks().length > 0
          );
          let entry = mediaAudioChains.get(el);

          if (!entry) {
            if (!isEnhancerActive) return;
            // Do not accidentally unmute/amplify intentionally muted elements (like local self-preview)
            if (el.muted && !el.dataset?.sepanjMutedForBoost) return;
            if (!isElementAudioTestable(el)) return;

            try {
              let source;
              let streamRef = null;
              if (hasStream) {
                streamRef = el.srcObject;
                source = ctx.createMediaStreamSource(streamRef);
                if (ctx.state === 'running') {
                  el.dataset.sepanjMutedForBoost = '1';
                  el.muted = true;
                }
                enhancedStreamEls.add(el);
              } else {
                source = ctx.createMediaElementSource(el);
              }

              const highpass = ctx.createBiquadFilter();
              highpass.type = 'highpass';
              highpass.Q.value = 0.7;

              const speechBoost = ctx.createBiquadFilter();
              speechBoost.type = 'peaking';
              speechBoost.frequency.value = 2400;
              speechBoost.Q.value = 1.1;

              const deHiss = ctx.createBiquadFilter();
              deHiss.type = 'lowpass';
              deHiss.Q.value = 0.7;

              const compressor = ctx.createDynamicsCompressor();
              compressor.knee.value = 16;
              compressor.attack.value = 0.005;
              compressor.release.value = 0.15;

              const gainNode = ctx.createGain();

              source.connect(highpass);
              highpass.connect(speechBoost);
              speechBoost.connect(deHiss);
              deHiss.connect(compressor);
              compressor.connect(gainNode);
              gainNode.connect(ctx.destination);

              entry = {
                source,
                streamRef,
                hasStream,
                highpass,
                speechBoost,
                deHiss,
                compressor,
                gainNode,
                connectedToTap: false,
              };
              mediaAudioChains.set(el, entry);
            } catch (_) {
              return;
            }
          } else {
            if (hasStream && entry.streamRef !== el.srcObject) {
              try { entry.source.disconnect(); } catch (_) {}
              try {
                entry.streamRef = el.srcObject;
                entry.source = ctx.createMediaStreamSource(entry.streamRef);
                entry.source.connect(entry.highpass);
              } catch (_) {}
            }
            if (entry.hasStream) {
              if (isEnhancerActive && ctx.state === 'running') {
                el.dataset.sepanjMutedForBoost = '1';
                el.muted = true;
              } else if (el.dataset && el.dataset.sepanjMutedForBoost === '1') {
                el.muted = false;
                delete el.dataset.sepanjMutedForBoost;
              }
            }
          }

          if (entry) {
            updateChainNodes(entry, ctx, isEnhancerActive);
          }
        });
      } catch (_) {}
    };

    const applyAudioEnhancement = (patch) => {
      if (typeof patch.volumeBoost === 'number') {
        tabTools.volumeBoost = Math.max(100, Math.min(400, Math.round(patch.volumeBoost)));
      }
      if (typeof patch.voiceClarity === 'boolean') {
        tabTools.voiceClarity = patch.voiceClarity;
      }
      if (typeof patch.audioTap === 'boolean') {
        tabTools.audioTap = patch.audioTap;
        if (!patch.audioTap) tapSamplePos = 0;
      }
      syncPageAudioEnhancer();
      const needed = tabTools.volumeBoost > 100 || tabTools.voiceClarity || Boolean(tabTools.audioTap);
      if (needed && !audioEnhanceTimer) {
        audioEnhanceTimer = origSetInterval(syncPageAudioEnhancer, 1000);
      } else if (!needed && audioEnhanceTimer) {
        window.clearInterval(audioEnhanceTimer);
        audioEnhanceTimer = null;
      }
    };

    // 4B-8. Clean Article & Distraction-Free Reader Extractor
    const extractCleanArticle = () => {
      const stripSelectors =
        'script,style,noscript,iframe,nav,header,footer,aside,.sidebar,.ads,.advertisement,[role="navigation"],[role="banner"],[role="complementary"],.comments,#comments,.share,.social,.cookie,.popup,.modal';

      const scoreCandidate = (el) => {
        if (!el || !el.textContent) return 0;
        const pCount = el.querySelectorAll ? el.querySelectorAll('p').length : 0;
        const textLen = el.textContent.replace(/\\s+/g, ' ').trim().length;
        const linkLen = Array.from(el.querySelectorAll ? el.querySelectorAll('a') : []).reduce(
          (sum, a) => sum + (a.textContent || '').trim().length,
          0
        );
        const densityPenalty = linkLen / Math.max(1, textLen);
        if (densityPenalty > 0.55) return textLen * 0.2;
        return textLen + pCount * 140;
      };

      const selectors = [
        'article',
        '[role="main"] article',
        'main article',
        'main',
        '[role="main"]',
        '.post-content',
        '.article-content',
        '.article-body',
        '.entry-content',
        '#content',
      ];
      let bestRoot = null;
      let bestScore = 0;

      for (const sel of selectors) {
        document.querySelectorAll(sel).forEach((el) => {
          const s = scoreCandidate(el);
          if (s > bestScore) {
            bestScore = s;
            bestRoot = el;
          }
        });
      }

      if (!bestRoot || bestScore < 200) {
        document.querySelectorAll('section, div').forEach((el) => {
          if (el.children.length > 60) return;
          const s = scoreCandidate(el);
          if (s > bestScore) {
            bestScore = s;
            bestRoot = el;
          }
        });
      }

      const sourceEl = (bestRoot || document.body || document.documentElement).cloneNode(true);
      try {
        sourceEl.querySelectorAll(stripSelectors).forEach((n) => n.remove());
      } catch (_) {}

      const blocks = [];
      const seenText = new Set();
      let wordCount = 0;

      const pushText = (txt) => {
        const clean = String(txt || '').replace(/\\s+/g, ' ').trim();
        if (!clean || clean.length < 2) return null;
        if (seenText.has(clean)) return null;
        seenText.add(clean);
        wordCount += clean.split(/\\s+/).length;
        return clean;
      };

      const walk = (node) => {
        if (!node || node.nodeType !== 1) return;
        const tag = node.tagName.toLowerCase();
        if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4') {
          const t = pushText(node.textContent);
          if (t) blocks.push({ type: 'heading', level: Number(tag[1]), text: t });
          return;
        }
        if (tag === 'blockquote') {
          const t = pushText(node.textContent);
          if (t) blocks.push({ type: 'quote', text: t });
          return;
        }
        if (tag === 'pre') {
          const rawCode = String(node.textContent || '').trim();
          if (rawCode && !seenText.has(rawCode)) {
            seenText.add(rawCode);
            wordCount += rawCode.split(/\\s+/).length;
            blocks.push({ type: 'code', text: rawCode.slice(0, 6000) });
          }
          return;
        }
        if (tag === 'ul' || tag === 'ol') {
          const items = [];
          node.querySelectorAll(':scope > li').forEach((li) => {
            const t = pushText(li.textContent);
            if (t) items.push(t);
          });
          if (items.length > 0) blocks.push({ type: 'list', items });
          return;
        }
        if (tag === 'img') {
          const rawSrc = node.getAttribute('src') || node.currentSrc || '';
          if (rawSrc && !rawSrc.startsWith('data:image/svg') && !/spacer|pixel|1x1/i.test(rawSrc)) {
            try {
              const abs = new URL(rawSrc, window.location.href).href;
              if (abs.startsWith('http://') || abs.startsWith('https://')) {
                blocks.push({ type: 'image', src: abs, alt: (node.alt || '').trim() });
              }
            } catch (_) {}
          }
          return;
        }
        if (tag === 'p') {
          const nestedImg = node.querySelector('img');
          if (nestedImg) walk(nestedImg);
          const t = pushText(node.textContent);
          if (t) blocks.push({ type: 'paragraph', text: t });
          return;
        }
        if (node.children && node.children.length > 0) {
          Array.from(node.children).forEach((child) => walk(child));
        } else if (tag === 'div' || tag === 'section' || tag === 'figcaption') {
          const t = pushText(node.textContent);
          if (t && t.length > 35) blocks.push({ type: 'paragraph', text: t });
        }
      };

      walk(sourceEl);

      if (blocks.length === 0) {
        const fallbackText = String((document.body && document.body.innerText) || '').trim();
        fallbackText.split(/\\n{2,}/).slice(0, 80).forEach((chunk) => {
          const t = pushText(chunk);
          if (t) blocks.push({ type: 'paragraph', text: t });
        });
      }

      const metaTitle =
        document.querySelector('meta[property="og:title"]')?.content ||
        document.querySelector('h1')?.textContent ||
        document.title ||
        'مقاله صفحه';
      const byline =
        document.querySelector('meta[name="author"]')?.content ||
        document.querySelector('[rel="author"], .author, .byline')?.textContent ||
        '';
      const siteName =
        document.querySelector('meta[property="og:site_name"]')?.content ||
        window.location.hostname;

      const sampleStr = (metaTitle + ' ' + blocks.slice(0, 4).map((b) => b.text || '').join(' '));
      const persianChars = (sampleStr.match(/[\\u0600-\\u06FF]/g) || []).length;
      const htmlDir = (document.documentElement.getAttribute('dir') || '').toLowerCase();
      const dir = htmlDir === 'rtl' || htmlDir === 'ltr' ? htmlDir : persianChars > 10 ? 'rtl' : 'ltr';

      return {
        title: metaTitle.replace(/\\s+/g, ' ').trim(),
        byline: byline.replace(/\\s+/g, ' ').trim().slice(0, 120),
        siteName: String(siteName || '').trim(),
        url: window.location.href,
        dir,
        wordCount,
        readingMinutes: Math.max(1, Math.ceil(wordCount / 190)),
        blocks: blocks.slice(0, 350),
      };
    };

    const applyTabTools = (patch) => {
      if (!patch || typeof patch !== 'object') return;
      if (typeof patch.unlockCopy === 'boolean') applyUnlockCopy(patch.unlockCopy);
      if (typeof patch.zapperActive === 'boolean') setZapperActive(patch.zapperActive);
      if (typeof patch.videoSpeed === 'number') applyVideoSpeed(patch.videoSpeed);
      if (typeof patch.timerSpeed === 'number') applyTimerSpeed(patch.timerSpeed);
      if (typeof patch.networkStutter === 'string') applyNetworkStutter(patch.networkStutter);
      if (
        typeof patch.volumeBoost === 'number' ||
        typeof patch.voiceClarity === 'boolean' ||
        typeof patch.audioTap === 'boolean'
      ) {
        applyAudioEnhancement(patch);
      }
    };

    // Hydrate initial tab tools if already active
    applyTabTools(tabTools);

    window.addEventListener('__sepanj_tab_tools__', (ev) => {
      applyTabTools(ev.detail || {});
    });

    window.__sepanjTools = {
      setTools: applyTabTools,
      forcePip,
      extractAssets,
      extractArticle: extractCleanArticle,
      unlockScroll: unlockPageScroll,
    };

    // =========================================================================
    // 5. CHROME-STYLE PASSWORD CAPTURE & AUTOFILL (Forms + SPA Login Support)
    // =========================================================================
    const setNativeInputValue = (el, value) => {
      if (!el || typeof value !== 'string') return;
      try {
        const proto = Object.getPrototypeOf(el);
        const desc =
          Object.getOwnPropertyDescriptor(proto, 'value') ||
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
        if (desc && typeof desc.set === 'function') {
          desc.set.call(el, value);
        } else {
          el.value = value;
        }
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      } catch (_) {}
    };

    const isVisibleInput = (el) => {
      if (!el || el.disabled || el.readOnly || el.type === 'hidden') return false;
      const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : { width: 1, height: 1 };
      return rect.width > 0 || rect.height > 0 || el.offsetParent !== null;
    };

    const findBestUsernameInput = (root, passwordEl) => {
      const scope = root && root.querySelectorAll ? root : document;
      const candidates = Array.from(
        scope.querySelectorAll(
          'input[type="email"], input[type="text"], input[type="tel"], input:not([type])'
        )
      ).filter((el) => {
        if (!isVisibleInput(el)) return false;
        const nameHint = (
          (el.name || '') +
          ' ' +
          (el.id || '') +
          ' ' +
          (el.autocomplete || '') +
          ' ' +
          (el.placeholder || '')
        ).toLowerCase();
        if (/search|captcha|otp|code|verify|promo|coupon/.test(nameHint)) return false;
        return true;
      });
      if (candidates.length === 0) return null;

      // Prefer explicit email/username/login/phone hints
      const scored = candidates.map((el) => {
        const hint = (
          (el.type || '') +
          ' ' +
          (el.name || '') +
          ' ' +
          (el.id || '') +
          ' ' +
          (el.autocomplete || '') +
          ' ' +
          (el.placeholder || '')
        ).toLowerCase();
        let score = 0;
        if (el.type === 'email' || /email|mail/.test(hint)) score += 6;
        if (/user|login|account|identifier|phone|mobile|نام کاربری|ایمیل|موبایل/.test(hint)) score += 5;
        if (passwordEl && el.compareDocumentPosition && (el.compareDocumentPosition(passwordEl) & Node.DOCUMENT_POSITION_FOLLOWING)) {
          score += 2;
        }
        return { el, score };
      });
      scored.sort((a, b) => b.score - a.score);
      return scored[0].el;
    };

    let lastSubmittedSignature = '';
    let lastSubmittedAt = 0;

    const captureCredentialsFromScope = (scopeEl) => {
      try {
        const origin = window.location.origin;
        if (!origin || origin === 'null' || origin.startsWith('chrome-extension:')) return;

        const root = (scopeEl && scopeEl.querySelectorAll ? scopeEl : document);
        const passInputs = Array.from(root.querySelectorAll('input[type="password"]')).filter(
          (el) => el && typeof el.value === 'string' && el.value.length >= 2
        );
        const passEl = passInputs[0] || Array.from(document.querySelectorAll('input[type="password"]')).find(
          (el) => el && typeof el.value === 'string' && el.value.length >= 2
        );
        if (!passEl) return;

        const formRoot = passEl.form || passEl.closest('form') || document;
        const userEl = findBestUsernameInput(formRoot, passEl);
        const username = userEl && typeof userEl.value === 'string' ? userEl.value.trim() : '';
        const password = passEl.value;
        if (!password) return;

        const sig = origin + '|' + username + '|' + password;
        const now = Date.now();
        if (sig === lastSubmittedSignature && now - lastSubmittedAt < 2500) return;
        lastSubmittedSignature = sig;
        lastSubmittedAt = now;

        const detail = {
          origin,
          username: username || 'حساب کاربری',
          password,
        };
        window.dispatchEvent(new CustomEvent('__sepanj_credentials_submitted__', { detail }));
        if (state.isCompatProxy && window.parent && window.parent !== window) {
          try {
            window.parent.postMessage({ type: 'sepanj:credentials-captured', payload: detail }, '*');
          } catch (_) {}
        }
      } catch (_) {}
    };

    document.addEventListener(
      'submit',
      (ev) => {
        captureCredentialsFromScope(ev.target);
      },
      true
    );

    document.addEventListener(
      'click',
      (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('button, input[type="submit"]') : null;
        if (!btn) return;
        if (btn.tagName === 'BUTTON' && String(btn.getAttribute('type') || '').toLowerCase() === 'button') {
          const hint = (
            (btn.getAttribute('aria-label') || '') +
            ' ' +
            (btn.getAttribute('title') || '') +
            ' ' +
            (btn.textContent || '')
          ).toLowerCase();
          if (/show|hide|toggle|reveal|eye|visibility|نمایش|مخفی|دیدن/.test(hint)) return;
        }
        const form = btn.form || btn.closest('form') || document;
        if (form.querySelector && form.querySelector('input[type="password"]')) {
          captureCredentialsFromScope(form);
        }
      },
      true
    );

    document.addEventListener(
      'keydown',
      (ev) => {
        if (ev.key === 'Enter' && ev.target && ev.target.tagName === 'INPUT') {
          const form = ev.target.form || ev.target.closest('form') || document;
          if (form.querySelector && form.querySelector('input[type="password"]')) {
            captureCredentialsFromScope(form);
          }
        }
      },
      true
    );

    let pendingAutofillCred = null;
    const applyCredentialAutofill = (cred, forceOverwrite = false) => {
      if (!cred || !cred.password) return false;
      pendingAutofillCred = cred;
      const passEl = Array.from(document.querySelectorAll('input[type="password"]')).find(isVisibleInput);
      if (!passEl) return false;
      const formRoot = passEl.form || passEl.closest('form') || document;
      const userEl = findBestUsernameInput(formRoot, passEl);

      if (userEl && cred.username && (forceOverwrite || !userEl.value)) {
        setNativeInputValue(userEl, cred.username);
      }
      if (forceOverwrite || !passEl.value) {
        setNativeInputValue(passEl, cred.password);
      }
      return true;
    };

    window.addEventListener('__sepanj_autofill__', (ev) => {
      const cred = ev.detail;
      if (!cred) return;
      const filled = applyCredentialAutofill(cred, Boolean(cred.force));
      if (!filled && typeof MutationObserver === 'function' && document.documentElement) {
        let attempts = 0;
        const obs = new MutationObserver(() => {
          attempts += 1;
          if (applyCredentialAutofill(pendingAutofillCred, false) || attempts > 40) {
            obs.disconnect();
          }
        });
        obs.observe(document.documentElement, { childList: true, subtree: true });
        setTimeout(() => obs.disconnect(), 12000);
      }
    });
  })();`;
}

// Export for server.ts /api/proxy & unit tests
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { buildInjectedMainWorldScript };
}

// Execute inside Electron guest preload when running in an Electron renderer process
if (typeof process !== 'undefined' && process.versions && process.versions.electron) {
  try {
    const { contextBridge, ipcRenderer, webFrame } = require('electron');
    if (ipcRenderer && webFrame) {
      const initialState = Object.assign(
        {
          spoof: null,
          cameraMode: 'allow',
          micMode: 'allow',
          micIntensity: 'medium',
          forceDark: false,
          dataSaverEnabled: false,
          dataSaverBlockMediaAutoplay: true,
        },
        ipcRenderer.sendSync('guest:get-initial-config') || {}
      );

      webFrame.executeJavaScript(buildInjectedMainWorldScript(initialState)).catch(() => {});

      ipcRenderer.on('guest:config-updated', (_event, nextConfig) => {
        webFrame
          .executeJavaScript(
            `window.dispatchEvent(new CustomEvent('__sepanj_config_update__', { detail: ${JSON.stringify(
              nextConfig
            )} }));`
          )
          .catch(() => {});
      });

      ipcRenderer.on('guest:autofill-credentials', (_event, cred) => {
        if (!cred) return;
        webFrame
          .executeJavaScript(
            `window.dispatchEvent(new CustomEvent('__sepanj_autofill__', { detail: ${JSON.stringify(
              Object.assign({}, cred, { force: true })
            )} }));`
          )
          .catch(() => {});
      });

      ipcRenderer.on('guest:tab-tools-updated', (_event, nextTools) => {
        webFrame
          .executeJavaScript(
            `window.dispatchEvent(new CustomEvent('__sepanj_tab_tools__', { detail: ${JSON.stringify(
              nextTools || {}
            )} }));`
          )
          .catch(() => {});
      });

      window.addEventListener('__sepanj_zapper_exited__', () => {
        try {
          ipcRenderer.send('guest:zapper-exited');
        } catch (_) {}
      });

      window.addEventListener('__sepanj_replay_audio__', (ev) => {
        try {
          const detail = ev.detail;
          if (detail && detail.b64) {
            ipcRenderer.send('guest:replay-audio', {
              b64: detail.b64,
              sampleRate: detail.sampleRate || 24000,
            });
          }
        } catch (_) {}
      });

      window.addEventListener('__sepanj_credentials_submitted__', (ev) => {
        try {
          const detail = ev.detail;
          if (detail && detail.origin && detail.password) {
            ipcRenderer.send('guest:credentials-captured', detail);
          }
        } catch (_) {}
      });

      const requestOriginAutofill = () => {
        try {
          const origin = window.location.origin;
          if (!origin || origin === 'null' || !origin.startsWith('http')) return;
          ipcRenderer
            .invoke('passwords:get-for-origin', origin)
            .then((creds) => {
              if (Array.isArray(creds) && creds.length > 0) {
                webFrame
                  .executeJavaScript(
                    `window.dispatchEvent(new CustomEvent('__sepanj_autofill__', { detail: ${JSON.stringify(
                      creds[0]
                    )} }));`
                  )
                  .catch(() => {});
              }
            })
            .catch(() => {});
        } catch (_) {}
      };

      if (document.readyState === 'loading') {
        window.addEventListener('DOMContentLoaded', requestOriginAutofill, { once: true });
      } else {
        requestOriginAutofill();
      }

      window.addEventListener('mouseup', () => {
        try {
          const selected = String(window.getSelection?.()?.toString() || '').trim();
          if (selected.length >= 2 && selected.length <= 400) {
            ipcRenderer.send('guest:text-selected', selected);
          }
        } catch (_) {}
      });

      contextBridge.exposeInMainWorld('__sepanjHardened', Object.freeze({ isolated: true }));
    }
  } catch (_) {}
}
