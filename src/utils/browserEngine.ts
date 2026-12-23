import type {
  BrowserTab,
  PrivacySettings,
  SpoofProfile,
  WallpaperOption,
  ExtensionItem,
  BookmarkItem,
  BrowserLanguage,
} from '../types/browser';

export const WALLPAPER_OPTIONS: WallpaperOption[] = [
  {
    id: 'persian-dawn',
    name: 'سپیده‌دم کوهستان',
    url: './src/assets/images/wallpaper_persian_dawn_1796574724614.jpg',
    tone: 'light',
  },
  {
    id: 'minimal-dunes',
    name: 'کویر آرام',
    url: './src/assets/images/wallpaper_minimal_dunes_1796574726253.jpg',
    tone: 'light',
  },
  {
    id: 'twilight-lake',
    name: 'گرگ‌ومیش دریاچه',
    url: './src/assets/images/wallpaper_twilight_lake_1796574726349.jpg',
    tone: 'dark',
  },
  {
    id: 'pure-canvas',
    name: 'مینیمال ساده',
    url: null,
    previewClass: 'bg-gradient-to-br from-[#F8F9FB] via-[#EFF2F7] to-[#E5E9F2] dark:from-[#12151C] dark:via-[#161A24] dark:to-[#1C2130]',
    tone: 'light',
  },
];

export const SPOOF_PRESETS: SpoofProfile[] = [
  {
    id: 'native',
    label: 'پیش‌فرض واقعی مرورگر (کروم استاندارد — پیشنهادی)',
    userAgent: '',
    platform: '',
    chPlatform: '',
    platformVersion: '',
    brands: [],
  },
  {
    id: 'win11-chrome',
    label: 'Windows 11 + Chrome',
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36',
    platform: 'Win32',
    chPlatform: 'Windows',
    platformVersion: '15.0.0',
    brands: [
      { brand: 'Not A(Brand', version: '8' },
      { brand: 'Chromium', version: '132' },
      { brand: 'Google Chrome', version: '132' },
    ],
  },
  {
    id: 'macos-safari',
    label: 'macOS + Safari',
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7_2) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15',
    platform: 'MacIntel',
    chPlatform: 'macOS',
    platformVersion: '14.7.2',
    brands: [
      { brand: 'Safari', version: '18' },
      { brand: 'AppleWebKit', version: '605' },
    ],
  },
  {
    id: 'linux-firefox',
    label: 'Linux + Firefox',
    userAgent:
      'Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:134.0) Gecko/20100101 Firefox/134.0',
    platform: 'Linux x86_64',
    chPlatform: 'Linux',
    platformVersion: '6.8.0',
    brands: [{ brand: 'Firefox', version: '134' }],
  },
];

export const DEFAULT_BLOCKED_DOMAINS: string[] = [
  'doubleclick.net',
  'googlesyndication.com',
  'googleadservices.com',
  'google-analytics.com',
  'googletagmanager.com',
  'connect.facebook.net',
  'ads.twitter.com',
  'analytics.tiktok.com',
  'taboola.com',
  'outbrain.com',
  'popads.net',
  'popcash.net',
  'hotjar.com',
  'mixpanel.com',
  'criteo.com',
  'pornhub.com',
  'xvideos.com',
  'bet365.com',
];

export const DANGEROUS_PROTOCOLS = new Set([
  'file:',
  'cmd:',
  'powershell:',
  'javascript:',
  'vbscript:',
  'shell:',
  'ms-msdt:',
]);

export const DEFAULT_BOOKMARKS: BookmarkItem[] = [
  {
    id: 'bm-google',
    title: 'گوگل — جستجوی وب',
    url: 'https://www.google.com',
    createdAt: 1700000001000,
  },
  {
    id: 'bm-wikipedia',
    title: 'ویکی‌پدیا فارسی',
    url: 'https://fa.wikipedia.org',
    createdAt: 1700000002000,
  },
  {
    id: 'bm-ganjoor',
    title: 'گنجور — شعر فارسی',
    url: 'https://ganjoor.net/khayyam',
    createdAt: 1700000003000,
  },
  {
    id: 'bm-aparat',
    title: 'آپارات',
    url: 'https://www.aparat.com',
    createdAt: 1700000004000,
  },
];

export const DEFAULT_EXTENSIONS: ExtensionItem[] = [];

export function normalizeDomain(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .split(':')[0];
}

export interface NavigationResolution {
  status: 'ok' | 'blocked-protocol' | 'blocked-domain';
  url: string;
  displayTitle: string;
  upgradedHttps?: boolean;
  safeSearchApplied?: boolean;
  matchedRule?: string;
}

export interface ResolveNavigationOptions {
  useGoogleSearch?: boolean;
  lang?: BrowserLanguage;
}

export function resolveNavigationInput(
  rawInput: string,
  privacy: PrivacySettings,
  options: ResolveNavigationOptions = {}
): NavigationResolution {
  const isEn = options.lang === 'en';
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed === 'sepanj://newtab') {
    return { status: 'ok', url: 'sepanj://newtab', displayTitle: isEn ? 'New Tab' : 'تب جدید' };
  }

  // Internal pages
  if (trimmed.startsWith('sepanj://')) {
    if (trimmed.startsWith('sepanj://search')) {
      const parsedSearch = parseSepanjSearchUrl(trimmed);
      return {
        status: 'ok',
        url: trimmed,
        displayTitle: parsedSearch.query
          ? isEn
            ? `Search: ${parsedSearch.query}`
            : `جستجو: ${parsedSearch.query}`
          : isEn
            ? 'Web Search'
            : 'جستجو در وب',
        safeSearchApplied: parsedSearch.safeSearch,
      };
    }
    const internalTitles: Record<string, string> = isEn
      ? {
          'sepanj://newtab': 'New Tab',
          'sepanj://media-lab': 'Camera & Microphone Lab',
          'sepanj://identity-lab': 'Tab Persistence & Identity Lab',
          'sepanj://article': 'Sample Article & Tools Test',
        }
      : {
          'sepanj://newtab': 'تب جدید',
          'sepanj://media-lab': 'آزمایشگاه دوربین و میکروفون',
          'sepanj://identity-lab': 'آزمایشگاه پایداری تب و هویت',
          'sepanj://article': 'مقاله نمونه و تست ابزارها',
        };
    return {
      status: 'ok',
      url: trimmed,
      displayTitle: internalTitles[trimmed] || trimmed.replace('sepanj://', ''),
    };
  }

  // Block dangerous protocols immediately
  const lower = trimmed.toLowerCase();
  for (const proto of DANGEROUS_PROTOCOLS) {
    if (lower.startsWith(proto)) {
      return {
        status: 'blocked-protocol',
        url: trimmed,
        displayTitle: isEn ? 'Unsafe protocol blocked' : 'پروتکل ناامن مسدود شد',
        matchedRule: proto,
      };
    }
  }

  // Determine whether input is a URL or search query
  let targetUrl: string;
  let upgradedHttps = false;
  const isLocalHostInput =
    !trimmed.includes(' ') &&
    /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/.*|\?.*|#.*)?$/i.test(trimmed);
  const looksLikeDomain =
    !trimmed.includes(' ') &&
    /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}(:\d+)?(?:[/?#].*)?$/.test(
      trimmed
    );
  const looksLikeIpv4 =
    !trimmed.includes(' ') &&
    /^(?:\d{1,3}\.){3}\d{1,3}(:\d+)?(?:[/?#].*)?$/.test(trimmed);
  const looksLikeUrl =
    /^https?:\/\//i.test(trimmed) || isLocalHostInput || looksLikeDomain || looksLikeIpv4;

  if (looksLikeUrl) {
    if (/^http:\/\//i.test(trimmed)) {
      const isLocal = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::|\/|$)/i.test(trimmed);
      if (privacy.httpsOnly && !isLocal) {
        targetUrl = trimmed.replace(/^http:\/\//i, 'https://');
        upgradedHttps = true;
      } else {
        targetUrl = trimmed;
      }
    } else if (/^https:\/\//i.test(trimmed)) {
      targetUrl = trimmed;
    } else if (isLocalHostInput || looksLikeIpv4) {
      targetUrl = `http://${trimmed}`;
    } else {
      targetUrl = `https://${trimmed}`;
    }
  } else {
    if (options.useGoogleSearch) {
      const safeSuffix = privacy.safeSearch ? '&safe=active' : '';
      return {
        status: 'ok',
        url: `https://www.google.com/search?q=${encodeURIComponent(trimmed)}${safeSuffix}`,
        displayTitle: isEn ? `Search: ${trimmed}` : `جستجو: ${trimmed}`,
        safeSearchApplied: privacy.safeSearch,
      };
    }
    const safeFlag = privacy.safeSearch ? '1' : '0';
    return {
      status: 'ok',
      url: `sepanj://search?q=${encodeURIComponent(trimmed)}&safe=${safeFlag}`,
      displayTitle: isEn ? `Search: ${trimmed}` : `جستجو: ${trimmed}`,
      safeSearchApplied: privacy.safeSearch,
    };
  }

  // Check domain blocklist
  let parsed: URL;
  try {
    parsed = new URL(targetUrl);
  } catch {
    if (options.useGoogleSearch) {
      const safeSuffix = privacy.safeSearch ? '&safe=active' : '';
      return {
        status: 'ok',
        url: `https://www.google.com/search?q=${encodeURIComponent(trimmed)}${safeSuffix}`,
        displayTitle: isEn ? `Search: ${trimmed}` : `جستجو: ${trimmed}`,
        safeSearchApplied: privacy.safeSearch,
      };
    }
    const safeFlag = privacy.safeSearch ? '1' : '0';
    return {
      status: 'ok',
      url: `sepanj://search?q=${encodeURIComponent(trimmed)}&safe=${safeFlag}`,
      displayTitle: isEn ? `Search: ${trimmed}` : `جستجو: ${trimmed}`,
      safeSearchApplied: privacy.safeSearch,
    };
  }

  const host = normalizeDomain(parsed.hostname);
  const customBlocked = privacy.customBlockedDomains.map(normalizeDomain).filter(Boolean);
  const allBlocked = privacy.adAndTrackerBlocking
    ? [...DEFAULT_BLOCKED_DOMAINS, ...customBlocked]
    : customBlocked;
  const matched = allBlocked.find((rule) => host === rule || host.endsWith(`.${rule}`));
  if (matched) {
    return {
      status: 'blocked-domain',
      url: targetUrl,
      displayTitle: isEn ? `Blocked: ${host}` : `مسدود شد: ${host}`,
      matchedRule: matched,
    };
  }

  // Enforce SafeSearch on major search engine result pages only
  let safeSearchApplied = false;
  if (privacy.safeSearch) {
    const searchHost = parsed.hostname.toLowerCase().replace(/\.+$/, '');
    const isGoogleHost = /(^|\.)google\.(com|[a-z]{2}|co\.[a-z]{2}|com\.[a-z]{2})$/.test(searchHost);
    const isBingHost = searchHost === 'bing.com' || searchHost.endsWith('.bing.com');
    const isDdgHost = searchHost === 'duckduckgo.com' || searchHost.endsWith('.duckduckgo.com');
    if (isGoogleHost && parsed.pathname.startsWith('/search')) {
      parsed.searchParams.set('safe', 'active');
      safeSearchApplied = true;
    } else if (isBingHost && parsed.pathname.startsWith('/search')) {
      parsed.searchParams.set('adlt', 'strict');
      safeSearchApplied = true;
    } else if (
      isDdgHost &&
      (parsed.pathname === '/' || parsed.pathname.startsWith('/html')) &&
      parsed.searchParams.has('q')
    ) {
      parsed.searchParams.set('kp', '1');
      safeSearchApplied = true;
    }
    targetUrl = parsed.toString();
  }

  return {
    status: 'ok',
    url: targetUrl,
    displayTitle: parsed.hostname.replace(/^www\./, ''),
    upgradedHttps,
    safeSearchApplied,
  };
}

export function extractChromeStoreId(input: string): string | null {
  const trimmed = input.trim();
  const match = /([a-p]{32})/i.exec(trimmed);
  return match ? match[1].toLowerCase() : null;
}

export function createNewTab(
  url = 'sepanj://newtab',
  title = 'تب جدید',
  pinned = false
): BrowserTab {
  return {
    id: `tab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    url,
    pinned,
    muted: false,
    sleeping: false,
    history: [url],
    historyIndex: 0,
    zoom: 1,
    lastActiveAt: Date.now(),
  };
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let val = bytes;
  let i = 0;
  while (val >= 1024 && i < units.length - 1) {
    val /= 1024;
    i += 1;
  }
  return `${val.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function formatTimerSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Selects a tab while guaranteeing activeTabId and splitTabId never duplicate the same tab.
 * If the user selects the tab currently shown in the secondary split pane, the two panes swap cleanly.
 */
export function selectTabWithSplitGuard(
  activeTabId: string,
  splitTabId: string | null,
  targetTabId: string
): { activeTabId: string; splitTabId: string | null } {
  if (targetTabId === activeTabId) {
    return {
      activeTabId,
      splitTabId: splitTabId === activeTabId ? null : splitTabId,
    };
  }
  if (splitTabId && targetTabId === splitTabId) {
    return {
      activeTabId: targetTabId,
      splitTabId: activeTabId,
    };
  }
  return {
    activeTabId: targetTabId,
    splitTabId,
  };
}

/**
 * Appends a URL to a tab's navigation history without pushing consecutive duplicate entries.
 */
export function appendTabHistory(
  history: string[],
  historyIndex: number,
  nextUrl: string
): { history: string[]; historyIndex: number } {
  const truncated = history.slice(0, historyIndex + 1);
  if (truncated[truncated.length - 1] === nextUrl) {
    return {
      history: truncated,
      historyIndex: Math.max(0, truncated.length - 1),
    };
  }
  const updated = [...truncated, nextUrl];
  return {
    history: updated,
    historyIndex: updated.length - 1,
  };
}

/**
 * Validates and normalizes a user-supplied custom blocked domain.
 */
export function validateCustomBlockedDomain(
  rawInput: string,
  existingDomains: string[],
  lang: BrowserLanguage = 'fa'
): { ok: true; domain: string } | { ok: false; error: string } {
  const isEn = lang === 'en';
  const cleaned = normalizeDomain(rawInput);
  if (!cleaned) {
    return {
      ok: false,
      error: isEn ? 'Please enter a valid domain.' : 'لطفاً یک دامنه معتبر وارد کنید.',
    };
  }
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(cleaned)) {
    return {
      ok: false,
      error: isEn
        ? 'Invalid domain format (e.g., example.com).'
        : 'فرمت دامنه معتبر نیست (مثلاً example.com).',
    };
  }
  if (existingDomains.includes(cleaned)) {
    return {
      ok: false,
      error: isEn
        ? 'This domain is already in the blocklist.'
        : 'این دامنه قبلاً به لیست سیاه اضافه شده است.',
    };
  }
  return { ok: true, domain: cleaned };
}

/**
 * Extracts query and safeSearch flag from an internal sepanj://search URL.
 */
export function parseSepanjSearchUrl(url: string): { query: string; safeSearch: boolean } {
  const idx = url.indexOf('?');
  if (idx === -1) return { query: '', safeSearch: true };
  const params = new URLSearchParams(url.slice(idx + 1));
  const query = (params.get('q') || '').trim();
  const safeParam = params.get('safe');
  const safeSearch = safeParam !== '0' && safeParam !== 'false';
  return { query, safeSearch };
}

