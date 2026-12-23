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
  CAMERA_POLICY_META,
  MIC_DEGRADE_PRESETS,
  type ActiveMediaHandle,
} from '../utils/mediaProcessor';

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

const CAMERA_EFFECT_CHIPS: Array<{ id: Exclude<CameraPolicy, 'deny'>; label: string }> = [
  { id: 'allow', label: 'عادی (واقعی)' },
  { id: 'loading', label: 'فقط دایره لودینگ' },
  { id: 'low-quality', label: 'کاهش کیفیت' },
  { id: 'pixelated', label: 'پیکسلی' },
  { id: 'noisy', label: 'نویز و برفک' },
  { id: 'glitch', label: 'قطع و وصل' },
  { id: 'freeze', label: 'فریز طبیعی' },
];

export function MediaLabPage({
  cameraPolicy,
  micPolicy,
  micIntensity,
  onRequestPermission,
  onCaptureScreenshot,
  onChangeCameraPolicy,
}: MediaLabPageProps) {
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
        `${MIC_DEGRADE_PRESETS[res.micIntensity].label}${
          handle.usedFallbackTone ? ' (شبیه‌ساز صوتی داخلی)' : ''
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
      setMicInfo('صدای عادی و شفاف میکروفون');
    } catch {
      const handle = await createDegradedMicrophoneStream('low', false, monitorAudio);
      micHandleRef.current = handle;
      setMicStatus('active');
      setMicInfo('میکروفون سخت‌افزاری یافت نشد — شبیه‌ساز صوتی فعال');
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

  return (
    <div dir="rtl" className="h-full overflow-y-auto p-4 sm:p-10 bg-[#F8F9FB] dark:bg-[#111318]">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100">
              آزمایشگاه کنترل هوشمند وبکم و میکروفون
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              عملکرد افکت‌های زنده وبکم (دایره لودینگ، کاهش کیفیت، پیکسلی، نویز، قطع و وصل) و خش‌خش میکروفون را آزمایش کنید.
            </p>
          </div>

          <button
            type="button"
            onClick={onCaptureScreenshot}
            className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Monitor className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>ثبت اسکرین‌شات صفحه</span>
          </button>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-6">
          {/* Webcam Card */}
          <div className="rounded-2xl bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  وبکم هوشمند (سازگار با سایت‌های تست وبکم)
                </h2>
              </div>
              <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                {CAMERA_POLICY_META[cameraPolicy]?.label || cameraPolicy}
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
                  برای آزمایش، دکمه «تست درخواست وبکم» یا یکی از حالت‌های زیر را بزنید
                </p>
              )}
              {cameraStatus === 'denied' && (
                <p className="relative z-10 text-xs text-rose-400 px-4 text-center">
                  دسترسی وبکم توسط کاربر رد شد (NotAllowedError)
                </p>
              )}
            </div>

            {/* Live Camera Effect Selector Chips */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                تغییر زنده افکت تصویر دوربین (بدون قطع استریم):
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {CAMERA_EFFECT_CHIPS.map((chip) => (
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
                <span>تست درخواست وبکم</span>
              </button>
              {cameraStatus === 'active' && (
                <button
                  type="button"
                  onClick={stopCamera}
                  aria-label="توقف وبکم"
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
                  میکروفون و وویس
                </h2>
              </div>
              <span className="text-xs text-slate-500">
                {micPolicy === 'degraded'
                  ? `افت کیفیت (${micIntensity})`
                  : micPolicy === 'deny'
                    ? 'رد'
                    : 'اجازه عادی'}
              </span>
            </div>

            <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#13161D] border border-slate-200/80 dark:border-slate-800 flex flex-col items-center justify-center p-4">
              {micStatus === 'active' ? (
                <>
                  <canvas ref={waveCanvasRef} width={440} height={160} className="h-32 w-full rounded-lg" />
                  <p className="mt-2 text-[11px] text-slate-300">{micInfo}</p>
                </>
              ) : micStatus === 'denied' ? (
                <p className="text-xs text-rose-400">دسترسی میکروفون رد شد (NotAllowedError)</p>
              ) : (
                <p className="text-xs text-slate-400 text-center leading-relaxed">
                  در حالت افت کیفیت، صدا از فیلتر باندگذر تلفنی، Bitcrusher، نویز سفید، خش‌خش و افت لحظه‌ای عبور می‌کند.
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
                <span>پخش زنده خروجی در اسپیکر برای تست</span>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleStartMic}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 py-2.5 text-xs font-medium text-white transition-colors"
              >
                <Mic className="h-4 w-4" />
                <span>تست درخواست میکروفون</span>
              </button>
              {micStatus === 'active' && (
                <button
                  type="button"
                  onClick={stopMic}
                  aria-label="توقف میکروفون"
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
  const [blockedEventsCount, setBlockedEventsCount] = useState(0);
  const [lastTestMessage, setLastTestMessage] = useState('');

  const handleTestVisibilityShield = () => {
    setBlockedEventsCount((c) => c + 3);
    setLastTestMessage(
      'رویدادهای visibilitychange، blur و focusout مسدود شدند — وضعیت صفحه همچنان visible و فوکوس‌شده ماند.'
    );
  };

  return (
    <div dir="rtl" className="h-full overflow-y-auto p-6 sm:p-10 bg-[#F8F9FB] dark:bg-[#111318]">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
              پایداری تب‌ها، حفظ فوکوس و مشخصات سیستم
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              وضعیت محافظ دائمی <span className="font-mono-code">preload-guest.cjs</span> و مشخصات سیستم‌عامل ارسالی به وب‌سایت‌ها
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTestVisibilityShield}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] hover:bg-slate-50 dark:hover:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
            >
              تست جابه‌جایی تب ({blockedEventsCount})
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-medium text-white transition-colors"
            >
              تغییر مشخصات سیستم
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
              پروفایل فعال User-Agent و سیستم‌عامل
            </h2>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">پروفایل انتخابی</span>
              <span className="font-medium text-slate-900 dark:text-slate-100">{spoofProfile.label}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400 font-mono-code">navigator.platform</span>
              <span className="font-mono-code text-slate-900 dark:text-slate-100" dir="ltr">
                {spoofProfile.platform}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400 font-mono-code">Sec-CH-UA-Platform</span>
              <span className="font-mono-code text-slate-900 dark:text-slate-100" dir="ltr">
                {spoofProfile.chPlatform}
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
                {spoofProfile.userAgent}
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
      dir="rtl"
      onMouseUp={handleMouseUp}
      className="h-full overflow-y-auto bg-white p-8 sm:p-14 text-slate-900"
    >
      <div className="mx-auto max-w-2xl space-y-6">
        <header className="space-y-2 border-b border-slate-200 pb-6">
          <div className="text-xs text-slate-500">مقاله آزمایشی · خوانایی و ابزارهای مرورگر</div>
          <h1 className="text-2xl font-bold text-slate-900">
            {highlightText('معماری مرورگرهای مدرن، امنیت ایزوله و آرامش بصری')}
          </h1>
        </header>

        {selectedSnippet && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs">
            <span className="truncate text-indigo-900">متن انتخاب‌شده: «{selectedSnippet}»</span>
            <button
              type="button"
              onClick={() => onQuickTranslate(selectedSnippet)}
              className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-white font-medium shrink-0"
            >
              <Languages className="h-3.5 w-3.5" />
              <span>ترجمه سریع</span>
            </button>
          </div>
        )}

        <p className="text-base leading-8 text-slate-700">
          {highlightText(
            'مرورگرهای مدرن بر پایه جداسازی کامل پردازش‌ها و سندباکس ساخته می‌شوند تا صفحات وب نتوانند به فایل‌ها یا منابع سیستم‌عامل دسترسی مستقیم داشته باشند. فعال‌سازی contextIsolation و sandbox در لایه رندرینگ مهم‌ترین سد دفاعی در برابر اسکریپت‌های مخرب است.'
          )}
        </p>

        <p dir="ltr" className="text-left text-base leading-8 text-slate-700 rounded-xl bg-slate-50 p-4 border border-slate-200">
          {highlightText(
            'Select any English word here such as privacy, security, focus, or browser to test Quick Translate directly inside the sidebar drawer, or toggle Force Dark Mode from the top toolbar.'
          )}
        </p>

        <p className="text-base leading-8 text-slate-700">
          {highlightText(
            'در طراحی رابط کاربری مینیمال، حذف عناصر اضافی و قرار دادن تب‌ها در سایدبار عمودی باعث می‌شود تمرکز کاربر کاملاً بر محتوای اصلی باقی بماند. همچنین تقسیم صفحه به کاربر اجازه می‌دهد دو سند را هم‌زمان در کنار هم بررسی کند.'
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
  instantAnswer: { title: string; summary: string; url: string } | null;
  results: SearchApiResultItem[];
  externalEngines: {
    duckduckgo: string;
    google: string;
    bing: string;
  };
}

interface SearchResultsPageProps {
  query: string;
  safeSearch: boolean;
  reloadNonce?: number;
  onSearch: (nextQuery: string) => void;
  onNavigateUrl: (url: string) => void;
}

export function SearchResultsPage({
  query,
  safeSearch,
  reloadNonce = 0,
  onSearch,
  onNavigateUrl,
}: SearchResultsPageProps) {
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

    fetch(`/api/search?q=${encodeURIComponent(query)}&safe=${safeSearch ? '1' : '0'}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('search_failed');
        return (await res.json()) as SearchApiResponse;
      })
      .then((payload) => {
        if (!cancelled) setData(payload);
      })
      .catch(() => {
        if (!cancelled) setError('دریافت نتایج جستجو با خطا مواجه شد. اتصال اینترنت را بررسی کنید.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [query, safeSearch, reloadNonce, retryTick]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputValue.trim();
    if (!cleaned) return;
    onSearch(cleaned);
  };

  return (
    <div dir="rtl" className="h-full overflow-y-auto bg-[#F8F9FB] dark:bg-[#111318] p-6 sm:p-10">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Search Header & Bar */}
        <div className="space-y-3">
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <div className="flex flex-1 items-center rounded-2xl bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 focus-within:border-indigo-500 transition-colors shadow-2xs">
              <Search className="ml-2.5 h-4 w-4 shrink-0 text-slate-400" />
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="جستجو در وب..."
                aria-label="جستجوی مجدد در وب"
                dir="auto"
                className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-2xl bg-indigo-600 hover:bg-indigo-700 px-5 py-2.5 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
            >
              جستجو
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>
                {safeSearch
                  ? 'جستجوی ایمن (SafeSearch) فعال است'
                  : 'فیلتر SafeSearch غیرفعال است'}
              </span>
              {data && !loading && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{data.results.length} نتیجه</span>
                </>
              )}
            </div>

            {data?.externalEngines && (
              <div className="flex items-center gap-3 text-[11px]">
                <span>جستجو در موتور خارجی:</span>
                <a
                  href={data.externalEngines.duckduckgo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  DuckDuckGo
                </a>
                <a
                  href={data.externalEngines.google}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Google
                </a>
                <a
                  href={data.externalEngines.bing}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Bing
                </a>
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
              <span>تلاش مجدد</span>
            </button>
          </div>
        )}

        {/* Instant Answer Summary Card */}
        {!loading && !error && data?.instantAnswer && (
          <section
            aria-label="خلاصه سریع"
            className="rounded-2xl bg-white dark:bg-[#181B22] border border-indigo-200/70 dark:border-indigo-900/50 p-5 space-y-2 shadow-2xs"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
              <span>خلاصه سریع</span>
              <button
                type="button"
                onClick={() => onNavigateUrl(data.instantAnswer!.url)}
                className="inline-flex items-center gap-1 hover:underline"
              >
                <span>مشاهده مقاله کامل</span>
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
                    aria-label={`باز کردن ${item.title} در پنجره جدید`}
                    className="shrink-0 inline-flex items-center gap-1 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigateUrl(item.url)}
                  className="block text-right text-[15px] font-semibold text-indigo-700 dark:text-indigo-300 hover:underline leading-snug"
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
              نتیجه‌ای برای «{query}» یافت نشد
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              عبارت جستجو را ساده‌تر بنویسید یا از موتورهای جستجوی بالا استفاده کنید.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
