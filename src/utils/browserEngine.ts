import type {
  BrowserTab,
  PrivacySettings,
  SpoofProfile,
  WallpaperOption,
  ExtensionItem,
  BookmarkItem,
  BrowserLanguage,
  NationalSearchEngine,
} from '../types/browser';
import { getBaseFallbackLanguage } from '../i18n/extraLanguages';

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
  'cmd:',
  'powershell:',
  'javascript:',
  'vbscript:',
  'shell:',
  'ms-msdt:',
  'search-ms:',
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

export const NATIONAL_SEARCH_ENGINES: ReadonlyArray<{
  id: NationalSearchEngine;
  nameFa: string;
  nameEn: string;
  domain: string;
  descFa: string;
  descEn: string;
}> = [
  {
    id: 'zarebin',
    nameFa: 'ذره‌بین (پیشنهادی)',
    nameEn: 'Zarebin (Recommended)',
    domain: 'zarebin.ir',
    descFa: 'جستجوگر بومی ایران با دسترسی کامل روی شبکه ملی اطلاعات',
    descEn: 'Domestic Iranian web search engine accessible on National Internet',
  },
  {
    id: 'parsijoo',
    nameFa: 'پارسی‌جو',
    nameEn: 'Parsijoo',
    domain: 'parsijoo.ir',
    descFa: 'موتور جستجوی فارسی بومی برای وب، خبر و تصویر',
    descEn: 'Persian domestic search engine for web, news, and media',
  },
  {
    id: 'gerdoo',
    nameFa: 'گردو',
    nameEn: 'Gerdoo',
    domain: 'gerdoo.me',
    descFa: 'جویشگر ایرانی سریع و سازگار با نت ملی',
    descEn: 'Fast Iranian search engine compatible with National Internet',
  },
  {
    id: 'local',
    nameFa: 'جستجوی آفلاین سپنج',
    nameEn: 'Sepanj Local Search',
    domain: 'sepanj://search',
    descFa: 'بدون هیچ اتصال خارجی — جستجوی داخلی همراه با میانبرهای بومی',
    descEn: '100% local offline search & domestic directory with zero external requests',
  },
];

export const NATIONAL_QUICK_LINKS: ReadonlyArray<{
  labelFa: string;
  labelEn: string;
  url: string;
  kind: 'search' | 'video' | 'map' | 'book';
}> = [
  { labelFa: 'ذره‌بین', labelEn: 'Zarebin', url: 'https://zarebin.ir', kind: 'search' },
  { labelFa: 'پارسی‌جو', labelEn: 'Parsijoo', url: 'https://parsijoo.ir', kind: 'book' },
  { labelFa: 'آپارات', labelEn: 'Aparat', url: 'https://www.aparat.com', kind: 'video' },
  { labelFa: 'نقشه نشان', labelEn: 'Neshan Map', url: 'https://neshan.org', kind: 'map' },
];

export function buildNationalSearchUrl(
  query: string,
  engine: NationalSearchEngine = 'zarebin',
  safeSearch = true
): string {
  const q = encodeURIComponent(query.trim());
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

export type RenderableMediaKind =
  | 'pdf'
  | 'image'
  | 'video'
  | 'audio'
  | 'text'
  | 'html'
  | 'other';

function safeDecodeURIComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function stripWrappingQuotes(raw: string): string {
  const trimmed = raw.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function encodePosixFileSegments(posixPath: string, keepDriveColon = false): string {
  const parts = posixPath.split('/');
  return parts
    .map((seg, idx) => {
      if (!seg) return '';
      if (keepDriveColon && idx === 1 && /^[a-zA-Z]:$/.test(seg)) {
        return `${seg[0].toUpperCase()}:`;
      }
      return encodeURIComponent(safeDecodeURIComponent(seg));
    })
    .join('/');
}

/**
 * Converts a local filesystem path (Windows drive, UNC, POSIX absolute path)
 * or an unnormalized file:// URL into a canonical Chromium-ready file:/// URL.
 */
export function localPathToFileUrl(rawInput: string): string | null {
  const cleaned = stripWrappingQuotes(String(rawInput || ''));
  if (!cleaned) return null;

  // 1. Existing file:// URL
  if (/^file:/i.test(cleaned)) {
    let rest = cleaned.slice(5);
    // Split off ?query or #hash suffix cleanly
    const suffixMatch = /([?#].*)$/.exec(rest);
    const suffix = suffixMatch ? suffixMatch[1] : '';
    if (suffix) rest = rest.slice(0, rest.length - suffix.length);

    rest = rest.replace(/\\/g, '/');
    if (rest.startsWith('///')) {
      const inner = rest.slice(2); // keeps leading '/'
      const isWin = /^\/[a-zA-Z]:(?:\/|$)/.test(inner);
      return `file://${encodePosixFileSegments(inner, isWin)}${suffix}`;
    }
    if (rest.startsWith('//localhost/')) {
      const inner = rest.slice('//localhost'.length);
      const isWin = /^\/[a-zA-Z]:(?:\/|$)/.test(inner);
      return `file://${encodePosixFileSegments(inner, isWin)}${suffix}`;
    }
    if (rest.startsWith('//')) {
      const afterSlashes = rest.slice(2);
      if (/^[a-zA-Z]:(?:\/|$)/.test(afterSlashes)) {
        return `file://${encodePosixFileSegments(`/${afterSlashes}`, true)}${suffix}`;
      }
      // UNC host share: file://server/share/path
      return `file://${encodePosixFileSegments(afterSlashes, false)}${suffix}`;
    }
    if (/^\/?[a-zA-Z]:(?:\/|$)/.test(rest)) {
      const withSlash = rest.startsWith('/') ? rest : `/${rest}`;
      return `file://${encodePosixFileSegments(withSlash, true)}${suffix}`;
    }
    const normalized = rest.startsWith('/') ? rest : `/${rest}`;
    return `file://${encodePosixFileSegments(normalized, false)}${suffix}`;
  }

  // 2. Windows drive letter path (e.g. C:/Users/user/Desktop/work.pdf or C:\Users\...)
  if (/^[a-zA-Z]:(?:[\\\/]|$)/.test(cleaned)) {
    let normalized = cleaned.replace(/\\/g, '/');
    if (/^[a-zA-Z]:$/.test(normalized)) {
      normalized = `${normalized}/`;
    }
    return `file://${encodePosixFileSegments(`/${normalized}`, true)}`;
  }

  // 3. Windows UNC network path (e.g. \\server\share\work.pdf)
  if (/^\\\\[^\\/\s]+[\\\/][^\\/]+/.test(cleaned)) {
    const posixUnc = cleaned.slice(2).replace(/\\/g, '/');
    return `file://${encodePosixFileSegments(posixUnc, false)}`;
  }

  // 4. POSIX / macOS / Linux absolute file paths (e.g. /Users/me/Desktop/work.pdf, /etc/hosts)
  if (
    cleaned.startsWith('/') &&
    !cleaned.startsWith('//') &&
    !/[<>|]/.test(cleaned) &&
    (/^\/(?:Users|home|tmp|var|etc|usr|opt|mnt|media|Volumes|System|Applications|root|Desktop|Documents|Downloads)\//i.test(
      cleaned
    ) ||
      /^\/[^\s/]+(?:\/[^\s/]+)+$/.test(cleaned) ||
      /^\/[^/\s]+\.[a-zA-Z0-9]{1,8}$/.test(cleaned))
  ) {
    return `file://${encodePosixFileSegments(cleaned, false)}`;
  }

  return null;
}

export function isLocalFileUrl(url: string): boolean {
  return String(url || '').trim().toLowerCase().startsWith('file://');
}

export function isElectronViewUrl(url: string): boolean {
  const lower = String(url || '').trim().toLowerCase();
  return (
    lower.startsWith('https://') ||
    lower.startsWith('http://') ||
    lower.startsWith('file://') ||
    lower.startsWith('chrome-extension://') ||
    /^data:(image|audio|video|text\/plain|application\/pdf)[;,]/i.test(lower)
  );
}

export function detectMediaKindFromUrl(url: string, mimeHint?: string): RenderableMediaKind {
  const mime = String(mimeHint || '').toLowerCase();
  if (mime.includes('pdf')) return 'pdf';
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('audio/')) return 'audio';
  if (mime.includes('html')) return 'html';
  if (
    mime.startsWith('text/') ||
    mime.includes('json') ||
    mime.includes('xml') ||
    mime.includes('javascript')
  ) {
    return 'text';
  }

  const lower = String(url || '').trim().toLowerCase();
  if (lower.startsWith('data:')) {
    if (lower.startsWith('data:application/pdf')) return 'pdf';
    if (lower.startsWith('data:image/')) return 'image';
    if (lower.startsWith('data:video/')) return 'video';
    if (lower.startsWith('data:audio/')) return 'audio';
    if (lower.startsWith('data:text/html')) return 'html';
    if (lower.startsWith('data:text/')) return 'text';
  }

  const cleanPath = lower.split(/[?#]/)[0];
  if (cleanPath.endsWith('.pdf')) return 'pdf';
  if (/\.(png|jpe?g|gif|webp|avif|svg|bmp|ico|tiff?)$/.test(cleanPath)) return 'image';
  if (/\.(mp4|webm|m4v|mov|ogv|mkv|avi)$/.test(cleanPath)) return 'video';
  if (/\.(mp3|wav|ogg|m4a|flac|aac|opus|weba)$/.test(cleanPath)) return 'audio';
  if (/\.(html?|xhtml|mhtml)$/.test(cleanPath)) return 'html';
  if (/\.(txt|md|markdown|json|csv|tsv|log|xml|yaml|yml|ini|conf|css|js|ts|tsx|jsx|py|java|c|cpp|h|rs|go|sh)$/.test(cleanPath)) {
    return 'text';
  }
  return 'other';
}

export function extractLocalDisplayPath(fileUrl: string): string {
  try {
    const parsed = new URL(fileUrl);
    if (parsed.protocol !== 'file:') return fileUrl;
    let decoded = safeDecodeURIComponent(parsed.pathname);
    if (/^\/[a-zA-Z]:\//.test(decoded)) {
      decoded = decoded.slice(1);
    }
    return decoded;
  } catch {
    return fileUrl;
  }
}

export function extractDisplayTitleFromUrl(rawUrl: string, lang: BrowserLanguage = 'fa'): string {
  const isEn = getBaseFallbackLanguage(lang) === 'en';
  const trimmed = String(rawUrl || '').trim();
  if (trimmed.toLowerCase().startsWith('file://')) {
    const displayPath = extractLocalDisplayPath(trimmed);
    const parts = displayPath.split('/').filter(Boolean);
    const last = parts[parts.length - 1];
    if (last) return last;
    return isEn ? 'Local File' : 'فایل محلی';
  }
  if (trimmed.toLowerCase().startsWith('blob:') || trimmed.toLowerCase().startsWith('data:')) {
    return isEn ? 'Local File' : 'فایل محلی';
  }
  try {
    const parsed = new URL(trimmed);
    const pathParts = parsed.pathname.split('/').filter(Boolean);
    const last = pathParts[pathParts.length - 1];
    if (last && /\.(pdf|mp4|webm|mov|mp3|wav|ogg|png|jpe?g|webp|gif|svg|txt|json)$/i.test(last)) {
      return safeDecodeURIComponent(last);
    }
    return parsed.hostname.replace(/^www\./, '') || (isEn ? 'New Tab' : 'تب جدید');
  } catch {
    return trimmed.replace(/^https?:\/\/(www\.)?/, '').split('/')[0] || (isEn ? 'New Tab' : 'تب جدید');
  }
}

export function resolveNavigationInput(
  rawInput: string,
  privacy: PrivacySettings,
  options: ResolveNavigationOptions = {}
): NavigationResolution {
  const isEn = getBaseFallbackLanguage(options.lang || 'fa') === 'en';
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
    if (trimmed.startsWith('sepanj://whats-new')) {
      return {
        status: 'ok',
        url: trimmed,
        displayTitle: isEn ? "What's New" : 'تازه‌های این نسخه',
      };
    }
    const internalTitles: Record<string, string> = isEn
      ? {
          'sepanj://newtab': 'New Tab',
          'sepanj://media-lab': 'Camera & Microphone Lab',
          'sepanj://identity-lab': 'Tab Persistence & Identity Lab',
          'sepanj://article': 'Sample Article & Tools Test',
          'sepanj://whats-new': "What's New",
        }
      : {
          'sepanj://newtab': 'تب جدید',
          'sepanj://media-lab': 'آزمایشگاه دوربین و میکروفون',
          'sepanj://identity-lab': 'آزمایشگاه پایداری تب و هویت',
          'sepanj://article': 'مقاله نمونه و تست ابزارها',
          'sepanj://whats-new': 'تازه‌های این نسخه',
        };
    return {
      status: 'ok',
      url: trimmed,
      displayTitle: internalTitles[trimmed] || trimmed.replace('sepanj://', ''),
    };
  }

  // Chrome extension pages
  if (/^chrome-extension:\/\//i.test(trimmed)) {
    return {
      status: 'ok',
      url: trimmed,
      displayTitle: isEn ? 'Chrome Extension' : 'افزونه کروم',
    };
  }

  // Local blob URLs & safe data URLs (PDF, image, video, audio, plain text)
  if (/^blob:/i.test(trimmed)) {
    return {
      status: 'ok',
      url: trimmed,
      displayTitle: isEn ? 'Local File' : 'فایل محلی',
    };
  }
  if (/^data:(image|audio|video|text\/plain|application\/pdf)[;,]/i.test(trimmed)) {
    const kind = detectMediaKindFromUrl(trimmed);
    const kindTitle = isEn
      ? kind === 'pdf'
        ? 'PDF Document'
        : kind === 'image'
          ? 'Image'
          : kind === 'video'
            ? 'Video'
            : kind === 'audio'
              ? 'Audio'
              : 'Data Document'
      : kind === 'pdf'
        ? 'سند PDF'
        : kind === 'image'
          ? 'تصویر'
          : kind === 'video'
            ? 'ویدیو'
            : kind === 'audio'
              ? 'فایل صوتی'
              : 'سند متنی';
    return {
      status: 'ok',
      url: trimmed,
      displayTitle: kindTitle,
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

  // Local disk file paths & file:// URLs (e.g. C:/Users/user/Desktop/work.pdf, /home/user/doc.pdf)
  const localFileUrl = localPathToFileUrl(trimmed);
  if (localFileUrl) {
    return {
      status: 'ok',
      url: localFileUrl,
      displayTitle: extractDisplayTitleFromUrl(localFileUrl, options.lang),
    };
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
    if (privacy.nationalInternetMode) {
      return {
        status: 'ok',
        url: buildNationalSearchUrl(trimmed, privacy.nationalSearchEngine || 'zarebin', privacy.safeSearch),
        displayTitle: isEn ? `Search: ${trimmed}` : `جستجو: ${trimmed}`,
        safeSearchApplied: privacy.safeSearch,
      };
    }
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
    if (privacy.nationalInternetMode) {
      return {
        status: 'ok',
        url: buildNationalSearchUrl(trimmed, privacy.nationalSearchEngine || 'zarebin', privacy.safeSearch),
        displayTitle: isEn ? `Search: ${trimmed}` : `جستجو: ${trimmed}`,
        safeSearchApplied: privacy.safeSearch,
      };
    }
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
    displayTitle: extractDisplayTitleFromUrl(targetUrl, options.lang),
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
  const isEn = getBaseFallbackLanguage(lang) === 'en';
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
 * Extracts query, safeSearch, and nationalMode flags from an internal sepanj://search URL.
 */
export function parseSepanjSearchUrl(url: string): {
  query: string;
  safeSearch: boolean;
  national: boolean;
} {
  const idx = url.indexOf('?');
  if (idx === -1) return { query: '', safeSearch: true, national: false };
  const params = new URLSearchParams(url.slice(idx + 1));
  const query = (params.get('q') || '').trim();
  const safeParam = params.get('safe');
  const safeSearch = safeParam !== '0' && safeParam !== 'false';
  const national = params.get('national') === '1' || params.get('national') === 'true';
  return { query, safeSearch, national };
}

/**
 * Determines whether a tab URL should be rendered inside Sepanj's Edge-grade built-in PDF Studio
 * rather than falling back to a raw browser iframe or occluding Electron WebContentsView.
 */
export function isBuiltInPdfTarget(rawUrl: string, mime?: string): boolean {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('sepanj://') || trimmed.startsWith('chrome-extension://')) {
    return false;
  }
  return detectMediaKindFromUrl(trimmed, mime) === 'pdf';
}


