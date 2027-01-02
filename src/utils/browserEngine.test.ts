import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import {
  resolveNavigationInput,
  extractChromeStoreId,
  normalizeDomain,
  formatBytes,
  formatTimerSeconds,
  selectTabWithSplitGuard,
  appendTabHistory,
  validateCustomBlockedDomain,
  parseSepanjSearchUrl,
  localPathToFileUrl,
  isLocalFileUrl,
  isElectronViewUrl,
  detectMediaKindFromUrl,
  extractDisplayTitleFromUrl,
  isBuiltInPdfTarget,
  DEFAULT_EXTENSIONS,
  createNewTab,
  DEFAULT_BOOKMARKS,
  SPOOF_PRESETS,
} from './browserEngine';
import { PDFDocument, degrees } from 'pdf-lib';
import {
  sanitizeAnnouncementFeed,
  sanitizeAnnouncementUrl,
  sanitizeAnnouncementImageUrl,
  filterActiveAnnouncements,
  recordAnnouncementDismiss,
  recordAnnouncementSnooze,
  parseAnnouncementDismissMap,
} from './announcementEngine';
import {
  DEFAULT_WORKSPACE_ID,
  GUEST_WORKSPACE_ID,
  createDefaultWorkspaces,
  getElectronPartitionForWorkspace,
  hydrateWorkspaceFields,
  switchWorkspaceState,
  createWorkspaceInState,
  deleteWorkspaceInState,
  createTabGroupInState,
  assignTabToGroupInState,
  toggleTabGroupCollapsedInState,
  updateTabGroupInState,
  ungroupTabGroupInState,
  closeTabGroupInState,
} from './workspaceEngine';
import {
  createAnnotationHistoryState,
  createEmptyPdfAnnotations,
  pushAnnotationHistory,
  undoAnnotationHistory,
  redoAnnotationHistory,
  exportAnnotatedPdfBytes,
  getPdfDraftStorageKey,
} from './pdfAnnotator';
import {
  DEFAULT_TOOLBAR_LAYOUT,
  TOOLBAR_WIDGET_CATALOG,
  sanitizeToolbarLayout,
  getAvailableWidgets,
  moveToolbarWidget,
} from './toolbarWidgets';
import {
  SEPANJ_STORE_APPS,
  filterSepanjStoreApps,
  createExtensionFromStoreApp,
} from './sepanjStoreCatalog';
import {
  BROWSER_HELP_TOPICS,
  filterBrowserHelpTopics,
} from './browserHelpGuide';
import { CAMERA_POLICY_META } from './mediaProcessor';
import {
  computeSignatureDiffPercent,
  estimateCompressedSlidesPdfBytes,
  estimateDataUrlBytes,
  normalizeSlideCropRect,
  pruneRedundantSlides,
  resolveAdaptiveSlidePdfProfile,
} from './slideSnapper';
import {
  appendManualMirrorFrame,
  clearUnpinnedBeforeEraseFrames,
  createInitialBeforeEraseState,
  formatRelativeAge,
  processBeforeEraseFrame,
  pruneBeforeEraseFrames,
  removeBeforeEraseFrame,
  togglePinBeforeEraseFrame,
  type PendingStableFrame,
} from './timeMirrorEngine';
import {
  DEFAULT_PRINT_SETTINGS,
  PRINT_QUALITY_PRESETS,
  SAVE_AS_PDF_PRINTER_ID,
  applyInkSaverToRgba,
  buildElectronPrintOptions,
  buildWebPrintFilterCss,
  estimateInkSavingsPercent,
  estimatePhysicalSheets,
  getPaperDimensionsMm,
  parsePrintPageRanges,
  resolveInkProfile,
  resolveMarginsMm,
  resolveSelectedPages,
  sanitizePrintFilename,
} from './printEngine';
import {
  BROWSER_PDF_CREDIT_TEXT,
  BROWSER_PDF_CREDIT_TEXT_EN,
  buildSlidesPrintableHtml,
  detectReadingDirection,
  escapeHtmlText,
  isSafeArticleImageUrl,
  resolvePdfFooterParts,
} from './cleanReader';
import {
  analyzeArabicWord,
  analyzeArabicExamText,
  buildVerbConjugationTable,
  normalizeArabicText,
} from './arabicExamAnalyzer';
import {
  REPLAY_SEGMENT_DURATION_MS,
  decodeInt16Base64ToFloat32,
  formatReplayClock,
  pruneReplaySegments,
  sumReplayBytes,
  sumReplayDurationMs,
} from './classReplayBuffer';
import {
  DEFAULT_BOSS_MODE_SETTINGS,
  DEFAULT_PERFORMANCE_SETTINGS,
  applyPerformancePreset,
  isWidgetVisibleInBossMode,
  sanitizeBossModeSettings,
  sanitizePerformanceSettings,
  shouldAutoSleepTab,
} from './performanceControl';
import {
  MAX_CLOSED_TABS,
  prepareStartupSessionState,
  pushClosedTab,
  pushClosedTabsBatch,
  reopenClosedTabInState,
  restorePreviousSessionInState,
  dismissPreviousSessionInState,
  createSavedSessionInState,
  restoreSavedSessionInState,
  deleteSavedSessionInState,
  computeMiniWindowBounds,
} from './sessionEngine';
import type { BrowserPersistedState } from '../types/browser';
import {
  RELEASES_CATALOG,
  buildWhatsNewUrl,
  formatReleaseEntryMarkdown,
  getReleasesSince,
  getSortedReleases,
  parseBilingualReleaseMarkdown,
  parseWhatsNewUrl,
  pickLocalizedReleaseSection,
} from './releaseNotes';
import {
  getLocalizedCameraPolicyMeta,
  getLocalizedHelpCategories,
  getLocalizedHelpTopics,
  getLocalizedStoreCategories,
  getLocalizedStoreApps,
  getLocalizedWidgetMeta,
} from '../i18n/dictionaries/catalog';
import type { BrowserTab, CameraPolicy, PrivacySettings } from '../types/browser';

const defaultPrivacy: PrivacySettings = {
  httpsOnly: true,
  adAndTrackerBlocking: true,
  webrtcIpProtection: true,
  safeSearch: true,
  clearDataOnExit: false,
  customBlockedDomains: ['example-blocked.ir'],
};

test('blocks dangerous protocols like cmd://, powershell://, vbscript:, and javascript:', () => {
  const cmdRes = resolveNavigationInput('cmd://calc.exe', defaultPrivacy);
  assert.equal(cmdRes.status, 'blocked-protocol');
  assert.equal(cmdRes.matchedRule, 'cmd:');

  const psRes = resolveNavigationInput('powershell://Invoke-Expression', defaultPrivacy);
  assert.equal(psRes.status, 'blocked-protocol');
  assert.equal(psRes.matchedRule, 'powershell:');

  const vbsRes = resolveNavigationInput('vbscript:msgbox(1)', defaultPrivacy);
  assert.equal(vbsRes.status, 'blocked-protocol');
  assert.equal(vbsRes.matchedRule, 'vbscript:');

  const jsRes = resolveNavigationInput('javascript:alert(1)', defaultPrivacy);
  assert.equal(jsRes.status, 'blocked-protocol');
  assert.equal(jsRes.matchedRule, 'javascript:');
});

test('upgrades HTTP URLs to HTTPS when HTTPS-Only mode is enabled', () => {
  const res = resolveNavigationInput('http://ganjoor.net/khayyam', defaultPrivacy);
  assert.equal(res.status, 'ok');
  assert.equal(res.url, 'https://ganjoor.net/khayyam');
  assert.equal(res.upgradedHttps, true);
});

test('blocks default ad/tracker domains and user custom blocked domains', () => {
  const adRes = resolveNavigationInput('https://sub.doubleclick.net/pixel', defaultPrivacy);
  assert.equal(adRes.status, 'blocked-domain');
  assert.equal(adRes.matchedRule, 'doubleclick.net');

  const customRes = resolveNavigationInput('https://www.example-blocked.ir/home', defaultPrivacy);
  assert.equal(customRes.status, 'blocked-domain');
  assert.equal(customRes.matchedRule, 'example-blocked.ir');
});

test('routes plain keyword queries to built-in SafeSearch page and enforces SafeSearch on Google/Bing URLs', () => {
  const searchRes = resolveNavigationInput('خیام نیشابوری', defaultPrivacy);
  assert.equal(searchRes.status, 'ok');
  assert.ok(searchRes.url.startsWith('sepanj://search?'));
  assert.equal(searchRes.safeSearchApplied, true);
  const parsed = parseSepanjSearchUrl(searchRes.url);
  assert.equal(parsed.query, 'خیام نیشابوری');
  assert.equal(parsed.safeSearch, true);

  const googleRes = resolveNavigationInput('https://www.google.com/search?q=electron', defaultPrivacy);
  assert.equal(googleRes.status, 'ok');
  assert.ok(googleRes.url.includes('safe=active'));
  assert.equal(googleRes.safeSearchApplied, true);
});

test('extracts Chrome Web Store extension IDs from URLs and raw IDs', () => {
  const url =
    'https://chromewebstore.google.com/detail/ublock-origin/cjpalhdlnbpafiamejdnhcphjbkeiagm';
  assert.equal(extractChromeStoreId(url), 'cjpalhdlnbpafiamejdnhcphjbkeiagm');
  assert.equal(extractChromeStoreId('invalid-id'), null);
});

test('does not include VeePN in default extensions', () => {
  assert.equal(
    DEFAULT_EXTENSIONS.some((e) => /veepn/i.test(e.name) || e.id === 'majdfhpaihoncoakbjgbdhglocklcgno'),
    false
  );
});

test('formats domains, bytes, and focus timer values accurately', () => {
  assert.equal(normalizeDomain('https://www.Example.COM/path'), 'example.com');
  assert.equal(formatBytes(1536), '1.5 KB');
  assert.equal(formatTimerSeconds(125), '02:05');
});

test('swaps split panes cleanly when selecting the secondary split tab and never duplicates panes', () => {
  const swapped = selectTabWithSplitGuard('tab-a', 'tab-b', 'tab-b');
  assert.equal(swapped.activeTabId, 'tab-b');
  assert.equal(swapped.splitTabId, 'tab-a');

  const normal = selectTabWithSplitGuard('tab-a', 'tab-b', 'tab-c');
  assert.equal(normal.activeTabId, 'tab-c');
  assert.equal(normal.splitTabId, 'tab-b');
});

test('deduplicates consecutive identical URLs in tab history', () => {
  const same = appendTabHistory(['sepanj://newtab', 'sepanj://article'], 1, 'sepanj://article');
  assert.deepEqual(same.history, ['sepanj://newtab', 'sepanj://article']);
  assert.equal(same.historyIndex, 1);

  const next = appendTabHistory(['sepanj://newtab', 'sepanj://article'], 1, 'sepanj://media-lab');
  assert.deepEqual(next.history, ['sepanj://newtab', 'sepanj://article', 'sepanj://media-lab']);
  assert.equal(next.historyIndex, 2);
});

test('validates custom blocked domains against empty, invalid, and duplicate inputs', () => {
  assert.equal(validateCustomBlockedDomain('', []).ok, false);
  assert.equal(validateCustomBlockedDomain('not a domain', []).ok, false);
  assert.equal(validateCustomBlockedDomain('example.com', ['example.com']).ok, false);
  const valid = validateCustomBlockedDomain('https://www.Tracker.IR/ads', []);
  assert.equal(valid.ok, true);
  if (valid.ok) assert.equal(valid.domain, 'tracker.ir');
});

test('parses multi-label, numeric, single-char subdomain, query, and localhost URLs reliably', () => {
  const mobileWiki = resolveNavigationInput('en.m.wikipedia.org/wiki/Omar_Khayyam', defaultPrivacy);
  assert.equal(mobileWiki.status, 'ok');
  assert.equal(mobileWiki.url, 'https://en.m.wikipedia.org/wiki/Omar_Khayyam');

  const s3 = resolveNavigationInput('s3.amazonaws.com/bucket', defaultPrivacy);
  assert.equal(s3.status, 'ok');
  assert.equal(s3.url, 'https://s3.amazonaws.com/bucket');

  const local = resolveNavigationInput('localhost:3000/test', defaultPrivacy);
  assert.equal(local.status, 'ok');
  assert.equal(local.url, 'http://localhost:3000/test');

  const ddgAsset = resolveNavigationInput('https://duckduckgo.com/assets/logo.svg', defaultPrivacy);
  assert.equal(ddgAsset.status, 'ok');
  assert.equal(ddgAsset.url, 'https://duckduckgo.com/assets/logo.svg');
  assert.equal(ddgAsset.safeSearchApplied, false);
});

test('routes plain queries directly to Google Search in Electron mode and allows normal sites with Chrome defaults', () => {
  const chromeEverydayPrivacy: PrivacySettings = {
    httpsOnly: false,
    adAndTrackerBlocking: false,
    webrtcIpProtection: false,
    safeSearch: false,
    clearDataOnExit: false,
    customBlockedDomains: ['my-custom-block.ir'],
  };

  const googleSearch = resolveNavigationInput('آموزش پایتون', chromeEverydayPrivacy, {
    useGoogleSearch: true,
  });
  assert.equal(googleSearch.status, 'ok');
  assert.equal(
    googleSearch.url,
    `https://www.google.com/search?q=${encodeURIComponent('آموزش پایتون')}`
  );

  // Everyday sites (including analytics/ad domains) are not blocked when tracker blocker is off
  const analyticsUrl = resolveNavigationInput(
    'https://www.googletagmanager.com/gtm.js',
    chromeEverydayPrivacy
  );
  assert.equal(analyticsUrl.status, 'ok');

  // Explicit HTTP stays HTTP when httpsOnly is off
  const httpSite = resolveNavigationInput('http://example.com/page', chromeEverydayPrivacy);
  assert.equal(httpSite.status, 'ok');
  assert.equal(httpSite.url, 'http://example.com/page');

  // User custom blocked domains are still respected
  const customBlocked = resolveNavigationInput('https://my-custom-block.ir', chromeEverydayPrivacy);
  assert.equal(customBlocked.status, 'blocked-domain');
});

test('manages customizable toolbar and sidebar widget layout cleanly without duplicates', () => {
  // Default top bar should stay uncluttered and compact
  assert.ok(DEFAULT_TOOLBAR_LAYOUT.topBar.length <= 5);
  assert.ok(DEFAULT_TOOLBAR_LAYOUT.topBar.includes('camera'));
  assert.ok(DEFAULT_TOOLBAR_LAYOUT.topBar.includes('mic'));
  assert.ok(DEFAULT_TOOLBAR_LAYOUT.topBar.includes('screen-record'));
  assert.ok(DEFAULT_TOOLBAR_LAYOUT.sidebar.includes('extensions'));
  assert.ok(TOOLBAR_WIDGET_CATALOG.some((w) => w.id === 'screen-record'));
  assert.ok(TOOLBAR_WIDGET_CATALOG.some((w) => w.id === 'screenshot'));
  assert.ok(TOOLBAR_WIDGET_CATALOG.some((w) => w.id === 'unlock-copy'));
  assert.ok(TOOLBAR_WIDGET_CATALOG.some((w) => w.id === 'element-zapper'));
  assert.ok(TOOLBAR_WIDGET_CATALOG.some((w) => w.id === 'video-booster'));
  assert.ok(TOOLBAR_WIDGET_CATALOG.some((w) => w.id === 'timer-boost'));
  assert.ok(TOOLBAR_WIDGET_CATALOG.some((w) => w.id === 'asset-grabber'));
  assert.ok(TOOLBAR_WIDGET_CATALOG.some((w) => w.id === 'network-stutter'));
  assert.ok(TOOLBAR_WIDGET_CATALOG.some((w) => w.id === 'volume-boost'));
  assert.ok(TOOLBAR_WIDGET_CATALOG.some((w) => w.id === 'voice-clarity'));
  assert.ok(TOOLBAR_WIDGET_CATALOG.some((w) => w.id === 'clean-reader'));
  assert.ok(TOOLBAR_WIDGET_CATALOG.some((w) => w.id === 'slide-snapper'));

  // Sanitization strips invalid IDs and deduplicates widgets across both zones
  const sanitized = sanitizeToolbarLayout({
    topBar: ['camera', 'camera', 'not-a-widget' as never, 'mic'],
    sidebar: ['mic', 'bookmarks', 'bookmarks'],
  });
  assert.deepEqual(sanitized.topBar, ['camera', 'mic']);
  assert.deepEqual(sanitized.sidebar, ['bookmarks']);

  // Available widgets excludes placed items and keeps catalog complete
  const available = getAvailableWidgets(sanitized);
  assert.equal(
    available.length + sanitized.topBar.length + sanitized.sidebar.length,
    TOOLBAR_WIDGET_CATALOG.length
  );
  assert.equal(
    available.some((id) => id === 'camera' || id === 'mic' || id === 'bookmarks'),
    false
  );

  // Dragging a widget from available -> topBar at index 1
  const afterAdd = moveToolbarWidget(sanitized, 'zen-mode', 'topBar', 1);
  assert.deepEqual(afterAdd.topBar, ['camera', 'zen-mode', 'mic']);
  assert.deepEqual(afterAdd.sidebar, ['bookmarks']);

  // Dragging a widget from topBar -> sidebar at index 0
  const afterTransfer = moveToolbarWidget(afterAdd, 'mic', 'sidebar', 0);
  assert.deepEqual(afterTransfer.topBar, ['camera', 'zen-mode']);
  assert.deepEqual(afterTransfer.sidebar, ['mic', 'bookmarks']);

  // Removing a widget back to available tray
  const afterRemove = moveToolbarWidget(afterTransfer, 'zen-mode', 'available');
  assert.deepEqual(afterRemove.topBar, ['camera']);
  assert.ok(getAvailableWidgets(afterRemove).includes('zen-mode'));
});

test('provides 30+ Sepanj Web Store apps with educational, 3D games, and searchable browser help guide', () => {
  assert.ok(SEPANJ_STORE_APPS.length >= 30);

  // Educational & 3D categories are well populated
  const edu = filterSepanjStoreApps('', 'education');
  const games3d = filterSepanjStoreApps('', 'games-3d');
  assert.ok(edu.length >= 12);
  assert.ok(games3d.length >= 5);

  // Search finds Periodic Table in Persian and English
  const periodicResults = filterSepanjStoreApps('جدول تناوبی', 'all');
  assert.ok(periodicResults.some((a) => a.id === 'periodic-table'));

  // Converting a store app into an installed ExtensionItem preserves storeAppId & source
  const ext = createExtensionFromStoreApp(periodicResults[0]);
  assert.equal(ext.source, 'sepanj-store');
  assert.equal(ext.storeAppId, periodicResults[0].id);

  // Searchable help guide covers camera, data saver, screen record, power tools, web store, and drag-and-drop
  assert.ok(BROWSER_HELP_TOPICS.length >= 10);
  assert.ok(filterBrowserHelpTopics('دوربین', 'all').length >= 1);
  assert.ok(filterBrowserHelpTopics('مصرف اینترنت', 'all').length >= 1);
  assert.ok(filterBrowserHelpTopics('ضبط صفحه', 'all').length >= 1);
  assert.ok(filterBrowserHelpTopics('آزادسازی کپی', 'all').length >= 1);
  assert.ok(filterBrowserHelpTopics('اینترنت کُند ساختگی', 'all').length >= 1);
  assert.ok(filterBrowserHelpTopics('جدول تناوبی', 'all').length >= 1);
  assert.ok(filterBrowserHelpTopics('Drag', 'all').length >= 1);
});

test('enforces Internet Data Saver rules accurately in Electron privacy-blocker', () => {
  const require = createRequire(import.meta.url);
  const { evaluateNetworkRequest } = require('../../electron/privacy-blocker.js') as {
    evaluateNetworkRequest: (
      rawUrl: string,
      config: Record<string, unknown>,
      resourceType?: string
    ) => { action: string; reason?: string; rule?: string; savedKb?: number };
  };

  const baseConfig = {
    httpsOnly: false,
    adAndTrackerBlocking: false,
    safeSearch: false,
    customBlockedDomains: [],
    dataSaverEnabled: false,
    dataSaverBlockWebFonts: true,
    dataSaverBlockImages: false,
  };

  // When Data Saver is OFF, fonts, images, and pings are allowed
  assert.equal(
    evaluateNetworkRequest('https://fonts.gstatic.com/s/vazirmatn.woff2', baseConfig, 'font').action,
    'allow'
  );
  assert.equal(
    evaluateNetworkRequest('https://cdn.example.com/photo.jpg', baseConfig, 'image').action,
    'allow'
  );
  assert.equal(
    evaluateNetworkRequest('https://example.com/beacon', baseConfig, 'ping').action,
    'allow'
  );

  // When Data Saver is ON (default options: web fonts & trackers & pings blocked, images allowed)
  const saverOn = { ...baseConfig, dataSaverEnabled: true };
  const fontRes = evaluateNetworkRequest('https://fonts.gstatic.com/s/vazirmatn.woff2', saverOn, 'font');
  assert.equal(fontRes.action, 'block');
  assert.equal(fontRes.reason, 'data-saver');
  assert.equal(fontRes.rule, 'web-font');
  assert.ok((fontRes.savedKb ?? 0) > 0);

  const pingRes = evaluateNetworkRequest('https://example.com/beacon', saverOn, 'ping');
  assert.equal(pingRes.action, 'block');
  assert.equal(pingRes.reason, 'data-saver');
  assert.equal(pingRes.rule, 'telemetry-ping');

  const trackerRes = evaluateNetworkRequest('https://www.google-analytics.com/collect', saverOn, 'xhr');
  assert.equal(trackerRes.action, 'block');
  assert.equal(trackerRes.reason, 'data-saver');
  assert.equal(trackerRes.rule, 'google-analytics.com');

  // Images stay allowed unless dataSaverBlockImages is enabled
  assert.equal(
    evaluateNetworkRequest('https://cdn.example.com/photo.jpg', saverOn, 'image').action,
    'allow'
  );

  // When dataSaverBlockImages is enabled, heavy images are blocked but favicons pass through
  const blockImgs = { ...saverOn, dataSaverBlockImages: true, dataSaverBlockWebFonts: false };
  assert.equal(
    evaluateNetworkRequest('https://fonts.gstatic.com/s/vazirmatn.woff2', blockImgs, 'font').action,
    'allow'
  );
  const imgRes = evaluateNetworkRequest('https://cdn.example.com/photo.jpg', blockImgs, 'image');
  assert.equal(imgRes.action, 'block');
  assert.equal(imgRes.reason, 'data-saver');
  assert.equal(imgRes.rule, 'heavy-image');

  assert.equal(
    evaluateNetworkRequest('https://example.com/favicon.ico', blockImgs, 'image').action,
    'allow'
  );
});

test('supports Webcam Freeze-Frame policy, Clean Reader helpers, and Slide-Snapper diff math', () => {
  assert.equal(CAMERA_POLICY_META.freeze.label, 'فریز طبیعی (ثابت روی آخرین تصویر)');
  assert.ok(filterBrowserHelpTopics('فریز طبیعی', 'all').length >= 1);
  assert.ok(filterBrowserHelpTopics('شکارچی اسلاید', 'all').length >= 1);
  assert.ok(filterBrowserHelpTopics('تقویت صدا', 'all').length >= 1);

  assert.deepEqual(normalizeSlideCropRect(null), { x: 0, y: 0, w: 1, h: 1 });
  assert.deepEqual(normalizeSlideCropRect({ x: -0.2, y: 0.5, w: 0.8, h: 0.8 }), {
    x: 0,
    y: 0.5,
    w: 0.8,
    h: 0.5,
  });

  const sigA = new Uint8Array([100, 100, 100, 100, 100, 100, 100, 100, 100, 100]);
  const sigMinorNoise = new Uint8Array([105, 100, 96, 102, 100, 100, 100, 100, 100, 100]);
  const sigNewSlide = new Uint8Array([100, 180, 100, 200, 100, 100, 100, 100, 100, 100]);
  assert.equal(computeSignatureDiffPercent(null, sigA), 100);
  assert.equal(computeSignatureDiffPercent(sigA, sigMinorNoise), 0);
  assert.equal(computeSignatureDiffPercent(sigA, sigNewSlide), 20);

  assert.equal(escapeHtmlText('<script>"x"</script>'), '&lt;script&gt;&quot;x&quot;&lt;/script&gt;');
  assert.equal(isSafeArticleImageUrl('https://cdn.example.com/a.png'), true);
  assert.equal(isSafeArticleImageUrl('javascript:alert(1)'), false);
  assert.equal(detectReadingDirection('سلام دنیا تست مقاله فارسی'), 'rtl');
  assert.equal(detectReadingDirection('This is an English research article with paragraphs.'), 'ltr');

  assert.equal(BROWSER_PDF_CREDIT_TEXT, 'تهیه شده توسط مرورگر سپنج');
  assert.equal(
    resolvePdfFooterParts({ includeBrowserCredit: true, customWatermark: 'کلاس فیزیک' }).combined,
    'تهیه شده توسط مرورگر سپنج • کلاس فیزیک'
  );
  assert.equal(
    resolvePdfFooterParts({ includeBrowserCredit: false, customWatermark: 'فقط واترمارک من' }).combined,
    'فقط واترمارک من'
  );

  const sampleSlides = [
    {
      id: 's1',
      index: 1,
      dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
      width: 1280,
      height: 720,
      diffPercent: 100,
      capturedAt: 1000,
    },
  ];
  const htmlWithCredit = buildSlidesPrintableHtml('فیزیک', sampleSlides, {
    includeBrowserCredit: true,
    customWatermark: 'استاد رضایی <script>',
  });
  assert.ok(htmlWithCredit && htmlWithCredit.includes('تهیه شده توسط مرورگر سپنج'));
  assert.ok(htmlWithCredit && htmlWithCredit.includes('استاد رضایی &lt;script&gt;'));
  assert.ok(htmlWithCredit && htmlWithCredit.includes('.img-wrap { flex: 1; min-height: 0; position: relative;'));
  assert.ok(htmlWithCredit && htmlWithCredit.includes('break-inside: avoid;'));

  const htmlWithoutFooter = buildSlidesPrintableHtml('فیزیک', sampleSlides, {
    includeBrowserCredit: false,
    customWatermark: '',
  });
  assert.ok(htmlWithoutFooter && !htmlWithoutFooter.includes('تهیه شده توسط مرورگر سپنج'));
  assert.ok(htmlWithoutFooter && !htmlWithoutFooter.includes('<div class="pdf-footer">'));
});

test('analyzes single Arabic verbs across sighahs, babs, voices, and Persian keyboard forms deterministically', () => {
  // Single Mudari verb with Persian ی/ک characters: یکتبون
  const yaktubun = analyzeArabicWord('یکتبون');
  assert.equal(yaktubun.category, 'verb');
  assert.equal(yaktubun.verb?.sighahNo, 3);
  assert.equal(yaktubun.verb?.babId, 'mujarrad');
  assert.equal(yaktubun.verb?.tense, 'mudari');
  assert.ok(yaktubun.translationFa.includes('می‌نویسند'));
  assert.equal(yaktubun.verb?.conjugationTable.length, 14);

  // Bab Istifal Imperative (اِستَغفِروا -> صیغه 9 امر حاضر)
  const istaghfiru = analyzeArabicWord('اِستَغفِروا');
  assert.equal(istaghfiru.category, 'verb');
  assert.equal(istaghfiru.verb?.babId, 'istifal');
  assert.equal(istaghfiru.verb?.tense, 'amr');
  assert.equal(istaghfiru.verb?.sighahNo, 9);
  assert.ok(istaghfiru.translationFa.includes('آمرزش بخواهید'));

  // Bab Tafaul (تَعَلَّموا -> نباید به اشتباه باب تفعیل مضارع شود)
  const taallamu = analyzeArabicWord('تَعَلَّموا');
  assert.equal(taallamu.category, 'verb');
  assert.equal(taallamu.verb?.babId, 'tafaul');
  assert.ok(taallamu.translationFa.includes('آموختند') || taallamu.translationFa.includes('بآموزید'));

  // Passive Madi via Harakat (ضُرِبَ -> زده شد)
  const duriba = analyzeArabicWord('ضُرِبَ');
  assert.equal(duriba.category, 'verb');
  assert.equal(duriba.verb?.voice, 'passive');
  assert.equal(duriba.verb?.tense, 'madi');
  assert.equal(duriba.verb?.sighahNo, 1);
  assert.ok(duriba.translationFa.includes('زده شد'));

  // Irregular / Weak verb + attached pronoun + future prefix (سَيَقولونَ / قُلْ / نَصَرَكُمْ)
  const qul = analyzeArabicWord('قُلْ');
  assert.equal(qul.category, 'verb');
  assert.equal(qul.verb?.tense, 'amr');
  assert.equal(qul.verb?.sighahNo, 7);
  assert.equal(qul.translationFa, 'بگو');

  const nasarakum = analyzeArabicWord('نَصَرَكُمْ');
  assert.equal(nasarakum.category, 'verb');
  assert.equal(nasarakum.attachedPronoun?.suffix, 'كم');
  assert.ok(nasarakum.translationFa.includes('شما را') && nasarakum.translationFa.includes('یاری کرد'));

  // Derived noun (مَدرَسَة) & dual/plural (المُجتَهِدینَ، فائِزونَ)
  const madrasa = analyzeArabicWord('مَدرَسَة');
  assert.equal(madrasa.category, 'noun');
  assert.ok(madrasa.translationFa.includes('مدرسه'));

  const faizun = analyzeArabicWord('فائِزونَ');
  assert.equal(faizun.category, 'noun');
  assert.equal(faizun.noun?.numberLabel, 'جمع مذکر سالم');
  assert.ok(faizun.translationFa.includes('پیروز'));
});

test('detects Arabic exam sentence rules (لم، لن، لا ناهیه، قد، إنّ) and builds 14-row conjugation tables', () => {
  // لم + مضارع => ماضی منفی
  const lamRes = analyzeArabicExamText('لَم يَذهَبْ');
  assert.equal(lamRes.mode, 'sentence');
  assert.ok(lamRes.examTranslationFa.includes('نرفت'));
  assert.ok(lamRes.sentenceRules.some((r) => r.title.includes('لَمْ')));

  // لن + مضارع => آینده منفی مؤکد
  const lanRes = analyzeArabicExamText('لَن نَنسى');
  assert.ok(lanRes.examTranslationFa.includes('هرگز نخواهیم فراموش کرد'));
  assert.ok(lanRes.sentenceRules.some((r) => r.title.includes('لَنْ')));

  // لا ناهیه
  const nahyRes = analyzeArabicExamText('لا تَذهَبوا');
  assert.equal(nahyRes.words[1].verb?.tense, 'nahy');
  assert.ok(nahyRes.examTranslationFa.includes('نروید'));
  assert.ok(nahyRes.sentenceRules.some((r) => r.title.includes('ناهیه')));

  // إنّ + اسم + خبر
  const innaRes = analyzeArabicExamText('إِنَّ المُجتَهِدینَ فائِزونَ');
  assert.ok(innaRes.sentenceRules.some((r) => r.title.includes('إِنَّ')));
  assert.ok(innaRes.examTranslationFa.includes('همانا'));

  // Normalize Persian/Arabic characters consistently
  assert.equal(normalizeArabicText('مُؤْمِنٌ / فائِزَةٌ / يَكتُبُ'), 'مومن / فايزة / يكتب');

  // 14-row conjugation table completeness
  const table = buildVerbConjugationTable('علم', 'tafil');
  assert.equal(table.length, 14);
  assert.equal(table[0].sighahNo, 1);
  assert.equal(table[13].sighahNo, 14);
});

test('handles auto-updater semver, patch auto-bump, portable detection, and release URL validation', () => {
  const require = createRequire(import.meta.url);
  const {
    RELEASES_PAGE_URL,
    isPortableBuild,
    compareSemver,
    computeNextReleaseVersion,
    isAllowedReleaseUrl,
    pickPortableReleaseAsset,
    normalizeReleaseNotes,
    formatUpdaterErrorMessage,
  } = require('../../electron/auto-updater.js') as {
    RELEASES_PAGE_URL: string;
    isPortableBuild: (env?: Record<string, string | undefined>) => boolean;
    compareSemver: (a: string, b: string) => number;
    computeNextReleaseVersion: (
      current: string,
      tags: string[]
    ) => { version: string; bumped: boolean; tag: string };
    isAllowedReleaseUrl: (url: string) => boolean;
    pickPortableReleaseAsset: (data: Record<string, unknown>) => string;
    normalizeReleaseNotes: (notes: unknown) => string;
    formatUpdaterErrorMessage: (err: unknown) => string;
  };

  assert.equal(isPortableBuild({}), false);
  assert.equal(isPortableBuild({ PORTABLE_EXECUTABLE_FILE: 'C:\\Sepanj.exe' }), true);
  assert.equal(isPortableBuild({ PORTABLE_EXECUTABLE_DIR: 'C:\\Apps' }), true);

  assert.equal(compareSemver('v1.0.2', '1.0.1'), 1);
  assert.equal(compareSemver('1.0.0', '1.0.0'), 0);
  assert.equal(compareSemver('1.0.0-alpha.1', '1.0.0'), -1);
  assert.equal(compareSemver('1.1.0', '1.0.99'), 1);

  assert.deepEqual(computeNextReleaseVersion('1.0.0', []), {
    version: '1.0.0',
    bumped: false,
    tag: 'v1.0.0',
  });
  assert.deepEqual(computeNextReleaseVersion('1.0.0', ['v1.0.0']), {
    version: '1.0.1',
    bumped: true,
    tag: 'v1.0.1',
  });
  assert.deepEqual(computeNextReleaseVersion('1.0.0', ['v1.0.0', 'v1.0.4', 'v1.0.2']), {
    version: '1.0.5',
    bumped: true,
    tag: 'v1.0.5',
  });
  assert.deepEqual(computeNextReleaseVersion('1.2.0', ['v1.0.0', 'v1.0.5']), {
    version: '1.2.0',
    bumped: false,
    tag: 'v1.2.0',
  });

  assert.equal(
    isAllowedReleaseUrl('https://github.com/keyxerxes/sepanj-browser/releases/latest'),
    true
  );
  assert.equal(
    isAllowedReleaseUrl('https://github.com/keyxerxes/sepanj-browser/releases/download/v1.0.1/Sepanj-Browser-Portable-1.0.1-x64.exe'),
    true
  );
  assert.equal(isAllowedReleaseUrl('https://github.com/other/repo/releases/latest'), false);
  assert.equal(isAllowedReleaseUrl('http://github.com/keyxerxes/sepanj-browser/releases'), false);
  assert.equal(isAllowedReleaseUrl('javascript:alert(1)'), false);

  const portableUrl = 'https://github.com/keyxerxes/sepanj-browser/releases/download/v1.0.2/Sepanj-Browser-Portable-1.0.2-x64.exe';
  const setupUrl = 'https://github.com/keyxerxes/sepanj-browser/releases/download/v1.0.2/Sepanj-Browser-Setup-1.0.2-x64.exe';
  assert.equal(
    pickPortableReleaseAsset({
      html_url: 'https://github.com/keyxerxes/sepanj-browser/releases/tag/v1.0.2',
      assets: [
        { name: 'Sepanj-Browser-Setup-1.0.2-x64.exe', browser_download_url: setupUrl },
        { name: 'Sepanj-Browser-Portable-1.0.2-x64.exe', browser_download_url: portableUrl },
      ],
    }),
    portableUrl
  );
  assert.equal(
    pickPortableReleaseAsset({
      html_url: 'https://evil.example/fake.exe',
      assets: [],
    }),
    RELEASES_PAGE_URL
  );

  assert.equal(normalizeReleaseNotes('<p>رفع <b>باگ</b></p>'), 'رفع باگ');
  assert.ok(formatUpdaterErrorMessage(new Error('404 Not Found')).includes('GitHub Releases'));

  const rootPkg = require('../../package.json') as { version: string };
  const electronPkg = require('../../electron/package.json') as { version: string };
  assert.equal(rootPkg.version, electronPkg.version);
});

test('generates a valid multi-size Windows .ico (16..256) from icon.png in pure Node.js', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { buildIcoFromPngBuffer } = await import('../../scripts/ensure-icons.mjs');
  const pngBuf = fs.readFileSync(path.resolve(process.cwd(), 'public/icon.png'));
  const icoBuf = buildIcoFromPngBuffer(pngBuf);

  // ICO header: reserved=0, type=1, count=6
  assert.equal(icoBuf.readUInt16LE(0), 0);
  assert.equal(icoBuf.readUInt16LE(2), 1);
  assert.equal(icoBuf.readUInt16LE(4), 6);
  // First entry is 256x256 (encoded as 0, 0 in ICO dir entry)
  assert.equal(icoBuf[6], 0);
  assert.equal(icoBuf[7], 0);
  // Last entry is 16x16
  assert.equal(icoBuf[6 + 5 * 16], 16);
  assert.equal(icoBuf[6 + 5 * 16 + 1], 16);
});

test('manages rolling class replay segments, PCM audio decoding, and memory pruning cleanly', () => {
  assert.equal(REPLAY_SEGMENT_DURATION_MS, 10_000);
  assert.equal(formatReplayClock(0), '00:00');
  assert.equal(formatReplayClock(65_000), '01:05');

  const segments = [
    { id: 'seg-1', durationMs: 10_000, sizeBytes: 120_000, url: 'blob:1' },
    { id: 'seg-2', durationMs: 10_000, sizeBytes: 130_000, url: 'blob:2' },
    { id: 'seg-3', durationMs: 10_000, sizeBytes: 140_000, url: 'blob:3' },
    { id: 'seg-4', durationMs: 10_000, sizeBytes: 150_000, url: 'blob:4' },
  ];
  assert.equal(sumReplayDurationMs(segments), 40_000);
  assert.equal(sumReplayBytes(segments), 540_000);

  const pruned = pruneReplaySegments(segments, 25_000);
  assert.deepEqual(
    pruned.kept.map((s) => s.id),
    ['seg-2', 'seg-3', 'seg-4']
  );
  assert.deepEqual(
    pruned.evicted.map((s) => s.id),
    ['seg-1']
  );

  // At least the newest segment is always preserved even for short limits
  const singleKept = pruneReplaySegments(segments, 5_000);
  assert.deepEqual(
    singleKept.kept.map((s) => s.id),
    ['seg-4']
  );

  // Decodes Int16 little-endian PCM base64 chunks into normalized Float32 [-1, 1] samples
  const pcm = new Int16Array([0, 16384, -32768]);
  const b64 = Buffer.from(pcm.buffer).toString('base64');
  const decoded = decodeInt16Base64ToFloat32(b64);
  assert.ok(decoded !== null);
  assert.equal(decoded!.length, 3);
  assert.equal(decoded![0], 0);
  assert.ok(Math.abs(decoded![1] - 0.5) < 0.001);
  assert.equal(decoded![2], -1);
  assert.equal(decodeInt16Base64ToFloat32(''), null);
});

test('enforces RAM/CPU presets, auto-sleep tab protection, and Boss Mode widget hiding', () => {
  const eco = applyPerformancePreset('eco', DEFAULT_PERFORMANCE_SETTINGS);
  assert.equal(eco.preset, 'eco');
  assert.equal(eco.autoSleepEnabled, true);
  assert.equal(eco.autoSleepMinutes, 5);
  assert.equal(eco.replayDurationSeconds, 30);
  assert.equal(eco.replayFps, 8);
  assert.equal(eco.replayMaxWidth, 960);
  assert.equal(eco.reduceAnimations, true);
  assert.equal(eco.hardwareAcceleration, DEFAULT_PERFORMANCE_SETTINGS.hardwareAcceleration);

  const sanitizedPerf = sanitizePerformanceSettings({
    preset: 'invalid' as never,
    autoSleepMinutes: 999 as never,
    replayDurationSeconds: 45 as never,
    replayFps: 60 as never,
    replayMaxWidth: 4000 as never,
    hardwareAcceleration: false,
  });
  assert.equal(sanitizedPerf.preset, 'balanced');
  assert.equal(sanitizedPerf.autoSleepMinutes, 15);
  assert.equal(sanitizedPerf.replayDurationSeconds, 60);
  assert.equal(sanitizedPerf.replayFps, 10);
  assert.equal(sanitizedPerf.replayMaxWidth, 1280);
  assert.equal(sanitizedPerf.hardwareAcceleration, false);

  assert.deepEqual(sanitizeBossModeSettings({ switchToSafeTab: 1 as never, muteActiveAudio: true }), {
    switchToSafeTab: true,
    muteActiveAudio: true,
  });

  const now = 1_000_000_000;
  const makeTab = (overrides: Partial<BrowserTab>): BrowserTab => ({
    id: 'tab-bg',
    title: 'Class',
    url: 'https://lms.example.ir/class',
    pinned: false,
    muted: false,
    sleeping: false,
    history: ['https://lms.example.ir/class'],
    historyIndex: 0,
    zoom: 1,
    lastActiveAt: now - 20 * 60_000,
    ...overrides,
  });

  const ctx = {
    activeTabId: 'tab-active',
    splitTabId: 'tab-split',
    watchedSlideTabId: 'tab-slide',
    replayTabId: 'tab-replay',
    autoSleepMinutes: 15,
  };

  assert.equal(shouldAutoSleepTab(makeTab({ id: 'tab-bg' }), now, ctx), true);
  assert.equal(shouldAutoSleepTab(makeTab({ id: 'tab-active' }), now, ctx), false);
  assert.equal(shouldAutoSleepTab(makeTab({ id: 'tab-split' }), now, ctx), false);
  assert.equal(shouldAutoSleepTab(makeTab({ id: 'tab-slide' }), now, ctx), false);
  assert.equal(shouldAutoSleepTab(makeTab({ id: 'tab-replay' }), now, ctx), false);
  assert.equal(shouldAutoSleepTab(makeTab({ pinned: true }), now, ctx), false);
  assert.equal(shouldAutoSleepTab(makeTab({ url: 'sepanj://newtab' }), now, ctx), false);
  assert.equal(shouldAutoSleepTab(makeTab({ lastActiveAt: now - 5 * 60_000 }), now, ctx), false);

  // New toolbar widgets exist in catalog
  assert.ok(TOOLBAR_WIDGET_CATALOG.some((w) => w.id === 'class-replay'));
  assert.ok(TOOLBAR_WIDGET_CATALOG.some((w) => w.id === 'boss-mode'));

  // Boss mode hides classroom cheat/power widgets while keeping everyday browser widgets
  assert.equal(isWidgetVisibleInBossMode('theme', true), true);
  assert.equal(isWidgetVisibleInBossMode('bookmarks', true), true);
  assert.equal(isWidgetVisibleInBossMode('downloads', true), true);
  assert.equal(isWidgetVisibleInBossMode('camera', true), false);
  assert.equal(isWidgetVisibleInBossMode('class-replay', true), false);
  assert.equal(isWidgetVisibleInBossMode('boss-mode', true), false);
  assert.equal(isWidgetVisibleInBossMode('slide-snapper', true), false);
  assert.equal(isWidgetVisibleInBossMode('camera', false), true);
});

test('enforces exact SafeSearch domain matching, default PDF credit, and local-host HTTPS skip', () => {
  // Spoofed domains containing search engine names must NOT trigger SafeSearch query rewriting
  const spoofGoogle = resolveNavigationInput('https://evil-google.com/search?q=test', defaultPrivacy);
  assert.equal(spoofGoogle.status, 'ok');
  assert.equal(spoofGoogle.safeSearchApplied, false);
  assert.ok(!spoofGoogle.url.includes('safe=active'));

  const spoofBing = resolveNavigationInput('https://notbing.com/search?q=test', defaultPrivacy);
  assert.equal(spoofBing.status, 'ok');
  assert.equal(spoofBing.safeSearchApplied, false);
  assert.ok(!spoofBing.url.includes('adlt=strict'));

  const spoofDdg = resolveNavigationInput('https://fake-duckduckgo.com/?q=test', defaultPrivacy);
  assert.equal(spoofDdg.status, 'ok');
  assert.equal(spoofDdg.safeSearchApplied, false);
  assert.ok(!spoofDdg.url.includes('kp=1'));

  // Passing customWatermark without includeBrowserCredit keeps default credit enabled
  const omittedCredit = resolvePdfFooterParts({ customWatermark: 'جزوه ریاضی' });
  assert.equal(omittedCredit.credit, BROWSER_PDF_CREDIT_TEXT);
  assert.equal(omittedCredit.combined, `${BROWSER_PDF_CREDIT_TEXT} • جزوه ریاضی`);

  // Electron privacy-blocker checks
  const require = createRequire(import.meta.url);
  const { evaluateNetworkRequest, isDangerousProtocol } = require('../../electron/privacy-blocker.js') as {
    evaluateNetworkRequest: (
      rawUrl: string,
      config: Record<string, unknown>,
      resourceType?: string
    ) => { action: string; redirectURL?: string; reason?: string };
    isDangerousProtocol: (rawUrl: string) => boolean;
  };

  assert.equal(isDangerousProtocol('vbscript:msgbox(1)'), true);
  assert.equal(isDangerousProtocol('ms-msdt:/id PCWDiagnostic'), true);
  assert.equal(isDangerousProtocol('https://example.com'), false);

  const httpsCfg = {
    httpsOnly: true,
    adAndTrackerBlocking: false,
    safeSearch: true,
    customBlockedDomains: [],
    dataSaverEnabled: false,
  };
  assert.equal(evaluateNetworkRequest('http://192.168.1.10/panel', httpsCfg, 'mainFrame').action, 'allow');
  assert.equal(evaluateNetworkRequest('http://printer.local/status', httpsCfg, 'mainFrame').action, 'allow');
  assert.equal(
    evaluateNetworkRequest('http://example.org/docs', httpsCfg, 'mainFrame').redirectURL,
    'https://example.org/docs'
  );
  assert.equal(
    evaluateNetworkRequest('https://evil-google.com/search?q=test', httpsCfg, 'mainFrame').action,
    'allow'
  );
  assert.equal(
    evaluateNetworkRequest('https://www.google.com/search?q=test', httpsCfg, 'mainFrame').redirectURL,
    'https://www.google.com/search?q=test&safe=active'
  );
});

test('bundles complete offline English translations for widgets, camera policies, help guide, store, and PDF export', () => {
  const hasPersianScript = (str: string) => /[\u0600-\u06FF]/.test(str);

  // Every toolbar widget must have non-empty English label & description with no Persian leakage
  for (const widget of TOOLBAR_WIDGET_CATALOG) {
    const meta = getLocalizedWidgetMeta(widget.id, 'en');
    assert.ok(meta, `Missing EN metadata for widget ${widget.id}`);
    assert.ok(meta.label.trim().length > 0, `Missing EN label for widget ${widget.id}`);
    assert.ok(meta.shortLabel.trim().length > 0, `Missing EN shortLabel for widget ${widget.id}`);
    assert.ok(meta.description.trim().length > 0, `Missing EN description for widget ${widget.id}`);
    assert.equal(hasPersianScript(meta.label), false, `Persian leaked in EN widget label: ${widget.id}`);
    assert.equal(hasPersianScript(meta.description), false, `Persian leaked in EN widget description: ${widget.id}`);
  }

  // Every camera policy must resolve to clean English text
  for (const policy of Object.keys(CAMERA_POLICY_META) as CameraPolicy[]) {
    const meta = getLocalizedCameraPolicyMeta(policy, 'en');
    assert.ok(meta.label.trim().length > 0, `Missing EN label for camera policy ${policy}`);
    assert.ok(meta.description.trim().length > 0, `Missing EN description for camera policy ${policy}`);
    assert.equal(hasPersianScript(meta.label), false, `Persian leaked in EN camera policy: ${policy}`);
  }

  // Every help category & topic must have English title, summary, and steps
  const enHelpCats = getLocalizedHelpCategories('en');
  assert.ok(enHelpCats.length >= 6);
  for (const cat of enHelpCats) {
    assert.ok(cat.label.trim().length > 0);
    assert.equal(hasPersianScript(cat.label), false, `Persian leaked in EN help category: ${cat.id}`);
  }
  const enHelpTopics = getLocalizedHelpTopics('en');
  assert.equal(enHelpTopics.length, BROWSER_HELP_TOPICS.length);
  for (const topic of enHelpTopics) {
    assert.ok(topic.title.trim().length > 0, `Missing EN title for help topic ${topic.id}`);
    assert.ok(topic.summary.trim().length > 0, `Missing EN summary for help topic ${topic.id}`);
    assert.ok(topic.steps.length > 0, `Missing EN steps for help topic ${topic.id}`);
    assert.equal(hasPersianScript(topic.title), false, `Persian leaked in EN help title: ${topic.id}`);
    assert.equal(hasPersianScript(topic.summary), false, `Persian leaked in EN help summary: ${topic.id}`);
  }

  // Every Sepanj Web Store category & app must have English name, subtitle, and description
  const enStoreCats = getLocalizedStoreCategories('en');
  assert.ok(enStoreCats.length >= 5);
  for (const cat of enStoreCats) {
    assert.ok(cat.label.trim().length > 0);
    assert.equal(hasPersianScript(cat.label), false, `Persian leaked in EN store category: ${cat.id}`);
  }
  const enStoreApps = getLocalizedStoreApps('en');
  assert.equal(enStoreApps.length, SEPANJ_STORE_APPS.length);
  for (const app of enStoreApps) {
    assert.ok(app.name.trim().length > 0, `Missing EN name for store app ${app.id}`);
    assert.ok(app.subtitle.trim().length > 0, `Missing EN subtitle for store app ${app.id}`);
    assert.ok(app.description.trim().length > 0, `Missing EN description for store app ${app.id}`);
    assert.equal(hasPersianScript(app.name), false, `Persian leaked in EN store app name: ${app.id}`);
    assert.equal(hasPersianScript(app.subtitle), false, `Persian leaked in EN store app subtitle: ${app.id}`);
  }

  // English cleanReader footer & slide HTML
  assert.equal(BROWSER_PDF_CREDIT_TEXT_EN, 'Prepared with Sepanj Browser');
  assert.equal(
    resolvePdfFooterParts({ includeBrowserCredit: true, customWatermark: 'Physics' }, 'en').combined,
    'Prepared with Sepanj Browser • Physics'
  );
  const enSlidesHtml = buildSlidesPrintableHtml(
    'Physics',
    [
      {
        id: 's1',
        index: 1,
        dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
        width: 1280,
        height: 720,
        diffPercent: 100,
        capturedAt: 1000,
      },
    ],
    { includeBrowserCredit: true, customWatermark: '' },
    'en'
  );
  assert.ok(enSlidesHtml && enSlidesHtml.includes('dir="ltr"'));
  assert.ok(enSlidesHtml && enSlidesHtml.includes('Prepared with Sepanj Browser'));
  assert.ok(enSlidesHtml && enSlidesHtml.includes('Slide 1 of 1'));

  // English navigation & domain validation messages
  const enBlocked = resolveNavigationInput('cmd://calc.exe', defaultPrivacy, { lang: 'en' });
  assert.equal(enBlocked.status, 'blocked-protocol');
  assert.equal(hasPersianScript(enBlocked.displayTitle || ''), false);

  const enDomainErr = validateCustomBlockedDomain('not a domain', [], 'en');
  assert.equal(enDomainErr.ok, false);
  if (!enDomainErr.ok) {
    assert.equal(hasPersianScript(enDomainErr.error), false);
  }
});

test('opens local disk paths (Windows/UNC/POSIX/file://), detects inline media/PDFs, and isolates remote file:// access', () => {
  // Windows forward-slash, backslash, spaces, and quoted paths
  const winForward = resolveNavigationInput('C:/Users/user/Desktop/work.pdf', defaultPrivacy);
  assert.equal(winForward.status, 'ok');
  assert.equal(winForward.url, 'file:///C:/Users/user/Desktop/work.pdf');
  assert.equal(winForward.displayTitle, 'work.pdf');
  assert.equal(isLocalFileUrl(winForward.url), true);
  assert.equal(isElectronViewUrl(winForward.url), true);

  const winBackslashSpaces = resolveNavigationInput('C:\\Users\\user\\Desktop\\my work.pdf', defaultPrivacy);
  assert.equal(winBackslashSpaces.status, 'ok');
  assert.equal(winBackslashSpaces.url, 'file:///C:/Users/user/Desktop/my%20work.pdf');
  assert.equal(winBackslashSpaces.displayTitle, 'my work.pdf');

  const quotedWin = resolveNavigationInput('"C:\\Users\\user\\Desktop\\work.pdf"', defaultPrivacy);
  assert.equal(quotedWin.status, 'ok');
  assert.equal(quotedWin.url, 'file:///C:/Users/user/Desktop/work.pdf');

  // UNC network share path
  assert.equal(localPathToFileUrl('\\\\server\\share\\notes.pdf'), 'file://server/share/notes.pdf');

  // POSIX absolute paths
  const macVideo = resolveNavigationInput('/Users/alice/Desktop/lecture.mp4', defaultPrivacy);
  assert.equal(macVideo.status, 'ok');
  assert.equal(macVideo.url, 'file:///Users/alice/Desktop/lecture.mp4');
  assert.equal(macVideo.displayTitle, 'lecture.mp4');

  const posixFile = resolveNavigationInput('file:///etc/passwd', defaultPrivacy);
  assert.equal(posixFile.status, 'ok');
  assert.equal(posixFile.url, 'file:///etc/passwd');

  // Unnormalized file:// URL normalization
  assert.equal(localPathToFileUrl('file://C:/test.png'), 'file:///C:/test.png');

  // Safe data URLs pass through while remote PDF/media URLs surface clean filenames
  const dataPdf = resolveNavigationInput('data:application/pdf;base64,JVBERi0xLjQ=', defaultPrivacy, {
    lang: 'en',
  });
  assert.equal(dataPdf.status, 'ok');
  assert.equal(dataPdf.displayTitle, 'PDF Document');

  const webPdf = resolveNavigationInput('https://example.org/docs/annual%20report.pdf', defaultPrivacy);
  assert.equal(webPdf.status, 'ok');
  assert.equal(webPdf.displayTitle, 'annual report.pdf');

  // Media kind detection & display titles
  assert.equal(detectMediaKindFromUrl('file:///C:/Users/user/Desktop/work.pdf'), 'pdf');
  assert.equal(detectMediaKindFromUrl('https://cdn.example.com/clip.mp4?token=1'), 'video');
  assert.equal(detectMediaKindFromUrl('https://cdn.example.com/track.mp3'), 'audio');
  assert.equal(detectMediaKindFromUrl('https://cdn.example.com/photo.png'), 'image');
  assert.equal(detectMediaKindFromUrl('file:///C:/notes.txt'), 'text');
  assert.equal(detectMediaKindFromUrl('data:application/pdf;base64,JVBERi0='), 'pdf');
  assert.equal(extractDisplayTitleFromUrl('file:///C:/Users/user/Desktop/work.pdf'), 'work.pdf');
  assert.equal(extractDisplayTitleFromUrl('https://example.org/files/slides.pdf'), 'slides.pdf');

  // Electron privacy-blocker: allow user/local file://, block remote http/https referrers targeting file://
  const require = createRequire(import.meta.url);
  const { evaluateNetworkRequest } = require('../../electron/privacy-blocker.js') as {
    evaluateNetworkRequest: (
      rawUrl: string,
      config: Record<string, unknown>,
      resourceType?: string,
      referrerUrl?: string
    ) => { action: string; reason?: string; rule?: string };
  };

  const strictPrivacy = {
    httpsOnly: true,
    adAndTrackerBlocking: true,
    safeSearch: true,
    customBlockedDomains: [],
    dataSaverEnabled: true,
  };

  assert.equal(
    evaluateNetworkRequest('file:///C:/Users/user/Desktop/work.pdf', strictPrivacy, 'mainFrame', '').action,
    'allow'
  );
  assert.equal(
    evaluateNetworkRequest(
      'file:///C:/Users/user/Desktop/chapter1.pdf',
      strictPrivacy,
      'subFrame',
      'file:///C:/Users/user/Desktop/index.html'
    ).action,
    'allow'
  );

  const remoteHttpsToFile = evaluateNetworkRequest(
    'file:///C:/Users/user/Desktop/work.pdf',
    strictPrivacy,
    'subFrame',
    'https://untrusted.example.com/page'
  );
  assert.equal(remoteHttpsToFile.action, 'block');
  assert.equal(remoteHttpsToFile.reason, 'remote-file-access');

  const remoteHttpToFile = evaluateNetworkRequest(
    'file:///etc/passwd',
    strictPrivacy,
    'xhr',
    'http://untrusted.example.com/'
  );
  assert.equal(remoteHttpToFile.action, 'block');
  assert.equal(remoteHttpToFile.reason, 'remote-file-access');
});

test('compresses Slide-Snapper PDF decks adaptively, prunes near-duplicates while keeping latest board state, and preserves manual snaps', () => {
  // Base64 byte size estimator handles padding accurately
  const helloB64 = Buffer.from('Hello Sepanj!').toString('base64');
  assert.equal(estimateDataUrlBytes(`data:text/plain;base64,${helloB64}`), 13);

  // Adaptive profile tightens resolution & JPEG quality as long-class slide count rises
  const shortAuto = resolveAdaptiveSlidePdfProfile(12, 'auto');
  const longAuto = resolveAdaptiveSlidePdfProfile(120, 'auto');
  const compactLong = resolveAdaptiveSlidePdfProfile(120, 'compact');
  const original = resolveAdaptiveSlidePdfProfile(120, 'original');

  assert.equal(shortAuto.reencode, true);
  assert.ok(shortAuto.maxWidth > longAuto.maxWidth);
  assert.ok(shortAuto.jpegQuality > longAuto.jpegQuality);
  assert.ok(compactLong.jpegQuality < longAuto.jpegQuality);
  assert.ok(longAuto.sharpenAmount > 0);
  assert.equal(original.reencode, false);

  // Duplicate pruning keeps the LATEST frame in a near-identical auto cluster,
  // preserves genuinely distinct slides, and NEVER drops manual snaps
  const sigA = [100, 100, 100, 100, 100, 100, 100, 100, 100, 100];
  const sigA2 = [102, 100, 100, 100, 100, 100, 100, 100, 100, 100]; // 0% changed
  const sigB = [220, 220, 220, 100, 100, 100, 100, 100, 100, 100]; // 30% changed
  const dummyPng = `data:image/png;base64,${Buffer.alloc(180_000, 1).toString('base64')}`;

  const deck = [
    { id: 's1', index: 1, dataUrl: dummyPng, width: 1920, height: 1080, diffPercent: 100, capturedAt: 1000, signature: sigA, manual: false },
    { id: 's2', index: 2, dataUrl: dummyPng, width: 1920, height: 1080, diffPercent: 0.5, capturedAt: 2000, signature: sigA2, manual: false },
    { id: 's3', index: 3, dataUrl: dummyPng, width: 1920, height: 1080, diffPercent: 30, capturedAt: 3000, signature: sigB, manual: true },
    { id: 's4', index: 4, dataUrl: dummyPng, width: 1920, height: 1080, diffPercent: 0.5, capturedAt: 4000, signature: sigB, manual: false },
  ];

  const pruned = pruneRedundantSlides(deck, 2.5);
  assert.deepEqual(
    pruned.kept.map((s) => s.id),
    ['s2', 's3']
  );
  assert.equal(pruned.removedCount, 2);

  // 120-slide 1.5h class deck shows dramatic estimated PDF reduction under 'auto' & 'compact'
  const bigClassDeck = Array.from({ length: 120 }, (_, i) => ({
    id: `slide-${i}`,
    index: i + 1,
    dataUrl: dummyPng,
    width: 1920,
    height: 1080,
    diffPercent: 25,
    capturedAt: i * 45_000,
  }));

  const autoEst = estimateCompressedSlidesPdfBytes(bigClassDeck, { mode: 'auto', dedupeSimilar: true });
  const compactEst = estimateCompressedSlidesPdfBytes(bigClassDeck, { mode: 'compact', dedupeSimilar: true });
  const origEst = estimateCompressedSlidesPdfBytes(bigClassDeck, { mode: 'original', dedupeSimilar: false });

  assert.ok(autoEst.savingsPercent >= 40);
  assert.ok(compactEst.estimatedPdfBytes < autoEst.estimatedPdfBytes);
  assert.ok(autoEst.estimatedPdfBytes < origEst.estimatedPdfBytes);
});

test('enforces National Internet Mode (default OFF, zero foreign search/CDN/API reliance when enabled)', async () => {
  // 1. Search routing: default OFF preserves normal behavior; ON routes strictly to domestic/local engines
  const defaultOff: PrivacySettings = {
    httpsOnly: false,
    adAndTrackerBlocking: false,
    webrtcIpProtection: false,
    safeSearch: true,
    clearDataOnExit: false,
    customBlockedDomains: [],
  };

  const normalGoogle = resolveNavigationInput('آموزش ریاضی', defaultOff, { useGoogleSearch: true });
  assert.equal(normalGoogle.status, 'ok');
  assert.ok(normalGoogle.url.startsWith('https://www.google.com/search?'));

  const nationalZarebin = resolveNavigationInput(
    'آموزش ریاضی',
    { ...defaultOff, nationalInternetMode: true, nationalSearchEngine: 'zarebin' },
    { useGoogleSearch: true }
  );
  assert.equal(nationalZarebin.status, 'ok');
  assert.ok(nationalZarebin.url.startsWith('https://zarebin.ir/search?'));
  assert.equal(nationalZarebin.url.includes('google.com'), false);

  const nationalParsijoo = resolveNavigationInput('اخبار فناوری', {
    ...defaultOff,
    nationalInternetMode: true,
    nationalSearchEngine: 'parsijoo',
  });
  assert.ok(nationalParsijoo.url.startsWith('https://parsijoo.ir/web?'));

  const nationalGerdoo = resolveNavigationInput('برنامه نویسی', {
    ...defaultOff,
    nationalInternetMode: true,
    nationalSearchEngine: 'gerdoo',
  });
  assert.ok(nationalGerdoo.url.startsWith('https://gerdoo.me/search?'));

  const nationalLocal = resolveNavigationInput('الگوریتم مرتب‌سازی', {
    ...defaultOff,
    nationalInternetMode: true,
    nationalSearchEngine: 'local',
  });
  assert.ok(nationalLocal.url.startsWith('sepanj://search?'));
  assert.equal(parseSepanjSearchUrl(nationalLocal.url).national, true);
  assert.equal(parseSepanjSearchUrl('sepanj://search?q=test&safe=1').national, false);

  // 2. Network privacy-blocker: blocks foreign CDNs/APIs in National Mode while keeping domestic/local open
  const require = createRequire(import.meta.url);
  const { evaluateNetworkRequest } = require('../../electron/privacy-blocker.js') as {
    evaluateNetworkRequest: (
      rawUrl: string,
      config: PrivacySettings | Record<string, unknown>,
      resourceType?: string
    ) => { action: string; reason?: string; rule?: string };
  };

  assert.equal(
    evaluateNetworkRequest('https://cdn.jsdelivr.net/npm/vue@3', defaultOff, 'script').action,
    'allow'
  );

  const nationalCfg = { ...defaultOff, nationalInternetMode: true };
  for (const foreignUrl of [
    'https://fonts.googleapis.com/css2?family=Vazirmatn',
    'https://translate.googleapis.com/translate_a/single',
    'https://api.github.com/repos/keyxerxes/sepanj-browser/releases/latest',
    'https://clients2.google.com/service/update2/crx',
    'https://cdn.jsdelivr.net/npm/vue@3',
    'https://www.googletagmanager.com/gtm.js',
  ]) {
    const blocked = evaluateNetworkRequest(foreignUrl, nationalCfg, 'xhr');
    assert.equal(blocked.action, 'block', `Expected ${foreignUrl} to be blocked in National Mode`);
    assert.equal(blocked.reason, 'national-internet');
  }

  for (const domesticUrl of [
    'https://zarebin.ir/search?q=test',
    'https://www.aparat.com/',
    'http://localhost:3000/api/ganjoor/random',
  ]) {
    assert.equal(
      evaluateNetworkRequest(domesticUrl, nationalCfg, 'mainFrame').action,
      'allow',
      `Expected domestic/local URL ${domesticUrl} to be allowed in National Mode`
    );
  }

  // 3. Offline Ganjoor fallback: 16 bundled Khayyam rubaiyat & zero fetch calls when nationalMode === true
  const { FALLBACK_KHAYYAM_RUBAIYAT, getRandomKhayyamRubai } = require('../../electron/ganjoor-service.js') as {
    FALLBACK_KHAYYAM_RUBAIYAT: unknown[];
    getRandomKhayyamRubai: (opts?: Record<string, unknown>) => Promise<{ source: string; couplets: unknown[] }>;
  };
  assert.ok(FALLBACK_KHAYYAM_RUBAIYAT.length >= 16);

  let ganjoorFetchCalled = false;
  const offlinePoem = await getRandomKhayyamRubai({
    nationalMode: true,
    fetchImpl: async () => {
      ganjoorFetchCalled = true;
      throw new Error('Should not fetch Ganjoor in National Mode');
    },
  });
  assert.equal(ganjoorFetchCalled, false);
  assert.equal(offlinePoem.source, 'offline');
  assert.equal(offlinePoem.couplets.length, 2);

  // 4. Auto-updater: pauses GitHub checks when isNationalMode() returns true
  const { createAutoUpdaterController } = require('../../electron/auto-updater.js') as {
    createAutoUpdaterController: (opts: Record<string, unknown>) => {
      checkForUpdates: (opts?: { manual?: boolean }) => Promise<{ status: string; errorMessage: string }>;
    };
  };
  let updaterFetchCalled = false;
  const updater = createAutoUpdaterController({
    app: { getVersion: () => '1.2.2', isPackaged: false },
    ipcMain: { handle: () => {} },
    shell: { openExternal: async () => {} },
    net: {
      fetch: async () => {
        updaterFetchCalled = true;
        throw new Error('Should not fetch GitHub in National Mode');
      },
    },
    getMainWindow: () => null,
    isNationalMode: () => true,
  });
  const manualRes = await updater.checkForUpdates({ manual: true });
  assert.equal(updaterFetchCalled, false);
  assert.equal(manualRes.status, 'error');
  assert.ok(manualRes.errorMessage.includes('نت ملی'));
});

test('isolates workspaces, snapshots, guest ephemerality, Electron session partitions, and collapsible tab groups', () => {
  const defaultWorkspaces = createDefaultWorkspaces('fa');
  assert.equal(defaultWorkspaces.length, 4);
  assert.equal(getElectronPartitionForWorkspace(defaultWorkspaces[0]), undefined);
  assert.equal(
    getElectronPartitionForWorkspace(defaultWorkspaces.find((w) => w.id === 'ws-study')),
    'persist:sepanj-ws-study'
  );
  assert.equal(
    getElectronPartitionForWorkspace(defaultWorkspaces.find((w) => w.id === GUEST_WORKSPACE_ID)),
    'sepanj-ws-guest'
  );

  const personalTab = createNewTab('https://personal.example', 'Personal Site', false);
  let state = hydrateWorkspaceFields(
    {
      language: 'fa',
      theme: 'light',
      forceDark: false,
      wallpaperId: 'persian-dawn',
      customWallpaperUrl: '',
      sidebarCollapsed: false,
      tabs: [personalTab],
      activeTabId: personalTab.id,
      splitTabId: null,
      bookmarks: [...DEFAULT_BOOKMARKS],
      history: [{ id: 'h1', title: 'P', url: 'https://personal.example', visitedAt: 100 }],
      scratchpad: '',
      privacy: {
        httpsOnly: false,
        adAndTrackerBlocking: false,
        webrtcIpProtection: false,
        safeSearch: false,
        clearDataOnExit: false,
        customBlockedDomains: [],
      },
      performance: {
        preset: 'balanced',
        autoSleepEnabled: true,
        autoSleepMinutes: 15,
        reduceAnimations: false,
        hardwareAcceleration: true,
        replayDurationSeconds: 60,
        replayFps: 10,
        replayMaxWidth: 1280,
      },
      bossMode: { muteActiveAudio: true, switchToSafeTab: true },
      spoofProfile: {
        id: 'native',
        label: 'Native',
        userAgent: '',
        platform: '',
        chPlatform: '',
        platformVersion: '',
        brands: [],
      },
      cameraPolicy: 'allow',
      micPolicy: 'allow',
      micIntensity: 'medium',
      sitePermissions: {},
      extensions: [],
      toolbarLayout: { topBar: ['camera'], sidebar: ['bookmarks'] },
      savedPasswords: [],
      neverSavePasswordOrigins: [],
      blockedHitCount: 0,
    },
    'fa'
  );

  // Switch to University workspace -> personal tabs are snapshotted & isolated
  state = switchWorkspaceState(state, 'ws-study', 'fa');
  assert.equal(state.activeWorkspaceId, 'ws-study');
  assert.equal(state.tabs.length, 1);
  assert.equal(state.tabs[0].url, 'sepanj://newtab');
  assert.equal(state.history.length, 0);

  // Create a custom tab group inside University workspace
  const groupRes = createTabGroupInState(
    state,
    { title: 'امتحانات', color: 'emerald', tabId: state.tabs[0].id },
    'fa'
  );
  state = groupRes.nextState;
  const groupId = groupRes.group.id;
  assert.equal(state.tabGroups?.length, 1);
  assert.equal(state.tabs[0].groupId, groupId);

  // Toggle collapse & rename/recolor group
  state = toggleTabGroupCollapsedInState(state, groupId);
  assert.equal(state.tabGroups?.[0].collapsed, true);
  state = updateTabGroupInState(state, groupId, { title: 'جزوه‌ها', color: 'sky' });
  assert.equal(state.tabGroups?.[0].title, 'جزوه‌ها');
  assert.equal(state.tabGroups?.[0].color, 'sky');

  // Switch to Guest workspace -> leaving Guest erases its snapshot completely
  state = switchWorkspaceState(state, GUEST_WORKSPACE_ID, 'fa');
  assert.equal(state.activeWorkspaceId, GUEST_WORKSPACE_ID);
  assert.equal(state.bookmarks.length, 0);
  const guestTempTab = createNewTab('https://secret-guest.example', 'Guest Only', false);
  state = { ...state, tabs: [...state.tabs, guestTempTab], activeTabId: guestTempTab.id };

  state = switchWorkspaceState(state, DEFAULT_WORKSPACE_ID, 'fa');
  assert.equal(state.activeWorkspaceId, DEFAULT_WORKSPACE_ID);
  assert.equal(state.tabs[0].url, 'https://personal.example');
  assert.equal(state.workspaceSnapshots?.[GUEST_WORKSPACE_ID], undefined);

  // Custom workspace creation & deletion returns closed tab IDs cleanly
  const created = createWorkspaceInState(
    state,
    { name: 'تحقیق', color: 'violet', icon: 'sparkles' },
    'fa',
    true
  );
  state = created.nextState;
  assert.equal(state.activeWorkspaceId, created.created.id);
  const deleted = deleteWorkspaceInState(state, created.created.id, 'fa');
  assert.equal(deleted.nextState.activeWorkspaceId, DEFAULT_WORKSPACE_ID);
  assert.equal(deleted.closedTabIds.length, 1);

  // Switch back to University, test ungroup & closeTabGroup
  state = switchWorkspaceState(deleted.nextState, 'ws-study', 'fa');
  assert.equal(state.tabGroups?.length, 1);
  const extraStudyTab = createNewTab('https://lms.example', 'LMS', false);
  state = { ...state, tabs: [...state.tabs, extraStudyTab] };
  state = assignTabToGroupInState(state, extraStudyTab.id, groupId);
  assert.equal(state.tabs.find((t) => t.id === extraStudyTab.id)?.groupId, groupId);
  const closedGroup = closeTabGroupInState(state, groupId, 'fa');
  assert.equal(closedGroup.closedTabIds.length, 2);
  assert.equal(closedGroup.nextState.tabGroups?.length, 0);

  // Test ungroup preserves tab
  const g2 = createTabGroupInState(closedGroup.nextState, { title: 'Keep', color: 'amber', tabId: closedGroup.nextState.tabs[0].id }, 'fa');
  const ungrouped = ungroupTabGroupInState(g2.nextState, g2.group.id);
  assert.equal(ungrouped.tabGroups?.length, 0);
  assert.equal(ungrouped.tabs[0].groupId, undefined);
});

test('detects built-in PDF targets without breaking isElectronViewUrl compatibility', () => {
  assert.equal(isBuiltInPdfTarget('file:///C:/Users/user/Desktop/work.pdf'), true);
  assert.equal(isBuiltInPdfTarget('https://arxiv.org/pdf/2501.00001.pdf?download=1'), true);
  assert.equal(isBuiltInPdfTarget('data:application/pdf;base64,JVBERi0x'), true);
  assert.equal(isBuiltInPdfTarget('blob:http://localhost:3000/abc', 'application/pdf'), true);
  assert.equal(isBuiltInPdfTarget('https://example.com/article.html'), false);
  assert.equal(isElectronViewUrl('file:///C:/Users/user/Desktop/work.pdf'), true);
});

test('supports PDF annotation undo/redo history and exports valid annotated PDF bytes with pdf-lib', async () => {
  // History stack: push -> undo -> redo
  let hist = createAnnotationHistoryState(createEmptyPdfAnnotations());
  const withHighlight = {
    ...hist.present,
    highlights: [
      {
        id: 'hl-1',
        page: 1,
        rects: [{ x: 0.1, y: 0.2, w: 0.4, h: 0.05 }],
        color: '#FACC15',
        createdAt: 1,
      },
    ],
  };
  hist = pushAnnotationHistory(hist, withHighlight);
  assert.equal(hist.present.highlights.length, 1);
  hist = undoAnnotationHistory(hist);
  assert.equal(hist.present.highlights.length, 0);
  hist = redoAnnotationHistory(hist);
  assert.equal(hist.present.highlights.length, 1);

  assert.ok(getPdfDraftStorageKey('file:///C:/work.pdf', 'work.pdf').startsWith('sepanj_pdf_ann_v1_'));

  // Create minimal 1-page PDF & bake highlights, ink stroke, ASCII text box, Persian RTL PNG text, sticky note & 90° rotation
  const srcDoc = await PDFDocument.create();
  srcDoc.addPage([600, 800]);
  const srcBytes = await srcDoc.save();

  // Minimal 1x1 transparent PNG bytes for Node test environment (replaces HTML canvas PNG)
  const tinyPng = Uint8Array.from(
    Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
      'base64'
    )
  );

  const annotated = {
    highlights: [
      {
        id: 'h1',
        page: 1,
        rects: [{ x: 0.1, y: 0.15, w: 0.35, h: 0.04 }],
        color: '#4ADE80',
        createdAt: 10,
      },
    ],
    strokes: [
      {
        id: 's1',
        page: 1,
        points: [
          { x: 0.1, y: 0.5 },
          { x: 0.3, y: 0.55 },
          { x: 0.45, y: 0.52 },
        ],
        color: '#2563EB',
        widthRatio: 0.005,
        opacity: 0.9,
        createdAt: 11,
      },
    ],
    textNotes: [
      {
        id: 't1',
        page: 1,
        x: 0.2,
        y: 0.3,
        text: 'Exam Note',
        color: '#0F172A',
        fontSize: 14,
        dir: 'ltr' as const,
        createdAt: 12,
      },
      {
        id: 't2',
        page: 1,
        x: 0.55,
        y: 0.35,
        text: 'نکته مهم امتحان',
        color: '#DC2626',
        fontSize: 14,
        dir: 'rtl' as const,
        createdAt: 13,
      },
    ],
    stickyNotes: [
      {
        id: 'st1',
        page: 1,
        x: 0.7,
        y: 0.2,
        text: 'مرور شود',
        color: '#F59E0B',
        collapsed: false,
        createdAt: 14,
      },
    ],
    rotations: { 1: 90 },
  };

  const outBytes = await exportAnnotatedPdfBytes(srcBytes, annotated, {
    renderTextPng: () => ({ pngBytes: tinyPng, widthPt: 100, heightPt: 24 }),
  });
  assert.ok(outBytes.byteLength > srcBytes.byteLength);

  const reloaded = await PDFDocument.load(outBytes);
  assert.equal(reloaded.getPageCount(), 1);
  assert.equal(reloaded.getPage(0).getRotation().angle, degrees(90).angle);

  // Verify PdfViewer uses pdfjs-dist/legacy/build (bundled toHex/getOrInsert polyfills for Electron 35 / Chromium 134)
  const fs = await import('node:fs');
  const pdfViewerSrc = fs.readFileSync(new URL('../components/PdfViewer.tsx', import.meta.url), 'utf8');
  assert.ok(pdfViewerSrc.includes("from 'pdfjs-dist/legacy/build/pdf.mjs'"));
  assert.ok(pdfViewerSrc.includes("from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'"));

  const origToHex = Object.getOwnPropertyDescriptor(Uint8Array.prototype, 'toHex');
  const origGetOrInsertComputed = Object.getOwnPropertyDescriptor(Map.prototype, 'getOrInsertComputed');
  try {
    // @ts-expect-error simulating Chromium 134 without ES2025 Uint8Array.prototype.toHex
    delete Uint8Array.prototype.toHex;
    // @ts-expect-error simulating Chromium 134 without Map.prototype.getOrInsertComputed
    delete Map.prototype.getOrInsertComputed;

    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const legacyWorkerPath = 'pdfjs-dist/legacy/build/pdf.worker.min.mjs';
    const pdfWorker = (await import(legacyWorkerPath)) as Record<string, unknown>;
    (globalThis as Record<string, unknown>).pdfjsWorker = pdfWorker;

    const loadingTask = pdfjs.getDocument({ data: outBytes, verbosity: 0 });
    const parsedDoc = await loadingTask.promise;
    assert.equal(parsedDoc.numPages, 1);
    assert.ok(Array.isArray(parsedDoc.fingerprints) && typeof parsedDoc.fingerprints[0] === 'string');
    await parsedDoc.cleanup();
    await loadingTask.destroy();
  } finally {
    if (origToHex) Object.defineProperty(Uint8Array.prototype, 'toHex', origToHex);
    if (origGetOrInsertComputed) Object.defineProperty(Map.prototype, 'getOrInsertComputed', origGetOrInsertComputed);
  }
});

function buildTestBrowserState(): BrowserPersistedState {
  const t1 = createNewTab('https://lms.example.edu/math', 'کلاس ریاضی', false);
  const t2 = createNewTab('https://docs.example.org/notes', 'جزوه درسی', false);
  const blank = createNewTab('sepanj://newtab', 'تب جدید', false);
  const workspaces = createDefaultWorkspaces('fa');
  const groupId = 'grp-study-1';
  t2.groupId = groupId;
  return {
    language: 'fa',
    theme: 'light',
    forceDark: false,
    wallpaperId: 'persian-dawn',
    customWallpaperUrl: '',
    sidebarCollapsed: false,
    tabs: [t1, t2, blank],
    tabGroups: [
      { id: groupId, title: 'درس', color: 'indigo', collapsed: false, workspaceId: DEFAULT_WORKSPACE_ID },
    ],
    workspaces,
    activeWorkspaceId: DEFAULT_WORKSPACE_ID,
    activeTabId: t2.id,
    splitTabId: t1.id,
    bookmarks: [],
    history: [],
    scratchpad: '',
    privacy: {
      httpsOnly: false,
      adAndTrackerBlocking: false,
      webrtcIpProtection: false,
      safeSearch: false,
      clearDataOnExit: false,
      customBlockedDomains: [],
    },
    performance: { ...DEFAULT_PERFORMANCE_SETTINGS },
    bossMode: { ...DEFAULT_BOSS_MODE_SETTINGS },
    spoofProfile: SPOOF_PRESETS[0],
    cameraPolicy: 'allow',
    micPolicy: 'allow',
    micIntensity: 'medium',
    sitePermissions: {},
    extensions: [],
    toolbarLayout: {
      topBar: [...DEFAULT_TOOLBAR_LAYOUT.topBar],
      sidebar: [...DEFAULT_TOOLBAR_LAYOUT.sidebar],
    },
    savedPasswords: [],
    neverSavePasswordOrigins: [],
    blockedHitCount: 0,
    startupMode: 'clean-with-restore',
    previousSession: null,
    closedTabs: [],
    savedSessions: [],
  };
}

test('starts clean by default with one-click Restore Previous Session and honors restore-auto & guest isolation', () => {
  const raw = buildTestBrowserState();

  // Default clean-with-restore archives meaningful non-blank tabs and resets active window to 1 clean New Tab
  const launched = prepareStartupSessionState(raw, 'fa');
  assert.equal(launched.tabs.length, 1);
  assert.equal(launched.tabs[0].url, 'sepanj://newtab');
  assert.equal(launched.splitTabId, null);
  assert.ok(launched.previousSession);
  assert.equal(launched.previousSession?.tabs.length, 2);
  assert.equal(launched.previousSession?.tabGroups.length, 1);
  assert.ok(launched.previousSession?.splitTabId);

  // Restarting again without opening meaningful tabs preserves the un-dismissed previousSession
  const relaunchedBlank = prepareStartupSessionState(launched, 'fa');
  assert.equal(relaunchedBlank.tabs.length, 1);
  assert.equal(relaunchedBlank.previousSession?.tabs.length, 2);

  // Clicking Restore replaces the single blank New Tab with all archived tabs, groups & split pane
  const restored = restorePreviousSessionInState(relaunchedBlank, 'fa');
  assert.equal(restored.nextState.tabs.length, 2);
  assert.equal(restored.nextState.previousSession, null);
  assert.equal(restored.nextState.tabGroups?.length, 1);
  assert.ok(restored.nextState.splitTabId);
  assert.notEqual(restored.nextState.splitTabId, restored.nextState.activeTabId);

  // Dismissing clears previousSession cleanly
  const dismissed = dismissPreviousSessionInState(launched);
  assert.equal(dismissed.previousSession, null);

  // Guest workspace never leaks into previousSession and falls back to Personal workspace on restart
  const guestState = switchWorkspaceState(raw, GUEST_WORKSPACE_ID, 'fa');
  const guestTab = createNewTab('https://private-guest.example', 'Guest Tab', false);
  const guestLaunched = prepareStartupSessionState(
    { ...guestState, tabs: [guestTab], activeTabId: guestTab.id },
    'fa'
  );
  assert.equal(guestLaunched.activeWorkspaceId, DEFAULT_WORKSPACE_ID);
  assert.equal(guestLaunched.tabs.length, 1);
  assert.equal(guestLaunched.tabs[0].url, 'sepanj://newtab');

  // When startupMode is restore-auto, open tabs stay open immediately
  const autoState = prepareStartupSessionState({ ...raw, startupMode: 'restore-auto' }, 'fa');
  assert.equal(autoState.tabs.length, 3);
});

test('tracks Tab Trash in LIFO order, recreates missing groups, isolates Guest, and manages Named Sessions', () => {
  let state = buildTestBrowserState();

  // Closing blank newtab is skipped; closing meaningful grouped tab records groupSnapshot
  const blankTab = state.tabs[2];
  let trash = pushClosedTab(state.closedTabs, blankTab, DEFAULT_WORKSPACE_ID, state.tabGroups);
  assert.equal(trash.length, 0);

  const groupedTab = state.tabs[1];
  trash = pushClosedTab(trash, groupedTab, DEFAULT_WORKSPACE_ID, state.tabGroups, 1000);
  const firstTab = state.tabs[0];
  trash = pushClosedTab(trash, firstTab, DEFAULT_WORKSPACE_ID, state.tabGroups, 2000);
  assert.equal(trash.length, 2);
  assert.equal(trash[0].tab.url, firstTab.url);

  // Guest tabs are never pushed into Tab Trash
  const guestIgnored = pushClosedTab(trash, firstTab, GUEST_WORKSPACE_ID, state.tabGroups, 3000);
  assert.equal(guestIgnored.length, 2);

  // Batch close + LIFO reopen recreates missing group cleanly
  const batchTrash = pushClosedTabsBatch([], [firstTab, groupedTab], DEFAULT_WORKSPACE_ID, state.tabGroups, 5000);
  assert.equal(batchTrash.length, 2);

  // Cap at MAX_CLOSED_TABS (25)
  let capped = trash;
  for (let i = 0; i < MAX_CLOSED_TABS + 10; i += 1) {
    capped = pushClosedTab(capped, createNewTab(`https://site-${i}.example`, `S${i}`, false), DEFAULT_WORKSPACE_ID, [], 10000 + i);
  }
  assert.equal(capped.length, MAX_CLOSED_TABS);

  // Simulate group deleted before Ctrl+Shift+T reopen
  state = {
    ...state,
    tabs: [firstTab],
    tabGroups: [],
    activeTabId: firstTab.id,
    closedTabs: [
      {
        id: 'closed-grouped',
        tab: groupedTab,
        closedAt: 9999,
        workspaceId: DEFAULT_WORKSPACE_ID,
        groupSnapshot: { id: 'grp-study-1', title: 'درس', color: 'indigo', collapsed: false },
      },
    ],
  };
  const reopened = reopenClosedTabInState(state, 'fa');
  assert.ok(reopened.reopenedTab);
  assert.equal(reopened.nextState.closedTabs?.length, 0);
  assert.equal(reopened.nextState.tabGroups?.length, 1);
  assert.equal(reopened.nextState.tabs.some((t) => t.url === groupedTab.url && t.groupId === 'grp-study-1'), true);

  // Named Sessions: Create -> Replace -> Merge -> Delete
  const created = createSavedSessionInState(reopened.nextState, 'امتحان نهایی', 'fa');
  assert.ok(created.created);
  assert.equal(created.nextState.savedSessions?.length, 1);

  const sessionId = created.created!.id;
  const merged = restoreSavedSessionInState(created.nextState, sessionId, 'merge', 'fa');
  assert.equal(merged.nextState.tabs.length, 4);

  const replaced = restoreSavedSessionInState(merged.nextState, sessionId, 'replace', 'fa');
  assert.equal(replaced.nextState.tabs.length, 2);

  const afterDelete = deleteSavedSessionInState(replaced.nextState, sessionId);
  assert.equal(afterDelete.savedSessions?.length, 0);
});

test('clamps Always-on-Top mini floating window bounds strictly inside display workArea', () => {
  const desktopBounds = computeMiniWindowBounds({ x: 0, y: 0, width: 1920, height: 1040 });
  assert.equal(desktopBounds.width, 520);
  assert.equal(desktopBounds.height, 380);
  assert.equal(desktopBounds.x, 1920 - 520 - 20);
  assert.equal(desktopBounds.y, 1040 - 380 - 20);

  // Tiny monitor clamps without overflowing
  const tinyBounds = computeMiniWindowBounds({ x: 100, y: 50, width: 420, height: 310 });
  assert.ok(tinyBounds.width >= 360 && tinyBounds.width <= 420);
  assert.ok(tinyBounds.height >= 260 && tinyBounds.height <= 310);
  assert.ok(tinyBounds.x >= 100);
  assert.ok(tinyBounds.y >= 50);

  // Toolbar layout keeps <= 5 topBar default widgets including always-on-top & sessions
  assert.ok(DEFAULT_TOOLBAR_LAYOUT.topBar.length <= 5);
  assert.ok(DEFAULT_TOOLBAR_LAYOUT.topBar.includes('always-on-top'));
  assert.ok(DEFAULT_TOOLBAR_LAYOUT.sidebar.includes('sessions'));
});

test('aggregates catch-up releases, round-trips bilingual markdown safely, and routes sepanj://whats-new', async () => {
  // Catch-up from 1.2.0 to 1.3.0 includes 1.3.0, 1.2.2, 1.2.1 in newest-first order
  const catchUp = getReleasesSince('1.2.0', '1.3.0', RELEASES_CATALOG);
  assert.deepEqual(
    catchUp.map((r) => r.version),
    ['1.3.0', '1.2.2', '1.2.1']
  );

  // Format -> Parse round-trip preserves both Persian and English categorized lists
  const latest = catchUp[0];
  const md = formatReleaseEntryMarkdown(latest);
  const parsed = parseBilingualReleaseMarkdown(md);
  assert.equal(parsed.hasFa, true);
  assert.equal(parsed.hasEn, true);
  assert.equal(parsed.fa.features.length, latest.features.fa.length);
  assert.equal(parsed.en.features.length, latest.features.en.length);
  assert.equal(parsed.fa.improvements.length, latest.improvements.fa.length);
  assert.equal(parsed.en.fixes.length, latest.fixes.en.length);

  // Language picker chooses requested language and falls back safely when monolingual
  const faPick = pickLocalizedReleaseSection(parsed, 'fa');
  const enPick = pickLocalizedReleaseSection(parsed, 'en');
  assert.equal(faPick.effectiveLang, 'fa');
  assert.equal(enPick.effectiveLang, 'en');

  const enOnly = parseBilingualReleaseMarkdown('## Release Notes\n### Bug Fixes\n- Fixed crash<script>alert(1)</script>');
  assert.equal(enOnly.hasEn, true);
  assert.equal(enOnly.hasFa, false);
  assert.equal(enOnly.en.fixes[0], 'Fixed crash');
  const faFallback = pickLocalizedReleaseSection(enOnly, 'fa');
  assert.equal(faFallback.isFallback, true);
  assert.equal(faFallback.effectiveLang, 'en');

  // URL build/parse & navigation resolution
  const url = buildWhatsNewUrl('1.2.0');
  assert.equal(url, 'sepanj://whats-new?from=1.2.0');
  assert.equal(parseWhatsNewUrl(url).fromVersion, '1.2.0');
  assert.equal(resolveNavigationInput(url, defaultPrivacy, { lang: 'en' }).displayTitle, "What's New");
  assert.equal(resolveNavigationInput(url, defaultPrivacy, { lang: 'fa' }).displayTitle, 'تازه‌های این نسخه');

  // electron/auto-updater normalizeReleaseNotes keeps newlines & headings beyond 320 chars
  const updater = await import('../../electron/auto-updater.js');
  const longMd = `${md}\n### Extra\n- ${'A'.repeat(400)}`;
  const normalized = updater.normalizeReleaseNotes(longMd);
  assert.ok(normalized.length > 500);
  assert.ok(normalized.includes('\n'));
  assert.ok(normalized.includes('### New Features'));
});

test('Before-Erase engine rescues the completed frame before sudden clears, respects cooldown/dedupe, and preserves pinned snapshots', () => {
  const makeSig = (fill: number, changedCells = 0, changedVal = 250): Uint8Array => {
    const arr = new Uint8Array(100);
    arr.fill(fill);
    for (let i = 0; i < changedCells; i += 1) arr[i] = changedVal;
    return arr;
  };
  const makeFrame = (
    label: string,
    capturedAt: number,
    signature: Uint8Array
  ): PendingStableFrame => ({
    dataUrl: `data:image/png;base64,${label}`,
    thumbUrl: `data:image/webp;base64,${label}`,
    width: 1280,
    height: 720,
    capturedAt,
    signature,
  });

  let state = createInitialBeforeEraseState();

  // First frame seeds `pending` without rescuing anything
  const step1 = processBeforeEraseFrame(state, makeFrame('EMPTY', 1000, makeSig(240)), {
    eraseThresholdPercent: 12,
    minGapMs: 2500,
    dedupeThresholdPercent: 3.5,
  });
  assert.equal(step1.rescued, null);
  assert.equal(step1.state.frames.length, 0);
  state = step1.state;

  // Incremental writes (5% then +10%, both < 12% diff) advance `pending` so it holds the fullest board
  const step2 = processBeforeEraseFrame(state, makeFrame('PARTIAL', 2000, makeSig(240, 5, 20)), {
    eraseThresholdPercent: 12,
    minGapMs: 2500,
    dedupeThresholdPercent: 3.5,
  });
  assert.equal(step2.rescued, null);
  assert.equal(step2.state.pending?.dataUrl, 'data:image/png;base64,PARTIAL');
  state = step2.state;

  const step3 = processBeforeEraseFrame(state, makeFrame('COMPLETE', 3000, makeSig(240, 15, 20)), {
    eraseThresholdPercent: 12,
    minGapMs: 2500,
    dedupeThresholdPercent: 3.5,
  });
  assert.equal(step3.rescued, null);
  assert.equal(step3.state.pending?.dataUrl, 'data:image/png;base64,COMPLETE');
  state = step3.state;

  // Sudden board clear (15% >= 12% diff) rescues COMPLETE — NOT the cleared blank frame
  const step4 = processBeforeEraseFrame(state, makeFrame('CLEARED', 6000, makeSig(240, 0, 20)), {
    eraseThresholdPercent: 12,
    minGapMs: 2500,
    dedupeThresholdPercent: 3.5,
  });
  assert.ok(step4.rescued);
  assert.equal(step4.rescued?.dataUrl, 'data:image/png;base64,COMPLETE');
  assert.equal(step4.rescued?.kind, 'erase');
  assert.equal(step4.state.frames.length, 1);
  assert.equal(step4.state.pending?.dataUrl, 'data:image/png;base64,CLEARED');
  state = step4.state;

  // Cooldown suppresses immediate rapid jump spam (< minGapMs)
  const stepCooldown = processBeforeEraseFrame(
    state,
    makeFrame('RAPID', 7000, makeSig(40, 0, 200)),
    { eraseThresholdPercent: 12, minGapMs: 2500, dedupeThresholdPercent: 3.5 }
  );
  assert.equal(stepCooldown.rescued, null);
  state = stepCooldown.state;

  // Dedupe suppresses re-saving a frame virtually identical to the last saved frame (1% diff < 3.5%)
  const stepDup = processBeforeEraseFrame(
    { ...state, pending: makeFrame('COMPLETE_DUP', 9500, makeSig(240, 16, 20)) },
    makeFrame('AFTER_DUP', 10000, makeSig(240, 0, 20)),
    { eraseThresholdPercent: 12, minGapMs: 2500, dedupeThresholdPercent: 3.5 }
  );
  assert.equal(stepDup.rescued, null);

  // Manual capture, pin, clearUnpinned, remove, and pruning behavior
  let manState = createInitialBeforeEraseState();
  for (let i = 1; i <= 4; i += 1) {
    manState = appendManualMirrorFrame(
      manState,
      makeFrame(`M${i}`, i * 1000, makeSig(i * 40)),
      10,
      () => `m-${i}`
    ).state;
  }
  assert.equal(manState.frames.length, 4);

  // Pin m-1 (oldest) and prune to cap 2 -> m-1 (pinned) + m-4 (newest unpinned) survive
  const withPin = togglePinBeforeEraseFrame(manState.frames, 'm-1');
  const pruned = pruneBeforeEraseFrames(withPin, 2);
  assert.deepEqual(
    pruned.map((f) => f.id),
    ['m-1', 'm-4']
  );

  // clearUnpinned keeps only pinned frames; remove drops by id
  const pinnedOnly = clearUnpinnedBeforeEraseFrames(pruned);
  assert.deepEqual(
    pinnedOnly.map((f) => f.id),
    ['m-1']
  );
  assert.equal(removeBeforeEraseFrame(pinnedOnly, 'm-1').length, 0);

  // Relative age formatter (FA & EN)
  assert.equal(formatRelativeAge(1000, 5000, 'en'), 'Just now');
  assert.equal(formatRelativeAge(1000, 5000, 'fa'), 'لحظاتی پیش');
  assert.equal(formatRelativeAge(0, 45_000, 'en'), '45s ago');
  assert.equal(formatRelativeAge(0, 125_000, 'en'), '2m ago');
  assert.equal(formatRelativeAge(0, 7_200_000, 'fa'), '2 ساعت پیش');

  // Widget registered in catalog and hidden during Boss Mode
  assert.ok(TOOLBAR_WIDGET_CATALOG.some((w) => w.id === 'time-mirror'));
  assert.equal(isWidgetVisibleInBossMode('time-mirror', true), false);
  assert.equal(isWidgetVisibleInBossMode('time-mirror', false), true);
});

test('validates print page ranges (including Persian digits), geometry, duplex sheet count, and Electron print options', () => {
  // Persian / Arabic digits and Arabic comma normalization + dedup + sort
  const persian = parsePrintPageRanges('۵، ۱-۳، ۲', 10, 'fa');
  assert.equal(persian.ok, true);
  assert.deepEqual(persian.pages, [1, 2, 3, 5]);

  // Invalid cases
  assert.equal(parsePrintPageRanges('', 5, 'en').ok, false);
  assert.equal(parsePrintPageRanges('4-2', 5, 'en').ok, false);
  assert.equal(parsePrintPageRanges('1-9', 5, 'en').ok, false);
  assert.equal(parsePrintPageRanges('abc', 5, 'en').ok, false);
  assert.equal(parsePrintPageRanges('1, , 3', 5, 'en').ok, false);

  // resolveSelectedPages modes
  assert.deepEqual(
    resolveSelectedPages({ pageRangeMode: 'all', customPageRange: '' }, 4, 2, 'en').pages,
    [1, 2, 3, 4]
  );
  assert.deepEqual(
    resolveSelectedPages({ pageRangeMode: 'current', customPageRange: '' }, 4, 3, 'en').pages,
    [3]
  );
  assert.deepEqual(
    resolveSelectedPages({ pageRangeMode: 'custom', customPageRange: '2, 4' }, 4, 1, 'en').pages,
    [2, 4]
  );

  // Paper dimensions & margins
  assert.deepEqual(getPaperDimensionsMm('A4', 'portrait'), { widthMm: 210, heightMm: 297 });
  assert.deepEqual(getPaperDimensionsMm('A4', 'landscape'), { widthMm: 297, heightMm: 210 });
  assert.deepEqual(
    resolveMarginsMm({ marginMode: 'none', customMarginsMm: { top: 9, right: 9, bottom: 9, left: 9 } }),
    { top: 0, right: 0, bottom: 0, left: 0 }
  );
  assert.deepEqual(
    resolveMarginsMm({ marginMode: 'custom', customMarginsMm: { top: 99, right: -5, bottom: 15, left: 8 } }),
    { top: 50, right: 0, bottom: 15, left: 8 }
  );

  // Physical sheet estimates (duplex + copies + save as PDF)
  assert.equal(estimatePhysicalSheets(5, 2, 'simplex', false), 10);
  assert.equal(estimatePhysicalSheets(5, 2, 'longEdge', false), 6);
  assert.equal(estimatePhysicalSheets(5, 4, 'simplex', true), 5);

  // Electron print options clamping & mapping
  const opts = buildElectronPrintOptions(
    {
      ...DEFAULT_PRINT_SETTINGS,
      destination: 'HP LaserJet',
      copies: 150,
      scalePercent: 300,
      colorMode: 'grayscale',
      orientation: 'landscape',
      paperSize: 'Letter',
      duplexMode: 'shortEdge',
      headersFooters: true,
      backgroundGraphics: false,
      pageRangeMode: 'custom',
      customPageRange: '1-2, 5',
    },
    8,
    1,
    { title: 'Exam Notes', url: 'https://example.edu/notes' }
  );
  assert.equal(opts.deviceName, 'HP LaserJet');
  assert.equal(opts.copies, 99);
  assert.equal(opts.scaleFactor, 200);
  assert.equal(opts.color, false);
  assert.equal(opts.landscape, true);
  assert.equal(opts.pageSize, 'Letter');
  assert.equal(opts.duplexMode, 'shortEdge');
  assert.equal(opts.displayHeaderFooter, true);
  assert.equal(opts.printBackground, false);
  assert.deepEqual(opts.pageRanges, [
    { from: 0, to: 1 },
    { from: 4, to: 4 },
  ]);

  const pdfOpts = buildElectronPrintOptions(
    { ...DEFAULT_PRINT_SETTINGS, destination: SAVE_AS_PDF_PRINTER_ID },
    4,
    1
  );
  assert.equal(pdfOpts.deviceName, undefined);

  // Filename sanitization
  assert.equal(sanitizePrintFilename('  My:File/Name?.pdf  '), 'My_File_Name_.pdf');
});

test('prevents PDF Studio infinite reload loop, stabilizes callbacks, and guards Ctrl+O / Ctrl+P IPC', async () => {
  const fs = await import('node:fs');
  const pdfViewerSrc = fs.readFileSync(new URL('../components/PdfViewer.tsx', import.meta.url), 'utf8');
  const appSrc = fs.readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
  const mainSrc = fs.readFileSync(new URL('../../electron/main.js', import.meta.url), 'utf8');
  const preloadSrc = fs.readFileSync(new URL('../../electron/preload-ui.cjs', import.meta.url), 'utf8');

  // PdfViewer loader must NOT depend on unstable onTitleDetected/title/tr
  assert.ok(!pdfViewerSrc.includes('[onTitleDetected, partition, reloadNonce, tabId, title, tr, url]'));
  assert.ok(pdfViewerSrc.includes('[localRetryNonce, partition, reloadNonce, tabId, url]'));
  assert.ok(pdfViewerSrc.includes('taskToDestroy.destroy()'));
  assert.ok(pdfViewerSrc.includes('onPageDimensionsRef.current?.('));
  assert.ok(!pdfViewerSrc.includes('[inView, onPageDimensions, pageNumber, pdfDoc, scale, userRotation]'));
  assert.ok(pdfViewerSrc.includes("getPdfDraftStorageKey(url, url ? '' : titleRef.current)"));

  // App.tsx passes stable callbacks and includes printPreviewOpen in overlayOpen
  assert.ok(appSrc.includes('onTitleDetected={handleTabTitleDetected}'));
  assert.ok(appSrc.includes('onForceNativeView={handleForceNativePdfView}'));
  assert.ok(appSrc.includes('onRequestPrintPreview={handleRequestPrintPreview}'));
  assert.ok(appSrc.includes('printPreviewOpen'));
  assert.ok(appSrc.includes('<PrintPreviewModal'));

  // Electron guards Ctrl+O re-entrancy, wires Ctrl+P, copies standalone PDF buffers, and exposes print IPC
  assert.ok(mainSrc.includes('isOpenFileDialogOpen'));
  assert.ok(mainSrc.includes('view:open-print-preview'));
  assert.ok(mainSrc.includes('Uint8Array.from(buf)'));
  assert.ok(mainSrc.includes("ipcMain.handle('print:get-printers'"));
  assert.ok(mainSrc.includes("ipcMain.handle('print:execute-tab'"));
  assert.ok(mainSrc.includes("ipcMain.handle('print:save-tab-pdf'"));
  assert.ok(mainSrc.includes("ipcMain.handle('print:execute-images'"));
  assert.ok(preloadSrc.includes('getPrinters:'));
  assert.ok(preloadSrc.includes('printRenderedPages:'));
  assert.ok(preloadSrc.includes('onPrintPreviewShortcut:'));
});

test('configures unified theme-matched title bar, removes OS menu bar, shrinks updates, and installs silently in-app', async () => {
  const fs = await import('node:fs');
  const mainSrc = fs.readFileSync(new URL('../../electron/main.js', import.meta.url), 'utf8');
  const preloadSrc = fs.readFileSync(new URL('../../electron/preload-ui.cjs', import.meta.url), 'utf8');
  const updaterSrc = fs.readFileSync(new URL('../../electron/auto-updater.js', import.meta.url), 'utf8');
  const builderCfg = JSON.parse(
    fs.readFileSync(new URL('../../electron/electron-builder.json', import.meta.url), 'utf8')
  ) as {
    compression?: string;
    removePackageScripts?: boolean;
    files?: string[];
    nsis?: {
      oneClick?: boolean;
      allowToChangeInstallationDirectory?: boolean;
      differentialPackage?: boolean;
      runAfterFinish?: boolean;
      deleteAppDataOnUninstall?: boolean;
    };
  };
  const appSrc = fs.readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
  const cssSrc = fs.readFileSync(new URL('../index.css', import.meta.url), 'utf8');

  // OS menu bar removed globally and per-window
  assert.ok(mainSrc.includes('Menu.setApplicationMenu(null)'));
  assert.ok(mainSrc.includes('mainWindow.setMenu(null)'));
  assert.ok(mainSrc.includes('mainWindow.setMenuBarVisibility(false)'));
  assert.ok(mainSrc.includes('extensionPopupWindow.setMenu(null)'));
  assert.ok(mainSrc.includes('autoHideMenuBar: true'));

  // Unified theme-matched titleBarOverlay & drag bar
  assert.ok(mainSrc.includes("titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'hidden'"));
  assert.ok(mainSrc.includes('titleBarOverlay: getTitleBarOverlayOptions(initialTheme)'));
  assert.ok(mainSrc.includes("ipcMain.handle('window:set-theme'"));
  assert.ok(preloadSrc.includes('platform: process.platform'));
  assert.ok(preloadSrc.includes("setWindowTheme: (theme) => ipcRenderer.invoke('window:set-theme', theme)"));
  assert.ok(appSrc.includes('setWindowTheme?.(state.theme)'));
  assert.ok(appSrc.includes('app-region-drag'));
  assert.ok(appSrc.includes('app-region-no-drag'));
  assert.ok(appSrc.includes('pr-[140px]'));
  assert.ok(cssSrc.includes('-webkit-app-region: drag'));
  assert.ok(cssSrc.includes('-webkit-app-region: no-drag'));

  // Silent Discord-style background delta updates
  assert.ok(updaterSrc.includes('autoUpdater.autoDownload = true'));
  assert.ok(updaterSrc.includes('autoUpdater.autoInstallOnAppQuit = true'));
  assert.ok(updaterSrc.includes('autoUpdater.disableDifferentialDownload = false'));
  assert.ok(updaterSrc.includes("emitState({ status: 'installing'"));
  assert.ok(updaterSrc.includes('autoUpdater.quitAndInstall(true, true)'));
  assert.ok(!updaterSrc.includes('autoUpdater.quitAndInstall(false, true)'));

  // Smaller compressed differential builds
  assert.equal(builderCfg.compression, 'maximum');
  assert.equal(builderCfg.removePackageScripts, true);
  assert.equal(builderCfg.nsis?.oneClick, true);
  assert.equal(builderCfg.nsis?.allowToChangeInstallationDirectory, false);
  assert.equal(builderCfg.nsis?.differentialPackage, true);
  assert.equal(builderCfg.nsis?.runAfterFinish, true);
  assert.equal(builderCfg.nsis?.deleteAppDataOnUninstall, false);
  assert.ok(Array.isArray(builderCfg.files));
  assert.ok(builderCfg.files.includes('dist/**/*'));
  assert.ok(builderCfg.files.includes('!node_modules/vite/**'));
  assert.ok(builderCfg.files.includes('!node_modules/pdfjs-dist/**'));
  assert.ok(builderCfg.files.includes('!node_modules/@google/**'));
  assert.ok(!builderCfg.files.includes('electron/assets/icon.ico'));
  assert.ok(!builderCfg.files.includes('electron/assets/icon.png'));
});

test('sanitizes, targets, schedules, and gates remote global announcements safely (including National Mode)', async () => {
  const fs = await import('node:fs');
  const req = createRequire(import.meta.url);
  const {
    isAllowedFeedUrl,
    isAllowedExternalActionUrl,
    createAnnouncementsController,
  } = req('../../electron/announcements.js') as {
    isAllowedFeedUrl: (u: string) => boolean;
    isAllowedExternalActionUrl: (u: string) => boolean;
    createAnnouncementsController: (opts: Record<string, unknown>) => {
      refresh: (opts?: { force?: boolean }) => Promise<{ status: string }>;
    };
  };

  // URL allowlists block dangerous schemes, credentials, and untrusted feed hosts
  assert.equal(
    isAllowedFeedUrl('https://raw.githubusercontent.com/keyxerxes/sepanj-browser/main/announcements.json'),
    true
  );
  assert.equal(isAllowedFeedUrl('https://evil.example/announcements.json'), false);
  assert.equal(isAllowedFeedUrl('http://raw.githubusercontent.com/keyxerxes/sepanj-browser/main/announcements.json'), false);
  assert.equal(isAllowedExternalActionUrl('https://github.com/keyxerxes/sepanj-browser'), true);
  assert.equal(isAllowedExternalActionUrl('javascript:alert(1)'), false);
  assert.equal(isAllowedExternalActionUrl('file:///etc/passwd'), false);
  assert.equal(sanitizeAnnouncementUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeAnnouncementUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeAnnouncementUrl('sepanj://whats-new'), 'sepanj://whats-new');
  assert.equal(sanitizeAnnouncementImageUrl('http://insecure.example/a.png'), '');
  assert.equal(sanitizeAnnouncementImageUrl('https://cdn.example/a.png'), 'https://cdn.example/a.png');

  // Feed sanitization, targeting, scheduling, and dismiss/snooze
  const now = Date.parse('2026-12-25T12:00:00Z');
  const rawFeed = {
    schemaVersion: 1,
    announcements: [
      {
        id: 'active-fa-win',
        enabled: true,
        priority: 20,
        style: 'modal',
        tone: 'celebration',
        accent: 'violet',
        minVersion: '1.2.0',
        maxVersion: '1.4.0',
        targetLanguages: ['fa'],
        targetBuilds: ['installed'],
        targetPlatforms: ['win32'],
        startsAt: '2026-12-24T00:00:00Z',
        expiresAt: '2026-12-30T00:00:00Z',
        title: { fa: 'خبر مهم', en: 'Big news' },
        message: { fa: 'متن آزمایشی', en: 'Test copy' },
        primaryAction: { type: 'open-url', label: { fa: 'باز کردن', en: 'Open' }, target: 'javascript:alert(1)' },
        secondaryAction: { type: 'open-settings', label: { fa: 'تنظیمات', en: 'Settings' }, target: 'national' },
      },
      {
        id: 'expired-item',
        enabled: true,
        priority: 99,
        expiresAt: '2026-12-01T00:00:00Z',
        title: { fa: 'منقضی', en: 'Expired' },
      },
      {
        id: 'reshow-toast',
        enabled: true,
        priority: 10,
        style: 'toast',
        frequency: 'reshow-hours',
        reshowEveryHours: 2,
        title: { fa: 'یادآوری', en: 'Reminder' },
      },
    ],
  };
  const feed = sanitizeAnnouncementFeed(rawFeed);
  assert.equal(feed.announcements.length, 3);
  const targeted = feed.announcements.find((a) => a.id === 'active-fa-win')!;
  // Unsafe action URL was dropped automatically
  assert.equal(targeted.primaryAction, null);
  assert.equal(targeted.secondaryAction?.target, 'national');

  const winFaActive = filterActiveAnnouncements(
    feed,
    { currentVersion: '1.3.0', language: 'fa', isPortable: false, platform: 'win32', now },
    {}
  );
  assert.deepEqual(
    winFaActive.map((a) => a.id),
    ['active-fa-win', 'reshow-toast']
  );

  // Version / language filter excludes targeted modal for English users
  const enActive = filterActiveAnnouncements(
    feed,
    { currentVersion: '1.3.0', language: 'en', isPortable: false, platform: 'win32', now },
    {}
  );
  assert.deepEqual(enActive.map((a) => a.id), ['reshow-toast']);

  // Dismiss & snooze round-trip
  let dismissMap = recordAnnouncementDismiss({}, 'active-fa-win', now);
  dismissMap = recordAnnouncementSnooze(dismissMap, 'reshow-toast', 6, now);
  const parsedMap = parseAnnouncementDismissMap(JSON.stringify(dismissMap));
  assert.equal(
    filterActiveAnnouncements(
      feed,
      { currentVersion: '1.3.0', language: 'fa', isPortable: false, platform: 'win32', now: now + 60_000 },
      parsedMap
    ).length,
    0
  );
  assert.deepEqual(
    filterActiveAnnouncements(
      feed,
      {
        currentVersion: '1.3.0',
        language: 'fa',
        isPortable: false,
        platform: 'win32',
        now: now + 7 * 60 * 60 * 1000,
      },
      parsedMap
    ).map((a) => a.id),
    ['reshow-toast']
  );

  // National Mode stops all outbound announcements fetches
  let fetchCalled = false;
  const controller = createAnnouncementsController({
    app: { getPath: () => '/tmp' },
    ipcMain: { handle: () => {} },
    shell: { openExternal: async () => {} },
    net: {
      fetch: async () => {
        fetchCalled = true;
        throw new Error('Should not fetch in National Mode');
      },
    },
    getMainWindow: () => null,
    isMainUiSender: () => true,
    isNationalMode: () => true,
  });
  const natRes = await controller.refresh({ force: true });
  assert.equal(fetchCalled, false);
  assert.equal(natRes.status, 'paused-national');

  // Verify root announcements.json and builder config
  const repoFeed = JSON.parse(
    fs.readFileSync(new URL('../../announcements.json', import.meta.url), 'utf8')
  ) as { schemaVersion?: number; announcements?: unknown[] };
  assert.equal(repoFeed.schemaVersion, 1);
  assert.ok(Array.isArray(repoFeed.announcements));
  const builderCfg = JSON.parse(
    fs.readFileSync(new URL('../../electron/electron-builder.json', import.meta.url), 'utf8')
  ) as { files?: string[] };
  assert.ok(builderCfg.files?.includes('electron/announcements.js'));
  const mainSrc = fs.readFileSync(new URL('../../electron/main.js', import.meta.url), 'utf8');
  assert.ok(mainSrc.includes('function isMainUiSender(event)'));
  assert.ok(!mainSrc.includes('const isMainUiSender = (event) =>'));
  assert.ok(mainSrc.indexOf('function isMainUiSender(event)') < mainSrc.indexOf('function registerIpcHandlers()'));
  assert.ok(mainSrc.includes('}).catch((err) => {'));
});

test('computes readable linear ink-saving profiles, softens heavy dark fills while keeping thin text crisp, and cleans up native print CSS', async () => {
  const fs = await import('node:fs');

  // Default profile is lossless with 0% estimated savings
  const baseProfile = resolveInkProfile(DEFAULT_PRINT_SETTINGS);
  assert.equal(baseProfile.isLosslessDefault, true);
  assert.equal(baseProfile.cssFilter, 'none');
  assert.equal(baseProfile.estimatedInkSavingsPercent, 0);

  // Eco grayscale profile reduces darkness measurably while keeping pure white at 1.0 and black readable
  const ecoProfile = resolveInkProfile({
    colorMode: 'grayscale',
    qualityPreset: 'eco',
    inkDensityPercent: PRINT_QUALITY_PRESETS.eco.inkDensityPercent,
    lightenHeavyFills: true,
    backgroundGraphics: true,
  });
  assert.equal(ecoProfile.isLosslessDefault, false);
  assert.equal(ecoProfile.inkDensityPercent, 78);
  assert.ok(ecoProfile.cssFilter.includes('grayscale(100%)'));
  // Exact algebra check: b * ((1 - 0.5) * c + 0.5) === 1 (pure white stays pure white)
  const whiteOut = ecoProfile.cssBrightness * ((1 - 0.5) * ecoProfile.cssContrast + 0.5);
  const blackOut = ecoProfile.cssBrightness * ((0 - 0.5) * ecoProfile.cssContrast + 0.5);
  assert.ok(Math.abs(whiteOut - 1) < 0.002);
  assert.ok(Math.abs(blackOut - 0.22) < 0.005); // 78% ink density => 22% luminance (~#383838 crisp charcoal)
  assert.ok(ecoProfile.estimatedInkSavingsPercent >= 30 && ecoProfile.estimatedInkSavingsPercent <= 65);

  // Lower clamp protects readability (never allows <45% ink density)
  const clamped = resolveInkProfile({
    colorMode: 'grayscale',
    qualityPreset: 'draft',
    inkDensityPercent: 5,
    lightenHeavyFills: true,
    backgroundGraphics: false,
  });
  assert.equal(clamped.inkDensityPercent, 45);
  assert.equal(
    estimateInkSavingsPercent({
      colorMode: 'grayscale',
      inkDensityPercent: 45,
      lightenHeavyFills: true,
      backgroundGraphics: false,
    }),
    65
  );

  // Pixel-level edge-aware heavy-fill softening on a 5x5 image:
  // Center (2,2) is surrounded by a solid black 5x5 block; row 0 or isolated edge stroke touches white paper.
  const w = 7;
  const h = 5;
  const src = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i += 1) {
    src[i * 4] = 255;
    src[i * 4 + 1] = 255;
    src[i * 4 + 2] = 255;
    src[i * 4 + 3] = 255;
  }
  // Solid 5x5 black block at x=0..4, y=0..4
  for (let y = 0; y < 5; y += 1) {
    for (let x = 0; x < 5; x += 1) {
      const o = (y * w + x) * 4;
      src[o] = 0;
      src[o + 1] = 0;
      src[o + 2] = 0;
    }
  }
  // Thin 1px vertical black stroke at x=6, y=1..3 (surrounded by white paper on left!)
  for (let y = 1; y <= 3; y += 1) {
    const o = (y * w + 6) * 4;
    src[o] = 0;
    src[o + 1] = 0;
    src[o + 2] = 0;
  }
  const out = new Uint8ClampedArray(src.length);
  applyInkSaverToRgba(src, out, w, h, {
    grayscale: true,
    densityFactor: 0.78,
    lightenHeavyFills: true,
  });

  // Interior fill pixel (2,2) should be substantially lighter than the thin text stroke pixel (6,2)
  const fillVal = out[(2 * w + 2) * 4];
  const strokeVal = out[(2 * w + 6) * 4];
  const whiteVal = out[(0 * w + 5) * 4];
  assert.equal(whiteVal, 255); // Pure white paper untouched
  assert.equal(strokeVal, 56); // Thin black text stays crisp dark charcoal (#383838)
  assert.ok(fillVal > strokeVal + 70); // Solid dark block lightened dramatically to save toner

  // Lossless copy check when color + 100% + no fill softening
  const losslessOut = new Uint8ClampedArray(src.length);
  applyInkSaverToRgba(src, losslessOut, w, h, {
    grayscale: false,
    densityFactor: 1,
    lightenHeavyFills: false,
  });
  assert.deepEqual(losslessOut, src);

  // Sanitized web print CSS builder
  assert.equal(buildWebPrintFilterCss({ color: true, inkDensityPercent: 100, printBackground: true }), '');
  const ecoCss = buildWebPrintFilterCss({
    color: false,
    inkDensityPercent: 78,
    lightenHeavyFills: true,
    printBackground: true,
  });
  assert.ok(ecoCss.startsWith('@media print {'));
  assert.ok(ecoCss.includes('grayscale(100%)'));
  assert.ok(ecoCss.includes('contrast('));
  assert.ok(ecoCss.includes('background-color: #ffffff !important'));

  // Electron print option forwarding
  const ecoOpts = buildElectronPrintOptions(
    {
      ...DEFAULT_PRINT_SETTINGS,
      colorMode: 'grayscale',
      qualityPreset: 'eco',
      inkDensityPercent: 78,
      lightenHeavyFills: true,
    },
    3,
    1
  );
  assert.equal(ecoOpts.color, false);
  assert.equal(ecoOpts.qualityPreset, 'eco');
  assert.equal(ecoOpts.inkDensityPercent, 78);
  assert.equal(ecoOpts.lightenHeavyFills, true);
  assert.ok(ecoOpts.estimatedInkSavingsPercent >= 30);

  // Verify electron/main.js injects strictly sanitized CSS and ALWAYS cleans it up in finally
  const mainSrc = fs.readFileSync(new URL('../../electron/main.js', import.meta.url), 'utf8');
  assert.ok(mainSrc.includes('buildInjectedPrintInkCss'));
  assert.ok(mainSrc.includes('wc.insertCSS(inkCss)'));
  assert.ok(mainSrc.includes('wc.removeInsertedCSS(injectedCssKey)'));
  assert.ok(mainSrc.includes('payload.preFiltered || opts.color'));
});

test('converts unevenly lit photos to pure white-and-black in CamScanner-style Document Scan mode', async () => {
  const fs = await import('node:fs');

  // Create a 24x16 simulated camera photo:
  // - Left half is bright paper (235), right half is in heavy shadow (125)
  // - A dark handwritten stroke sits on BOTH halves (bright side: 70, shadowed side: 55)
  const w = 24;
  const h = 16;
  const photo = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const o = (y * w + x) * 4;
      let val = x < 12 ? 235 : 125;
      // Add subtle warm yellow paper tint to prove color is completely stripped
      let r = val;
      let g = Math.max(0, val - 8);
      let b = Math.max(0, val - 25);
      // Dark stroke on bright side (x=4, y=3..12) and on shadowed side (x=18, y=3..12)
      if ((x === 4 || x === 18) && y >= 3 && y <= 12) {
        r = x === 4 ? 70 : 55;
        g = r;
        b = r;
      }
      photo[o] = r;
      photo[o + 1] = g;
      photo[o + 2] = b;
      photo[o + 3] = 255;
    }
  }

  const out = new Uint8ClampedArray(photo.length);
  applyInkSaverToRgba(photo, out, w, h, {
    grayscale: true,
    densityFactor: 1,
    lightenHeavyFills: false,
    documentScan: true,
    scanThreshold: 55,
  });

  // Verify output is strictly binary pure white (255) and pure black (0)
  for (let i = 0; i < w * h; i += 1) {
    const o = i * 4;
    assert.equal(out[o], out[o + 1]);
    assert.equal(out[o], out[o + 2]);
    assert.ok(out[o] === 0 || out[o] === 255, `Expected pure 0 or 255, got ${out[o]}`);
  }
  // Both bright paper AND shadowed paper become PURE WHITE (255)
  assert.equal(out[(8 * w + 1) * 4], 255);
  assert.equal(out[(8 * w + 15) * 4], 255);
  // Both strokes (even on the shadowed half!) become crisp PURE BLACK (0)
  assert.equal(out[(8 * w + 4) * 4], 0);
  assert.equal(out[(8 * w + 18) * 4], 0);

  // Combining Document Scan with 78% ink density keeps paper #FFFFFF and lifts ink to crisp #383838 (56)
  const ecoScanOut = new Uint8ClampedArray(photo.length);
  applyInkSaverToRgba(photo, ecoScanOut, w, h, {
    grayscale: true,
    densityFactor: 0.78,
    lightenHeavyFills: false,
    documentScan: true,
    scanThreshold: 55,
  });
  assert.equal(ecoScanOut[(8 * w + 1) * 4], 255);
  assert.equal(ecoScanOut[(8 * w + 4) * 4], 56);

  // Profile, savings, clamping, and CSS/Electron wiring
  const scanProfile = resolveInkProfile({
    ...DEFAULT_PRINT_SETTINGS,
    documentScan: true,
    scanThreshold: 999, // clamped to 90
  });
  assert.equal(scanProfile.isLosslessDefault, false);
  assert.equal(scanProfile.grayscale, true);
  assert.equal(scanProfile.scanThreshold, 90);
  assert.ok(scanProfile.cssFilter.includes('contrast(4.2)'));
  assert.ok(scanProfile.estimatedInkSavingsPercent >= 36);

  const scanCss = buildWebPrintFilterCss({
    color: true,
    inkDensityPercent: 100,
    documentScan: true,
    scanThreshold: 55,
  });
  assert.ok(scanCss.includes('grayscale(100%)'));
  assert.ok(scanCss.includes('contrast(4.2)'));
  assert.ok(scanCss.includes('background-color: #ffffff !important'));

  const scanOpts = buildElectronPrintOptions(
    { ...DEFAULT_PRINT_SETTINGS, colorMode: 'color', documentScan: true, scanThreshold: 60 },
    2,
    1
  );
  assert.equal(scanOpts.color, false);
  assert.equal(scanOpts.documentScan, true);
  assert.equal(scanOpts.scanThreshold, 60);

  const mainSrc = fs.readFileSync(new URL('../../electron/main.js', import.meta.url), 'utf8');
  assert.ok(mainSrc.includes('const documentScan = Boolean(raw.documentScan)'));
  assert.ok(mainSrc.includes('contrast(4.2)'));
});

test('enforces audit hardening across auto-updater, CRX installer, IPv6 privacy blocker, and main IPC guards', async () => {
  const fs = await import('node:fs');
  const os = await import('node:os');
  const path = await import('node:path');
  const require = createRequire(import.meta.url);

  // 1. Auto-updater enforces isMainUiSender when supplied
  const { createAutoUpdaterController } = require('../../electron/auto-updater.js') as {
    createAutoUpdaterController: (opts: Record<string, unknown>) => {
      registerIpc: () => void;
    };
  };
  const registered = new Map<string, (event: unknown, arg?: unknown) => unknown>();
  const uiToken = { id: 'main-ui' };
  const guestToken = { id: 'guest-tab' };
  const updater = createAutoUpdaterController({
    app: { getVersion: () => '1.3.0', isPackaged: false },
    ipcMain: {
      handle: (channel: string, fn: (event: unknown, arg?: unknown) => unknown) => {
        registered.set(channel, fn);
      },
    },
    shell: { openExternal: async () => {} },
    net: { fetch: async () => ({ ok: false, status: 404 }) },
    getMainWindow: () => null,
    isMainUiSender: (event: { sender?: unknown }) => event?.sender === uiToken,
    isNationalMode: () => true,
  });
  updater.registerIpc();
  assert.equal(registered.get('updater:get-state')?.({ sender: guestToken }), null);
  assert.ok(registered.get('updater:get-state')?.({ sender: uiToken }));
  assert.deepEqual(registered.get('updater:check')?.({ sender: guestToken }), {
    ok: false,
    error: 'Unauthorized',
  });
  assert.deepEqual(registered.get('updater:download')?.({ sender: guestToken }), {
    ok: false,
    error: 'Unauthorized',
  });
  assert.deepEqual(registered.get('updater:install')?.({ sender: guestToken }), {
    ok: false,
    error: 'Unauthorized',
  });
  assert.deepEqual(
    registered.get('updater:open-release')?.(
      { sender: guestToken },
      'https://github.com/keyxerxes/sepanj-browser/releases'
    ),
    { ok: false, error: 'Unauthorized' }
  );

  // 2. CRX installer rejects locale path traversal and oversized packages cleanly
  const { readExtensionMetadata, downloadCrxFromWebStore } = require('../../electron/crx-installer.js') as {
    readExtensionMetadata: (extDir: string, fallbackId?: string) => { name: string };
    downloadCrxFromWebStore: (
      id: string,
      chromeVersion?: string,
      fetchImpl?: () => Promise<{ ok: boolean; status: number; headers: { get: (k: string) => string }; arrayBuffer: () => Promise<ArrayBuffer> }>
    ) => Promise<unknown>;
  };
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sepanj-crx-audit-'));
  try {
    const secretFile = path.join(tmpDir, 'messages.json');
    fs.writeFileSync(secretFile, JSON.stringify({ title: { message: 'secret' } }));
    const extDir = path.join(tmpDir, 'ext');
    fs.mkdirSync(extDir, { recursive: true });
    fs.writeFileSync(
      path.join(extDir, 'manifest.json'),
      JSON.stringify({ name: '__MSG_title__', version: '1.0.0', manifest_version: 3, default_locale: '../..' })
    );
    const travMeta = readExtensionMetadata(extDir, 'test-ext');
    assert.equal(travMeta.name, '__MSG_title__');

    fs.mkdirSync(path.join(extDir, '_locales', 'en'), { recursive: true });
    fs.writeFileSync(
      path.join(extDir, '_locales', 'en', 'messages.json'),
      JSON.stringify({ title: { message: 'Hello' } })
    );
    const validMeta = readExtensionMetadata(extDir, 'test-ext');
    assert.equal(validMeta.name, 'Hello');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
  await assert.rejects(
    () =>
      downloadCrxFromWebStore('a'.repeat(32), '132.0.0.0', async () => ({
        ok: true,
        status: 200,
        headers: { get: (k: string) => (k === 'content-length' ? String(65 * 1024 * 1024) : '') },
        arrayBuffer: async () => new ArrayBuffer(0),
      })),
    /60 MB/
  );

  // 3. Privacy blocker recognizes IPv4-mapped IPv6 and link-local/ULA IPv6 hosts
  const { upgradeToHttpsIfNeeded } = require('../../electron/privacy-blocker.js') as {
    upgradeToHttpsIfNeeded: (url: string, httpsOnly?: boolean) => string | null;
  };
  assert.equal(upgradeToHttpsIfNeeded('http://[::ffff:127.0.0.1]:3000/', true), null);
  assert.equal(upgradeToHttpsIfNeeded('http://[::ffff:192.168.1.5]/', true), null);
  assert.equal(upgradeToHttpsIfNeeded('http://[fe80::1]/', true), null);
  assert.equal(upgradeToHttpsIfNeeded('http://[fd12:3456::1]/', true), null);
  assert.equal(upgradeToHttpsIfNeeded('http://[fc00::abcd]/', true), null);
  assert.equal(upgradeToHttpsIfNeeded('http://example.com/', true), 'https://example.com/');

  // 4. electron/main.js audit invariants
  const mainSrc = fs.readFileSync(new URL('../../electron/main.js', import.meta.url), 'utf8');
  assert.ok(mainSrc.includes('isMainUiSender,'));
  assert.ok(mainSrc.includes("entry?.partition && !entry.partition.startsWith('persist:')"));
  assert.ok(mainSrc.includes('if (layoutState.splitTabId === layoutState.activeTabId)'));
  assert.ok(mainSrc.includes('MAX_CRX_FILE_BYTES'));
  assert.ok(mainSrc.includes('toValidatedPdfBuffer'));
  assert.ok(
    mainSrc.includes("const declaredLength = Number(res.headers.get('content-length') || '0')")
  );
  assert.ok(
    mainSrc.includes("parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:'")
  );
  assert.ok(mainSrc.includes('injectedCssKey = await wc.insertCSS(inkCss);'));
  assert.ok(mainSrc.includes('if (wc.isDestroyed())'));
  assert.ok(mainSrc.includes('Array.isArray(config)'));
  assert.ok(mainSrc.includes("evaluateNetworkRequest(trimmed, browserConfig, 'other', '')"));
});

test('supports 10 opt-in additional languages/dialects in Settings while keeping quick toggle strictly FA/EN for v1.4.0', async () => {
  const fs = await import('node:fs');
  const {
    EXTENDED_LANGUAGES,
    EXTENDED_LANGUAGE_CODES,
    ALL_LANGUAGE_CODES,
    getBaseFallbackLanguage,
    getLanguageMeta,
    normalizeBrowserLanguage,
    translateExtraLanguagePhrase,
  } = await import('../i18n/extraLanguages');

  // 1. Exactly 10 opt-in languages/dialects + 2 core languages (fa, en)
  assert.equal(EXTENDED_LANGUAGES.length, 10);
  assert.equal(ALL_LANGUAGE_CODES.length, 12);
  assert.deepEqual([...EXTENDED_LANGUAGE_CODES], [
    'prs',
    'tg',
    'pl',
    'ru',
    'de',
    'az-IR',
    'ckb',
    'lrc',
    'bal',
    'glk',
  ]);

  // 2. When additionalLanguagesEnabled is false (default), extended codes normalize back to base fa/en
  for (const code of EXTENDED_LANGUAGE_CODES) {
    assert.equal(normalizeBrowserLanguage(code, true), code);
    const fallback = getBaseFallbackLanguage(code);
    assert.equal(normalizeBrowserLanguage(code, false), fallback);
    assert.equal(getLanguageMeta(code).dir, fallback === 'en' ? 'ltr' : 'rtl');
  }

  // 3. Every extended language translates core UI labels and cleanly falls back on unknown strings
  assert.equal(translateExtraLanguagePhrase('prs', 'تب جدید', 'New Tab'), 'صفحه نو');
  assert.equal(translateExtraLanguagePhrase('tg', 'تب جدید', 'New Tab'), 'Варақаи нав');
  assert.equal(translateExtraLanguagePhrase('pl', 'تنظیمات', 'Settings'), 'Ustawienia');
  assert.equal(translateExtraLanguagePhrase('ru', 'تنظیمات', 'Settings'), 'Настройки');
  assert.equal(translateExtraLanguagePhrase('de', 'تنظیمات', 'Settings'), 'Einstellungen');
  assert.equal(translateExtraLanguagePhrase('az-IR', 'تنظیمات', 'Settings'), 'آیارلار');
  assert.equal(translateExtraLanguagePhrase('ckb', 'تنظیمات', 'Settings'), 'ڕێکخستنەکان');
  assert.equal(translateExtraLanguagePhrase('lrc', 'تب جدید', 'New Tab'), 'برگه نو');
  assert.equal(translateExtraLanguagePhrase('bal', 'تب جدید', 'New Tab'), 'نوکیں تاک');
  assert.equal(translateExtraLanguagePhrase('glk', 'تب جدید', 'New Tab'), 'تازه تب');
  assert.equal(translateExtraLanguagePhrase('de', 'متن تست', 'Fallback English'), 'Fallback English');
  assert.equal(translateExtraLanguagePhrase('ckb', 'متن فارسی', 'English Text'), 'متن فارسی');

  // 4. Version 1.4.0 synced across package.json, electron/package.json, and releases.json
  const rootPkg = JSON.parse(
    fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8')
  ) as { version: string };
  const electronPkg = JSON.parse(
    fs.readFileSync(new URL('../../electron/package.json', import.meta.url), 'utf8')
  ) as { version: string };
  assert.equal(rootPkg.version, '1.4.0');
  assert.equal(electronPkg.version, '1.4.0');
  assert.equal(getSortedReleases(RELEASES_CATALOG)[0]?.version, '1.4.0');

  // 5. Quick toggle stays strictly FA/EN; Settings gates extra languages behind opt-in switch; Electron accepts all 12
  const settingsSrc = fs.readFileSync(
    new URL('../components/SettingsModal.tsx', import.meta.url),
    'utf8'
  );
  const appSrc = fs.readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
  const mainSrc = fs.readFileSync(new URL('../../electron/main.js', import.meta.url), 'utf8');
  assert.ok(settingsSrc.includes('data-testid="additional-languages-toggle"'));
  assert.ok(settingsSrc.includes('{additionalLanguagesEnabled && ('));
  assert.ok(appSrc.includes("getBaseFallbackLanguage(p.language || 'fa') === 'en' ? 'fa' : 'en'"));
  for (const code of ALL_LANGUAGE_CODES) {
    assert.ok(mainSrc.includes(code), `electron/main.js missing language code ${code}`);
  }
});

test('achieves 100% offline translation coverage across all 1,841 UI pairs, 150 dynamic templates, and catalogs for all 10 extra languages', async () => {
  const { SOURCE_PAIRS, TEMPLATE_RULES } = await import('../i18n/packs/sourceManifest');
  const {
    EXTENDED_LANGUAGE_CODES,
    LANGUAGE_PACKS,
    getLanguageMeta,
    translateExtraLanguagePhrase,
  } = await import('../i18n/extraLanguages');

  const getPlaceholders = (s: string) => (s.match(/\{\d+\}/g) || []).sort().join(',');

  // 1. Validate pack completeness, non-empty strings, template key parity, and placeholder parity
  for (const code of EXTENDED_LANGUAGE_CODES) {
    const pack = LANGUAGE_PACKS[code];
    const meta = getLanguageMeta(code);
    assert.equal(pack.staticValues.length, SOURCE_PAIRS.length, `${code} static length mismatch`);
    assert.equal(
      pack.staticValues.some((v) => !v || !v.trim()),
      false,
      `${code} contains empty static value`
    );

    const tplKeys = Object.keys(pack.templateValues);
    assert.equal(tplKeys.length, TEMPLATE_RULES.length, `${code} template count mismatch`);

    let distinctCount = 0;
    for (let i = 0; i < SOURCE_PAIRS.length; i += 1) {
      const [fa, en] = SOURCE_PAIRS[i];
      const translated = pack.staticValues[i];
      const resolved = translateExtraLanguagePhrase(code, fa, en);
      assert.equal(resolved, translated, `${code} pair[${i}] resolution mismatch`);
      if (translated !== (meta.baseFallback === 'en' ? en : fa)) {
        distinctCount += 1;
      }
    }
    // Every dialect/language must genuinely localize the vast majority of strings vs its fallback
    assert.ok(
      distinctCount >= 1100,
      `${code} only localized ${distinctCount} / ${SOURCE_PAIRS.length} entries`
    );

    for (const rule of TEMPLATE_RULES) {
      const tpl = pack.templateValues[rule.key];
      assert.ok(tpl && tpl.trim().length > 0, `${code} missing template ${rule.key}`);
      assert.equal(
        getPlaceholders(tpl),
        getPlaceholders(rule.enTpl),
        `${code} placeholder mismatch in ${rule.key}`
      );
    }
  }

  // 2. Verify dynamic template matching, alternations, recursive translateArgs, and rule specificity
  const dynamicSamples: Array<{
    ruleKey: string;
    fa: string;
    en: string;
    expectedFragments: string[];
  }> = [
    { ruleKey: '__TPL__:TAB_COUNT_SIMPLE', fa: '5 تب', en: '5 tabs', expectedFragments: ['5'] },
    {
      ruleKey: '__TPL__:MOVE_TOOL_TOP',
      fa: 'انتقال مترجم سریع به نوار بالا',
      en: 'Move Quick Translator to top toolbar',
      expectedFragments: [],
    },
    {
      ruleKey: '__TPL__:CONTRAST_RATIO',
      fa: 'نسبت کنتراست: 7.21:1 · استاندارد WCAG AA تایید',
      en: 'Contrast ratio: 7.21:1 · WCAG AA Pass',
      expectedFragments: ['7.21'],
    },
    { ruleKey: '__TPL__:HIGHLIGHT_P', fa: 'هایلایت صفحه 4', en: 'Highlight · P.4', expectedFragments: ['4'] },
    {
      ruleKey: '__TPL__:OPEN_TIME_MIRROR',
      fa: 'باز کردن در آینه زمان (12:30)',
      en: 'Open in Time Mirror (12:30)',
      expectedFragments: ['12:30'],
    },
    {
      ruleKey: '__TPL__:DELETE_SESSION',
      fa: 'حذف نشست امتحان میان‌ترم',
      en: 'Delete session Midterm',
      expectedFragments: [],
    },
    {
      ruleKey: '__TPL__:CAPTURED_SLIDES_TITLE',
      fa: 'اسلایدهای شکارشده (7)',
      en: 'Captured Slides (7)',
      expectedFragments: ['7'],
    },
    {
      ruleKey: '__TPL__:REMOVE_BOOKMARK',
      fa: 'حذف بوکمارک گنجور',
      en: 'Remove bookmark Ganjoor',
      expectedFragments: [],
    },
    {
      ruleKey: '__TPL__:SEC_SHIELD_BLOCKED',
      fa: 'سپر امنیتی مرورگر سپنج بر اساس قانون *.tracker.com از بارگذاری این آدرس جلوگیری کرد.',
      en: 'Sepanj security shield blocked this URL by rule *.tracker.com.',
      expectedFragments: ['*.tracker.com'],
    },
  ];

  for (const code of EXTENDED_LANGUAGE_CODES) {
    const meta = getLanguageMeta(code);
    const pack = LANGUAGE_PACKS[code];
    let distinctTplCount = 0;
    for (const sample of dynamicSamples) {
      const out = translateExtraLanguagePhrase(code, sample.fa, sample.en);
      assert.ok(out.length > 0);
      const tplPrefix = pack.templateValues[sample.ruleKey].split('{0}')[0];
      assert.ok(
        out.includes(tplPrefix),
        `${code} did not apply expected template ${sample.ruleKey} (got "${out}")`
      );
      if (out !== (meta.baseFallback === 'en' ? sample.en : sample.fa)) {
        distinctTplCount += 1;
      }
      for (const frag of sample.expectedFragments) {
        assert.ok(out.includes(frag), `${code} missing interpolated arg "${frag}" in "${out}"`);
      }
    }
    assert.ok(
      distinctTplCount >= (code === 'prs' || code === 'lrc' ? 5 : 8),
      `${code} distinct dynamic count too low: ${distinctTplCount}`
    );

    // 3. Spot-check catalogs (widgets, camera policies, help topics, web store) are fully localized
    assert.ok(getLocalizedWidgetMeta('translate', code)?.label);
    assert.ok(getLocalizedCameraPolicyMeta('freeze', code).label.length > 0);
    assert.equal(getLocalizedHelpTopics(code).length, BROWSER_HELP_TOPICS.length);
    assert.equal(getLocalizedStoreApps(code).length, SEPANJ_STORE_APPS.length);
  }
});

test('supports borderless external desktop and window recording without getDisplayMedia prompts', async () => {
  const {
    buildDesktopCaptureConstraints,
    isValidDesktopSourceId,
    normalizeDesktopCaptureSource,
    partitionDesktopCaptureSources,
  } = await import('./screenCapture');
  const fs = await import('node:fs');

  // 1. Strict sourceId validation
  assert.equal(isValidDesktopSourceId('screen:0:0'), true);
  assert.equal(isValidDesktopSourceId('window:18492:0'), true);
  assert.equal(isValidDesktopSourceId('window:99:1_2'), true);
  assert.equal(isValidDesktopSourceId(''), false);
  assert.equal(isValidDesktopSourceId('tab:1:0'), false);
  assert.equal(isValidDesktopSourceId('screen:0:0;rm -rf /'), false);
  assert.equal(isValidDesktopSourceId(null), false);

  // 2. Normalization & partitioning (screens first, non-self external windows before self)
  const { screens, windows } = partitionDesktopCaptureSources([
    { id: 'window:10:0', name: 'مرورگر سپنج', kind: 'window', isSelf: true },
    { id: 'window:20:0', name: 'Telegram Desktop', kind: 'window', isSelf: false },
    { id: 'screen:0:0', name: 'Entire screen', kind: 'screen' },
    { id: 'screen:0:0', name: 'Duplicate screen', kind: 'screen' },
    { id: 'invalid:1:0', name: 'Bad source' },
  ]);
  assert.equal(screens.length, 1);
  assert.equal(screens[0].id, 'screen:0:0');
  assert.equal(windows.length, 2);
  assert.equal(windows[0].id, 'window:20:0');
  assert.equal(windows[1].id, 'window:10:0');
  assert.equal(normalizeDesktopCaptureSource({ id: 'screen:1:0', name: '  ' })?.name, 'Screen');

  // 3. Desktop capture constraints use internal chromeMediaSource (never getDisplayMedia)
  const videoOnly = buildDesktopCaptureConstraints('window:20:0', false) as {
    audio: unknown;
    video: { mandatory: Record<string, unknown> };
  };
  assert.equal(videoOnly.audio, false);
  assert.equal(videoOnly.video.mandatory.chromeMediaSource, 'desktop');
  assert.equal(videoOnly.video.mandatory.chromeMediaSourceId, 'window:20:0');

  const withAudio = buildDesktopCaptureConstraints('screen:0:0', true) as {
    audio: { mandatory: Record<string, unknown> };
    video: { mandatory: Record<string, unknown> };
  };
  assert.equal(withAudio.audio.mandatory.chromeMediaSource, 'desktop');
  assert.equal(withAudio.video.mandatory.chromeMediaSourceId, 'screen:0:0');

  // 4. Electron main process disables WGC yellow borders and guards desktop IPC routes
  const mainSrc = fs.readFileSync(new URL('../../electron/main.js', import.meta.url), 'utf8');
  const preloadSrc = fs.readFileSync(new URL('../../electron/preload-ui.cjs', import.meta.url), 'utf8');
  for (const flag of [
    'AllowWgcScreenCapturer',
    'AllowWgcWindowCapturer',
    'AllowWgcDesktopCapturer',
    'WebRtcAllowWgcScreenCapturer',
    'WebRtcAllowWgcWindowCapturer',
  ]) {
    assert.ok(mainSrc.includes(flag), `electron/main.js missing WGC disable flag ${flag}`);
  }
  assert.ok(mainSrc.includes("ipcMain.handle('capture:desktop-sources'"));
  assert.ok(mainSrc.includes("ipcMain.handle('capture:desktop-frame'"));
  assert.ok(mainSrc.includes("ipcMain.handle('window:minimize'"));
  assert.ok(mainSrc.includes('isValidDesktopSourceId(sourceId)'));
  assert.ok(preloadSrc.includes('getDesktopSources:'));
  assert.ok(preloadSrc.includes('captureDesktopFrame:'));
  assert.ok(preloadSrc.includes('minimizeWindow:'));
});






