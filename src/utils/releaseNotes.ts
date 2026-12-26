import type { BrowserLanguage } from '../types/browser';
import { getBaseFallbackLanguage } from '../i18n/extraLanguages';
import releasesCatalogJson from '../data/releases.json';

export interface BilingualText {
  fa: string;
  en: string;
}

export interface BilingualList {
  fa: string[];
  en: string[];
}

export interface ReleaseNoteEntry {
  version: string;
  date: string;
  title: BilingualText;
  summary: BilingualText;
  features: BilingualList;
  improvements: BilingualList;
  fixes: BilingualList;
}

export interface LocalizedReleaseSection {
  title: string;
  summary: string;
  features: string[];
  improvements: string[];
  fixes: string[];
}

export interface ParsedReleaseNotes {
  hasFa: boolean;
  hasEn: boolean;
  fa: LocalizedReleaseSection;
  en: LocalizedReleaseSection;
}

export const WHATS_NEW_URL = 'sepanj://whats-new';

export const RELEASES_CATALOG: ReleaseNoteEntry[] = Array.isArray(
  (releasesCatalogJson as { releases?: unknown }).releases
)
  ? (releasesCatalogJson as { releases: ReleaseNoteEntry[] }).releases
  : [];

export function normalizeReleaseVersion(raw?: string | null): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.trim().replace(/^v/i, '');
  const match = cleaned.match(/^(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)/);
  return match ? match[1] : '';
}

function parseSemverParts(raw?: string | null): {
  major: number;
  minor: number;
  patch: number;
  prerelease: string[];
} | null {
  const norm = normalizeReleaseVersion(raw);
  if (!norm) return null;
  const match = norm.match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/);
  if (!match) return null;
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4] ? match[4].split('.') : [],
  };
}

export function compareReleaseSemver(a?: string | null, b?: string | null): number {
  const pa = parseSemverParts(a);
  const pb = parseSemverParts(b);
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
    if (numA && numB) return Number(idA) > Number(idB) ? 1 : -1;
    if (numA !== numB) return numA ? -1 : 1;
    return idA > idB ? 1 : -1;
  }
  return 0;
}

export function getSortedReleases(catalog: ReleaseNoteEntry[] = RELEASES_CATALOG): ReleaseNoteEntry[] {
  return [...catalog].sort((a, b) => compareReleaseSemver(b.version, a.version));
}

export function findReleaseEntry(
  version?: string | null,
  catalog: ReleaseNoteEntry[] = RELEASES_CATALOG
): ReleaseNoteEntry | null {
  const norm = normalizeReleaseVersion(version);
  if (!norm) return null;
  return catalog.find((item) => normalizeReleaseVersion(item.version) === norm) || null;
}

/**
 * Collects all releases strictly newer than `fromVersion` and up to `toVersion` (inclusive),
 * sorted newest-first so users who skipped multiple updates see a complete catch-up list.
 */
export function getReleasesSince(
  fromVersion?: string | null,
  toVersion?: string | null,
  catalog: ReleaseNoteEntry[] = RELEASES_CATALOG
): ReleaseNoteEntry[] {
  const sorted = getSortedReleases(catalog);
  const normFrom = normalizeReleaseVersion(fromVersion);
  const normTo = normalizeReleaseVersion(toVersion);

  if (!normFrom) {
    return normTo ? sorted.filter((r) => compareReleaseSemver(r.version, normTo) <= 0) : sorted;
  }

  return sorted.filter((entry) => {
    const aboveFrom = compareReleaseSemver(entry.version, normFrom) > 0;
    const withinTo = normTo ? compareReleaseSemver(entry.version, normTo) <= 0 : true;
    return aboveFrom && withinTo;
  });
}

export function buildWhatsNewUrl(fromVersion?: string | null): string {
  const norm = normalizeReleaseVersion(fromVersion);
  return norm ? `${WHATS_NEW_URL}?from=${encodeURIComponent(norm)}` : WHATS_NEW_URL;
}

export function parseWhatsNewUrl(rawUrl: string): { fromVersion: string | null } {
  if (!rawUrl || !rawUrl.startsWith(WHATS_NEW_URL)) {
    return { fromVersion: null };
  }
  const qIndex = rawUrl.indexOf('?');
  if (qIndex === -1) return { fromVersion: null };
  try {
    const params = new URLSearchParams(rawUrl.slice(qIndex + 1));
    const fromRaw = params.get('from');
    const norm = normalizeReleaseVersion(fromRaw);
    return { fromVersion: norm || null };
  } catch {
    return { fromVersion: null };
  }
}

export function hasPersianCharacters(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

function emptySection(): LocalizedReleaseSection {
  return { title: '', summary: '', features: [], improvements: [], fixes: [] };
}

function cleanBulletLine(line: string): string {
  return line
    .replace(/^\s*[-*•]\s+/, '')
    .replace(/^\s*\d+[.)]\s+/, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1')
    .trim();
}

function detectCategory(heading: string): 'features' | 'improvements' | 'fixes' | null {
  const h = heading.toLowerCase();
  if (/ویژگی|جدید|قابلیت|new\s+feature|features?|added|highlights?/i.test(h)) return 'features';
  if (/بهبود|بهینه‌|تغییر|improvement|enhanc|changed|updated|performance/i.test(h)) return 'improvements';
  if (/رفع|اصلاح|باگ|اشکال|fix|bug|patch|resolved/i.test(h)) return 'fixes';
  return null;
}

function hasSectionContent(sec: LocalizedReleaseSection): boolean {
  return Boolean(
    sec.title ||
      sec.summary ||
      sec.features.length > 0 ||
      sec.improvements.length > 0 ||
      sec.fixes.length > 0
  );
}

function sanitizeMarkdownText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
    .replace(/<[^>]{0,200}>/g, '')
    .trim();
}

/**
 * Safely parses bilingual or plain GitHub Release Markdown into categorized
 * plain-text lists for both Persian (`fa`) and English (`en`) without HTML injection.
 */
export function parseBilingualReleaseMarkdown(raw?: string | null): ParsedReleaseNotes {
  const fa = emptySection();
  const en = emptySection();
  if (!raw || typeof raw !== 'string') {
    return { hasFa: false, hasEn: false, fa, en };
  }

  const cleaned = sanitizeMarkdownText(raw);
  if (!cleaned) {
    return { hasFa: false, hasEn: false, fa, en };
  }

  const lines = cleaned.split('\n');
  let activeLang: BrowserLanguage | null = null;
  let activeCategory: 'features' | 'improvements' | 'fixes' | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Ignore horizontal rules or GitHub auto-footer download tips
    if (/^[-*_]{3,}$/.test(line)) {
      activeCategory = null;
      continue;
    }
    if (/^full changelog:/i.test(line) || /^متن کامل تغییرات/i.test(line)) {
      continue;
    }

    // Detect markdown headings (#, ##, ###)
    const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      const headingText = headingMatch[1].replace(/[*`]/g, '').trim();

      if (
        hasPersianCharacters(headingText) &&
        (headingText.startsWith('فارسی') || headingText.includes('تغییرات نسخه'))
      ) {
        activeLang = 'fa';
        activeCategory = null;
        continue;
      }
      if (
        !hasPersianCharacters(headingText) &&
        (/^(english|release notes|what's new)\b/i.test(headingText))
      ) {
        activeLang = 'en';
        activeCategory = null;
        continue;
      }

      const detectedCat = detectCategory(headingText);
      if (detectedCat) {
        activeCategory = detectedCat;
        if (hasPersianCharacters(headingText)) activeLang = 'fa';
        else if (!activeLang) activeLang = 'en';
        continue;
      }

      // Skip GitHub's "What's Changed" / "New Contributors" boilerplate title lines
      if (/new contributors|full changelog/i.test(headingText)) {
        activeCategory = null;
        continue;
      }

      // Otherwise treat heading as a section title if not yet populated
      const lineLang: BrowserLanguage = hasPersianCharacters(headingText) ? 'fa' : 'en';
      activeLang = lineLang;
      activeCategory = null;
      const target = lineLang === 'fa' ? fa : en;
      if (!target.title) target.title = headingText;
      continue;
    }

    // Detect bullet items (- / * / 1.)
    if (/^([-*•]|\d+[.)])\s+/.test(line)) {
      const text = cleanBulletLine(line);
      if (!text) continue;
      const lineLang: BrowserLanguage = activeLang || (hasPersianCharacters(text) ? 'fa' : 'en');
      const target = lineLang === 'fa' ? fa : en;
      const bucket = activeCategory || 'features';
      target[bucket].push(text);
      continue;
    }

    // Standalone bold line before categories -> release title
    const boldLineMatch = line.match(/^\*\*([^*]+)\*\*$/);
    if (boldLineMatch && !activeCategory) {
      const boldText = boldLineMatch[1].trim();
      const lineLang: BrowserLanguage = activeLang || (hasPersianCharacters(boldText) ? 'fa' : 'en');
      const target = lineLang === 'fa' ? fa : en;
      if (!target.title) {
        target.title = boldText;
        continue;
      }
    }

    // Skip release date metadata lines (already shown in UI header)
    if (/^(تاریخ انتشار|release date)\s*:/i.test(line)) {
      continue;
    }

    // Regular paragraph line (summary / intro)
    const plain = cleanBulletLine(line);
    if (!plain) continue;
    const lineLang: BrowserLanguage = activeLang || (hasPersianCharacters(plain) ? 'fa' : 'en');
    const target = lineLang === 'fa' ? fa : en;
    if (!target.summary) {
      target.summary = plain;
    } else if (!activeCategory) {
      target.summary = `${target.summary} ${plain}`;
    } else {
      target[activeCategory].push(plain);
    }
  }

  return {
    hasFa: hasSectionContent(fa),
    hasEn: hasSectionContent(en),
    fa,
    en,
  };
}

export function pickLocalizedReleaseSection(
  parsed: ParsedReleaseNotes,
  preferredLang: BrowserLanguage
): { section: LocalizedReleaseSection; effectiveLang: BrowserLanguage; isFallback: boolean } {
  const baseLang = getBaseFallbackLanguage(preferredLang);
  if (baseLang === 'fa') {
    if (parsed.hasFa) return { section: parsed.fa, effectiveLang: 'fa', isFallback: false };
    if (parsed.hasEn) return { section: parsed.en, effectiveLang: 'en', isFallback: true };
  } else {
    if (parsed.hasEn) return { section: parsed.en, effectiveLang: 'en', isFallback: false };
    if (parsed.hasFa) return { section: parsed.fa, effectiveLang: 'fa', isFallback: true };
  }
  return { section: emptySection(), effectiveLang: baseLang, isFallback: false };
}

export function formatReleaseEntryMarkdown(entry: ReleaseNoteEntry): string {
  const lines: string[] = [];

  lines.push(`## فارسی — تغییرات نسخه ${entry.version}`);
  if (entry.title.fa) lines.push(`**${entry.title.fa}**`);
  if (entry.summary.fa) lines.push('', entry.summary.fa);

  if (entry.features.fa.length > 0) {
    lines.push('', '### ویژگی‌های جدید');
    for (const item of entry.features.fa) lines.push(`- ${item}`);
  }
  if (entry.improvements.fa.length > 0) {
    lines.push('', '### بهبودها');
    for (const item of entry.improvements.fa) lines.push(`- ${item}`);
  }
  if (entry.fixes.fa.length > 0) {
    lines.push('', '### رفع اشکال‌ها');
    for (const item of entry.fixes.fa) lines.push(`- ${item}`);
  }

  lines.push('', '---', '');

  lines.push(`## English — Release Notes v${entry.version}`);
  if (entry.title.en) lines.push(`**${entry.title.en}**`);
  if (entry.summary.en) lines.push('', entry.summary.en);

  if (entry.features.en.length > 0) {
    lines.push('', '### New Features');
    for (const item of entry.features.en) lines.push(`- ${item}`);
  }
  if (entry.improvements.en.length > 0) {
    lines.push('', '### Improvements');
    for (const item of entry.improvements.en) lines.push(`- ${item}`);
  }
  if (entry.fixes.en.length > 0) {
    lines.push('', '### Bug Fixes');
    for (const item of entry.fixes.en) lines.push(`- ${item}`);
  }

  return `${lines.join('\n')}\n`;
}

export function countEntryChanges(entry: ReleaseNoteEntry): number {
  return (
    entry.features.fa.length +
    entry.improvements.fa.length +
    entry.fixes.fa.length
  );
}

export function countSectionChanges(section: LocalizedReleaseSection): number {
  return (
    section.features.length +
    section.improvements.length +
    section.fixes.length
  );
}
