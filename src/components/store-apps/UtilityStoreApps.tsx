import { useState, useEffect, useRef } from 'react';
import { Copy, Check, RefreshCw, Volume2, VolumeX } from 'lucide-react';
import { useI18n } from '../../i18n';

// ============================================================================
// 1. STRONG PASSWORD GENERATOR
// ============================================================================
export function PasswordGeneratorApp() {
  const { isEn, dir } = useI18n();
  const [length, setLength] = useState(16);
  const [useUpper, setUseUpper] = useState(true);
  const [useNums, setUseNums] = useState(true);
  const [useSyms, setUseSyms] = useState(true);
  const [copied, setCopied] = useState(false);

  const generate = (len = length, up = useUpper, nu = useNums, sy = useSyms) => {
    let chars = 'abcdefghijkmnopqrstuvwxyz';
    if (up) chars += 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    if (nu) chars += '23456789';
    if (sy) chars += '!@#$%^&*()-_=+';
    const arr = new Uint32Array(len);
    crypto.getRandomValues(arr);
    return Array.from(arr, (x) => chars[x % chars.length]).join('');
  };

  const [pwd, setPwd] = useState(() => generate());

  return (
    <div dir={dir} className="max-w-md mx-auto space-y-4">
      <div className="flex items-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] p-3">
        <code dir="ltr" className="flex-1 truncate font-mono-code text-base font-bold text-indigo-600 dark:text-indigo-400">
          {pwd}
        </code>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(pwd).catch(() => {});
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
          }}
          className="rounded-lg border border-slate-200 dark:border-slate-700 p-2 hover:bg-white dark:hover:bg-slate-800"
        >
          {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={() => setPwd(generate())}
          className="rounded-lg bg-indigo-600 text-white p-2 hover:bg-indigo-700"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-2 text-xs">
        <div className="flex justify-between">
          <span>{isEn ? 'Password Length' : 'طول رمز عبور'}</span>
          <strong className="font-mono-code">{isEn ? `${length} chars` : `${length} کاراکتر`}</strong>
        </div>
        <input
          type="range"
          min={8}
          max={36}
          value={length}
          onChange={(e) => {
            const l = Number(e.target.value);
            setLength(l);
            setPwd(generate(l, useUpper, useNums, useSyms));
          }}
          className="w-full accent-indigo-600"
        />
      </div>

      <div className="grid grid-cols-3 gap-2 text-xs">
        {[
          { id: 'upper', label: isEn ? 'Uppercase' : 'حروف بزرگ', v: useUpper, set: setUseUpper },
          { id: 'nums', label: isEn ? 'Numbers' : 'اعداد', v: useNums, set: setUseNums },
          { id: 'syms', label: isEn ? 'Symbols (!@#)' : 'نمادها (!@#)', v: useSyms, set: setUseSyms },
        ].map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => {
              const nv = !opt.v;
              opt.set(nv);
              setPwd(
                generate(
                  length,
                  opt.id === 'upper' ? nv : useUpper,
                  opt.id === 'nums' ? nv : useNums,
                  opt.id === 'syms' ? nv : useSyms
                )
              );
            }}
            className={`rounded-xl border py-2 font-medium ${
              opt.v
                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-500'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// 2. JALALI <-> GREGORIAN CONVERTER
// ============================================================================
function g2j(gy: number, gm: number, gd: number): [number, number, number] {
  const gdm = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days = 355666 + 365 * gy + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) + gd + gdm[gm - 1];
  let jy = -1595 + 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) { jy += Math.floor((days - 1) / 365); days = (days - 1) % 365; }
  const jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return [jy, jm, jd];
}

function j2g(jy: number, jm: number, jd: number): [number, number, number] {
  const jy2 = jy + 1595;
  let days = -355668 + 365 * jy2 + Math.floor(jy2 / 33) * 8 + Math.floor(((jy2 % 33) + 3) / 4) + jd + (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
  let gy = 400 * Math.floor(days / 146097);
  days %= 146097;
  if (days > 36524) { gy += 100 * Math.floor(--days / 36524); days %= 36524; if (days >= 365) days++; }
  gy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) { gy += Math.floor((days - 1) / 365); days = (days - 1) % 365; }
  let gd = days + 1;
  const salA = [0, 31, (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 0;
  for (gm = 1; gm <= 12 && gd > salA[gm]; gm++) gd -= salA[gm];
  return [gy, gm, gd];
}

export function JalaliDateConverterApp() {
  const { isEn, dir } = useI18n();
  const today = new Date();
  const [jy, setJy] = useState(1404);
  const [jm, setJm] = useState(1);
  const [jd, setJd] = useState(1);
  const [gy, setGy] = useState(today.getFullYear());
  const [gm, setGm] = useState(today.getMonth() + 1);
  const [gd, setGd] = useState(today.getDate());

  const fromJ = j2g(jy, jm, jd);
  const fromG = g2j(gy, gm, gd);

  return (
    <div dir={dir} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#12151C] p-4 space-y-3">
        <div className="font-semibold text-sm">{isEn ? 'Jalali to Gregorian' : 'شمسی به میلادی'}</div>
        <div className="grid grid-cols-3 gap-2 font-mono-code">
          <input type="number" value={jy} onChange={(e) => setJy(Number(e.target.value))} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2 py-1.5" />
          <input type="number" min={1} max={12} value={jm} onChange={(e) => setJm(Number(e.target.value))} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2 py-1.5" />
          <input type="number" min={1} max={31} value={jd} onChange={(e) => setJd(Number(e.target.value))} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2 py-1.5" />
        </div>
        <div dir="ltr" className="rounded-xl bg-indigo-50 dark:bg-indigo-950/40 p-3 font-mono-code text-base font-bold text-indigo-700 dark:text-indigo-300 text-center">
          {fromJ[0]}-{String(fromJ[1]).padStart(2, '0')}-{String(fromJ[2]).padStart(2, '0')}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#12151C] p-4 space-y-3">
        <div className="font-semibold text-sm">{isEn ? 'Gregorian to Jalali' : 'میلادی به شمسی'}</div>
        <div className="grid grid-cols-3 gap-2 font-mono-code">
          <input type="number" value={gy} onChange={(e) => setGy(Number(e.target.value))} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2 py-1.5" />
          <input type="number" min={1} max={12} value={gm} onChange={(e) => setGm(Number(e.target.value))} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2 py-1.5" />
          <input type="number" min={1} max={31} value={gd} onChange={(e) => setGd(Number(e.target.value))} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2 py-1.5" />
        </div>
        <div dir="ltr" className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 p-3 font-mono-code text-base font-bold text-emerald-700 dark:text-emerald-300 text-center">
          {fromG[0]}/{String(fromG[1]).padStart(2, '0')}/{String(fromG[2]).padStart(2, '0')}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. COLOR PICKER & WCAG CONTRAST CHECKER
// ============================================================================
function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
function luminance(hex: string) {
  const { r, g, b } = hexToRgb(hex);
  const f = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function ColorStudioApp() {
  const { isEn, dir } = useI18n();
  const [fg, setFg] = useState('#FFFFFF');
  const [bg, setBg] = useState('#4F46E5');

  const l1 = luminance(fg);
  const l2 = luminance(bg);
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  const rgb = hexToRgb(bg);

  return (
    <div dir={dir} className="space-y-4">
      <div className="rounded-2xl p-6 text-center transition-colors" style={{ backgroundColor: bg, color: fg }}>
        <div className="text-lg font-bold">{isEn ? 'Text & Readability Contrast Preview' : 'نمونه متن و کنتراست خوانایی'}</div>
        <div className="mt-1 text-xs font-mono-code">
          {isEn
            ? `Contrast ratio: ${ratio.toFixed(2)}:1 · ${ratio >= 4.5 ? 'WCAG AA Pass' : 'Low contrast'}`
            : `نسبت کنتراست: ${ratio.toFixed(2)}:1 · ${ratio >= 4.5 ? 'استاندارد WCAG AA تایید' : 'کنتراست پایین'}`}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs">
        <label className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 p-3">
          <span>{isEn ? `Background (${bg})` : `رنگ پس‌زمینه (${bg})`}</span>
          <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="h-7 w-10 rounded cursor-pointer" />
        </label>
        <label className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 p-3">
          <span>{isEn ? `Text (${fg})` : `رنگ متن (${fg})`}</span>
          <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="h-7 w-10 rounded cursor-pointer" />
        </label>
      </div>

      <div dir="ltr" className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#12151C] p-3 font-mono-code text-xs flex justify-between">
        <span>HEX: {bg.toUpperCase()}</span>
        <span>RGB: rgb({rgb.r}, {rgb.g}, {rgb.b})</span>
      </div>
    </div>
  );
}

// ============================================================================
// 4. OFFLINE AMBIENT FOCUS SOUND MIXER (Web Audio API)
// ============================================================================
export function AmbientSoundMixerApp() {
  const { isEn, dir } = useI18n();
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState<'brown' | 'rain' | 'alpha'>('brown');
  const [volume, setVolume] = useState(0.25);
  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  const stopAudio = () => {
    try {
      ctxRef.current?.close();
    } catch {}
    ctxRef.current = null;
    gainRef.current = null;
    setPlaying(false);
  };

  const startAudio = (selectedMode = mode) => {
    stopAudio();
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const gain = ctx.createGain();
    gain.gain.value = volume;
    gain.connect(ctx.destination);

    if (selectedMode === 'alpha') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.frequency.value = 210;
      osc2.frequency.value = 220;
      osc1.connect(gain);
      osc2.connect(gain);
      osc1.start();
      osc2.start();
    } else {
      const bufSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        if (selectedMode === 'brown') {
          lastOut = (lastOut + 0.02 * white) / 1.02;
          data[i] = lastOut * 3.5;
        } else {
          data[i] = white * 0.35;
        }
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = selectedMode === 'rain' ? 1100 : 420;
      src.connect(filter);
      filter.connect(gain);
      src.start();
    }

    ctxRef.current = ctx;
    gainRef.current = gain;
    setPlaying(true);
  };

  useEffect(() => {
    if (gainRef.current) gainRef.current.gain.value = volume;
  }, [volume]);

  useEffect(() => () => stopAudio(), []);

  return (
    <div dir={dir} className="max-w-md mx-auto space-y-4">
      <div className="grid grid-cols-3 gap-2 text-xs">
        {[
          { id: 'brown' as const, label: isEn ? 'Focus Brown Noise' : 'نویز قهوه‌ای تمرکز' },
          { id: 'rain' as const, label: isEn ? 'Gentle Rain' : 'باران ملایم' },
          { id: 'alpha' as const, label: isEn ? 'Alpha Waves (Study)' : 'امواج آلفا (مطالعه)' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setMode(item.id);
              if (playing) startAudio(item.id);
            }}
            className={`rounded-xl border py-3 px-2 font-medium transition-colors ${
              mode === item.id
                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-700'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="space-y-1 text-xs">
        <div className="flex justify-between">
          <span>{isEn ? 'Volume' : 'میزان صدا'}</span>
          <span className="font-mono-code">{Math.round(volume * 100)}%</span>
        </div>
        <input type="range" min={0.02} max={0.6} step={0.02} value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="w-full accent-indigo-600" />
      </div>

      <button
        type="button"
        onClick={() => (playing ? stopAudio() : startAudio())}
        className={`w-full flex items-center justify-center gap-2 rounded-xl py-3 text-xs font-semibold text-white transition-colors ${
          playing ? 'bg-rose-600 hover:bg-rose-700' : 'bg-indigo-600 hover:bg-indigo-700'
        }`}
      >
        {playing ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        <span>{playing ? (isEn ? 'Stop Sound' : 'توقف صدا') : (isEn ? 'Play Ambient Audio (Offline)' : 'پخش صدای آرامش‌بخش (آفلاین)')}</span>
      </button>
    </div>
  );
}
