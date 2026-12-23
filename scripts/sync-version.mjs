#!/usr/bin/env node
/**
 * Sepanj Browser — Version Sync & CI Auto-Bump Script (scripts/sync-version.mjs)
 *
 * Modes:
 *   --check         Fail if root package.json and electron/package.json versions differ
 *   --sync          Copy root package.json version into electron/package.json
 *   --auto-bump-ci  Query GitHub Releases; if current version already exists (or <= latest),
 *                   bump patch version in BOTH package.json files and emit GITHUB_OUTPUT vars.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { computeNextReleaseVersion } = require('../electron/auto-updater.js');

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT_PKG_PATH = path.join(ROOT_DIR, 'package.json');
const ELECTRON_PKG_PATH = path.join(ROOT_DIR, 'electron', 'package.json');

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJson(filePath, obj) {
  fs.writeFileSync(filePath, `${JSON.stringify(obj, null, 2)}\n`, 'utf8');
}

function writeGithubOutput(entries) {
  const outputPath = process.env.GITHUB_OUTPUT;
  if (!outputPath) return;
  const lines = Object.entries(entries).map(([k, v]) => `${k}=${String(v)}`);
  fs.appendFileSync(outputPath, `${lines.join('\n')}\n`, 'utf8');
}

async function fetchExistingReleaseTags(repository, token) {
  const tags = [];
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Sepanj-Browser-Release-Bot',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  for (let page = 1; page <= 10; page += 1) {
    const url = `https://api.github.com/repos/${repository}/releases?per_page=100&page=${page}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    let res;
    try {
      res = await fetch(url, { headers, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
    if (res.status === 404) {
      return tags;
    }
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`GitHub Releases API returned HTTP ${res.status}: ${body.slice(0, 200)}`);
    }
    const items = await res.json();
    if (!Array.isArray(items) || items.length === 0) {
      break;
    }
    for (const item of items) {
      if (item && typeof item.tag_name === 'string' && item.tag_name.trim()) {
        tags.push(item.tag_name.trim());
      }
    }
    if (items.length < 100) {
      break;
    }
  }
  return tags;
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const rootPkg = readJson(ROOT_PKG_PATH);
  const electronPkg = readJson(ELECTRON_PKG_PATH);

  if (args.has('--check')) {
    if (rootPkg.version !== electronPkg.version) {
      console.error(
        `Version mismatch: package.json=${rootPkg.version}, electron/package.json=${electronPkg.version}`
      );
      process.exit(1);
    }
    console.log(`Versions are in sync: ${rootPkg.version}`);
    return;
  }

  if (args.has('--sync')) {
    electronPkg.version = rootPkg.version;
    writeJson(ELECTRON_PKG_PATH, electronPkg);
    console.log(`Synced electron/package.json to ${rootPkg.version}`);
    return;
  }

  if (args.has('--auto-bump-ci')) {
    const repository = process.env.GITHUB_REPOSITORY || 'keyxerxes/sepanj-browser';
    const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';

    const existingTags = await fetchExistingReleaseTags(repository, token);
    const result = computeNextReleaseVersion(rootPkg.version, existingTags);

    if (rootPkg.version !== result.version) {
      rootPkg.version = result.version;
      writeJson(ROOT_PKG_PATH, rootPkg);
    }
    if (electronPkg.version !== result.version) {
      electronPkg.version = result.version;
      writeJson(ELECTRON_PKG_PATH, electronPkg);
    }

    console.log(
      `Release version resolved: ${result.version} (tag: ${result.tag}, bumped: ${result.bumped}, existing releases: ${existingTags.length})`
    );
    writeGithubOutput({
      version: result.version,
      tag: result.tag,
      bumped: result.bumped ? 'true' : 'false',
    });
    return;
  }

  console.error('Usage: node scripts/sync-version.mjs <--check|--sync|--auto-bump-ci>');
  process.exit(1);
}

main().catch((err) => {
  console.error(err && err.stack ? err.stack : String(err));
  process.exit(1);
});
