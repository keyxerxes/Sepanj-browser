#!/usr/bin/env node
/**
 * Sepanj Browser — Release Notes Generator (scripts/release-notes.mjs)
 *
 * Reads src/data/releases.json (single source of truth) and outputs polished
 * bilingual Markdown (Persian + English) for GitHub Releases.
 *
 * Usage:
 *   node scripts/release-notes.mjs --version 1.3.0 --out release/release-notes.md
 *   node scripts/release-notes.mjs --check
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RELEASES_PATH = path.join(ROOT_DIR, 'src', 'data', 'releases.json');

function readCatalog() {
  const raw = JSON.parse(fs.readFileSync(RELEASES_PATH, 'utf8'));
  if (!raw || !Array.isArray(raw.releases)) {
    throw new Error('src/data/releases.json must contain a "releases" array.');
  }
  return raw.releases;
}

function normalizeVersion(raw) {
  return String(raw || '')
    .trim()
    .replace(/^v/i, '')
    .replace(/\s+/g, '');
}

function formatEntryMarkdown(entry, versionLabel) {
  const ver = versionLabel || entry.version;
  const lines = [];

  lines.push(`## فارسی — تغییرات نسخه ${ver}`);
  if (entry.date) lines.push(`تاریخ انتشار: ${entry.date}`);
  if (entry.title?.fa) lines.push('', `**${entry.title.fa}**`);
  if (entry.summary?.fa) lines.push('', entry.summary.fa);

  if (Array.isArray(entry.features?.fa) && entry.features.fa.length > 0) {
    lines.push('', '### ویژگی‌های جدید');
    for (const item of entry.features.fa) lines.push(`- ${item}`);
  }
  if (Array.isArray(entry.improvements?.fa) && entry.improvements.fa.length > 0) {
    lines.push('', '### بهبودها');
    for (const item of entry.improvements.fa) lines.push(`- ${item}`);
  }
  if (Array.isArray(entry.fixes?.fa) && entry.fixes.fa.length > 0) {
    lines.push('', '### رفع اشکال‌ها');
    for (const item of entry.fixes.fa) lines.push(`- ${item}`);
  }

  lines.push('', '---', '');

  lines.push(`## English — Release Notes v${ver}`);
  if (entry.date) lines.push(`Release Date: ${entry.date}`);
  if (entry.title?.en) lines.push('', `**${entry.title.en}**`);
  if (entry.summary?.en) lines.push('', entry.summary.en);

  if (Array.isArray(entry.features?.en) && entry.features.en.length > 0) {
    lines.push('', '### New Features');
    for (const item of entry.features.en) lines.push(`- ${item}`);
  }
  if (Array.isArray(entry.improvements?.en) && entry.improvements.en.length > 0) {
    lines.push('', '### Improvements');
    for (const item of entry.improvements.en) lines.push(`- ${item}`);
  }
  if (Array.isArray(entry.fixes?.en) && entry.fixes.en.length > 0) {
    lines.push('', '### Bug Fixes');
    for (const item of entry.fixes.en) lines.push(`- ${item}`);
  }

  return `${lines.join('\n')}\n`;
}

function formatFallbackMarkdown(version) {
  const lines = [
    `## فارسی — تغییرات نسخه ${version}`,
    '',
    'این نسخه شامل بهبودهای پایداری، بهینه‌سازی عملکرد و رفع اشکال‌های جزئی در مرورگر سپنج است.',
    '',
    '### بهبودها',
    '- به‌روزرسانی‌های داخلی و بهبود پایداری در استفاده روزمره',
    '',
    '---',
    '',
    `## English — Release Notes v${version}`,
    '',
    'This release includes stability improvements, performance tuning, and minor bug fixes for Sepanj Browser.',
    '',
    '### Improvements',
    '- Internal updates and reliability improvements for everyday browsing',
    '',
  ];
  return lines.join('\n');
}

function parseArgs(argv) {
  const opts = { check: false, version: '', out: '' };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--check') opts.check = true;
    else if (arg === '--version' && argv[i + 1]) opts.version = argv[++i];
    else if (arg === '--out' && argv[i + 1]) opts.out = argv[++i];
  }
  return opts;
}

function validateCatalog(releases) {
  const seen = new Set();
  for (const r of releases) {
    if (!r || typeof r.version !== 'string' || !/^\d+\.\d+\.\d+/.test(r.version)) {
      throw new Error(`Invalid release version entry: ${JSON.stringify(r?.version)}`);
    }
    if (seen.has(r.version)) {
      throw new Error(`Duplicate release version in src/data/releases.json: ${r.version}`);
    }
    seen.add(r.version);
    for (const field of ['title', 'summary']) {
      if (!r[field] || typeof r[field].fa !== 'string' || typeof r[field].en !== 'string') {
        throw new Error(`Release ${r.version} is missing bilingual "${field}" strings.`);
      }
    }
    for (const field of ['features', 'improvements', 'fixes']) {
      if (!r[field] || !Array.isArray(r[field].fa) || !Array.isArray(r[field].en)) {
        throw new Error(`Release ${r.version} is missing bilingual "${field}" arrays.`);
      }
    }
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const releases = readCatalog();
  validateCatalog(releases);

  if (opts.check) {
    console.log(`Release catalog valid: ${releases.length} releases verified.`);
    return;
  }

  const targetVersion = normalizeVersion(opts.version);
  if (!targetVersion) {
    throw new Error('Missing --version argument.');
  }

  const exact = releases.find((item) => normalizeVersion(item.version) === targetVersion);
  const markdown = exact
    ? formatEntryMarkdown(exact, targetVersion)
    : formatFallbackMarkdown(targetVersion);

  if (opts.out) {
    const outPath = path.resolve(ROOT_DIR, opts.out);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, markdown, 'utf8');
    console.log(
      `Generated release notes for v${targetVersion} (${exact ? 'catalog entry' : 'fallback'}) -> ${opts.out}`
    );
  } else {
    process.stdout.write(markdown);
  }
}

main();
