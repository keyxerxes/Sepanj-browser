'use strict';

/**
 * Sepanj Browser — Network Privacy, Ad/Tracker Blocker, HTTPS-Only & SafeSearch Engine
 * CommonJS module compatible with bytenode-compiled Electron main.jsc.
 */

const DEFAULT_BLOCKED_DOMAINS = [
  'doubleclick.net',
  'googlesyndication.com',
  'googleadservices.com',
  'google-analytics.com',
  'googletagmanager.com',
  'connect.facebook.net',
  'ads.twitter.com',
  'analytics.tiktok.com',
  'adservice.google.com',
  'taboola.com',
  'outbrain.com',
  'popads.net',
  'popcash.net',
  'propellerads.com',
  'hotjar.com',
  'mixpanel.com',
  'scorecardresearch.com',
  'quantserve.com',
  'adnxs.com',
  'criteo.com',
  'pornhub.com',
  'xvideos.com',
  'xnxx.com',
  'redtube.com',
  'onlyfans.com',
  'bet365.com',
];

const NATIONAL_EXTERNAL_BLOCKED_DOMAINS = [
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'ajax.googleapis.com',
  'apis.google.com',
  'translate.googleapis.com',
  'clients2.google.com',
  'chromewebstore.google.com',
  'api.mymemory.translated.net',
  'api.duckduckgo.com',
  'html.duckduckgo.com',
  'cdnjs.cloudflare.com',
  'cdn.jsdelivr.net',
  'unpkg.com',
  'api.github.com',
  'platform.twitter.com',
  'connect.facebook.net',
];

const DANGEROUS_PROTOCOLS = new Set([
  'cmd:',
  'powershell:',
  'javascript:',
  'vbscript:',
  'ftp:',
  'shell:',
  'ms-msdt:',
  'search-ms:',
]);

function normalizeDomain(input) {
  return String(input || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .split(':')[0];
}

function isDangerousProtocol(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return DANGEROUS_PROTOCOLS.has(parsed.protocol.toLowerCase());
  } catch {
    const lower = String(rawUrl || '').trim().toLowerCase();
    return (
      lower.startsWith('cmd://') ||
      lower.startsWith('javascript:') ||
      lower.startsWith('vbscript:') ||
      lower.startsWith('powershell://') ||
      lower.startsWith('ftp://') ||
      lower.startsWith('shell:') ||
      lower.startsWith('ms-msdt:') ||
      lower.startsWith('search-ms:')
    );
  }
}

function matchesBlocklist(hostname, customDomains = []) {
  const host = normalizeDomain(hostname);
  if (!host) return { blocked: false, matchedRule: null };

  const allRules = [
    ...DEFAULT_BLOCKED_DOMAINS,
    ...customDomains.map(normalizeDomain).filter(Boolean),
  ];

  for (const rule of allRules) {
    if (host === rule || host.endsWith(`.${rule}`)) {
      return { blocked: true, matchedRule: rule };
    }
  }
  return { blocked: false, matchedRule: null };
}

function isLocalOrPrivateHost(hostname) {
  let host = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (host.startsWith('::ffff:')) {
    const mapped = host.slice('::ffff:'.length);
    const hexMatch = /^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(mapped);
    if (hexMatch) {
      const hi = parseInt(hexMatch[1], 16);
      const lo = parseInt(hexMatch[2], 16);
      host = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
    } else {
      host = mapped;
    }
  }
  if (
    host === 'localhost' ||
    host === '::1' ||
    host === '127.0.0.1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.startsWith('fe80:') ||
    host.startsWith('fc') ||
    host.startsWith('fd')
  ) {
    return true;
  }
  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (v4) {
    const a = Number(v4[1]);
    const b = Number(v4[2]);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 169 && b === 254) return true;
  }
  return false;
}

function upgradeToHttpsIfNeeded(rawUrl, httpsOnly = true) {
  if (!httpsOnly) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'http:' && !isLocalOrPrivateHost(parsed.hostname)) {
      parsed.protocol = 'https:';
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function enforceSafeSearchUrl(rawUrl, safeSearchEnabled = true) {
  if (!safeSearchEnabled) return null;
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();

    if (
      /(^|\.)google\.(com|ir|co\.[a-z]{2}|[a-z]{2,3})$/.test(host) &&
      parsed.pathname.startsWith('/search')
    ) {
      if (parsed.searchParams.get('safe') !== 'active') {
        parsed.searchParams.set('safe', 'active');
        return parsed.toString();
      }
    } else if ((host === 'bing.com' || host.endsWith('.bing.com')) && parsed.pathname.startsWith('/search')) {
      if (parsed.searchParams.get('adlt') !== 'strict') {
        parsed.searchParams.set('adlt', 'strict');
        return parsed.toString();
      }
    } else if (
      (host === 'duckduckgo.com' || host.endsWith('.duckduckgo.com')) &&
      (parsed.pathname === '/' || parsed.pathname.startsWith('/html')) &&
      parsed.searchParams.has('q')
    ) {
      if (parsed.searchParams.get('kp') !== '1') {
        parsed.searchParams.set('kp', '1');
        return parsed.toString();
      }
    } else if (
      (host === 'search.yahoo.com' || host.endsWith('.search.yahoo.com')) &&
      parsed.searchParams.has('p')
    ) {
      if (parsed.searchParams.get('vm') !== 'r') {
        parsed.searchParams.set('vm', 'r');
        return parsed.toString();
      }
    }
  } catch {
    return null;
  }
  return null;
}

function evaluateNetworkRequest(rawUrl, config = {}, resourceType = 'mainFrame', referrerUrl = '') {
  if (isDangerousProtocol(rawUrl)) {
    return { action: 'block', reason: 'dangerous-protocol', rule: rawUrl.split(':')[0] };
  }

  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { action: 'allow' };
  }

  if (parsed.protocol === 'file:') {
    const ref = String(referrerUrl || '').trim().toLowerCase();
    if (ref.startsWith('http://') || ref.startsWith('https://')) {
      return { action: 'block', reason: 'remote-file-access', rule: 'file:' };
    }
    return { action: 'allow' };
  }

  const customList = Array.isArray(config.customBlockedDomains) ? config.customBlockedDomains : [];
  if (Boolean(config.adAndTrackerBlocking)) {
    const match = matchesBlocklist(parsed.hostname, customList);
    if (match.blocked) {
      return { action: 'block', reason: 'blocklist', rule: match.matchedRule };
    }
  } else if (customList.length > 0) {
    const host = normalizeDomain(parsed.hostname);
    for (const rule of customList.map(normalizeDomain).filter(Boolean)) {
      if (host === rule || host.endsWith(`.${rule}`)) {
        return { action: 'block', reason: 'custom-blocklist', rule };
      }
    }
  }

  // National Internet Mode (شرایط نت ملی): block foreign CDNs, trackers, and foreign Google/GitHub APIs
  // immediately so domestic Iranian pages never hang for 30s waiting on unreachable external hosts.
  if (Boolean(config.nationalInternetMode) && !isLocalOrPrivateHost(parsed.hostname)) {
    const host = normalizeDomain(parsed.hostname);
    for (const rule of [...NATIONAL_EXTERNAL_BLOCKED_DOMAINS, ...DEFAULT_BLOCKED_DOMAINS]) {
      if (host === rule || host.endsWith(`.${rule}`)) {
        return { action: 'block', reason: 'national-internet', rule };
      }
    }
  }

  // Data Saver (بهینه‌سازی مصرف اینترنت): trim heavy background bandwidth without breaking core pages
  if (Boolean(config.dataSaverEnabled)) {
    const rt = String(resourceType || '').toLowerCase();
    const pathnameLower = parsed.pathname.toLowerCase();

    // 1. Block telemetry pings, beacons, and ad/tracker bloat even if manual ad-block is off
    if (rt === 'ping' || rt === 'cspreport') {
      return { action: 'block', reason: 'data-saver', rule: 'telemetry-ping', savedKb: 8 };
    }
    const trackerMatch = matchesBlocklist(parsed.hostname, []);
    if (trackerMatch.blocked) {
      return { action: 'block', reason: 'data-saver', rule: trackerMatch.matchedRule, savedKb: 42 };
    }

    // 2. Optional web-font blocking (uses fast local system/Vazirmatn fonts instead of heavy .woff2 files)
    if (
      config.dataSaverBlockWebFonts !== false &&
      (rt === 'font' || /\.(woff2?|ttf|otf|eot)(\?|$)/i.test(pathnameLower))
    ) {
      return { action: 'block', reason: 'data-saver', rule: 'web-font', savedKb: 68 };
    }

    // 3. Optional heavy image blocking (user opt-in; skips tiny favicons)
    if (
      Boolean(config.dataSaverBlockImages) &&
      rt === 'image' &&
      !pathnameLower.includes('favicon') &&
      !pathnameLower.endsWith('.ico')
    ) {
      return { action: 'block', reason: 'data-saver', rule: 'heavy-image', savedKb: 140 };
    }
  }

  const isNavigation =
    !resourceType || resourceType === 'mainFrame' || resourceType === 'subFrame';

  if (isNavigation) {
    if (Boolean(config.httpsOnly)) {
      const httpsRedirect = upgradeToHttpsIfNeeded(rawUrl, true);
      if (httpsRedirect) {
        return { action: 'redirect', redirectURL: httpsRedirect, reason: 'https-only' };
      }
    }

    if (Boolean(config.safeSearch)) {
      const safeRedirect = enforceSafeSearchUrl(rawUrl, true);
      if (safeRedirect) {
        return { action: 'redirect', redirectURL: safeRedirect, reason: 'safesearch' };
      }
    }
  }

  return { action: 'allow' };
}

function getNationalSearchUrl(rawQuery, engine = 'zarebin', safeSearch = true) {
  const q = encodeURIComponent(String(rawQuery || '').trim());
  const safeFlag = safeSearch ? '1' : '0';
  switch (engine) {
    case 'parsijoo':
      return `https://parsijoo.ir/web?q=${q}`;
    case 'gerdoo':
      return `https://gerdoo.me/search?q=${q}`;
    case 'local':
      return `sepanj://search?q=${q}&safe=${safeFlag}&national=1`;
    case 'zarebin':
    default:
      return `https://zarebin.ir/search?q=${q}`;
  }
}

module.exports = {
  DEFAULT_BLOCKED_DOMAINS,
  NATIONAL_EXTERNAL_BLOCKED_DOMAINS,
  DANGEROUS_PROTOCOLS,
  normalizeDomain,
  isDangerousProtocol,
  matchesBlocklist,
  upgradeToHttpsIfNeeded,
  enforceSafeSearchUrl,
  evaluateNetworkRequest,
  getNationalSearchUrl,
};
