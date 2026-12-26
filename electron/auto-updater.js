'use strict';

/**
 * Sepanj Browser — Auto-Updater Controller (electron/auto-updater.js)
 * Connects to GitHub Releases (keyxerxes/sepanj-browser) via electron-updater.
 *
 * Behavior (User-Confirmed Method 1):
 *  - Checks silently in background on packaged NSIS/Portable startup.
 *  - NSIS builds: notifies renderer -> user clicks Download -> live progress -> user clicks Restart & Install.
 *  - Portable builds: never attempts in-place update; notifies user with direct GitHub Releases link.
 *  - Unsigned Windows builds rely on latest.yml + sha512 checksum (verifyUpdateCodeSignature: false).
 */

const GITHUB_OWNER = 'keyxerxes';
const GITHUB_REPO = 'sepanj-browser';
const RELEASES_PAGE_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
const RELEASES_API_URL = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
const ALLOWED_RELEASE_PREFIX = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/`;

function isPortableBuild(env = process.env) {
  if (!env) return false;
  return Boolean(
    (typeof env.PORTABLE_EXECUTABLE_FILE === 'string' && env.PORTABLE_EXECUTABLE_FILE.trim()) ||
      (typeof env.PORTABLE_EXECUTABLE_DIR === 'string' && env.PORTABLE_EXECUTABLE_DIR.trim())
  );
}

function parseSemver(raw) {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().replace(/^v/i, '');
  const match = cleaned.match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/);
  if (!match) return null;
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4] ? match[4].split('.') : [],
  };
}

function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa && !pb) return 0;
  if (!pa) return -1;
  if (!pb) return 1;

  if (pa.major !== pb.major) return pa.major > pb.major ? 1 : -1;
  if (pa.minor !== pb.minor) return pa.minor > pb.minor ? 1 : -1;
  if (pa.patch !== pb.patch) return pa.patch > pb.patch ? 1 : -1;

  if (pa.prerelease.length === 0 && pb.prerelease.length === 0) return 0;
  if (pa.prerelease.length === 0) return 1;
  if (pb.prerelease.length === 0) return -1;

  const maxLen = Math.max(pa.prerelease.length, pb.prerelease.length);
  for (let i = 0; i < maxLen; i += 1) {
    const idA = pa.prerelease[i];
    const idB = pb.prerelease[i];
    if (idA === undefined) return -1;
    if (idB === undefined) return 1;
    if (idA === idB) continue;

    const numA = /^\d+$/.test(idA);
    const numB = /^\d+$/.test(idB);
    if (numA && numB) {
      return Number(idA) > Number(idB) ? 1 : -1;
    }
    if (numA !== numB) {
      return numA ? -1 : 1;
    }
    return idA > idB ? 1 : -1;
  }
  return 0;
}

function incrementPatchVersion(raw) {
  const parsed = parseSemver(raw);
  if (!parsed) return '1.0.1';
  return `${parsed.major}.${parsed.minor}.${parsed.patch + 1}`;
}

function normalizeVersionTag(raw) {
  const parsed = parseSemver(raw);
  if (!parsed) return null;
  const pre = parsed.prerelease.length > 0 ? `-${parsed.prerelease.join('.')}` : '';
  return `${parsed.major}.${parsed.minor}.${parsed.patch}${pre}`;
}

function computeNextReleaseVersion(currentVersion, existingTags = []) {
  const normalizedCurrent = normalizeVersionTag(currentVersion) || '1.0.0';
  const existingSet = new Set();
  let maxVersion = normalizedCurrent;

  for (const tag of Array.isArray(existingTags) ? existingTags : []) {
    const norm = normalizeVersionTag(tag);
    if (!norm) continue;
    existingSet.add(norm);
    if (compareSemver(norm, maxVersion) > 0) {
      maxVersion = norm;
    }
  }

  if (!existingSet.has(normalizedCurrent) && compareSemver(normalizedCurrent, maxVersion) >= 0) {
    return {
      version: normalizedCurrent,
      bumped: false,
      tag: `v${normalizedCurrent}`,
    };
  }

  let candidate = incrementPatchVersion(maxVersion);
  while (existingSet.has(candidate)) {
    candidate = incrementPatchVersion(candidate);
  }
  return {
    version: candidate,
    bumped: candidate !== normalizedCurrent,
    tag: `v${candidate}`,
  };
}

function isAllowedReleaseUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'github.com' &&
      parsed.href.startsWith(ALLOWED_RELEASE_PREFIX)
    );
  } catch {
    return false;
  }
}

function pickPortableReleaseAsset(releaseData) {
  if (!releaseData || typeof releaseData !== 'object') {
    return RELEASES_PAGE_URL;
  }
  const assets = Array.isArray(releaseData.assets) ? releaseData.assets : [];

  const portableExe = assets.find(
    (asset) =>
      asset &&
      typeof asset.name === 'string' &&
      /portable/i.test(asset.name) &&
      /\.exe$/i.test(asset.name) &&
      isAllowedReleaseUrl(asset.browser_download_url)
  );
  if (portableExe) return portableExe.browser_download_url;

  const fallbackExe = assets.find(
    (asset) =>
      asset &&
      typeof asset.name === 'string' &&
      /\.exe$/i.test(asset.name) &&
      !/setup/i.test(asset.name) &&
      isAllowedReleaseUrl(asset.browser_download_url)
  );
  if (fallbackExe) return fallbackExe.browser_download_url;

  if (isAllowedReleaseUrl(releaseData.html_url)) {
    return releaseData.html_url;
  }
  return RELEASES_PAGE_URL;
}

function normalizeReleaseNotes(notes) {
  if (!notes) return '';
  let text = '';
  if (typeof notes === 'string') {
    text = notes;
  } else if (Array.isArray(notes)) {
    text = notes
      .map((item) => (item && typeof item.note === 'string' ? item.note : ''))
      .filter(Boolean)
      .join('\n\n');
  }
  const cleaned = text
    .replace(/\r\n/g, '\n')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
    .replace(/<[^>]{0,200}>/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return cleaned.length > 12000 ? `${cleaned.slice(0, 11997)}...` : cleaned;
}

function formatUpdaterErrorMessage(err) {
  const msg = String((err && err.message) || err || '');
  if (/404|No published versions|Cannot find latest\.yml/i.test(msg)) {
    return 'هنوز نسخه منتشرشده‌ای در GitHub Releases برای این سیستم‌عامل پیدا نشد.';
  }
  if (/ERR_INTERNET_DISCONNECTED|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|fetch failed|network/i.test(msg)) {
    return 'ارتباط با سرور گیت‌هاب برقرار نشد. اتصال اینترنت خود را بررسی کنید.';
  }
  return 'خطا در بررسی یا دانلود به‌روزرسانی. لطفاً کمی بعد دوباره تلاش کنید.';
}

function createAutoUpdaterController({
  app,
  ipcMain,
  shell,
  net,
  getMainWindow,
  isMainUiSender,
  beforeInstall,
  isNationalMode,
}) {
  const isPortable = isPortableBuild(process.env);
  const currentVersion =
    typeof app.getVersion === 'function' ? app.getVersion() : '1.3.0';
  const isPackaged = Boolean(app.isPackaged);

  let autoUpdater = null;
  if (!isPortable && isPackaged) {
    try {
      const updaterPkg = require('electron-updater');
      autoUpdater = updaterPkg && updaterPkg.autoUpdater ? updaterPkg.autoUpdater : null;
    } catch {
      autoUpdater = null;
    }
  }

  let state = {
    status: 'idle',
    currentVersion,
    latestVersion: null,
    releaseNotes: '',
    isPortable,
    downloadUrl: RELEASES_PAGE_URL,
    percent: 0,
    bytesPerSecond: 0,
    transferred: 0,
    total: 0,
    errorMessage: '',
    manual: false,
    checkedAt: null,
    isPackaged,
  };

  let inFlightCheck = false;
  let inFlightDownload = false;
  let startupTimer = null;

  function emitState(patch = {}) {
    state = { ...state, ...patch };
    const win = typeof getMainWindow === 'function' ? getMainWindow() : null;
    if (win && !win.isDestroyed() && win.webContents && !win.webContents.isDestroyed()) {
      win.webContents.send('updater:status', state);
    }
    return state;
  }

  if (autoUpdater) {
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.allowPrerelease = false;
    autoUpdater.allowDowngrade = false;
    autoUpdater.disableDifferentialDownload = false;
    autoUpdater.disableWebInstaller = false;
    autoUpdater.logger = null;

    try {
      autoUpdater.setFeedURL({
        provider: 'github',
        owner: GITHUB_OWNER,
        repo: GITHUB_REPO,
        releaseType: 'release',
      });
    } catch {
      // Fallback to embedded app-update.yml if setFeedURL is overridden
    }

    autoUpdater.on('checking-for-update', () => {
      emitState({ status: 'checking', errorMessage: '' });
    });

    autoUpdater.on('update-available', (info) => {
      const nextVer = normalizeVersionTag(info && info.version) || (info && info.version) || null;
      const releaseUrl = nextVer
        ? `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/tag/v${nextVer}`
        : RELEASES_PAGE_URL;
      if (autoUpdater.autoDownload) {
        inFlightDownload = true;
      }
      emitState({
        status: 'available',
        latestVersion: nextVer,
        releaseNotes: normalizeReleaseNotes(info && info.releaseNotes),
        downloadUrl: isAllowedReleaseUrl(releaseUrl) ? releaseUrl : RELEASES_PAGE_URL,
        percent: 0,
        bytesPerSecond: 0,
        transferred: 0,
        total: 0,
        errorMessage: '',
        checkedAt: Date.now(),
      });
    });

    autoUpdater.on('update-not-available', () => {
      inFlightDownload = false;
      emitState({
        status: 'not-available',
        errorMessage: '',
        checkedAt: Date.now(),
      });
    });

    autoUpdater.on('download-progress', (progress) => {
      inFlightDownload = true;
      const pct = Math.max(0, Math.min(100, Number((progress && progress.percent) || 0)));
      emitState({
        status: 'downloading',
        percent: Number(pct.toFixed(1)),
        bytesPerSecond: Number((progress && progress.bytesPerSecond) || 0),
        transferred: Number((progress && progress.transferred) || 0),
        total: Number((progress && progress.total) || 0),
        errorMessage: '',
      });
    });

    autoUpdater.on('update-downloaded', (info) => {
      inFlightDownload = false;
      const nextVer =
        normalizeVersionTag(info && info.version) || state.latestVersion || null;
      emitState({
        status: 'downloaded',
        latestVersion: nextVer,
        releaseNotes:
          normalizeReleaseNotes(info && info.releaseNotes) || state.releaseNotes,
        percent: 100,
        errorMessage: '',
        checkedAt: Date.now(),
      });
    });

    autoUpdater.on('error', (err) => {
      inFlightDownload = false;
      inFlightCheck = false;
      emitState({
        status: 'error',
        errorMessage: formatUpdaterErrorMessage(err),
        checkedAt: Date.now(),
      });
    });
  }

  async function checkViaGitHubApi({ manual = false } = {}) {
    emitState({ status: 'checking', manual, errorMessage: '' });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const fetcher = net && typeof net.fetch === 'function' ? net.fetch.bind(net) : fetch;
      const res = await fetcher(RELEASES_API_URL, {
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': `Sepanj-Browser/${currentVersion}`,
        },
        signal: controller.signal,
      });

      if (res.status === 404) {
        return emitState({
          status: 'not-available',
          manual,
          errorMessage: '',
          checkedAt: Date.now(),
        });
      }

      if (!res.ok) {
        throw new Error(`GitHub API HTTP ${res.status}`);
      }

      const data = await res.json();
      const rawTag = (data && (data.tag_name || data.name)) || '';
      const latestVersion = normalizeVersionTag(rawTag);

      if (latestVersion && compareSemver(latestVersion, currentVersion) > 0) {
        const downloadUrl = pickPortableReleaseAsset(data);
        return emitState({
          status: 'available',
          manual,
          latestVersion,
          releaseNotes: normalizeReleaseNotes(data && data.body),
          downloadUrl,
          isPortable: true,
          errorMessage: '',
          checkedAt: Date.now(),
        });
      }

      return emitState({
        status: 'not-available',
        manual,
        latestVersion: latestVersion || currentVersion,
        errorMessage: '',
        checkedAt: Date.now(),
      });
    } catch (err) {
      return emitState({
        status: 'error',
        manual,
        errorMessage: formatUpdaterErrorMessage(err),
        checkedAt: Date.now(),
      });
    } finally {
      clearTimeout(timer);
    }
  }

  async function checkForUpdates({ manual = false } = {}) {
    if (typeof isNationalMode === 'function' && isNationalMode()) {
      if (!manual) return state;
      return emitState({
        status: 'error',
        manual: true,
        errorMessage:
          'در حالت «شرایط نت ملی»، بررسی به‌روزرسانی از سرور گیت‌هاب متوقف است تا هیچ ارتباط خارجی برقرار نشود.',
        checkedAt: Date.now(),
      });
    }
    if (inFlightCheck || inFlightDownload) {
      return state;
    }
    inFlightCheck = true;
    try {
      if (isPortable || !autoUpdater) {
        return await checkViaGitHubApi({ manual });
      }
      emitState({ status: 'checking', manual, errorMessage: '' });
      await autoUpdater.checkForUpdates();
      return state;
    } catch (err) {
      return emitState({
        status: 'error',
        manual,
        errorMessage: formatUpdaterErrorMessage(err),
        checkedAt: Date.now(),
      });
    } finally {
      inFlightCheck = false;
    }
  }

  async function openReleaseUrl(rawUrl) {
    const candidate = isAllowedReleaseUrl(rawUrl)
      ? rawUrl
      : isAllowedReleaseUrl(state.downloadUrl)
        ? state.downloadUrl
        : RELEASES_PAGE_URL;
    await shell.openExternal(candidate);
    return { ok: true, url: candidate };
  }

  async function downloadUpdate() {
    if (typeof isNationalMode === 'function' && isNationalMode()) {
      return {
        ok: false,
        error: 'در حالت «شرایط نت ملی»، دانلود از گیت‌هاب متوقف شده است.',
      };
    }
    if (isPortable || !autoUpdater) {
      return openReleaseUrl(state.downloadUrl);
    }
    if (inFlightDownload) return { ok: true, alreadyDownloading: true };
    if (state.status !== 'available' && state.status !== 'error') {
      return { ok: false, error: 'نسخه جدیدی برای دانلود در دسترس نیست.' };
    }

    inFlightDownload = true;
    emitState({ status: 'downloading', percent: 0, errorMessage: '' });
    try {
      await autoUpdater.downloadUpdate();
      return { ok: true };
    } catch (err) {
      inFlightDownload = false;
      emitState({
        status: 'error',
        errorMessage: formatUpdaterErrorMessage(err),
      });
      return { ok: false, error: state.errorMessage };
    }
  }

  function installUpdate() {
    if (isPortable || !autoUpdater || state.status !== 'downloaded') {
      return { ok: false, error: 'به‌روزرسانی دانلودشده‌ای برای نصب آماده نیست.' };
    }
    emitState({ status: 'installing', percent: 100, errorMessage: '' });
    if (typeof beforeInstall === 'function') {
      try {
        beforeInstall();
      } catch {
        // Proceed with quitAndInstall even if cleanup throws
      }
    }
    const timer = setTimeout(() => {
      autoUpdater.quitAndInstall(true, true);
    }, 120);
    if (typeof timer.unref === 'function') {
      timer.unref();
    }
    return { ok: true };
  }

  function isAllowedSender(event) {
    return typeof isMainUiSender === 'function' ? Boolean(isMainUiSender(event)) : true;
  }

  function registerIpc() {
    ipcMain.handle('updater:get-state', (event) => (isAllowedSender(event) ? state : null));
    ipcMain.handle('updater:check', (event) =>
      isAllowedSender(event) ? checkForUpdates({ manual: true }) : { ok: false, error: 'Unauthorized' }
    );
    ipcMain.handle('updater:download', (event) =>
      isAllowedSender(event) ? downloadUpdate() : { ok: false, error: 'Unauthorized' }
    );
    ipcMain.handle('updater:install', (event) =>
      isAllowedSender(event) ? installUpdate() : { ok: false, error: 'Unauthorized' }
    );
    ipcMain.handle('updater:open-release', (event, url) =>
      isAllowedSender(event) ? openReleaseUrl(url) : { ok: false, error: 'Unauthorized' }
    );
  }

  function scheduleBackgroundCheck(delayMs = 7000) {
    if (!isPackaged || startupTimer) return;
    if (typeof isNationalMode === 'function' && isNationalMode()) return;
    startupTimer = setTimeout(() => {
      startupTimer = null;
      if (typeof isNationalMode === 'function' && isNationalMode()) return;
      checkForUpdates({ manual: false }).catch(() => {});
    }, delayMs);
    if (typeof startupTimer.unref === 'function') {
      startupTimer.unref();
    }
  }

  return {
    registerIpc,
    scheduleBackgroundCheck,
    checkForUpdates,
    downloadUpdate,
    installUpdate,
    openReleaseUrl,
    getState: () => state,
  };
}

module.exports = {
  GITHUB_OWNER,
  GITHUB_REPO,
  RELEASES_PAGE_URL,
  RELEASES_API_URL,
  isPortableBuild,
  parseSemver,
  compareSemver,
  incrementPatchVersion,
  normalizeVersionTag,
  computeNextReleaseVersion,
  isAllowedReleaseUrl,
  pickPortableReleaseAsset,
  normalizeReleaseNotes,
  formatUpdaterErrorMessage,
  createAutoUpdaterController,
};
