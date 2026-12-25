import type {
  BossModeSettings,
  BrowserTab,
  PerformancePreset,
  PerformanceSettings,
  ToolbarWidgetId,
} from '../types/browser';

export const DEFAULT_PERFORMANCE_SETTINGS: PerformanceSettings = {
  preset: 'balanced',
  autoSleepEnabled: true,
  autoSleepMinutes: 15,
  replayDurationSeconds: 60,
  replayFps: 10,
  replayMaxWidth: 1280,
  reduceAnimations: false,
  hardwareAcceleration: true,
};

export const DEFAULT_BOSS_MODE_SETTINGS: BossModeSettings = {
  switchToSafeTab: false,
  muteActiveAudio: false,
};

export const PERFORMANCE_PRESET_CONFIGS: Record<
  PerformancePreset,
  Omit<PerformanceSettings, 'hardwareAcceleration'>
> = {
  eco: {
    preset: 'eco',
    autoSleepEnabled: true,
    autoSleepMinutes: 5,
    replayDurationSeconds: 30,
    replayFps: 8,
    replayMaxWidth: 960,
    reduceAnimations: true,
  },
  balanced: {
    preset: 'balanced',
    autoSleepEnabled: true,
    autoSleepMinutes: 15,
    replayDurationSeconds: 60,
    replayFps: 10,
    replayMaxWidth: 1280,
    reduceAnimations: false,
  },
  performance: {
    preset: 'performance',
    autoSleepEnabled: false,
    autoSleepMinutes: 60,
    replayDurationSeconds: 120,
    replayFps: 15,
    replayMaxWidth: 1280,
    reduceAnimations: false,
  },
};

export function applyPerformancePreset(
  preset: PerformancePreset,
  current: PerformanceSettings
): PerformanceSettings {
  return {
    ...PERFORMANCE_PRESET_CONFIGS[preset],
    hardwareAcceleration: current.hardwareAcceleration,
  };
}

export function sanitizePerformanceSettings(
  input?: Partial<PerformanceSettings> | null
): PerformanceSettings {
  if (!input || typeof input !== 'object') {
    return { ...DEFAULT_PERFORMANCE_SETTINGS };
  }
  const preset: PerformancePreset =
    input.preset === 'eco' || input.preset === 'balanced' || input.preset === 'performance'
      ? input.preset
      : DEFAULT_PERFORMANCE_SETTINGS.preset;
  const autoSleepMinutes =
    input.autoSleepMinutes === 5 ||
    input.autoSleepMinutes === 15 ||
    input.autoSleepMinutes === 30 ||
    input.autoSleepMinutes === 60
      ? input.autoSleepMinutes
      : DEFAULT_PERFORMANCE_SETTINGS.autoSleepMinutes;
  const replayDurationSeconds =
    input.replayDurationSeconds === 30 ||
    input.replayDurationSeconds === 60 ||
    input.replayDurationSeconds === 120
      ? input.replayDurationSeconds
      : DEFAULT_PERFORMANCE_SETTINGS.replayDurationSeconds;
  const replayFps =
    input.replayFps === 8 || input.replayFps === 10 || input.replayFps === 15
      ? input.replayFps
      : DEFAULT_PERFORMANCE_SETTINGS.replayFps;
  const replayMaxWidth =
    input.replayMaxWidth === 960 || input.replayMaxWidth === 1280
      ? input.replayMaxWidth
      : DEFAULT_PERFORMANCE_SETTINGS.replayMaxWidth;

  return {
    preset,
    autoSleepEnabled:
      typeof input.autoSleepEnabled === 'boolean'
        ? input.autoSleepEnabled
        : DEFAULT_PERFORMANCE_SETTINGS.autoSleepEnabled,
    autoSleepMinutes,
    replayDurationSeconds,
    replayFps,
    replayMaxWidth,
    reduceAnimations:
      typeof input.reduceAnimations === 'boolean'
        ? input.reduceAnimations
        : DEFAULT_PERFORMANCE_SETTINGS.reduceAnimations,
    hardwareAcceleration:
      typeof input.hardwareAcceleration === 'boolean'
        ? input.hardwareAcceleration
        : DEFAULT_PERFORMANCE_SETTINGS.hardwareAcceleration,
  };
}

export function sanitizeBossModeSettings(
  input?: Partial<BossModeSettings> | null
): BossModeSettings {
  if (!input || typeof input !== 'object') {
    return { ...DEFAULT_BOSS_MODE_SETTINGS };
  }
  return {
    switchToSafeTab: Boolean(input.switchToSafeTab),
    muteActiveAudio: Boolean(input.muteActiveAudio),
  };
}

export interface AutoSleepContext {
  activeTabId: string;
  splitTabId: string | null;
  watchedSlideTabId?: string | null;
  replayTabId?: string | null;
  autoSleepMinutes: number;
}

/**
 * Determines whether an inactive background tab should automatically be put to sleep
 * to free Chromium renderer RAM and CPU without disrupting live classes or pinned tabs.
 */
export function shouldAutoSleepTab(
  tab: BrowserTab,
  now: number,
  ctx: AutoSleepContext
): boolean {
  if (!tab || tab.sleeping || tab.pinned) return false;
  if (tab.id === ctx.activeTabId || tab.id === ctx.splitTabId) return false;
  if (ctx.watchedSlideTabId && tab.id === ctx.watchedSlideTabId) return false;
  if (ctx.replayTabId && tab.id === ctx.replayTabId) return false;
  if (!tab.url || tab.url.startsWith('sepanj://')) return false;

  const thresholdMs = Math.max(1, ctx.autoSleepMinutes) * 60_000;
  const idleMs = Math.max(0, now - (tab.lastActiveAt || now));
  return idleMs >= thresholdMs;
}

/**
 * Widgets strictly hidden during Boss Mode / Share-Screen Safe Mode so the window
 * resembles an ordinary, clean browser during screen sharing or supervision.
 */
const BOSS_HIDDEN_WIDGETS = new Set<ToolbarWidgetId>([
  'camera',
  'mic',
  'screen-record',
  'class-replay',
  'boss-mode',
  'slide-snapper',
  'time-mirror',
  'unlock-copy',
  'element-zapper',
  'video-booster',
  'timer-boost',
  'network-stutter',
  'volume-boost',
  'voice-clarity',
  'asset-grabber',
  'clean-reader',
  'privacy-shield',
  'data-saver',
  'extensions',
]);

export function isWidgetVisibleInBossMode(
  widgetId: ToolbarWidgetId,
  bossModeActive: boolean
): boolean {
  if (!bossModeActive) return true;
  return !BOSS_HIDDEN_WIDGETS.has(widgetId);
}
