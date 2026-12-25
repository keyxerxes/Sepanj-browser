export type AnnouncementStyle = 'toast' | 'banner' | 'modal';
export type AnnouncementTone = 'info' | 'success' | 'warning' | 'urgent' | 'celebration';
export type AnnouncementAccent = 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky' | 'violet';
export type AnnouncementFrequency = 'once' | 'until-dismissed' | 'reshow-hours';
export type AnnouncementActionType =
  | 'open-url'
  | 'open-internal'
  | 'open-settings'
  | 'check-update'
  | 'copy-text'
  | 'dismiss';

export interface LocalizedText {
  fa: string;
  en: string;
}

export interface LocalizedList {
  fa: string[];
  en: string[];
}

export interface AnnouncementAction {
  type: AnnouncementActionType;
  label: LocalizedText;
  target: string;
}

export interface AnnouncementItem {
  id: string;
  enabled: boolean;
  priority: number;
  style: AnnouncementStyle;
  tone: AnnouncementTone;
  accent: AnnouncementAccent;
  dismissible: boolean;
  frequency: AnnouncementFrequency;
  reshowEveryHours: number;
  startsAt: string;
  expiresAt: string;
  minVersion: string;
  maxVersion: string;
  targetLanguages: string[];
  targetBuilds: string[];
  targetPlatforms: string[];
  imageUrl: string;
  badge: LocalizedText;
  title: LocalizedText;
  message: LocalizedText;
  highlights: LocalizedList;
  primaryAction: AnnouncementAction | null;
  secondaryAction: AnnouncementAction | null;
}

export interface AnnouncementFeed {
  schemaVersion: number;
  updatedAt: string;
  announcements: AnnouncementItem[];
}

export interface AnnouncementStatePayload {
  status: 'idle' | 'loading' | 'ready' | 'paused-national' | 'error';
  feed: AnnouncementFeed;
  fetchedAt: number | null;
  sourceUrl: string;
  fromCache: boolean;
  errorMessage: string;
}

export interface AnnouncementDismissEntry {
  dismissedAt: number;
  snoozedUntil?: number;
}

export type AnnouncementDismissMap = Record<string, AnnouncementDismissEntry>;

export interface AnnouncementContext {
  currentVersion: string;
  language: 'fa' | 'en';
  isPortable: boolean;
  platform: string;
  now?: number;
}

export const ANNOUNCEMENTS_STORAGE_KEY = 'sepanj_announcements_dismissed_v1';

export const ALLOWED_INTERNAL_ROUTES = new Set([
  'sepanj://newtab',
  'sepanj://whats-new',
  'sepanj://settings',
  'sepanj://store',
  'sepanj://help',
]);

export const ALLOWED_SETTINGS_TABS = new Set([
  'toolbar',
  'media',
  'datasaver',
  'performance',
  'passwords',
  'appearance',
  'national',
  'privacy',
  'spoof',
  'about',
]);

const VALID_STYLES = new Set<AnnouncementStyle>(['toast', 'banner', 'modal']);
const VALID_TONES = new Set<AnnouncementTone>([
  'info',
  'success',
  'warning',
  'urgent',
  'celebration',
]);
const VALID_ACCENTS = new Set<AnnouncementAccent>([
  'indigo',
  'emerald',
  'amber',
  'rose',
  'sky',
  'violet',
]);
const VALID_FREQUENCIES = new Set<AnnouncementFrequency>([
  'once',
  'until-dismissed',
  'reshow-hours',
]);
const VALID_ACTION_TYPES = new Set<AnnouncementActionType>([
  'open-url',
  'open-internal',
  'open-settings',
  'check-update',
  'copy-text',
  'dismiss',
]);

const VALID_LANGUAGES = new Set(['all', 'fa', 'en']);
const VALID_BUILDS = new Set(['all', 'installed', 'portable']);
const VALID_PLATFORMS = new Set(['all', 'win32', 'darwin', 'linux']);

export const EMPTY_ANNOUNCEMENT_FEED: AnnouncementFeed = {
  schemaVersion: 1,
  updatedAt: '',
  announcements: [],
};

function clampString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizeLocalizedText(raw: unknown, maxLen: number): LocalizedText {
  if (typeof raw === 'string') {
    const clean = clampString(raw, maxLen);
    return { fa: clean, en: clean };
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    const fa = clampString(obj.fa, maxLen);
    const en = clampString(obj.en, maxLen);
    return { fa: fa || en, en: en || fa };
  }
  return { fa: '', en: '' };
}

function sanitizeLocalizedList(raw: unknown, maxItems = 6, maxLen = 180): LocalizedList {
  const cleanArr = (input: unknown): string[] => {
    if (!Array.isArray(input)) return [];
    return input
      .map((item) => clampString(item, maxLen))
      .filter(Boolean)
      .slice(0, maxItems);
  };
  if (Array.isArray(raw)) {
    const items = cleanArr(raw);
    return { fa: items, en: items };
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    const fa = cleanArr(obj.fa);
    const en = cleanArr(obj.en);
    return { fa: fa.length ? fa : en, en: en.length ? en : fa };
  }
  return { fa: [], en: [] };
}

function sanitizeTargetList(raw: unknown, allowed: Set<string>): string[] {
  if (!Array.isArray(raw) || raw.length === 0) return ['all'];
  const cleaned = raw
    .map((x) => clampString(x, 24).toLowerCase())
    .filter((x) => allowed.has(x));
  if (cleaned.length === 0 || cleaned.includes('all')) return ['all'];
  return Array.from(new Set(cleaned));
}

export function sanitizeAnnouncementUrl(raw: unknown): string {
  const value = clampString(raw, 500);
  if (!value) return '';
  if (ALLOWED_INTERNAL_ROUTES.has(value.toLowerCase())) {
    return value.toLowerCase();
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    if (parsed.username || parsed.password) return '';
    return parsed.href;
  } catch {
    return '';
  }
}

export function sanitizeAnnouncementImageUrl(raw: unknown): string {
  const value = clampString(raw, 500);
  if (!value) return '';
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:') return '';
    if (parsed.username || parsed.password) return '';
    return parsed.href;
  } catch {
    return '';
  }
}

function sanitizeAction(raw: unknown): AnnouncementAction | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const type = clampString(obj.type, 32) as AnnouncementActionType;
  if (!VALID_ACTION_TYPES.has(type)) return null;
  const label = sanitizeLocalizedText(obj.label, 60);
  if (!label.fa && !label.en) return null;

  let target = '';
  if (type === 'open-url') {
    target = sanitizeAnnouncementUrl(obj.target);
    if (!target || target.startsWith('sepanj://')) return null;
  } else if (type === 'open-internal') {
    const candidate = clampString(obj.target, 100).toLowerCase();
    if (!ALLOWED_INTERNAL_ROUTES.has(candidate)) return null;
    target = candidate;
  } else if (type === 'open-settings') {
    const tab = clampString(obj.target, 40).toLowerCase();
    target = ALLOWED_SETTINGS_TABS.has(tab) ? tab : 'about';
  } else if (type === 'copy-text') {
    target = clampString(obj.target, 240);
    if (!target) return null;
  }

  return { type, label, target };
}

export function sanitizeAnnouncementItem(raw: unknown): AnnouncementItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const rawId = clampString(obj.id, 80);
  const id = rawId.replace(/[^a-zA-Z0-9._-]/g, '');
  if (!id || id.length < 2) return null;

  const title = sanitizeLocalizedText(obj.title, 140);
  const message = sanitizeLocalizedText(obj.message, 800);
  if (!title.fa && !title.en && !message.fa && !message.en) return null;

  const styleRaw = clampString(obj.style, 20) as AnnouncementStyle;
  const toneRaw = clampString(obj.tone, 20) as AnnouncementTone;
  const accentRaw = clampString(obj.accent, 20) as AnnouncementAccent;
  const freqRaw = clampString(obj.frequency, 24) as AnnouncementFrequency;

  const priorityNum = Number(obj.priority);
  const priority = Number.isFinite(priorityNum)
    ? Math.max(-1000, Math.min(1000, Math.round(priorityNum)))
    : 0;

  const reshowNum = Number(obj.reshowEveryHours);
  const reshowEveryHours = Number.isFinite(reshowNum)
    ? Math.max(1, Math.min(720, Math.round(reshowNum)))
    : 24;

  const startsAt = clampString(obj.startsAt, 40);
  const expiresAt = clampString(obj.expiresAt, 40);

  return {
    id,
    enabled: obj.enabled === true,
    priority,
    style: VALID_STYLES.has(styleRaw) ? styleRaw : 'toast',
    tone: VALID_TONES.has(toneRaw) ? toneRaw : 'info',
    accent: VALID_ACCENTS.has(accentRaw) ? accentRaw : 'indigo',
    dismissible: obj.dismissible !== false,
    frequency: VALID_FREQUENCIES.has(freqRaw) ? freqRaw : 'once',
    reshowEveryHours,
    startsAt: startsAt && !Number.isNaN(Date.parse(startsAt)) ? startsAt : '',
    expiresAt: expiresAt && !Number.isNaN(Date.parse(expiresAt)) ? expiresAt : '',
    minVersion: clampString(obj.minVersion, 24).replace(/^v/i, ''),
    maxVersion: clampString(obj.maxVersion, 24).replace(/^v/i, ''),
    targetLanguages: sanitizeTargetList(obj.targetLanguages, VALID_LANGUAGES),
    targetBuilds: sanitizeTargetList(obj.targetBuilds, VALID_BUILDS),
    targetPlatforms: sanitizeTargetList(obj.targetPlatforms, VALID_PLATFORMS),
    imageUrl: sanitizeAnnouncementImageUrl(obj.imageUrl),
    badge: sanitizeLocalizedText(obj.badge, 40),
    title,
    message,
    highlights: sanitizeLocalizedList(obj.highlights, 6, 180),
    primaryAction: sanitizeAction(obj.primaryAction),
    secondaryAction: sanitizeAction(obj.secondaryAction),
  };
}

export function sanitizeAnnouncementFeed(raw: unknown): AnnouncementFeed {
  if (!raw || typeof raw !== 'object') {
    return { ...EMPTY_ANNOUNCEMENT_FEED, announcements: [] };
  }
  const obj = raw as Record<string, unknown>;
  const list = Array.isArray(obj.announcements) ? obj.announcements : [];
  const seen = new Set<string>();
  const items: AnnouncementItem[] = [];
  for (const entry of list.slice(0, 30)) {
    const clean = sanitizeAnnouncementItem(entry);
    if (!clean || seen.has(clean.id)) continue;
    seen.add(clean.id);
    items.push(clean);
  }
  return {
    schemaVersion: Number(obj.schemaVersion) === 1 ? 1 : 1,
    updatedAt: clampString(obj.updatedAt, 40),
    announcements: items.sort((a, b) => b.priority - a.priority),
  };
}

export function compareAnnouncementSemver(a: string, b: string): number {
  const parse = (v: string) => {
    const m = String(v || '')
      .trim()
      .replace(/^v/i, '')
      .match(/^(\d+)\.(\d+)\.(\d+)/);
    return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0, 0, 0];
  };
  const pa = parse(a);
  const pb = parse(b);
  for (let i = 0; i < 3; i += 1) {
    if (pa[i] !== pb[i]) return pa[i] > pb[i] ? 1 : -1;
  }
  return 0;
}

export function matchesAnnouncementTarget(
  item: AnnouncementItem,
  ctx: AnnouncementContext
): boolean {
  if (!item.enabled) return false;
  const now = ctx.now ?? Date.now();

  if (item.startsAt) {
    const startMs = Date.parse(item.startsAt);
    if (Number.isFinite(startMs) && now < startMs) return false;
  }
  if (item.expiresAt) {
    const endMs = Date.parse(item.expiresAt);
    if (Number.isFinite(endMs) && now > endMs) return false;
  }

  if (item.minVersion && compareAnnouncementSemver(ctx.currentVersion, item.minVersion) < 0) {
    return false;
  }
  if (item.maxVersion && compareAnnouncementSemver(ctx.currentVersion, item.maxVersion) > 0) {
    return false;
  }

  if (
    !item.targetLanguages.includes('all') &&
    !item.targetLanguages.includes(ctx.language)
  ) {
    return false;
  }

  const buildKey = ctx.isPortable ? 'portable' : 'installed';
  if (!item.targetBuilds.includes('all') && !item.targetBuilds.includes(buildKey)) {
    return false;
  }

  const platformKey = String(ctx.platform || '').toLowerCase();
  if (
    platformKey &&
    !item.targetPlatforms.includes('all') &&
    !item.targetPlatforms.includes(platformKey)
  ) {
    return false;
  }

  return true;
}

export function shouldDisplayAnnouncement(
  item: AnnouncementItem,
  dismissMap: AnnouncementDismissMap,
  now = Date.now()
): boolean {
  const entry = dismissMap[item.id];
  if (!entry) return true;

  if (entry.snoozedUntil && now < entry.snoozedUntil) {
    return false;
  }

  if (entry.dismissedAt > 0) {
    if (item.frequency === 'reshow-hours') {
      const intervalMs = Math.max(1, item.reshowEveryHours) * 60 * 60 * 1000;
      return now - entry.dismissedAt >= intervalMs;
    }
    return false;
  }

  return true;
}

export function filterActiveAnnouncements(
  feed: AnnouncementFeed | null | undefined,
  ctx: AnnouncementContext,
  dismissMap: AnnouncementDismissMap
): AnnouncementItem[] {
  if (!feed || !Array.isArray(feed.announcements)) return [];
  const now = ctx.now ?? Date.now();
  return feed.announcements
    .filter((item) => matchesAnnouncementTarget(item, { ...ctx, now }))
    .filter((item) => shouldDisplayAnnouncement(item, dismissMap, now))
    .sort((a, b) => b.priority - a.priority);
}

export function pickLocalizedAnnouncement(
  item: AnnouncementItem,
  lang: 'fa' | 'en'
) {
  const other = lang === 'en' ? 'fa' : 'en';
  const pickText = (t: LocalizedText) => t[lang] || t[other] || '';
  const pickList = (l: LocalizedList) => (l[lang]?.length ? l[lang] : l[other] || []);
  return {
    badge: pickText(item.badge),
    title: pickText(item.title),
    message: pickText(item.message),
    highlights: pickList(item.highlights),
    primaryAction: item.primaryAction
      ? {
          ...item.primaryAction,
          labelText: pickText(item.primaryAction.label),
        }
      : null,
    secondaryAction: item.secondaryAction
      ? {
          ...item.secondaryAction,
          labelText: pickText(item.secondaryAction.label),
        }
      : null,
  };
}

export function recordAnnouncementDismiss(
  map: AnnouncementDismissMap,
  id: string,
  now = Date.now()
): AnnouncementDismissMap {
  return {
    ...map,
    [id]: { dismissedAt: now },
  };
}

export function recordAnnouncementSnooze(
  map: AnnouncementDismissMap,
  id: string,
  hours = 6,
  now = Date.now()
): AnnouncementDismissMap {
  const safeHours = Math.max(1, Math.min(168, hours));
  return {
    ...map,
    [id]: {
      dismissedAt: 0,
      snoozedUntil: now + safeHours * 60 * 60 * 1000,
    },
  };
}

export function parseAnnouncementDismissMap(raw: string | null): AnnouncementDismissMap {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const out: AnnouncementDismissMap = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (!v || typeof v !== 'object') continue;
      const obj = v as Record<string, unknown>;
      const dismissedAt = Number(obj.dismissedAt) || 0;
      const snoozedUntil = Number(obj.snoozedUntil) || 0;
      if (dismissedAt > 0 || snoozedUntil > 0) {
        out[k] = {
          dismissedAt: Math.max(0, dismissedAt),
          ...(snoozedUntil > 0 ? { snoozedUntil } : {}),
        };
      }
    }
    return out;
  } catch {
    return {};
  }
}
