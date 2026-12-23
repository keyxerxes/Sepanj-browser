'use strict';

/**
 * Sepanj Browser — Ganjoor Official API Client (CommonJS)
 * Works seamlessly in Electron main.js (CommonJS/bytenode) and Vite/Express server.ts.
 */

const GANJOOR_BASE = 'https://api.ganjoor.net/api/ganjoor';

const FALLBACK_KHAYYAM_RUBAIYAT = [
  {
    id: 'khayyam-fallback-1',
    title: 'رباعی شماره ۱',
    poet: 'حکیم عمر خیام',
    couplets: [
      ['اسرار ازل را نه تو دانی و نه من', 'وین حرف معما نه تو خوانی و نه من'],
      ['هست از پس پرده گفتگوی من و تو', 'چون پرده برافتد نه تو مانی و نه من'],
    ],
    source: 'offline',
  },
  {
    id: 'khayyam-fallback-2',
    title: 'رباعی شماره ۲',
    poet: 'حکیم عمر خیام',
    couplets: [
      ['این قافلهٔ عمر عجب می‌گذرد', 'دریاب دمی که با طرب می‌گذرد'],
      ['ساقی غم فردای حریفان چه خوری', 'پیش آر پیاله را که شب می‌گذرد'],
    ],
    source: 'offline',
  },
  {
    id: 'khayyam-fallback-3',
    title: 'رباعی شماره ۳',
    poet: 'حکیم عمر خیام',
    couplets: [
      ['در کارگه کوزه‌گری رفتم دوش', 'دیدم دو هزار کوزه گویا و خموش'],
      ['ناگاه یکی کوزه برآورد خروش', 'کو کوزه‌گر و کوزه‌خر و کوزه‌فروش'],
    ],
    source: 'offline',
  },
  {
    id: 'khayyam-fallback-4',
    title: 'رباعی شماره ۴',
    poet: 'حکیم عمر خیام',
    couplets: [
      ['ابر آمد و باز بر سر سبزه گریست', 'بی بادهٔ گلرنگ نمی‌باید زیست'],
      ['این سبزه که امروز تماشاگه ماست', 'تا سبزهٔ خاک ما تماشاگه کیست'],
    ],
    source: 'offline',
  },
  {
    id: 'khayyam-fallback-5',
    title: 'رباعی شماره ۵',
    poet: 'حکیم عمر خیام',
    couplets: [
      ['ای دوست بیا تا غم فردا نخوریم', 'وین یکدم عمر را غنیمت شمریم'],
      ['فردا که ازین دیر فنا درگذریم', 'با هفت هزار سالگان سر بسریم'],
    ],
    source: 'offline',
  },
  {
    id: 'khayyam-fallback-6',
    title: 'رباعی شماره ۶',
    poet: 'حکیم عمر خیام',
    couplets: [
      ['بر چهرهٔ گل نسیم نوروز خوش است', 'در صحن چمن روی دل‌افروز خوش است'],
      ['از دی که گذشت هر چه گویی خوش نیست', 'خوش باش و ز دی مگو که امروز خوش است'],
    ],
    source: 'offline',
  },
  {
    id: 'khayyam-fallback-7',
    title: 'رباعی شماره ۷',
    poet: 'حکیم عمر خیام',
    couplets: [
      ['آن قصر که بهرام در او جام گرفت', 'آهو بچه کرد و روبه آرام گرفت'],
      ['بهرام که گور می‌گرفتی همه عمر', 'دیدی که چگونه گور بهرام گرفت'],
    ],
    source: 'offline',
  },
  {
    id: 'khayyam-fallback-8',
    title: 'رباعی شماره ۸',
    poet: 'حکیم عمر خیام',
    couplets: [
      ['گر دست دهد ز مغز گندم نانی', 'وز می دو منی ز گوسفندی رانی'],
      ['با لاله‌رخی و گوشهٔ بستانی', 'عیشی بود آن نه حد هر سلطانی'],
    ],
    source: 'offline',
  },
];

let cachedPoetId = null;
let cachedRubaiCatId = null;
let lastFallbackIndex = -1;

function pickFallbackRubai() {
  let idx = Math.floor(Math.random() * FALLBACK_KHAYYAM_RUBAIYAT.length);
  if (idx === lastFallbackIndex) {
    idx = (idx + 1) % FALLBACK_KHAYYAM_RUBAIYAT.length;
  }
  lastFallbackIndex = idx;
  return FALLBACK_KHAYYAM_RUBAIYAT[idx];
}

const CLEAN_CHROME_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36';

async function fetchJsonWithTimeout(url, timeoutMs = 7000, fetchImpl = globalThis.fetch) {
  if (typeof fetchImpl !== 'function') {
    throw new Error('fetch unavailable');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': CLEAN_CHROME_UA,
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function resolveKhayyamIds(fetchImpl) {
  if (cachedPoetId) {
    return { poetId: cachedPoetId, catId: cachedRubaiCatId };
  }
  try {
    const poetData = await fetchJsonWithTimeout(`${GANJOOR_BASE}/poet/khayyam`, 7000, fetchImpl);
    const poet = poetData?.poet || poetData;
    if (poet?.id) {
      cachedPoetId = poet.id;
    }
    const rootCat = poetData?.cat;
    if (rootCat?.children && Array.isArray(rootCat.children)) {
      const rubaiCat = rootCat.children.find(
        (c) =>
          (typeof c.fullUrl === 'string' && c.fullUrl.includes('robaee')) ||
          (typeof c.title === 'string' && c.title.includes('رباعی'))
      );
      if (rubaiCat?.id) {
        cachedRubaiCatId = rubaiCat.id;
      }
    }
  } catch {
    // Fall back to known Khayyam poetId=3 and still attempt the random poem request online
  }
  return { poetId: cachedPoetId || 3, catId: cachedRubaiCatId };
}

function parseVersesToCouplets(poem) {
  const verses = Array.isArray(poem?.verses) ? poem.verses : [];
  const texts = verses
    .map((v) => (typeof v?.text === 'string' ? v.text.trim() : ''))
    .filter(Boolean);
  if (texts.length >= 4) {
    return [
      [texts[0], texts[1]],
      [texts[2], texts[3]],
    ];
  }
  if (typeof poem?.plainText === 'string') {
    const lines = poem.plainText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length >= 4) {
      return [
        [lines[0], lines[1]],
        [lines[2], lines[3]],
      ];
    }
  }
  return null;
}

async function getRandomKhayyamRubai(options = {}) {
  const fetchImpl = typeof options?.fetchImpl === 'function' ? options.fetchImpl : globalThis.fetch;
  if (typeof options?.isOnline === 'function' && !options.isOnline()) {
    return pickFallbackRubai();
  }
  try {
    const { poetId, catId } = await resolveKhayyamIds(fetchImpl);
    const query = catId
      ? `poetId=${encodeURIComponent(poetId)}&catId=${encodeURIComponent(catId)}`
      : `poetId=${encodeURIComponent(poetId)}`;
    const poem = await fetchJsonWithTimeout(`${GANJOOR_BASE}/poem/random?${query}`, 7000, fetchImpl);
    const couplets = parseVersesToCouplets(poem);
    if (!couplets) {
      return pickFallbackRubai();
    }
    return {
      id: String(poem.id || Date.now()),
      title: typeof poem.title === 'string' ? poem.title : 'رباعیات خیام',
      poet: 'حکیم عمر خیام',
      couplets,
      ganjoorUrl:
        typeof poem.fullUrl === 'string' &&
        poem.fullUrl.startsWith('/') &&
        !poem.fullUrl.startsWith('//')
          ? `https://ganjoor.net${poem.fullUrl}`
          : 'https://ganjoor.net/khayyam',
      source: 'ganjoor',
    };
  } catch {
    return pickFallbackRubai();
  }
}

module.exports = {
  FALLBACK_KHAYYAM_RUBAIYAT,
  getRandomKhayyamRubai,
};
