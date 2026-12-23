import { useEffect, useRef, useState } from 'react';

interface WelcomeSplashProps {
  visible: boolean;
  onFinish: () => void;
}

export function WelcomeSplash({ visible, onFinish }: WelcomeSplashProps) {
  const [fadingOut, setFadingOut] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!visible) return;
    setFadingOut(false);

    const fadeTimer = window.setTimeout(() => {
      setFadingOut(true);
    }, 2480);

    const closeTimer = window.setTimeout(() => {
      onFinish();
    }, 3000);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(closeTimer);
    };
  }, [visible, onFinish]);

  // Flagship-device volumetric silk light-field & orbital sparks on HTML5 Canvas
  useEffect(() => {
    if (!visible) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const startTime = performance.now();

    // Subtle floating luminous dust particles converging gently from center
    const particles = Array.from({ length: 46 }, (_, i) => {
      const angle = (i / 46) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 18 + Math.random() * 58;
      return {
        angle,
        radius: 10 + Math.random() * 44,
        speed,
        size: 0.9 + Math.random() * 1.9,
        alpha: 0.25 + Math.random() * 0.55,
        hue: i % 3 === 0 ? '#93C5FD' : i % 3 === 1 ? '#C7D2FE' : '#FDE68A',
      };
    });

    let raf = 0;
    const render = (now: number) => {
      const t = Math.min(3.2, (now - startTime) / 1000);
      const w = window.innerWidth;
      const h = window.innerHeight;
      const cx = w / 2;
      const cy = h / 2 - 22;

      ctx.clearRect(0, 0, w, h);

      // Smooth volumetric aurora waves sweeping around center
      const waveProgress = Math.min(1, t / 1.4);
      const easeOut = 1 - Math.pow(1 - waveProgress, 3);

      // Soft sapphire halo
      const g1 = ctx.createRadialGradient(
        cx - 60 + Math.sin(t * 1.4) * 40,
        cy - 20 + Math.cos(t * 1.1) * 24,
        10,
        cx,
        cy,
        Math.max(w, h) * 0.36 * easeOut + 40
      );
      g1.addColorStop(0, `rgba(99, 102, 241, ${0.26 * easeOut})`);
      g1.addColorStop(0.45, `rgba(56, 189, 248, ${0.1 * easeOut})`);
      g1.addColorStop(1, 'rgba(5, 7, 13, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);

      // Subtle warm champagne-gold accent glow opposing sapphire
      const g2 = ctx.createRadialGradient(
        cx + 70 - Math.sin(t * 1.2) * 35,
        cy + 30 - Math.cos(t * 1.3) * 20,
        6,
        cx + 40,
        cy + 15,
        Math.max(w, h) * 0.24 * easeOut + 20
      );
      g2.addColorStop(0, `rgba(253, 230, 138, ${0.13 * easeOut})`);
      g2.addColorStop(0.5, `rgba(129, 140, 248, ${0.06 * easeOut})`);
      g2.addColorStop(1, 'rgba(5, 7, 13, 0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);

      // Fine silk luminous orbit arcs
      ctx.save();
      ctx.translate(cx, cy);
      for (let ring = 0; ring < 2; ring++) {
        ctx.save();
        ctx.rotate((ring === 0 ? 1 : -1) * t * 0.45 + ring * 0.9);
        const rx = (115 + ring * 52) * easeOut;
        const ry = (42 + ring * 26) * easeOut;
        const grad = ctx.createLinearGradient(-rx, 0, rx, 0);
        grad.addColorStop(0, 'rgba(165, 180, 252, 0)');
        grad.addColorStop(0.5, ring === 0 ? 'rgba(165, 180, 252, 0.28)' : 'rgba(253, 230, 138, 0.22)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // Gently drifting light particles
      const fadeEnvelope = t < 0.35 ? t / 0.35 : t > 2.35 ? Math.max(0, (2.9 - t) / 0.55) : 1;
      for (const p of particles) {
        const dist = p.radius + p.speed * Math.pow(t, 0.85);
        const ang = p.angle + t * 0.14;
        const px = cx + Math.cos(ang) * dist;
        const py = cy + Math.sin(ang) * dist * 0.68;
        ctx.globalAlpha = p.alpha * fadeEnvelope;
        ctx.fillStyle = p.hue;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-label="صفحه خوش‌آمدگویی مرورگر سپنج"
      onClick={onFinish}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#05070D] text-white cursor-pointer select-none transition-all duration-500 ease-out ${
        fadingOut
          ? 'opacity-0 scale-[1.06] blur-md'
          : 'opacity-100 scale-100 blur-0'
      }`}
    >
      {/* Dynamic Volumetric Canvas Backdrop */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Deep Radial Vignette & Ambient Center Glow */}
      <div
        aria-hidden="true"
        className="boot-bloom pointer-events-none absolute h-[460px] w-[460px] rounded-full bg-radial from-indigo-500/20 via-sky-400/5 to-transparent blur-3xl"
      />

      {/* Optical Horizon Light Flare Sweep */}
      <div
        aria-hidden="true"
        className="boot-flare pointer-events-none absolute top-1/2 -translate-y-7 h-[1.5px] w-[72vw] max-w-2xl bg-gradient-to-r from-transparent via-indigo-200/90 to-transparent shadow-[0_0_24px_rgba(165,180,252,0.85)]"
      />

      {/* Center Stage: Emblem + Wordmark */}
      <div className="relative z-10 flex flex-col items-center text-center px-6">
        {/* Precision Animated Monogram Crest with Dual Light Ripples */}
        <div className="relative flex h-28 w-28 items-center justify-center mb-7">
          <span
            aria-hidden="true"
            className="boot-shockwave-1 pointer-events-none absolute inset-0 rounded-full border border-indigo-300/40"
          />
          <span
            aria-hidden="true"
            className="boot-shockwave-2 pointer-events-none absolute inset-1 rounded-full border border-amber-200/25"
          />

          <div className="boot-emblem relative flex h-24 w-24 items-center justify-center rounded-[28px] bg-gradient-to-b from-white/[0.11] to-white/[0.03] border border-white/15 backdrop-blur-xl shadow-[0_18px_60px_rgba(79,70,229,0.35),inset_0_1px_0_rgba(255,255,255,0.28)]">
            <svg
              viewBox="0 0 100 100"
              className="h-14 w-14 overflow-visible"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="sepanjBootStroke" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FDE68A" />
                  <stop offset="50%" stopColor="#E0E7FF" />
                  <stop offset="100%" stopColor="#60A5FA" />
                </linearGradient>
                <linearGradient id="sepanjNeedle" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="100%" stopColor="#818CF8" />
                </linearGradient>
              </defs>

              {/* Outer Astrolabe Ring Drawing Itself */}
              <circle
                cx="50"
                cy="50"
                r="40"
                stroke="url(#sepanjBootStroke)"
                strokeWidth="2.4"
                strokeLinecap="round"
                className="boot-stroke"
              />

              {/* Subtle Inner Precision Orbit */}
              <circle
                cx="50"
                cy="50"
                r="28"
                stroke="rgba(224,231,255,0.28)"
                strokeWidth="1.2"
                strokeDasharray="3 5"
                className="boot-stroke"
              />

              {/* Bespoke 4-Point Compass Star Needle */}
              <g className="boot-needle">
                <path
                  d="M50 17 L57.5 42.5 L83 50 L57.5 57.5 L50 83 L42.5 57.5 L17 50 L42.5 42.5 Z"
                  fill="url(#sepanjNeedle)"
                  fillOpacity="0.92"
                />
                <circle cx="50" cy="50" r="4.5" fill="#0B1020" />
              </g>
            </svg>
          </div>
        </div>

        {/* Hero Welcome Typography with Specular Sweep */}
        <div className="boot-title space-y-2">
          <h1 className="boot-title-shimmer text-4xl sm:text-5xl font-bold tracking-tight leading-tight">
            خوش آمدید
          </h1>
        </div>

        {/* Expanding Hairline Light Divider */}
        <div
          aria-hidden="true"
          className="boot-line my-4 h-px w-44 bg-gradient-to-r from-transparent via-indigo-300/70 to-transparent"
        />

        {/* Subtitle */}
        <p className="boot-subtitle text-sm sm:text-base font-light tracking-wide text-slate-300/90">
          مرورگر سپنج — سرپناهی امن در هیاهوی وب
        </p>
      </div>

      {/* Ultra-minimal Flagship Boot Progress Beam */}
      <div className="pointer-events-none absolute bottom-10 inset-x-0 flex flex-col items-center gap-3">
        <div className="h-[2px] w-36 overflow-hidden rounded-full bg-white/10">
          <div className="boot-progress h-full w-full rounded-full bg-gradient-to-l from-amber-200 via-indigo-300 to-sky-300" />
        </div>
      </div>
    </div>
  );
}
