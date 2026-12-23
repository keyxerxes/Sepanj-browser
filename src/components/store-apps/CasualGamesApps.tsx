import { useState, useEffect, useRef, useCallback } from 'react';
import { RotateCcw, Flag } from 'lucide-react';
import { useI18n } from '../../i18n';

// ============================================================================
// 1. 2048 GAME
// ============================================================================
function spawn2048(board: number[]): number[] {
  const empty = board.map((v, i) => (v === 0 ? i : -1)).filter((i) => i >= 0);
  if (empty.length === 0) return board;
  const next = [...board];
  next[empty[Math.floor(Math.random() * empty.length)]] = Math.random() < 0.9 ? 2 : 4;
  return next;
}

function slideRow(row: number[]): { next: number[]; gained: number } {
  const nums = row.filter((n) => n !== 0);
  let gained = 0;
  for (let i = 0; i < nums.length - 1; i++) {
    if (nums[i] === nums[i + 1]) {
      nums[i] *= 2;
      gained += nums[i];
      nums.splice(i + 1, 1);
    }
  }
  while (nums.length < 4) nums.push(0);
  return { next: nums, gained };
}

export function Game2048App() {
  const { isEn, dir } = useI18n();
  const initBoard = () => spawn2048(spawn2048(Array(16).fill(0)));
  const [board, setBoard] = useState<number[]>(initBoard);
  const [score, setScore] = useState(0);

  const move = useCallback((dir: 'left' | 'right' | 'up' | 'down') => {
    setBoard((prev) => {
      const next = [...prev];
      let gainedTotal = 0;
      for (let i = 0; i < 4; i++) {
        const idxs = [0, 1, 2, 3].map((k) => {
          if (dir === 'left') return i * 4 + k;
          if (dir === 'right') return i * 4 + (3 - k);
          if (dir === 'up') return k * 4 + i;
          return (3 - k) * 4 + i;
        });
        const { next: rowOut, gained } = slideRow(idxs.map((id) => prev[id]));
        gainedTotal += gained;
        idxs.forEach((id, k) => { next[id] = rowOut[k]; });
      }
      const changed = next.some((v, idx) => v !== prev[idx]);
      if (!changed) return prev;
      if (gainedTotal > 0) setScore((s) => s + gainedTotal);
      return spawn2048(next);
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); move('left'); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); move('right'); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move('up'); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); move('down'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move]);

  const tileColor = (n: number) => {
    if (n === 0) return 'bg-slate-200/70 dark:bg-slate-800/80 text-transparent';
    if (n === 2) return 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-white';
    if (n === 4) return 'bg-amber-100 dark:bg-amber-900/60 text-amber-900 dark:text-amber-100';
    if (n === 8) return 'bg-orange-400 text-white';
    if (n === 16) return 'bg-orange-500 text-white';
    if (n === 32) return 'bg-rose-500 text-white';
    if (n === 64) return 'bg-rose-600 text-white';
    return 'bg-indigo-600 text-white';
  };

  return (
    <div dir={dir} className="max-w-sm mx-auto space-y-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-mono-code">
          {isEn ? 'Score:' : 'امتیاز:'}{' '}
          <strong className="text-indigo-600 dark:text-indigo-400 text-sm">{score}</strong>
        </span>
        <button type="button" onClick={() => { setBoard(initBoard()); setScore(0); }} className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 text-white px-3 py-1">
          <RotateCcw className="h-3.5 w-3.5" /> {isEn ? 'New Game' : 'بازی جدید'}
        </button>
      </div>
      <div dir="ltr" className="grid grid-cols-4 gap-2 rounded-2xl bg-slate-300/70 dark:bg-slate-900 p-2.5">
        {board.map((v, i) => (
          <div key={i} className={`flex h-16 items-center justify-center rounded-xl font-mono-code text-xl font-bold transition-all ${tileColor(v)}`}>
            {v || ''}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-1.5 max-w-[180px] mx-auto text-xs" dir="ltr">
        <div />
        <button type="button" onClick={() => move('up')} className="rounded-lg border border-slate-200 dark:border-slate-700 py-1.5">↑</button>
        <div />
        <button type="button" onClick={() => move('left')} className="rounded-lg border border-slate-200 dark:border-slate-700 py-1.5">←</button>
        <button type="button" onClick={() => move('down')} className="rounded-lg border border-slate-200 dark:border-slate-700 py-1.5">↓</button>
        <button type="button" onClick={() => move('right')} className="rounded-lg border border-slate-200 dark:border-slate-700 py-1.5">→</button>
      </div>
    </div>
  );
}

// ============================================================================
// 2. CLASSIC SNAKE
// ============================================================================
export function SnakeGameApp() {
  const { isEn, dir } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);
  const ref = useRef({
    snake: [{ x: 10, y: 10 }, { x: 9, y: 10 }],
    dir: { x: 1, y: 0 },
    food: { x: 15, y: 10 },
    over: false,
  });

  const reset = () => {
    ref.current = { snake: [{ x: 10, y: 10 }, { x: 9, y: 10 }], dir: { x: 1, y: 0 }, food: { x: 15, y: 10 }, over: false };
    setScore(0);
    setOver(false);
  };

  const setDir = (dx: number, dy: number) => {
    const cur = ref.current.dir;
    if (cur.x + dx === 0 && cur.y + dy === 0) return;
    ref.current.dir = { x: dx, y: dy };
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp') { e.preventDefault(); setDir(0, -1); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); setDir(0, 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); setDir(-1, 0); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); setDir(1, 0); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const s = ref.current;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (!s.over) {
        const head = {
          x: (s.snake[0].x + s.dir.x + 20) % 20,
          y: (s.snake[0].y + s.dir.y + 15) % 15,
        };
        if (s.snake.some((seg) => seg.x === head.x && seg.y === head.y)) {
          s.over = true;
          setOver(true);
        } else {
          s.snake.unshift(head);
          if (head.x === s.food.x && head.y === s.food.y) {
            setScore((sc) => sc + 10);
            s.food = { x: Math.floor(Math.random() * 20), y: Math.floor(Math.random() * 15) };
          } else {
            s.snake.pop();
          }
        }
      }

      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, 400, 300);
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.arc(s.food.x * 20 + 10, s.food.y * 20 + 10, 7, 0, Math.PI * 2);
      ctx.fill();

      s.snake.forEach((seg, idx) => {
        ctx.fillStyle = idx === 0 ? '#34D399' : '#10B981';
        ctx.fillRect(seg.x * 20 + 2, seg.y * 20 + 2, 16, 16);
      });
    }, 115);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div dir={dir} className="max-w-md mx-auto space-y-3 text-center">
      <div className="flex items-center justify-between text-xs">
        <span className="font-mono-code">{isEn ? 'Score:' : 'امتیاز:'} <strong className="text-emerald-600">{score}</strong></span>
        <button type="button" onClick={reset} className="rounded-lg bg-indigo-600 px-3 py-1 text-white">{isEn ? 'Restart' : 'شروع مجدد'}</button>
      </div>
      <canvas ref={canvasRef} width={400} height={300} className="mx-auto w-full max-w-[400px] rounded-2xl border border-slate-800" />
      {over && <div className="text-xs font-semibold text-rose-500">{isEn ? 'Game over! The snake hit itself. Press Restart.' : 'مار به خودش برخورد کرد! شروع مجدد را بزنید.'}</div>}
      <div className="grid grid-cols-3 gap-1.5 max-w-[160px] mx-auto text-xs" dir="ltr">
        <div />
        <button type="button" onClick={() => setDir(0, -1)} className="rounded-lg border border-slate-200 dark:border-slate-700 py-1.5">↑</button>
        <div />
        <button type="button" onClick={() => setDir(-1, 0)} className="rounded-lg border border-slate-200 dark:border-slate-700 py-1.5">←</button>
        <button type="button" onClick={() => setDir(0, 1)} className="rounded-lg border border-slate-200 dark:border-slate-700 py-1.5">↓</button>
        <button type="button" onClick={() => setDir(1, 0)} className="rounded-lg border border-slate-200 dark:border-slate-700 py-1.5">→</button>
      </div>
    </div>
  );
}

// ============================================================================
// 3. TETRIS BLOCK DROP
// ============================================================================
const TETRO_SHAPES = [
  [[1, 1, 1, 1]],
  [[1, 1], [1, 1]],
  [[0, 1, 0], [1, 1, 1]],
  [[1, 0, 0], [1, 1, 1]],
  [[0, 0, 1], [1, 1, 1]],
  [[0, 1, 1], [1, 1, 0]],
  [[1, 1, 0], [0, 1, 1]],
];
const TETRO_COLORS = ['#38BDF8', '#FACC15', '#A78BFA', '#F97316', '#3B82F6', '#10B981', '#F43F5E'];

export function TetrisGameApp() {
  const { isEn, dir } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);

  const makePiece = () => {
    const i = Math.floor(Math.random() * TETRO_SHAPES.length);
    return { m: TETRO_SHAPES[i], color: TETRO_COLORS[i], x: 3, y: 0 };
  };

  const gRef = useRef({
    grid: Array.from({ length: 18 }, () => Array(10).fill('')),
    piece: makePiece(),
    over: false,
  });

  const collides = (grid: string[][], m: number[][], px: number, py: number) => {
    for (let r = 0; r < m.length; r++) {
      for (let c = 0; c < m[r].length; c++) {
        if (!m[r][c]) continue;
        const nx = px + c;
        const ny = py + r;
        if (nx < 0 || nx >= 10 || ny >= 18) return true;
        if (ny >= 0 && grid[ny][nx]) return true;
      }
    }
    return false;
  };

  const rotatePiece = () => {
    const g = gRef.current;
    if (g.over) return;
    const m = g.piece.m;
    const rotated = m[0].map((_, c) => m.map((row) => row[c]).reverse());
    if (!collides(g.grid, rotated, g.piece.x, g.piece.y)) g.piece.m = rotated;
  };

  const shiftPiece = (dx: number) => {
    const g = gRef.current;
    if (!g.over && !collides(g.grid, g.piece.m, g.piece.x + dx, g.piece.y)) g.piece.x += dx;
  };

  const stepDown = useCallback(() => {
    const g = gRef.current;
    if (g.over) return;
    if (!collides(g.grid, g.piece.m, g.piece.x, g.piece.y + 1)) {
      g.piece.y += 1;
    } else {
      g.piece.m.forEach((row, r) =>
        row.forEach((v, c) => {
          if (v && g.piece.y + r >= 0) g.grid[g.piece.y + r][g.piece.x + c] = g.piece.color;
        })
      );
      let cleared = 0;
      g.grid = g.grid.filter((row) => {
        const full = row.every(Boolean);
        if (full) cleared++;
        return !full;
      });
      while (g.grid.length < 18) g.grid.unshift(Array(10).fill(''));
      if (cleared > 0) setScore((s) => s + cleared * 100);
      g.piece = makePiece();
      if (collides(g.grid, g.piece.m, g.piece.x, g.piece.y)) {
        g.over = true;
        setOver(true);
      }
    }
  }, []);

  const reset = () => {
    gRef.current = { grid: Array.from({ length: 18 }, () => Array(10).fill('')), piece: makePiece(), over: false };
    setScore(0);
    setOver(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); shiftPiece(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); shiftPiece(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); rotatePiece(); }
      else if (e.key === 'ArrowDown' || e.key === ' ') { e.preventDefault(); stepDown(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stepDown]);

  useEffect(() => {
    const dropTimer = window.setInterval(stepDown, 420);
    const drawTimer = window.setInterval(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const g = gRef.current;
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, 220, 396);
      for (let r = 0; r < 18; r++) {
        for (let c = 0; c < 10; c++) {
          if (g.grid[r][c]) {
            ctx.fillStyle = g.grid[r][c];
            ctx.fillRect(c * 22 + 1, r * 22 + 1, 20, 20);
          }
        }
      }
      ctx.fillStyle = g.piece.color;
      g.piece.m.forEach((row, r) =>
        row.forEach((v, c) => {
          if (v) ctx.fillRect((g.piece.x + c) * 22 + 1, (g.piece.y + r) * 22 + 1, 20, 20);
        })
      );
    }, 50);
    return () => { window.clearInterval(dropTimer); window.clearInterval(drawTimer); };
  }, [stepDown]);

  return (
    <div dir={dir} className="max-w-xs mx-auto space-y-3 text-center">
      <div className="flex items-center justify-between text-xs">
        <span className="font-mono-code">{isEn ? 'Score:' : 'امتیاز:'} <strong className="text-indigo-600">{score}</strong></span>
        <button type="button" onClick={reset} className="rounded-lg bg-indigo-600 px-3 py-1 text-white">{isEn ? 'Restart' : 'شروع مجدد'}</button>
      </div>
      <canvas ref={canvasRef} width={220} height={396} className="mx-auto rounded-2xl border border-slate-800" />
      {over && <div className="text-xs font-semibold text-rose-500">{isEn ? 'Game Over!' : 'پایان بازی!'}</div>}
      <div className="flex justify-center gap-1.5 text-xs" dir="ltr">
        <button type="button" onClick={() => shiftPiece(-1)} className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5">←</button>
        <button type="button" onClick={rotatePiece} className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5">{isEn ? 'Rotate (↑)' : 'چرخش (↑)'}</button>
        <button type="button" onClick={stepDown} className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5">↓</button>
        <button type="button" onClick={() => shiftPiece(1)} className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5">→</button>
      </div>
    </div>
  );
}

// ============================================================================
// 4. MINESWEEPER
// ============================================================================
interface MineCell { mine: boolean; open: boolean; flag: boolean; adj: number; }

function createMineBoard(rows = 9, cols = 9, mines = 10): MineCell[] {
  const board: MineCell[] = Array.from({ length: rows * cols }, () => ({ mine: false, open: false, flag: false, adj: 0 }));
  let placed = 0;
  while (placed < mines) {
    const idx = Math.floor(Math.random() * board.length);
    if (!board[idx].mine) { board[idx].mine = true; placed++; }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr; const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && board[nr * cols + nc].mine) count++;
        }
      }
      board[r * cols + c].adj = count;
    }
  }
  return board;
}

export function MinesweeperGameApp() {
  const { isEn, dir } = useI18n();
  const [cells, setCells] = useState<MineCell[]>(() => createMineBoard());
  const [flagMode, setFlagMode] = useState(false);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');

  const reveal = (idx: number, rightClick = false) => {
    if (status !== 'playing') return;
    setCells((prev) => {
      const next = prev.map((c) => ({ ...c }));
      if (rightClick || flagMode) {
        if (!next[idx].open) next[idx].flag = !next[idx].flag;
        return next;
      }
      if (next[idx].flag || next[idx].open) return prev;
      if (next[idx].mine) {
        next.forEach((c) => { if (c.mine) c.open = true; });
        setStatus('lost');
        return next;
      }
      const stack = [idx];
      while (stack.length) {
        const cur = stack.pop()!;
        if (next[cur].open || next[cur].flag) continue;
        next[cur].open = true;
        if (next[cur].adj === 0) {
          const r = Math.floor(cur / 9); const c = cur % 9;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < 9 && nc >= 0 && nc < 9) stack.push(nr * 9 + nc);
            }
          }
        }
      }
      if (next.every((c) => c.mine || c.open)) setStatus('won');
      return next;
    });
  };

  return (
    <div dir={dir} className="max-w-sm mx-auto space-y-3 text-center">
      <div className="flex items-center justify-between text-xs">
        <button
          type="button"
          onClick={() => setFlagMode((f) => !f)}
          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 border ${flagMode ? 'bg-amber-500 text-white border-amber-500' : 'border-slate-200 dark:border-slate-700'}`}
        >
          <Flag className="h-3.5 w-3.5" /> {isEn ? 'Flag mode' : 'حالت پرچم'}
        </button>
        <span className="font-semibold">
          {status === 'won'
            ? isEn ? 'You won!' : 'برنده شدید!'
            : status === 'lost'
              ? isEn ? 'Hit a mine!' : 'روی مین کلیک شد!'
              : isEn ? '10 hidden mines' : '۱۰ مین پنهان'}
        </span>
        <button type="button" onClick={() => { setCells(createMineBoard()); setStatus('playing'); }} className="rounded-lg bg-indigo-600 px-3 py-1 text-white">{isEn ? 'New' : 'جدید'}</button>
      </div>
      <div dir="ltr" className="grid grid-cols-9 gap-1 bg-slate-200 dark:bg-slate-800 p-2 rounded-2xl">
        {cells.map((c, i) => (
          <button
            key={i}
            type="button"
            onClick={() => reveal(i)}
            onContextMenu={(e) => { e.preventDefault(); reveal(i, true); }}
            className={`h-8 w-full rounded-md font-mono-code text-xs font-bold transition-colors ${
              c.open
                ? c.mine
                  ? 'bg-rose-500 text-white'
                  : 'bg-white dark:bg-[#181B22] text-slate-800 dark:text-slate-100'
                : 'bg-slate-300 dark:bg-slate-700 hover:bg-indigo-200 dark:hover:bg-indigo-900/50'
            }`}
          >
            {c.open ? (c.mine ? '💣' : c.adj || '') : c.flag ? '🚩' : ''}
          </button>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// 5. TIC-TAC-TOE VS AI
// ============================================================================
const WIN_LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function checkWinner(b: string[]) {
  for (const [a, x, c] of WIN_LINES) if (b[a] && b[a] === b[x] && b[a] === b[c]) return b[a];
  return b.every(Boolean) ? 'DRAW' : null;
}

export function TicTacToeGameApp() {
  const { isEn, dir } = useI18n();
  const [board, setBoard] = useState<string[]>(Array(9).fill(''));
  const [vsAi, setVsAi] = useState(true);
  const [turn, setTurn] = useState<'X' | 'O'>('X');
  const winner = checkWinner(board);

  const play = (idx: number) => {
    if (board[idx] || winner) return;
    const next = [...board];
    next[idx] = turn;
    if (!vsAi) {
      setBoard(next);
      setTurn(turn === 'X' ? 'O' : 'X');
      return;
    }
    if (!checkWinner(next)) {
      const empties = next.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
      let aiMove = empties.find((i) => { const t = [...next]; t[i] = 'O'; return checkWinner(t) === 'O'; });
      if (aiMove === undefined) aiMove = empties.find((i) => { const t = [...next]; t[i] = 'X'; return checkWinner(t) === 'X'; });
      if (aiMove === undefined) aiMove = empties.includes(4) ? 4 : empties[Math.floor(Math.random() * empties.length)];
      if (aiMove !== undefined) next[aiMove] = 'O';
    }
    setBoard(next);
  };

  return (
    <div dir={dir} className="max-w-xs mx-auto space-y-3 text-center">
      <div className="flex items-center justify-between text-xs">
        <button type="button" onClick={() => { setVsAi((v) => !v); setBoard(Array(9).fill('')); setTurn('X'); }} className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1">
          {vsAi ? (isEn ? 'Vs AI' : 'مقابل هوش مصنوعی') : (isEn ? '2 Players' : 'حالت دونفره')}
        </button>
        <button type="button" onClick={() => { setBoard(Array(9).fill('')); setTurn('X'); }} className="rounded-lg bg-indigo-600 px-3 py-1 text-white">{isEn ? 'New Round' : 'دور جدید'}</button>
      </div>
      <div dir="ltr" className="grid grid-cols-3 gap-2">
        {board.map((v, i) => (
          <button
            key={i}
            type="button"
            onClick={() => play(i)}
            className="flex h-20 items-center justify-center rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] text-3xl font-bold font-mono-code text-indigo-600 dark:text-indigo-400 hover:border-indigo-400"
          >
            {v}
          </button>
        ))}
      </div>
      <div className="text-xs font-semibold">
        {winner === 'DRAW'
          ? isEn ? 'Draw!' : 'مساوی شد!'
          : winner
            ? isEn ? `Winner: ${winner}` : `برنده: ${winner}`
            : isEn ? `Turn: ${turn}` : `نوبت: ${turn}`}
      </div>
    </div>
  );
}

// ============================================================================
// 6. MEMORY CARD MATCH
// ============================================================================
const SYMBOLS = ['⚛️', '🧬', '🔭', '📐', '🧭', '📚', '🪐', '🧪'];
function createDeck() {
  return [...SYMBOLS, ...SYMBOLS]
    .sort(() => Math.random() - 0.5)
    .map((sym, i) => ({ id: i, sym, open: false, matched: false }));
}

export function MemoryMatchGameApp() {
  const { isEn, dir } = useI18n();
  const [deck, setDeck] = useState(createDeck);
  const [selected, setSelected] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);

  const flip = (idx: number) => {
    if (selected.length === 2 || deck[idx].open || deck[idx].matched) return;
    const next = deck.map((c, i) => (i === idx ? { ...c, open: true } : c));
    const nextSel = [...selected, idx];
    setDeck(next);
    setSelected(nextSel);
    if (nextSel.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = nextSel;
      if (next[a].sym === next[b].sym) {
        setDeck((d) => d.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c)));
        setSelected([]);
      } else {
        window.setTimeout(() => {
          setDeck((d) => d.map((c, i) => (i === a || i === b ? { ...c, open: false } : c)));
          setSelected([]);
        }, 650);
      }
    }
  };

  const won = deck.every((c) => c.matched);

  return (
    <div dir={dir} className="max-w-sm mx-auto space-y-3 text-center">
      <div className="flex items-center justify-between text-xs">
        <span className="font-mono-code">{isEn ? 'Moves:' : 'تعداد حرکت:'} <strong>{moves}</strong></span>
        <button type="button" onClick={() => { setDeck(createDeck()); setSelected([]); setMoves(0); }} className="rounded-lg bg-indigo-600 px-3 py-1 text-white">{isEn ? 'Shuffle' : 'چینش جدید'}</button>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {deck.map((c, i) => (
          <button
            key={c.id}
            type="button"
            onClick={() => flip(i)}
            className={`flex h-16 items-center justify-center rounded-xl border text-2xl transition-all ${
              c.open || c.matched
                ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/40'
                : 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:scale-105'
            }`}
          >
            {c.open || c.matched ? c.sym : isEn ? '?' : '؟'}
          </button>
        ))}
      </div>
      {won && (
        <div className="text-xs font-bold text-emerald-600">
          {isEn
            ? `Well done! You matched all pairs in ${moves} moves.`
            : `آفرین! تمام جفت‌ها را در ${moves} حرکت پیدا کردید.`}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 7. BREAKOUT BRICK BREAKER
// ============================================================================
export function BreakoutGameApp() {
  const { isEn, dir } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const gRef = useRef({
    px: 230,
    bx: 260,
    by: 240,
    vx: 3.4,
    vy: -3.4,
    bricks: Array.from({ length: 32 }, (_, i) => ({ x: (i % 8) * 62 + 14, y: Math.floor(i / 8) * 24 + 28, alive: true, color: ['#38BDF8', '#10B981', '#F59E0B', '#F43F5E'][Math.floor(i / 8)] })),
  });

  const reset = () => {
    gRef.current = {
      px: 230, bx: 260, by: 240, vx: 3.4, vy: -3.4,
      bricks: Array.from({ length: 32 }, (_, i) => ({ x: (i % 8) * 62 + 14, y: Math.floor(i / 8) * 24 + 28, alive: true, color: ['#38BDF8', '#10B981', '#F59E0B', '#F43F5E'][Math.floor(i / 8)] })),
    };
    setScore(0);
  };

  useEffect(() => {
    let raf = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loop = () => {
      const g = gRef.current;
      g.bx += g.vx;
      g.by += g.vy;
      if (g.bx < 8 || g.bx > 512) g.vx *= -1;
      if (g.by < 8) g.vy *= -1;
      if (g.by > 282 && g.by < 296 && g.bx >= g.px && g.bx <= g.px + 86) {
        g.vy = -Math.abs(g.vy);
        g.vx = ((g.bx - (g.px + 43)) / 43) * 4.5;
      }
      if (g.by > 325) {
        g.bx = 260; g.by = 230; g.vy = -3.4;
      }
      for (const b of g.bricks) {
        if (!b.alive) continue;
        if (g.bx > b.x && g.bx < b.x + 54 && g.by > b.y && g.by < b.y + 18) {
          b.alive = false;
          g.vy *= -1;
          setScore((s) => s + 10);
          break;
        }
      }

      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, 520, 320);
      for (const b of g.bricks) {
        if (!b.alive) continue;
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y, 54, 16);
      }
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(g.px, 288, 86, 10);
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(g.bx, g.by, 7, 0, Math.PI * 2);
      ctx.fill();

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div dir={dir} className="max-w-lg mx-auto space-y-3 text-center">
      <div className="flex items-center justify-between text-xs">
        <span className="font-mono-code">{isEn ? 'Score:' : 'امتیاز:'} <strong>{score}</strong></span>
        <button type="button" onClick={reset} className="rounded-lg bg-indigo-600 px-3 py-1 text-white">{isEn ? 'Restart' : 'شروع مجدد'}</button>
      </div>
      <canvas
        ref={canvasRef}
        width={520}
        height={320}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * 520;
          gRef.current.px = Math.max(0, Math.min(434, x - 43));
        }}
        className="w-full rounded-2xl border border-slate-800 cursor-none"
      />
      <p className="text-xs text-slate-500">
        {isEn
          ? 'Move your mouse across the board to bounce the ball.'
          : 'ماوس را روی صفحه حرکت دهید تا راکت توپ را برگرداند.'}
      </p>
    </div>
  );
}

// ============================================================================
// 8. SUDOKU 9x9
// ============================================================================
const SUDOKU_PUZZLE = [
  5,3,0,0,7,0,0,0,0,
  6,0,0,1,9,5,0,0,0,
  0,9,8,0,0,0,0,6,0,
  8,0,0,0,6,0,0,0,3,
  4,0,0,8,0,3,0,0,1,
  7,0,0,0,2,0,0,0,6,
  0,6,0,0,0,0,2,8,0,
  0,0,0,4,1,9,0,0,5,
  0,0,0,0,8,0,0,7,9,
];
const SUDOKU_SOL = [
  5,3,4,6,7,8,9,1,2,
  6,7,2,1,9,5,3,4,8,
  1,9,8,3,4,2,5,6,7,
  8,5,9,7,6,1,4,2,3,
  4,2,6,8,5,3,7,9,1,
  7,1,3,9,2,4,8,5,6,
  9,6,1,5,3,7,2,8,4,
  2,8,7,4,1,9,6,3,5,
  3,4,5,2,8,6,1,7,9,
];

export function SudokuGameApp() {
  const { isEn, dir } = useI18n();
  const [grid, setGrid] = useState<number[]>([...SUDOKU_PUZZLE]);

  const giveHint = () => {
    const emptyIdx = grid.findIndex((v, i) => v !== SUDOKU_SOL[i]);
    if (emptyIdx < 0) return;
    setGrid((prev) => prev.map((v, i) => (i === emptyIdx ? SUDOKU_SOL[i] : v)));
  };

  const solved = grid.every((v, i) => v === SUDOKU_SOL[i]);

  return (
    <div dir={dir} className="max-w-sm mx-auto space-y-3 text-center">
      <div className="flex items-center justify-between text-xs">
        <button type="button" onClick={giveHint} className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1">{isEn ? 'Hint (1 cell)' : 'راهنما (یک خانه)'}</button>
        <button type="button" onClick={() => setGrid([...SUDOKU_PUZZLE])} className="rounded-lg bg-indigo-600 px-3 py-1 text-white">{isEn ? 'Reset' : 'بازنشانی'}</button>
      </div>
      <div dir="ltr" className="grid grid-cols-9 gap-0.5 bg-slate-300 dark:bg-slate-700 p-1 rounded-xl">
        {grid.map((val, i) => {
          const fixed = SUDOKU_PUZZLE[i] !== 0;
          const wrong = val !== 0 && val !== SUDOKU_SOL[i];
          return (
            <input
              key={i}
              type="text"
              maxLength={1}
              disabled={fixed}
              value={val || ''}
              onChange={(e) => {
                const n = parseInt(e.target.value, 10);
                setGrid((prev) => prev.map((v, idx) => (idx === i ? (n >= 1 && n <= 9 ? n : 0) : v)));
              }}
              className={`h-9 w-full text-center font-mono-code text-sm font-bold focus:outline-none ${
                fixed
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                  : wrong
                    ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600'
                    : 'bg-white dark:bg-[#181B22] text-indigo-600 dark:text-indigo-400'
              }`}
            />
          );
        })}
      </div>
      {solved && <div className="text-xs font-bold text-emerald-600">{isEn ? 'Congrats! Sudoku solved.' : 'تبریک! سودوکو با موفقیت کامل شد.'}</div>}
    </div>
  );
}

// ============================================================================
// 9. TYPING SPEED TEST (FA & EN)
// ============================================================================
const TYPING_SAMPLES = {
  fa: 'یادگیری مستمر و تمرین روزانه کلید موفقیت در درس و برنامه‌نویسی است و ذهن را پویا نگه می‌دارد.',
  en: 'Consistent daily practice builds strong coding skills and helps you think clearly under pressure.',
};

export function TypingSpeedApp() {
  const { isEn, dir, language } = useI18n();
  const [lang, setLang] = useState<'fa' | 'en'>(language);
  const [typed, setTyped] = useState('');
  const [startAt, setStartAt] = useState<number | null>(null);
  const [doneAt, setDoneAt] = useState<number | null>(null);

  const sample = TYPING_SAMPLES[lang];
  const elapsedSec = startAt ? ((doneAt || Date.now()) - startAt) / 1000 : 0;
  const words = typed.trim().split(/\s+/).filter(Boolean).length;
  const wpm = elapsedSec > 1 ? Math.round((words / elapsedSec) * 60) : 0;
  let correctChars = 0;
  for (let i = 0; i < typed.length; i++) if (typed[i] === sample[i]) correctChars++;
  const acc = typed.length > 0 ? Math.round((correctChars / typed.length) * 100) : 100;

  return (
    <div dir={dir} className="space-y-4">
      <div className="flex items-center justify-between text-xs">
        <div className="flex gap-1.5">
          <button type="button" onClick={() => { setLang('fa'); setTyped(''); setStartAt(null); setDoneAt(null); }} className={`rounded-lg px-3 py-1 ${lang === 'fa' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>فارسی</button>
          <button type="button" onClick={() => { setLang('en'); setTyped(''); setStartAt(null); setDoneAt(null); }} className={`rounded-lg px-3 py-1 ${lang === 'en' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>English</button>
        </div>
        <div className="font-mono-code flex gap-4">
          <span>{isEn ? 'Speed:' : 'سرعت:'} <strong className="text-indigo-600">{wpm} WPM</strong></span>
          <span>{isEn ? 'Accuracy:' : 'دقت:'} <strong className="text-emerald-600">{acc}%</strong></span>
        </div>
      </div>

      <div dir={lang === 'fa' ? 'rtl' : 'ltr'} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#12151C] p-4 text-base leading-loose">
        {sample.split('').map((ch, i) => (
          <span
            key={i}
            className={
              i < typed.length
                ? typed[i] === ch
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'bg-rose-200 dark:bg-rose-900/60 text-rose-700 dark:text-rose-200'
                : 'text-slate-600 dark:text-slate-300'
            }
          >
            {ch}
          </span>
        ))}
      </div>

      <textarea
        dir={lang === 'fa' ? 'rtl' : 'ltr'}
        rows={3}
        value={typed}
        onChange={(e) => {
          const val = e.target.value;
          if (!startAt && val.length > 0) setStartAt(Date.now());
          if (val.length >= sample.length && !doneAt) setDoneAt(Date.now());
          setTyped(val);
        }}
        placeholder={isEn ? 'Start typing the text above...' : 'شروع به تایپ متن بالا کنید...'}
        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] p-3 text-sm"
      />
    </div>
  );
}
