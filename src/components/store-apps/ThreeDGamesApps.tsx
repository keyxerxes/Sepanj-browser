import { useState, useEffect, useRef } from 'react';
import { RotateCcw, Play, Pause } from 'lucide-react';
import { useI18n } from '../../i18n';

// ============================================================================
// 1. 3D NEON TUNNEL RUNNER
// ============================================================================
export function TunnelRunner3DApp() {
  const { isEn, dir } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [running, setRunning] = useState(true);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem('sepanj.3dtunnel.best') || '0'));
  const stateRef = useRef({
    lane: 0, // -1, 0, 1
    x: 0,
    speed: 0.24,
    score: 0,
    zScroll: 0,
    obstacles: [] as { lane: number; z: number; color: string }[],
    dead: false,
  });

  const reset = () => {
    stateRef.current = {
      lane: 0,
      x: 0,
      speed: 0.24,
      score: 0,
      zScroll: 0,
      obstacles: [
        { lane: -1, z: 14, color: '#F43F5E' },
        { lane: 1, z: 22, color: '#F59E0B' },
        { lane: 0, z: 30, color: '#38BDF8' },
      ],
      dead: false,
    };
    setScore(0);
    setGameOver(false);
    setRunning(true);
  };

  useEffect(() => {
    reset();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        stateRef.current.lane = Math.max(-1, stateRef.current.lane - 1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        stateRef.current.lane = Math.min(1, stateRef.current.lane + 1);
      } else if (e.key === ' ' && stateRef.current.dead) {
        e.preventDefault();
        reset();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    let raf = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const project = (wx: number, wy: number, wz: number) => {
      const fov = 340;
      const z = Math.max(0.2, wz);
      return {
        sx: canvas.width / 2 + (wx / z) * fov,
        sy: canvas.height / 2 + (wy / z) * fov,
        scale: fov / z,
      };
    };

    const tick = () => {
      const s = stateRef.current;
      const w = canvas.width;
      const h = canvas.height;

      if (running && !s.dead) {
        s.x += (s.lane * 1.45 - s.x) * 0.22;
        s.speed = Math.min(0.65, s.speed + 0.00012);
        s.zScroll = (s.zScroll + s.speed) % 2;
        s.score += 1;
        if (s.score % 5 === 0) setScore(Math.floor(s.score / 5));

        for (const ob of s.obstacles) {
          ob.z -= s.speed;
          if (ob.z < 1.35 && ob.z > 0.5 && Math.abs(ob.lane * 1.45 - s.x) < 0.8) {
            s.dead = true;
            setGameOver(true);
            const finalScore = Math.floor(s.score / 5);
            setScore(finalScore);
            setBest((prev) => {
              const next = Math.max(prev, finalScore);
              localStorage.setItem('sepanj.3dtunnel.best', String(next));
              return next;
            });
          }
          if (ob.z <= 0.3) {
            ob.z = 26 + Math.random() * 10;
            ob.lane = [-1, 0, 1][Math.floor(Math.random() * 3)];
          }
        }
      }

      // Draw deep space backdrop
      ctx.fillStyle = '#0B1020';
      ctx.fillRect(0, 0, w, h);

      // Perspective tunnel rings
      for (let i = 14; i >= 1; i--) {
        const z = i * 2 - s.zScroll;
        const p1 = project(-2.6, -1.6, z);
        const p2 = project(2.6, 1.6, z);
        ctx.strokeStyle = `rgba(56, 189, 248, ${Math.max(0.08, 0.55 - z / 32)})`;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(p1.sx, p1.sy, p2.sx - p1.sx, p2.sy - p1.sy);
      }

      // Floor lane dividers
      [-2.2, -0.73, 0.73, 2.2].forEach((lx) => {
        const near = project(lx, 1.55, 0.8);
        const far = project(lx, 1.55, 28);
        ctx.strokeStyle = 'rgba(129, 140, 248, 0.35)';
        ctx.beginPath();
        ctx.moveTo(near.sx, near.sy);
        ctx.lineTo(far.sx, far.sy);
        ctx.stroke();
      });

      // Obstacles sorted far-to-near
      const sorted = [...s.obstacles].sort((a, b) => b.z - a.z);
      for (const ob of sorted) {
        const ox = ob.lane * 1.45;
        const frontTL = project(ox - 0.55, 0.25, ob.z);
        const frontBR = project(ox + 0.55, 1.55, ob.z);
        const backTL = project(ox - 0.55, 0.25, ob.z + 0.9);
        const backBR = project(ox + 0.55, 1.55, ob.z + 0.9);

        // Top face
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.beginPath();
        ctx.moveTo(frontTL.sx, frontTL.sy);
        ctx.lineTo(frontBR.sx, frontTL.sy);
        ctx.lineTo(backBR.sx, backTL.sy);
        ctx.lineTo(backTL.sx, backTL.sy);
        ctx.closePath();
        ctx.fill();

        // Front face
        ctx.fillStyle = ob.color;
        ctx.fillRect(frontTL.sx, frontTL.sy, frontBR.sx - frontTL.sx, frontBR.sy - frontTL.sy);
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.strokeRect(frontTL.sx, frontTL.sy, frontBR.sx - frontTL.sx, frontBR.sy - frontTL.sy);
      }

      // Player 3D ship wedge
      const shipTop = project(s.x, 1.0, 1.55);
      const shipL = project(s.x - 0.5, 1.48, 1.15);
      const shipR = project(s.x + 0.5, 1.48, 1.15);
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(shipTop.sx, shipTop.sy);
      ctx.lineTo(shipL.sx, shipL.sy);
      ctx.lineTo(shipR.sx, shipR.sy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#E0F2FE';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  return (
    <div dir={dir} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4 font-mono-code">
          <span>{isEn ? 'Score:' : 'امتیاز:'} <strong className="text-indigo-600 dark:text-indigo-400">{score}</strong></span>
          <span>{isEn ? 'Best:' : 'رکورد:'} <strong className="text-emerald-600 dark:text-emerald-400">{best}</strong></span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1"
          >
            {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{running ? (isEn ? 'Pause' : 'توقف') : (isEn ? 'Resume' : 'ادامه')}</span>
          </button>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 text-white px-3 py-1"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{isEn ? 'Restart' : 'شروع مجدد'}</span>
          </button>
        </div>
      </div>

      <div className="relative">
        <canvas ref={canvasRef} width={720} height={360} className="w-full rounded-2xl border border-slate-800" />
        {gameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-slate-950/75 text-white gap-3">
            <div className="text-xl font-bold">{isEn ? 'Collision!' : 'برخورد با مانع!'}</div>
            <div className="text-sm font-mono-code">{isEn ? `Final score: ${score}` : `امتیاز نهایی: ${score}`}</div>
            <button type="button" onClick={reset} className="rounded-xl bg-indigo-600 hover:bg-indigo-700 px-5 py-2 text-xs font-semibold">
              {isEn ? 'Play Again (Space)' : 'بازی دوباره (Space)'}
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => { stateRef.current.lane = Math.min(1, stateRef.current.lane + 1); }}
          className="rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-2 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          {isEn ? 'Move Right (→)' : 'حرکت به راست (→)'}
        </button>
        <button
          type="button"
          onClick={() => { stateRef.current.lane = Math.max(-1, stateRef.current.lane - 1); }}
          className="rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-2 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          {isEn ? 'Move Left (←)' : 'حرکت به چپ (←)'}
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// 2. 3D INTERACTIVE SOLAR SYSTEM EXPLORER
// ============================================================================
const PLANETS = [
  { name: 'عطارد (Mercury)', enName: 'Mercury', dist: 44, size: 4, speed: 0.038, color: '#94A3B8', fact: 'نزدیک‌ترین سیاره به خورشید؛ یک سال آن فقط ۸۸ روز زمینی است.', enFact: 'Closest planet to the Sun; one year lasts just 88 Earth days.' },
  { name: 'زهره (Venus)', enName: 'Venus', dist: 64, size: 6.5, speed: 0.026, color: '#FBBF24', fact: 'داغ‌ترین سیاره منظومه شمسی به‌دلیل اثر گلخانه‌ای شدید.', enFact: 'Hottest planet in the Solar System due to its extreme greenhouse effect.' },
  { name: 'زمین (Earth)', enName: 'Earth', dist: 88, size: 7, speed: 0.02, color: '#38BDF8', fact: 'تنها سیاره شناخته‌شده دارای حیات و آب مایع فراوان.', enFact: 'The only known planet supporting life and abundant liquid water.' },
  { name: 'مریخ (Mars)', enName: 'Mars', dist: 112, size: 5.5, speed: 0.015, color: '#EF4444', fact: 'سیاره سرخ با بلندترین آتشفشان منظومه شمسی (المپوس مونس).', enFact: 'The Red Planet, home to Olympus Mons, the tallest volcano in the Solar System.' },
  { name: 'مشتری (Jupiter)', enName: 'Jupiter', dist: 148, size: 13, speed: 0.009, color: '#F59E0B', fact: 'بزرگ‌ترین سیاره منظومه شمسی با بیش از ۹۰ قمر شناخته شده.', enFact: 'Largest planet in the Solar System with over 90 known moons.' },
  { name: 'زحل (Saturn)', enName: 'Saturn', dist: 185, size: 11, speed: 0.0068, color: '#FDE68A', fact: 'مشهور به حلقه‌های یخی و سنگی باشکوه در اطراف استوا.', enFact: 'Famous for its sweeping rings of ice and rock around its equator.' },
  { name: 'اورانوس (Uranus)', enName: 'Uranus', dist: 218, size: 8.5, speed: 0.0046, color: '#22D3EE', fact: 'محور چرخش آن حدود ۹۸ درجه کج است و به پهلو می‌چرخد.', enFact: 'Its axis is tilted about 98 degrees, so it orbits on its side.' },
  { name: 'نپتون (Neptune)', enName: 'Neptune', dist: 248, size: 8.5, speed: 0.0036, color: '#3B82F6', fact: 'بادخیزترین سیاره منظومه شمسی با سرعت باد تا ۲۱۰۰ کیلومتر بر ساعت.', enFact: 'Windiest planet in the Solar System with gusts reaching 2,100 km/h.' },
];

export function SolarSystem3DApp() {
  const { isEn, dir } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [speedMult, setSpeedMult] = useState(1);
  const [selectedPlanet, setSelectedPlanet] = useState(PLANETS[2]);
  const camRef = useRef({ yaw: 0.4, pitch: 0.55, dragging: false, lx: 0, ly: 0, t: 0 });

  useEffect(() => {
    let raf = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const project = (x: number, y: number, z: number) => {
      const { yaw, pitch } = camRef.current;
      const x1 = x * Math.cos(yaw) - z * Math.sin(yaw);
      const z1 = x * Math.sin(yaw) + z * Math.cos(yaw);
      const y2 = y * Math.cos(pitch) - z1 * Math.sin(pitch);
      const z2 = y * Math.sin(pitch) + z1 * Math.cos(pitch);
      const dist = 540 + z2;
      const scale = 520 / Math.max(120, dist);
      return { sx: canvas.width / 2 + x1 * scale, sy: canvas.height / 2 + y2 * scale, scale, depth: z2 };
    };

    const draw = () => {
      camRef.current.t += 0.6 * speedMult;
      const t = camRef.current.t;
      ctx.fillStyle = '#070B14';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Orbit rings
      PLANETS.forEach((p) => {
        ctx.strokeStyle = 'rgba(148,163,184,0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.12) {
          const pt = project(Math.cos(a) * p.dist, 0, Math.sin(a) * p.dist);
          if (a === 0) ctx.moveTo(pt.sx, pt.sy);
          else ctx.lineTo(pt.sx, pt.sy);
        }
        ctx.stroke();
      });

      // Collect Sun + Planets for depth sorting
      const bodies: { name: string; sx: number; sy: number; r: number; color: string; depth: number; isSaturn?: boolean; isSun?: boolean }[] = [];
      const sunPt = project(0, 0, 0);
      bodies.push({ name: isEn ? 'Sun' : 'خورشید', sx: sunPt.sx, sy: sunPt.sy, r: 22 * sunPt.scale, color: '#FACC15', depth: sunPt.depth, isSun: true });

      PLANETS.forEach((p, idx) => {
        const ang = t * p.speed + idx * 1.1;
        const pt = project(Math.cos(ang) * p.dist, 0, Math.sin(ang) * p.dist);
        bodies.push({
          name: isEn ? p.enName : p.name.split(' ')[0],
          sx: pt.sx,
          sy: pt.sy,
          r: p.size * pt.scale,
          color: p.color,
          depth: pt.depth,
          isSaturn: p.enName === 'Saturn',
        });
      });

      bodies.sort((a, b) => b.depth - a.depth);
      for (const b of bodies) {
        if (b.isSun) {
          const grad = ctx.createRadialGradient(b.sx, b.sy, 2, b.sx, b.sy, b.r * 2.2);
          grad.addColorStop(0, '#FEF08A');
          grad.addColorStop(0.5, '#F59E0B');
          grad.addColorStop(1, 'rgba(245,158,11,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(b.sx, b.sy, b.r * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.sx, b.sy, Math.max(2, b.r), 0, Math.PI * 2);
        ctx.fill();

        if (b.isSaturn) {
          ctx.strokeStyle = 'rgba(253,230,138,0.75)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(b.sx, b.sy, b.r * 1.9, b.r * 0.6, 0.25, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = 'rgba(226,232,240,0.85)';
        ctx.font = '10px Vazirmatn, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(b.name, b.sx, b.sy - b.r - 5);
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [speedMult, isEn]);

  return (
    <div dir={dir} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-slate-500">{isEn ? 'Drag across space to rotate the 3D camera.' : 'با کشیدن موس روی فضا، زاویه دوربین سه‌بعدی را بچرخانید.'}</span>
        <div className="flex items-center gap-2">
          <span>{isEn ? `Orbit speed: ${speedMult.toFixed(1)}×` : `سرعت گردش: ${speedMult.toFixed(1)}×`}</span>
          <input type="range" min={0} max={3} step={0.1} value={speedMult} onChange={(e) => setSpeedMult(Number(e.target.value))} className="w-28 accent-indigo-600" />
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={720}
        height={350}
        onMouseDown={(e) => {
          camRef.current.dragging = true;
          camRef.current.lx = e.clientX;
          camRef.current.ly = e.clientY;
        }}
        onMouseMove={(e) => {
          if (!camRef.current.dragging) return;
          camRef.current.yaw += (e.clientX - camRef.current.lx) * 0.008;
          camRef.current.pitch = Math.max(-1.2, Math.min(1.3, camRef.current.pitch + (e.clientY - camRef.current.ly) * 0.008));
          camRef.current.lx = e.clientX;
          camRef.current.ly = e.clientY;
        }}
        onMouseUp={() => { camRef.current.dragging = false; }}
        onMouseLeave={() => { camRef.current.dragging = false; }}
        className="w-full rounded-2xl border border-slate-800 cursor-grab active:cursor-grabbing"
      />

      <div className="flex flex-wrap gap-1.5">
        {PLANETS.map((p) => (
          <button
            key={p.enName}
            type="button"
            onClick={() => setSelectedPlanet(p)}
            className={`rounded-lg px-2.5 py-1 text-xs border transition-colors ${
              selectedPlanet.enName === p.enName
                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-semibold'
                : 'border-slate-200 dark:border-slate-700'
            }`}
          >
            {isEn ? p.enName : p.name.split(' ')[0]}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#12151C] p-3 text-xs">
        <div className="font-bold text-slate-900 dark:text-slate-100">{isEn ? selectedPlanet.enName : selectedPlanet.name}</div>
        <p className="mt-1 text-slate-600 dark:text-slate-300">{isEn ? selectedPlanet.enFact : selectedPlanet.fact}</p>
      </div>
    </div>
  );
}

// ============================================================================
// 3. 3D STARFIGHTER ASTEROID SHOOTER
// ============================================================================
export function Starfighter3DApp() {
  const { isEn, dir } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [hp, setHp] = useState(3);
  const stateRef = useRef({
    aimX: 0,
    aimY: 0,
    laserFlash: 0,
    score: 0,
    hp: 3,
    stars: Array.from({ length: 70 }, () => ({ x: (Math.random() - 0.5) * 16, y: (Math.random() - 0.5) * 10, z: Math.random() * 20 + 1 })),
    rocks: Array.from({ length: 6 }, (_, i) => ({ x: (Math.random() - 0.5) * 6, y: (Math.random() - 0.5) * 3.5, z: 10 + i * 4 })),
  });

  const fire = () => {
    const s = stateRef.current;
    if (s.hp <= 0) return;
    s.laserFlash = 6;
    for (const r of s.rocks) {
      const sx = (r.x / r.z) * 320;
      const sy = (r.y / r.z) * 320;
      if (Math.hypot(sx - s.aimX, sy - s.aimY) < (240 / r.z) + 20) {
        r.z = 22 + Math.random() * 8;
        r.x = (Math.random() - 0.5) * 7;
        r.y = (Math.random() - 0.5) * 4;
        s.score += 10;
        setScore(s.score);
      }
    }
  };

  const reset = () => {
    stateRef.current.score = 0;
    stateRef.current.hp = 3;
    stateRef.current.rocks.forEach((r, i) => {
      r.z = 12 + i * 4;
      r.x = (Math.random() - 0.5) * 6;
      r.y = (Math.random() - 0.5) * 3.5;
    });
    setScore(0);
    setHp(3);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ') {
        e.preventDefault();
        fire();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    let raf = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loop = () => {
      const s = stateRef.current;
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;

      ctx.fillStyle = '#070A12';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Starfield
      ctx.fillStyle = '#E2E8F0';
      for (const st of s.stars) {
        st.z -= 0.18;
        if (st.z <= 0.3) st.z = 20;
        const px = cx + (st.x / st.z) * 320;
        const py = cy + (st.y / st.z) * 320;
        const sz = Math.max(1, 3 - st.z * 0.12);
        ctx.fillRect(px, py, sz, sz);
      }

      // Asteroids
      if (s.hp > 0) {
        for (const r of s.rocks) {
          r.z -= 0.085 + s.score * 0.0002;
          if (r.z <= 0.8) {
            r.z = 22;
            r.x = (Math.random() - 0.5) * 6;
            r.y = (Math.random() - 0.5) * 3.5;
            s.hp = Math.max(0, s.hp - 1);
            setHp(s.hp);
          }
          const px = cx + (r.x / r.z) * 320;
          const py = cy + (r.y / r.z) * 320;
          const rad = Math.max(4, 200 / r.z);
          ctx.strokeStyle = '#F59E0B';
          ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let k = 0; k < 7; k++) {
            const a = (k / 7) * Math.PI * 2 + r.z * 0.3;
            const rr = rad * (k % 2 === 0 ? 1 : 0.78);
            if (k === 0) ctx.moveTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr);
            else ctx.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }

      // Laser beams
      if (s.laserFlash > 0) {
        s.laserFlash--;
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(80, canvas.height);
        ctx.lineTo(cx + s.aimX, cy + s.aimY);
        ctx.moveTo(canvas.width - 80, canvas.height);
        ctx.lineTo(cx + s.aimX, cy + s.aimY);
        ctx.stroke();
      }

      // Crosshair
      const ax = cx + s.aimX;
      const ay = cy + s.aimY;
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(ax, ay, 16, 0, Math.PI * 2);
      ctx.moveTo(ax - 22, ay);
      ctx.lineTo(ax + 22, ay);
      ctx.moveTo(ax, ay - 22);
      ctx.lineTo(ax, ay + 22);
      ctx.stroke();

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div dir={dir} className="space-y-3">
      <div className="flex items-center justify-between text-xs">
        <div className="flex gap-4 font-mono-code">
          <span>{isEn ? 'Score:' : 'امتیاز:'} <strong className="text-indigo-600 dark:text-indigo-400">{score}</strong></span>
          <span>{isEn ? 'Shield:' : 'سپر سفینه:'} <strong className="text-rose-500">{'♥'.repeat(hp) || (isEn ? 'Empty' : 'خالی')}</strong></span>
        </div>
        <button type="button" onClick={reset} className="rounded-lg bg-indigo-600 px-3 py-1 text-white">
          {isEn ? 'Restart' : 'شروع مجدد'}
        </button>
      </div>
      <div className="relative">
        <canvas
          ref={canvasRef}
          width={720}
          height={350}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            stateRef.current.aimX = ((e.clientX - rect.left) / rect.width - 0.5) * 720;
            stateRef.current.aimY = ((e.clientY - rect.top) / rect.height - 0.5) * 350;
          }}
          onClick={fire}
          className="w-full rounded-2xl border border-slate-800 cursor-crosshair"
        />
        {hp <= 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-slate-950/75 text-white gap-3">
            <div className="text-lg font-bold">{isEn ? 'Shield depleted!' : 'سپر سفینه از کار افتاد!'}</div>
            <div className="text-sm font-mono-code">{isEn ? `Score: ${score}` : `امتیاز: ${score}`}</div>
            <button type="button" onClick={reset} className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold">
              {isEn ? 'New Mission' : 'مأموریت جدید'}
            </button>
          </div>
        )}
      </div>
      <p className="text-center text-xs text-slate-500">
        {isEn ? 'Aim with your mouse and click or press Space to fire.' : 'با موس نشانه‌گیری کنید و با کلیک یا کلید Space شلیک کنید.'}
      </p>
    </div>
  );
}

// ============================================================================
// 4. 3D POLYHEDRA & GEOMETRY LAB (Euler's Formula V - E + F = 2)
// ============================================================================
type SolidKey = 'cube' | 'tetra' | 'octa' | 'pyramid';
const SOLIDS: Record<SolidKey, { name: string; enName: string; v: [number, number, number][]; edges: [number, number][]; V: number; E: number; F: number }> = {
  cube: {
    name: 'مکعب (شش‌وجهی)',
    enName: 'Cube (Hexahedron)',
    v: [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],
    edges: [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]],
    V: 8, E: 12, F: 6,
  },
  tetra: {
    name: 'چهاروجهی منتظم',
    enName: 'Tetrahedron',
    v: [[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]],
    edges: [[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]],
    V: 4, E: 6, F: 4,
  },
  octa: {
    name: 'هشت‌وجهی منتظم',
    enName: 'Octahedron',
    v: [[1.3,0,0],[-1.3,0,0],[0,1.3,0],[0,-1.3,0],[0,0,1.3],[0,0,-1.3]],
    edges: [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]],
    V: 6, E: 12, F: 8,
  },
  pyramid: {
    name: 'هرم مربع‌القاعده',
    enName: 'Square Pyramid',
    v: [[-1.1,1,-1.1],[1.1,1,-1.1],[1.1,1,1.1],[-1.1,1,1.1],[0,-1.2,0]],
    edges: [[0,1],[1,2],[2,3],[3,0],[0,4],[1,4],[2,4],[3,4]],
    V: 5, E: 8, F: 5,
  },
};

export function Polyhedra3DApp() {
  const { isEn, dir } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [solidKey, setSolidKey] = useState<SolidKey>('cube');
  const [autoSpin, setAutoSpin] = useState(true);
  const rotRef = useRef({ rx: 0.4, ry: 0.6, drag: false, lx: 0, ly: 0 });
  const solid = SOLIDS[solidKey];

  useEffect(() => {
    let raf = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      if (autoSpin && !rotRef.current.drag) {
        rotRef.current.ry += 0.014;
        rotRef.current.rx += 0.006;
      }
      const { rx, ry } = rotRef.current;
      ctx.fillStyle = '#0F131B';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const projected = solid.v.map(([x, y, z]) => {
        const x1 = x * Math.cos(ry) - z * Math.sin(ry);
        const z1 = x * Math.sin(ry) + z * Math.cos(ry);
        const y2 = y * Math.cos(rx) - z1 * Math.sin(rx);
        const z2 = y * Math.sin(rx) + z1 * Math.cos(rx);
        const scale = 360 / (4.5 + z2);
        return { sx: canvas.width / 2 + x1 * scale, sy: canvas.height / 2 + y2 * scale };
      });

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.4;
      for (const [a, b] of solid.edges) {
        ctx.beginPath();
        ctx.moveTo(projected[a].sx, projected[a].sy);
        ctx.lineTo(projected[b].sx, projected[b].sy);
        ctx.stroke();
      }

      ctx.fillStyle = '#F59E0B';
      for (const p of projected) {
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [solid, autoSpin]);

  return (
    <div dir={dir} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(SOLIDS) as SolidKey[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setSolidKey(k)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium ${
                solidKey === k ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {isEn ? SOLIDS[k].enName : SOLIDS[k].name}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setAutoSpin((v) => !v)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1 text-xs"
        >
          {autoSpin ? (isEn ? 'Pause Auto-Spin' : 'توقف چرخش خودکار') : (isEn ? 'Auto-Spin' : 'چرخش خودکار')}
        </button>
      </div>

      <canvas
        ref={canvasRef}
        width={680}
        height={320}
        onMouseDown={(e) => {
          rotRef.current.drag = true;
          rotRef.current.lx = e.clientX;
          rotRef.current.ly = e.clientY;
        }}
        onMouseMove={(e) => {
          if (!rotRef.current.drag) return;
          rotRef.current.ry += (e.clientX - rotRef.current.lx) * 0.012;
          rotRef.current.rx += (e.clientY - rotRef.current.ly) * 0.012;
          rotRef.current.lx = e.clientX;
          rotRef.current.ly = e.clientY;
        }}
        onMouseUp={() => { rotRef.current.drag = false; }}
        onMouseLeave={() => { rotRef.current.drag = false; }}
        className="w-full rounded-2xl border border-slate-800 cursor-grab active:cursor-grabbing"
      />

      <div className="grid grid-cols-4 gap-2 text-center text-xs font-mono-code">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-2.5">{isEn ? 'Vertices (V):' : 'رئوس (V):'} <strong>{solid.V}</strong></div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-2.5">{isEn ? 'Edges (E):' : 'یال‌ها (E):'} <strong>{solid.E}</strong></div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-2.5">{isEn ? 'Faces (F):' : 'وجوه (F):'} <strong>{solid.F}</strong></div>
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 p-2.5">
          V - E + F = <strong>{solid.V - solid.E + solid.F}</strong>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 5. 3D ISOMETRIC STACK TOWER
// ============================================================================
export function StackTower3DApp() {
  const { isEn, dir } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);

  const gRef = useRef({
    blocks: [{ x: 0, w: 140 }],
    moving: { x: -130, w: 140, dir: 1, speed: 2.8 },
    over: false,
  });

  const reset = () => {
    gRef.current = {
      blocks: [{ x: 0, w: 140 }],
      moving: { x: -130, w: 140, dir: 1, speed: 2.8 },
      over: false,
    };
    setScore(0);
    setOver(false);
  };

  const drop = () => {
    const g = gRef.current;
    if (g.over) {
      reset();
      return;
    }
    const top = g.blocks[g.blocks.length - 1];
    const m = g.moving;
    const left = Math.max(top.x - top.w / 2, m.x - m.w / 2);
    const right = Math.min(top.x + top.w / 2, m.x + m.w / 2);
    const overlap = right - left;
    if (overlap <= 6) {
      g.over = true;
      setOver(true);
      return;
    }
    const newX = (left + right) / 2;
    g.blocks.push({ x: newX, w: overlap });
    setScore(g.blocks.length - 1);
    g.moving = {
      x: -140,
      w: overlap,
      dir: 1,
      speed: Math.min(6.5, 2.8 + g.blocks.length * 0.16),
    };
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ') {
        e.preventDefault();
        drop();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    let raf = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawSlab3D = (cx: number, y: number, w: number, h: number, hue: number) => {
      const depth = 22;
      // Front face
      ctx.fillStyle = `hsl(${hue}, 72%, 50%)`;
      ctx.fillRect(cx - w / 2, y, w, h);
      // Top isometric face
      ctx.fillStyle = `hsl(${hue}, 78%, 64%)`;
      ctx.beginPath();
      ctx.moveTo(cx - w / 2, y);
      ctx.lineTo(cx - w / 2 + depth, y - depth * 0.55);
      ctx.lineTo(cx + w / 2 + depth, y - depth * 0.55);
      ctx.lineTo(cx + w / 2, y);
      ctx.closePath();
      ctx.fill();
      // Right 3D face
      ctx.fillStyle = `hsl(${hue}, 70%, 38%)`;
      ctx.beginPath();
      ctx.moveTo(cx + w / 2, y);
      ctx.lineTo(cx + w / 2 + depth, y - depth * 0.55);
      ctx.lineTo(cx + w / 2 + depth, y + h - depth * 0.55);
      ctx.lineTo(cx + w / 2, y + h);
      ctx.closePath();
      ctx.fill();
    };

    const tick = () => {
      const g = gRef.current;
      if (!g.over) {
        g.moving.x += g.moving.speed * g.moving.dir;
        if (g.moving.x > 155) g.moving.dir = -1;
        if (g.moving.x < -155) g.moving.dir = 1;
      }

      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const slabH = 22;
      const visibleOffset = Math.max(0, g.blocks.length - 9) * slabH;
      const baseY = canvas.height - 46 + visibleOffset;

      g.blocks.forEach((b, idx) => {
        const y = baseY - idx * slabH;
        if (y > canvas.height + 30 || y < -40) return;
        drawSlab3D(canvas.width / 2 + b.x, y, b.w, slabH, (195 + idx * 14) % 360);
      });

      if (!g.over) {
        const my = baseY - g.blocks.length * slabH;
        drawSlab3D(canvas.width / 2 + g.moving.x, my, g.moving.w, slabH, (195 + g.blocks.length * 14) % 360);
      }

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div dir={dir} className="space-y-3 text-center">
      <div className="flex items-center justify-between text-xs">
        <span className="font-mono-code">
          {isEn ? 'Tower height:' : 'ارتفاع برج:'}{' '}
          <strong className="text-indigo-600 dark:text-indigo-400 text-base">{score}</strong>{' '}
          {isEn ? 'levels' : 'طبقه'}
        </span>
        <button type="button" onClick={reset} className="rounded-lg bg-indigo-600 px-3 py-1 text-white">{isEn ? 'Restart' : 'شروع مجدد'}</button>
      </div>
      <canvas ref={canvasRef} width={660} height={340} onClick={drop} className="w-full rounded-2xl border border-slate-800 cursor-pointer" />
      <p className="text-xs text-slate-500">
        {over
          ? isEn ? 'Tower collapsed! Click or press Space to restart.' : 'برج فرو ریخت! برای شروع مجدد کلیک کنید یا Space بزنید.'
          : isEn ? 'Click or press Space to drop the moving block.' : 'برای رها کردن بلوک روی صفحه کلیک کنید یا کلید Space بزنید.'}
      </p>
    </div>
  );
}
