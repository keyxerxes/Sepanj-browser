import type {
  BookmarkItem,
  BrowserLanguage,
  CameraPolicy,
  MicDegradeIntensity,
  SpoofProfile,
  ToolbarWidgetId,
  WallpaperOption,
} from '../../types/browser';
import {
  TOOLBAR_WIDGET_CATALOG,
  type ToolbarWidgetMeta,
} from '../../utils/toolbarWidgets';
import {
  CAMERA_POLICY_META,
  MIC_DEGRADE_PRESETS,
} from '../../utils/mediaProcessor';
import {
  BROWSER_HELP_TOPICS,
  HELP_CATEGORIES,
  type BrowserHelpTopic,
  type HelpCategory,
} from '../../utils/browserHelpGuide';
import {
  SEPANJ_STORE_APPS,
  SEPANJ_STORE_CATEGORIES,
  type SepanjStoreApp,
  type SepanjStoreCategory,
} from '../../utils/sepanjStoreCatalog';
import { translateExtraLanguagePhrase } from '../extraLanguages';

// ======================== TOOLBAR WIDGETS (37) ========================
export const TOOLBAR_WIDGET_EN: Record<
  ToolbarWidgetId,
  { label: string; shortLabel: string; description: string }
> = {
  camera: {
    label: 'Live Camera Effects',
    shortLabel: 'Camera',
    description: 'Quickly switch between loading, blur, pixelate, noise, freeze, and blocked webcam modes',
  },
  mic: {
    label: 'Microphone Crackle',
    shortLabel: 'Mic',
    description: 'Instantly apply low-quality static and crackle filtering to your microphone during calls',
  },
  theme: {
    label: 'Light & Dark Theme',
    shortLabel: 'Theme',
    description: 'Quickly toggle the browser interface between light and dark mode',
  },
  'force-dark': {
    label: 'Force Dark Websites',
    shortLabel: 'Force Dark',
    description: 'Automatically darken bright web pages for comfortable night reading',
  },
  extensions: {
    label: 'Extensions & Web Store',
    shortLabel: 'Extensions',
    description: 'Sepanj Web Store (32 study apps & games) plus Chrome extensions',
  },
  scratchpad: {
    label: 'Quick Scratchpad',
    shortLabel: 'Notes',
    description: 'Always-available notepad right alongside your web pages',
  },
  timer: {
    label: 'Focus Timer',
    shortLabel: 'Timer',
    description: 'Pomodoro timer for focused studying and deep work',
  },
  translate: {
    label: 'Quick Translator',
    shortLabel: 'Translate',
    description: 'Instant translation between Persian, English, and Arabic exam analysis',
  },
  downloads: {
    label: 'Downloads Manager',
    shortLabel: 'Downloads',
    description: 'View, pause, and resume active file downloads',
  },
  bookmarks: {
    label: 'Bookmarks',
    shortLabel: 'Bookmarks',
    description: 'Your saved sites for fast access',
  },
  history: {
    label: 'Browsing History',
    shortLabel: 'History',
    description: 'Browse and search recently visited pages',
  },
  find: {
    label: 'Find in Page',
    shortLabel: 'Find',
    description: 'Open the in-page text search bar (Ctrl+F)',
  },
  screenshot: {
    label: 'Page Screenshot',
    shortLabel: 'Screenshot',
    description: 'Capture an instant PNG snapshot of the active page with no site permission prompt',
  },
  'screen-record': {
    label: 'Screen Recorder (Video)',
    shortLabel: 'Record',
    description: 'Record video directly from the rendered page without site permission prompts (WebM)',
  },
  'split-view': {
    label: 'Split View',
    shortLabel: 'Split View',
    description: 'Show two tabs side by side inside a single window',
  },
  zoom: {
    label: 'Page Zoom',
    shortLabel: 'Zoom',
    description: 'Adjust page zoom (- / 100% / +) in one click',
  },
  'mute-tab': {
    label: 'Mute Active Tab',
    shortLabel: 'Mute',
    description: 'Toggle audio for the current tab without right-clicking',
  },
  'copy-url': {
    label: 'Copy Page Link',
    shortLabel: 'Copy URL',
    description: 'Copy the current website address to the clipboard in one click',
  },
  home: {
    label: 'Home Page',
    shortLabel: 'Home',
    description: 'Return quickly to the browser home page and Khayyam poetry',
  },
  fullscreen: {
    label: 'Fullscreen Mode',
    shortLabel: 'Fullscreen',
    description: 'Enter and exit fullscreen browser mode',
  },
  'zen-mode': {
    label: 'Zen Focus Mode',
    shortLabel: 'Zen Mode',
    description: 'Collapse the sidebar and panels together for a wider reading space',
  },
  passwords: {
    label: 'Password Manager',
    shortLabel: 'Passwords',
    description: 'Open the vault of saved website credentials directly',
  },
  'privacy-shield': {
    label: 'Ad & Tracker Shield',
    shortLabel: 'Ad Shield',
    description: 'Quickly toggle ad and tracker blocking on or off',
  },
  'clear-cache': {
    label: 'Quick Clear Cache',
    shortLabel: 'Clear Cache',
    description: 'Quickly clear browser history and cache in one click',
  },
  'data-saver': {
    label: 'Data Saver',
    shortLabel: 'Data Saver',
    description: 'Enable low-bandwidth mode (Save-Data header, block autoplay, trim heavy assets)',
  },
  'unlock-copy': {
    label: 'Unlock Copy & Right-Click',
    shortLabel: 'Unlock Copy',
    description: 'Remove text selection, copy, and context-menu restrictions on locked sites',
  },
  'element-zapper': {
    label: 'Element Zapper',
    shortLabel: 'Zapper',
    description: 'Click to remove annoying banners, signup modals, and unlock page scrolling',
  },
  'video-booster': {
    label: 'Video Speed (up to 8x) & PiP',
    shortLabel: 'Video Speed',
    description: 'Speed up videos up to 8x and force Picture-in-Picture floating windows',
  },
  'timer-boost': {
    label: 'Website Timer Accelerator',
    shortLabel: 'Timer Boost',
    description: 'Speed up download countdowns and page wait timers',
  },
  'asset-grabber': {
    label: 'Asset Grabber (Images, PDFs, Links)',
    shortLabel: 'Assets',
    description: 'List and download all images, PDFs, videos, and links from the page at once',
  },
  'network-stutter': {
    label: 'Simulated Slow Network (Per Tab)',
    shortLabel: 'Net Stutter',
    description: 'Simulate slow, unstable, or offline network only for this tab without affecting real internet',
  },
  'volume-boost': {
    label: 'Volume Boost up to 400% (This Tab)',
    shortLabel: 'Vol Boost',
    description: 'Amplify quiet videos, podcasts, and online classes up to 4x cleanly',
  },
  'voice-clarity': {
    label: 'Voice Clarity EQ (Noise Cut)',
    shortLabel: 'Voice EQ',
    description: 'Cut low rumble, hiss, and mic hum while boosting speech clarity in online classes',
  },
  'clean-reader': {
    label: 'Clean Reader & PDF Export',
    shortLabel: 'Reader',
    description: 'Strip ads and menus to read cleanly and export a neat PDF instantly',
  },
  'slide-snapper': {
    label: 'Auto Slide & Whiteboard Snapper',
    shortLabel: 'Slide Snap',
    description: 'Automatically detect slide or whiteboard changes and export a single PDF album',
  },
  'class-replay': {
    label: 'Class Instant Replay (Video + Audio)',
    shortLabel: 'Replay',
    description: 'Keep the last moments of a class in RAM to review or save in one click',
  },
  'boss-mode': {
    label: 'Safe Share & Panic Mode (F9)',
    shortLabel: 'Safe Mode',
    description: 'Instantly hide special tools, bars, and alerts when sharing your screen or around others',
  },
  sessions: {
    label: 'Sessions & Tab Trash (Ctrl+Shift+T)',
    shortLabel: 'Sessions',
    description: 'Reopen recently closed tabs, restore your previous session, and manage named tab snapshots',
  },
  'always-on-top': {
    label: 'Always-on-Top Mini Floating Window',
    shortLabel: 'Mini Float',
    description: 'Shrink browser into a compact always-on-top floating window that stays visible over every app',
  },
  'time-mirror': {
    label: 'Split-Time Mirror & Before-Erase Strip (Alt+Shift+M)',
    shortLabel: 'Time Mirror',
    description: 'Freeze past moments right before a board clears or slide changes and view them live side-by-side',
  },
};

export function getLocalizedWidgetMeta(
  id: ToolbarWidgetId,
  lang: BrowserLanguage
): ToolbarWidgetMeta | undefined {
  const base = TOOLBAR_WIDGET_CATALOG.find((w) => w.id === id);
  if (!base) return undefined;
  const en = TOOLBAR_WIDGET_EN[id];
  if (!en || lang === 'fa') return base;
  return {
    ...base,
    label: translateExtraLanguagePhrase(lang, base.label, en.label),
    shortLabel: translateExtraLanguagePhrase(lang, base.shortLabel, en.shortLabel),
    description: translateExtraLanguagePhrase(lang, base.description, en.description),
  };
}

export function getLocalizedWidgetCatalog(lang: BrowserLanguage): ToolbarWidgetMeta[] {
  if (lang === 'fa') return TOOLBAR_WIDGET_CATALOG;
  return TOOLBAR_WIDGET_CATALOG.map((item) => {
    const en = TOOLBAR_WIDGET_EN[item.id];
    if (!en) return item;
    return {
      ...item,
      label: translateExtraLanguagePhrase(lang, item.label, en.label),
      shortLabel: translateExtraLanguagePhrase(lang, item.shortLabel, en.shortLabel),
      description: translateExtraLanguagePhrase(lang, item.description, en.description),
    };
  });
}

// ======================== CAMERA & MIC PRESETS ========================
export const CAMERA_POLICY_EN: Record<
  CameraPolicy,
  { label: string; shortLabel: string; description: string }
> = {
  allow: {
    label: 'Normal (Real Video)',
    shortLabel: 'Normal',
    description: 'Send clean, real webcam video with no effects',
  },
  loading: {
    label: 'Loading Mode (Spinner Only)',
    shortLabel: 'Loading',
    description: 'Shows only a spinning loading ring on a dark canvas with zero text',
  },
  'low-quality': {
    label: 'Low Quality (Blurry & Compressed)',
    shortLabel: 'Low Quality',
    description: 'Lower resolution, blur, and reduced frame rate like a weak connection',
  },
  pixelated: {
    label: 'Pixelated (Mosaic)',
    shortLabel: 'Pixelated',
    description: 'Apply live chunky mosaic pixelation to your webcam feed',
  },
  noisy: {
    label: 'Noise & Grain',
    shortLabel: 'Noisy',
    description: 'Add analog sensor grain and scanline interference to your camera feed',
  },
  glitch: {
    label: 'Glitch (Freeze & Drop)',
    shortLabel: 'Glitch',
    description: 'Intermittent frame freezes, slice jumps, and brief loading drops',
  },
  freeze: {
    label: 'Natural Freeze (Last Frame)',
    shortLabel: 'Freeze',
    description: 'Lock your webcam feed on the last natural frame without disconnecting',
  },
  deny: {
    label: 'Block Access (Denied)',
    shortLabel: 'Blocked',
    description: 'Completely block website access to your camera',
  },
};

export const MIC_INTENSITY_EN: Record<MicDegradeIntensity, string> = {
  low: 'Low (Weak phone line)',
  medium: 'Medium (Crackle & quality drop)',
  high: 'High (Heavy stutter & dropouts)',
};

export function getLocalizedCameraPolicyMeta(policy: CameraPolicy, lang: BrowserLanguage) {
  const fa = CAMERA_POLICY_META[policy];
  const en = CAMERA_POLICY_EN[policy];
  if (lang === 'fa') return fa;
  if (lang === 'en') return en;
  return {
    label: translateExtraLanguagePhrase(lang, fa.label, en.label),
    shortLabel: translateExtraLanguagePhrase(lang, fa.shortLabel, en.shortLabel),
    description: translateExtraLanguagePhrase(lang, fa.description, en.description),
  };
}

export function getLocalizedMicPresetLabel(
  intensity: MicDegradeIntensity,
  lang: BrowserLanguage
): string {
  return translateExtraLanguagePhrase(
    lang,
    MIC_DEGRADE_PRESETS[intensity].label,
    MIC_INTENSITY_EN[intensity]
  );
}

// ======================== WALLPAPERS, SPOOF & BOOKMARKS ========================
export const WALLPAPER_NAMES_EN: Record<string, string> = {
  'persian-dawn': 'Persian Dawn',
  'minimal-dunes': 'Calm Dunes',
  'twilight-lake': 'Twilight Lake',
  'pure-canvas': 'Pure Minimal',
};

export function getLocalizedWallpaperName(wp: WallpaperOption, lang: BrowserLanguage): string {
  const en = WALLPAPER_NAMES_EN[wp.id] || wp.name;
  return translateExtraLanguagePhrase(lang, wp.name, en);
}

export function getLocalizedSpoofLabel(profile: SpoofProfile, lang: BrowserLanguage): string {
  const en =
    profile.id === 'native'
      ? 'Default Real Browser (Standard Chrome — Recommended)'
      : profile.label;
  return translateExtraLanguagePhrase(lang, profile.label, en);
}

export const BOOKMARK_TITLES_EN: Record<string, string> = {
  'bm-google': 'Google — Web Search',
  'bm-wikipedia': 'Wikipedia (Persian)',
  'bm-ganjoor': 'Ganjoor — Persian Poetry',
  'bm-aparat': 'Aparat',
};

export function getLocalizedBookmarkTitle(bm: BookmarkItem, lang: BrowserLanguage): string {
  const en = BOOKMARK_TITLES_EN[bm.id] || bm.title;
  return translateExtraLanguagePhrase(lang, bm.title, en);
}

// ======================== HELP GUIDE (7 CATEGORIES + 12 TOPICS) ========================
export const HELP_CATEGORIES_EN: Record<HelpCategory, string> = {
  all: 'All Guides',
  basics: 'Basics & Tabs',
  media: 'Camera & Mic',
  network: 'Network & Data',
  extensions: 'Store & Layout',
  privacy: 'Privacy & Passwords',
  tools: 'Tools & Shortcuts',
};

export const HELP_TOPICS_EN: Record<
  string,
  Omit<BrowserHelpTopic, 'id' | 'category' | 'shortcut'>
> = {
  'getting-started': {
    title: 'Getting Started, Search, Home Page & Khayyam Poetry',
    summary: 'Learn the Sepanj Browser home page, smart address bar, wallpapers, and Khayyam Rubaiyat.',
    categoryLabel: 'Basics & Tabs',
    keywords: ['start', 'home', 'search', 'google', 'wallpaper', 'background', 'khayyam', 'poetry', 'ganjoor'],
    steps: [
      'To open a site or search the web, enter a query or domain (e.g. wikipedia.org) in the center search box or top address bar and press Enter.',
      'Click the "Wallpaper" button in the top corner of the home page to pick a built-in scene or upload your own image from disk.',
      'The Khayyam Rubaiyat card loads fresh poems from Ganjoor automatically and falls back to the offline archive when disconnected. Press "Next Poem" to refresh.',
    ],
    tips: [
      'Press Ctrl + L anytime to focus the address bar immediately.',
      'Opening a new tab or clicking the Home button (if added to your toolbar) always brings you back here.',
    ],
  },
  'tabs-and-split': {
    title: 'Tab Management, Pinning, Sleep Mode & Split View',
    summary: 'Organize vertical tabs in the sidebar, save RAM with Sleep Tab, and view two sites side by side.',
    categoryLabel: 'Basics & Tabs',
    keywords: ['tab', 'sidebar', 'pin', 'sleep', 'ram', 'memory', 'split', 'split view', 'dual'],
    steps: [
      'All open tabs appear neatly in the vertical sidebar. Click "+ New Tab" or press Ctrl + T to open a new tab.',
      'Hover or right-click any tab to pin it, mute its audio, or put it into Sleep mode to free RAM.',
      'Enable "Split View" to display two tabs side by side in the same window (e.g. an article and your notes).',
    ],
    tips: [
      'In Split View, the secondary pane toolbar lets you swap the two panes or close the split view cleanly.',
    ],
  },
  'workspaces-and-tab-groups': {
    title: 'Isolated Workspaces & Color-Coded Tab Groups',
    summary: 'Separate tabs, cookies, and accounts for Personal, University, Work, or ephemeral Guest browsing plus collapsible tab groups.',
    categoryLabel: 'Basics & Tabs',
    keywords: ['workspace', 'profile', 'guest', 'partition', 'tab group', 'collapse', 'color', 'account', 'isolate'],
    steps: [
      'Click the active workspace switcher at the top of the sidebar (Personal, University, Work, Guest, or create your own) to switch isolated environments.',
      'Each workspace in Desktop Mode maintains its own Chromium session partition (separate cookies, logins, and history); Guest workspaces are ephemeral and wiped cleanly on switch or exit.',
      'Inside any workspace, click the folder+ icon above tabs to create a color-coded Tab Group, or use a tab’s menu to assign/move it into a group.',
      'Click any group header to collapse or expand its tabs, rename or recolor the group, open new tabs directly inside it, or close the whole group at once.',
    ],
    tips: [
      'Stay signed in to different Google, LMS, or work accounts simultaneously across Workspaces without logging out.',
    ],
  },
  'pdf-studio-annotator': {
    title: 'Built-in Edge-Grade PDF Viewer & Annotator',
    summary: 'Open local or online PDFs directly with multi-color highlight, freehand ink, RTL/LTR text boxes, sticky comments, search, and native PDF saving.',
    categoryLabel: 'Tools & Shortcuts',
    keywords: ['pdf', 'annotator', 'highlight', 'pen', 'draw', 'text box', 'sticky note', 'edge', 'outline', 'save', 'rtl'],
    steps: [
      'Drop any PDF into the browser, press Ctrl + O, or open an online .pdf link to launch Sepanj PDF Studio automatically.',
      'Pick any tool from the studio toolbar: Select Text, 5-color Highlight (box or text selection), Freehand Pen (4 stroke widths), RTL/LTR Text Box, Sticky Comment Note, and Eraser.',
      'Selecting text anywhere in a PDF pops up a floating Quick Highlight, Copy, and Quick Translate action bar.',
      'Use the collapsible Navigator sidebar for lazy Page Thumbnails, Document Outline (TOC), and a unified Notes & Comments jump list, plus Ctrl + F multi-page search.',
      'Switch paper tone between Original, Sepia, and Night Dark, rotate pages 90°, undo/redo (Ctrl+Z / Ctrl+Y), and Save back to file (Ctrl+S) or export a copy with embedded annotations.',
    ],
    tips: [
      'Your annotations are automatically draft-saved per document URL so you never lose study notes.',
    ],
  },
  'smart-camera-mic': {
    title: 'Smart Camera Controls (Natural Freeze, Loading, Low Quality, Pixelate, Noise) & Mic',
    summary: 'Transform your webcam feed live, lock on the last frame, and adjust mic audio without refreshing.',
    categoryLabel: 'Camera & Mic',
    keywords: ['camera', 'webcam', 'freeze', 'loading', 'spinner', 'noise', 'pixelate', 'low quality', 'glitch', 'mic', 'microphone', 'audio'],
    steps: [
      'Open the Camera menu in the top bar to pick a mode: Normal, Natural Freeze (lock on your current pose without dropping the camera), Loading Spinner, Low Quality, Pixelated, Noisy, Glitch, or Blocked.',
      'Natural Freeze can also be toggled in one click from the magic wand menu inside the address bar.',
      'Next to it, the Microphone menu lets you keep your mic normal, apply synthetic crackle/degradation (Low, Medium, or High), or block it completely.',
      'All changes apply live on sites like online classrooms, Meet, or webcammictest.com and can also be managed under Settings -> Media & Permissions.',
    ],
    tips: [
      'Click the lock icon beside the site address to customize camera, mic, location, and notification permissions for that site alone.',
    ],
  },
  'data-saver': {
    title: 'Data Saver (Bandwidth Optimization)',
    summary: 'Cut bandwidth usage significantly with the Save-Data header, autoplay blocking, and trimming heavy fonts and trackers.',
    categoryLabel: 'Network & Data',
    keywords: ['data saver', 'bandwidth', 'save-data', 'fonts', 'autoplay', 'images', 'network', 'traffic'],
    steps: [
      'Open Settings -> "Data Saver" and toggle bandwidth optimization on.',
      'When enabled, Sepanj sends the standard Save-Data: on header, blocks background trackers and telemetry, and disables hidden prefetching.',
      'You can also toggle three extra options: block audio/video autoplay (manual play still works), block heavy web fonts, and block heavy images on very limited connections.',
      'Estimated bytes saved and slimmed requests are tracked live in the same section.',
    ],
    tips: [
      'Use "Toolbar Layout (Drag & Drop)" to add the Data Saver button directly to the top bar or sidebar.',
    ],
  },
  'sepanj-webstore-extensions': {
    title: 'Sepanj Web Store (32 Study Apps & 3D Games) & Chrome Extensions',
    summary: 'Install and run dozens of offline educational apps, 3D games, puzzle games, Chrome extensions, and extension dev templates.',
    categoryLabel: 'Store & Layout',
    keywords: ['extension', 'web store', 'store', 'study', 'periodic table', '3d', 'game', 'chrome', 'crx', 'unpacked', 'ai', 'code'],
    steps: [
      'Open the store from the "Sepanj Web Store" button on the home page or the Extensions (puzzle) icon in the sidebar dock.',
      'Over 30 offline apps are ready out of the box: full 118-element Periodic Table, Scientific Calculator, Graph Plotter, Equation Solver, Physics Formulas, Chemistry & Biology Labs, Leitner Box, 3D games (Tunnel Runner, Solar System, Starfighter, Polyhedra, Stack Tower), and classics (2048, Tetris, Minesweeper, Sudoku, Snake, and more).',
      'In the "Developer Guide & AI Builder" tab, copy a complete manifest template or ready-made prompt to build your own custom extension.',
      'From the Extensions drawer you can also install Chrome Web Store extensions, .crx packages, or unpacked folders and pin them to the top bar.',
    ],
  },
  'drag-drop-toolbar': {
    title: 'Customize Top Bar & Sidebar with Drag & Drop',
    summary: 'Declutter or add tools like Translator, Scratchpad, Focus Timer, Zoom, Zen Mode, and Copy Link.',
    categoryLabel: 'Store & Layout',
    keywords: ['customize', 'layout', 'toolbar', 'drag', 'drop', 'zoom', 'zen', 'focus', 'clean'],
    steps: [
      'By default, Sepanj keeps the chrome clean: just 4 essential controls in the top bar (Camera, Mic, Screen Record, Theme) and 4 icons in the sidebar dock (Extensions, Bookmarks, Downloads, Settings).',
      'Click the gear icon (Settings) at the bottom of the sidebar; the first tab is "Toolbar Layout (Drag & Drop)".',
      'Drag any tool you need (Translator, Notes, Focus Timer, History, Screenshot, Split View, Zoom, Zen Mode, Password Manager, etc.) into the Top Bar or Sidebar.',
    ],
    tips: [
      'The Settings gear button stays pinned permanently in the sidebar dock so you can always reach settings.',
    ],
  },
  'password-manager': {
    title: 'Auto-Save Passwords & Quick Autofill',
    summary: 'Get prompted to save credentials on sign-in and autofill them quickly on future visits.',
    categoryLabel: 'Privacy & Passwords',
    keywords: ['password', 'login', 'save', 'autofill', 'account', 'credentials', 'vault'],
    steps: [
      'When you enter a username and password on a website, a subtle prompt appears asking if you want to save it.',
      'On desktop, login sessions and cookies persist automatically so you remain signed in across launches.',
      'On return visits, click the key icon inside the address bar to view saved accounts for that site and autofill in one click.',
      'View, add, or remove saved logins anytime in Settings -> "Passwords".',
    ],
  },
  'privacy-and-spoof': {
    title: 'Privacy, Ad Blocking & Identity Spoofing (User-Agent)',
    summary: 'Manage tracker blocking, HTTPS-Only mode, SafeSearch, WebRTC leak protection, and browser identity profiles.',
    categoryLabel: 'Privacy & Passwords',
    keywords: ['privacy', 'adblock', 'tracker', 'https', 'safesearch', 'spoof', 'user-agent', 'webrtc'],
    steps: [
      'Go to Settings -> "Privacy & Security" to control ad & tracker blocking, HTTPS-Only upgrades, WebRTC IP protection, SafeSearch, and custom blocked domains.',
      'Under "Identity Spoofing", switch your User-Agent and platform profile to Windows Chrome, macOS Safari, Linux Firefox, or a custom value applied to headers and pages.',
    ],
  },
  'sidebar-utilities': {
    title: 'Side Utilities: Quick Translator & Arabic Exam Analyzer, Notes, Focus Timer & More',
    summary: 'Translate selected text, run offline Arabic grammar exam analysis, use the Pomodoro timer, manage downloads, and toggle Force Dark.',
    categoryLabel: 'Tools & Shortcuts',
    keywords: ['translator', 'translate', 'arabic', 'exam', 'notes', 'scratchpad', 'timer', 'pomodoro', 'downloads', 'bookmarks', 'history', 'dark', 'screenshot'],
    steps: [
      'Quick Translator & Arabic Exam Mode (Offline, No AI): Select "Arabic (Exam)" to analyze an Arabic word completely offline — showing approximate meaning, verb form (1–14), subject, root, pattern, full conjugation table, attached pronouns, derived nouns, and study tips. (Beta tool: always cross-check with your textbook.)',
      'You can also type or select English or Persian text directly on a web page for quick lookup.',
      'Quick Scratchpad: Everything you type auto-saves locally and persists across restarts.',
      'Focus Timer: Built-in 5, 15, or 25 minute Pomodoro timer for distraction-free study.',
      'Dark Mode & Force Dark: Toggle UI theme with the sun/moon button, and use Force Dark to invert bright web pages at night.',
    ],
  },
  'screen-record-screenshot': {
    title: 'Direct Screen Recording (Video) & Screenshots Without Site Prompts',
    summary: 'Record video and capture PNG snapshots of exactly what the browser renders without triggering getDisplayMedia.',
    categoryLabel: 'Tools & Shortcuts',
    keywords: ['record', 'screen record', 'video', 'screenshot', 'webm', 'png', 'capture', 'permission'],
    steps: [
      'Click the Screen Record button in the top bar to start recording (or drag the Screenshot widget into your toolbar from Settings).',
      'Recording and screenshots capture the rendered browser view (active tab or Split View) directly without asking the site for getDisplayMedia permission.',
      'During recording, a compact top bar shows a live timer, pause/resume, mid-recording snapshot, stop & save (WebM), and cancel buttons.',
    ],
    tips: [
      'Alt + Shift + S saves a PNG screenshot immediately and Alt + Shift + R toggles screen recording.',
    ],
  },
  'page-power-tools': {
    title: 'Smart Tab & Online Class Tools: 400% Volume Boost, Voice EQ, Slide Snapper, Clean Reader & More',
    summary: 'Per-tab power tools available from the magic wand icon in the address bar or as draggable toolbar widgets.',
    categoryLabel: 'Tools & Shortcuts',
    keywords: ['volume', 'boost', 'voice', 'clarity', 'slide', 'whiteboard', 'pdf', 'reader', 'copy', 'right click', 'zapper', 'video speed', 'pip', 'timer', 'assets', 'slow network', 'replay', 'boss mode'],
    steps: [
      'Click the magic wand icon (Smart Page Tools) inside the address bar, or drag individual widgets onto your toolbar from Settings.',
      '400% Volume Boost & Voice Clarity EQ: Amplify quiet lectures up to 4x and apply a speech EQ filter to cut rumble and hiss.',
      'Auto Slide & Whiteboard Snapper: Draw a region around the board or slides to automatically capture sharp snapshots whenever the slide changes and export a combined PDF album.',
      'Clean Reader & PDF Export: Strip ads and clutter from articles, read on comfortable paper/dark themes, and save a clean PDF.',
      'Also includes Natural Webcam Freeze, Unlock Copy & Right-Click, Element Zapper, up to 8x Video Speed + PiP, up to 10x Timer Accelerator, Asset Grabber, per-tab Simulated Slow Network, and Instant Class Replay.',
    ],
    tips: [
      'In Slide Snapper, tune the change sensitivity and polling interval so snapshots only save when a new slide or board note appears.',
    ],
  },
  'sessions-and-floating': {
    title: 'Clean Startup Session Restore, Tab Trash (Ctrl+Shift+T) & Always-on-Top Mini Mode',
    summary: 'Open cleanly on launch with one-click session restore, reopen closed tabs, save named snapshots, and pin a mini floating window.',
    categoryLabel: 'Tabs & Privacy',
    keywords: [
      'session',
      'restore',
      'closed tabs',
      'trash',
      'ctrl+shift+t',
      'floating',
      'always on top',
      'mini mode',
      'snapshot',
      'startup',
    ],
    steps: [
      'Clean Startup with One-Click Restore: Sepanj opens cleanly with a single New Tab instead of automatically reopening old tabs. Whenever you had open tabs in your last run, a Restore Previous Session banner appears on the Home page and in the Sessions drawer.',
      'You can switch between Clean Startup with Restore (default) and Auto-Restore Previous Tabs anytime under Settings -> Performance.',
      'Recently Closed Tab Trash (Ctrl+Shift+T): Closing any visited tab stores it in Tab Trash so Ctrl+Shift+T or the Sessions panel restores it immediately along with its tab group.',
      'Named Session Snapshots: Save your current tabs and groups under a custom name inside the Sessions panel, and open or merge them later in one click.',
      'Always-on-Top Mini Window (Alt+Shift+P): Click the Mini Float icon in the top bar or right-click a tab to dock Sepanj into a compact always-on-top floating window above all other apps.',
    ],
  },
  'keyboard-shortcuts': {
    title: 'Sepanj Browser Keyboard Shortcuts',
    summary: 'Full list of quick keyboard shortcuts for fast navigation and productivity.',
    categoryLabel: 'Tools & Shortcuts',
    keywords: ['shortcut', 'keyboard', 'hotkey', 'ctrl', 'keys'],
    steps: [
      'Ctrl + T : Open a new tab',
      'Ctrl + Shift + T : Reopen the last closed tab (with its tab group)',
      'Ctrl + W : Close the active tab',
      'Ctrl + L : Focus the address bar immediately',
      'Ctrl + F : Find text in page',
      'Ctrl + B : Toggle bookmarks panel',
      'Ctrl + H : Toggle history panel',
      'Alt + Shift + P : Toggle Always-on-Top Mini Floating Window',
      'Ctrl + (+) / (-) / 0 : Zoom in, zoom out, or reset page zoom to 100%',
    ],
  },
};

export function getLocalizedHelpCategories(
  lang: BrowserLanguage
): { id: HelpCategory; label: string }[] {
  if (lang === 'fa') return HELP_CATEGORIES;
  return HELP_CATEGORIES.map((c) => ({
    id: c.id,
    label: translateExtraLanguagePhrase(lang, c.label, HELP_CATEGORIES_EN[c.id] || c.label),
  }));
}

export function getLocalizedHelpTopics(lang: BrowserLanguage): BrowserHelpTopic[] {
  if (lang === 'fa') return BROWSER_HELP_TOPICS;
  return BROWSER_HELP_TOPICS.map((topic) => {
    const en = HELP_TOPICS_EN[topic.id];
    if (!en) return topic;
    if (lang === 'en') return { ...topic, ...en };
    return {
      ...topic,
      categoryLabel: translateExtraLanguagePhrase(lang, topic.categoryLabel, en.categoryLabel),
      title: translateExtraLanguagePhrase(lang, topic.title, en.title),
      summary: translateExtraLanguagePhrase(lang, topic.summary, en.summary),
      steps: topic.steps.map((s, idx) =>
        translateExtraLanguagePhrase(lang, s, en.steps[idx] || s)
      ),
      tips: topic.tips?.map((tip, idx) =>
        translateExtraLanguagePhrase(lang, tip, en.tips?.[idx] || tip)
      ),
      shortcut: topic.shortcut,
      keywords: topic.keywords,
    };
  });
}

export function filterLocalizedHelpTopics(
  query: string,
  category: HelpCategory,
  lang: BrowserLanguage
): BrowserHelpTopic[] {
  const q = query.trim().toLowerCase();
  const localized = getLocalizedHelpTopics(lang);
  return localized.filter((topic, idx) => {
    if (category !== 'all' && topic.category !== category) return false;
    if (!q) return true;
    const raw = BROWSER_HELP_TOPICS[idx];
    const matchesText = (item: BrowserHelpTopic) =>
      item.title.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q) ||
      item.categoryLabel.toLowerCase().includes(q) ||
      item.keywords.some((k) => k.toLowerCase().includes(q)) ||
      item.steps.some((s) => s.toLowerCase().includes(q)) ||
      (item.tips?.some((t) => t.toLowerCase().includes(q)) ?? false);
    return matchesText(topic) || (raw ? matchesText(raw) : false);
  });
}

// ======================== SEPANJ WEB STORE (5 CATEGORIES + 32 APPS) ========================
export const STORE_CATEGORIES_EN: Record<SepanjStoreCategory, string> = {
  all: 'All Apps',
  education: 'Education & Study',
  'games-3d': '3D Games & Worlds',
  'games-2d': 'Puzzles & Classics',
  utility: 'Utilities',
};

export const STORE_APPS_EN: Record<
  string,
  Pick<SepanjStoreApp, 'name' | 'subtitle' | 'description' | 'categoryLabel' | 'author' | 'keywords'>
> = {
  'periodic-table': {
    name: 'Interactive Periodic Table',
    subtitle: 'All 118 chemical elements',
    description:
      'Complete periodic table with atomic number, molar mass, electron configuration, state of matter, color groups, and bilingual search.',
    categoryLabel: 'Chemistry & Science',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['chemistry', 'periodic table', 'element', 'atom', 'science', 'study'],
  },
  'scientific-calc': {
    name: 'Scientific & Engineering Calculator',
    subtitle: 'Trig, logs, powers & roots',
    description:
      'Full engineering calculator supporting degree/radian modes, sin/cos/tan, logarithms, factorials, and calculation history.',
    categoryLabel: 'Math & Physics',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['math', 'calculator', 'scientific', 'trig', 'engineering'],
  },
  'graph-plotter': {
    name: 'Math Function Graph Plotter',
    subtitle: 'Interactive coordinates & zoom',
    description:
      'Plot live math functions like sin(x), x^2, cos(x), and polynomials on an interactive coordinate plane with zoom.',
    categoryLabel: 'Math & Geometry',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['graph', 'plot', 'function', 'math', 'coordinates', 'parabola'],
  },
  'equation-solver': {
    name: 'Quadratic & System Solver',
    subtitle: 'Step-by-step delta & roots',
    description:
      'Solve quadratic equations with discriminant, real or complex roots, vertex, and 2x2 linear systems step by step.',
    categoryLabel: 'Algebra & Math',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['equation', 'quadratic', 'delta', 'algebra', 'system', 'math'],
  },
  'physics-formulas': {
    name: 'Physics Formula Reference & Calc',
    subtitle: 'Motion, force, energy, circuits & gases',
    description:
      'Essential high-school and university physics formulas with live calculators for Newton’s law, Ohm’s law, energy, and kinematics.',
    categoryLabel: 'Physics',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['physics', 'formula', 'newton', 'ohm', 'kinematics', 'electricity'],
  },
  'chemistry-lab': {
    name: 'Molar Mass & pH Chemistry Lab',
    subtitle: 'Formula parser & acidity converter',
    description:
      'Enter formulas like H2SO4 or Ca(OH)2 to compute exact molar mass and mass percent composition, plus a pH/pOH converter.',
    categoryLabel: 'Chemistry',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['chemistry', 'molar mass', 'acid', 'base', 'ph', 'molecule'],
  },
  'unit-converter': {
    name: 'Physics & Engineering Unit Converter',
    subtitle: 'Length, mass, temp, speed, pressure & energy',
    description:
      'Instant scientific and everyday conversions across meters/inches, Celsius/Kelvin, joules/calories, atm/pascals, and data sizes.',
    categoryLabel: 'Science & Engineering',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['unit', 'convert', 'temperature', 'length', 'pressure', 'energy'],
  },
  'leitner-box': {
    name: 'Leitner Box & Smart Flashcards',
    subtitle: '5-stage review with local storage',
    description:
      'Spaced-repetition flashcard system with starter study decks and custom card creation for long-term exam retention.',
    categoryLabel: 'Study & Exams',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['leitner', 'flashcard', 'study', 'exam', 'spaced repetition'],
  },
  'gpa-planner': {
    name: 'GPA Calculator & Study Planner',
    subtitle: 'Weighted average + daily checklist',
    description:
      'Compute weighted term and cumulative GPA across course credits alongside a built-in daily study task checklist.',
    categoryLabel: 'Study Planning',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['gpa', 'grades', 'planner', 'university', 'school', 'credits'],
  },
  'persian-lit': {
    name: 'Persian Literary Devices & Poetry',
    subtitle: 'Device guide + verse quiz',
    description:
      'Quick reference for classic Persian literary devices (simile, metaphor, allusion, double entendre, pun, contrast) with classic couplets and a quiz.',
    categoryLabel: 'Persian Literature',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['literature', 'persian', 'poetry', 'simile', 'metaphor', 'quiz'],
  },
  'biology-lab': {
    name: 'Biology & Genetics Lab',
    subtitle: 'Cell organelles + Punnett square',
    description:
      'Explore key cell organelles (mitochondria, nucleus, chloroplast, ribosome) plus an interactive Punnett square genetics simulator.',
    categoryLabel: 'Biology',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['biology', 'cell', 'genetics', 'punnett', 'mitochondria'],
  },
  'base-logic': {
    name: 'Number Bases & Logic Gates',
    subtitle: 'Binary/Hex + truth tables',
    description:
      'Convert simultaneously between bases 2, 8, 10, and 16 plus an interactive AND, OR, XOR, NAND logic gate lab with truth tables.',
    categoryLabel: 'Computer Science',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['binary', 'hex', 'logic', 'gates', 'base', 'computer'],
  },
  'mental-math': {
    name: 'Mental Math & Times Table Drill',
    subtitle: 'Timed speed arithmetic challenges',
    description:
      'Sharpen mental calculation speed with timed drills from easy to advanced, tracking streaks, scores, and accuracy.',
    categoryLabel: 'Brain & Math',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['mental math', 'multiplication', 'speed', 'practice', 'arithmetic'],
  },
  'english-vocab': {
    name: 'English Vocabulary Quiz & Audio',
    subtitle: 'Essential words + spoken pronunciation',
    description:
      'Practice high-school and academic English vocabulary with four-choice quizzes and instant text-to-speech pronunciation.',
    categoryLabel: 'English Language',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['english', 'vocabulary', 'pronunciation', 'quiz', 'words'],
  },
  '3d-tunnel-runner': {
    name: '3D Tunnel Runner',
    subtitle: 'Fast-paced 3D arcade game',
    description:
      'Race down an endless 3D tunnel, dodge geometric obstacles, and beat your distance high score.',
    categoryLabel: '3D Game',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['3d', 'tunnel', 'runner', 'arcade', 'game', 'speed'],
  },
  '3d-solar-system': {
    name: 'Interactive 3D Solar System',
    subtitle: 'Orbit camera + planet facts',
    description:
      'Explore the Sun and all 8 planets in 3D; drag to rotate the camera, adjust orbital speed, and inspect planet facts.',
    categoryLabel: '3D Astronomy',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['solar system', 'planet', 'astronomy', '3d', 'space', 'study'],
  },
  '3d-starfighter': {
    name: '3D Starfighter & Asteroid Battle',
    subtitle: 'Cockpit shooter with lasers',
    description:
      'Fly through a 3D starfield of incoming asteroids and press Space to blast them before impact.',
    categoryLabel: '3D Space Game',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['space', '3d', 'laser', 'asteroid', 'game', 'shooter'],
  },
  '3d-polyhedra': {
    name: '3D Geometry & Polyhedra Lab',
    subtitle: 'Cube, pyramid, octahedron & torus',
    description:
      'Rotate and inspect Platonic and 3D solids with live vertex, edge, and face counts plus Euler’s formula (V - E + F = 2).',
    categoryLabel: '3D Geometry',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['geometry', 'solid', 'cube', 'polyhedra', '3d', 'euler'],
  },
  '3d-stack-tower': {
    name: '3D Isometric Stack Tower',
    subtitle: 'Precision block-stacking game',
    description:
      'Drop moving 3D slabs cleanly on top of the tower; overhanging edges slice off so accuracy builds the tallest stack.',
    categoryLabel: '3D Game',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['tower', 'stack', '3d', 'isometric', 'focus', 'game'],
  },
  'game-2048': {
    name: '2048 Puzzle',
    subtitle: 'Merge tiles & beat your best score',
    description:
      'The classic 2048 game with keyboard arrow and touch button support; merge matching tiles to reach 2048.',
    categoryLabel: 'Puzzle',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['2048', 'puzzle', 'numbers', 'game'],
  },
  'game-snake': {
    name: 'Classic Snake',
    subtitle: 'Smooth nostalgic arcade action',
    description:
      'Play Snake with selectable speed and wall wrap-around mode using keyboard arrows or touch controls.',
    categoryLabel: 'Classic',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['snake', 'classic', 'arcade', 'game'],
  },
  'game-tetris': {
    name: 'Classic Blocks (Tetris)',
    subtitle: 'Rotate pieces & clear lines',
    description:
      'Smooth Tetris with rotation, hard drop (Space), next-piece preview, and rising level speed.',
    categoryLabel: 'Classic',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['tetris', 'blocks', 'classic', 'game'],
  },
  'game-minesweeper': {
    name: 'Smart Minesweeper',
    subtitle: 'Classic logic game with flag mode',
    description:
      'Full Minesweeper with a guaranteed safe first click, right-click or toggle flagging, and live timer.',
    categoryLabel: 'Logic',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['minesweeper', 'logic', 'puzzle', 'game'],
  },
  'game-tictactoe': {
    name: 'Smart Tic-Tac-Toe (1P & 2P)',
    subtitle: 'Challenge an unbeatable AI',
    description:
      'Play Tic-Tac-Toe in three modes: unbeatable AI, medium AI, or local two-player with scoreboard.',
    categoryLabel: 'Board Game',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['tictactoe', 'board', '2 player', 'ai', 'game'],
  },
  'game-memory': {
    name: 'Memory Match',
    subtitle: 'Train short-term visual recall',
    description:
      'Flip cards and match identical pairs in the fewest moves and shortest time.',
    categoryLabel: 'Memory',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['memory', 'cards', 'match', 'brain', 'game'],
  },
  'game-breakout': {
    name: 'Breakout',
    subtitle: 'Smash colorful brick walls',
    description:
      'Classic brick-breaker arcade game with smooth mouse and keyboard controls, colorful levels, and live scoring.',
    categoryLabel: 'Arcade',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['breakout', 'bricks', 'arcade', 'ball', 'game'],
  },
  'game-sudoku': {
    name: 'Sudoku 9x9',
    subtitle: 'Logic number grid with hints',
    description:
      'Play curated valid Sudoku boards with instant row/column conflict detection and a helpful hint button.',
    categoryLabel: 'Puzzle',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['sudoku', 'puzzle', 'numbers', 'grid', 'logic'],
  },
  'typing-speed': {
    name: 'Typing Speed Test (FA & EN)',
    subtitle: 'Accurate WPM & error tracking',
    description:
      'Practice and measure words per minute (WPM) and accuracy in both Persian and English with live error highlighting.',
    categoryLabel: 'Skill & Fun',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['typing', 'speed', 'wpm', 'persian', 'english', 'practice'],
  },
  'password-gen': {
    name: 'Strong Password Generator',
    subtitle: 'Random passwords + strength meter',
    description:
      'Generate secure random passwords with custom length, letters, digits, and symbols plus strength meter and quick copy.',
    categoryLabel: 'Security',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['password', 'generator', 'security', 'random'],
  },
  'date-converter': {
    name: 'Jalali & Gregorian Date Converter',
    subtitle: 'Two-way conversion + age calculator',
    description:
      'Accurately convert between Persian (Jalali) and Gregorian calendars with today’s date and exact age calculation.',
    categoryLabel: 'Calendar & Time',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['date', 'jalali', 'gregorian', 'calendar', 'converter', 'age'],
  },
  'color-studio': {
    name: 'Color & Contrast Studio',
    subtitle: 'HEX / RGB / HSL + WCAG checker',
    description:
      'Pick colors, convert formats instantly, and check WCAG text contrast ratios for accessible design.',
    categoryLabel: 'Design & Web',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['color', 'design', 'contrast', 'hex', 'rgb', 'wcag'],
  },
  'ambient-sound': {
    name: 'Deep Focus Ambient Sound Mixer',
    subtitle: 'Offline rain, waves & brown noise',
    description:
      'Blend relaxing offline soundscapes (soft rain, focus noise, ocean waves, gentle breeze) for studying and deep work.',
    categoryLabel: 'Focus & Calm',
    author: 'Designed & developed by KeyXerxes',
    keywords: ['ambient', 'sound', 'rain', 'focus', 'study', 'noise'],
  },
};

export function getLocalizedStoreCategories(
  lang: BrowserLanguage
): { id: SepanjStoreCategory; label: string }[] {
  if (lang === 'fa') return SEPANJ_STORE_CATEGORIES;
  return SEPANJ_STORE_CATEGORIES.map((c) => ({
    id: c.id,
    label: translateExtraLanguagePhrase(lang, c.label, STORE_CATEGORIES_EN[c.id] || c.label),
  }));
}

export function getLocalizedStoreApp(
  app: SepanjStoreApp,
  lang: BrowserLanguage
): SepanjStoreApp {
  if (lang === 'fa') return app;
  const en = STORE_APPS_EN[app.id];
  if (!en) return app;
  if (lang === 'en') return { ...app, ...en };
  return {
    ...app,
    name: translateExtraLanguagePhrase(lang, app.name, en.name),
    subtitle: translateExtraLanguagePhrase(lang, app.subtitle, en.subtitle),
    description: translateExtraLanguagePhrase(lang, app.description, en.description),
    categoryLabel: translateExtraLanguagePhrase(lang, app.categoryLabel, en.categoryLabel),
    author: translateExtraLanguagePhrase(lang, app.author, en.author),
    keywords: app.keywords,
  };
}

export function getLocalizedStoreApps(lang: BrowserLanguage): SepanjStoreApp[] {
  if (lang === 'fa') return SEPANJ_STORE_APPS;
  return SEPANJ_STORE_APPS.map((app) => getLocalizedStoreApp(app, lang));
}

export function filterLocalizedStoreApps(
  query: string,
  category: SepanjStoreCategory,
  lang: BrowserLanguage
): SepanjStoreApp[] {
  const q = query.trim().toLowerCase();
  const localized = getLocalizedStoreApps(lang);
  return localized.filter((app, idx) => {
    if (category !== 'all' && app.category !== category) return false;
    if (!q) return true;
    const raw = SEPANJ_STORE_APPS[idx];
    const matches = (item: SepanjStoreApp) =>
      item.name.toLowerCase().includes(q) ||
      item.subtitle.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.categoryLabel.toLowerCase().includes(q) ||
      item.keywords.some((k) => k.toLowerCase().includes(q));
    return matches(app) || (raw ? matches(raw) : false);
  });
}
