/**
 * Sepanj Browser — Chrome UI Preload Bridge (electron/preload-ui.cjs)
 * CommonJS (.cjs) so sandboxed Electron preload works seamlessly with "type": "module".
 * Exposes a clean typed IPC bridge between React UI and Electron's real Chromium WebContentsView tabs.
 */

'use strict';

const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('sepanjAPI', {
  isElectron: true,
  platform: process.platform,

  // Ganjoor Khayyam API & Translate API (fetched in main.js via Electron net.fetch to bypass CORS)
  getRandomRubai: () => ipcRenderer.invoke('ganjoor:random-rubai'),
  translateText: (text, targetLang, sourceLang) =>
    ipcRenderer.invoke('translate:text', { text, targetLang, sourceLang }),

  // Real Chromium WebContentsView Tabs & Navigation (workspace-partition aware)
  ensureTab: (tabId, url, partition) => ipcRenderer.invoke('tabs:ensure', { tabId, url, partition }),
  createTab: (url, partition) => ipcRenderer.invoke('tabs:create', { url, partition }),
  closeTab: (tabId) => ipcRenderer.invoke('tabs:close', tabId),
  selectTab: (tabId) => ipcRenderer.invoke('tabs:select', tabId),
  navigateTab: (tabId, url, partition) => ipcRenderer.invoke('tabs:navigate', { tabId, url, partition }),
  reloadTab: (tabId) => ipcRenderer.invoke('tabs:reload', tabId),
  goBack: (tabId) => ipcRenderer.invoke('tabs:back', tabId),
  goForward: (tabId) => ipcRenderer.invoke('tabs:forward', tabId),
  setTabMuted: (tabId, muted) => ipcRenderer.invoke('tabs:mute', { tabId, muted }),
  sleepTab: (tabId) => ipcRenderer.invoke('tabs:sleep', tabId),
  wakeTab: (tabId) => ipcRenderer.invoke('tabs:wake', tabId),
  captureTabPreview: (tabId) => ipcRenderer.invoke('tabs:capture-preview', tabId),
  openLocalFileDialog: () => ipcRenderer.invoke('dialog:open-local-file'),
  readPdfFile: (fileUrl) => ipcRenderer.invoke('pdf:read-file', fileUrl),
  fetchPdfUrl: (url, partition) => ipcRenderer.invoke('pdf:fetch-url', { url, partition }),
  savePdfFile: (fileUrl, bytes) => ipcRenderer.invoke('pdf:save-file', { fileUrl, bytes }),
  savePdfAs: (suggestedName, bytes) => ipcRenderer.invoke('pdf:save-as', { suggestedName, bytes }),
  getPathForFile: (file) => {
    try {
      if (webUtils && typeof webUtils.getPathForFile === 'function') {
        return webUtils.getPathForFile(file) || '';
      }
      return (file && typeof file.path === 'string' && file.path) || '';
    } catch {
      return '';
    }
  },

  // Live Tab Events (URL, Title, Loading, Back/Forward, New Tab Links)
  onTabUpdated: (cb) => {
    const handler = (_e, payload) => cb(payload);
    ipcRenderer.on('tabs:updated', handler);
    return () => ipcRenderer.removeListener('tabs:updated', handler);
  },
  onExternalOpen: (cb) => {
    const handler = (_e, url) => cb(url);
    ipcRenderer.on('tabs:external-open', handler);
    return () => ipcRenderer.removeListener('tabs:external-open', handler);
  },

  // Split View, Viewport Bounds & Modal Overlay Occlusion
  setSplitView: (primaryId, secondaryId, ratio) =>
    ipcRenderer.invoke('layout:split', { primaryId, secondaryId, ratio }),
  updateContentBounds: (bounds) => ipcRenderer.invoke('layout:bounds', bounds),
  setOverlayActive: (active) => ipcRenderer.invoke('layout:overlay', Boolean(active)),

  // Privacy, Data Saver, Spoofing & Force Dark
  updatePrivacyConfig: (config) => ipcRenderer.invoke('privacy:update', config),
  onDataSaved: (cb) => {
    const handler = (_e, payload) => cb(payload);
    ipcRenderer.on('privacy:data-saved', handler);
    return () => ipcRenderer.removeListener('privacy:data-saved', handler);
  },
  updateSpoofProfile: (profile) => ipcRenderer.invoke('spoof:update', profile),
  setForceDark: (enabled) => ipcRenderer.invoke('view:force-dark', enabled),
  clearBrowsingData: (options, partition) =>
    ipcRenderer.invoke('privacy:clear-data', { ...(options || {}), partition }),
  clearWorkspacePartition: (partition) =>
    ipcRenderer.invoke('workspace:clear-partition', partition),

  // Live Smart Media & Chrome-Style Site Permissions
  updateMediaConfig: (config) => ipcRenderer.invoke('media:update', config),
  updateSitePermission: (origin, permission, value) =>
    ipcRenderer.invoke('permissions:update-site', { origin, permission, value }),
  resetSitePermissions: (origin) => ipcRenderer.invoke('permissions:reset-site', origin),
  respondPermission: (requestId, decision) =>
    ipcRenderer.invoke('permission:respond', { requestId, decision }),
  onPermissionRequest: (cb) => {
    const handler = (_e, payload) => cb(payload);
    ipcRenderer.on('permission:request', handler);
    return () => ipcRenderer.removeListener('permission:request', handler);
  },

  // Screenshot & Direct Viewport / External Desktop Screen Recording
  captureScreenshot: (tabId) => ipcRenderer.invoke('capture:screenshot', tabId),
  captureViewportFrame: (options) => ipcRenderer.invoke('capture:viewport-frame', options),
  getDesktopSources: (options) => ipcRenderer.invoke('capture:desktop-sources', options),
  captureDesktopFrame: (options) => ipcRenderer.invoke('capture:desktop-frame', options),
  minimizeWindow: () => ipcRenderer.invoke('window:minimize'),

  // Find in Page & Zoom
  findInPage: (tabId, text, options) => ipcRenderer.invoke('view:find', { tabId, text, options }),
  stopFindInPage: (tabId) => ipcRenderer.invoke('view:stop-find', tabId),
  setZoomFactor: (tabId, factor) => ipcRenderer.invoke('view:zoom', { tabId, factor }),

  // Per-Tab Power Tools (Unlock Copy, Element Zapper, Video Speed + Force PiP, Timer Boost, Asset Grabber, Fake Network Stutter)
  updateTabTools: (tabId, patch) => ipcRenderer.invoke('tab-tools:update', { tabId, patch }),
  forceTabPip: (tabId) => ipcRenderer.invoke('tab-tools:force-pip', tabId),
  extractTabAssets: (tabId) => ipcRenderer.invoke('tab-tools:extract-assets', tabId),
  downloadAssetUrl: (url) => ipcRenderer.invoke('tab-tools:download-asset', url),
  extractTabArticle: (tabId) => ipcRenderer.invoke('tab-tools:extract-article', tabId),
  exportCleanPdf: (payload) => ipcRenderer.invoke('reader:export-pdf', payload),
  onZapperExited: (cb) => {
    const handler = (_e, payload) => cb(payload);
    ipcRenderer.on('tab-tools:zapper-exited', handler);
    return () => ipcRenderer.removeListener('tab-tools:zapper-exited', handler);
  },

  // Downloads
  pauseDownload: (id) => ipcRenderer.invoke('downloads:pause', id),
  resumeDownload: (id) => ipcRenderer.invoke('downloads:resume', id),
  cancelDownload: (id) => ipcRenderer.invoke('downloads:cancel', id),
  onDownloadUpdated: (cb) => {
    const handler = (_e, item) => cb(item);
    ipcRenderer.on('downloads:updated', handler);
    return () => ipcRenderer.removeListener('downloads:updated', handler);
  },

  // Chrome-Style Password Manager (Encrypted via OS safeStorage)
  listPasswords: () => ipcRenderer.invoke('passwords:list'),
  savePassword: (payload) => ipcRenderer.invoke('passwords:save', payload),
  deletePassword: (id) => ipcRenderer.invoke('passwords:delete', id),
  neverSavePassword: (origin) => ipcRenderer.invoke('passwords:never-save', origin),
  removeNeverSavePassword: (origin) => ipcRenderer.invoke('passwords:remove-never-save', origin),
  autofillActiveTab: (tabId, username, password) =>
    ipcRenderer.invoke('passwords:autofill-active', { tabId, username, password }),
  onPasswordSavePrompt: (cb) => {
    const handler = (_e, payload) => cb(payload);
    ipcRenderer.on('password:prompt-save', handler);
    return () => ipcRenderer.removeListener('password:prompt-save', handler);
  },

  // Chrome Extensions (.crx / Web Store / Unpacked / Real Extension Popups)
  installExtensionFromWebStore: (extensionIdOrUrl) =>
    ipcRenderer.invoke('extensions:install-store', extensionIdOrUrl),
  installExtensionFromCrx: (filePath) =>
    ipcRenderer.invoke('extensions:install-crx', filePath),
  installExtensionFromCrxDialog: () => ipcRenderer.invoke('extensions:install-crx-dialog'),
  loadUnpackedExtension: () => ipcRenderer.invoke('extensions:load-unpacked'),
  removeExtension: (id) => ipcRenderer.invoke('extensions:remove', id),
  toggleExtension: (id, enabled) => ipcRenderer.invoke('extensions:toggle', { id, enabled }),
  openExtensionPopup: (id) => ipcRenderer.invoke('extensions:open-popup', id),
  openExtensionOptions: (id) => ipcRenderer.invoke('extensions:open-options', id),
  listExtensions: () => ipcRenderer.invoke('extensions:list'),
  onExtensionsUpdated: (cb) => {
    const handler = (_e, list) => cb(list);
    ipcRenderer.on('extensions:updated', handler);
    return () => ipcRenderer.removeListener('extensions:updated', handler);
  },

  // Selection Quick Translate
  onTextSelected: (cb) => {
    const handler = (_e, text) => cb(text);
    ipcRenderer.on('guest:text-selected', handler);
    return () => ipcRenderer.removeListener('guest:text-selected', handler);
  },

  // Auto-Updater (GitHub Releases — NSIS in-place + Portable direct download)
  getUpdateState: () => ipcRenderer.invoke('updater:get-state'),
  checkForUpdates: () => ipcRenderer.invoke('updater:check'),
  downloadUpdate: () => ipcRenderer.invoke('updater:download'),
  installUpdate: () => ipcRenderer.invoke('updater:install'),
  openReleaseUrl: (url) => ipcRenderer.invoke('updater:open-release', url),
  onUpdateStatus: (cb) => {
    const handler = (_e, state) => cb(state);
    ipcRenderer.on('updater:status', handler);
    return () => ipcRenderer.removeListener('updater:status', handler);
  },

  // Remote Global Announcements (GitHub Raw / allowlisted HTTPS, paused in National Mode)
  getAnnouncementsState: () => ipcRenderer.invoke('announcements:get-state'),
  refreshAnnouncements: (force) => ipcRenderer.invoke('announcements:refresh', { force: Boolean(force) }),
  openAnnouncementUrl: (url) => ipcRenderer.invoke('announcements:open-url', url),
  onAnnouncementsUpdated: (cb) => {
    const handler = (_e, payload) => cb(payload);
    ipcRenderer.on('announcements:updated', handler);
    return () => ipcRenderer.removeListener('announcements:updated', handler);
  },

  // Rolling Class Replay Audio Stream & RAM/CPU Controls + Boss Key Shortcut
  onReplayAudioChunk: (cb) => {
    const handler = (_e, payload) => cb(payload);
    ipcRenderer.on('replay:audio-chunk', handler);
    return () => ipcRenderer.removeListener('replay:audio-chunk', handler);
  },
  onBossModeShortcut: (cb) => {
    const handler = () => cb();
    ipcRenderer.on('boss-mode:toggle', handler);
    return () => ipcRenderer.removeListener('boss-mode:toggle', handler);
  },
  reclaimMemory: () => ipcRenderer.invoke('performance:reclaim-ram'),
  getHardwareAcceleration: () => ipcRenderer.invoke('performance:get-hw-accel'),
  setHardwareAcceleration: (enabled) =>
    ipcRenderer.invoke('performance:set-hw-accel', Boolean(enabled)),

  // Offline Browser Language (Persian / English) & Unified Window Theme
  setLanguage: (lang) => ipcRenderer.invoke('browser:set-language', lang),
  setWindowTheme: (theme) => ipcRenderer.invoke('window:set-theme', theme),

  // Always-on-Top Mini Floating Window & Global Tab Trash Shortcut
  setMiniFloatingMode: (opts) => ipcRenderer.invoke('window:set-mini-mode', opts),
  setAlwaysOnTop: (enabled) => ipcRenderer.invoke('window:set-always-on-top', Boolean(enabled)),
  getMiniWindowState: () => ipcRenderer.invoke('window:get-mini-state'),
  onMiniWindowStateChanged: (cb) => {
    const handler = (_e, payload) => cb(payload);
    ipcRenderer.on('window:mini-state-changed', handler);
    return () => ipcRenderer.removeListener('window:mini-state-changed', handler);
  },
  onReopenClosedShortcut: (cb) => {
    const handler = () => cb();
    ipcRenderer.on('tabs:reopen-closed-shortcut', handler);
    return () => ipcRenderer.removeListener('tabs:reopen-closed-shortcut', handler);
  },
  onToggleMiniShortcut: (cb) => {
    const handler = () => cb();
    ipcRenderer.on('window:toggle-mini-shortcut', handler);
    return () => ipcRenderer.removeListener('window:toggle-mini-shortcut', handler);
  },

  // Dedicated In-App Print Preview & Native Printing
  getPrinters: () => ipcRenderer.invoke('print:get-printers'),
  printTab: (tabId, options) => ipcRenderer.invoke('print:execute-tab', { tabId, options }),
  saveTabAsPdf: (tabId, suggestedName, options) =>
    ipcRenderer.invoke('print:save-tab-pdf', { tabId, suggestedName, options }),
  printRenderedPages: (payload) => ipcRenderer.invoke('print:execute-images', payload),
  onPrintPreviewShortcut: (cb) => {
    const handler = () => cb();
    ipcRenderer.on('view:open-print-preview', handler);
    return () => ipcRenderer.removeListener('view:open-print-preview', handler);
  },
});
