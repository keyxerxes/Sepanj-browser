/**
 * Sepanj Browser — Remote Global Announcements Controller (electron/announcements.js)
 * Crafted by KeyXerxes
 *
 * Fetches a lightweight, strictly sanitized announcements.json feed from GitHub Raw
 * (or allowlisted HTTPS mirrors) so announcements can be broadcast to all users
 * without releasing a new browser build. Paused automatically in National Mode.
 */

'use strict';

const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_ANNOUNCEMENTS_URL =
  'https://raw.githubusercontent.com/keyxerxes/sepanj-browser/main/announcements.json';

const ALLOWED_FEED_HOSTS = new Set([
  'raw.githubusercontent.com',
  'keyxerxes.github.io',
  'api.github.com',
]);

const ALLOWED_INTERNAL_ROUTES = new Set([
  'sepanj://newtab',
  'sepanj://whats-new',
  'sepanj://settings',
  'sepanj://store',
  'sepanj://help',
]);

const VALID_STYLES = new Set(['toast', 'banner', 'modal']);
const VALID_TONES = new Set(['info', 'success', 'warning', 'urgent', 'celebration']);
const VALID_ACCENTS = new Set(['indigo', 'emerald', 'amber', 'rose', 'sky', 'violet']);
const VALID_FREQUENCIES = new Set(['once', 'until-dismissed', 'reshow-hours']);
const VALID_ACTION_TYPES = new Set([
  'open-url',
  'open-internal',
  'open-settings',
  'check-update',
  'copy-text',
  'dismiss',
]);
const VALID_SETTINGS_TABS = new Set([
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
const VALID_LANGUAGES = new Set(['all', 'fa', 'en']);
const VALID_BUILDS = new Set(['all', 'installed', 'portable']);
const VALID_PLATFORMS = new Set(['all', 'win32', 'darwin', 'linux']);

const MAX_FEED_BYTES = 128 * 1024; // 128 KB strict cap
const FETCH_TIMEOUT_MS = 8000;
const REFRESH_INTERVAL_MS = 4 * 60 * 60 * 1000; // 4 hours

function clampString(val, maxLen) {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function isAllowedFeedUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || ''));
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    return ALLOWED_FEED_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function isAllowedExternalActionUrl(rawUrl) {
  const val = clampString(rawUrl, 500);
  if (!val) return false;
  try {
    const parsed = new URL(val);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    if (parsed.username || parsed.password) return false;
    return true;
  } catch {
    return false;
  }
}

function sanitizeImageUrl(rawUrl) {
  const val = clampString(rawUrl, 500);
  if (!val) return '';
  try {
    const parsed = new URL(val);
    if (parsed.protocol !== 'https:') return '';
    if (parsed.username || parsed.password) return '';
    return parsed.href;
  } catch {
    return '';
  }
}

function sanitizeLocalizedText(raw, maxLen) {
  if (typeof raw === 'string') {
    const clean = clampString(raw, maxLen);
    return { fa: clean, en: clean };
  }
  if (raw && typeof raw === 'object') {
    const fa = clampString(raw.fa, maxLen);
    const en = clampString(raw.en, maxLen);
    return { fa: fa || en, en: en || fa };
  }
  return { fa: '', en: '' };
}

function sanitizeLocalizedList(raw, maxItems = 6, maxLen = 180) {
  const cleanArr = (arr) =>
    Array.isArray(arr)
      ? arr
          .map((x) => clampString(x, maxLen))
          .filter(Boolean)
          .slice(0, maxItems)
      : [];
  if (Array.isArray(raw)) {
    const items = cleanArr(raw);
    return { fa: items, en: items };
  }
  if (raw && typeof raw === 'object') {
    const fa = cleanArr(raw.fa);
    const en = cleanArr(raw.en);
    return { fa: fa.length ? fa : en, en: en.length ? en : fa };
  }
  return { fa: [], en: [] };
}

function sanitizeTargetList(raw, allowed) {
  if (!Array.isArray(raw) || raw.length === 0) return ['all'];
  const cleaned = raw
    .map((x) => clampString(x, 24).toLowerCase())
    .filter((x) => allowed.has(x));
  if (cleaned.length === 0 || cleaned.includes('all')) return ['all'];
  return Array.from(new Set(cleaned));
}

function sanitizeAction(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const type = clampString(raw.type, 32);
  if (!VALID_ACTION_TYPES.has(type)) return null;
  const label = sanitizeLocalizedText(raw.label, 60);
  if (!label.fa && !label.en) return null;

  let target = '';
  if (type === 'open-url') {
    if (!isAllowedExternalActionUrl(raw.target)) return null;
    target = new URL(clampString(raw.target, 500)).href;
  } else if (type === 'open-internal') {
    const route = clampString(raw.target, 100).toLowerCase();
    if (!ALLOWED_INTERNAL_ROUTES.has(route)) return null;
    target = route;
  } else if (type === 'open-settings') {
    const tab = clampString(raw.target, 40).toLowerCase();
    target = VALID_SETTINGS_TABS.has(tab) ? tab : 'about';
  } else if (type === 'copy-text') {
    target = clampString(raw.target, 240);
    if (!target) return null;
  }
  return { type, label, target };
}

function sanitizeFeed(raw) {
  if (!raw || typeof raw !== 'object') {
    return { schemaVersion: 1, updatedAt: '', announcements: [] };
  }
  const sourceList = Array.isArray(raw.announcements) ? raw.announcements : [];
  const seen = new Set();
  const announcements = [];

  for (const entry of sourceList.slice(0, 30)) {
    if (!entry || typeof entry !== 'object') continue;
    const id = clampString(entry.id, 80).replace(/[^a-zA-Z0-9._-]/g, '');
    if (!id || id.length < 2 || seen.has(id)) continue;

    const title = sanitizeLocalizedText(entry.title, 140);
    const message = sanitizeLocalizedText(entry.message, 800);
    if (!title.fa && !title.en && !message.fa && !message.en) continue;

    const style = clampString(entry.style, 20);
    const tone = clampString(entry.tone, 20);
    const accent = clampString(entry.accent, 20);
    const frequency = clampString(entry.frequency, 24);

    const priorityNum = Number(entry.priority);
    const reshowNum = Number(entry.reshowEveryHours);
    const startsAt = clampString(entry.startsAt, 40);
    const expiresAt = clampString(entry.expiresAt, 40);

    seen.add(id);
    announcements.push({
      id,
      enabled: entry.enabled === true,
      priority: Number.isFinite(priorityNum)
        ? Math.max(-1000, Math.min(1000, Math.round(priorityNum)))
        : 0,
      style: VALID_STYLES.has(style) ? style : 'toast',
      tone: VALID_TONES.has(tone) ? tone : 'info',
      accent: VALID_ACCENTS.has(accent) ? accent : 'indigo',
      dismissible: entry.dismissible !== false,
      frequency: VALID_FREQUENCIES.has(frequency) ? frequency : 'once',
      reshowEveryHours: Number.isFinite(reshowNum)
        ? Math.max(1, Math.min(720, Math.round(reshowNum)))
        : 24,
      startsAt: startsAt && !Number.isNaN(Date.parse(startsAt)) ? startsAt : '',
      expiresAt: expiresAt && !Number.isNaN(Date.parse(expiresAt)) ? expiresAt : '',
      minVersion: clampString(entry.minVersion, 24).replace(/^v/i, ''),
      maxVersion: clampString(entry.maxVersion, 24).replace(/^v/i, ''),
      targetLanguages: sanitizeTargetList(entry.targetLanguages, VALID_LANGUAGES),
      targetBuilds: sanitizeTargetList(entry.targetBuilds, VALID_BUILDS),
      targetPlatforms: sanitizeTargetList(entry.targetPlatforms, VALID_PLATFORMS),
      imageUrl: sanitizeImageUrl(entry.imageUrl),
      badge: sanitizeLocalizedText(entry.badge, 40),
      title,
      message,
      highlights: sanitizeLocalizedList(entry.highlights, 6, 180),
      primaryAction: sanitizeAction(entry.primaryAction),
      secondaryAction: sanitizeAction(entry.secondaryAction),
    });
  }

  announcements.sort((a, b) => b.priority - a.priority);
  return {
    schemaVersion: 1,
    updatedAt: clampString(raw.updatedAt, 40),
    announcements,
  };
}

function createAnnouncementsController({
  app,
  ipcMain,
  shell,
  net,
  getMainWindow,
  isMainUiSender,
  isNationalMode,
  feedUrl = DEFAULT_ANNOUNCEMENTS_URL,
}) {
  const safeFeedUrl = isAllowedFeedUrl(feedUrl) ? feedUrl : DEFAULT_ANNOUNCEMENTS_URL;
  let state = {
    status: 'idle',
    feed: { schemaVersion: 1, updatedAt: '', announcements: [] },
    fetchedAt: null,
    sourceUrl: safeFeedUrl,
    fromCache: false,
    errorMessage: '',
  };

  let inFlight = false;
  let cachedEtag = '';
  let startupTimer = null;
  let intervalTimer = null;

  function getCachePath() {
    try {
      return path.join(app.getPath('userData'), 'sepanj-announcements-cache.json');
    } catch {
      return null;
    }
  }

  function loadCache() {
    try {
      const file = getCachePath();
      if (!file || !fs.existsSync(file)) return;
      const raw = JSON.parse(fs.readFileSync(file, 'utf-8'));
      if (raw && typeof raw === 'object' && raw.feed) {
        state = {
          ...state,
          feed: sanitizeFeed(raw.feed),
          fetchedAt: Number(raw.fetchedAt) || null,
          fromCache: true,
        };
        if (typeof raw.etag === 'string') {
          cachedEtag = raw.etag.slice(0, 120);
        }
      }
    } catch {}
  }

  function saveCache() {
    try {
      const file = getCachePath();
      if (!file) return;
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(
        file,
        JSON.stringify({
          etag: cachedEtag,
          fetchedAt: state.fetchedAt,
          feed: state.feed,
        }),
        { encoding: 'utf-8', mode: 0o600 }
      );
    } catch {}
  }

  function emitState(patch = {}) {
    state = { ...state, ...patch };
    const win = typeof getMainWindow === 'function' ? getMainWindow() : null;
    if (win && !win.isDestroyed() && win.webContents && !win.webContents.isDestroyed()) {
      win.webContents.send('announcements:updated', state);
    }
    return state;
  }

  async function readBoundedText(res) {
    const contentLength = Number(res.headers?.get?.('content-length') || 0);
    if (contentLength > MAX_FEED_BYTES) {
      throw new Error('Announcements payload exceeds maximum allowed size.');
    }
    const text = await res.text();
    if (Buffer.byteLength(text, 'utf-8') > MAX_FEED_BYTES) {
      throw new Error('Announcements payload exceeds maximum allowed size.');
    }
    return text;
  }

  async function refresh({ force = false } = {}) {
    if (typeof isNationalMode === 'function' && isNationalMode()) {
      return emitState({
        status: 'paused-national',
        errorMessage: '',
      });
    }
    if (inFlight) return state;
    if (!isAllowedFeedUrl(safeFeedUrl)) {
      return emitState({ status: 'error', errorMessage: 'Invalid announcements host.' });
    }

    inFlight = true;
    emitState({ status: 'loading', errorMessage: '' });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
      const fetcher = net && typeof net.fetch === 'function' ? net.fetch.bind(net) : fetch;
      const headers = {
        Accept: 'application/json',
        'Cache-Control': force ? 'no-cache' : 'max-age=300',
      };
      if (cachedEtag && !force) {
        headers['If-None-Match'] = cachedEtag;
      }

      const sep = safeFeedUrl.includes('?') ? '&' : '?';
      const urlWithBust = force ? `${safeFeedUrl}${sep}t=${Date.now()}` : safeFeedUrl;

      const res = await fetcher(urlWithBust, {
        headers,
        signal: controller.signal,
      });

      if (res.status === 304) {
        return emitState({
          status: 'ready',
          fetchedAt: Date.now(),
          fromCache: true,
          errorMessage: '',
        });
      }

      if (res.status === 404) {
        return emitState({
          status: 'ready',
          feed: { schemaVersion: 1, updatedAt: '', announcements: [] },
          fetchedAt: Date.now(),
          fromCache: false,
          errorMessage: '',
        });
      }

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const text = await readBoundedText(res);
      const parsed = JSON.parse(text);
      const nextFeed = sanitizeFeed(parsed);
      const nextEtag = res.headers?.get?.('etag');
      if (typeof nextEtag === 'string' && nextEtag.length <= 120) {
        cachedEtag = nextEtag;
      }

      const updated = emitState({
        status: 'ready',
        feed: nextFeed,
        fetchedAt: Date.now(),
        fromCache: false,
        errorMessage: '',
      });
      saveCache();
      return updated;
    } catch {
      return emitState({
        status: state.feed.announcements.length > 0 ? 'ready' : 'error',
        fromCache: state.feed.announcements.length > 0,
        errorMessage: 'دریافت اعلامیه‌ها موقتاً انجام نشد.',
      });
    } finally {
      clearTimeout(timer);
      inFlight = false;
    }
  }

  async function openExternalUrl(rawUrl) {
    if (!isAllowedExternalActionUrl(rawUrl)) {
      return { ok: false, error: 'Blocked unsafe announcement link.' };
    }
    const safeUrl = new URL(clampString(rawUrl, 500)).href;
    await shell.openExternal(safeUrl);
    return { ok: true, url: safeUrl };
  }

  function registerIpc() {
    loadCache();
    const checkSender = typeof isMainUiSender === 'function' ? isMainUiSender : () => true;

    ipcMain.handle('announcements:get-state', (event) => {
      if (!checkSender(event)) return state;
      return state;
    });

    ipcMain.handle('announcements:refresh', (event, opts) => {
      if (!checkSender(event)) return state;
      return refresh({ force: Boolean(opts && opts.force) });
    });

    ipcMain.handle('announcements:open-url', (event, url) => {
      if (!checkSender(event)) return { ok: false };
      return openExternalUrl(url);
    });
  }

  function scheduleBackgroundSync(initialDelayMs = 4000) {
    if (startupTimer) return;
    startupTimer = setTimeout(() => {
      startupTimer = null;
      refresh({ force: false }).catch(() => {});
    }, initialDelayMs);
    if (typeof startupTimer.unref === 'function') startupTimer.unref();

    if (!intervalTimer) {
      intervalTimer = setInterval(() => {
        refresh({ force: false }).catch(() => {});
      }, REFRESH_INTERVAL_MS);
      if (typeof intervalTimer.unref === 'function') intervalTimer.unref();
    }
  }

  function stopBackgroundSync() {
    if (startupTimer) {
      clearTimeout(startupTimer);
      startupTimer = null;
    }
    if (intervalTimer) {
      clearInterval(intervalTimer);
      intervalTimer = null;
    }
  }

  return {
    registerIpc,
    scheduleBackgroundSync,
    stopBackgroundSync,
    refresh,
    openExternalUrl,
    getState: () => state,
  };
}

module.exports = {
  DEFAULT_ANNOUNCEMENTS_URL,
  ALLOWED_FEED_HOSTS,
  isAllowedFeedUrl,
  isAllowedExternalActionUrl,
  sanitizeImageUrl,
  sanitizeFeed,
  createAnnouncementsController,
};
