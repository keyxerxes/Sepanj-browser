import { useEffect, useState, useCallback, useRef } from 'react';
import { useI18n } from '../i18n';

interface WelcomeSplashProps {
  visible: boolean;
  onFinish: () => void;
}

type SplashPhase = 'enter' | 'exit';

export function WelcomeSplash({ visible, onFinish }: WelcomeSplashProps) {
  const { tr, dir } = useI18n();
  const [phase, setPhase] = useState<SplashPhase>('enter');
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('dark')
      : false
  );
  const [logoError, setLogoError] = useState(false);
  const exitedRef = useRef(false);
  const finishTimerRef = useRef<number | null>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const triggerExit = useCallback(() => {
    if (exitedRef.current) return;
    exitedRef.current = true;
    setPhase('exit');
    finishTimerRef.current = window.setTimeout(() => {
      finishTimerRef.current = null;
      onFinishRef.current();
    }, 480);
  }, []);

  useEffect(() => {
    if (!visible) return;
    exitedRef.current = false;
    setPhase('enter');
    setIsDark(document.documentElement.classList.contains('dark'));

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const autoExitDelay = prefersReduced ? 950 : 1950;
    const autoTimer = window.setTimeout(triggerExit, autoExitDelay);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerExit();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(autoTimer);
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
        finishTimerRef.current = null;
      }
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [visible, triggerExit]);

  if (!visible) return null;

  const isExiting = phase === 'exit';

  return (
    <div
      dir={dir}
      role="dialog"
      aria-label={tr('صفحه خوش‌آمدگویی مرورگر سپنج', 'Sepanj Browser Welcome Screen')}
      onClick={triggerExit}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden cursor-pointer select-none ${
        isDark
          ? 'bg-[#050914] text-slate-50'
          : 'bg-[#F6F8FC] text-slate-900'
      } ${isExiting ? 'sepanj-splash-exit' : ''}`}
    >
      {/* Subtle architectural light pools anchored in the logo's exact Cobalt & Amber palette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
      >
        <div
          className={`sepanj-ambient-cobalt absolute -top-24 h-[520px] w-[740px] rounded-full blur-3xl ${
            isDark
              ? 'bg-radial from-blue-600/22 via-blue-700/8 to-transparent'
              : 'bg-radial from-blue-500/14 via-sky-400/6 to-transparent'
          }`}
        />
        <div
          className={`sepanj-ambient-amber absolute h-[380px] w-[460px] rounded-full blur-3xl ${
            isDark
              ? 'bg-radial from-amber-500/14 via-amber-400/4 to-transparent'
              : 'bg-radial from-amber-400/16 via-orange-300/6 to-transparent'
          }`}
        />
      </div>

      {/* Precision fine-line drafting dot grid (whisper-quiet architectural geometry) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${
          isDark ? 'sepanj-draft-grid-dark' : 'sepanj-draft-grid-light'
        }`}
      />

      {/* Central Architectural Stage */}
      <div
        className={`sepanj-stage relative z-10 flex flex-col items-center justify-center px-6 -mt-3 ${
          isExiting ? 'sepanj-stage-exit' : ''
        }`}
      >
        {/* Portal Frame: Persian Pointed Arch + Astrolabe Compass Dial + Official Logo */}
        <div
          className={`relative flex h-60 w-60 sm:h-68 sm:w-68 items-center justify-center ${
            isExiting ? 'sepanj-portal-exit' : ''
          }`}
        >
          {/* SVG Architectural Portal & Geometric Drafting Lines */}
          <svg
            viewBox="0 0 240 240"
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="sepanjArchCobalt" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={isDark ? '#1E3A8A' : '#1E40AF'} stopOpacity="0.12" />
                <stop offset="55%" stopColor={isDark ? '#3B82F6' : '#2563EB'} stopOpacity="0.95" />
                <stop offset="100%" stopColor={isDark ? '#93C5FD' : '#3B82F6'} stopOpacity="1" />
              </linearGradient>
              <linearGradient id="sepanjArchAmber" x1="100%" y1="100%" x2="0%" y2="0%">
                <stop offset="0%" stopColor={isDark ? '#92400E' : '#B45309'} stopOpacity="0.12" />
                <stop offset="50%" stopColor={isDark ? '#F59E0B' : '#D97706'} stopOpacity="0.95" />
                <stop offset="100%" stopColor="#FDE68A" stopOpacity="1" />
              </linearGradient>
              <linearGradient id="sepanjBaseHairline" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={isDark ? '#3B82F6' : '#2563EB'} stopOpacity="0" />
                <stop offset="50%" stopColor={isDark ? '#94A3B8' : '#334155'} stopOpacity="0.5" />
                <stop offset="100%" stopColor={isDark ? '#F59E0B' : '#D97706'} stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Rotating Outer Astrolabe Calibration Ring */}
            <g className="sepanj-astrolabe">
              <circle
                cx="120"
                cy="120"
                r="112"
                stroke={isDark ? 'rgba(148,163,184,0.16)' : 'rgba(30,58,138,0.12)'}
                strokeWidth="0.85"
              />
              <circle
                cx="120"
                cy="120"
                r="103"
                stroke={isDark ? 'rgba(96,165,250,0.22)' : 'rgba(37,99,235,0.16)'}
                strokeWidth="0.85"
                strokeDasharray="2 7"
              />
              {/* 8 precision cardinal/diagonal drafting ticks */}
              <line x1="120" y1="3" x2="120" y2="12" stroke={isDark ? 'rgba(251,191,36,0.6)' : 'rgba(217,119,6,0.5)'} strokeWidth="1.2" strokeLinecap="round" />
              <line x1="120" y1="228" x2="120" y2="237" stroke={isDark ? 'rgba(148,163,184,0.38)' : 'rgba(30,58,138,0.3)'} strokeWidth="1" strokeLinecap="round" />
              <line x1="3" y1="120" x2="12" y2="120" stroke={isDark ? 'rgba(96,165,250,0.48)' : 'rgba(37,99,235,0.36)'} strokeWidth="1" strokeLinecap="round" />
              <line x1="228" y1="120" x2="237" y2="120" stroke={isDark ? 'rgba(96,165,250,0.48)' : 'rgba(37,99,235,0.36)'} strokeWidth="1" strokeLinecap="round" />
              <line x1="38" y1="38" x2="43" y2="43" stroke={isDark ? 'rgba(148,163,184,0.24)' : 'rgba(30,58,138,0.18)'} strokeWidth="0.9" strokeLinecap="round" />
              <line x1="202" y1="38" x2="197" y2="43" stroke={isDark ? 'rgba(148,163,184,0.24)' : 'rgba(30,58,138,0.18)'} strokeWidth="0.9" strokeLinecap="round" />
              <line x1="38" y1="202" x2="43" y2="197" stroke={isDark ? 'rgba(148,163,184,0.24)' : 'rgba(30,58,138,0.18)'} strokeWidth="0.9" strokeLinecap="round" />
              <line x1="202" y1="202" x2="197" y2="197" stroke={isDark ? 'rgba(148,163,184,0.24)' : 'rgba(30,58,138,0.18)'} strokeWidth="0.9" strokeLinecap="round" />
            </g>

            {/* Twin Persian Pointed-Arch ("طاق") Ribbons rising to meet cleanly at the apex keystone */}
            <path
              d="M44 186 L44 114 C44 68 76 36 120 18"
              stroke="url(#sepanjArchCobalt)"
              strokeWidth="2.1"
              strokeLinecap="round"
              pathLength="100"
              className="sepanj-arch-stroke-left"
            />
            <path
              d="M196 186 L196 114 C196 68 164 36 120 18"
              stroke="url(#sepanjArchAmber)"
              strokeWidth="2.1"
              strokeLinecap="round"
              pathLength="100"
              className="sepanj-arch-stroke-right"
            />

            {/* Delicate inner hairline shadow arch */}
            <path
              d="M55 182 L55 116 C55 76 82 48 120 31 C158 48 185 76 185 116 L185 182"
              stroke={isDark ? 'rgba(226,232,240,0.14)' : 'rgba(30,58,138,0.14)'}
              strokeWidth="0.95"
              strokeLinecap="round"
              pathLength="100"
              className="sepanj-inner-arch"
            />

            {/* Architectural horizontal foundation plinth cleanly beneath the floating logo */}
            <line
              x1="32"
              y1="188"
              x2="208"
              y2="188"
              stroke="url(#sepanjBaseHairline)"
              strokeWidth="1.2"
              strokeLinecap="round"
              className="sepanj-plinth"
            />

            {/* Sharp Geometric Keystone Glint at the Arch Apex (outer translate avoids transform conflicts) */}
            <g transform="translate(120, 18)">
              <g className="sepanj-keystone">
                <path
                  d="M0 -8.5 L2.6 -2.6 L8.5 0 L2.6 2.6 L0 8.5 L-2.6 2.6 L-8.5 0 L-2.6 -2.6 Z"
                  fill={isDark ? '#FDE68A' : '#F59E0B'}
                />
                <circle r="2.2" fill={isDark ? '#FFFFFF' : '#FFFBEB'} />
              </g>
            </g>
          </svg>

          {/* Official Sepanj Logo Medallion — pure transparent on Light Mode, sculpted porcelain tile on Dark Mode */}
          <div
            className={`sepanj-logo-shell relative flex items-center justify-center overflow-hidden ${
              isDark
                ? 'h-24 w-24 sm:h-28 sm:w-28 rounded-[28px] bg-gradient-to-b from-[#F8FAFC] to-[#E9EEF7] shadow-[0_24px_65px_-12px_rgba(37,99,235,0.5),0_12px_30px_-12px_rgba(245,158,11,0.3),inset_0_1px_0_rgba(255,255,255,1)] ring-1 ring-white/75'
                : 'h-24 w-24 sm:h-28 sm:w-28 rounded-[26px]'
            }`}
          >
            {!logoError ? (
              <img
                src="/icon.png"
                alt={tr('لوگوی رسمی مرورگر سپنج', 'Official Sepanj Browser Logo')}
                draggable={false}
                onError={() => setLogoError(true)}
                className={`sepanj-logo-mark select-none object-contain ${
                  isDark
                    ? 'h-[80%] w-[80%]'
                    : 'h-[94%] w-[94%] drop-shadow-[0_14px_24px_rgba(30,64,175,0.16)]'
                }`}
              />
            ) : (
              <svg
                viewBox="0 0 100 100"
                className="sepanj-logo-mark h-20 w-20"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M22 58 C22 30 38 14 50 10 C62 14 78 30 78 58"
                  stroke="#2563EB"
                  strokeWidth="10"
                  strokeLinecap="round"
                />
                <path
                  d="M50 32 L64 56 L55 56 C55 72 44 82 26 82"
                  stroke="#F59E0B"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}

            {/* Single optical crystal light sheen passing diagonally across the emblem */}
            <div
              aria-hidden="true"
              className="sepanj-crystal-sheen pointer-events-none absolute -inset-6 bg-gradient-to-tr from-transparent via-white/60 to-transparent"
            />
          </div>
        </div>

        {/* Baseline-Masked Brand Wordmark Reveal ("سپنج") */}
        <div className="mt-2 overflow-hidden px-4 py-1">
          <h1
            className={`sepanj-wordmark text-4xl sm:text-[46px] font-bold tracking-tight leading-none ${
              isDark ? 'text-white' : 'text-slate-900'
            }`}
          >
            {tr('سپنج', 'Sepanj')}
          </h1>
        </div>

        {/* Expanding Dual-Tone Architectural Hairline */}
        <div
          aria-hidden="true"
          className={`sepanj-rule my-3.5 h-[1.5px] w-36 rounded-full ${
            isDark
              ? 'bg-gradient-to-r from-transparent via-amber-300/80 to-transparent'
              : 'bg-gradient-to-r from-transparent via-blue-600/60 to-transparent'
          }`}
        />

        {/* Whisper-quiet Subtitle (clean typography, zero pills, zero clutter) */}
        <div className="overflow-hidden px-2 py-0.5">
          <p
            className={`sepanj-subtitle text-[13px] sm:text-sm font-medium ${
              isDark ? 'text-slate-300/85' : 'text-slate-600'
            }`}
          >
            {tr('سرپناهی امن و آرام در هیاهوی وب', 'A calm, secure shelter in the noise of the web')}
          </p>
        </div>
      </div>

      {/* Ultra-minimal unobtrusive skip cue */}
      <span
        className={`sepanj-skip-hint pointer-events-none absolute bottom-7 text-[11px] font-normal transition-opacity duration-300 ${
          isExiting
            ? 'opacity-0'
            : isDark
              ? 'text-slate-500'
              : 'text-slate-400'
        }`}
      >
        {tr('برای ورود سریع کلیک کنید', 'Click anywhere to enter')}
      </span>
    </div>
  );
}
