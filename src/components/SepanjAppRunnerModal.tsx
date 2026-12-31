import { useEffect } from 'react';
import { X, Store } from 'lucide-react';
import { useI18n } from '../i18n';
import { getLocalizedStoreApps } from '../i18n/dictionaries/catalog';
import {
  PeriodicTableApp,
  ScientificCalculatorApp,
  GraphPlotterApp,
  EquationSolverApp,
  PhysicsFormulasApp,
  ChemistryLabApp,
  UnitConverterApp,
  LeitnerBoxApp,
  GpaPlannerApp,
  PersianLitApp,
  BiologyLabApp,
  BaseLogicApp,
  MentalMathApp,
  EnglishVocabApp,
} from './store-apps/EducationalApps';
import {
  TunnelRunner3DApp,
  SolarSystem3DApp,
  Starfighter3DApp,
  Polyhedra3DApp,
  StackTower3DApp,
} from './store-apps/ThreeDGamesApps';
import {
  Game2048App,
  SnakeGameApp,
  TetrisGameApp,
  MinesweeperGameApp,
  TicTacToeGameApp,
  MemoryMatchGameApp,
  BreakoutGameApp,
  SudokuGameApp,
  TypingSpeedApp,
} from './store-apps/CasualGamesApps';
import {
  PasswordGeneratorApp,
  JalaliDateConverterApp,
  ColorStudioApp,
  AmbientSoundMixerApp,
} from './store-apps/UtilityStoreApps';

interface SepanjAppRunnerModalProps {
  appId: string | null;
  onClose: () => void;
  onOpenStore?: () => void;
}

function renderStoreApp(appId: string, tr: (fa: string, en: string) => string) {
  switch (appId) {
    case 'periodic-table':
      return <PeriodicTableApp />;
    case 'scientific-calc':
      return <ScientificCalculatorApp />;
    case 'graph-plotter':
      return <GraphPlotterApp />;
    case 'equation-solver':
      return <EquationSolverApp />;
    case 'physics-formulas':
      return <PhysicsFormulasApp />;
    case 'chemistry-lab':
      return <ChemistryLabApp />;
    case 'unit-converter':
      return <UnitConverterApp />;
    case 'leitner-box':
      return <LeitnerBoxApp />;
    case 'gpa-planner':
      return <GpaPlannerApp />;
    case 'persian-lit':
      return <PersianLitApp />;
    case 'biology-lab':
      return <BiologyLabApp />;
    case 'base-logic':
      return <BaseLogicApp />;
    case 'mental-math':
      return <MentalMathApp />;
    case 'english-vocab':
      return <EnglishVocabApp />;
    case '3d-tunnel-runner':
      return <TunnelRunner3DApp />;
    case '3d-solar-system':
      return <SolarSystem3DApp />;
    case '3d-starfighter':
      return <Starfighter3DApp />;
    case '3d-polyhedra':
      return <Polyhedra3DApp />;
    case '3d-stack-tower':
      return <StackTower3DApp />;
    case 'game-2048':
      return <Game2048App />;
    case 'game-snake':
      return <SnakeGameApp />;
    case 'game-tetris':
      return <TetrisGameApp />;
    case 'game-minesweeper':
      return <MinesweeperGameApp />;
    case 'game-tictactoe':
      return <TicTacToeGameApp />;
    case 'game-memory':
      return <MemoryMatchGameApp />;
    case 'game-breakout':
      return <BreakoutGameApp />;
    case 'game-sudoku':
      return <SudokuGameApp />;
    case 'typing-speed':
      return <TypingSpeedApp />;
    case 'password-gen':
      return <PasswordGeneratorApp />;
    case 'date-converter':
      return <JalaliDateConverterApp />;
    case 'color-studio':
      return <ColorStudioApp />;
    case 'ambient-sound':
      return <AmbientSoundMixerApp />;
    default:
      return (
        <div className="py-12 text-center text-sm text-slate-500">
          {tr('افزونه مورد نظر یافت نشد.', 'Requested app was not found.')}
        </div>
      );
  }
}

export function SepanjAppRunnerModal({
  appId,
  onClose,
  onOpenStore,
}: SepanjAppRunnerModalProps) {
  const { language, isEn, dir, tr } = useI18n();

  useEffect(() => {
    if (!appId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [appId, onClose]);

  if (!appId) return null;
  const meta = getLocalizedStoreApps(language).find((a) => a.id === appId);

  return (
    <div
      dir={dir}
      role="dialog"
      aria-modal="true"
      aria-label={meta?.name || (tr('اجرای افزونه سپنج', 'Run Sepanj app'))}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-pop-in flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white dark:bg-[#161922] border border-slate-200 dark:border-slate-800 shadow-2xl">
        <header className="flex items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 px-5 py-3.5 bg-slate-50/70 dark:bg-[#12151C]">
          <div className="min-w-0">
            <h2 className="truncate text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              {meta?.name || (tr('افزونه داخلی سپنج', 'Built-in Sepanj App'))}
            </h2>
            {meta && (
              <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span>{meta.categoryLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{meta.subtitle}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-code">v{meta.version}</span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onOpenStore && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenStore();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <Store className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>{tr('وب استور', 'Web Store')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={tr('بستن پنجره افزونه', 'Close app window')}
              className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-100 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {renderStoreApp(appId, tr)}
        </div>
      </div>
    </div>
  );
}
