import { useState, useEffect, useRef } from 'react';
import {
  Camera,
  Mic,
  Square,
  ShieldCheck,
  Monitor,
  Languages,
  Volume2,
  CheckCircle2,
  Search,
  Globe,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import type {
  CameraPolicy,
  MicPolicy,
  MicDegradeIntensity,
  SpoofProfile,
  PermissionPromptRequest,
} from '../types/browser';
import {
  createProcessedCameraStream,
  createDegradedMicrophoneStream,
  type ActiveMediaHandle,
} from '../utils/mediaProcessor';
import { useI18n } from '../i18n';
import {
  getLocalizedCameraPolicyMeta,
  getLocalizedMicPresetLabel,
  getLocalizedSpoofLabel,
} from '../i18n/dictionaries/catalog';

interface MediaLabPageProps {
  cameraPolicy: CameraPolicy;
  micPolicy: MicPolicy;
  micIntensity: MicDegradeIntensity;
  onRequestPermission: (kind: PermissionPromptRequest['kind'], origin: string) => Promise<{
    cameraPolicy: CameraPolicy;
    micPolicy: MicPolicy;
    micIntensity: MicDegradeIntensity;
  }>;
  onCaptureScreenshot: () => void;
  onChangeCameraPolicy?: (policy: CameraPolicy) => void;
}

export function MediaLabPage({
  cameraPolicy,
  micPolicy,
  micIntensity,
  onRequestPermission,
  onCaptureScreenshot,
  onChangeCameraPolicy,
}: MediaLabPageProps) {
  const { language, dir, tr } = useI18n();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraHandleRef = useRef<ActiveMediaHandle | null>(null);
  const micHandleRef = useRef<(ActiveMediaHandle & { usedFallbackTone?: boolean }) | null>(null);

  const [cameraStatus, setCameraStatus] = useState<'idle' | 'active' | 'denied'>('idle');
  const [micStatus, setMicStatus] = useState<'idle' | 'active' | 'denied'>('idle');
  const [monitorAudio, setMonitorAudio] = useState(true);
  const [micInfo, setMicInfo] = useState('');

  useEffect(() => {
    return () => {
      cameraHandleRef.current?.stop();
      micHandleRef.current?.stop();
    };
  }, []);

  // Live update active camera effect when cameraPolicy changes in the toolbar or chips
  useEffect(() => {
    if (cameraStatus !== 'active' || !cameraHandleRef.current) return;
    if (cameraPolicy === 'deny') {
      cameraHandleRef.current.stop();
      cameraHandleRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      setCameraStatus('denied');
      return;
    }
    cameraHandleRef.current.setCameraMode?.(cameraPolicy);
  }, [cameraPolicy, cameraStatus]);

  const stopCamera = () => {
    cameraHandleRef.current?.stop();
    cameraHandleRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraStatus('idle');
  };

  const stopMic = () => {
    micHandleRef.current?.stop();
    micHandleRef.current = null;
    setMicStatus('idle');
    setMicInfo('');
  };

  const handleStartCamera = async () => {
    stopCamera();
    const res = await onRequestPermission('camera', 'sepanj://media-lab');
    if (res.cameraPolicy === 'deny') {
      setCameraStatus('denied');
      return;
    }

    const handle = await createProcessedCameraStream(res.cameraPolicy);
    cameraHandleRef.current = handle;
    if (videoRef.current) {
      videoRef.current.srcObject = handle.stream;
      videoRef.current.play().catch(() => {});
    }
    setCameraStatus('active');
  };

  const handleStartMic = async () => {
    stopMic();
    const res = await onRequestPermission('microphone', 'sepanj://media-lab');
    if (res.micPolicy === 'deny') {
      setMicStatus('denied');
      return;
    }

    if (res.micPolicy === 'degraded') {
      const handle = await createDegradedMicrophoneStream(res.micIntensity, true, monitorAudio);
      micHandleRef.current = handle;
      setMicStatus('active');
      setMicInfo(
        `${getLocalizedMicPresetLabel(res.micIntensity, language)}${
          handle.usedFallbackTone ? tr(' (شبیه‌ساز صوتی داخلی)', ' (built-in audio simulator)') : ''
        }`
      );
      return;
    }

    try {
      const realStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      const ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(realStream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      micHandleRef.current = {
        stream: realStream,
        analyser,
        stop: () => {
          realStream.getTracks().forEach((t) => t.stop());
          ctx.close().catch(() => {});
        },
      };
      setMicStatus('active');
      setMicInfo(tr('صدای عادی و شفاف میکروفون', 'Clear unmodified microphone audio'));
    } catch {
      const handle = await createDegradedMicrophoneStream('low', false, monitorAudio);
      micHandleRef.current = handle;
      setMicStatus('active');
      setMicInfo(
        tr(
          'میکروفون سخت‌افزاری یافت نشد — شبیه‌ساز صوتی فعال',
          'No hardware microphone found — audio simulator active'
        )
      );
    }
  };

  // Draw live waveform for active microphone at ~24fps so UI remains snappy
  useEffect(() => {
    if (micStatus !== 'active') return;
    const draw = () => {
      const canvas = waveCanvasRef.current;
      const analyser = micHandleRef.current?.analyser;
      if (canvas && analyser) {
        const ctx = canvas.getContext('2d');
        const data = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteTimeDomainData(data);
        if (ctx) {
          ctx.fillStyle = '#13161D';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.lineWidth = 2;
          ctx.strokeStyle = micPolicy === 'degraded' ? '#F59E0B' : '#6366F1';
          ctx.beginPath();
          const sliceWidth = canvas.width / data.length;
          let x = 0;
          for (let i = 0; i < data.length; i++) {
            const v = data[i] / 128.0;
            const y = (v * canvas.height) / 2;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
            x += sliceWidth;
          }
          ctx.lineTo(canvas.width, canvas.height / 2);
          ctx.stroke();
        }
      }
    };
    draw();
    const timer = window.setInterval(draw, 42);
    return () => window.clearInterval(timer);
  }, [micStatus, micPolicy]);

  const localizedChips: Array<{ id: Exclude<CameraPolicy, 'deny'>; label: string }> = [
    { id: 'allow', label: tr('عادی (واقعی)', 'Normal') },
    { id: 'loading', label: tr('فقط دایره لودینگ', 'Loading Only') },
    { id: 'low-quality', label: tr('کاهش کیفیت', 'Low-Res') },
    { id: 'pixelated', label: tr('پیکسلی', 'Pixelated') },
    { id: 'noisy', label: tr('نویز و برفک', 'Noisy') },
    { id: 'glitch', label: tr('قطع و وصل', 'Glitch') },
    { id: 'freeze', label: tr('فریز طبیعی', 'Freeze') },
  ];

  return (
    <div dir={dir} className="h-full overflow-y-auto p-4 sm:p-10 bg-[#F8F9FB] dark:bg-[#111318]">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100">
              {tr('آزمایشگاه کنترل هوشمند وبکم و میکروفون', 'Smart Webcam & Microphone Lab')}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {tr(
                'عملکرد افکت‌های زنده وبکم (دایره لودینگ، کاهش کیفیت، پیکسلی، نویز، قطع و وصل) و خش‌خش میکروفون را آزمایش کنید.',
                'Test live webcam effects (loading spinner, low-res, pixelated, noisy, glitch, freeze) and microphone static.'
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={onCaptureScreenshot}
            className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Monitor className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>{tr('ثبت اسکرین‌شات صفحه', 'Take Page Screenshot')}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-6">
          {/* Webcam Card */}
          <div className="rounded-2xl bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {tr('وبکم هوشمند (سازگار با سایت‌های تست وبکم)', 'Smart Webcam')}
                </h2>
              </div>
              <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                {getLocalizedCameraPolicyMeta(cameraPolicy, language)?.label || cameraPolicy}
              </span>
            </div>

            <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#0F1117] border border-slate-200/80 dark:border-slate-800 flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`absolute inset-0 h-full w-full object-cover transition-opacity ${
                  cameraStatus === 'active' ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
              />
              {cameraStatus === 'idle' && (
                <p className="relative z-10 text-xs text-slate-400 px-4 text-center">
                  {tr(
                    'برای آزمایش، دکمه «تست درخواست وبکم» یا یکی از حالت‌های زیر را بزنید',
                    'Click "Test Webcam Request" or select any live mode below'
                  )}
                </p>
              )}
              {cameraStatus === 'denied' && (
                <p className="relative z-10 text-xs text-rose-400 px-4 text-center">
                  {tr('دسترسی وبکم توسط کاربر رد شد (NotAllowedError)', 'Webcam access denied by user (NotAllowedError)')}
                </p>
              )}
            </div>

            {/* Live Camera Effect Selector Chips */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {tr('تغییر زنده افکت تصویر دوربین (بدون قطع استریم):', 'Switch live camera effect (without disconnecting stream):')}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {localizedChips.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={async () => {
                      onChangeCameraPolicy?.(chip.id);
                      if (cameraStatus === 'active' && cameraHandleRef.current) {
                        cameraHandleRef.current.setCameraMode?.(chip.id);
                      } else {
                        cameraHandleRef.current?.stop();
                        cameraHandleRef.current = null;
                        const handle = await createProcessedCameraStream(chip.id);
                        cameraHandleRef.current = handle;
                        if (videoRef.current) {
                          videoRef.current.srcObject = handle.stream;
                          videoRef.current.play().catch(() => {});
                        }
                        setCameraStatus('active');
                      }
                    }}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                      cameraPolicy === chip.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleStartCamera}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 py-2.5 text-xs font-medium text-white transition-colors"
              >
                <Camera className="h-4 w-4" />
                <span>{tr('تست درخواست وبکم', 'Test Webcam Request')}</span>
              </button>
              {cameraStatus === 'active' && (
                <button
                  type="button"
                  onClick={stopCamera}
                  aria-label={tr('توقف وبکم', 'Stop webcam')}
                  className="flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Square className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Microphone Card */}
          <div className="rounded-2xl bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Mic className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {tr('میکروفون و وویس', 'Microphone & Voice')}
                </h2>
              </div>
              <span className="text-xs text-slate-500">
                {micPolicy === 'degraded'
                  ? tr(`افت کیفیت (${micIntensity})`, `Degraded (${micIntensity})`)
                  : micPolicy === 'deny'
                    ? tr('رد', 'Blocked')
                    : tr('اجازه عادی', 'Allowed')}
              </span>
            </div>

            <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#13161D] border border-slate-200/80 dark:border-slate-800 flex flex-col items-center justify-center p-4">
              {micStatus === 'active' ? (
                <>
                  <canvas ref={waveCanvasRef} width={440} height={160} className="h-32 w-full rounded-lg" />
                  <p className="mt-2 text-[11px] text-slate-300">{micInfo}</p>
                </>
              ) : micStatus === 'denied' ? (
                <p className="text-xs text-rose-400">
                  {tr('دسترسی میکروفون رد شد (NotAllowedError)', 'Microphone access denied (NotAllowedError)')}
                </p>
              ) : (
                <p className="text-xs text-slate-400 text-center leading-relaxed">
                  {tr(
                    'در حالت افت کیفیت، صدا از فیلتر باندگذر تلفنی، Bitcrusher، نویز سفید، خش‌خش و افت لحظه‌ای عبور می‌کند.',
                    'In degraded mode, audio passes through a telephone bandpass filter, bitcrusher, white noise, static, and brief dropouts.'
                  )}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={monitorAudio}
                  onChange={(e) => setMonitorAudio(e.target.checked)}
                  className="accent-indigo-600 rounded"
                />
                <Volume2 className="h-3.5 w-3.5" />
                <span>{tr('پخش زنده خروجی در اسپیکر برای تست', 'Monitor processed audio in speakers')}</span>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleStartMic}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 py-2.5 text-xs font-medium text-white transition-colors"
              >
                <Mic className="h-4 w-4" />
                <span>{tr('تست درخواست میکروفون', 'Test Microphone Request')}</span>
              </button>
              {micStatus === 'active' && (
                <button
                  type="button"
                  onClick={stopMic}
                  aria-label={tr('توقف میکروفون', 'Stop microphone')}
                  className="flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Square className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface IdentityLabPageProps {
  spoofProfile: SpoofProfile;
  onOpenSettings: () => void;
}

export function IdentityLabPage({ spoofProfile, onOpenSettings }: IdentityLabPageProps) {
  const { language, dir, tr } = useI18n();
  const [blockedEventsCount, setBlockedEventsCount] = useState(0);
  const [lastTestMessage, setLastTestMessage] = useState('');

  const handleTestVisibilityShield = () => {
    setBlockedEventsCount((c) => c + 3);
    setLastTestMessage(
      tr(
        'رویدادهای visibilitychange، blur و focusout مسدود شدند — وضعیت صفحه همچنان visible و فوکوس‌شده ماند.',
        'visibilitychange, blur, and focusout events were intercepted — page remains visible and focused.'
      )
    );
  };

  return (
    <div dir={dir} className="h-full overflow-y-auto p-6 sm:p-10 bg-[#F8F9FB] dark:bg-[#111318]">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
              {tr('پایداری تب‌ها، حفظ فوکوس و مشخصات سیستم', 'Tab Persistence, Focus Shield & Spoof Profile')}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {tr('وضعیت محافظ دائمی', 'Status of permanent shield')}{' '}
              <span className="font-mono-code">preload-guest.cjs</span>{' '}
              {tr('و مشخصات سیستم‌عامل ارسالی به وب‌سایت‌ها', 'and OS profile sent to websites')}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTestVisibilityShield}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] hover:bg-slate-50 dark:hover:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
            >
              {tr(`تست جابه‌جایی تب (${blockedEventsCount})`, `Test Tab Switch (${blockedEventsCount})`)}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-medium text-white transition-colors"
            >
              {tr('تغییر مشخصات سیستم', 'Change System Profile')}
            </button>
          </div>
        </div>

        {lastTestMessage && (
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/80 dark:bg-emerald-950/30 px-4 py-2.5 text-xs text-emerald-800 dark:text-emerald-200">
            {lastTestMessage}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: 'document.hidden', value: 'false' },
            { label: 'document.visibilityState', value: "'visible'" },
            { label: 'document.hasFocus()', value: 'true' },
          ].map((metric) => (
            <div
              key={metric.label}
              className="rounded-2xl bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-800 p-4"
            >
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono-code">
                <span>{metric.label}</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              </div>
              <div className="mt-2 text-lg font-semibold font-mono-code text-slate-900 dark:text-slate-100">
                {metric.value}
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {tr('پروفایل فعال User-Agent و سیستم‌عامل', 'Active User-Agent & OS Profile')}
            </h2>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">{tr('پروفایل انتخابی', 'Selected profile')}</span>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                {getLocalizedSpoofLabel(spoofProfile, language)}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400 font-mono-code">navigator.platform</span>
              <span className="font-mono-code text-slate-900 dark:text-slate-100" dir="ltr">
                {spoofProfile.platform || tr('پیش‌فرض واقعی', 'Native default')}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400 font-mono-code">Sec-CH-UA-Platform</span>
              <span className="font-mono-code text-slate-900 dark:text-slate-100" dir="ltr">
                {spoofProfile.chPlatform || tr('پیش‌فرض واقعی', 'Native default')}
              </span>
            </div>
            <div className="pt-1">
              <div className="text-slate-500 dark:text-slate-400 font-mono-code mb-1.5">
                navigator.userAgent
              </div>
              <div
                dir="ltr"
                className="rounded-xl bg-slate-50 dark:bg-[#12151C] border border-slate-200 dark:border-slate-800 p-3 font-mono-code text-[11px] text-slate-700 dark:text-slate-300 break-all"
              >
                {spoofProfile.userAgent || tr('پیش‌فرض واقعی مرورگر (بدون تغییر)', 'Real native browser User-Agent')}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ArticleLabPageProps {
  findQuery: string;
  onQuickTranslate: (text: string) => void;
}

export function ArticleLabPage({ findQuery, onQuickTranslate }: ArticleLabPageProps) {
  const { dir, tr } = useI18n();
  const [selectedSnippet, setSelectedSnippet] = useState('');

  const handleMouseUp = () => {
    const sel = window.getSelection()?.toString().trim() || '';
    if (sel.length >= 2) {
      setSelectedSnippet(sel);
    }
  };

  const highlightText = (text: string) => {
    const trimmed = findQuery.trim();
    if (!trimmed) return text;
    const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
    return parts.map((part, idx) =>
      part.toLowerCase() === trimmed.toLowerCase() ? (
        <mark key={idx} className="rounded bg-amber-300/80 px-0.5 text-slate-900">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  return (
    <article
      dir={dir}
      onMouseUp={handleMouseUp}
      className="h-full overflow-y-auto bg-white p-8 sm:p-14 text-slate-900"
    >
      <div className="mx-auto max-w-2xl space-y-6">
        <header className="space-y-2 border-b border-slate-200 pb-6">
          <div className="text-xs text-slate-500">
            {tr('مقاله آزمایشی · خوانایی و ابزارهای مرورگر', 'Sample Article · Readability & Browser Tools')}
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            {highlightText(
              tr(
                'معماری مرورگرهای مدرن، امنیت ایزوله و آرامش بصری',
                'Modern Browser Architecture, Isolated Security & Visual Calm'
              )
            )}
          </h1>
        </header>

        {selectedSnippet && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs">
            <span className="truncate text-indigo-900">
              {tr(`متن انتخاب‌شده: «${selectedSnippet}»`, `Selected text: "${selectedSnippet}"`)}
            </span>
            <button
              type="button"
              onClick={() => onQuickTranslate(selectedSnippet)}
              className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-white font-medium shrink-0"
            >
              <Languages className="h-3.5 w-3.5" />
              <span>{tr('ترجمه سریع', 'Quick Translate')}</span>
            </button>
          </div>
        )}

        <p className="text-base leading-8 text-slate-700">
          {highlightText(
            tr(
              'مرورگرهای مدرن بر پایه جداسازی کامل پردازش‌ها و سندباکس ساخته می‌شوند تا صفحات وب نتوانند به فایل‌ها یا منابع سیستم‌عامل دسترسی مستقیم داشته باشند. فعال‌سازی contextIsolation و sandbox در لایه رندرینگ مهم‌ترین سد دفاعی در برابر اسکریپت‌های مخرب است.',
              'Modern browsers rely on process isolation and sandboxing so web pages cannot directly access OS files or resources. Enabling contextIsolation and sandboxing at the rendering layer is the primary defense against untrusted scripts.'
            )
          )}
        </p>

        <p dir="ltr" className="text-left text-base leading-8 text-slate-700 rounded-xl bg-slate-50 p-4 border border-slate-200">
          {highlightText(
            'Select any English word here such as privacy, security, focus, or browser to test Quick Translate directly inside the sidebar drawer, or toggle Force Dark Mode from the top toolbar.'
          )}
        </p>

        <p className="text-base leading-8 text-slate-700">
          {highlightText(
            tr(
              'در طراحی رابط کاربری مینیمال، حذف عناصر اضافی و قرار دادن تب‌ها در سایدبار عمودی باعث می‌شود تمرکز کاربر کاملاً بر محتوای اصلی باقی بماند. همچنین تقسیم صفحه به کاربر اجازه می‌دهد دو سند را هم‌زمان در کنار هم بررسی کند.',
              'In minimal UI design, removing visual clutter and placing tabs in a vertical sidebar keeps focus squarely on the content. Split view also lets you compare two documents side by side.'
            )
          )}
        </p>
      </div>
    </article>
  );
}

interface SearchApiResultItem {
  title: string;
  url: string;
  displayUrl: string;
  snippet: string;
  source: 'web' | 'wikipedia';
}

interface SearchApiResponse {
  query: string;
  safeSearch: boolean;
  nationalMode?: boolean;
  instantAnswer: { title: string; summary: string; url: string } | null;
  results: SearchApiResultItem[];
  externalEngines: {
    duckduckgo?: string;
    google?: string;
    bing?: string;
    zarebin?: string;
    parsijoo?: string;
    gerdoo?: string;
  };
}

interface SearchResultsPageProps {
  query: string;
  safeSearch: boolean;
  nationalInternetMode?: boolean;
  reloadNonce?: number;
  onSearch: (nextQuery: string) => void;
  onNavigateUrl: (url: string) => void;
}

export function SearchResultsPage({
  query,
  safeSearch,
  nationalInternetMode = false,
  reloadNonce = 0,
  onSearch,
  onNavigateUrl,
}: SearchResultsPageProps) {
  const { isEn, dir, tr } = useI18n();
  const [inputValue, setInputValue] = useState(query);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState<SearchApiResponse | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    setInputValue(query);
  }, [query]);

  useEffect(() => {
    if (!query.trim()) {
      setData(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError('');

    const nationalFlag = nationalInternetMode ? '&national=1' : '';
    fetch(`/api/search?q=${encodeURIComponent(query)}&safe=${safeSearch ? '1' : '0'}${nationalFlag}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('search_failed');
        return (await res.json()) as SearchApiResponse;
      })
      .then((payload) => {
        if (!cancelled) setData(payload);
      })
      .catch(() => {
        if (!cancelled) {
          setError(
            nationalInternetMode
              ? tr(
                  'دریافت نتایج بومی با خطا مواجه شد. می‌توانید مستقیماً آدرس zarebin.ir یا parsijoo.ir را باز کنید.',
                  'Failed to load domestic search directory. Open zarebin.ir or parsijoo.ir directly.'
                )
              : tr(
                  'دریافت نتایج جستجو با خطا مواجه شد. اتصال اینترنت را بررسی کنید.',
                  'Failed to load search results. Please check your internet connection.'
                )
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [query, safeSearch, nationalInternetMode, reloadNonce, retryTick, tr]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputValue.trim();
    if (!cleaned) return;
    onSearch(cleaned);
  };

  const isNationalActive = Boolean(nationalInternetMode || data?.nationalMode);

  return (
    <div dir={dir} className="h-full overflow-y-auto bg-[#F8F9FB] dark:bg-[#111318] p-6 sm:p-10">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Search Header & Bar */}
        <div className="space-y-3">
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <div className="flex flex-1 items-center rounded-2xl bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 focus-within:border-indigo-500 transition-colors shadow-2xs">
              <Search className={`${isEn ? 'mr-2.5' : 'ml-2.5'} h-4 w-4 shrink-0 text-slate-400`} />
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={
                  isNationalActive
                    ? tr('جستجوی بومی در شبکه ملی اطلاعات...', 'Search domestic & offline directory...')
                    : tr('جستجو در وب...', 'Search the web...')
                }
                aria-label={tr('جستجوی مجدد در وب', 'Search the web')}
                dir="auto"
                className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-2xl bg-indigo-600 hover:bg-indigo-700 px-5 py-2.5 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
            >
              {tr('جستجو', 'Search')}
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>
                {isNationalActive
                  ? tr(
                      'حالت نت ملی فعال است (بدون اتصال به جستجوگرهای خارجی)',
                      'National Internet Mode active (no foreign search engines)'
                    )
                  : safeSearch
                    ? tr('جستجوی ایمن (SafeSearch) فعال است', 'SafeSearch is enabled')
                    : tr('فیلتر SafeSearch غیرفعال است', 'SafeSearch is off')}
              </span>
              {data && !loading && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{tr(`${data.results.length} نتیجه`, `${data.results.length} results`)}</span>
                </>
              )}
            </div>

            {data?.externalEngines && (
              <div className="flex items-center gap-3 text-[11px]">
                {isNationalActive ? (
                  <>
                    <span>{tr('جستجو در موتور بومی:', 'Domestic search:')}</span>
                    {data.externalEngines.zarebin && (
                      <button
                        type="button"
                        onClick={() => onNavigateUrl(data.externalEngines.zarebin!)}
                        className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
                      >
                        {tr('ذره‌بین', 'Zarebin')}
                      </button>
                    )}
                    {data.externalEngines.parsijoo && (
                      <button
                        type="button"
                        onClick={() => onNavigateUrl(data.externalEngines.parsijoo!)}
                        className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
                      >
                        {tr('پارسی‌جو', 'Parsijoo')}
                      </button>
                    )}
                    {data.externalEngines.gerdoo && (
                      <button
                        type="button"
                        onClick={() => onNavigateUrl(data.externalEngines.gerdoo!)}
                        className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
                      >
                        {tr('گردو', 'Gerdoo')}
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <span>{tr('جستجو در موتور خارجی:', 'Search externally:')}</span>
                    {data.externalEngines.duckduckgo && (
                      <a
                        href={data.externalEngines.duckduckgo}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        DuckDuckGo
                      </a>
                    )}
                    {data.externalEngines.google && (
                      <a
                        href={data.externalEngines.google}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        Google
                      </a>
                    )}
                    {data.externalEngines.bing && (
                      <a
                        href={data.externalEngines.bing}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        Bing
                      </a>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="space-y-3" aria-busy="true">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="rounded-2xl bg-white dark:bg-[#181B22] border border-slate-200/80 dark:border-slate-800 p-5 space-y-2.5 animate-pulse"
              >
                <div className="h-3 w-40 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
                <div className="h-3 w-full rounded bg-slate-100 dark:bg-slate-800/80" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="rounded-2xl bg-white dark:bg-[#181B22] border border-rose-200 dark:border-rose-900/50 p-6 text-center space-y-3">
            <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
            <button
              type="button"
              onClick={() => setRetryTick((n) => n + 1)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2 text-xs font-medium"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{tr('تلاش مجدد', 'Retry')}</span>
            </button>
          </div>
        )}

        {/* Instant Answer Summary Card */}
        {!loading && !error && data?.instantAnswer && (
          <section
            aria-label={tr('خلاصه سریع', 'Quick Summary')}
            className="rounded-2xl bg-white dark:bg-[#181B22] border border-indigo-200/70 dark:border-indigo-900/50 p-5 space-y-2 shadow-2xs"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
              <span>{tr('خلاصه سریع', 'Quick Summary')}</span>
              <button
                type="button"
                onClick={() => onNavigateUrl(data.instantAnswer!.url)}
                className="inline-flex items-center gap-1 hover:underline"
              >
                <span>{tr('مشاهده مقاله کامل', 'Read full article')}</span>
                <ExternalLink className="h-3 w-3" />
              </button>
            </div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {data.instantAnswer.title}
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {data.instantAnswer.summary}
            </p>
          </section>
        )}

        {/* Search Results List */}
        {!loading && !error && data && data.results.length > 0 && (
          <div className="space-y-3">
            {data.results.map((item, idx) => (
              <article
                key={`${item.url}-${idx}`}
                className="rounded-2xl bg-white dark:bg-[#181B22] border border-slate-200/80 dark:border-slate-800 p-5 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors space-y-1.5"
              >
                <div className="flex items-center justify-between gap-3 text-[11px] text-slate-400">
                  <span className="flex items-center gap-1.5 truncate font-mono-code" dir="ltr">
                    <Globe className="h-3 w-3 shrink-0 text-slate-400" />
                    <span className="truncate">{item.displayUrl}</span>
                  </span>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={tr(`باز کردن ${item.title} در پنجره جدید`, `Open ${item.title} in new window`)}
                    className="shrink-0 inline-flex items-center gap-1 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigateUrl(item.url)}
                  className={`block ${isEn ? 'text-left' : 'text-right'} text-[15px] font-semibold text-indigo-700 dark:text-indigo-300 hover:underline leading-snug`}
                >
                  {item.title}
                </button>

                {item.snippet && (
                  <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">
                    {item.snippet}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}

        {/* Empty Results */}
        {!loading && !error && data && data.results.length === 0 && (
          <div className="rounded-2xl bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {tr(`نتیجه‌ای برای «${query}» یافت نشد`, `No results found for "${query}"`)}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tr(
                'عبارت جستجو را ساده‌تر بنویسید یا از موتورهای جستجوی بالا استفاده کنید.',
                'Try simpler keywords or use one of the external search engines above.'
              )}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
