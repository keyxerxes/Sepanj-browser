'use strict';

/**
 * Sepanj Browser — Chrome Extension (.crx / Chrome Web Store / Unpacked) Installer
 * CommonJS module compatible with bytenode-compiled Electron main.jsc.
 */

const fs = require('node:fs');
const path = require('node:path');

function extractChromeExtensionId(input) {
  const trimmed = String(input || '').trim();
  const directMatch = /^[a-p]{32}$/i.exec(trimmed);
  if (directMatch) return directMatch[0].toLowerCase();

  const urlMatch = /([a-p]{32})/i.exec(trimmed);
  return urlMatch ? urlMatch[1].toLowerCase() : null;
}

function stripCrxHeaderToZipBuffer(crxBuffer) {
  if (!Buffer.isBuffer(crxBuffer) || crxBuffer.length < 16) {
    throw new Error('Invalid CRX archive buffer');
  }
  const magic = crxBuffer.subarray(0, 4).toString('ascii');
  if (magic !== 'Cr24') {
    if (crxBuffer[0] === 0x50 && crxBuffer[1] === 0x4b) {
      return crxBuffer;
    }
    throw new Error('Unsupported CRX magic header');
  }

  const version = crxBuffer.readUInt32LE(4);
  if (version === 2) {
    if (crxBuffer.length < 16) {
      throw new Error('Truncated CRX2 header');
    }
    const publicKeyLength = crxBuffer.readUInt32LE(8);
    const signatureLength = crxBuffer.readUInt32LE(12);
    const zipOffset = 16 + publicKeyLength + signatureLength;
    if (zipOffset > crxBuffer.length) {
      throw new Error('Invalid CRX2 header lengths');
    }
    return crxBuffer.subarray(zipOffset);
  }
  if (version === 3) {
    if (crxBuffer.length < 12) {
      throw new Error('Truncated CRX3 header');
    }
    const headerSize = crxBuffer.readUInt32LE(8);
    const zipOffset = 12 + headerSize;
    if (zipOffset > crxBuffer.length) {
      throw new Error('Invalid CRX3 header size');
    }
    return crxBuffer.subarray(zipOffset);
  }
  throw new Error(`Unsupported CRX version: ${version}`);
}

function extractZipSafely(zipBuffer, destDir) {
  const resolvedDest = path.resolve(destDir);
  fs.mkdirSync(resolvedDest, { recursive: true });

  const MAX_ENTRIES = 2000;
  const MAX_UNCOMPRESSED_BYTES = 120 * 1024 * 1024;
  let totalUncompressed = 0;

  const AdmZip = require('adm-zip');
  const zip = new AdmZip(zipBuffer);
  const entries = zip.getEntries();
  if (entries.length > MAX_ENTRIES) {
    throw new Error('Extension archive exceeds maximum entry limit');
  }
  for (const entry of entries) {
    const entryName = String(entry.entryName || '')
      .replace(/\\/g, '/')
      .replace(/^\/+/, '');
    if (!entryName || entryName.includes('\0')) continue;
    const targetPath = path.resolve(resolvedDest, entryName);
    if (!targetPath.startsWith(resolvedDest + path.sep) && targetPath !== resolvedDest) {
      throw new Error(`Blocked unsafe archive path: ${entryName}`);
    }
    if (entry.isDirectory) {
      fs.mkdirSync(targetPath, { recursive: true });
    } else {
      const declaredSize = Number(entry.header?.size || 0);
      if (declaredSize > MAX_UNCOMPRESSED_BYTES || totalUncompressed + declaredSize > MAX_UNCOMPRESSED_BYTES) {
        throw new Error('Extension archive exceeds maximum extracted size limit');
      }
      const data = entry.getData();
      totalUncompressed += data.length;
      if (totalUncompressed > MAX_UNCOMPRESSED_BYTES) {
        throw new Error('Extension archive exceeds maximum extracted size limit');
      }
      fs.mkdirSync(path.dirname(targetPath), { recursive: true });
      fs.writeFileSync(targetPath, data);
    }
  }

  const manifestPath = path.join(resolvedDest, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error('Extension archive is missing manifest.json');
  }
  return JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
}

const CLEAN_CHROME_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36';

function loadLocaleMessages(extDir, defaultLocale) {
  const resolvedExt = path.resolve(extDir);
  const candidates = [defaultLocale, 'en', 'en_US', 'en-US', 'fa'].filter(Boolean);
  for (const loc of candidates) {
    const cleanLoc = String(loc).trim();
    if (!/^[A-Za-z0-9_-]{1,24}$/.test(cleanLoc)) continue;
    const msgFile = path.resolve(resolvedExt, '_locales', cleanLoc, 'messages.json');
    if (!msgFile.startsWith(resolvedExt + path.sep)) continue;
    if (fs.existsSync(msgFile)) {
      try {
        return JSON.parse(fs.readFileSync(msgFile, 'utf-8'));
      } catch {}
    }
  }
  return null;
}

function resolveManifestMessage(value, messages) {
  if (typeof value !== 'string') return '';
  if (!messages) return value;
  return value.replace(/__MSG_([A-Za-z0-9_@]+)__/g, (_match, key) => {
    const direct = messages[key]?.message;
    if (direct) return direct;
    const lowerKey = key.toLowerCase();
    for (const [k, v] of Object.entries(messages)) {
      if (k.toLowerCase() === lowerKey && v?.message) {
        return v.message;
      }
    }
    return _match;
  });
}

function readIconDataUrl(extDir, manifest) {
  const iconMap =
    (manifest.action && typeof manifest.action.default_icon === 'object' && manifest.action.default_icon) ||
    (manifest.browser_action &&
      typeof manifest.browser_action.default_icon === 'object' &&
      manifest.browser_action.default_icon) ||
    (manifest.icons && typeof manifest.icons === 'object' && manifest.icons) ||
    null;

  let relPath = '';
  if (typeof manifest.action?.default_icon === 'string') {
    relPath = manifest.action.default_icon;
  } else if (typeof manifest.browser_action?.default_icon === 'string') {
    relPath = manifest.browser_action.default_icon;
  } else if (iconMap) {
    const preferredSizes = ['48', '64', '32', '128', '16'];
    for (const size of preferredSizes) {
      if (iconMap[size]) {
        relPath = iconMap[size];
        break;
      }
    }
    if (!relPath) {
      const firstVal = Object.values(iconMap).find((v) => typeof v === 'string');
      if (firstVal) relPath = firstVal;
    }
  }

  if (!relPath) return '';
  const cleanedRel = relPath.replace(/^\/+/, '');
  const fullPath = path.resolve(extDir, cleanedRel);
  if (!fullPath.startsWith(path.resolve(extDir) + path.sep) || !fs.existsSync(fullPath)) {
    return '';
  }

  try {
    const stat = fs.statSync(fullPath);
    if (!stat.isFile() || stat.size > 512 * 1024) return '';
    const buf = fs.readFileSync(fullPath);
    const ext = path.extname(fullPath).toLowerCase();
    const mime =
      ext === '.svg'
        ? 'image/svg+xml'
        : ext === '.jpg' || ext === '.jpeg'
          ? 'image/jpeg'
          : ext === '.webp'
            ? 'image/webp'
            : 'image/png';
    return `data:${mime};base64,${buf.toString('base64')}`;
  } catch {
    return '';
  }
}

function readExtensionMetadata(extDir, fallbackId) {
  const resolvedDir = path.resolve(extDir);
  const manifestPath = path.join(resolvedDir, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error('Extension directory is missing manifest.json');
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
  const messages = loadLocaleMessages(resolvedDir, manifest.default_locale);

  const actionPopup =
    manifest.action?.default_popup ||
    manifest.browser_action?.default_popup ||
    manifest.page_action?.default_popup ||
    '';
  const optionsPage = manifest.options_ui?.page || manifest.options_page || '';

  return {
    id: fallbackId || path.basename(resolvedDir),
    name: resolveManifestMessage(manifest.name || fallbackId || 'Chrome Extension', messages),
    version: manifest.version || '1.0.0',
    description: resolveManifestMessage(manifest.description || '', messages),
    path: resolvedDir,
    manifestVersion: manifest.manifest_version || 3,
    permissions: Array.isArray(manifest.permissions) ? manifest.permissions : [],
    actionPopup: typeof actionPopup === 'string' ? actionPopup.replace(/^\/+/, '') : '',
    optionsPage: typeof optionsPage === 'string' ? optionsPage.replace(/^\/+/, '') : '',
    iconDataUrl: readIconDataUrl(resolvedDir, manifest),
  };
}

async function downloadCrxFromWebStore(
  extensionId,
  chromeVersion = '132.0.6834.83',
  fetchImpl = globalThis.fetch
) {
  const id = extractChromeExtensionId(extensionId);
  if (!id) throw new Error('Invalid Chrome Web Store extension ID or URL');

  const url =
    `https://clients2.google.com/service/update2/crx?response=redirect&prodversion=${encodeURIComponent(chromeVersion)}` +
    `&acceptformat=crx2,crx3&x=id%3D${encodeURIComponent(id)}%26uc`;

  const MAX_CRX_BYTES = 60 * 1024 * 1024;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetchImpl(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': CLEAN_CHROME_UA,
      },
    });
    if (!response.ok) {
      throw new Error(`Chrome Web Store download failed (${response.status})`);
    }
    const contentLen = Number(response.headers?.get?.('content-length') || 0);
    if (contentLen > MAX_CRX_BYTES) {
      throw new Error('Extension package exceeds maximum allowed size (60 MB)');
    }
    const arrayBuffer = await response.arrayBuffer();
    if (arrayBuffer.byteLength > MAX_CRX_BYTES) {
      throw new Error('Extension package exceeds maximum allowed size (60 MB)');
    }
    return { id, crxBuffer: Buffer.from(arrayBuffer) };
  } finally {
    clearTimeout(timeout);
  }
}

async function installCrxBuffer(crxBuffer, extensionsRootDir, preferredId) {
  const zipBuffer = stripCrxHeaderToZipBuffer(crxBuffer);
  const folderName = preferredId || `ext-${Date.now()}`;
  const targetDir = path.resolve(extensionsRootDir, folderName);
  if (!targetDir.startsWith(path.resolve(extensionsRootDir) + path.sep)) {
    throw new Error('Invalid extension folder path');
  }
  extractZipSafely(zipBuffer, targetDir);
  return readExtensionMetadata(targetDir, folderName);
}

module.exports = {
  extractChromeExtensionId,
  stripCrxHeaderToZipBuffer,
  extractZipSafely,
  readExtensionMetadata,
  downloadCrxFromWebStore,
  installCrxBuffer,
};
