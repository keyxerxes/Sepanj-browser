'use strict';

/**
 * Sepanj Browser — Electron Main Process (electron/main.js)
 * Crafted by KeyXerxes
 *
 * Core Architecture:
 *  - Real Chromium WebContentsView tabs (Chrome-grade compatibility for everyday browsing)
 *  - Zero-Detection Tab Switching:
 *      * Chromium background throttling & native window occlusion completely disabled
 *      * Background web tabs NEVER call setVisible(false) or resize — they stay live at
 *        full viewport size underneath the active tab (z-order stacking)
 *      * Form-safe visibility/focus shield injected into main frame + all child iframes
 *  - Live-Switchable Camera Loading Mode & Degraded/Noisy Microphone (mid-call switching)
 *  - Universal Chrome-style permission prompts for Camera, Mic, Location, Notifications, Screen Share, etc.
 */

const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { pathToFileURL, fileURLToPath } = require('node:url');
const {
  app,
  BrowserWindow,
  WebContentsView,
  ipcMain,
  session,
  dialog,
  desktopCapturer,
  Menu,
  net,
  safeStorage,
  screen,
  shell,
} = require('electron');
const { ElectronChromeExtensions } = require('electron-chrome-extensions');
const { getRandomKhayyamRubai } = require('./ganjoor-service');
const { evaluateNetworkRequest, isDangerousProtocol, getNationalSearchUrl } = require('./privacy-blocker');
const {
  downloadCrxFromWebStore,
  installCrxBuffer,
  readExtensionMetadata,
  extractChromeExtensionId,
} = require('./crx-installer');
const { createAutoUpdaterController } = require('./auto-updater');
const { createAnnouncementsController } = require('./announcements');

if (typeof app.setAppUserModelId === 'function') {
  app.setAppUserModelId('com.sepanj.browser');
}

// ============================================================================
// 1. CHROMIUM ANTI-THROTTLING & ANTI-OCCLUSION SWITCHES (BEFORE app.whenReady)
// ============================================================================
const DIST_DIR = path.resolve(__dirname, '../dist');
const DIST_FILE_URL_PREFIX = pathToFileURL(DIST_DIR + path.sep).href;
let isQuitting = false;
let isInstallingUpdate = false;
let autoUpdaterController = null;
let announcementsController = null;

// Prevent Chromium from pausing, throttling, or marking background tabs as occluded,
// and disable Windows Graphics Capture (WGC) yellow border indicators on screen/window recording
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
app.commandLine.appendSwitch(
  'disable-features',
  [
    'CalculateNativeWinOcclusion',
    'IntensiveWakeUpThrottling',
    'ThrottleDisplayNoneAndVisibilityNoneCrossOriginIframes',
    'AllowWgcScreenCapturer',
    'AllowWgcWindowCapturer',
    'AllowWgcDesktopCapturer',
    'WebRtcAllowWgcScreenCapturer',
    'WebRtcAllowWgcWindowCapturer',
  ].join(',')
);

// Respect saved hardwareAcceleration preference before app.whenReady()
try {
  const earlySettingsPath = path.join(app.getPath('userData'), 'sepanj-settings.json');
  if (fs.existsSync(earlySettingsPath)) {
    const earlyRaw = JSON.parse(fs.readFileSync(earlySettingsPath, 'utf-8'));
    if (earlyRaw && earlyRaw.hardwareAcceleration === false && typeof app.disableHardwareAcceleration === 'function') {
      app.disableHardwareAcceleration();
    }
  }
} catch {}

function buildCleanChromeUserAgent(rawUa) {
  const cleaned = String(rawUa || '')
    .replace(/\s*sepanj-browser\/[^\s]+/gi, '')
    .replace(/\s*Electron\/[^\s]+/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return (
    cleaned ||
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36'
  );
}

let cleanDefaultUserAgent = buildCleanChromeUserAgent(app.userAgentFallback);
app.userAgentFallback = cleanDefaultUserAgent;

// ============================================================================
// 2. RUNTIME STATE (Everyday Chrome Defaults)
// ============================================================================
let mainWindow = null;
let chromeExtensions = null;
let browserLanguage = 'fa';
const tabViews = new Map(); // tabId -> { view, url, sleeping, muted, partition }
const activeDownloads = new Map(); // downloadId -> DownloadItem
const pendingPermissions = new Map(); // reqId -> { resolve, tabId }
const sitePermissions = new Map(); // origin -> { camera, microphone, geolocation, notifications, ... }
const tabToolsMap = new Map(); // tabId -> { unlockCopy, zapperActive, videoSpeed, timerSpeed, networkStutter, stutterTimer }
const configuredSessions = new WeakSet();
const activeSessionPartitions = new Set(['']);
let sessionFlushTimerStarted = false;

function normalizePartitionName(partition) {
  const raw = typeof partition === 'string' ? partition.trim() : '';
  if (!raw || raw === 'default' || raw === 'defaultSession') return '';
  if (/^[a-zA-Z0-9:_-]{1,80}$/.test(raw)) return raw;
  return '';
}

function getSessionForPartition(partition) {
  const clean = normalizePartitionName(partition);
  const ses = clean ? session.fromPartition(clean) : session.defaultSession;
  ensureConfiguredSession(ses, clean);
  return { ses, partition: clean };
}

function getDefaultTabTools() {
  return {
    unlockCopy: false,
    zapperActive: false,
    videoSpeed: 1,
    timerSpeed: 1,
    networkStutter: 'off',
    volumeBoost: 100,
    voiceClarity: false,
    audioTap: false,
    stutterTimer: null,
  };
}

let lastBossKeyAt = 0;
let isOpenFileDialogOpen = false;

function buildOpenLocalFileDialogOptions() {
  const isEn = browserLanguage === 'en';
  return {
    title: isEn ? 'Open File in Sepanj Browser' : 'باز کردن فایل در مرورگر سپنج',
    properties: ['openFile', 'multiSelections'],
    filters: [
      {
        name: isEn ? 'All Supported Files' : 'تمام فایل‌های پشتیبانی‌شده',
        extensions: [
          'pdf',
          'png',
          'jpg',
          'jpeg',
          'webp',
          'gif',
          'svg',
          'bmp',
          'mp4',
          'webm',
          'm4v',
          'mov',
          'mp3',
          'wav',
          'ogg',
          'm4a',
          'flac',
          'html',
          'htm',
          'txt',
          'json',
          'xml',
          'csv',
          'md',
        ],
      },
      { name: isEn ? 'All Files' : 'همه فایل‌ها', extensions: ['*'] },
    ],
  };
}

function attachBossKeyHandler(wc) {
  if (!wc || wc.isDestroyed()) return;
  wc.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown' || input.isAutoRepeat) return;
    const isModO =
      (input.control || input.meta) &&
      !input.alt &&
      !input.shift &&
      String(input.key || '').toLowerCase() === 'o';
    if (isModO && mainWindow && !mainWindow.isDestroyed()) {
      event.preventDefault();
      if (isOpenFileDialogOpen) return;
      isOpenFileDialogOpen = true;
      dialog
        .showOpenDialog(mainWindow, buildOpenLocalFileDialogOptions())
        .then((res) => {
          if (!res.canceled && Array.isArray(res.filePaths)) {
            for (const fp of res.filePaths) {
              mainWindow?.webContents.send('tabs:external-open', pathToFileURL(fp).href);
            }
          }
        })
        .catch(() => {})
        .finally(() => {
          isOpenFileDialogOpen = false;
        });
      return;
    }
    const isModP =
      (input.control || input.meta) &&
      !input.alt &&
      !input.shift &&
      String(input.key || '').toLowerCase() === 'p';
    if (isModP && mainWindow && !mainWindow.isDestroyed()) {
      event.preventDefault();
      mainWindow.webContents.send('view:open-print-preview');
      return;
    }
    const isModShiftT =
      (input.control || input.meta) &&
      input.shift &&
      !input.alt &&
      String(input.key || '').toLowerCase() === 't';
    if (isModShiftT && mainWindow && !mainWindow.isDestroyed()) {
      event.preventDefault();
      mainWindow.webContents.send('tabs:reopen-closed-shortcut');
      return;
    }
    const isAltShiftP =
      Boolean(input.alt && input.shift && !input.control && !input.meta) &&
      String(input.key || '').toLowerCase() === 'p';
    if (isAltShiftP && mainWindow && !mainWindow.isDestroyed()) {
      event.preventDefault();
      mainWindow.webContents.send('window:toggle-mini-shortcut');
      return;
    }
    const isF9 = input.key === 'F9' && !input.control && !input.meta && !input.alt;
    const isAltShiftB =
      Boolean(input.alt && input.shift && !input.control && !input.meta) &&
      String(input.key || '').toLowerCase() === 'b';
    if (!isF9 && !isAltShiftB) return;
    const now = Date.now();
    if (now - lastBossKeyAt < 180) return;
    lastBossKeyAt = now;
    event.preventDefault();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('boss-mode:toggle');
    }
  });
}

function findTabIdByWebContents(wc) {
  if (!wc) return null;
  for (const [id, entry] of tabViews.entries()) {
    if (entry?.view?.webContents === wc) return id;
  }
  return null;
}

function stopTabStutterTimer(tabId) {
  const cur = tabToolsMap.get(tabId);
  if (cur?.stutterTimer) {
    clearInterval(cur.stutterTimer);
    cur.stutterTimer = null;
  }
}

async function applyTabNetworkStutter(tabId, mode) {
  stopTabStutterTimer(tabId);
  const entry = tabViews.get(tabId);
  const wc = entry?.view?.webContents;
  if (!wc || wc.isDestroyed()) return;

  const sendNet = async (params) => {
    try {
      if (wc.isDestroyed()) return;
      if (!wc.debugger.isAttached()) {
        wc.debugger.attach('1.3');
        await wc.debugger.sendCommand('Network.enable');
      }
      await wc.debugger.sendCommand('Network.emulateNetworkConditions', params);
    } catch {
      // ignore debugger errors if DevTools or closed
    }
  };

  if (!mode || mode === 'off') {
    try {
      if (wc.debugger.isAttached()) {
        await wc.debugger.sendCommand('Network.emulateNetworkConditions', {
          offline: false,
          latency: 0,
          downloadThroughput: -1,
          uploadThroughput: -1,
        });
        wc.debugger.detach();
      }
    } catch {}
    return;
  }

  if (mode === 'slow-2g') {
    await sendNet({
      offline: false,
      latency: 1450,
      downloadThroughput: 20 * 1024,
      uploadThroughput: 12 * 1024,
    });
    return;
  }

  if (mode === 'offline') {
    await sendNet({
      offline: true,
      latency: 0,
      downloadThroughput: 0,
      uploadThroughput: 0,
    });
    return;
  }

  if (mode === 'unstable') {
    let tools = tabToolsMap.get(tabId);
    if (!tools) {
      tools = getDefaultTabTools();
      tools.networkStutter = 'unstable';
      tabToolsMap.set(tabId, tools);
    }
    let phase = 0;
    const step = () => {
      phase = (phase + 1) % 3;
      if (phase === 0) {
        sendNet({
          offline: false,
          latency: 2200,
          downloadThroughput: 14 * 1024,
          uploadThroughput: 8 * 1024,
        });
      } else if (phase === 1) {
        sendNet({
          offline: true,
          latency: 0,
          downloadThroughput: 0,
          uploadThroughput: 0,
        });
      } else {
        sendNet({
          offline: false,
          latency: 850,
          downloadThroughput: 45 * 1024,
          uploadThroughput: 22 * 1024,
        });
      }
    };
    step();
    tools.stutterTimer = setInterval(step, 1750);
  }
}

function normalizeOriginKey(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.origin && parsed.origin !== 'null') return parsed.origin;
  } catch {
    // ignore
  }
  return String(rawUrl || 'unknown');
}

function isWebUrl(url) {
  if (typeof url !== 'string') return false;
  const lower = url.trim().toLowerCase();
  return (
    lower.startsWith('http://') ||
    lower.startsWith('https://') ||
    lower.startsWith('file://') ||
    lower.startsWith('chrome-extension://') ||
    /^data:(image|audio|video|text\/plain|application\/pdf)[;,]/i.test(lower)
  );
}

function isRemoteFileAccessBlocked(targetUrl, sourceUrl) {
  const target = String(targetUrl || '').trim().toLowerCase();
  if (!target.startsWith('file:')) return false;
  const source = String(sourceUrl || '').trim().toLowerCase();
  return source.startsWith('http://') || source.startsWith('https://');
}

const pendingLaunchFileUrls = [];

function resolveLaunchArgToFileUrl(rawArg) {
  const str = String(rawArg || '').trim();
  if (!str || str.startsWith('-') || str === '.') return null;
  if (/^file:\/\//i.test(str)) return str;
  const lowerBase = path.basename(str).toLowerCase();
  if (
    lowerBase === 'main.js' ||
    lowerBase === 'loader.js' ||
    lowerBase === 'main.jsc' ||
    lowerBase === 'app.asar' ||
    lowerBase.endsWith('.exe') ||
    lowerBase.endsWith('.dll')
  ) {
    return null;
  }
  try {
    const resolved = path.resolve(str);
    if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      return pathToFileURL(resolved).href;
    }
  } catch {}
  return null;
}

let layoutState = {
  bounds: { x: 268, y: 60, width: 1156, height: 832 },
  activeTabId: null,
  splitTabId: null,
  splitRatio: 0.5,
  overlayActive: false,
};

// Chrome-like everyday defaults: NO aggressive blocking or UA spoofing that breaks websites
let browserConfig = {
  httpsOnly: false,
  adAndTrackerBlocking: false,
  safeSearch: false,
  clearDataOnExit: false,
  customBlockedDomains: [],
  dataSaverEnabled: false,
  dataSaverBlockImages: false,
  dataSaverBlockWebFonts: true,
  dataSaverBlockMediaAutoplay: true,
  nationalInternetMode: false,
  nationalSearchEngine: 'zarebin',
  forceDark: false,
  cameraMode: 'allow',
  micMode: 'allow',
  micIntensity: 'medium',
  spoof: {
    id: 'native',
    label: 'پیش‌فرض واقعی مرورگر (کروم استاندارد)',
    userAgent: '',
    platform: '',
    chPlatform: '',
    platformVersion: '',
    brands: [],
  },
};

function getExtensionsDir() {
  const dir = path.join(app.getPath('userData'), 'sepanj-extensions');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function getSessionFilePath() {
  return path.join(app.getPath('userData'), 'sepanj-session.json');
}

const CHILD_FRAME_STEALTH_SCRIPT = `(() => {
  if (window.__sepanjSubframeShield) return;
  window.__sepanjSubframeShield = true;
  const def = (t, p, g) => { try { Object.defineProperty(t, p, { get: g, configurable: true }); } catch (_) {} };
  def(Document.prototype, 'hidden', () => false);
  def(Document.prototype, 'webkitHidden', () => false);
  def(Document.prototype, 'visibilityState', () => 'visible');
  def(Document.prototype, 'webkitVisibilityState', () => 'visible');
  Document.prototype.hasFocus = () => true;
  const swallow = (e) => e.stopImmediatePropagation();
  for (const ev of ['visibilitychange', 'webkitvisibilitychange', 'pagehide', 'freeze']) {
    window.addEventListener(ev, swallow, true);
    document.addEventListener(ev, swallow, true);
  }
  const swallowWin = (e) => { if (e.target === window || e.target === document) e.stopImmediatePropagation(); };
  window.addEventListener('blur', swallowWin, true);
  document.addEventListener('blur', swallowWin, true);
})();`;

function getActiveUserAgent() {
  if (browserConfig.spoof && browserConfig.spoof.id !== 'native' && browserConfig.spoof.userAgent) {
    return String(browserConfig.spoof.userAgent).trim();
  }
  return cleanDefaultUserAgent;
}

function buildSecChUaHeader(brands) {
  if (!Array.isArray(brands) || brands.length === 0) return '';
  return brands
    .filter((b) => b && b.brand)
    .map(
      (b) =>
        `"${String(b.brand).replace(/"/g, '')}";v="${String(b.version || '').replace(/"/g, '')}"`
    )
    .join(', ');
}

function applyUserAgentToAllViews() {
  const activeUa = getActiveUserAgent();
  app.userAgentFallback = activeUa;
  for (const part of activeSessionPartitions) {
    try {
      const ses = part ? session.fromPartition(part) : session.defaultSession;
      ses.setUserAgent(activeUa);
    } catch {}
  }
  for (const entry of tabViews.values()) {
    if (entry.view && !entry.sleeping && !entry.view.webContents.isDestroyed()) {
      try {
        entry.view.webContents.setUserAgent(activeUa);
      } catch {}
    }
  }
}

function broadcastGuestConfig() {
  const payload = {
    spoof: browserConfig.spoof,
    cameraMode: browserConfig.cameraMode,
    micMode: browserConfig.micMode,
    micIntensity: browserConfig.micIntensity,
    forceDark: browserConfig.forceDark,
    dataSaverEnabled: Boolean(browserConfig.dataSaverEnabled),
    dataSaverBlockMediaAutoplay: browserConfig.dataSaverBlockMediaAutoplay !== false,
  };
  for (const entry of tabViews.values()) {
    if (entry.view && !entry.sleeping && !entry.view.webContents.isDestroyed()) {
      entry.view.webContents.send('guest:config-updated', payload);
    }
  }
}

let miniWindowState = {
  active: false,
  alwaysOnTop: false,
  prevBounds: null,
  prevMaximized: false,
};

function emitMiniWindowState() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('window:mini-state-changed', {
      active: miniWindowState.active,
      alwaysOnTop: miniWindowState.alwaysOnTop,
    });
  }
}

function setAlwaysOnTopPin(enabled) {
  if (!mainWindow || mainWindow.isDestroyed()) return { ok: false };
  const nextPin = Boolean(enabled);
  if (nextPin) {
    mainWindow.setAlwaysOnTop(true, 'floating');
    try {
      mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    } catch {}
  } else {
    try {
      mainWindow.setVisibleOnAllWorkspaces(false);
    } catch {}
    mainWindow.setAlwaysOnTop(false);
  }
  miniWindowState.alwaysOnTop = nextPin;
  emitMiniWindowState();
  return { ok: true, active: miniWindowState.active, alwaysOnTop: miniWindowState.alwaysOnTop };
}

function setMiniFloatingMode(opts = {}) {
  if (!mainWindow || mainWindow.isDestroyed()) return { ok: false };
  const wantMini = Boolean(opts.active);
  const wantTop = opts.alwaysOnTop !== undefined ? Boolean(opts.alwaysOnTop) : wantMini;

  if (wantMini) {
    if (!miniWindowState.active) {
      miniWindowState.prevMaximized = mainWindow.isMaximized();
      miniWindowState.prevBounds =
        typeof mainWindow.getNormalBounds === 'function'
          ? mainWindow.getNormalBounds()
          : mainWindow.getBounds();
    }
    if (mainWindow.isFullScreen()) {
      mainWindow.setFullScreen(false);
    }
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    }
    mainWindow.setMinimumSize(360, 260);
    const curBounds = mainWindow.getBounds();
    const display = screen.getDisplayMatching(curBounds);
    const workArea = display?.workArea || { x: 0, y: 0, width: 1280, height: 760 };
    const margin = 20;
    const maxW = Math.max(360, workArea.width - margin * 2);
    const maxH = Math.max(260, workArea.height - margin * 2);
    const w = Math.min(520, maxW);
    const h = Math.min(380, maxH);
    const x = Math.round(workArea.x + workArea.width - w - margin);
    const y = Math.round(workArea.y + workArea.height - h - margin);
    mainWindow.setBounds({ x, y, width: w, height: h });
    miniWindowState.active = true;
    setAlwaysOnTopPin(wantTop);
    applySplitBounds();
    return { ok: true, active: true, alwaysOnTop: miniWindowState.alwaysOnTop };
  }

  miniWindowState.active = false;
  setAlwaysOnTopPin(opts.alwaysOnTop !== undefined ? Boolean(opts.alwaysOnTop) : false);
  mainWindow.setMinimumSize(960, 640);
  if (miniWindowState.prevBounds) {
    try {
      mainWindow.setBounds(miniWindowState.prevBounds);
    } catch {}
  }
  if (miniWindowState.prevMaximized) {
    try {
      mainWindow.maximize();
    } catch {}
  }
  miniWindowState.prevBounds = null;
  miniWindowState.prevMaximized = false;
  applySplitBounds();
  emitMiniWindowState();
  return { ok: true, active: false, alwaysOnTop: miniWindowState.alwaysOnTop };
}

/**
 * Zero-Detection Tab Layout Engine:
 *  - Active web tab sits visually on top at { x, y, width, height }.
 *  - Background web tabs NEVER call setVisible(false) and NEVER shrink/resize:
 *    they stay setVisible(true) at the exact full { width, height } underneath!
 *  - When an internal sepanj:// page or a React modal/popover is open, web views slide
 *    to off-screen x coordinates while keeping setVisible(true) and identical width/height
 *    so background pages NEVER detect visibilitychange, blur, resize, or RAF throttling!
 */
function applySplitBounds() {
  if (!mainWindow || mainWindow.isDestroyed()) return;

  const { x, y, width, height } = layoutState.bounds;
  if (width < 50 || height < 50) return;

  const offscreenX = -Math.max(6000, width + 500);
  const activeEntry = layoutState.activeTabId ? tabViews.get(layoutState.activeTabId) : null;
  const splitEntry =
    layoutState.splitTabId && layoutState.splitTabId !== layoutState.activeTabId
      ? tabViews.get(layoutState.splitTabId)
      : null;

  const activeIsLiveWeb = Boolean(activeEntry?.view && !activeEntry.sleeping);
  const splitIsLiveWeb = Boolean(splitEntry?.view && !splitEntry.sleeping);
  const hideAllForUi = Boolean(layoutState.overlayActive || (!activeIsLiveWeb && !splitIsLiveWeb));

  const primaryWidth =
    layoutState.splitTabId && splitEntry
      ? Math.max(240, Math.floor(width * layoutState.splitRatio) - 4)
      : width;
  const secondaryWidth = Math.max(240, width - primaryWidth - 8);

  // 1. Keep all background views alive & full-sized without setVisible(false)
  for (const [id, entry] of tabViews.entries()) {
    if (!entry.view || entry.sleeping || entry.view.webContents.isDestroyed()) continue;
    const isPrimary = id === layoutState.activeTabId;
    const isSecondary = Boolean(layoutState.splitTabId && id === layoutState.splitTabId);

    entry.view.setVisible(true);

    if (hideAllForUi) {
      entry.view.setBounds({ x: offscreenX, y: 0, width, height });
    } else if (!isPrimary && !isSecondary) {
      // Background tab: keep underneath the active web tab at identical dimensions if a full web tab covers it,
      // or off-screen at identical dimensions if only one half of split view is a web tab
      if (activeIsLiveWeb && (!layoutState.splitTabId || splitIsLiveWeb)) {
        entry.view.setBounds({ x, y, width, height });
      } else {
        entry.view.setBounds({ x: offscreenX, y: 0, width, height });
      }
    }
  }

  if (hideAllForUi) return;

  // 2. Position & raise visible active/split views to the top of the z-order
  // Note: Main React layout is RTL, so Primary tab is on the RIGHT and Split tab is on the LEFT!
  if (splitIsLiveWeb && splitEntry?.view) {
    if (layoutState.splitTabId) {
      splitEntry.view.setBounds({ x, y, width: secondaryWidth, height });
    } else {
      splitEntry.view.setBounds({ x, y, width, height });
    }
    try {
      mainWindow.contentView.addChildView(splitEntry.view);
    } catch {}
  }

  if (activeIsLiveWeb && activeEntry?.view) {
    if (layoutState.splitTabId) {
      activeEntry.view.setBounds({
        x: x + secondaryWidth + 8,
        y,
        width: primaryWidth,
        height,
      });
    } else {
      activeEntry.view.setBounds({ x, y, width, height });
    }
    try {
      mainWindow.contentView.addChildView(activeEntry.view);
    } catch {}
  }
}

function formatDisplayTitle(wc) {
  const rawTitle = wc.getTitle();
  const curUrl = wc.getURL();
  if (curUrl && curUrl.startsWith('file://')) {
    if (!rawTitle || rawTitle.startsWith('file://')) {
      try {
        const u = new URL(curUrl);
        const seg = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '');
        if (seg) return seg;
      } catch {}
    }
  }
  return rawTitle;
}

function emitTabUpdate(tabId, wc, extra = {}) {
  if (!mainWindow || mainWindow.isDestroyed() || !wc || wc.isDestroyed()) return;
  mainWindow.webContents.send('tabs:updated', {
    tabId,
    url: wc.getURL(),
    title: formatDisplayTitle(wc),
    canGoBack: wc.navigationHistory ? wc.navigationHistory.canGoBack() : wc.canGoBack(),
    canGoForward: wc.navigationHistory ? wc.navigationHistory.canGoForward() : wc.canGoForward(),
    ...extra,
  });
}

function attachContextMenu(wc) {
  wc.on('context-menu', (_event, params) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const isEn = browserLanguage === 'en';
    const menuTemplate = [];

    if (params.linkURL && !isDangerousProtocol(params.linkURL)) {
      menuTemplate.push({
        label: isEn ? 'Open link in new tab' : 'باز کردن لینک در تب جدید',
        click: () => {
          mainWindow?.webContents.send('tabs:external-open', params.linkURL);
        },
      });
      menuTemplate.push({ type: 'separator' });
    }

    if (params.isEditable) {
      menuTemplate.push(
        { label: isEn ? 'Cut' : 'برش (Cut)', role: 'cut' },
        { label: isEn ? 'Copy' : 'کپی (Copy)', role: 'copy' },
        { label: isEn ? 'Paste' : 'جای‌گذاری (Paste)', role: 'paste' },
        { label: isEn ? 'Select All' : 'انتخاب همه', role: 'selectAll' },
        { type: 'separator' }
      );
    } else if (params.selectionText) {
      const searchLabel = browserConfig.nationalInternetMode
        ? browserConfig.nationalSearchEngine === 'parsijoo'
          ? isEn
            ? 'Search with Parsijoo'
            : 'جستجو در پارسی‌جو'
          : browserConfig.nationalSearchEngine === 'gerdoo'
            ? isEn
              ? 'Search with Gerdoo'
              : 'جستجو در گردو'
            : browserConfig.nationalSearchEngine === 'local'
              ? isEn
                ? 'Search Offline (Sepanj)'
                : 'جستجوی آفلاین سپنج'
              : isEn
                ? 'Search with Zarebin'
                : 'جستجو در ذره‌بین'
        : isEn
          ? 'Search Google'
          : 'جستجو در گوگل';
      menuTemplate.push(
        { label: isEn ? 'Copy' : 'کپی (Copy)', role: 'copy' },
        {
          label: searchLabel,
          click: () => {
            const rawSel = params.selectionText.trim();
            const targetSearchUrl = browserConfig.nationalInternetMode
              ? getNationalSearchUrl(
                  rawSel,
                  browserConfig.nationalSearchEngine || 'zarebin',
                  Boolean(browserConfig.safeSearch)
                )
              : `https://www.google.com/search?q=${encodeURIComponent(rawSel)}`;
            mainWindow?.webContents.send('tabs:external-open', targetSearchUrl);
          },
        },
        { type: 'separator' }
      );
    }

    menuTemplate.push(
      {
        label: isEn ? 'Back' : 'بازگشت',
        enabled: wc.navigationHistory ? wc.navigationHistory.canGoBack() : wc.canGoBack(),
        click: () => wc.goBack(),
      },
      {
        label: isEn ? 'Forward' : 'صفحه بعد',
        enabled: wc.navigationHistory ? wc.navigationHistory.canGoForward() : wc.canGoForward(),
        click: () => wc.goForward(),
      },
      {
        label: isEn ? 'Reload' : 'بارگذاری مجدد',
        click: () => wc.reload(),
      },
      { type: 'separator' },
      {
        label: isEn ? 'Print Page... (Ctrl+P)' : 'چاپ صفحه... (Ctrl+P)',
        click: () => {
          mainWindow?.webContents.send('view:open-print-preview');
        },
      }
    );

    const menu = Menu.buildFromTemplate(menuTemplate);
    menu.popup({ window: mainWindow });
  });
}

function destroyTabViewOnly(tabId) {
  stopTabStutterTimer(tabId);
  const entry = tabViews.get(tabId);
  if (!entry) return;
  if (entry.view) {
    try {
      if (!entry.view.webContents.isDestroyed() && entry.view.webContents.debugger.isAttached()) {
        entry.view.webContents.debugger.detach();
      }
    } catch {}
    try {
      mainWindow?.contentView.removeChildView(entry.view);
    } catch {}
    try {
      if (!entry.view.webContents.isDestroyed()) {
        entry.view.webContents.close();
      }
    } catch {}
    entry.view = null;
  }
}

function createRealTabView(tabId, initialUrl, partition = '') {
  if (!mainWindow || mainWindow.isDestroyed()) return null;

  // Clean up any previous view for this tabId
  destroyTabViewOnly(tabId);

  const { partition: cleanPartition } = getSessionForPartition(partition);
  const view = new WebContentsView({
    webPreferences: {
      preload: path.join(__dirname, 'preload-guest.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      enableRemoteModule: false,
      webSecurity: true,
      plugins: true,
      backgroundThrottling: false,
      ...(cleanPartition ? { partition: cleanPartition } : {}),
    },
  });

  const wc = view.webContents;
  try {
    wc.setUserAgent(getActiveUserAgent());
  } catch {}

  // Enforce dangerous protocol guard and prevent remote http(s) sites from redirecting into file://
  wc.on('will-navigate', (event, targetUrl) => {
    if (isDangerousProtocol(targetUrl) || isRemoteFileAccessBlocked(targetUrl, wc.getURL())) {
      event.preventDefault();
    }
  });

  // Chrome-like popup & target="_blank" handling:
  // Allow real OAuth / login / payment popup windows (so Google Login works!),
  // and open normal _blank links in a managed tab.
  wc.setWindowOpenHandler(({ url, disposition, features, referrer }) => {
    if (
      isDangerousProtocol(url) ||
      isRemoteFileAccessBlocked(url, (referrer && referrer.url) || wc.getURL())
    ) {
      return { action: 'deny' };
    }
    const evalResult = evaluateNetworkRequest(
      url,
      browserConfig,
      'mainFrame',
      (referrer && referrer.url) || wc.getURL()
    );
    if (evalResult.action === 'block') {
      return { action: 'deny' };
    }

    const lowerUrl = String(url || '').toLowerCase();
    const isPopupFeatures =
      disposition === 'new-window' ||
      /width=|height=|popup/i.test(String(features || '')) ||
      lowerUrl.includes('accounts.google.com') ||
      lowerUrl.includes('oauth') ||
      lowerUrl.includes('login.microsoftonline.com');

    if (isPopupFeatures) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 540,
          height: 680,
          autoHideMenuBar: true,
          webPreferences: {
            contextIsolation: true,
            sandbox: true,
            nodeIntegration: false,
            backgroundThrottling: false,
          },
        },
      };
    }

    mainWindow?.webContents.send('tabs:external-open', evalResult.redirectURL || url);
    return { action: 'deny' };
  });

  // Sync live URL, title, loading & history back to React UI
  wc.on('did-start-loading', () => emitTabUpdate(tabId, wc, { loading: true }));
  wc.on('did-stop-loading', () => emitTabUpdate(tabId, wc, { loading: false }));
  wc.on('did-navigate', (_e, nextUrl) => {
    const entry = tabViews.get(tabId);
    if (entry) entry.url = nextUrl;
    emitTabUpdate(tabId, wc, { url: nextUrl });
  });
  wc.on('did-navigate-in-page', (_e, nextUrl, isMainFrame) => {
    if (!isMainFrame) return;
    const entry = tabViews.get(tabId);
    if (entry) entry.url = nextUrl;
    emitTabUpdate(tabId, wc, { url: nextUrl });
  });
  wc.on('page-title-updated', (_e, nextTitle) => {
    emitTabUpdate(tabId, wc, { title: nextTitle });
  });
  wc.on('render-process-gone', () => {
    emitTabUpdate(tabId, wc, { loading: false });
  });

  // Inject tab-switch stealth into every child iframe as well
  wc.on('did-frame-finish-load', (_e, isMainFrame) => {
    if (isMainFrame) return;
    try {
      const frames = wc.mainFrame?.framesInSubtree || [];
      for (const frame of frames) {
        if (frame !== wc.mainFrame) {
          frame.executeJavaScript(CHILD_FRAME_STEALTH_SCRIPT).catch(() => {});
        }
      }
    } catch {}
  });

  attachContextMenu(wc);
  attachBossKeyHandler(wc);

  if (!cleanPartition && chromeExtensions) {
    try {
      chromeExtensions.addTab(wc, mainWindow);
    } catch {}
  }

  mainWindow.contentView.addChildView(view);
  tabViews.set(tabId, {
    view,
    url: initialUrl,
    sleeping: false,
    muted: false,
    partition: cleanPartition,
  });

  const existingTools = tabToolsMap.get(tabId);
  if (existingTools && existingTools.networkStutter && existingTools.networkStutter !== 'off') {
    applyTabNetworkStutter(tabId, existingTools.networkStutter).catch(() => {});
  }

  wc.on('did-finish-load', () => {
    const tools = tabToolsMap.get(tabId);
    if (tools && !wc.isDestroyed()) {
      const { stutterTimer: _ignored, ...serializable } = tools;
      wc.send('guest:tab-tools-updated', serializable);
    }
  });

  if (isWebUrl(initialUrl)) {
    wc.loadURL(initialUrl).catch(() => {});
  }

  applySplitBounds();
  return view;
}

// ============================================================================
// 3. SESSION CONFIGURATION: CHROME-COMPATIBLE NETWORKING, PERMISSIONS, DOWNLOADS
// ============================================================================
function ensureConfiguredSession(targetSession, partitionName = '') {
  if (!targetSession || configuredSessions.has(targetSession)) return targetSession;
  configuredSessions.add(targetSession);
  const cleanPartition = normalizePartitionName(partitionName);
  activeSessionPartitions.add(cleanPartition);

  // Strip sepanj-browser/... and Electron/... from default Chromium User-Agent
  if (!cleanPartition) {
    cleanDefaultUserAgent = buildCleanChromeUserAgent(
      targetSession.getUserAgent() || app.userAgentFallback
    );
    app.userAgentFallback = getActiveUserAgent();
  }
  try {
    targetSession.setUserAgent(getActiveUserAgent());
  } catch {}

  // Optional network blocker / HTTPS-only / SafeSearch (ALL OFF by default for 100% Chrome compatibility!)
  targetSession.webRequest.onBeforeRequest((details, callback) => {
    const isPackagedInternalUi = details.url.startsWith(DIST_FILE_URL_PREFIX);
    if (
      isPackagedInternalUi ||
      details.url.startsWith('http://localhost:') ||
      details.url.startsWith('devtools://') ||
      details.url.startsWith('chrome-extension://')
    ) {
      callback({});
      return;
    }

    // Fast path: when optional privacy, data-saver & national filters are off, block dangerous protocols and remote-to-file access
    if (
      !browserConfig.adAndTrackerBlocking &&
      !browserConfig.httpsOnly &&
      !browserConfig.safeSearch &&
      !browserConfig.dataSaverEnabled &&
      !browserConfig.nationalInternetMode &&
      (!browserConfig.customBlockedDomains || browserConfig.customBlockedDomains.length === 0)
    ) {
      if (isDangerousProtocol(details.url) || isRemoteFileAccessBlocked(details.url, details.referrer)) {
        callback({ cancel: true });
        return;
      }
      callback({});
      return;
    }

    const decision = evaluateNetworkRequest(
      details.url,
      browserConfig,
      details.resourceType,
      details.referrer || ''
    );
    if (decision.action === 'block') {
      if (decision.reason === 'data-saver') {
        mainWindow?.webContents.send('privacy:data-saved', {
          url: details.url,
          rule: decision.rule,
          savedKb: decision.savedKb || 32,
        });
      } else {
        mainWindow?.webContents.send('privacy:blocked-hit', {
          url: details.url,
          rule: decision.rule,
          reason: decision.reason,
        });
      }
      callback({ cancel: true });
      return;
    }
    if (decision.action === 'redirect' && decision.redirectURL) {
      callback({ redirectURL: decision.redirectURL });
      return;
    }
    callback({});
  });

  // Always send clean Chrome User-Agent (without sepanj-browser/Electron), enforce Spoof & Save-Data headers
  targetSession.webRequest.onBeforeSendHeaders((details, callback) => {
    const headers = { ...(details.requestHeaders || {}) };
    const activeUa = getActiveUserAgent();

    for (const key of Object.keys(headers)) {
      if (key.toLowerCase() === 'user-agent') {
        delete headers[key];
      }
    }
    headers['User-Agent'] = activeUa;

    if (browserConfig.dataSaverEnabled) {
      headers['Save-Data'] = 'on';
    }

    if (browserConfig.spoof && browserConfig.spoof.id !== 'native' && browserConfig.spoof.userAgent) {
      if (browserConfig.spoof.chPlatform) {
        headers['Sec-CH-UA-Platform'] = `"${browserConfig.spoof.chPlatform}"`;
      }
      if (browserConfig.spoof.platformVersion) {
        headers['Sec-CH-UA-Platform-Version'] = `"${browserConfig.spoof.platformVersion}"`;
      }
      const chUa = buildSecChUaHeader(browserConfig.spoof.brands);
      if (chUa) {
        headers['Sec-CH-UA'] = chUa;
      }
      headers['Sec-CH-UA-Mobile'] = '?0';
    }
    callback({ requestHeaders: headers });
  });

  // Consistent Permission Check Handler so navigator.permissions.query() matches real permissions
  targetSession.setPermissionCheckHandler((webContents, permission, requestingOrigin) => {
    const origin = normalizeOriginKey(requestingOrigin || webContents?.getURL() || '');
    const saved = sitePermissions.get(origin) || {};

    if (permission === 'media' || permission === 'camera') {
      const cam = saved.camera && saved.camera !== 'ask' ? saved.camera : browserConfig.cameraMode;
      return cam !== 'deny';
    }
    if (permission === 'microphone' || permission === 'audioCapture') {
      const mic = saved.microphone && saved.microphone !== 'ask' ? saved.microphone : browserConfig.micMode;
      return mic !== 'deny';
    }
    if (saved[permission] === 'allow') return true;
    if (saved[permission] === 'deny') return false;
    return true;
  });

  // Universal Chrome-Style Permission Prompt Handler
  targetSession.setPermissionRequestHandler((webContents, permission, callback, details) => {
    const originUrl = details?.requestingUrl || webContents?.getURL() || '';
    const origin = normalizeOriginKey(originUrl);
    const saved = sitePermissions.get(origin) || {};

    if (permission === 'media') {
      const mediaTypes =
        Array.isArray(details?.mediaTypes) && details.mediaTypes.length > 0
          ? details.mediaTypes
          : ['video', 'audio'];
      const wantsVideo = mediaTypes.includes('video');
      const wantsAudio = mediaTypes.includes('audio');

      // Honor saved per-site decision immediately if user previously clicked "Remember"
      const hasSavedCam = !wantsVideo || (saved.camera && saved.camera !== 'ask');
      const hasSavedMic = !wantsAudio || (saved.microphone && saved.microphone !== 'ask');
      if (hasSavedCam && hasSavedMic) {
        const camMode = wantsVideo ? saved.camera : browserConfig.cameraMode;
        const micMode = wantsAudio ? saved.microphone : browserConfig.micMode;
        if (wantsVideo && camMode) browserConfig.cameraMode = camMode;
        if (wantsAudio && micMode) browserConfig.micMode = micMode;
        broadcastGuestConfig();
        const videoAllowed = !wantsVideo || camMode !== 'deny';
        const audioAllowed = !wantsAudio || micMode !== 'deny';
        callback(videoAllowed && audioAllowed);
        return;
      }

      if (!mainWindow || mainWindow.isDestroyed()) {
        const videoAllowed = !wantsVideo || browserConfig.cameraMode !== 'deny';
        const audioAllowed = !wantsAudio || browserConfig.micMode !== 'deny';
        callback(videoAllowed && audioAllowed);
        return;
      }

      const reqId = `perm-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      pendingPermissions.set(reqId, {
        tabId: findTabIdByWebContents(webContents),
        resolve: (decision = {}) => {
          const nextCam = decision.cameraMode || browserConfig.cameraMode;
          const nextMic = decision.micMode || browserConfig.micMode;
          if (decision.cameraMode) browserConfig.cameraMode = decision.cameraMode;
          if (decision.micMode) browserConfig.micMode = decision.micMode;
          if (decision.micIntensity) browserConfig.micIntensity = decision.micIntensity;
          broadcastGuestConfig();

          if (decision.remember) {
            const current = sitePermissions.get(origin) || {};
            if (wantsVideo && decision.cameraMode) current.camera = decision.cameraMode;
            if (wantsAudio && decision.micMode) current.microphone = decision.micMode;
            sitePermissions.set(origin, current);
          }

          const videoAllowed = !wantsVideo || nextCam !== 'deny';
          const audioAllowed = !wantsAudio || nextMic !== 'deny';
          callback(Boolean(decision.allowed !== false && videoAllowed && audioAllowed));
        },
      });

      mainWindow.webContents.send('permission:request', {
        requestId: reqId,
        origin,
        permission: 'media',
        mediaTypes,
      });
      return;
    }

    // Standard user-initiated fullscreen & clipboard write work seamlessly without annoying popups
    if (permission === 'fullscreen' || permission === 'clipboard-sanitized-write') {
      if (saved[permission] === 'deny') {
        callback(false);
        return;
      }
      callback(true);
      return;
    }

    if (saved[permission] === 'allow') {
      callback(true);
      return;
    }
    if (saved[permission] === 'deny') {
      callback(false);
      return;
    }

    if (!mainWindow || mainWindow.isDestroyed()) {
      callback(false);
      return;
    }

    const reqId = `perm-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    pendingPermissions.set(reqId, {
      tabId: findTabIdByWebContents(webContents),
      resolve: (decision = {}) => {
        const granted = Boolean(decision.allowed);
        if (decision.remember) {
          const current = sitePermissions.get(origin) || {};
          current[permission] = granted ? 'allow' : 'deny';
          sitePermissions.set(origin, current);
        }
        callback(granted);
      },
    });

    mainWindow.webContents.send('permission:request', {
      requestId: reqId,
      origin,
      permission,
      mediaTypes: [],
    });
  });

  // Chrome-style Screen Sharing (getDisplayMedia) prompt handler
  if (typeof targetSession.setDisplayMediaRequestHandler === 'function') {
    targetSession.setDisplayMediaRequestHandler((request, callback) => {
      const origin = normalizeOriginKey(request.frame?.url || request.securityOrigin || '');
      const saved = sitePermissions.get(origin) || {};

      const grantPrimaryScreen = async () => {
        try {
          const sources = await desktopCapturer.getSources({ types: ['screen', 'window'] });
          if (sources[0]) {
            callback({ video: sources[0] });
            return;
          }
        } catch {
          // ignore
        }
        callback({});
      };

      if (saved['display-capture'] === 'allow') {
        grantPrimaryScreen();
        return;
      }
      if (saved['display-capture'] === 'deny' || !mainWindow || mainWindow.isDestroyed()) {
        callback({});
        return;
      }

      const reqId = `perm-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      pendingPermissions.set(reqId, {
        tabId: findTabIdByWebContents(request.frame?.top?.webContents),
        resolve: (decision = {}) => {
          const granted = Boolean(decision.allowed);
          if (decision.remember) {
            const current = sitePermissions.get(origin) || {};
            current['display-capture'] = granted ? 'allow' : 'deny';
            sitePermissions.set(origin, current);
          }
          if (granted) {
            grantPrimaryScreen();
          } else {
            callback({});
          }
        },
      });

      mainWindow.webContents.send('permission:request', {
        requestId: reqId,
        origin,
        permission: 'display-capture',
        mediaTypes: [],
      });
    });
  }

  // Compact Download Manager (will-download)
  targetSession.on('will-download', (_event, item) => {
    const id = `dl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    activeDownloads.set(id, item);

    const emitState = (state) => {
      mainWindow?.webContents.send('downloads:updated', {
        id,
        filename: item.getFilename(),
        url: item.getURL(),
        totalBytes: item.getTotalBytes(),
        receivedBytes: item.getReceivedBytes(),
        state,
        paused: item.isPaused(),
      });
    };

    emitState('progressing');
    item.on('updated', (_e, state) => emitState(state));
    item.once('done', (_e, state) => {
      emitState(state);
      activeDownloads.delete(id);
    });
  });

  if (!cleanPartition) {
    // Initialize electron-chrome-extensions safely on defaultSession
    try {
      chromeExtensions = new ElectronChromeExtensions({
        session: targetSession,
        license: 'GPL-3.0',
      });
    } catch {
      chromeExtensions = null;
    }
  }

  // Periodically flush cookies & storage for persistent workspace sessions
  if (!sessionFlushTimerStarted) {
    sessionFlushTimerStarted = true;
    setInterval(() => {
      for (const part of activeSessionPartitions) {
        if (part && !part.startsWith('persist:')) continue;
        try {
          const ses = part ? session.fromPartition(part) : session.defaultSession;
          ses.cookies.flushStore().catch(() => {});
          ses.flushStorageData();
        } catch {}
      }
    }, 30000);
  }

  return targetSession;
}

function configureBrowserSession() {
  ensureConfiguredSession(session.defaultSession, '');
}

// ============================================================================
// 4B. PERSISTENT SETTINGS, PASSWORDS & EXTENSION POPUPS
// ============================================================================
let extensionPopupWindow = null;
let extensionPopupTargetId = null;
const extensionRegistry = new Map(); // id -> metadata + runtimeId + enabled

let persistentSettings = {
  disabledExtensions: [],
  hardwareAcceleration: true,
  language: 'fa',
  theme: 'light',
  nationalInternetMode: false,
  nationalSearchEngine: 'zarebin',
};

function getPersistentSettingsPath() {
  return path.join(app.getPath('userData'), 'sepanj-settings.json');
}

function getPasswordsFilePath() {
  return path.join(app.getPath('userData'), 'sepanj-passwords.json');
}

function loadPersistentSettings() {
  try {
    const file = getPersistentSettingsPath();
    if (!fs.existsSync(file)) return;
    const raw = JSON.parse(fs.readFileSync(file, 'utf-8'));
    if (raw && typeof raw === 'object') {
      const VALID_BROWSER_LANGUAGES = new Set([
        'fa',
        'en',
        'prs',
        'tg',
        'pl',
        'ru',
        'de',
        'az-IR',
        'ckb',
        'lrc',
        'bal',
        'glk',
      ]);
      const savedLang = VALID_BROWSER_LANGUAGES.has(raw.language) ? raw.language : 'fa';
      const savedTheme = raw.theme === 'dark' ? 'dark' : 'light';
      const validEngines = ['zarebin', 'parsijoo', 'gerdoo', 'local'];
      const savedEngine = validEngines.includes(raw.nationalSearchEngine)
        ? raw.nationalSearchEngine
        : 'zarebin';
      const savedNationalMode = raw.nationalInternetMode === true;
      persistentSettings = {
        disabledExtensions: Array.isArray(raw.disabledExtensions) ? raw.disabledExtensions : [],
        hardwareAcceleration: raw.hardwareAcceleration !== false,
        language: savedLang,
        theme: savedTheme,
        nationalInternetMode: savedNationalMode,
        nationalSearchEngine: savedEngine,
      };
      browserLanguage = savedLang;
      browserConfig.nationalInternetMode = savedNationalMode;
      browserConfig.nationalSearchEngine = savedEngine;
    }
  } catch {}
}

function savePersistentSettings() {
  try {
    const file = getPersistentSettingsPath();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(persistentSettings, null, 2), { encoding: 'utf-8', mode: 0o600 });
  } catch {}
}

function encryptSecret(plainText) {
  const str = String(plainText || '');
  try {
    if (safeStorage && typeof safeStorage.isEncryptionAvailable === 'function' && safeStorage.isEncryptionAvailable()) {
      return `enc:${safeStorage.encryptString(str).toString('base64')}`;
    }
  } catch {}
  return `b64:${Buffer.from(str, 'utf-8').toString('base64')}`;
}

function decryptSecret(stored) {
  const raw = String(stored || '');
  if (!raw) return '';
  try {
    if (raw.startsWith('enc:')) {
      if (safeStorage && typeof safeStorage.decryptString === 'function') {
        return safeStorage.decryptString(Buffer.from(raw.slice(4), 'base64'));
      }
      return '';
    }
    if (raw.startsWith('b64:')) {
      return Buffer.from(raw.slice(4), 'base64').toString('utf-8');
    }
  } catch {
    if (raw.startsWith('enc:') || raw.startsWith('b64:')) {
      return '';
    }
  }
  return raw;
}

function readPasswordStoreRaw() {
  try {
    const file = getPasswordsFilePath();
    if (!fs.existsSync(file)) return { items: [], neverSaveOrigins: [] };
    const parsed = JSON.parse(fs.readFileSync(file, 'utf-8'));
    return {
      items: Array.isArray(parsed?.items) ? parsed.items : [],
      neverSaveOrigins: Array.isArray(parsed?.neverSaveOrigins) ? parsed.neverSaveOrigins : [],
    };
  } catch {
    return { items: [], neverSaveOrigins: [] };
  }
}

function writePasswordStoreRaw(store) {
  try {
    const file = getPasswordsFilePath();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(store, null, 2), { encoding: 'utf-8', mode: 0o600 });
  } catch {}
}

function listDecryptedPasswords() {
  const raw = readPasswordStoreRaw();
  return {
    items: raw.items.map((item) => ({
      id: item.id,
      origin: item.origin,
      username: item.username,
      password: decryptSecret(item.passwordEnc ?? item.password ?? ''),
      updatedAt: item.updatedAt || Date.now(),
    })),
    neverSaveOrigins: raw.neverSaveOrigins,
  };
}

function getPasswordsForOrigin(originUrl) {
  const normalized = normalizeOriginKey(originUrl);
  const { items } = listDecryptedPasswords();
  return items
    .filter((it) => normalizeOriginKey(it.origin) === normalized)
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

function upsertSavedPassword({ origin, username, password }) {
  const cleanOrigin = normalizeOriginKey(origin);
  const cleanUser = String(username || '').trim();
  const cleanPass = String(password || '');
  if (!cleanOrigin || !cleanPass) return listDecryptedPasswords();

  const raw = readPasswordStoreRaw();
  const idx = raw.items.findIndex(
    (it) =>
      normalizeOriginKey(it.origin) === cleanOrigin &&
      String(it.username || '').trim().toLowerCase() === cleanUser.toLowerCase()
  );

  const now = Date.now();
  const entry = {
    id: idx >= 0 ? raw.items[idx].id : `pw-${now}-${Math.random().toString(36).slice(2, 7)}`,
    origin: cleanOrigin,
    username: cleanUser || 'حساب کاربری',
    passwordEnc: encryptSecret(cleanPass),
    updatedAt: now,
  };

  if (idx >= 0) {
    raw.items[idx] = entry;
  } else {
    raw.items.unshift(entry);
  }
  raw.neverSaveOrigins = raw.neverSaveOrigins.filter((o) => normalizeOriginKey(o) !== cleanOrigin);
  writePasswordStoreRaw(raw);
  return listDecryptedPasswords();
}

function serializeExtensionsList() {
  return Array.from(extensionRegistry.values()).map((ext) => ({
    id: ext.id,
    runtimeId: ext.runtimeId || '',
    name: ext.name,
    version: ext.version,
    description: ext.description,
    source: ext.source || 'webstore',
    enabled: Boolean(ext.enabled),
    permissions: Array.isArray(ext.permissions) ? ext.permissions : [],
    actionPopup: ext.actionPopup || '',
    optionsPage: ext.optionsPage || '',
    iconDataUrl: ext.iconDataUrl || '',
    storeUrl: ext.storeUrl || '',
    pinned: Boolean(ext.pinned),
    installed: Boolean(ext.installed),
  }));
}

function emitExtensionsUpdated() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('extensions:updated', serializeExtensionsList());
  }
}

async function loadExtensionDirIntoSession(extDir, storeId, source = 'webstore') {
  const meta = readExtensionMetadata(extDir, storeId);
  const disabled = persistentSettings.disabledExtensions.includes(meta.id);
  let runtimeId = '';
  if (!disabled) {
    const loaded = await session.defaultSession.loadExtension(meta.path, {
      allowFileAccess: true,
    });
    runtimeId = loaded.id;
  }

  const record = {
    ...meta,
    runtimeId,
    source,
    enabled: !disabled,
    pinned: false,
    storeUrl: '',
    installed: true,
  };
  extensionRegistry.set(meta.id, record);
  emitExtensionsUpdated();
  return record;
}

async function installWebStoreExtensionById(idOrUrl) {
  const id = extractChromeExtensionId(idOrUrl);
  if (!id) throw new Error('لینک یا شناسه ۳۲ کاراکتری افزونه کروم معتبر نیست.');
  const { crxBuffer } = await downloadCrxFromWebStore(id, '132.0.6834.83', (...args) =>
    net.fetch(...args)
  );
  const meta = await installCrxBuffer(crxBuffer, getExtensionsDir(), id);
  persistentSettings.disabledExtensions = persistentSettings.disabledExtensions.filter(
    (x) => x !== id
  );
  savePersistentSettings();
  return loadExtensionDirIntoSession(meta.path, id, 'webstore');
}

async function bootstrapExtensionsOnStartup() {
  const rootDir = getExtensionsDir();
  // Clean up any leftover default VeePN directory if it was previously auto-downloaded
  const legacyVeepnDir = path.join(rootDir, 'majdfhpaihoncoakbjgbdhglocklcgno');
  if (fs.existsSync(legacyVeepnDir)) {
    try {
      fs.rmSync(legacyVeepnDir, { recursive: true, force: true });
    } catch {}
  }

  try {
    const entries = fs.readdirSync(rootDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const candidate = path.join(rootDir, entry.name);
      if (!fs.existsSync(path.join(candidate, 'manifest.json'))) continue;
      try {
        await loadExtensionDirIntoSession(candidate, entry.name, 'webstore');
      } catch {}
    }
  } catch {}
}

function findExtensionRecord(idOrRuntimeId) {
  if (extensionRegistry.has(idOrRuntimeId)) return extensionRegistry.get(idOrRuntimeId);
  for (const ext of extensionRegistry.values()) {
    if (ext.runtimeId === idOrRuntimeId) return ext;
  }
  return null;
}

function resolveExtensionPopupPath(record) {
  if (!record) return '';
  if (record.actionPopup) return record.actionPopup;
  if (record.optionsPage) return record.optionsPage;
  if (record.path && fs.existsSync(record.path)) {
    const candidates = ['popup.html', 'popup/index.html', 'popup/popup.html', 'index.html'];
    for (const rel of candidates) {
      if (fs.existsSync(path.join(record.path, rel))) return rel;
    }
  }
  return '';
}

function normalizeExtensionPagePath(relPath) {
  const raw = String(relPath || '').replace(/\\/g, '/').trim();
  if (!raw || raw.includes('\0')) return '';
  const stripped = raw.replace(/^\/+/, '');
  const normalized = path.posix.normalize(stripped);
  if (!normalized || normalized === '.' || normalized.startsWith('..') || path.posix.isAbsolute(normalized)) {
    return '';
  }
  return normalized;
}

async function openExtensionPopupWindow(idOrRuntimeId) {
  let record = findExtensionRecord(idOrRuntimeId);

  // If VeePN or another Web Store extension wasn't downloaded yet (e.g. first launch offline), install now!
  if ((!record || !record.installed) && extractChromeExtensionId(idOrRuntimeId)) {
    if (browserConfig.nationalInternetMode) {
      return {
        ok: false,
        error:
          browserLanguage === 'en'
            ? 'Chrome Web Store is paused in National Internet Mode. Use Sepanj Web Store offline apps or .crx files.'
            : 'در شرایط نت ملی دسترسی به Chrome Web Store متوقف است؛ از سپنج وب استور آفلاین یا فایل .crx استفاده کنید.',
      };
    }
    try {
      record = await installWebStoreExtensionById(idOrRuntimeId);
    } catch (err) {
      return {
        ok: false,
        error:
          browserLanguage === 'en'
            ? `Failed to download extension from Chrome Web Store: ${err?.message || 'Check your internet connection.'}`
            : `خطا در دانلود افزونه از Chrome Web Store: ${err?.message || 'اتصال اینترنت را بررسی کنید.'}`,
      };
    }
  }

  if (!record) {
    return {
      ok: false,
      error: browserLanguage === 'en' ? 'Extension not found.' : 'افزونه مورد نظر یافت نشد.',
    };
  }

  // Ensure loaded in session
  if (!record.runtimeId && record.path && fs.existsSync(record.path)) {
    try {
      const nextRecord = await loadExtensionDirIntoSession(record.path, record.id, record.source);
      if (persistentSettings.disabledExtensions.includes(record.id)) {
        persistentSettings.disabledExtensions = persistentSettings.disabledExtensions.filter(
          (x) => x !== record.id
        );
        savePersistentSettings();
      }
      record = nextRecord;
    } catch (err) {
      return {
        ok: false,
        error:
          browserLanguage === 'en'
            ? `Unable to load extension: ${err?.message || ''}`
            : `امکان بارگذاری افزونه وجود ندارد: ${err?.message || ''}`,
      };
    }
  }

  const popupRel = resolveExtensionPopupPath(record);
  const safePopupRel = normalizeExtensionPagePath(popupRel);
  if (!safePopupRel || !record.runtimeId) {
    return {
      ok: false,
      error:
        browserLanguage === 'en'
          ? 'This extension does not have a popup page.'
          : 'این افزونه صفحه پاپ‌آپ اختصاصی ندارد.',
    };
  }

  const popupUrl = `chrome-extension://${record.runtimeId}/${safePopupRel}`;

  if (extensionPopupWindow && !extensionPopupWindow.isDestroyed()) {
    if (extensionPopupTargetId === record.id) {
      extensionPopupWindow.focus();
      return { ok: true, url: popupUrl };
    }
    try {
      extensionPopupWindow.close();
    } catch {}
  }

  const parentBounds =
    mainWindow && !mainWindow.isDestroyed() ? mainWindow.getBounds() : { x: 100, y: 100, width: 1280, height: 800 };
  const popupWidth = 400;
  const popupHeight = 610;
  const popupX = Math.max(20, parentBounds.x + 28);
  const popupY = Math.max(40, parentBounds.y + 84);

  extensionPopupTargetId = record.id;
  const popupTheme = normalizeWindowTheme(persistentSettings.theme);
  extensionPopupWindow = new BrowserWindow({
    width: popupWidth,
    height: popupHeight,
    minWidth: 340,
    minHeight: 440,
    x: popupX,
    y: popupY,
    parent: mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined,
    title: record.name || (browserLanguage === 'en' ? 'Chrome Extension' : 'افزونه کروم'),
    autoHideMenuBar: true,
    backgroundColor: THEME_WINDOW_COLORS[popupTheme].background,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webSecurity: true,
    },
  });
  try {
    extensionPopupWindow.setMenu(null);
    extensionPopupWindow.setMenuBarVisibility(false);
  } catch {}

  try {
    extensionPopupWindow.webContents.setUserAgent(getActiveUserAgent());
  } catch {}

  extensionPopupWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url && (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('chrome-extension://'))) {
      mainWindow?.webContents.send('tabs:external-open', url);
    }
    return { action: 'deny' };
  });

  extensionPopupWindow.on('closed', () => {
    extensionPopupWindow = null;
    extensionPopupTargetId = null;
  });

  await extensionPopupWindow.loadURL(popupUrl);
  return { ok: true, url: popupUrl };
}

// ============================================================================
// 5. MAIN WINDOW CREATION
// ============================================================================
function resolveAppIconPath() {
  const candidates =
    process.platform === 'win32'
      ? [
          path.join(__dirname, '../build/icon.ico'),
          path.join(__dirname, 'assets/icon.ico'),
          path.join(__dirname, '../build/icon.png'),
          path.join(__dirname, 'assets/icon.png'),
          path.join(__dirname, '../dist/icon.png'),
        ]
      : [
          path.join(__dirname, '../build/icon.png'),
          path.join(__dirname, 'assets/icon.png'),
          path.join(__dirname, '../dist/icon.png'),
          path.join(__dirname, '../build/icon.ico'),
          path.join(__dirname, 'assets/icon.ico'),
        ];
  return candidates.find((p) => fs.existsSync(p));
}

const THEME_WINDOW_COLORS = {
  light: {
    background: '#F5F6F8',
    symbol: '#334155',
  },
  dark: {
    background: '#111318',
    symbol: '#CBD5E1',
  },
};
const TITLE_BAR_OVERLAY_HEIGHT = 36;

function normalizeWindowTheme(theme) {
  return theme === 'dark' ? 'dark' : 'light';
}

function getTitleBarOverlayOptions(theme) {
  const palette = THEME_WINDOW_COLORS[normalizeWindowTheme(theme)];
  return {
    color: palette.background,
    symbolColor: palette.symbol,
    height: TITLE_BAR_OVERLAY_HEIGHT,
  };
}

function applyMainWindowTheme(theme) {
  const nextTheme = normalizeWindowTheme(theme);
  persistentSettings.theme = nextTheme;
  const palette = THEME_WINDOW_COLORS[nextTheme];
  if (!mainWindow || mainWindow.isDestroyed()) return nextTheme;
  try {
    mainWindow.setBackgroundColor(palette.background);
  } catch {}
  if (process.platform === 'win32' || process.platform === 'linux') {
    try {
      if (typeof mainWindow.setTitleBarOverlay === 'function') {
        mainWindow.setTitleBarOverlay(getTitleBarOverlayOptions(nextTheme));
      }
    } catch {}
  }
  return nextTheme;
}

async function createMainWindow() {
  const appIconPath = resolveAppIconPath();
  const initialTheme = normalizeWindowTheme(persistentSettings.theme);
  const initialPalette = THEME_WINDOW_COLORS[initialTheme];
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    title: browserLanguage === 'en' ? 'Sepanj Browser' : 'مرورگر سپنج — Sepanj Browser',
    ...(appIconPath ? { icon: appIconPath } : {}),
    backgroundColor: initialPalette.background,
    autoHideMenuBar: true,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'hidden',
    ...(process.platform === 'win32' || process.platform === 'linux'
      ? { titleBarOverlay: getTitleBarOverlayOptions(initialTheme) }
      : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload-ui.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      enableRemoteModule: false,
      backgroundThrottling: false,
    },
  });
  try {
    mainWindow.setMenu(null);
    mainWindow.setMenuBarVisibility(false);
  } catch {}

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (isDangerousProtocol(url)) {
      event.preventDefault();
      return;
    }
    const devUrl = process.env.ELECTRON_START_URL;
    const isAllowedDev = devUrl && String(url || '').startsWith(devUrl);
    const isAllowedDist = String(url || '').startsWith(DIST_FILE_URL_PREFIX);
    if (!isAllowedDev && !isAllowedDist) {
      event.preventDefault();
    }
  });

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  attachBossKeyHandler(mainWindow.webContents);

  mainWindow.on('resize', () => {
    applySplitBounds();
  });

  mainWindow.on('closed', () => {
    miniWindowState = {
      active: false,
      alwaysOnTop: false,
      prevBounds: null,
      prevMaximized: false,
    };
    if (extensionPopupWindow && !extensionPopupWindow.isDestroyed()) {
      try {
        extensionPopupWindow.close();
      } catch {}
    }
    extensionPopupWindow = null;
    mainWindow = null;
  });

  const devUrl = process.env.ELECTRON_START_URL;
  if (devUrl) {
    await mainWindow.loadURL(devUrl);
  } else {
    await mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

// ============================================================================
// 6. MAIN BROWSER IPC HANDLERS & ELECTRON NET.FETCH TRANSLATOR
// ============================================================================
const EN_TO_FA_FALLBACK = {
  hello: 'سلام',
  hi: 'سلام',
  welcome: 'خوش آمدید',
  browser: 'مرورگر',
  privacy: 'حریم خصوصی',
  security: 'امنیت',
  settings: 'تنظیمات',
  download: 'دانلود',
  upload: 'آپلود',
  bookmark: 'بوکمارک',
  history: 'تاریخچه',
  focus: 'تمرکز',
  search: 'جستجو',
  camera: 'دوربین',
  microphone: 'میکروفون',
  extension: 'افزونه',
  tab: 'تب',
  split: 'تقسیم صفحه',
  dark: 'تاریک',
  light: 'روشن',
  poetry: 'شعر',
  khayyam: 'خیام',
  translate: 'ترجمه',
  internet: 'اینترنت',
  network: 'شبکه',
  offline: 'آفلاین',
  online: 'آنلاین',
  book: 'کتاب',
  study: 'مطالعه',
  exam: 'امتحان',
  class: 'کلاس',
  slide: 'اسلاید',
  teacher: 'استاد',
  student: 'دانشجو',
  science: 'علم',
  physics: 'فیزیک',
  math: 'ریاضی',
  chemistry: 'شیمی',
  biology: 'زیست‌شناسی',
  computer: 'رایانه',
  software: 'نرم‌افزار',
  password: 'رمز عبور',
  save: 'ذخیره',
  open: 'باز کردن',
  close: 'بستن',
  file: 'فایل',
  pdf: 'فایل پی‌دی‌اف',
  video: 'ویدیو',
  audio: 'صدا',
  image: 'تصویر',
  help: 'راهنما',
  yes: 'بله',
  no: 'خیر',
  thank: 'ممنون',
  thanks: 'سپاسگزارم',
  good: 'خوب',
  morning: 'صبح',
  night: 'شب',
  iran: 'ایران',
  persian: 'فارسی',
  national: 'ملی',
};

const FA_TO_EN_FALLBACK = {
  'سلام': 'Hello',
  'خوش آمدید': 'Welcome',
  'مرورگر': 'Browser',
  'امنیت': 'Security',
  'حریم خصوصی': 'Privacy',
  'تنظیمات': 'Settings',
  'تمرکز': 'Focus',
  'جستجو': 'Search',
  'شعر': 'Poetry',
  'خیام': 'Khayyam',
  'دوربین': 'Camera',
  'میکروفون': 'Microphone',
  'دانلود': 'Download',
  'آپلود': 'Upload',
  'بوکمارک': 'Bookmark',
  'تاریخچه': 'History',
  'افزونه': 'Extension',
  'تاریک': 'Dark',
  'روشن': 'Light',
  'ترجمه': 'Translate',
  'اینترنت': 'Internet',
  'نت ملی': 'National Internet',
  'شبکه': 'Network',
  'آفلاین': 'Offline',
  'آنلاین': 'Online',
  'کتاب': 'Book',
  'مطالعه': 'Study',
  'امتحان': 'Exam',
  'کلاس': 'Class',
  'اسلاید': 'Slide',
  'استاد': 'Teacher',
  'دانشجو': 'Student',
  'دانشگاه': 'University',
  'ریاضی': 'Mathematics',
  'فیزیک': 'Physics',
  'شیمی': 'Chemistry',
  'زیست': 'Biology',
  'رمز عبور': 'Password',
  'ذخیره': 'Save',
  'باز کردن': 'Open',
  'بستن': 'Close',
  'فایل': 'File',
  'ویدیو': 'Video',
  'تصویر': 'Image',
  'راهنما': 'Help',
  'ایران': 'Iran',
  'فارسی': 'Persian',
};

async function fetchWithNetTimeout(url, timeoutMs = 6500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await net.fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': getActiveUserAgent(),
      },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function translateTextViaElectronNet(rawText, targetLang, requestedSourceLang) {
  const clean = String(rawText || '').trim().slice(0, 1000);
  if (!clean) {
    return { translated: '', sourceLang: 'en', targetLang: targetLang || 'fa', provider: 'local' };
  }

  const isFaOrArScript = /[\u0600-\u06FF]/.test(clean);
  const resolvedTarget =
    targetLang === 'fa' || targetLang === 'en' ? targetLang : isFaOrArScript ? 'en' : 'fa';
  const sourceLang =
    requestedSourceLang === 'ar' || requestedSourceLang === 'fa' || requestedSourceLang === 'en'
      ? requestedSourceLang
      : isFaOrArScript
        ? 'fa'
        : 'en';

  if (sourceLang === resolvedTarget) {
    return { translated: clean, sourceLang, targetLang: resolvedTarget, provider: 'local' };
  }

  const nationalActive = Boolean(browserConfig.nationalInternetMode);
  const online = !nationalActive && (typeof net.isOnline === 'function' ? net.isOnline() : true);
  if (online) {
    // 1. Primary: Google Translate lightweight endpoint via Electron net.fetch (CORS-free)
    try {
      const gUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
        sourceLang
      )}&tl=${encodeURIComponent(resolvedTarget)}&dt=t&q=${encodeURIComponent(clean)}`;
      const res = await fetchWithNetTimeout(gUrl, 6000);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && Array.isArray(data[0])) {
          const joined = data[0]
            .map((part) => (Array.isArray(part) && typeof part[0] === 'string' ? part[0] : ''))
            .join('')
            .trim();
          if (joined) {
            return {
              translated: joined,
              sourceLang,
              targetLang: resolvedTarget,
              provider: 'google',
            };
          }
        }
      }
    } catch {
      // Fall through to MyMemory
    }

    // 2. Secondary: MyMemory API via Electron net.fetch (CORS-free)
    try {
      const pair = `${sourceLang}|${resolvedTarget}`;
      const mmUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
        clean
      )}&langpair=${encodeURIComponent(pair)}`;
      const res = await fetchWithNetTimeout(mmUrl, 6000);
      if (res.ok) {
        const data = await res.json();
        const out = data?.responseData?.translatedText?.trim();
        if (out && out.toLowerCase() !== clean.toLowerCase()) {
          return {
            translated: out,
            sourceLang,
            targetLang: resolvedTarget,
            provider: 'mymemory',
          };
        }
      }
    } catch {
      // Fall through to offline dictionary
    }
  }

  // 3. Offline fallback dictionary (also exclusive path when National Internet Mode is active)
  const providerTag = nationalActive ? 'offline-national' : 'offline';
  const activeDict = resolvedTarget === 'fa' ? EN_TO_FA_FALLBACK : FA_TO_EN_FALLBACK;
  const exactHit = activeDict[clean.toLowerCase()] || activeDict[clean];
  if (exactHit) {
    return { translated: exactHit, sourceLang, targetLang: resolvedTarget, provider: providerTag };
  }

  const words = clean.split(/\s+/);
  const mappedWords = words.map((w) => {
    const bare = w.replace(/[.,!?؛،]/g, '').toLowerCase();
    return activeDict[bare] || activeDict[w] || null;
  });
  if (mappedWords.some(Boolean)) {
    return {
      translated: words.map((w, idx) => mappedWords[idx] || w).join(' '),
      sourceLang,
      targetLang: resolvedTarget,
      provider: providerTag,
    };
  }

  return {
    translated: nationalActive
      ? resolvedTarget === 'fa'
        ? `در حالت نت ملی، مترجم بدون اتصال به سرورهای خارجی و فقط با واژه‌نامه آفلاین داخلی کار می‌کند؛ معادل «${clean}» در واژه‌نامه آفلاین نبود.`
        : `National Internet Mode blocks external translation servers; offline dictionary has no entry for "${clean}".`
      : resolvedTarget === 'fa'
        ? `ترجمه آفلاین برای «${clean}» در دسترس نیست (اتصال اینترنت را بررسی کنید).`
        : `Offline translation for "${clean}" unavailable without internet access.`,
    sourceLang,
    targetLang: resolvedTarget,
    provider: providerTag,
  };
}

function isMainUiSender(event) {
  return Boolean(
    mainWindow && !mainWindow.isDestroyed() && event && event.sender === mainWindow.webContents
  );
}

function registerIpcHandlers() {

  const getSenderHttpOrigin = (event) => {
    const raw =
      (event && event.senderFrame && event.senderFrame.url) ||
      (event && event.sender && typeof event.sender.getURL === 'function' ? event.sender.getURL() : '');
    try {
      const parsed = new URL(String(raw || ''));
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.origin;
      }
    } catch {}
    return '';
  };

  ipcMain.on('guest:get-initial-config', (event) => {
    const tabId = findTabIdByWebContents(event.sender);
    const tools = tabId ? tabToolsMap.get(tabId) : null;
    const { stutterTimer: _ignored, ...serializableTools } = tools || getDefaultTabTools();
    event.returnValue = {
      spoof: browserConfig.spoof,
      cameraMode: browserConfig.cameraMode,
      micMode: browserConfig.micMode,
      micIntensity: browserConfig.micIntensity,
      forceDark: browserConfig.forceDark,
      dataSaverEnabled: Boolean(browserConfig.dataSaverEnabled),
      dataSaverBlockMediaAutoplay: browserConfig.dataSaverBlockMediaAutoplay !== false,
      tabTools: serializableTools,
    };
  });

  ipcMain.on('guest:text-selected', (_event, text) => {
    if (typeof text !== 'string' || text.length > 400) return;
    mainWindow?.webContents.send('guest:text-selected', text);
  });

  ipcMain.on('guest:zapper-exited', (event) => {
    const tabId = findTabIdByWebContents(event.sender);
    if (tabId) {
      const cur = tabToolsMap.get(tabId);
      if (cur) cur.zapperActive = false;
      mainWindow?.webContents.send('tab-tools:zapper-exited', { tabId });
    }
  });

  ipcMain.on('guest:replay-audio', (event, payload) => {
    if (!payload || typeof payload.b64 !== 'string' || payload.b64.length > 65536) return;
    const tabId = findTabIdByWebContents(event.sender);
    if (tabId && mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('replay:audio-chunk', {
        tabId,
        b64: payload.b64,
        sampleRate: Number(payload.sampleRate) || 24000,
      });
    }
  });

  // Ganjoor Khayyam API via Main Process & Electron net.fetch (or built-in offline archive in National Internet Mode)
  ipcMain.handle('ganjoor:random-rubai', (event) => {
    if (!isMainUiSender(event)) return null;
    return getRandomKhayyamRubai({
      nationalMode: Boolean(browserConfig.nationalInternetMode),
      fetchImpl: (...args) => net.fetch(...args),
      isOnline: typeof net.isOnline === 'function' ? () => net.isOnline() : undefined,
    });
  });

  // Quick Translate API via Main Process & Electron net.fetch (bypasses CORS)
  ipcMain.handle('translate:text', (event, payload = {}) => {
    if (!isMainUiSender(event)) return null;
    return translateTextViaElectronNet(payload?.text, payload?.targetLang, payload?.sourceLang);
  });

  // Tabs & Navigation (keyed by exact React tabId + workspace partition!)
  ipcMain.handle('tabs:ensure', (event, { tabId, url, partition } = {}) => {
    if (!isMainUiSender(event) || !tabId) return { ok: false };
    if (!isWebUrl(url)) {
      destroyTabViewOnly(tabId);
      tabViews.delete(tabId);
      applySplitBounds();
      return { ok: true, isWeb: false };
    }

    const cleanPartition = normalizePartitionName(partition);
    const existing = tabViews.get(tabId);
    if (
      existing &&
      existing.view &&
      !existing.sleeping &&
      !existing.view.webContents.isDestroyed() &&
      (existing.partition || '') === cleanPartition
    ) {
      if (existing.url !== url && existing.view.webContents.getURL() !== url) {
        existing.url = url;
        existing.view.webContents.loadURL(url).catch(() => {});
      }
      applySplitBounds();
      return { ok: true, isWeb: true };
    }

    createRealTabView(tabId, url, cleanPartition);
    return { ok: true, isWeb: true };
  });

  ipcMain.handle('tabs:create', (event, payload) => {
    if (!isMainUiSender(event)) return { ok: false };
    const url = typeof payload === 'string' ? payload : payload?.url;
    const partition = typeof payload === 'object' && payload ? payload.partition : '';
    const id = `tab-${Date.now()}`;
    if (isWebUrl(url)) {
      createRealTabView(id, url, partition);
    }
    layoutState.activeTabId = id;
    applySplitBounds();
    return { id };
  });

  ipcMain.handle('tabs:close', (event, tabId) => {
    if (!isMainUiSender(event)) return { ok: false };
    destroyTabViewOnly(tabId);
    tabViews.delete(tabId);
    tabToolsMap.delete(tabId);
    for (const [reqId, pending] of pendingPermissions.entries()) {
      if (pending?.tabId === tabId) {
        try { pending.resolve({ allowed: false }); } catch {}
        pendingPermissions.delete(reqId);
      }
    }
    if (layoutState.activeTabId === tabId) layoutState.activeTabId = null;
    if (layoutState.splitTabId === tabId) layoutState.splitTabId = null;
    applySplitBounds();
    return { ok: true };
  });

  ipcMain.handle('tabs:select', (event, tabId) => {
    if (!isMainUiSender(event)) return { ok: false };
    if (layoutState.splitTabId && layoutState.splitTabId === tabId) {
      layoutState.splitTabId = layoutState.activeTabId;
    }
    layoutState.activeTabId = tabId;
    if (layoutState.splitTabId === layoutState.activeTabId) {
      layoutState.splitTabId = null;
    }
    applySplitBounds();
    return { ok: true };
  });

  ipcMain.handle('tabs:navigate', (event, { tabId, url, partition } = {}) => {
    if (!isMainUiSender(event) || !tabId || isDangerousProtocol(url)) return { ok: false };
    if (!isWebUrl(url)) {
      destroyTabViewOnly(tabId);
      tabViews.delete(tabId);
      applySplitBounds();
      return { ok: true };
    }

    const cleanPartition = normalizePartitionName(partition);
    const entry = tabViews.get(tabId);
    if (
      !entry ||
      !entry.view ||
      entry.sleeping ||
      entry.view.webContents.isDestroyed() ||
      (entry.partition || '') !== cleanPartition
    ) {
      createRealTabView(tabId, url, cleanPartition);
      return { ok: true };
    }

    entry.url = url;
    entry.view.webContents.loadURL(url).catch(() => {});
    applySplitBounds();
    return { ok: true };
  });

  ipcMain.handle('dialog:open-local-file', async (event) => {
    if (!isMainUiSender(event) || !mainWindow || mainWindow.isDestroyed()) {
      return { ok: false, fileUrls: [] };
    }
    if (isOpenFileDialogOpen) {
      return { ok: false, busy: true, fileUrls: [] };
    }
    isOpenFileDialogOpen = true;
    try {
      const result = await dialog.showOpenDialog(mainWindow, buildOpenLocalFileDialogOptions());
      if (result.canceled || !Array.isArray(result.filePaths) || result.filePaths.length === 0) {
        return { ok: false, canceled: true, fileUrls: [] };
      }
      const fileUrls = result.filePaths.map((fp) => pathToFileURL(fp).href);
      return { ok: true, fileUrls };
    } catch {
      return { ok: false, fileUrls: [] };
    } finally {
      isOpenFileDialogOpen = false;
    }
  });

  // PDF Studio: Local Read, Remote Fetch (session & National Mode aware), Direct Save & Save As
  const MAX_PDF_STUDIO_BYTES = 150 * 1024 * 1024;
  ipcMain.handle('pdf:read-file', async (event, fileUrl) => {
    if (!isMainUiSender(event) || typeof fileUrl !== 'string') {
      return { ok: false, error: 'Unauthorized or invalid file URL' };
    }
    try {
      const parsed = new URL(fileUrl);
      if (parsed.protocol !== 'file:') {
        return { ok: false, error: 'Only local file:// URLs are supported' };
      }
      const filePath = fileURLToPath(parsed);
      if (!fs.existsSync(filePath)) {
        return { ok: false, error: browserLanguage === 'en' ? 'PDF file not found.' : 'فایل PDF در سیستم یافت نشد.' };
      }
      const stat = fs.statSync(filePath);
      if (!stat.isFile()) {
        return { ok: false, error: 'Target is not a file' };
      }
      if (stat.size > MAX_PDF_STUDIO_BYTES) {
        return { ok: false, error: browserLanguage === 'en' ? 'PDF exceeds 150 MB limit.' : 'حجم فایل PDF بیش از ۱۵۰ مگابایت است.' };
      }
      const buf = fs.readFileSync(filePath);
      const hasPdfMagic = buf.subarray(0, 8).toString('ascii').includes('%PDF-');
      if (!hasPdfMagic && !/\.pdf$/i.test(filePath)) {
        return { ok: false, notPdf: true, error: 'Not a valid PDF file' };
      }
      return {
        ok: true,
        bytes: Uint8Array.from(buf),
        filePath,
        filename: path.basename(filePath),
      };
    } catch (err) {
      return { ok: false, error: err?.message || 'Failed to read PDF file' };
    }
  });

  ipcMain.handle('pdf:fetch-url', async (event, { url: rawUrl, partition } = {}) => {
    if (!isMainUiSender(event) || typeof rawUrl !== 'string') {
      return { ok: false, error: 'Unauthorized request' };
    }
    const trimmed = rawUrl.trim();
    if (!trimmed || isDangerousProtocol(trimmed) || trimmed.startsWith('file:')) {
      return { ok: false, error: 'Blocked or unsupported PDF URL' };
    }
    try {
      const parsedUrl = new URL(trimmed);
      if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
        return { ok: false, error: 'Only HTTP/HTTPS PDF URLs are supported' };
      }
    } catch {
      return { ok: false, error: 'Invalid PDF URL' };
    }
    const evalRes = evaluateNetworkRequest(trimmed, browserConfig, 'mainFrame', '');
    if (evalRes.action === 'block') {
      return {
        ok: false,
        blocked: true,
        error:
          browserLanguage === 'en'
            ? `Blocked by browser shield (${evalRes.rule || evalRes.reason || 'policy'})`
            : `مسدود شده توسط سپر مرورگر (${evalRes.rule || evalRes.reason || 'سیاست امنیتی'})`,
      };
    }
    const targetUrl = evalRes.action === 'redirect' && evalRes.redirectURL ? evalRes.redirectURL : trimmed;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    try {
      const { ses } = getSessionForPartition(partition);
      const fetchFn = typeof ses?.fetch === 'function' ? (...a) => ses.fetch(...a) : (...a) => net.fetch(...a);
      const res = await fetchFn(targetUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent': getActiveUserAgent(),
          Accept: 'application/pdf,*/*;q=0.8',
        },
      });
      if (!res.ok) {
        return { ok: false, status: res.status, error: `HTTP ${res.status}` };
      }
      const declaredLength = Number(res.headers.get('content-length') || '0');
      if (Number.isFinite(declaredLength) && declaredLength > MAX_PDF_STUDIO_BYTES) {
        return { ok: false, error: browserLanguage === 'en' ? 'PDF exceeds 150 MB limit.' : 'حجم فایل PDF بیش از ۱۵۰ مگابایت است.' };
      }
      const ctype = String(res.headers.get('content-type') || '').toLowerCase();
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > MAX_PDF_STUDIO_BYTES) {
        return { ok: false, error: browserLanguage === 'en' ? 'PDF exceeds 150 MB limit.' : 'حجم فایل PDF بیش از ۱۵۰ مگابایت است.' };
      }
      const hasPdfMagic = buf.subarray(0, 16).toString('ascii').includes('%PDF-');
      if (!hasPdfMagic && !ctype.includes('application/pdf')) {
        return { ok: false, notPdf: true, contentType: ctype, error: 'URL did not return PDF bytes' };
      }
      let filename = 'document.pdf';
      try {
        const u = new URL(res.url || targetUrl);
        const seg = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '');
        if (seg) filename = seg.endsWith('.pdf') ? seg : `${seg}.pdf`;
      } catch {}
      return {
        ok: true,
        bytes: Uint8Array.from(buf),
        filename,
      };
    } catch (err) {
      return { ok: false, error: err?.message || 'Failed to fetch PDF URL' };
    } finally {
      clearTimeout(timer);
    }
  });

  const toValidatedPdfBuffer = (rawBytes) => {
    if (!rawBytes) return null;
    if (ArrayBuffer.isView(rawBytes)) {
      if (rawBytes.byteLength > MAX_PDF_STUDIO_BYTES) return 'too_large';
      return Buffer.from(rawBytes.buffer, rawBytes.byteOffset, rawBytes.byteLength);
    }
    if (rawBytes instanceof ArrayBuffer) {
      if (rawBytes.byteLength > MAX_PDF_STUDIO_BYTES) return 'too_large';
      return Buffer.from(rawBytes);
    }
    return null;
  };

  ipcMain.handle('pdf:save-file', async (event, { fileUrl, bytes } = {}) => {
    if (!isMainUiSender(event) || typeof fileUrl !== 'string' || !bytes) {
      return { ok: false, error: 'Invalid save request' };
    }
    try {
      const parsed = new URL(fileUrl);
      if (parsed.protocol !== 'file:') {
        return { ok: false, error: 'Only local file:// URLs can be saved in place' };
      }
      const filePath = fileURLToPath(parsed);
      if (!/\.pdf$/i.test(filePath)) {
        return { ok: false, error: 'Target must have .pdf extension' };
      }
      const buf = toValidatedPdfBuffer(bytes);
      if (buf === 'too_large') {
        return { ok: false, error: browserLanguage === 'en' ? 'PDF exceeds 150 MB limit.' : 'حجم فایل PDF بیش از ۱۵۰ مگابایت است.' };
      }
      if (!buf) {
        return { ok: false, error: 'Invalid PDF byte payload' };
      }
      fs.writeFileSync(filePath, buf);
      return { ok: true, filePath, fileSizeBytes: buf.length };
    } catch (err) {
      return { ok: false, error: err?.message || 'Failed to write PDF file' };
    }
  });

  ipcMain.handle('pdf:save-as', async (event, { suggestedName, bytes } = {}) => {
    if (!isMainUiSender(event) || !mainWindow || mainWindow.isDestroyed() || !bytes) {
      return { ok: false, error: 'Invalid save request' };
    }
    try {
      const buf = toValidatedPdfBuffer(bytes);
      if (buf === 'too_large') {
        return { ok: false, error: browserLanguage === 'en' ? 'PDF exceeds 150 MB limit.' : 'حجم فایل PDF بیش از ۱۵۰ مگابایت است.' };
      }
      if (!buf) {
        return { ok: false, error: 'Invalid PDF byte payload' };
      }
      const cleanName = String(suggestedName || 'annotated-document.pdf')
        .replace(/[\\/:*?"<>|]/g, '_')
        .slice(0, 80);
      const finalName = /\.pdf$/i.test(cleanName) ? cleanName : `${cleanName}.pdf`;
      const saveRes = await dialog.showSaveDialog(mainWindow, {
        title: browserLanguage === 'en' ? 'Save Annotated PDF' : 'ذخیره فایل PDF حاشیه‌نویسی‌شده',
        defaultPath: finalName,
        filters: [{ name: 'PDF Document', extensions: ['pdf'] }],
      });
      if (saveRes.canceled || !saveRes.filePath) {
        return { ok: false, canceled: true };
      }
      fs.writeFileSync(saveRes.filePath, buf);
      return { ok: true, filePath: saveRes.filePath, fileSizeBytes: buf.length };
    } catch (err) {
      return { ok: false, error: err?.message || 'Failed to save PDF' };
    }
  });

  ipcMain.handle('tabs:reload', (event, tabId) => {
    if (!isMainUiSender(event)) return { ok: false };
    const wc = tabViews.get(tabId)?.view?.webContents;
    if (wc && !wc.isDestroyed()) {
      wc.reload();
      return { ok: true };
    }
    return { ok: false };
  });

  ipcMain.handle('tabs:back', (event, tabId) => {
    if (!isMainUiSender(event)) return { ok: false };
    const wc = tabViews.get(tabId)?.view?.webContents;
    if (wc && !wc.isDestroyed() && (wc.navigationHistory ? wc.navigationHistory.canGoBack() : wc.canGoBack())) {
      wc.goBack();
      return { ok: true };
    }
    return { ok: false };
  });

  ipcMain.handle('tabs:forward', (event, tabId) => {
    if (!isMainUiSender(event)) return { ok: false };
    const wc = tabViews.get(tabId)?.view?.webContents;
    if (wc && !wc.isDestroyed() && (wc.navigationHistory ? wc.navigationHistory.canGoForward() : wc.canGoForward())) {
      wc.goForward();
      return { ok: true };
    }
    return { ok: false };
  });

  ipcMain.handle('tabs:mute', (event, { tabId, muted }) => {
    if (!isMainUiSender(event)) return { ok: false };
    const entry = tabViews.get(tabId);
    if (entry?.view && !entry.view.webContents.isDestroyed()) {
      entry.muted = Boolean(muted);
      entry.view.webContents.setAudioMuted(entry.muted);
    }
    return { ok: true };
  });

  ipcMain.handle('tabs:sleep', (event, tabId) => {
    if (!isMainUiSender(event)) return { ok: false };
    const entry = tabViews.get(tabId);
    if (entry && entry.view && !entry.sleeping) {
      if (!entry.view.webContents || !entry.view.webContents.isDestroyed()) {
        destroyTabViewOnly(tabId);
      } else {
        entry.view = null;
      }
      entry.sleeping = true;
    }
    applySplitBounds();
    return { ok: true };
  });

  ipcMain.handle('tabs:wake', (event, tabId) => {
    if (!isMainUiSender(event)) return { ok: false };
    const entry = tabViews.get(tabId);
    if (entry && entry.sleeping && isWebUrl(entry.url)) {
      const wasMuted = Boolean(entry.muted);
      const nextView = createRealTabView(tabId, entry.url, entry.partition || '');
      const createdEntry = tabViews.get(tabId);
      if (createdEntry) {
        createdEntry.muted = wasMuted;
      }
      if (wasMuted && nextView?.webContents && !nextView.webContents.isDestroyed()) {
        try {
          nextView.webContents.setAudioMuted(true);
        } catch {}
      }
    }
    return { ok: true };
  });

  ipcMain.handle('tabs:capture-preview', async (event, tabId) => {
    if (!isMainUiSender(event)) return null;
    const entry = tabViews.get(tabId);
    if (!entry?.view || entry.sleeping || entry.view.webContents.isDestroyed()) return null;
    try {
      const image = await entry.view.webContents.capturePage();
      return image.resize({ width: 320 }).toDataURL();
    } catch {
      return null;
    }
  });

  // Split View, Bounds & Modal Overlay Occlusion
  ipcMain.handle('layout:split', (event, { primaryId, secondaryId, ratio }) => {
    if (!isMainUiSender(event)) return { ok: false };
    layoutState.activeTabId = primaryId;
    layoutState.splitTabId = secondaryId || null;
    layoutState.splitRatio = typeof ratio === 'number' ? ratio : 0.5;
    applySplitBounds();
    return { ok: true };
  });

  ipcMain.handle('layout:bounds', (event, bounds) => {
    if (!isMainUiSender(event)) return { ok: false };
    if (bounds && bounds.width > 0 && bounds.height > 0) {
      layoutState.bounds = {
        x: Math.round(bounds.x),
        y: Math.round(bounds.y),
        width: Math.round(bounds.width),
        height: Math.round(bounds.height),
      };
      applySplitBounds();
    }
    return { ok: true };
  });

  ipcMain.handle('layout:overlay', (event, active) => {
    if (!isMainUiSender(event)) return { ok: false };
    layoutState.overlayActive = Boolean(active);
    applySplitBounds();
    return { ok: true };
  });

  // Privacy, Data Saver, National Internet Mode, Spoofing & Force Dark
  ipcMain.handle('privacy:update', (event, config) => {
    if (!isMainUiSender(event) || !config || typeof config !== 'object' || Array.isArray(config)) {
      return { ok: false };
    }
    browserConfig = { ...browserConfig, ...config };
    const nextNational = Boolean(browserConfig.nationalInternetMode);
    const validEngines = ['zarebin', 'parsijoo', 'gerdoo', 'local'];
    const nextEngine = validEngines.includes(browserConfig.nationalSearchEngine)
      ? browserConfig.nationalSearchEngine
      : 'zarebin';
    browserConfig.nationalInternetMode = nextNational;
    browserConfig.nationalSearchEngine = nextEngine;
    if (
      persistentSettings.nationalInternetMode !== nextNational ||
      persistentSettings.nationalSearchEngine !== nextEngine
    ) {
      persistentSettings.nationalInternetMode = nextNational;
      persistentSettings.nationalSearchEngine = nextEngine;
      savePersistentSettings();
    }
    broadcastGuestConfig();
    return { ok: true };
  });

  ipcMain.handle('spoof:update', (event, profile) => {
    if (!isMainUiSender(event)) return { ok: false };
    browserConfig.spoof = profile || { id: 'native', userAgent: '' };
    applyUserAgentToAllViews();
    broadcastGuestConfig();
    return { ok: true, userAgent: getActiveUserAgent() };
  });

  ipcMain.handle('view:force-dark', (event, enabled) => {
    if (!isMainUiSender(event)) return { ok: false };
    browserConfig.forceDark = Boolean(enabled);
    broadcastGuestConfig();
    return { ok: true };
  });

  ipcMain.handle('privacy:clear-data', async (event, options = {}) => {
    if (!isMainUiSender(event)) return { ok: false };
    const targetPartitions =
      typeof options.partition === 'string' && !options.allPartitions
        ? [normalizePartitionName(options.partition)]
        : Array.from(activeSessionPartitions);
    for (const part of targetPartitions) {
      try {
        const ses = part ? session.fromPartition(part) : session.defaultSession;
        if (options.cache !== false) await ses.clearCache().catch(() => {});
        if (options.cookies !== false) {
          await ses.clearStorageData({ storages: ['cookies', 'localstorage'] }).catch(() => {});
        }
      } catch {}
    }
    return { ok: true };
  });

  ipcMain.handle('workspace:clear-partition', async (event, partition) => {
    if (!isMainUiSender(event)) return { ok: false };
    const clean = normalizePartitionName(partition);
    if (!clean) return { ok: false };
    try {
      const ses = session.fromPartition(clean);
      await ses.clearCache().catch(() => {});
      await ses
        .clearStorageData({
          storages: ['cookies', 'localstorage', 'indexdb', 'serviceworkers', 'cachestorage'],
        })
        .catch(() => {});
      return { ok: true };
    } catch {
      return { ok: false };
    }
  });

  // Live Camera & Microphone policy sync (applies immediately even mid-call!)
  ipcMain.handle('media:update', (event, { cameraMode, micMode, micIntensity }) => {
    if (!isMainUiSender(event)) return { ok: false };
    if (cameraMode) browserConfig.cameraMode = cameraMode;
    if (micMode) browserConfig.micMode = micMode;
    if (micIntensity) browserConfig.micIntensity = micIntensity;
    broadcastGuestConfig();
    return { ok: true };
  });

  // Per-site Chrome-style permission overrides
  ipcMain.handle('permissions:update-site', (event, { origin, permission, value }) => {
    if (!isMainUiSender(event)) return { ok: false };
    const key = normalizeOriginKey(origin);
    const current = sitePermissions.get(key) || {};
    if (value === 'ask' || !value) {
      delete current[permission];
    } else {
      current[permission] = value;
      if (permission === 'camera') browserConfig.cameraMode = value;
      if (permission === 'microphone') browserConfig.micMode = value;
      broadcastGuestConfig();
    }
    sitePermissions.set(key, current);
    return { ok: true };
  });

  ipcMain.handle('permissions:reset-site', (event, origin) => {
    if (!isMainUiSender(event)) return { ok: false };
    const key = normalizeOriginKey(origin);
    sitePermissions.delete(key);
    return { ok: true };
  });

  // Permission Modal Response
  ipcMain.handle('permission:respond', (event, { requestId, decision }) => {
    if (!isMainUiSender(event)) return { ok: false };
    const pending = pendingPermissions.get(requestId);
    if (pending) {
      pending.resolve(decision);
      pendingPermissions.delete(requestId);
    }
    return { ok: true };
  });

  // Direct Zero-Permission Screenshot & Screen Recording (captures displayed viewport without site permissions or detection)
  async function captureViewportSnapshot({
    tabId,
    format = 'png',
    maxWidth = 0,
    fullWindow = false,
    preferTabWebContents = false,
  } = {}) {
    if (!mainWindow || mainWindow.isDestroyed()) return null;

    const targetId = tabId || layoutState.activeTabId;
    const activeEntry = targetId ? tabViews.get(targetId) : null;
    const splitId =
      layoutState.splitTabId && layoutState.splitTabId !== targetId
        ? layoutState.splitTabId
        : null;
    const splitEntry = splitId ? tabViews.get(splitId) : null;

    const activeIsLive = Boolean(
      activeEntry?.view && !activeEntry.sleeping && !activeEntry.view.webContents.isDestroyed()
    );
    const splitIsLive = Boolean(
      splitEntry?.view && !splitEntry.sleeping && !splitEntry.view.webContents.isDestroyed()
    );

    const encodeImage = (nativeImg) => {
      if (!nativeImg || nativeImg.isEmpty()) return null;
      let processed = nativeImg;
      const origSize = processed.getSize();
      if (maxWidth > 0 && origSize.width > maxWidth) {
        processed = processed.resize({ width: maxWidth, quality: 'good' });
      }
      const finalSize = processed.getSize();
      const isJpeg = format === 'jpeg';
      const bytes = isJpeg ? processed.toJPEG(82) : processed.toPNG();
      return {
        width: finalSize.width,
        height: finalSize.height,
        mime: isJpeg ? 'image/jpeg' : 'image/png',
        bytes,
      };
    };

    // Explicit background/tab capture for Auto Slide-Snapper even if React modal is open
    if (preferTabWebContents && activeIsLive) {
      const img = await activeEntry.view.webContents.capturePage();
      const encoded = encodeImage(img);
      return encoded ? { kind: 'single', ...encoded } : null;
    }

    // Overlay modal (e.g. Sepanj Web Store app runner) or explicit full window
    if (fullWindow || layoutState.overlayActive) {
      const img = await mainWindow.webContents.capturePage();
      const encoded = encodeImage(img);
      return encoded ? { kind: 'single', ...encoded } : null;
    }

    // Single live WebContentsView -> capture directly from Chromium compositor (no site permissions)
    if (activeIsLive && !splitEntry) {
      const img = await activeEntry.view.webContents.capturePage();
      const encoded = encodeImage(img);
      return encoded ? { kind: 'single', ...encoded } : null;
    }

    const bounds = layoutState.bounds;
    const hasBounds = bounds && bounds.width >= 50 && bounds.height >= 50;

    // Internal sepanj:// page -> capture only the visible viewport rect
    if (!activeIsLive && !splitIsLive) {
      const img = hasBounds
        ? await mainWindow.webContents.capturePage(bounds)
        : await mainWindow.webContents.capturePage();
      const encoded = encodeImage(img);
      return encoded ? { kind: 'single', ...encoded } : null;
    }

    // Split View -> capture base viewport + live WebContentsView panes in parallel
    const vpW = hasBounds ? bounds.width : 1280;
    const vpH = hasBounds ? bounds.height : 720;
    const primaryWidth = Math.max(240, Math.floor(vpW * layoutState.splitRatio) - 4);
    const secondaryWidth = Math.max(240, vpW - primaryWidth - 8);

    const scale = maxWidth > 0 && vpW > maxWidth ? maxWidth / vpW : 1;
    const outW = Math.max(1, Math.round(vpW * scale));
    const outH = Math.max(1, Math.round(vpH * scale));

    const [baseImg, splitImg, activeImg] = await Promise.all([
      hasBounds
        ? mainWindow.webContents.capturePage(bounds)
        : mainWindow.webContents.capturePage(),
      splitIsLive ? splitEntry.view.webContents.capturePage() : Promise.resolve(null),
      activeIsLive ? activeEntry.view.webContents.capturePage() : Promise.resolve(null),
    ]);

    const baseEncoded = encodeImage(baseImg);
    const panes = [];
    const isJpeg = format === 'jpeg';

    if (splitImg && !splitImg.isEmpty()) {
      const targetPaneW = Math.max(1, Math.round(secondaryWidth * scale));
      let processed = splitImg;
      if (maxWidth > 0 && processed.getSize().width > targetPaneW) {
        processed = processed.resize({ width: targetPaneW, quality: 'good' });
      }
      panes.push({
        x: 0,
        y: 0,
        width: targetPaneW,
        height: outH,
        mime: isJpeg ? 'image/jpeg' : 'image/png',
        bytes: isJpeg ? processed.toJPEG(82) : processed.toPNG(),
      });
    }

    if (activeImg && !activeImg.isEmpty()) {
      const targetPaneW = Math.max(1, Math.round(primaryWidth * scale));
      let processed = activeImg;
      if (maxWidth > 0 && processed.getSize().width > targetPaneW) {
        processed = processed.resize({ width: targetPaneW, quality: 'good' });
      }
      panes.push({
        x: Math.round((secondaryWidth + 8) * scale),
        y: 0,
        width: targetPaneW,
        height: outH,
        mime: isJpeg ? 'image/jpeg' : 'image/png',
        bytes: isJpeg ? processed.toJPEG(82) : processed.toPNG(),
      });
    }

    return {
      kind: 'composite',
      width: outW,
      height: outH,
      base: baseEncoded,
      panes,
    };
  }

  ipcMain.handle('capture:viewport-frame', async (event, opts = {}) => {
    if (!isMainUiSender(event)) return null;
    try {
      return await captureViewportSnapshot(opts || {});
    } catch {
      return null;
    }
  });

  ipcMain.handle('capture:screenshot', async (event, tabId) => {
    if (!isMainUiSender(event)) return null;
    try {
      const snap = await captureViewportSnapshot({ tabId, format: 'png', maxWidth: 0 });
      if (!snap || snap.kind !== 'single' || !snap.bytes) return null;
      return `data:${snap.mime};base64,${Buffer.from(snap.bytes).toString('base64')}`;
    } catch {
      return null;
    }
  });

  const isValidDesktopSourceId = (sourceId) =>
    typeof sourceId === 'string' && /^(screen|window):[a-zA-Z0-9:_-]{1,64}$/.test(sourceId);

  ipcMain.handle('capture:desktop-sources', async (event, options = {}) => {
    if (!isMainUiSender(event)) return [];
    try {
      const requestedTypes = Array.isArray(options?.types)
        ? options.types.filter((t) => t === 'screen' || t === 'window')
        : ['screen', 'window'];
      const types = requestedTypes.length > 0 ? requestedTypes : ['screen', 'window'];
      const thumbWidth = Math.max(120, Math.min(480, Number(options?.thumbnailWidth) || 320));
      const thumbHeight = Math.max(72, Math.min(300, Number(options?.thumbnailHeight) || 190));
      const fetchWindowIcons = options?.fetchWindowIcons !== false;

      const sources = await desktopCapturer.getSources({
        types,
        thumbnailSize: { width: thumbWidth, height: thumbHeight },
        fetchWindowIcons,
      });

      const selfTitle =
        mainWindow && !mainWindow.isDestroyed() ? String(mainWindow.getTitle() || '').trim() : '';

      return sources.map((s) => {
        const idStr = String(s.id || '');
        const kind = idStr.startsWith('screen:') ? 'screen' : 'window';
        const thumbnail =
          s.thumbnail && !s.thumbnail.isEmpty() ? s.thumbnail.toDataURL() : '';
        const appIcon =
          s.appIcon && !s.appIcon.isEmpty() ? s.appIcon.toDataURL() : '';
        return {
          id: idStr,
          name: String(s.name || ''),
          kind,
          displayId: String(s.display_id || ''),
          thumbnail,
          appIcon,
          isSelf: Boolean(selfTitle && s.name === selfTitle),
        };
      });
    } catch {
      return [];
    }
  });

  ipcMain.handle('capture:desktop-frame', async (event, { sourceId, format = 'jpeg', maxWidth = 1280 } = {}) => {
    if (!isMainUiSender(event) || !isValidDesktopSourceId(sourceId)) return null;
    try {
      const kind = sourceId.startsWith('screen:') ? 'screen' : 'window';
      const safeWidth = Math.max(320, Math.min(1920, Number(maxWidth) || 1280));
      const safeHeight = Math.round((safeWidth * 10) / 16);
      const sources = await desktopCapturer.getSources({
        types: [kind],
        thumbnailSize: { width: safeWidth, height: safeHeight },
        fetchWindowIcons: false,
      });
      const match = sources.find((s) => s.id === sourceId);
      if (!match || !match.thumbnail || match.thumbnail.isEmpty()) return null;

      const size = match.thumbnail.getSize();
      const usePng = format === 'png';
      const buffer = usePng ? match.thumbnail.toPNG() : match.thumbnail.toJPEG(84);
      return {
        kind: 'single',
        width: size.width,
        height: size.height,
        mime: usePng ? 'image/png' : 'image/jpeg',
        bytes: new Uint8Array(buffer),
      };
    } catch {
      return null;
    }
  });

  ipcMain.handle('window:minimize', (event) => {
    if (!isMainUiSender(event) || !mainWindow || mainWindow.isDestroyed()) return false;
    mainWindow.minimize();
    return true;
  });

  // Find in Page & Zoom
  ipcMain.handle('view:find', (event, { tabId, text, options }) => {
    if (!isMainUiSender(event)) return;
    const wc = tabViews.get(tabId)?.view?.webContents;
    if (wc && !wc.isDestroyed() && text) wc.findInPage(text, options || {});
  });

  ipcMain.handle('view:stop-find', (event, tabId) => {
    if (!isMainUiSender(event)) return;
    const wc = tabViews.get(tabId)?.view?.webContents;
    if (wc && !wc.isDestroyed()) wc.stopFindInPage('clearSelection');
  });

  ipcMain.handle('view:zoom', (event, { tabId, factor }) => {
    if (!isMainUiSender(event)) return;
    const wc = tabViews.get(tabId)?.view?.webContents;
    if (wc && !wc.isDestroyed()) wc.setZoomFactor(Math.max(0.5, Math.min(2.5, factor)));
  });

  // Per-Tab Power Tools (Unlock Copy, Element Zapper, Video Speed + Force PiP, Timer Boost, Asset Grabber, Fake Network Stutter)
  ipcMain.handle('tab-tools:update', async (event, { tabId, patch } = {}) => {
    if (!isMainUiSender(event) || !tabId || !patch || typeof patch !== 'object') return { ok: false };
    const prev = tabToolsMap.get(tabId) || getDefaultTabTools();
    const next = { ...prev, ...patch };
    tabToolsMap.set(tabId, next);

    if (typeof patch.networkStutter === 'string' && patch.networkStutter !== prev.networkStutter) {
      await applyTabNetworkStutter(tabId, patch.networkStutter);
    }

    const wc = tabViews.get(tabId)?.view?.webContents;
    if (wc && !wc.isDestroyed()) {
      const { stutterTimer: _ignored, ...serializable } = next;
      wc.send('guest:tab-tools-updated', serializable);
    }
    return { ok: true };
  });

  ipcMain.handle('tab-tools:force-pip', async (event, tabId) => {
    const isEn = browserLanguage === 'en';
    if (!isMainUiSender(event)) {
      return { ok: false, message: isEn ? 'Unauthorized request.' : 'درخواست غیرمجاز است.' };
    }
    const wc = tabViews.get(tabId)?.view?.webContents;
    if (!wc || wc.isDestroyed()) {
      return {
        ok: false,
        message: isEn ? 'No video found in the active web tab.' : 'ویدیویی در تب وب فعال یافت نشد.',
      };
    }
    try {
      const res = await wc.executeJavaScript('window.__sepanjTools?.forcePip?.()', true);
      return (
        res || {
          ok: false,
          message: isEn ? 'No playable video found on this page.' : 'ویدیوی قابل پخش در صفحه یافت نشد.',
        }
      );
    } catch {
      return {
        ok: false,
        message: isEn
          ? 'Picture-in-Picture cannot be enabled on this page.'
          : 'امکان فعال‌سازی پنجره شناور روی این صفحه وجود ندارد.',
      };
    }
  });

  ipcMain.handle('tab-tools:extract-assets', async (event, tabId) => {
    if (!isMainUiSender(event)) return null;
    const wc = tabViews.get(tabId)?.view?.webContents;
    if (!wc || wc.isDestroyed()) return null;
    try {
      return await wc.executeJavaScript('window.__sepanjTools?.extractAssets?.()', true);
    } catch {
      return null;
    }
  });

  ipcMain.handle('tab-tools:download-asset', (event, rawUrl) => {
    if (!isMainUiSender(event) || !mainWindow || mainWindow.isDestroyed() || typeof rawUrl !== 'string') {
      return { ok: false };
    }
    const trimmed = rawUrl.trim();
    if (!trimmed || isDangerousProtocol(trimmed)) return { ok: false };
    let allowed = false;
    try {
      const parsed = new URL(trimmed);
      allowed =
        parsed.protocol === 'http:' ||
        parsed.protocol === 'https:' ||
        parsed.protocol === 'blob:' ||
        (parsed.protocol === 'data:' && /^data:(image|audio|video|application\/pdf)\//i.test(trimmed));
    } catch {
      allowed = false;
    }
    if (!allowed) return { ok: false };
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      const evalRes = evaluateNetworkRequest(trimmed, browserConfig, 'other', '');
      if (evalRes.action === 'block') {
        return { ok: false, blocked: true, error: evalRes.reason || 'blocked' };
      }
    }
    try {
      mainWindow.webContents.downloadURL(trimmed);
      return { ok: true };
    } catch {
      return { ok: false };
    }
  });

  ipcMain.handle('tab-tools:extract-article', async (event, tabId) => {
    if (!isMainUiSender(event)) return null;
    const wc = tabViews.get(tabId)?.view?.webContents;
    if (!wc || wc.isDestroyed()) return null;
    try {
      return await wc.executeJavaScript('window.__sepanjTools?.extractArticle?.()', true);
    } catch {
      return null;
    }
  });

  ipcMain.handle('reader:export-pdf', async (event, payload = {}) => {
    if (!isMainUiSender(event) || !mainWindow || mainWindow.isDestroyed()) return { ok: false };
    const esc = (s) =>
      String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    const safeUrl = (u) => {
      const s = String(u || '');
      return s.startsWith('http://') || s.startsWith('https://') || s.startsWith('data:image/')
        ? esc(s)
        : '';
    };

    const isSlides = payload.kind === 'slides';
    const isEn = (payload.lang === 'en' || (!payload.lang && browserLanguage === 'en'));
    const docLang = isEn ? 'en' : 'fa';
    const docDir = isEn ? 'ltr' : 'rtl';
    const docTitle = String(
      payload.title || (isSlides ? (isEn ? 'Class Slides' : 'اسلایدهای کلاس') : isEn ? 'Article' : 'مقاله')
    ).slice(0, 120);
    const footerOpts = payload.footerOptions && typeof payload.footerOptions === 'object'
      ? payload.footerOptions
      : { includeBrowserCredit: true, customWatermark: '' };
    const includeBrowserCredit = footerOpts.includeBrowserCredit !== false;
    const browserCredit = includeBrowserCredit
      ? isEn
        ? 'Prepared with Sepanj Browser'
        : 'تهیه شده توسط مرورگر سپنج'
      : '';
    const customWatermark = String(footerOpts.customWatermark || '')
      .replace(/[\r\n]+/g, ' ')
      .trim()
      .slice(0, 120);
    const hasFooter = Boolean(browserCredit || customWatermark);
    const footerHtml = hasFooter
      ? `<div class="pdf-footer">${
          browserCredit ? `<span>${esc(browserCredit)}</span>` : ''
        }${
          customWatermark ? `<span>${esc(customWatermark)}</span>` : ''
        }</div>`
      : '';

    let innerHtml = '';
    let landscape = false;

    let validSlideCount = 0;
    if (isSlides) {
      landscape = true;
      const validSlides = (Array.isArray(payload.slides) ? payload.slides : [])
        .map((sl) => ({ src: safeUrl(sl?.dataUrl) }))
        .filter((sl) => Boolean(sl.src));
      validSlideCount = validSlides.length;
      innerHtml = validSlides
        .map((sl, idx) => {
          const slideLabel = isEn
            ? `Slide ${idx + 1} of ${validSlides.length}`
            : `اسلاید ${idx + 1} از ${validSlides.length}`;
          return `<section class="slide-page">
            <div class="slide-head">
              <span>${esc(docTitle)}</span>
              <span>${slideLabel}</span>
            </div>
            <div class="slide-img-wrap"><img src="${sl.src}" /></div>
            ${footerHtml}
          </section>`;
        })
        .join('');
    } else {
      const art = payload.article || {};
      const dir = art.dir === 'ltr' ? 'ltr' : art.dir === 'rtl' ? 'rtl' : docDir;
      const blocks = Array.isArray(art.blocks) ? art.blocks : [];
      const bodyHtml = blocks
        .map((b) => {
          if (!b) return '';
          if (b.type === 'heading') {
            const lvl = Math.min(4, Math.max(1, Number(b.level) || 2));
            return `<h${lvl}>${esc(b.text)}</h${lvl}>`;
          }
          if (b.type === 'quote') return `<blockquote>${esc(b.text)}</blockquote>`;
          if (b.type === 'code') return `<pre><code>${esc(b.text)}</code></pre>`;
          if (b.type === 'list' && Array.isArray(b.items)) {
            return `<ul>${b.items.map((it) => `<li>${esc(it)}</li>`).join('')}</ul>`;
          }
          if (b.type === 'image') {
            const src = safeUrl(b.src);
            return src ? `<figure><img src="${src}" alt="${esc(b.alt || '')}" /></figure>` : '';
          }
          return `<p>${esc(b.text)}</p>`;
        })
        .join('');

      innerHtml = `<article dir="${dir}">
        <h1>${esc(art.title || docTitle)}</h1>
        <div class="meta">${esc(art.siteName || '')}${art.byline ? ' • ' + esc(art.byline) : ''}</div>
        <hr />
        ${bodyHtml}
      </article>`;
    }

    const htmlDoc = `<!DOCTYPE html><html lang="${docLang}" dir="${docDir}"><head><meta charset="utf-8"><title>${esc(docTitle)}</title>
      <style>
        @page { ${isSlides ? 'size: A4 landscape; margin: 8mm;' : 'size: A4 portrait; margin: 16mm;'} }
        * { box-sizing: border-box; }
        html, body { margin: 0; padding: 0; background: #fff; color: #111827; font-family: ${
          isEn ? 'Inter, system-ui, Segoe UI, Arial, sans-serif' : 'Vazirmatn, Tahoma, Arial, sans-serif'
        }; }
        body { line-height: 1.85; font-size: 13.5px; }
        article { max-width: 720px; margin: 0 auto; }
        h1 { font-size: 22px; line-height: 1.45; margin-bottom: 6px; }
        h2, h3, h4 { margin-top: 22px; margin-bottom: 8px; }
        .meta { color: #6B7280; font-size: 11.5px; margin-bottom: 12px; }
        hr { border: none; border-top: 1px solid #E5E7EB; margin: 14px 0 20px; }
        p { margin: 0 0 13px; text-align: justify; }
        blockquote { border-inline-start: 3px solid #6366F1; margin: 14px 0; padding: 6px 14px; background: #F8FAFC; color: #374151; }
        pre { background: #F1F5F9; padding: 12px; border-radius: 8px; overflow-x: auto; font-size: 11.5px; direction: ltr; text-align: left; }
        article img { max-width: 100%; height: auto; border-radius: 8px; margin: 10px 0; }
        ul { padding-inline-start: 22px; }
        li { margin-bottom: 6px; }
        .slide-page { display: flex; flex-direction: column; width: 277mm; height: 188mm; max-height: 188mm; overflow: hidden; break-inside: avoid; page-break-inside: avoid; break-after: page; page-break-after: always; }
        .slide-page:last-child { break-after: auto; page-break-after: auto; }
        .slide-head { flex-shrink: 0; display: flex; justify-content: space-between; font-size: 11px; color: #4B5563; margin-bottom: 6px; border-bottom: 1px solid #E5E7EB; padding-bottom: 4px; }
        .slide-img-wrap { flex: 1; min-height: 0; position: relative; overflow: hidden; }
        .slide-img-wrap img { position: absolute; inset: 0; margin: auto; max-width: 100%; max-height: 100%; width: auto; height: auto; object-fit: contain; border: 1px solid #E5E7EB; }
        .pdf-footer { flex-shrink: 0; margin-top: 6px; padding-top: 5px; border-top: 1px solid #E5E7EB; display: flex; align-items: center; justify-content: ${
          browserCredit && customWatermark ? 'space-between' : 'center'
        }; gap: 12px; font-size: 10.5px; color: #475569; }
      </style></head><body>${innerHtml}</body></html>`;

    let printWin = null;
    let tempHtmlPath = null;
    try {
      const cleanName = docTitle.replace(/[\\/:*?"<>|]/g, '_').slice(0, 60) || 'sepanj-export';
      const saveRes = await dialog.showSaveDialog(mainWindow, {
        title: isEn ? 'Save PDF Export' : 'ذخیره خروجی PDF',
        defaultPath: `${cleanName}.pdf`,
        filters: [{ name: 'PDF Document', extensions: ['pdf'] }],
      });
      if (saveRes.canceled || !saveRes.filePath) {
        return { ok: false, canceled: true };
      }

      tempHtmlPath = path.join(
        os.tmpdir(),
        `sepanj-pdf-${Date.now()}-${Math.random().toString(36).slice(2)}.html`
      );
      fs.writeFileSync(tempHtmlPath, htmlDoc, 'utf8');

      printWin = new BrowserWindow({
        show: false,
        width: landscape ? 1280 : 900,
        height: landscape ? 800 : 1100,
        webPreferences: {
          sandbox: true,
          contextIsolation: true,
          nodeIntegration: false,
        },
      });
      await printWin.loadFile(tempHtmlPath);
      const slideCount = isSlides ? Math.max(1, validSlideCount) : 1;
      const decodeTimeoutMs = Math.min(60000, Math.max(5000, slideCount * 500));
      await printWin.webContents
        .executeJavaScript(
          `Promise.race([
            Promise.all(Array.from(document.images || []).map((img) =>
              img.complete
                ? (typeof img.decode === 'function' ? img.decode().catch(() => {}) : Promise.resolve())
                : new Promise((res) => { img.addEventListener('load', res, { once: true }); img.addEventListener('error', res, { once: true }); })
            )),
            new Promise((res) => setTimeout(res, ${decodeTimeoutMs}))
          ])`,
          true
        )
        .catch(() => {});
      const printOpts = {
        printBackground: true,
        landscape,
        pageSize: 'A4',
        preferCSSPageSize: true,
      };
      if (isSlides) {
        printOpts.margins = { top: 0, bottom: 0, left: 0, right: 0 };
      } else if (hasFooter) {
        printOpts.displayHeaderFooter = true;
        printOpts.headerTemplate = '<span></span>';
        printOpts.margins = { top: 0.55, bottom: 0.78, left: 0.55, right: 0.55 };
        printOpts.footerTemplate = `<div dir="${docDir}" style="width:100%;padding:4px 16mm 0;border-top:0.5px solid #CBD5E1;font-family:${
          isEn ? 'Segoe UI,Arial,sans-serif' : 'Tahoma,Arial,sans-serif'
        };font-size:9px;color:#64748B;display:flex;align-items:center;justify-content:${
          browserCredit && customWatermark ? 'space-between' : 'center'
        };gap:12px;">${
          browserCredit ? `<span>${esc(browserCredit)}</span>` : ''
        }${
          customWatermark ? `<span>${esc(customWatermark)}</span>` : ''
        }</div>`;
      }
      const pdfBuf = await printWin.webContents.printToPDF(printOpts);
      fs.writeFileSync(saveRes.filePath, pdfBuf);
      return { ok: true, filePath: saveRes.filePath, fileSizeBytes: pdfBuf.length };
    } catch (err) {
      return { ok: false, error: err?.message || 'PDF export failed' };
    } finally {
      if (printWin && !printWin.isDestroyed()) {
        printWin.destroy();
      }
      if (tempHtmlPath) {
        try {
          fs.unlinkSync(tempHtmlPath);
        } catch {}
      }
    }
  });

  // ========================================================================
  // Dedicated In-App Print Preview & Native Printer IPC
  // ========================================================================
  const PRINT_ALLOWED_PAPER_SIZES = new Set(['A4', 'A3', 'A5', 'Letter', 'Legal']);
  const PRINT_ALLOWED_DUPLEX = new Set(['simplex', 'longEdge', 'shortEdge']);
  const sanitizeMmToInches = (mm, fallback = 0.47) => {
    const n = Number(mm);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(0, Math.min(2, n / 25.4));
  };
  const escapePrintHtml = (s) =>
    String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  const PRINT_ALLOWED_QUALITY_PRESETS = new Set(['best', 'normal', 'eco', 'draft']);
  const buildInjectedPrintInkCss = ({ color, inkDensityPercent, lightenHeavyFills, documentScan, scanThreshold, printBackground }) => {
    const docScan = Boolean(documentScan);
    const grayscale = docScan || color === false;
    const rawDensity = Number(inkDensityPercent);
    const density = Number.isFinite(rawDensity)
      ? Math.max(45, Math.min(100, Math.round(rawDensity)))
      : 100;
    const rawThresh = Number(scanThreshold);
    const clampedThreshold = Number.isFinite(rawThresh)
      ? Math.max(10, Math.min(90, Math.round(rawThresh)))
      : 52;
    const softenFills = Boolean(lightenHeavyFills);
    const stripBg = printBackground === false || softenFills || docScan;
    if (!grayscale && density === 100 && !stripBg && !docScan) return '';

    const d = density / 100;
    const c = (d / (2 - d)).toFixed(4);
    const b = (2 - d).toFixed(4);
    const filterParts = [];
    if (docScan) {
      const scanB = (1.0 + ((clampedThreshold - 30) / 100) * 0.72).toFixed(4);
      filterParts.push('grayscale(100%)');
      filterParts.push(`brightness(${scanB})`);
      filterParts.push('contrast(4.2)');
      if (density < 100) {
        filterParts.push(`contrast(${c})`);
        filterParts.push(`brightness(${b})`);
      }
    } else {
      if (grayscale) filterParts.push('grayscale(100%)');
      if (density < 100) {
        filterParts.push(`contrast(${c})`);
        filterParts.push(`brightness(${b})`);
      }
    }
    const rules = [];
    if (filterParts.length > 0) {
      rules.push(`html { filter: ${filterParts.join(' ')} !important; }`);
    }
    if (softenFills || docScan) {
      rules.push(`*, *::before, *::after { box-shadow: none !important; text-shadow: none !important; }`);
      rules.push(`html, body, main, article, section, header, footer, nav, aside, div { background-image: none !important; }`);
    }
    if (stripBg) {
      rules.push(`body, main, article, section, header, footer, nav, aside, table, thead, tbody, tr, td, th { background-color: #ffffff !important; }`);
      if (softenFills || docScan) {
        rules.push(`th, td, blockquote, pre, code { border-color: ${docScan ? '#000000' : '#cbd5e1'} !important; }`);
      }
    }
    return `@media print { ${rules.join(' ')} }`;
  };

  const buildValidatedPrintOptions = (raw = {}) => {
    const pageSize = PRINT_ALLOWED_PAPER_SIZES.has(raw.pageSize) ? raw.pageSize : 'A4';
    const duplexMode = PRINT_ALLOWED_DUPLEX.has(raw.duplexMode) ? raw.duplexMode : 'simplex';
    const qualityPreset = PRINT_ALLOWED_QUALITY_PRESETS.has(raw.qualityPreset) ? raw.qualityPreset : 'normal';
    const inkDensityPercent = Number.isFinite(Number(raw.inkDensityPercent))
      ? Math.max(45, Math.min(100, Math.round(Number(raw.inkDensityPercent))))
      : 100;
    const documentScan = Boolean(raw.documentScan);
    const scanThreshold = Number.isFinite(Number(raw.scanThreshold))
      ? Math.max(10, Math.min(90, Math.round(Number(raw.scanThreshold))))
      : 52;
    const lightenHeavyFills = Boolean(raw.lightenHeavyFills);
    const copies = Number.isFinite(Number(raw.copies))
      ? Math.max(1, Math.min(99, Math.round(Number(raw.copies))))
      : 1;
    const scaleFactor = Number.isFinite(Number(raw.scaleFactor))
      ? Math.max(25, Math.min(200, Math.round(Number(raw.scaleFactor))))
      : 100;
    const marginsMm = raw.marginsMm && typeof raw.marginsMm === 'object' ? raw.marginsMm : {};
    const margins = {
      marginType: 'custom',
      top: sanitizeMmToInches(marginsMm.top, 0.47),
      right: sanitizeMmToInches(marginsMm.right, 0.47),
      bottom: sanitizeMmToInches(marginsMm.bottom, 0.47),
      left: sanitizeMmToInches(marginsMm.left, 0.47),
    };
    const pageRanges = Array.isArray(raw.pageRanges)
      ? raw.pageRanges
          .filter(
            (r) =>
              r &&
              Number.isInteger(r.from) &&
              Number.isInteger(r.to) &&
              r.from >= 0 &&
              r.to >= r.from
          )
          .slice(0, 64)
          .map((r) => ({ from: r.from, to: r.to }))
      : undefined;
    const opts = {
      silent: Boolean(raw.deviceName),
      printBackground: raw.printBackground !== false && !lightenHeavyFills && !documentScan,
      color: raw.color !== false && !documentScan,
      landscape: Boolean(raw.landscape),
      copies,
      scaleFactor,
      duplexMode,
      pageSize,
      margins,
    };
    if (typeof raw.deviceName === 'string' && raw.deviceName.trim()) {
      opts.deviceName = raw.deviceName.trim().slice(0, 200);
    }
    if (pageRanges && pageRanges.length > 0) {
      opts.pageRanges = pageRanges;
    }
    if (raw.displayHeaderFooter) {
      opts.displayHeaderFooter = true;
      const safeTitle = escapePrintHtml(String(raw.headerTitle || '').slice(0, 120));
      const safeUrl = escapePrintHtml(String(raw.footerUrl || '').slice(0, 180));
      opts.headerTemplate = `<div style="width:100%;font-size:8px;color:#64748B;padding:0 10mm;display:flex;justify-content:space-between;font-family:Arial,sans-serif;"><span>${safeTitle}</span><span class="date"></span></div>`;
      opts.footerTemplate = `<div style="width:100%;font-size:8px;color:#64748B;padding:0 10mm;display:flex;justify-content:space-between;font-family:Arial,sans-serif;"><span style="max-width:75%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${safeUrl}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`;
    }
    const inkCss = buildInjectedPrintInkCss({
      color: opts.color,
      inkDensityPercent,
      lightenHeavyFills,
      documentScan,
      scanThreshold,
      printBackground: opts.printBackground,
    });
    return { opts, pageSize, duplexMode, marginsMm, qualityPreset, inkDensityPercent, lightenHeavyFills, documentScan, scanThreshold, inkCss };
  };

  ipcMain.handle('print:get-printers', async (event) => {
    if (!isMainUiSender(event) || !mainWindow || mainWindow.isDestroyed()) {
      return { ok: false, printers: [] };
    }
    try {
      const rawPrinters = await mainWindow.webContents.getPrintersAsync();
      const printers = (Array.isArray(rawPrinters) ? rawPrinters : []).map((p) => ({
        name: String(p.name || ''),
        displayName: String(p.displayName || p.name || ''),
        isDefault: Boolean(p.isDefault),
        description: String(p.description || ''),
      }));
      return { ok: true, printers };
    } catch (err) {
      return { ok: false, printers: [], error: err?.message || 'Failed to list printers' };
    }
  });

  ipcMain.handle('print:execute-tab', async (event, { tabId, options } = {}) => {
    if (!isMainUiSender(event) || !tabId) {
      return { ok: false, error: 'Invalid print request' };
    }
    const entry = tabViews.get(tabId);
    const wc = entry?.view?.webContents;
    if (!wc || wc.isDestroyed()) {
      return { ok: false, error: browserLanguage === 'en' ? 'Tab view is not available.' : 'نمای صفحه برای چاپ در دسترس نیست.' };
    }
    const { opts, inkCss } = buildValidatedPrintOptions(options);
    let injectedCssKey = null;
    try {
      if (inkCss) {
        try {
          injectedCssKey = await wc.insertCSS(inkCss);
        } catch {
          injectedCssKey = null;
        }
      }
      return await new Promise((resolve) => {
        try {
          wc.print(opts, (success, failureReason) => {
            if (success) {
              resolve({ ok: true });
            } else {
              resolve({ ok: false, canceled: failureReason === 'cancelled', error: failureReason || 'Print failed' });
            }
          });
        } catch (err) {
          resolve({ ok: false, error: err?.message || 'Print failed' });
        }
      });
    } catch (err) {
      return { ok: false, error: err?.message || 'Print failed' };
    } finally {
      if (injectedCssKey && !wc.isDestroyed()) {
        try {
          await wc.removeInsertedCSS(injectedCssKey);
        } catch {}
      }
    }
  });

  ipcMain.handle('print:save-tab-pdf', async (event, { tabId, suggestedName, options } = {}) => {
    if (!isMainUiSender(event) || !mainWindow || mainWindow.isDestroyed() || !tabId) {
      return { ok: false, error: 'Invalid PDF export request' };
    }
    const entry = tabViews.get(tabId);
    const wc = entry?.view?.webContents;
    if (!wc || wc.isDestroyed()) {
      return { ok: false, error: browserLanguage === 'en' ? 'Tab view is not available.' : 'نمای صفحه برای ذخیره PDF در دسترس نیست.' };
    }
    let injectedCssKey = null;
    try {
      const cleanName = String(suggestedName || 'page.pdf')
        .replace(/[\\/:*?"<>|]/g, '_')
        .slice(0, 80);
      const finalName = /\.pdf$/i.test(cleanName) ? cleanName : `${cleanName}.pdf`;
      const saveRes = await dialog.showSaveDialog(mainWindow, {
        title: browserLanguage === 'en' ? 'Save as PDF' : 'ذخیره به‌عنوان PDF',
        defaultPath: finalName,
        filters: [{ name: 'PDF Document', extensions: ['pdf'] }],
      });
      if (saveRes.canceled || !saveRes.filePath) {
        return { ok: false, canceled: true };
      }
      if (wc.isDestroyed()) {
        return { ok: false, error: browserLanguage === 'en' ? 'Tab was closed before export finished.' : 'تب پیش از تکمیل خروجی بسته شد.' };
      }
      const { opts, pageSize, marginsMm, inkCss } = buildValidatedPrintOptions(options);
      if (inkCss) {
        try {
          injectedCssKey = await wc.insertCSS(inkCss);
        } catch {
          injectedCssKey = null;
        }
      }
      const pdfBuf = await wc.printToPDF({
        printBackground: opts.printBackground,
        landscape: opts.landscape,
        pageSize,
        scale: opts.scaleFactor / 100,
        margins: {
          top: sanitizeMmToInches(marginsMm.top, 0.47),
          right: sanitizeMmToInches(marginsMm.right, 0.47),
          bottom: sanitizeMmToInches(marginsMm.bottom, 0.47),
          left: sanitizeMmToInches(marginsMm.left, 0.47),
        },
        displayHeaderFooter: Boolean(opts.displayHeaderFooter),
        headerTemplate: opts.headerTemplate || '<span></span>',
        footerTemplate: opts.footerTemplate || '<span></span>',
      });
      fs.writeFileSync(saveRes.filePath, pdfBuf);
      return { ok: true, filePath: saveRes.filePath, fileSizeBytes: pdfBuf.length };
    } catch (err) {
      return { ok: false, error: err?.message || 'Save as PDF failed' };
    } finally {
      if (injectedCssKey && !wc.isDestroyed()) {
        try {
          await wc.removeInsertedCSS(injectedCssKey);
        } catch {}
      }
    }
  });

  ipcMain.handle('print:execute-images', async (event, payload = {}) => {
    if (!isMainUiSender(event) || !mainWindow || mainWindow.isDestroyed()) {
      return { ok: false, error: 'Invalid print request' };
    }
    const pages = Array.isArray(payload.pages) ? payload.pages : [];
    const safePages = pages
      .filter((src) => typeof src === 'string' && src.startsWith('data:image/'))
      .slice(0, 300);
    if (safePages.length === 0) {
      return { ok: false, error: 'No rendered pages to print' };
    }
    let printWin = null;
    let tempHtmlPath = null;
    try {
      const { opts, pageSize, marginsMm } = buildValidatedPrintOptions(payload.options);
      const topMm = Number.isFinite(Number(marginsMm.top)) ? Math.max(0, Math.min(50, Number(marginsMm.top))) : 12;
      const rightMm = Number.isFinite(Number(marginsMm.right)) ? Math.max(0, Math.min(50, Number(marginsMm.right))) : 12;
      const bottomMm = Number.isFinite(Number(marginsMm.bottom)) ? Math.max(0, Math.min(50, Number(marginsMm.bottom))) : 12;
      const leftMm = Number.isFinite(Number(marginsMm.left)) ? Math.max(0, Math.min(50, Number(marginsMm.left))) : 12;
      const orient = opts.landscape ? 'landscape' : 'portrait';
      const grayCss = payload.preFiltered || opts.color ? '' : 'filter: grayscale(100%);';
      const scaleNum = Math.max(0.25, Math.min(2, opts.scaleFactor / 100));
      const headerText = opts.displayHeaderFooter ? escapePrintHtml(String(payload.options?.headerTitle || '')) : '';
      const footerText = opts.displayHeaderFooter ? escapePrintHtml(String(payload.options?.footerUrl || '')) : '';
      const dateStr = new Date().toLocaleDateString(browserLanguage === 'en' ? 'en-US' : 'fa-IR');

      const pagesHtml = safePages
        .map(
          (src, idx) => `
          <section class="sheet">
            ${
              opts.displayHeaderFooter
                ? `<div class="hf top"><span>${headerText}</span><span>${escapePrintHtml(dateStr)}</span></div>`
                : ''
            }
            <div class="img-wrap">
              <img src="${src}" alt="Page ${idx + 1}" />
            </div>
            ${
              opts.displayHeaderFooter
                ? `<div class="hf bot"><span class="url">${footerText}</span><span>${idx + 1} / ${safePages.length}</span></div>`
                : ''
            }
          </section>`
        )
        .join('');

      const htmlDoc = `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>
        @page { size: ${pageSize} ${orient}; margin: 0; }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        html, body { background: #fff; }
        .sheet {
          position: relative;
          width: 100vw;
          height: 100vh;
          padding: ${topMm}mm ${rightMm}mm ${bottomMm}mm ${leftMm}mm;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          page-break-after: always;
          break-after: page;
          overflow: hidden;
        }
        .sheet:last-child { page-break-after: auto; break-after: auto; }
        .img-wrap {
          flex: 1;
          width: 100%;
          min-height: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
        }
        .img-wrap img {
          max-width: 100%;
          max-height: 100%;
          object-fit: contain;
          transform: scale(${scaleNum});
          transform-origin: center center;
          ${grayCss}
        }
        .hf {
          width: 100%;
          display: flex;
          justify-content: space-between;
          gap: 12px;
          font-family: Arial, Tahoma, sans-serif;
          font-size: 8.5px;
          color: #64748B;
          padding: 1.5mm 0;
        }
        .hf .url { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 78%; }
      </style></head><body>${pagesHtml}</body></html>`;

      tempHtmlPath = path.join(os.tmpdir(), `sepanj-print-${Date.now()}-${Math.random().toString(36).slice(2)}.html`);
      fs.writeFileSync(tempHtmlPath, htmlDoc, 'utf-8');

      printWin = new BrowserWindow({
        show: false,
        width: 900,
        height: 1200,
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true,
          sandbox: true,
        },
      });
      await printWin.loadFile(tempHtmlPath);
      await printWin.webContents.executeJavaScript(
        `Promise.all(Array.from(document.images).map(i => i.complete ? Promise.resolve() : new Promise(r => { i.onload = r; i.onerror = r; })))`,
        true
      );

      if (payload.saveAsPdf) {
        const cleanName = String(payload.suggestedName || 'document.pdf')
          .replace(/[\\/:*?"<>|]/g, '_')
          .slice(0, 80);
        const finalName = /\.pdf$/i.test(cleanName) ? cleanName : `${cleanName}.pdf`;
        const saveRes = await dialog.showSaveDialog(mainWindow, {
          title: browserLanguage === 'en' ? 'Save as PDF' : 'ذخیره به‌عنوان PDF',
          defaultPath: finalName,
          filters: [{ name: 'PDF Document', extensions: ['pdf'] }],
        });
        if (saveRes.canceled || !saveRes.filePath) {
          return { ok: false, canceled: true };
        }
        const pdfBuf = await printWin.webContents.printToPDF({
          printBackground: true,
          landscape: opts.landscape,
          pageSize,
          margins: { top: 0, bottom: 0, left: 0, right: 0 },
        });
        fs.writeFileSync(saveRes.filePath, pdfBuf);
        return { ok: true, filePath: saveRes.filePath, fileSizeBytes: pdfBuf.length };
      }

      const printResult = await new Promise((resolve) => {
        printWin.webContents.print(
          {
            silent: opts.silent,
            deviceName: opts.deviceName,
            copies: opts.copies,
            landscape: opts.landscape,
            color: opts.color,
            duplexMode: opts.duplexMode,
            pageSize,
            printBackground: true,
            margins: { marginType: 'none' },
          },
          (success, failureReason) => {
            if (success) resolve({ ok: true });
            else resolve({ ok: false, canceled: failureReason === 'cancelled', error: failureReason || 'Print failed' });
          }
        );
      });
      return printResult;
    } catch (err) {
      return { ok: false, error: err?.message || 'Print failed' };
    } finally {
      if (printWin && !printWin.isDestroyed()) {
        printWin.destroy();
      }
      if (tempHtmlPath) {
        try {
          fs.unlinkSync(tempHtmlPath);
        } catch {}
      }
    }
  });

  // Downloads
  ipcMain.handle('downloads:pause', (event, id) => {
    if (!isMainUiSender(event)) return;
    try { activeDownloads.get(id)?.pause(); } catch {}
  });
  ipcMain.handle('downloads:resume', (event, id) => {
    if (!isMainUiSender(event)) return;
    try { activeDownloads.get(id)?.resume(); } catch {}
  });
  ipcMain.handle('downloads:cancel', (event, id) => {
    if (!isMainUiSender(event)) return;
    try { activeDownloads.get(id)?.cancel(); } catch {}
  });

  // Chrome-Style Password Manager (Encrypted via safeStorage + Live Autofill)
  ipcMain.on('guest:credentials-captured', (event, payload) => {
    if (!payload || !payload.password) return;
    const senderOrigin = getSenderHttpOrigin(event);
    if (!senderOrigin) return;
    const origin = normalizeOriginKey(senderOrigin);
    const username = String(payload.username || '').trim() || 'حساب کاربری';
    const password = String(payload.password || '');

    const { items, neverSaveOrigins } = listDecryptedPasswords();
    if (neverSaveOrigins.some((o) => normalizeOriginKey(o) === origin)) return;

    const existing = items.find(
      (it) =>
        normalizeOriginKey(it.origin) === origin &&
        String(it.username || '').trim().toLowerCase() === username.toLowerCase()
    );
    if (existing && existing.password === password) return;

    mainWindow?.webContents.send('password:prompt-save', {
      id: `pw-prompt-${Date.now()}`,
      origin,
      username,
      password,
      isUpdate: Boolean(existing),
    });
  });

  ipcMain.handle('passwords:get-for-origin', (event, originUrl) => {
    if (isMainUiSender(event)) {
      return getPasswordsForOrigin(originUrl);
    }
    const senderOrigin = getSenderHttpOrigin(event);
    if (!senderOrigin) return [];
    return getPasswordsForOrigin(senderOrigin);
  });
  ipcMain.handle('passwords:list', (event) => {
    if (!isMainUiSender(event)) return { items: [], neverSaveOrigins: [] };
    return listDecryptedPasswords();
  });
  ipcMain.handle('passwords:save', (event, payload) => {
    if (!isMainUiSender(event)) return { items: [], neverSaveOrigins: [] };
    return upsertSavedPassword(payload || {});
  });
  ipcMain.handle('passwords:delete', (event, id) => {
    if (!isMainUiSender(event)) return { items: [], neverSaveOrigins: [] };
    const raw = readPasswordStoreRaw();
    raw.items = raw.items.filter((it) => it.id !== id);
    writePasswordStoreRaw(raw);
    return listDecryptedPasswords();
  });
  ipcMain.handle('passwords:never-save', (event, origin) => {
    if (!isMainUiSender(event)) return { items: [], neverSaveOrigins: [] };
    const clean = normalizeOriginKey(origin);
    const raw = readPasswordStoreRaw();
    if (!raw.neverSaveOrigins.includes(clean)) {
      raw.neverSaveOrigins.push(clean);
      writePasswordStoreRaw(raw);
    }
    return listDecryptedPasswords();
  });
  ipcMain.handle('passwords:remove-never-save', (event, origin) => {
    if (!isMainUiSender(event)) return { items: [], neverSaveOrigins: [] };
    const clean = normalizeOriginKey(origin);
    const raw = readPasswordStoreRaw();
    raw.neverSaveOrigins = raw.neverSaveOrigins.filter((o) => normalizeOriginKey(o) !== clean);
    writePasswordStoreRaw(raw);
    return listDecryptedPasswords();
  });
  ipcMain.handle('passwords:autofill-active', (event, { tabId, username, password }) => {
    if (!isMainUiSender(event)) return { ok: false };
    const targetId = tabId || layoutState.activeTabId;
    const entry = targetId ? tabViews.get(targetId) : null;
    if (entry?.view && !entry.sleeping && !entry.view.webContents.isDestroyed()) {
      entry.view.webContents.send('guest:autofill-credentials', { username, password });
      return { ok: true };
    }
    return { ok: false };
  });

  // Chrome Extensions (Install from Store / CRX / Unpacked, Toggle, Remove, & Open Real Popup Window)
  ipcMain.handle('extensions:install-store', async (event, idOrUrl) => {
    if (!isMainUiSender(event)) return { ok: false };
    if (browserConfig.nationalInternetMode) {
      throw new Error(
        browserLanguage === 'en'
          ? 'Chrome Web Store is disabled in National Internet Mode. Use Sepanj Web Store offline apps or local .crx files.'
          : 'در شرایط نت ملی نصب از Chrome Web Store متوقف است؛ از سپنج وب استور آفلاین یا فایل .crx استفاده کنید.'
      );
    }
    return installWebStoreExtensionById(idOrUrl);
  });

  const MAX_CRX_FILE_BYTES = 60 * 1024 * 1024;
  ipcMain.handle('extensions:install-crx', async (event, filePath) => {
    if (!isMainUiSender(event)) return { ok: false };
    if (
      typeof filePath !== 'string' ||
      !/\.(crx|zip)$/i.test(filePath.trim()) ||
      !fs.existsSync(filePath)
    ) {
      throw new Error(
        browserLanguage === 'en' ? 'Invalid extension file path.' : 'مسیر فایل افزونه معتبر نیست.'
      );
    }
    const stat = fs.statSync(filePath);
    if (!stat.isFile() || stat.size > MAX_CRX_FILE_BYTES) {
      throw new Error(
        browserLanguage === 'en'
          ? 'Extension archive exceeds the 60 MB limit.'
          : 'حجم فایل افزونه بیش از حد مجاز (۶۰ مگابایت) است.'
      );
    }
    const crxBuffer = fs.readFileSync(filePath);
    const meta = await installCrxBuffer(crxBuffer, getExtensionsDir());
    return loadExtensionDirIntoSession(meta.path, meta.id, 'crx');
  });

  ipcMain.handle('extensions:install-crx-dialog', async (event) => {
    if (!isMainUiSender(event) || !mainWindow || mainWindow.isDestroyed()) return { ok: false };
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile'],
      title:
        browserLanguage === 'en'
          ? 'Select Chrome Extension File (.crx / .zip)'
          : 'انتخاب فایل افزونه کروم (.crx / .zip)',
      filters: [{ name: 'Chrome Extension', extensions: ['crx', 'zip'] }],
    });
    if (result.canceled || !result.filePaths[0]) return { ok: false, canceled: true };
    const selectedPath = result.filePaths[0];
    const stat = fs.statSync(selectedPath);
    if (!stat.isFile() || stat.size > MAX_CRX_FILE_BYTES) {
      throw new Error(
        browserLanguage === 'en'
          ? 'Extension archive exceeds the 60 MB limit.'
          : 'حجم فایل افزونه بیش از حد مجاز (۶۰ مگابایت) است.'
      );
    }
    const crxBuffer = fs.readFileSync(selectedPath);
    const meta = await installCrxBuffer(crxBuffer, getExtensionsDir());
    return loadExtensionDirIntoSession(meta.path, meta.id, 'crx');
  });

  ipcMain.handle('extensions:load-unpacked', async (event) => {
    if (!isMainUiSender(event) || !mainWindow || mainWindow.isDestroyed()) return { ok: false };
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openDirectory'],
      title:
        browserLanguage === 'en'
          ? 'Select Unpacked Chrome Extension Folder'
          : 'انتخاب پوشه افزونه آنپک‌شده کروم',
    });
    if (result.canceled || !result.filePaths[0]) return { ok: false, canceled: true };
    return loadExtensionDirIntoSession(
      result.filePaths[0],
      path.basename(result.filePaths[0]),
      'unpacked'
    );
  });

  ipcMain.handle('extensions:toggle', async (event, { id, enabled }) => {
    if (!isMainUiSender(event)) return { ok: false };
    const record = findExtensionRecord(id);
    if (!record) return { ok: false };
    const wantEnabled = Boolean(enabled);

    if (wantEnabled) {
      if (!record.runtimeId && record.path && fs.existsSync(record.path)) {
        const loaded = await session.defaultSession.loadExtension(record.path, {
          allowFileAccess: true,
        });
        record.runtimeId = loaded.id;
      }
      if (persistentSettings.disabledExtensions.includes(record.id)) {
        persistentSettings.disabledExtensions = persistentSettings.disabledExtensions.filter(
          (x) => x !== record.id
        );
        savePersistentSettings();
      }
      record.enabled = true;
    } else {
      if (!persistentSettings.disabledExtensions.includes(record.id)) {
        persistentSettings.disabledExtensions.push(record.id);
        savePersistentSettings();
      }
      if (record.runtimeId) {
        try {
          await session.defaultSession.removeExtension(record.runtimeId);
        } catch {}
        record.runtimeId = '';
      }
      record.enabled = false;
    }

    emitExtensionsUpdated();
    return { ok: true, extension: record };
  });

  ipcMain.handle('extensions:remove', async (event, id) => {
    if (!isMainUiSender(event)) return { ok: false };
    const record = findExtensionRecord(id);
    if (record?.runtimeId) {
      try {
        await session.defaultSession.removeExtension(record.runtimeId);
      } catch {}
    } else if (typeof id === 'string' && id) {
      try {
        await session.defaultSession.removeExtension(id);
      } catch {}
    }

    if (record?.path) {
      const resolvedExtPath = path.resolve(record.path);
      const resolvedRoot = path.resolve(getExtensionsDir());
      if (resolvedExtPath.startsWith(resolvedRoot + path.sep)) {
        try {
          fs.rmSync(resolvedExtPath, { recursive: true, force: true });
        } catch {}
      }
    }

    if (record) {
      extensionRegistry.delete(record.id);
      if (persistentSettings.disabledExtensions.includes(record.id)) {
        persistentSettings.disabledExtensions = persistentSettings.disabledExtensions.filter(
          (x) => x !== record.id
        );
        savePersistentSettings();
      }
    }
    emitExtensionsUpdated();
    return { ok: true };
  });

  ipcMain.handle('extensions:open-popup', async (event, id) => {
    if (!isMainUiSender(event)) return { ok: false };
    return openExtensionPopupWindow(id);
  });

  ipcMain.handle('extensions:open-options', async (event, id) => {
    if (!isMainUiSender(event)) return { ok: false };
    const record = findExtensionRecord(id);
    const safeOptionsPage = record ? normalizeExtensionPagePath(record.optionsPage) : '';
    if (!record || !record.runtimeId || !safeOptionsPage) {
      return openExtensionPopupWindow(id);
    }
    const url = `chrome-extension://${record.runtimeId}/${safeOptionsPage}`;
    mainWindow?.webContents.send('tabs:external-open', url);
    return { ok: true, url };
  });

  ipcMain.handle('extensions:list', (event) => {
    if (!isMainUiSender(event)) return [];
    return serializeExtensionsList();
  });

  // Performance & RAM/CPU Controls
  ipcMain.handle('performance:reclaim-ram', async (event) => {
    if (!isMainUiSender(event)) return { ok: false };
    try {
      for (const part of activeSessionPartitions) {
        const ses = part ? session.fromPartition(part) : session.defaultSession;
        await ses.clearCache().catch(() => {});
        if (typeof ses.clearCodeCaches === 'function') {
          await ses.clearCodeCaches({}).catch(() => {});
        }
      }
      return { ok: true };
    } catch {
      return { ok: false };
    }
  });

  ipcMain.handle('performance:get-hw-accel', (event) => {
    if (!isMainUiSender(event)) return { enabled: true };
    return { enabled: persistentSettings.hardwareAcceleration !== false };
  });

  ipcMain.handle('performance:set-hw-accel', (event, enabled) => {
    if (!isMainUiSender(event)) return { ok: false };
    persistentSettings.hardwareAcceleration = Boolean(enabled);
    savePersistentSettings();
    return { ok: true, enabled: persistentSettings.hardwareAcceleration };
  });

  const BROWSER_LANGUAGE_TITLES = {
    fa: 'مرورگر سپنج — Sepanj Browser',
    en: 'Sepanj Browser',
    prs: 'مرورگر سپنج — Sepanj Browser',
    tg: 'Браузери Сепанҷ — Sepanj Browser',
    pl: 'Przeglądarka Sepanj — Sepanj Browser',
    ru: 'Браузер Сепандж — Sepanj Browser',
    de: 'Sepanj-Browser',
    'az-IR': 'سپنج مرورگری — Sepanj Browser',
    ckb: 'وێبگەڕی سپەنج — Sepanj Browser',
    lrc: 'مرورگر سپنج — Sepanj Browser',
    bal: 'سپنج براؤزر — Sepanj Browser',
    glk: 'سپنج مرورگر — Sepanj Browser',
  };

  ipcMain.handle('browser:set-language', (event, lang) => {
    if (!isMainUiSender(event)) return { ok: false };
    const nextLang =
      typeof lang === 'string' && Object.prototype.hasOwnProperty.call(BROWSER_LANGUAGE_TITLES, lang)
        ? lang
        : null;
    if (!nextLang) return { ok: false };
    browserLanguage = nextLang;
    persistentSettings.language = nextLang;
    savePersistentSettings();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setTitle(BROWSER_LANGUAGE_TITLES[nextLang]);
    }
    return { ok: true, language: nextLang };
  });

  // Always-on-Top Mini Floating Window Mode
  ipcMain.handle('window:set-mini-mode', (event, opts) => {
    if (!isMainUiSender(event)) return { ok: false };
    return setMiniFloatingMode(opts || {});
  });

  ipcMain.handle('window:set-always-on-top', (event, enabled) => {
    if (!isMainUiSender(event)) return { ok: false };
    return setAlwaysOnTopPin(enabled);
  });

  ipcMain.handle('window:get-mini-state', (event) => {
    if (!isMainUiSender(event)) return { active: false, alwaysOnTop: false };
    return {
      active: miniWindowState.active,
      alwaysOnTop: miniWindowState.alwaysOnTop,
    };
  });

  ipcMain.handle('window:set-theme', (event, theme) => {
    if (!isMainUiSender(event)) return { ok: false };
    if (theme !== 'light' && theme !== 'dark') return { ok: false };
    const nextTheme = applyMainWindowTheme(theme);
    savePersistentSettings();
    return { ok: true, theme: nextTheme };
  });
}

// ============================================================================
// 7. LIFECYCLE: MAIN BROWSER STARTUP
// ============================================================================
app.whenReady().then(async () => {
  loadPersistentSettings();
  try {
    Menu.setApplicationMenu(null);
  } catch {}
  configureBrowserSession();
  registerIpcHandlers();

  autoUpdaterController = createAutoUpdaterController({
    app,
    ipcMain,
    shell,
    net,
    getMainWindow: () => mainWindow,
    isMainUiSender,
    isNationalMode: () => Boolean(browserConfig.nationalInternetMode),
    beforeInstall: () => {
      isInstallingUpdate = true;
      try {
        session.defaultSession.cookies.flushStore();
        session.defaultSession.flushStorageData();
      } catch (_) {}
    },
  });
  autoUpdaterController.registerIpc();

  try {
    announcementsController = createAnnouncementsController({
      app,
      ipcMain,
      shell,
      net,
      getMainWindow: () => mainWindow,
      isMainUiSender,
      isNationalMode: () => Boolean(browserConfig.nationalInternetMode),
    });
    announcementsController.registerIpc();
  } catch (err) {
    console.error('[Sepanj] Failed to initialize announcements:', err);
    announcementsController = null;
  }

  await createMainWindow();
  for (const arg of process.argv.slice(1)) {
    const fileUrl = resolveLaunchArgToFileUrl(arg);
    if (fileUrl) pendingLaunchFileUrls.push(fileUrl);
  }
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.once('did-finish-load', () => {
      while (pendingLaunchFileUrls.length > 0) {
        const nextFileUrl = pendingLaunchFileUrls.shift();
        if (nextFileUrl && mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('tabs:external-open', nextFileUrl);
        }
      }
    });
  }
  bootstrapExtensionsOnStartup().catch(() => {});
  if (!browserConfig.nationalInternetMode) {
    autoUpdaterController?.scheduleBackgroundCheck(7000);
    announcementsController?.scheduleBackgroundSync(4500);
  }
}).catch((err) => {
  console.error('[Sepanj] Fatal startup error:', err);
  try {
    dialog.showErrorBox(
      'خطای اجرای مرورگر سپنج',
      String((err && err.message) || err || 'Unknown startup error')
    );
  } catch {}
});

app.on('open-file', (event, filePath) => {
  event.preventDefault();
  const fileUrl = resolveLaunchArgToFileUrl(filePath);
  if (!fileUrl) return;
  if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.webContents.isLoading()) {
    mainWindow.webContents.send('tabs:external-open', fileUrl);
    mainWindow.focus();
  } else {
    pendingLaunchFileUrls.push(fileUrl);
  }
});

app.on('before-quit', (event) => {
  if (!mainWindow) return;

  try {
    const tabsSnapshot = Array.from(tabViews.entries())
      .filter(([, entry]) => !(entry?.partition && !entry.partition.startsWith('persist:')))
      .map(([id, entry]) => ({
        id,
        url: entry.url,
        sleeping: entry.sleeping,
        muted: entry.muted,
      }));
    fs.writeFileSync(getSessionFilePath(), JSON.stringify({ tabs: tabsSnapshot }, null, 2));
  } catch (_) {}

  if (isInstallingUpdate) {
    isQuitting = true;
    return;
  }

  if (!isQuitting) {
    event.preventDefault();
    isQuitting = true;

    const finalizeTasks = [];
    for (const part of activeSessionPartitions) {
      try {
        const ses = part ? session.fromPartition(part) : session.defaultSession;
        const isEphemeral = Boolean(part && !part.startsWith('persist:'));
        if (browserConfig.clearDataOnExit || isEphemeral) {
          finalizeTasks.push(ses.clearCache());
          finalizeTasks.push(
            ses.clearStorageData({
              storages: isEphemeral
                ? ['cookies', 'localstorage', 'indexdb', 'serviceworkers', 'cachestorage']
                : ['cookies', 'localstorage'],
            })
          );
        } else {
          finalizeTasks.push(ses.cookies.flushStore());
          finalizeTasks.push(Promise.resolve().then(() => ses.flushStorageData()));
        }
      } catch {}
    }

    const safetyTimeout = new Promise((resolve) => setTimeout(resolve, 1500));
    Promise.race([Promise.allSettled(finalizeTasks), safetyTimeout]).finally(() => {
      app.exit(0);
    });
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
