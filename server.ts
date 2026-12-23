import express from 'express';
import dns from 'node:dns/promises';
import { createRequire } from 'node:module';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getRandomKhayyamRubai } from './electron/ganjoor-service.js';

const require = createRequire(import.meta.url);
const { buildInjectedMainWorldScript } = require('./electron/preload-guest.cjs') as {
  buildInjectedMainWorldScript: (cfg: Record<string, unknown>) => string;
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

const EN_TO_FA_DICTIONARY: Record<string, string> = {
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
  good: 'خوب',
  iran: 'ایران',
  persian: 'فارسی',
  national: 'ملی',
};

const FA_TO_EN_DICTIONARY: Record<string, string> = {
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

function detectIsPersian(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

async function translateTextSafely(
  text: string,
  targetLang?: string,
  requestedSourceLang?: string,
  nationalMode = false
) {
  const clean = text.trim().slice(0, 500);
  const isFaOrArScript = detectIsPersian(clean);
  const resolvedTarget =
    targetLang === 'fa' || targetLang === 'en' ? targetLang : isFaOrArScript ? 'en' : 'fa';
  const sourceLang =
    requestedSourceLang === 'ar' || requestedSourceLang === 'fa' || requestedSourceLang === 'en'
      ? requestedSourceLang
      : isFaOrArScript
        ? 'fa'
        : 'en';

  // If input is already in the target language, return it directly without mistranslating
  if (sourceLang === resolvedTarget) {
    return { translated: clean, sourceLang, targetLang: resolvedTarget, provider: 'local' };
  }

  const providerTag = nationalMode ? 'offline-national' : 'local';
  const activeDict = resolvedTarget === 'fa' ? EN_TO_FA_DICTIONARY : FA_TO_EN_DICTIONARY;
  const exactHit = activeDict[clean.toLowerCase()] || activeDict[clean];
  if (exactHit) {
    return { translated: exactHit, sourceLang, targetLang: resolvedTarget, provider: providerTag };
  }

  // Word-by-word local lookup fallback
  const words = clean.split(/\s+/);
  const mappedWords = words.map((w) => {
    const bare = w.replace(/[.,!?؛،]/g, '').toLowerCase();
    return activeDict[bare] || activeDict[w] || null;
  });
  const matchedCount = mappedWords.filter(Boolean).length;

  if (!nationalMode) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const pair = `${sourceLang}|${resolvedTarget}`;
      const apiUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean)}&langpair=${encodeURIComponent(pair)}`;
      const res = await fetch(apiUrl, { signal: controller.signal });
      if (res.ok) {
        const data = (await res.json()) as { responseData?: { translatedText?: string } };
        const out = data?.responseData?.translatedText?.trim();
        if (out && out.toLowerCase() !== clean.toLowerCase()) {
          return { translated: out, sourceLang, targetLang: resolvedTarget, provider: 'mymemory' };
        }
      }
    } catch {
      // Fallback gracefully below
    } finally {
      clearTimeout(timer);
    }
  }

  if (matchedCount > 0) {
    const joined = words
      .map((w, idx) => mappedWords[idx] || w)
      .join(' ');
    return { translated: joined, sourceLang, targetLang: resolvedTarget, provider: providerTag };
  }

  return {
    translated: nationalMode
      ? resolvedTarget === 'fa'
        ? `در حالت نت ملی، مترجم به سرورهای خارجی متصل نمی‌شود و تنها واژه‌نامه آفلاین داخلی فعال است؛ معادل «${clean}» در واژه‌نامه نبود.`
        : `National Internet Mode disables external translation servers; offline dictionary has no entry for "${clean}".`
      : resolvedTarget === 'fa'
        ? `ترجمه آفلاین برای «${clean}» در دسترس نیست (اتصال اینترنت را بررسی کنید).`
        : `Offline translation for "${clean}" unavailable without internet access.`,
    sourceLang,
    targetLang: resolvedTarget,
    provider: nationalMode ? 'offline-national' : 'fallback',
  };
}

interface SearchResultItem {
  title: string;
  url: string;
  displayUrl: string;
  snippet: string;
  source: 'web' | 'wikipedia';
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    });
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
}

function unwrapDuckDuckGoRedirect(rawHref: string): string | null {
  try {
    const normalized = rawHref.startsWith('//') ? `https:${rawHref}` : rawHref;
    const parsed = new URL(normalized, 'https://duckduckgo.com');
    // Filter out DuckDuckGo ad click-tracking redirects (y.js / ad_domain / ad_provider)
    const lowerPath = parsed.pathname.toLowerCase();
    if (
      parsed.hostname.endsWith('duckduckgo.com') &&
      (lowerPath.startsWith('/y.js') ||
        parsed.searchParams.has('ad_domain') ||
        parsed.searchParams.has('ad_provider'))
    ) {
      return null;
    }
    const uddg = parsed.searchParams.get('uddg');
    const candidate = uddg ? decodeURIComponent(uddg) : parsed.toString();
    const finalUrl = new URL(candidate);
    if (finalUrl.protocol !== 'https:' && finalUrl.protocol !== 'http:') return null;
    if (
      finalUrl.hostname.endsWith('duckduckgo.com') &&
      (finalUrl.pathname.toLowerCase().startsWith('/y.js') ||
        finalUrl.searchParams.has('ad_domain'))
    ) {
      return null;
    }
    return finalUrl.toString();
  } catch {
    return null;
  }
}

async function fetchDuckDuckGoHtmlResults(
  query: string,
  safeSearch: boolean
): Promise<SearchResultItem[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6500);
  try {
    const kp = safeSearch ? '1' : '-1';
    const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}&kp=${kp}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml',
        'Accept-Language': 'fa-IR,fa;q=0.9,en-US;q=0.8,en;q=0.7',
      },
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const html = await res.text();
    const items: SearchResultItem[] = [];
    const blockRegex =
      /<a[^>]*class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?(?:<a[^>]*class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/a>|<div[^>]*class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/div>)?/gi;

    let match: RegExpExecArray | null;
    while ((match = blockRegex.exec(html)) !== null && items.length < 10) {
      const targetUrl = unwrapDuckDuckGoRedirect(decodeHtmlEntities(match[1]));
      const title = stripTags(match[2] || '');
      const snippet = stripTags(match[3] || match[4] || '');
      if (!targetUrl || !title) continue;
      try {
        const u = new URL(targetUrl);
        items.push({
          title,
          url: targetUrl,
          displayUrl: `${u.hostname.replace(/^www\./, '')}${u.pathname === '/' ? '' : u.pathname}`,
          snippet,
          source: 'web',
        });
      } catch {
        // skip malformed URL
      }
    }
    return items;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function fetchDuckDuckGoInstantResults(
  query: string,
  safeSearch: boolean
): Promise<{
  instantAnswer: { title: string; summary: string; url: string } | null;
  results: SearchResultItem[];
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const kp = safeSearch ? '1' : '-1';
    const apiUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(
      query
    )}&format=json&no_html=1&skip_disambig=1&kp=${kp}`;
    const res = await fetch(apiUrl, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'SepanjBrowser/1.0',
      },
      signal: controller.signal,
    });
    if (!res.ok) return { instantAnswer: null, results: [] };
    const data = (await res.json()) as {
      Heading?: string;
      AbstractText?: string;
      AbstractURL?: string;
      RelatedTopics?: Array<{
        Text?: string;
        FirstURL?: string;
        Topics?: Array<{ Text?: string; FirstURL?: string }>;
      }>;
    };

    const results: SearchResultItem[] = [];
    let instantAnswer: { title: string; summary: string; url: string } | null = null;

    if (data.AbstractText && data.AbstractURL) {
      try {
        const u = new URL(data.AbstractURL);
        if (u.protocol === 'https:' || u.protocol === 'http:') {
          const safeAbstractUrl = u.toString();
          instantAnswer = {
            title: data.Heading || query,
            summary: data.AbstractText,
            url: safeAbstractUrl,
          };
          results.push({
            title: data.Heading || query,
            url: safeAbstractUrl,
            displayUrl: `${u.hostname.replace(/^www\./, '')}${u.pathname === '/' ? '' : u.pathname}`,
            snippet: data.AbstractText,
            source: 'web',
          });
        }
      } catch {
        // ignore invalid URL
      }
    }

    const pushTopic = (entry?: { Text?: string; FirstURL?: string }) => {
      if (!entry?.Text || !entry?.FirstURL || results.length >= 6) return;
      try {
        const u = new URL(entry.FirstURL);
        if (u.protocol !== 'https:' && u.protocol !== 'http:') return;
        const parts = entry.Text.split(' - ');
        const title = parts[0]?.trim() || entry.Text.slice(0, 70);
        results.push({
          title,
          url: u.toString(),
          displayUrl: `${u.hostname.replace(/^www\./, '')}${u.pathname === '/' ? '' : u.pathname}`,
          snippet: entry.Text,
          source: 'web',
        });
      } catch {
        // ignore
      }
    };

    if (Array.isArray(data.RelatedTopics)) {
      for (const topic of data.RelatedTopics) {
        if (Array.isArray(topic.Topics)) {
          for (const nested of topic.Topics) pushTopic(nested);
        } else {
          pushTopic(topic);
        }
      }
    }

    return { instantAnswer, results };
  } catch {
    return { instantAnswer: null, results: [] };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchWikipediaResults(
  query: string,
  lang: 'fa' | 'en'
): Promise<{
  instantAnswer: { title: string; summary: string; url: string } | null;
  results: SearchResultItem[];
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const apiUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      query
    )}&srlimit=8&utf8=1&format=json`;
    const res = await fetch(apiUrl, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'SepanjBrowser/1.0',
      },
      signal: controller.signal,
    });
    if (!res.ok) return { instantAnswer: null, results: [] };
    const data = (await res.json()) as {
      query?: { search?: { title?: string; snippet?: string; pageid?: number }[] };
    };
    const rawList = Array.isArray(data?.query?.search) ? data.query.search : [];
    const results: SearchResultItem[] = rawList
      .filter((entry) => typeof entry.title === 'string' && entry.title.trim())
      .map((entry) => {
        const title = entry.title!.trim();
        const slug = encodeURIComponent(title.replace(/\s+/g, '_'));
        const pageUrl = `https://${lang}.wikipedia.org/wiki/${slug}`;
        return {
          title,
          url: pageUrl,
          displayUrl: `${lang}.wikipedia.org/wiki/${title}`,
          snippet: stripTags(entry.snippet || ''),
          source: 'wikipedia' as const,
        };
      });

    let instantAnswer: { title: string; summary: string; url: string } | null = null;
    if (results.length > 0) {
      instantAnswer = {
        title: results[0].title,
        summary: results[0].snippet,
        url: results[0].url,
      };
    }
    return { instantAnswer, results };
  } catch {
    return { instantAnswer: null, results: [] };
  } finally {
    clearTimeout(timer);
  }
}

const NATIONAL_DIRECTORY_ITEMS: ReadonlyArray<
  SearchResultItem & { keywords: string[] }
> = [
  {
    title: 'جویشگر ذره‌بین — جستجوی وب فارسی و تصویر',
    url: 'https://zarebin.ir',
    displayUrl: 'zarebin.ir',
    snippet: 'جستجوگر بومی ایران با دسترسی کامل روی شبکه ملی اطلاعات.',
    source: 'web',
    keywords: ['جستجو', 'وب', 'ذره‌بین', 'zarebin', 'search'],
  },
  {
    title: 'موتور جستجوی پارسی‌جو',
    url: 'https://parsijoo.ir',
    displayUrl: 'parsijoo.ir',
    snippet: 'موتور جستجوی بومی فارسی برای وب، خبر، کتاب و تصویر.',
    source: 'web',
    keywords: ['جستجو', 'پارسی‌جو', 'parsijoo', 'خبر', 'search'],
  },
  {
    title: 'موتور جستجوی گردو',
    url: 'https://gerdoo.me',
    displayUrl: 'gerdoo.me',
    snippet: 'موتور جستجوی سریع و سازگار با شرایط نت ملی.',
    source: 'web',
    keywords: ['گردو', 'gerdoo', 'جستجو', 'search'],
  },
  {
    title: 'آپارات — سرویس اشتراک ویدیو',
    url: 'https://www.aparat.com',
    displayUrl: 'aparat.com',
    snippet: 'پلتفرم داخلی تماشای فیلم، کلاس‌های آموزشی، فناوری و برنامه‌نویسی.',
    source: 'web',
    keywords: ['فیلم', 'ویدیو', 'آموزش', 'آپارات', 'aparat', 'video', 'کلاس'],
  },
  {
    title: 'نقشه و مسیریاب نشان',
    url: 'https://neshan.org',
    displayUrl: 'neshan.org',
    snippet: 'نقشه بومی ایران، جستجوی مکان‌ها و مسیریابی آنلاین روی نت ملی.',
    source: 'web',
    keywords: ['نقشه', 'مسیر', 'نشان', 'map', 'neshan', 'تهران'],
  },
  {
    title: 'تلوبیون — پخش زنده و آرشیو برنامه‌ها',
    url: 'https://telewebion.com',
    displayUrl: 'telewebion.com',
    snippet: 'پخش زنده شبکه‌های صدا و سیما و آرشیو ویدیو روی ترافیک داخلی.',
    source: 'web',
    keywords: ['تلویزیون', 'پخش زنده', 'فوتبال', 'تلوبیون', 'telewebion'],
  },
  {
    title: 'دیجی‌کالا — فروشگاه اینترنتی داخلی',
    url: 'https://www.digikala.com',
    displayUrl: 'digikala.com',
    snippet: 'بررسی مشخصات و قیمت کالاها در شبکه داخلی ایران.',
    source: 'web',
    keywords: ['خرید', 'قیمت', 'کالا', 'دیجی‌کالا', 'digikala', 'لپ‌تاپ', 'گوشی'],
  },
  {
    title: 'ورزش سه — اخبار و نتایج ورزشی',
    url: 'https://www.varzesh3.com',
    displayUrl: 'varzesh3.com',
    snippet: 'اخبار لحظه‌ای فوتبال و ورزش ایران و جهان روی نت ملی.',
    source: 'web',
    keywords: ['ورزش', 'فوتبال', 'نتیجه', 'ورزش سه', 'varzesh3'],
  },
];

async function performWebSearch(query: string, safeSearch: boolean, nationalMode = false) {
  const clean = query.trim().slice(0, 200);

  if (nationalMode) {
    const encoded = encodeURIComponent(clean);
    const lowerClean = clean.toLowerCase();
    const tokens = lowerClean.split(/\s+/).filter(Boolean);
    const directEngines: SearchResultItem[] = [
      {
        title: `جستجوی «${clean}» در ذره‌بین`,
        url: `https://zarebin.ir/search?q=${encoded}`,
        displayUrl: `zarebin.ir/search?q=${clean}`,
        snippet: 'مشاهده نتایج وب، اخبار و تصاویر برای عبارت مورد نظر روی شبکه ملی اطلاعات.',
        source: 'web',
      },
      {
        title: `جستجوی «${clean}» در پارسی‌جو`,
        url: `https://parsijoo.ir/web?q=${encoded}`,
        displayUrl: `parsijoo.ir/web?q=${clean}`,
        snippet: 'جستجو در وب فارسی و منابع داخلی از طریق موتور جستجوی پارسی‌جو.',
        source: 'web',
      },
      {
        title: `جستجوی «${clean}» در گردو`,
        url: `https://gerdoo.me/search?q=${encoded}`,
        displayUrl: `gerdoo.me/search?q=${clean}`,
        snippet: 'جستجوی مستقیم در جویشگر بومی گردو بدون وابستگی به سرورهای خارجی.',
        source: 'web',
      },
    ];

    const matchedDirectory = NATIONAL_DIRECTORY_ITEMS.filter((item) => {
      const hay = `${item.title} ${item.snippet} ${item.keywords.join(' ')}`.toLowerCase();
      return tokens.some((tok) => hay.includes(tok));
    }).map(({ keywords: _kw, ...rest }) => rest);

    const combined =
      matchedDirectory.length > 0
        ? [...directEngines, ...matchedDirectory]
        : [...directEngines, ...NATIONAL_DIRECTORY_ITEMS.slice(0, 4).map(({ keywords: _kw, ...rest }) => rest)];

    return {
      query: clean,
      safeSearch,
      nationalMode: true,
      instantAnswer: {
        title: `حالت نت ملی فعال است — جستجوی بومی «${clean}»`,
        summary:
          'تمام درخواست‌ها به موتورهای جستجو و APIهای خارجی (گوگل، بینگ، داک‌داک‌گو و ویکی‌پدیا) متوقف شده‌اند. می‌توانید مستقیماً روی ذره‌بین، پارسی‌جو یا گردو کلیک کنید.',
        url: `https://zarebin.ir/search?q=${encoded}`,
      },
      results: combined.slice(0, 10),
      externalEngines: {
        zarebin: `https://zarebin.ir/search?q=${encoded}`,
        parsijoo: `https://parsijoo.ir/web?q=${encoded}`,
        gerdoo: `https://gerdoo.me/search?q=${encoded}`,
      },
    };
  }

  const isFa = detectIsPersian(clean);
  const primaryWikiLang: 'fa' | 'en' = isFa ? 'fa' : 'en';
  const secondaryWikiLang: 'fa' | 'en' = isFa ? 'en' : 'fa';

  const [ddgResults, ddgInstant, primaryWiki] = await Promise.all([
    fetchDuckDuckGoHtmlResults(clean, safeSearch),
    fetchDuckDuckGoInstantResults(clean, safeSearch),
    fetchWikipediaResults(clean, primaryWikiLang),
  ]);

  const merged: SearchResultItem[] = [];
  const seenUrls = new Set<string>();

  for (const item of [...ddgResults, ...ddgInstant.results, ...primaryWiki.results]) {
    const key = item.url.toLowerCase();
    if (!seenUrls.has(key)) {
      seenUrls.add(key);
      merged.push(item);
    }
  }

  // If primary Wikipedia + DDG returned few results, also query the secondary Wikipedia language
  if (merged.length < 4) {
    const secondaryWiki = await fetchWikipediaResults(clean, secondaryWikiLang);
    for (const item of secondaryWiki.results) {
      const key = item.url.toLowerCase();
      if (!seenUrls.has(key)) {
        seenUrls.add(key);
        merged.push(item);
      }
    }
  }

  return {
    query: clean,
    safeSearch,
    nationalMode: false,
    instantAnswer: primaryWiki.instantAnswer || ddgInstant.instantAnswer,
    results: merged.slice(0, 12),
    externalEngines: {
      duckduckgo: `https://duckduckgo.com/?q=${encodeURIComponent(clean)}${safeSearch ? '&kp=1' : ''}`,
      google: `https://www.google.com/search?q=${encodeURIComponent(clean)}${safeSearch ? '&safe=active' : ''}`,
      bing: `https://www.bing.com/search?q=${encodeURIComponent(clean)}${safeSearch ? '&adlt=strict' : ''}`,
    },
  };
}

function isPrivateIpAddress(ip: string): boolean {
  const unbracketed = ip.trim().replace(/^\[|\]$/g, '');
  const lowerRaw = unbracketed.toLowerCase();
  const mappedMatch = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i.exec(lowerRaw);
  let cleaned = lowerRaw.replace(/^::ffff:/i, '');
  if (mappedMatch) {
    const hi = Number.parseInt(mappedMatch[1], 16);
    const lo = Number.parseInt(mappedMatch[2], 16);
    cleaned = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
  }
  if (net.isIPv4(cleaned)) {
    const parts = cleaned.split('.').map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
    if (parts[0] >= 224) return true;
    return false;
  }
  if (net.isIPv6(cleaned)) {
    if (
      cleaned === '::1' ||
      cleaned === '::' ||
      cleaned.startsWith('fc') ||
      cleaned.startsWith('fd') ||
      cleaned.startsWith('fe80') ||
      cleaned.startsWith('64:ff9b::') ||
      cleaned.startsWith('::ffff:')
    ) {
      return true;
    }
    return false;
  }
  return true;
}

async function validatePublicHttpUrl(rawUrl: string): Promise<URL | null> {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase().replace(/\.+$/, '');
    const ipCandidate = host.replace(/^\[|\]$/g, '');
    if (
      !host ||
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return null;
    }
    if (net.isIP(ipCandidate)) {
      if (isPrivateIpAddress(ipCandidate)) return null;
      return parsed;
    }
    const resolved = await dns.lookup(host, { all: true });
    if (!resolved.length) return null;
    for (const addr of resolved) {
      if (isPrivateIpAddress(addr.address)) return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function rewriteHtmlForCompatFrame(
  html: string,
  finalUrl: string,
  mediaCfg: Record<string, unknown> = {}
): string {
  const safeBase = escapeHtmlAttr(finalUrl);
  const injectedMediaScript = buildInjectedMainWorldScript({
    cameraMode: mediaCfg.cameraMode || 'allow',
    micMode: mediaCfg.micMode || 'allow',
    micIntensity: mediaCfg.micIntensity || 'medium',
    forceDark: Boolean(mediaCfg.forceDark),
    isCompatProxy: true,
  }).replace(/<\/script/gi, '<\\/script');
  const bridgeScript = `<base href="${safeBase}" target="_self"><script>${injectedMediaScript}</script><script>(function(){try{document.addEventListener('click',function(e){var a=e.target&&e.target.closest?e.target.closest('a[href]'):null;if(!a)return;var raw=a.getAttribute('href')||'';if(!raw||raw.startsWith('#')||raw.startsWith('javascript:'))return;try{var u=new URL(raw,document.baseURI);if(u.protocol==='http:'||u.protocol==='https:'){e.preventDefault();window.parent.postMessage({type:'sepanj:compat-navigate',url:u.toString()},'*');}}catch(_){}},true);}catch(_){}})();</script>`;

  // Strip any meta CSP / X-Frame-Options tags inside the remote document
  const cleaned = html
    .replace(/<meta[^>]+http-equiv\s*=\s*["']?Content-Security-Policy["']?[^>]*>/gi, '')
    .replace(/<meta[^>]+http-equiv\s*=\s*["']?X-Frame-Options["']?[^>]*>/gi, '')
    .replace(/<base[^>]*>/gi, '');

  if (/<head[^>]*>/i.test(cleaned)) {
    return cleaned.replace(/<head([^>]*)>/i, `<head$1>${bridgeScript}`);
  }
  return `<!doctype html><html><head>${bridgeScript}</head><body>${cleaned}</body></html>`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  // 1. Official Ganjoor Khayyam API Proxy (avoids CORS & switches to offline archive in National Mode)
  app.get('/api/ganjoor/random', async (req, res) => {
    try {
      const nationalMode = req.query.national === '1' || req.query.national === 'true';
      const rubai = await getRandomKhayyamRubai({ nationalMode });
      res.json(rubai);
    } catch {
      res.status(500).json({ error: 'Unable to fetch Khayyam rubaiyat' });
    }
  });

  // 2. Built-in Safe Web Search Proxy (renders natively inside browser without X-Frame-Options errors)
  app.get('/api/search', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const safe = req.query.safe !== '0' && req.query.safe !== 'false';
    const national = req.query.national === '1' || req.query.national === 'true';
    if (!q) {
      res.status(400).json({ error: 'Search query is required' });
      return;
    }
    if (q.length > 200) {
      res.status(400).json({ error: 'Search query is too long' });
      return;
    }
    try {
      const payload = await performWebSearch(q, safe, national);
      res.json(payload);
    } catch {
      res.status(500).json({ error: 'Search request failed' });
    }
  });

  // 3. Quick Translate Proxy with Offline Persian/English Fallback
  app.post('/api/translate', async (req, res) => {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const targetLang = typeof req.body?.targetLang === 'string' ? req.body.targetLang : undefined;
    const sourceLang = typeof req.body?.sourceLang === 'string' ? req.body.sourceLang : undefined;
    const nationalMode = req.body?.nationalMode === true;

    if (!rawText) {
      res.status(400).json({ error: 'Text is required' });
      return;
    }
    if (rawText.length > 600) {
      res.status(400).json({ error: 'Text exceeds 600 characters limit' });
      return;
    }

    const result = await translateTextSafely(rawText, targetLang, sourceLang, nationalMode);
    res.json(result);
  });

  // 4. Frame Embeddability Check (detects X-Frame-Options / CSP frame-ancestors cleanly)
  app.get('/api/check-frame', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    const validated = await validatePublicHttpUrl(rawUrl);
    if (!validated) {
      res.status(400).json({ embeddable: true, reason: 'invalid_or_local' });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const headRes = await fetch(validated.toString(), {
        method: 'HEAD',
        redirect: 'follow',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36',
        },
        signal: controller.signal,
      });

      const finalValid = await validatePublicHttpUrl(headRes.url || validated.toString());
      if (!finalValid) {
        res.status(403).json({ embeddable: false, reason: 'blocked_redirect' });
        return;
      }

      const xfo = (headRes.headers.get('x-frame-options') || '').toLowerCase();
      const csp = (headRes.headers.get('content-security-policy') || '').toLowerCase();
      const blocksViaXfo = xfo.includes('deny') || xfo.includes('sameorigin');
      const blocksViaCsp =
        csp.includes('frame-ancestors') && !csp.includes('frame-ancestors *');

      res.json({
        embeddable: !(blocksViaXfo || blocksViaCsp),
        finalUrl: finalValid.toString(),
      });
    } catch {
      res.json({ embeddable: true });
    } finally {
      clearTimeout(timer);
    }
  });

  // 5. SSRF-Hardened Compatibility Proxy (strips X-Frame-Options, supports PDF/media streaming & Range requests)
  const inferInlineMimeFromPath = (pathname: string): string => {
    const clean = pathname.toLowerCase();
    if (clean.endsWith('.pdf')) return 'application/pdf';
    if (clean.endsWith('.png')) return 'image/png';
    if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) return 'image/jpeg';
    if (clean.endsWith('.gif')) return 'image/gif';
    if (clean.endsWith('.webp')) return 'image/webp';
    if (clean.endsWith('.avif')) return 'image/avif';
    if (clean.endsWith('.svg')) return 'image/svg+xml';
    if (clean.endsWith('.bmp')) return 'image/bmp';
    if (clean.endsWith('.ico')) return 'image/x-icon';
    if (clean.endsWith('.mp4') || clean.endsWith('.m4v')) return 'video/mp4';
    if (clean.endsWith('.webm')) return 'video/webm';
    if (clean.endsWith('.mov')) return 'video/quicktime';
    if (clean.endsWith('.ogv')) return 'video/ogg';
    if (clean.endsWith('.mp3')) return 'audio/mpeg';
    if (clean.endsWith('.wav')) return 'audio/wav';
    if (clean.endsWith('.ogg') || clean.endsWith('.opus')) return 'audio/ogg';
    if (clean.endsWith('.m4a') || clean.endsWith('.aac')) return 'audio/mp4';
    if (clean.endsWith('.flac')) return 'audio/flac';
    if (clean.endsWith('.json')) return 'application/json; charset=utf-8';
    if (clean.endsWith('.xml')) return 'application/xml; charset=utf-8';
    if (clean.endsWith('.txt') || clean.endsWith('.md') || clean.endsWith('.csv') || clean.endsWith('.log')) {
      return 'text/plain; charset=utf-8';
    }
    return '';
  };

  app.get('/api/proxy', async (req, res) => {
    const allowedCamera = new Set([
      'allow',
      'loading',
      'low-quality',
      'pixelated',
      'noisy',
      'glitch',
      'freeze',
      'deny',
    ]);
    const allowedMic = new Set(['allow', 'degraded', 'deny']);
    const allowedIntensity = new Set(['low', 'medium', 'high']);

    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    const cameraMode =
      typeof req.query.cameraMode === 'string' && allowedCamera.has(req.query.cameraMode)
        ? req.query.cameraMode
        : 'allow';
    const micMode =
      typeof req.query.micMode === 'string' && allowedMic.has(req.query.micMode)
        ? req.query.micMode
        : 'allow';
    const micIntensity =
      typeof req.query.micIntensity === 'string' && allowedIntensity.has(req.query.micIntensity)
        ? req.query.micIntensity
        : 'medium';
    const forceDark = req.query.forceDark === '1' || req.query.forceDark === 'true';

    const validated = await validatePublicHttpUrl(rawUrl);
    if (!validated) {
      res.status(400).send('آدرس نامعتبر یا غیرقابل دسترس است.');
      return;
    }

    const controller = new AbortController();
    const headerTimer = setTimeout(() => controller.abort(), 15000);
    let headersReceived = false;
    try {
      const upstreamHeaders: Record<string, string> = {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36',
        Accept:
          'text/html,application/xhtml+xml,application/xml;q=0.9,application/pdf,image/*,video/*,audio/*,*/*;q=0.8',
        'Accept-Language': 'fa-IR,fa;q=0.9,en-US;q=0.8,en;q=0.7',
      };
      const rangeHeader = typeof req.headers.range === 'string' ? req.headers.range.trim() : '';
      if (rangeHeader && /^bytes=\d*-\d*(,\s*\d*-\d*)*$/i.test(rangeHeader)) {
        upstreamHeaders.Range = rangeHeader;
      }

      const upstream = await fetch(validated.toString(), {
        redirect: 'follow',
        headers: upstreamHeaders,
        signal: controller.signal,
      });
      clearTimeout(headerTimer);
      headersReceived = true;

      const finalValid = await validatePublicHttpUrl(upstream.url || validated.toString());
      if (!finalValid) {
        controller.abort();
        res.status(403).send('انتقال به آدرس داخلی مسدود شد.');
        return;
      }

      let contentType = upstream.headers.get('content-type') || '';
      const inferred = inferInlineMimeFromPath(finalValid.pathname);
      if (
        (!contentType ||
          /^application\/octet-stream\b/i.test(contentType) ||
          /^binary\/octet-stream\b/i.test(contentType)) &&
        inferred
      ) {
        contentType = inferred;
      } else if (!contentType) {
        contentType = 'text/html; charset=utf-8';
      }

      const lowerCt = contentType.toLowerCase();
      const isHtml =
        lowerCt.includes('text/html') || lowerCt.includes('application/xhtml+xml');

      res.removeHeader('X-Frame-Options');
      res.removeHeader('Content-Security-Policy');
      res.setHeader(
        'Permissions-Policy',
        'camera=*, microphone=*, geolocation=*, display-capture=*, fullscreen=*'
      );

      if (isHtml) {
        const MAX_HTML_BYTES = 10 * 1024 * 1024;
        const declaredLen = Number(upstream.headers.get('content-length') || 0);
        if (Number.isFinite(declaredLen) && declaredLen > MAX_HTML_BYTES) {
          controller.abort();
          res.status(413).send('حجم صفحه بیشتر از حد مجاز (۱۰ مگابایت) است.');
          return;
        }
        const rawBuf = Buffer.from(await upstream.arrayBuffer());
        if (rawBuf.length > MAX_HTML_BYTES) {
          res.status(413).send('حجم پاسخ بیشتر از حد مجاز (۱۰ مگابایت) است.');
          return;
        }
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.status(upstream.status).send(
          rewriteHtmlForCompatFrame(rawBuf.toString('utf-8'), finalValid.toString(), {
            cameraMode,
            micMode,
            micIntensity,
            forceDark,
          })
        );
        return;
      }

      // Non-HTML files (PDF, video, audio, image, text, JSON): stream inline with Range support
      const MAX_MEDIA_BYTES = 150 * 1024 * 1024;
      const declaredLen = Number(upstream.headers.get('content-length') || 0);
      if (Number.isFinite(declaredLen) && declaredLen > MAX_MEDIA_BYTES) {
        controller.abort();
        res.status(413).send('حجم فایل بیشتر از حد مجاز (۱۵۰ مگابایت) است.');
        return;
      }

      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', 'inline');
      if (lowerCt.includes('svg') || lowerCt.includes('xml')) {
        res.setHeader('Content-Security-Policy', 'sandbox');
      }
      const contentRange = upstream.headers.get('content-range');
      const acceptRanges = upstream.headers.get('accept-ranges');
      const contentLength = upstream.headers.get('content-length');
      if (contentRange) res.setHeader('Content-Range', contentRange);
      if (acceptRanges) res.setHeader('Accept-Ranges', acceptRanges);
      if (contentLength) res.setHeader('Content-Length', contentLength);

      res.status(upstream.status);

      if (!upstream.body) {
        res.end();
        return;
      }

      const reader = upstream.body.getReader();
      let clientClosed = false;
      res.on('close', () => {
        clientClosed = true;
        try {
          controller.abort();
        } catch {}
        try {
          reader.cancel().catch(() => {});
        } catch {}
      });

      let transferred = 0;
      while (!clientClosed) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          transferred += value.byteLength;
          if (transferred > MAX_MEDIA_BYTES) {
            try {
              controller.abort();
            } catch {}
            res.destroy();
            return;
          }
          const ok = res.write(Buffer.from(value.buffer, value.byteOffset, value.byteLength));
          if (!ok && !clientClosed) {
            await new Promise<void>((resolve) => {
              res.once('drain', resolve);
              res.once('close', resolve);
            });
          }
        }
      }
      if (!clientClosed) {
        res.end();
      }
    } catch {
      if (!res.headersSent) {
        res.status(502).send(
          '<!doctype html><html lang="fa" dir="rtl"><body style="font-family:Vazirmatn,Tahoma,sans-serif;background:#111318;color:#e2e8f0;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;padding:24px;text-align:center"><div><h2 style="margin-bottom:8px">خطا در برقراری ارتباط با وب‌سایت</h2><p style="color:#94a3b8;font-size:14px">سرور وب‌سایت پاسخ نداد یا اتصال برقرار نشد. می‌توانید از گزینه «باز کردن مستقیم» یا «حالت عادی» استفاده کنید.</p></div></body></html>'
        );
      } else {
        res.end();
      }
    } finally {
      if (!headersReceived) {
        clearTimeout(headerTimer);
      }
    }
  });

  // 6. Mount Vite in development or serve built dist/ in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/api/*', (_req, res) => {
      res.status(404).json({ error: 'API endpoint not found' });
    });
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sepanj Browser server listening on http://localhost:${PORT}`);
  });
}

startServer();
