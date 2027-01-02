import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  ArrowRight,
  ArrowLeft,
  ArrowLeftRight,
  RotateCw,
  Lock,
  ShieldAlert,
  Star,
  Sun,
  Moon,
  Contrast,
  Columns2,
  Camera,
  Video,
  Loader2,
  Mic,
  Radio,
  Search,
  X,
  Menu,
  ChevronDown,
  KeyRound,
  Puzzle,
  Copy,
  Check,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
  Home,
  Maximize2,
  Minimize2,
  Shield,
  Eraser,
  PanelLeftClose,
  Link2,
  Disc,
  Square,
  Pause,
  Play,
  Wand2,
  Aperture,
  Globe,
  FileText,
  Pin,
  PinOff,
  Printer,
} from 'lucide-react';
import type {
  BrowserPersistedState,
  SidebarUtility,
  DownloadItem,
  PermissionPromptRequest,
  PermissionPromptDecision,
  SitePermissionKind,
  CameraPolicy,
  MicPolicy,
  MicDegradeIntensity,
  PrivacySettings,
  SpoofProfile,
  ExtensionItem,
  SavedPasswordItem,
  PasswordPromptRequest,
  ToolbarLayoutConfig,
  ToolbarWidgetId,
  TabPowerToolsState,
  ExtractedPageAssets,
  ExtractedPageAssetItem,
  NetworkStutterMode,
  CleanArticleData,
  SlideCropRect,
  CapturedSlideItem,
  PdfFooterOptions,
  SlidePdfCompressionOptions,
  AppUpdateState,
  PerformanceSettings,
  BossModeSettings,
  ReplaySegmentItem,
  BrowserLanguage,
  BrowserTab,
  WorkspaceColor,
  WorkspaceIcon,
  TabGroupColor,
  TabGroupItem,
  StartupSessionMode,
  ThemeMode,
} from './types/browser';
import {
  SPOOF_PRESETS,
  DEFAULT_BOOKMARKS,
  DEFAULT_EXTENSIONS,
  createNewTab,
  resolveNavigationInput,
  selectTabWithSplitGuard,
  appendTabHistory,
  parseSepanjSearchUrl,
  isElectronViewUrl,
  isLocalFileUrl,
  isBuiltInPdfTarget,
  extractDisplayTitleFromUrl,
  localPathToFileUrl,
  formatBytes,
} from './utils/browserEngine';
import {
  DEFAULT_WORKSPACE_ID,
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
} from './utils/workspaceEngine';
import {
  DEFAULT_TOOLBAR_LAYOUT,
  sanitizeToolbarLayout,
} from './utils/toolbarWidgets';
import {
  LanguageProvider,
  getBaseFallbackLanguage,
  getDirectionForLanguage,
  getLocaleForLanguage,
  localizePair,
  normalizeBrowserLanguage,
  translateExtraLanguagePhrase,
} from './i18n';
import {
  getLocalizedCameraPolicyMeta,
  getLocalizedMicPresetLabel,
  getLocalizedWidgetMeta,
} from './i18n/dictionaries/catalog';
import { WelcomeSplash } from './components/WelcomeSplash';
import { Sidebar } from './components/Sidebar';
import { UtilityDrawer } from './components/UtilityDrawer';
import { BrowserViewport } from './components/BrowserViewport';
import { PermissionModal } from './components/PermissionModal';
import { SettingsModal, type SettingsTab } from './components/SettingsModal';
import { SitePermissionsPopover } from './components/SitePermissionsPopover';
import { PasswordSavePrompt } from './components/PasswordSavePrompt';
import { UpdateBanner } from './components/UpdateBanner';
import { ExtensionPopupPopover } from './components/ExtensionPopupPopover';
import { getToolbarWidgetIcon } from './components/ToolbarWidgetIcon';
import { SepanjWebStoreModal } from './components/SepanjWebStoreModal';
import { SepanjAppRunnerModal } from './components/SepanjAppRunnerModal';
import { BrowserHelpModal } from './components/BrowserHelpModal';
import { PagePowerToolsPopover } from './components/PagePowerToolsPopover';
import { AssetGrabberModal } from './components/AssetGrabberModal';
import { CleanReaderModal } from './components/CleanReaderModal';
import { SlideSnapperModal } from './components/SlideSnapperModal';
import { ClassReplayModal } from './components/ClassReplayModal';
import { TimeMirrorPane } from './components/TimeMirrorPane';
import { BeforeEraseStrip } from './components/BeforeEraseStrip';
import { PrintPreviewModal } from './components/PrintPreviewModal';
import { ScreenRecordPickerModal } from './components/ScreenRecordPickerModal';
import { AnnouncementBanner, AnnouncementOverlays } from './components/AnnouncementCenter';
import {
  ANNOUNCEMENTS_STORAGE_KEY,
  EMPTY_ANNOUNCEMENT_FEED,
  filterActiveAnnouncements,
  parseAnnouncementDismissMap,
  recordAnnouncementDismiss,
  recordAnnouncementSnooze,
  type AnnouncementAction,
  type AnnouncementDismissMap,
  type AnnouncementFeed,
  type AnnouncementItem,
  type AnnouncementStatePayload,
} from './utils/announcementEngine';
import type { PrintPreviewPayload } from './utils/printEngine';
import {
  createExtensionFromStoreApp,
  type SepanjStoreApp,
} from './utils/sepanjStoreCatalog';
import {
  captureViewportScreenshotDataUrl,
  captureViewportToCanvas,
  startDesktopRecording,
  startViewportRecording,
  type CaptureBridge,
  type DesktopCaptureKind,
  type DesktopCaptureSource,
  type ElectronViewportFrame,
  type RecordingMode,
  type RecordingStatus,
  type ViewportRecorderController,
} from './utils/screenCapture';
import {
  extractCleanArticleFromDocument,
  printCleanArticleInBrowser,
  printSlidesInBrowser,
} from './utils/cleanReader';
import {
  DEFAULT_SLIDE_PDF_COMPRESSION,
  cropCanvasAndComputeDiff,
  encodeCanvasEfficiently,
  extractLumaSignatureFromCanvas,
  optimizeSlidesForPdf,
} from './utils/slideSnapper';
import {
  SENSITIVITY_THRESHOLDS,
  appendManualMirrorFrame,
  buildCompactThumbnailDataUrl,
  clearUnpinnedBeforeEraseFrames,
  createInitialBeforeEraseState,
  processBeforeEraseFrame,
  removeBeforeEraseFrame,
  togglePinBeforeEraseFrame,
  type BeforeEraseEngineState,
  type BeforeEraseSensitivity,
  type BeforeEraseSnapshot,
  type MirrorSplitLayout,
  type PendingStableFrame,
} from './utils/timeMirrorEngine';
import {
  DEFAULT_BOSS_MODE_SETTINGS,
  DEFAULT_PERFORMANCE_SETTINGS,
  isWidgetVisibleInBossMode,
  sanitizeBossModeSettings,
  sanitizePerformanceSettings,
  shouldAutoSleepTab,
} from './utils/performanceControl';
import {
  startClassReplayBuffer,
  sumReplayDurationMs,
  type ClassReplayController,
} from './utils/classReplayBuffer';
import {
  prepareStartupSessionState,
  pushClosedTab,
  pushClosedTabsBatch,
  reopenClosedTabInState,
  restorePreviousSessionInState,
  dismissPreviousSessionInState,
  createSavedSessionInState,
  restoreSavedSessionInState,
  deleteSavedSessionInState,
  sanitizeStartupMode,
} from './utils/sessionEngine';
import {
  WHATS_NEW_URL,
  buildWhatsNewUrl,
  compareReleaseSemver,
  normalizeReleaseVersion,
} from './utils/releaseNotes';

interface ElectronTabUpdatePayload {
  tabId: string;
  url?: string;
  title?: string;
  loading?: boolean;
  canGoBack?: boolean;
  canGoForward?: boolean;
}

interface ElectronBridgeApi {
  isElectron?: boolean;
  platform?: string;
  ensureTab?: (tabId: string, url: string, partition?: string) => Promise<unknown>;
  closeTab?: (tabId: string) => Promise<unknown>;
  selectTab?: (tabId: string) => Promise<unknown>;
  navigateTab?: (tabId: string, url: string, partition?: string) => Promise<unknown>;
  reloadTab?: (tabId: string) => Promise<unknown>;
  goBack?: (tabId: string) => Promise<{ ok?: boolean }>;
  goForward?: (tabId: string) => Promise<{ ok?: boolean }>;
  setTabMuted?: (tabId: string, muted: boolean) => Promise<unknown>;
  sleepTab?: (tabId: string) => Promise<unknown>;
  wakeTab?: (tabId: string) => Promise<unknown>;
  openLocalFileDialog?: () => Promise<{ ok?: boolean; canceled?: boolean; fileUrls?: string[] }>;
  getPathForFile?: (file: File) => string;
  setSplitView?: (primaryId: string, secondaryId: string | null, ratio?: number) => Promise<unknown>;
  updateContentBounds?: (bounds: { x: number; y: number; width: number; height: number }) => Promise<unknown>;
  setOverlayActive?: (active: boolean) => Promise<unknown>;
  onTabUpdated?: (cb: (payload: ElectronTabUpdatePayload) => void) => () => void;
  onExternalOpen?: (cb: (url: string) => void) => () => void;
  onTextSelected?: (cb: (text: string) => void) => () => void;
  findInPage?: (tabId: string, text: string, options?: Record<string, unknown>) => Promise<unknown>;
  stopFindInPage?: (tabId: string) => Promise<unknown>;
  setZoomFactor?: (tabId: string, factor: number) => Promise<unknown>;
  updatePrivacyConfig?: (cfg: PrivacySettings) => Promise<unknown>;
  onDataSaved?: (cb: (payload: { savedKb?: number; rule?: string }) => void) => () => void;
  updateSpoofProfile?: (profile: SpoofProfile) => Promise<unknown>;
  setForceDark?: (enabled: boolean) => Promise<unknown>;
  updateMediaConfig?: (cfg: {
    cameraMode: CameraPolicy;
    micMode: MicPolicy;
    micIntensity: MicDegradeIntensity;
  }) => Promise<unknown>;
  updateSitePermission?: (origin: string, permission: string, value: string) => Promise<unknown>;
  resetSitePermissions?: (origin: string) => Promise<unknown>;
  respondPermission?: (
    requestId: string,
    decision: {
      allowed: boolean;
      cameraMode?: CameraPolicy;
      micMode?: MicPolicy;
      micIntensity?: MicDegradeIntensity;
      remember?: boolean;
    }
  ) => Promise<unknown>;
  onPermissionRequest?: (
    cb: (payload: {
      requestId: string;
      origin: string;
      permission?: string;
      mediaTypes?: ('video' | 'audio')[];
    }) => void
  ) => () => void;
  captureScreenshot?: (tabId?: string) => Promise<string | null>;
  captureViewportFrame?: (options: {
    tabId?: string;
    format?: 'png' | 'jpeg';
    maxWidth?: number;
    fullWindow?: boolean;
    preferTabWebContents?: boolean;
  }) => Promise<ElectronViewportFrame | null>;
  getDesktopSources?: (options?: {
    types?: DesktopCaptureKind[];
    thumbnailWidth?: number;
    thumbnailHeight?: number;
    fetchWindowIcons?: boolean;
  }) => Promise<DesktopCaptureSource[]>;
  captureDesktopFrame?: (options: {
    sourceId: string;
    format?: 'png' | 'jpeg';
    maxWidth?: number;
  }) => Promise<ElectronViewportFrame | null>;
  minimizeWindow?: () => Promise<boolean>;
  clearBrowsingData?: (
    opts?: { cache?: boolean; cookies?: boolean },
    partition?: string
  ) => Promise<unknown>;
  clearWorkspacePartition?: (partition: string) => Promise<{ ok?: boolean }>;

  // Per-Tab Power Tools & Reader / Slide Export
  updateTabTools?: (tabId: string, patch: Partial<TabPowerToolsState>) => Promise<unknown>;
  forceTabPip?: (tabId: string) => Promise<{ ok?: boolean; error?: string }>;
  extractTabAssets?: (tabId: string) => Promise<{
    ok?: boolean;
    assets?: ExtractedPageAssets;
    error?: string;
  }>;
  extractTabArticle?: (tabId: string) => Promise<{
    ok?: boolean;
    article?: CleanArticleData | null;
    error?: string;
  }>;
  exportCleanPdf?: (payload: {
    kind: 'article' | 'slides';
    title: string;
    article?: CleanArticleData;
    slides?: CapturedSlideItem[];
    footerOptions?: PdfFooterOptions;
    lang?: BrowserLanguage;
  }) => Promise<{
    ok?: boolean;
    canceled?: boolean;
    filePath?: string;
    fileSizeBytes?: number;
    error?: string;
  }>;
  setLanguage?: (lang: BrowserLanguage) => Promise<unknown>;
  setWindowTheme?: (theme: ThemeMode) => Promise<unknown>;
  downloadAssetUrl?: (url: string) => Promise<{ ok?: boolean }>;
  onZapperExited?: (cb: (payload: { tabId?: string }) => void) => () => void;

  // Real Electron Downloads
  pauseDownload?: (id: string) => Promise<unknown>;
  resumeDownload?: (id: string) => Promise<unknown>;
  cancelDownload?: (id: string) => Promise<unknown>;
  onDownloadUpdated?: (
    cb: (payload: {
      id: string;
      filename: string;
      url: string;
      totalBytes: number;
      receivedBytes: number;
      state: string;
      paused?: boolean;
    }) => void
  ) => () => void;

  // Password Manager
  listPasswords?: () => Promise<{
    items: SavedPasswordItem[];
    neverSaveOrigins: string[];
  }>;
  savePassword?: (payload: {
    origin: string;
    username: string;
    password: string;
  }) => Promise<{ ok?: boolean; items?: SavedPasswordItem[]; neverSaveOrigins?: string[] }>;
  deletePassword?: (id: string) => Promise<{
    ok?: boolean;
    items?: SavedPasswordItem[];
    neverSaveOrigins?: string[];
  }>;
  neverSavePassword?: (origin: string) => Promise<{
    ok?: boolean;
    items?: SavedPasswordItem[];
    neverSaveOrigins?: string[];
  }>;
  removeNeverSavePassword?: (origin: string) => Promise<{
    ok?: boolean;
    items?: SavedPasswordItem[];
    neverSaveOrigins?: string[];
  }>;
  autofillActiveTab?: (tabId: string, username: string, password: string) => Promise<{ ok?: boolean }>;
  onPasswordSavePrompt?: (cb: (payload: PasswordPromptRequest) => void) => () => void;

  // Chrome Extensions & Popups
  installExtensionFromWebStore?: (
    extensionIdOrUrl: string
  ) => Promise<{ ok?: boolean; error?: string; extension?: ExtensionItem }>;
  installExtensionFromCrxDialog?: () => Promise<{
    ok?: boolean;
    canceled?: boolean;
    error?: string;
    extension?: ExtensionItem;
  }>;
  loadUnpackedExtension?: () => Promise<{
    ok?: boolean;
    canceled?: boolean;
    error?: string;
    extension?: ExtensionItem;
  }>;
  removeExtension?: (id: string) => Promise<{ ok?: boolean }>;
  toggleExtension?: (id: string, enabled: boolean) => Promise<{ ok?: boolean; error?: string }>;
  openExtensionPopup?: (id: string) => Promise<{ ok?: boolean; error?: string }>;
  openExtensionOptions?: (id: string) => Promise<{ ok?: boolean; error?: string }>;
  listExtensions?: () => Promise<ExtensionItem[]>;
  onExtensionsUpdated?: (cb: (list: ExtensionItem[]) => void) => () => void;

  // Auto-Updater (GitHub Releases)
  getUpdateState?: () => Promise<AppUpdateState>;
  checkForUpdates?: () => Promise<AppUpdateState>;
  downloadUpdate?: () => Promise<{ ok?: boolean; error?: string; url?: string }>;
  installUpdate?: () => Promise<{ ok?: boolean; error?: string }>;
  openReleaseUrl?: (url?: string) => Promise<{ ok?: boolean; url?: string }>;
  onUpdateStatus?: (cb: (state: AppUpdateState) => void) => () => void;

  // Remote Global Announcements (GitHub Raw, paused in National Mode)
  getAnnouncementsState?: () => Promise<AnnouncementStatePayload>;
  refreshAnnouncements?: (force?: boolean) => Promise<AnnouncementStatePayload>;
  openAnnouncementUrl?: (url: string) => Promise<{ ok?: boolean; url?: string; error?: string }>;
  onAnnouncementsUpdated?: (cb: (state: AnnouncementStatePayload) => void) => () => void;

  // Rolling Class Replay Audio Stream, Boss Key & RAM/CPU Controls
  onReplayAudioChunk?: (
    cb: (payload: { tabId: string; b64: string; sampleRate: number }) => void
  ) => () => void;
  onBossModeShortcut?: (cb: () => void) => () => void;
  reclaimMemory?: () => Promise<{ ok?: boolean }>;
  getHardwareAcceleration?: () => Promise<{ enabled?: boolean }>;
  setHardwareAcceleration?: (
    enabled: boolean
  ) => Promise<{ ok?: boolean; enabled?: boolean }>;

  // Always-on-Top Mini Floating Window & Session Shortcuts
  setMiniFloatingMode?: (opts?: { active?: boolean; alwaysOnTop?: boolean }) => Promise<{
    ok?: boolean;
    active?: boolean;
    alwaysOnTop?: boolean;
  }>;
  setAlwaysOnTop?: (pinned: boolean) => Promise<{ ok?: boolean; alwaysOnTop?: boolean }>;
  getMiniWindowState?: () => Promise<{ active?: boolean; alwaysOnTop?: boolean }>;
  onMiniWindowStateChanged?: (
    cb: (payload: { active?: boolean; alwaysOnTop?: boolean }) => void
  ) => () => void;
  onReopenClosedShortcut?: (cb: () => void) => () => void;
  onToggleMiniShortcut?: (cb: () => void) => () => void;
  onPrintPreviewShortcut?: (cb: () => void) => () => void;
}

function getElectronBridge(): ElectronBridgeApi | undefined {
  return (window as unknown as { sepanjAPI?: ElectronBridgeApi }).sepanjAPI;
}

function isWebHttpUrl(url: string): boolean {
  return isElectronViewUrl(url);
}

function mapElectronPermissionToKind(
  permission?: string,
  mediaTypes?: ('video' | 'audio')[]
): SitePermissionKind {
  if (!permission || permission === 'media') {
    const hasVideo = Array.isArray(mediaTypes) && mediaTypes.includes('video');
    const hasAudio = Array.isArray(mediaTypes) && mediaTypes.includes('audio');
    if (hasVideo && hasAudio) return 'media';
    if (hasVideo) return 'camera';
    if (hasAudio) return 'microphone';
    return 'media';
  }
  if (permission === 'geolocation') return 'geolocation';
  if (permission === 'notifications') return 'notifications';
  if (permission === 'clipboard-read') return 'clipboard-read';
  if (permission === 'clipboard-sanitized-write') return 'clipboard-write';
  if (permission === 'display-capture') return 'display-capture';
  if (permission === 'midi' || permission === 'midiSysex') return 'midi';
  if (permission === 'pointerLock') return 'pointerLock';
  if (permission === 'openExternal') return 'openExternal';
  if (permission === 'fullscreen') return 'fullscreen';
  return 'other';
}

function getSiteOriginKey(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.origin && parsed.origin !== 'null') return parsed.origin;
  } catch {
    // ignore
  }
  return rawUrl || 'sepanj://local';
}

const STORAGE_KEY = 'sepanj_browser_session_v2';

const DEFAULT_TAB_TOOLS: TabPowerToolsState = {
  unlockCopy: false,
  zapperActive: false,
  videoSpeed: 1,
  timerSpeed: 1,
  networkStutter: 'off',
  volumeBoost: 100,
  voiceClarity: false,
  audioTap: false,
};

const NETWORK_STUTTER_LABELS: Record<NetworkStutterMode, string> = {
  off: 'عادی',
  'slow-2g': 'کند (2G)',
  unstable: 'قطع‌ووصلی',
  offline: 'آفلاین ساختگی',
};

const NETWORK_STUTTER_LABELS_EN: Record<NetworkStutterMode, string> = {
  off: 'Normal',
  'slow-2g': 'Slow (2G)',
  unstable: 'Unstable',
  offline: 'Simulated Offline',
};

const MIC_INTENSITY_LABELS: Record<MicDegradeIntensity, string> = {
  low: 'کم',
  medium: 'متوسط',
  high: 'زیاد',
};

function nextMicIntensity(current: MicDegradeIntensity): MicDegradeIntensity {
  if (current === 'low') return 'medium';
  if (current === 'medium') return 'high';
  return 'low';
}

const LAST_SEEN_VERSION_KEY = 'sepanj_last_seen_version_v1';

function buildInitialState(): BrowserPersistedState {
  let savedLang: BrowserLanguage = 'fa';
  let savedAdditionalLanguages = false;
  try {
    const rawCheck = localStorage.getItem(STORAGE_KEY);
    if (rawCheck) {
      const parsedCheck = JSON.parse(rawCheck) as Partial<BrowserPersistedState>;
      savedAdditionalLanguages = parsedCheck.additionalLanguagesEnabled === true;
      savedLang = normalizeBrowserLanguage(parsedCheck.language, savedAdditionalLanguages);
    }
  } catch {
    // ignore storage read error
  }
  const defaultTab = createNewTab(
    'sepanj://newtab',
    localizePair('تب جدید', 'New Tab', savedLang),
    false
  );

  // Clean everyday browser defaults with zero demo tabs or fake stub extensions
  const fallback: BrowserPersistedState = {
    language: savedLang,
    additionalLanguagesEnabled: savedAdditionalLanguages,
    theme: 'light',
    forceDark: false,
    wallpaperId: 'persian-dawn',
    customWallpaperUrl: '',
    sidebarCollapsed: false,
    tabs: [defaultTab],
    activeTabId: defaultTab.id,
    splitTabId: null,
    bookmarks: DEFAULT_BOOKMARKS,
    history: [],
    scratchpad: '',
    privacy: {
      httpsOnly: false,
      adAndTrackerBlocking: false,
      webrtcIpProtection: false,
      safeSearch: false,
      clearDataOnExit: false,
      customBlockedDomains: [],
      dataSaverEnabled: false,
      dataSaverBlockImages: false,
      dataSaverBlockWebFonts: true,
      dataSaverBlockMediaAutoplay: true,
      nationalInternetMode: false,
      nationalSearchEngine: 'zarebin',
    },
    performance: { ...DEFAULT_PERFORMANCE_SETTINGS },
    bossMode: { ...DEFAULT_BOSS_MODE_SETTINGS },
    spoofProfile: SPOOF_PRESETS[0],
    cameraPolicy: 'allow',
    micPolicy: 'allow',
    micIntensity: 'medium',
    sitePermissions: {},
    extensions: DEFAULT_EXTENSIONS,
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

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return prepareStartupSessionState(hydrateWorkspaceFields(fallback, savedLang), savedLang);
    const parsed = JSON.parse(raw) as Partial<BrowserPersistedState>;
    if (!parsed.tabs || parsed.tabs.length === 0) {
      return prepareStartupSessionState(hydrateWorkspaceFields(fallback, savedLang), savedLang);
    }

    // Purge any legacy VeePN extension entry from persisted localStorage
    const cleanedExtensions = Array.isArray(parsed.extensions)
      ? parsed.extensions.filter(
          (e) => e.id !== 'majdfhpaihoncoakbjgbdhglocklcgno' && !/veepn/i.test(e.name || '')
        )
      : DEFAULT_EXTENSIONS;

    let hydratedLayout = sanitizeToolbarLayout(parsed.toolbarLayout);
    try {
      const migrationKey = 'sepanj-screen-record-migrated-v1';
      if (!localStorage.getItem(migrationKey)) {
        localStorage.setItem(migrationKey, '1');
        const alreadyPlaced =
          hydratedLayout.topBar.includes('screen-record') ||
          hydratedLayout.sidebar.includes('screen-record');
        if (!alreadyPlaced) {
          const nextTop = [...hydratedLayout.topBar];
          const themeIdx = nextTop.indexOf('theme');
          if (themeIdx >= 0) nextTop.splice(themeIdx, 0, 'screen-record');
          else nextTop.push('screen-record');
          hydratedLayout = { ...hydratedLayout, topBar: nextTop };
        }
      }
    } catch {
      // Ignore storage migration errors
    }

    try {
      const v140Key = 'sepanj-v140-widgets-migrated';
      if (!localStorage.getItem(v140Key)) {
        localStorage.setItem(v140Key, '1');
        if (
          !hydratedLayout.topBar.includes('always-on-top') &&
          !hydratedLayout.sidebar.includes('always-on-top') &&
          hydratedLayout.topBar.length < 6
        ) {
          const nextTop = [...hydratedLayout.topBar];
          const themeIdx = nextTop.indexOf('theme');
          if (themeIdx >= 0) nextTop.splice(themeIdx, 0, 'always-on-top');
          else nextTop.push('always-on-top');
          hydratedLayout = { ...hydratedLayout, topBar: nextTop };
        }
        if (
          !hydratedLayout.topBar.includes('sessions') &&
          !hydratedLayout.sidebar.includes('sessions')
        ) {
          hydratedLayout = {
            ...hydratedLayout,
            sidebar: ['sessions', ...hydratedLayout.sidebar],
          };
        }
      }
    } catch {
      // Ignore storage migration errors
    }

    const hydratedAdditionalLanguages = parsed.additionalLanguagesEnabled === true;
    const hydratedLang: BrowserLanguage = normalizeBrowserLanguage(
      parsed.language,
      hydratedAdditionalLanguages
    );
    const hydrated = hydrateWorkspaceFields(
      {
        ...fallback,
        ...parsed,
        language: hydratedLang,
        additionalLanguagesEnabled: hydratedAdditionalLanguages,
        privacy: { ...fallback.privacy, ...(parsed.privacy || {}) },
        performance: sanitizePerformanceSettings(parsed.performance),
        bossMode: sanitizeBossModeSettings(parsed.bossMode),
        sitePermissions: { ...(parsed.sitePermissions || {}) },
        toolbarLayout: hydratedLayout,
        savedPasswords: Array.isArray(parsed.savedPasswords) ? parsed.savedPasswords : [],
        neverSavePasswordOrigins: Array.isArray(parsed.neverSavePasswordOrigins)
          ? parsed.neverSavePasswordOrigins
          : [],
        extensions: cleanedExtensions,
      },
      hydratedLang
    );
    return prepareStartupSessionState(hydrated, hydratedLang);
  } catch {
    return prepareStartupSessionState(hydrateWorkspaceFields(fallback, savedLang), savedLang);
  }
}

export default function App() {
  const [state, setState] = useState<BrowserPersistedState>(buildInitialState);
  const additionalLanguagesEnabled = state.additionalLanguagesEnabled === true;
  const language: BrowserLanguage = normalizeBrowserLanguage(
    state.language,
    additionalLanguagesEnabled
  );
  const isEn = getBaseFallbackLanguage(language) === 'en';
  const dir: 'rtl' | 'ltr' = getDirectionForLanguage(language);
  const locale: string = getLocaleForLanguage(language);
  const tr = useCallback(
    (fa: string, en: string) => translateExtraLanguagePhrase(language, fa, en),
    [language]
  );
  const languageRef = useRef<BrowserLanguage>(language);
  languageRef.current = language;
  const [showWelcome, setShowWelcome] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') !== '1';
  });
  const [activeUtility, setActiveUtility] = useState<SidebarUtility>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<SettingsTab>('toolbar');
  const [omniboxValue, setOmniboxValue] = useState('');
  const [findBarOpen, setFindBarOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [translateInput, setTranslateInput] = useState('');
  const [translateTrigger, setTranslateTrigger] = useState(0);
  const [reloadCounters, setReloadCounters] = useState<Record<string, number>>({});
  const [localBlobFiles, setLocalBlobFiles] = useState<Record<string, { name: string; mime: string }>>({});
  const [nativePdfFallbackTabs, setNativePdfFallbackTabs] = useState<Record<string, boolean>>({});
  const filePickerInputRef = useRef<HTMLInputElement | null>(null);
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [screenshotBanner, setScreenshotBanner] = useState<string | null>(null);
  const [permissionRequest, setPermissionRequest] = useState<PermissionPromptRequest | null>(null);
  const [siteInfoOpen, setSiteInfoOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sidebarOverlayOpen, setSidebarOverlayOpen] = useState(false);
  const [cameraMenuOpen, setCameraMenuOpen] = useState(false);
  const [passwordPrompt, setPasswordPrompt] = useState<PasswordPromptRequest | null>(null);
  const [updateState, setUpdateState] = useState<AppUpdateState>({
    status: 'idle',
    currentVersion: '1.4.0',
    latestVersion: null,
    releaseNotes: '',
    isPortable: false,
    downloadUrl: 'https://github.com/keyxerxes/sepanj-browser/releases/latest',
    percent: 0,
    bytesPerSecond: 0,
    transferred: 0,
    total: 0,
    errorMessage: '',
    manual: false,
    checkedAt: null,
    isPackaged: false,
  });
  const [updateBannerDismissed, setUpdateBannerDismissed] = useState(false);
  const [announcementFeed, setAnnouncementFeed] = useState<AnnouncementFeed>(EMPTY_ANNOUNCEMENT_FEED);
  const [announcementDismissMap, setAnnouncementDismissMap] = useState<AnnouncementDismissMap>(() => {
    try {
      return parseAnnouncementDismissMap(localStorage.getItem(ANNOUNCEMENTS_STORAGE_KEY));
    } catch {
      return {};
    }
  });
  const [passwordPopoverOpen, setPasswordPopoverOpen] = useState(false);
  const [copiedCredId, setCopiedCredId] = useState<string | null>(null);
  const [activeExtensionPopup, setActiveExtensionPopup] = useState<ExtensionItem | null>(null);
  const [extensionPopupError, setExtensionPopupError] = useState('');
  const [dataSavedStats, setDataSavedStats] = useState<{ requests: number; kb: number }>({
    requests: 0,
    kb: 0,
  });
  const [copiedPageUrl, setCopiedPageUrl] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [sepanjStoreOpen, setSepanjStoreOpen] = useState(false);
  const [sepanjStoreTab, setSepanjStoreTab] = useState<'store' | 'dev-guide'>('store');
  const [activeStoreAppId, setActiveStoreAppId] = useState<string | null>(null);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [recordingStatus, setRecordingStatus] = useState<'idle' | RecordingStatus>('idle');
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordingTarget, setRecordingTarget] = useState<{ mode: RecordingMode; label: string }>({
    mode: 'viewport',
    label: '',
  });
  const [screenRecordPickerOpen, setScreenRecordPickerOpen] = useState(false);
  const [desktopSources, setDesktopSources] = useState<DesktopCaptureSource[]>([]);
  const [desktopSourcesLoading, setDesktopSourcesLoading] = useState(false);
  const [recordIncludeSystemAudio, setRecordIncludeSystemAudio] = useState(false);
  const [recordMinimizeOnStart, setRecordMinimizeOnStart] = useState(false);
  const [tabToolsById, setTabToolsById] = useState<Record<string, TabPowerToolsState>>({});
  const [powerToolsOpen, setPowerToolsOpen] = useState(false);
  const [assetGrabberOpen, setAssetGrabberOpen] = useState(false);
  const [assetGrabberLoading, setAssetGrabberLoading] = useState(false);
  const [extractedAssets, setExtractedAssets] = useState<ExtractedPageAssets | null>(null);
  const [readerOpen, setReaderOpen] = useState(false);
  const [readerLoading, setReaderLoading] = useState(false);
  const [readerArticle, setReaderArticle] = useState<CleanArticleData | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [slideSnapperOpen, setSlideSnapperOpen] = useState(false);
  const [slideSnapperStatus, setSlideSnapperStatus] = useState<'idle' | 'watching' | 'paused'>('idle');
  const [slideSnapperTabId, setSlideSnapperTabId] = useState<string | null>(null);
  const [slideSnapperCrop, setSlideSnapperCrop] = useState<SlideCropRect | null>(null);
  const [slideSnapperIntervalMs, setSlideSnapperIntervalMs] = useState(2500);
  const [slideSnapperThreshold, setSlideSnapperThreshold] = useState(3.5);
  const [slideSnapperPreviewUrl, setSlideSnapperPreviewUrl] = useState<string | null>(null);
  const [slideSnapperPreviewLoading, setSlideSnapperPreviewLoading] = useState(false);
  const [snappedSlides, setSnappedSlides] = useState<CapturedSlideItem[]>([]);
  const [slidePdfProgress, setSlidePdfProgress] = useState<{ done: number; total: number } | null>(null);
  const [slidePdfCompression, setSlidePdfCompression] = useState<SlidePdfCompressionOptions>(() => {
    try {
      const raw = localStorage.getItem('sepanj_slide_pdf_compression_v1');
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SlidePdfCompressionOptions>;
        const mode =
          parsed.mode === 'compact' || parsed.mode === 'original' || parsed.mode === 'auto'
            ? parsed.mode
            : 'auto';
        return {
          mode,
          dedupeSimilar: typeof parsed.dedupeSimilar === 'boolean' ? parsed.dedupeSimilar : mode !== 'original',
        };
      }
    } catch {}
    return DEFAULT_SLIDE_PDF_COMPRESSION;
  });
  const [bossModeActive, setBossModeActive] = useState(false);
  const [miniModeActive, setMiniModeActive] = useState(false);
  const [alwaysOnTop, setAlwaysOnTop] = useState(false);
  const [timeMirrorOpen, setTimeMirrorOpen] = useState(false);
  const [beforeEraseOpen, setBeforeEraseOpen] = useState(false);
  const [beforeEraseWatching, setBeforeEraseWatching] = useState(false);
  const [beforeEraseSensitivity, setBeforeEraseSensitivity] =
    useState<BeforeEraseSensitivity>('medium');
  const [beforeEraseState, setBeforeEraseState] = useState<BeforeEraseEngineState>(() =>
    createInitialBeforeEraseState()
  );
  const [selectedMirrorFrameId, setSelectedMirrorFrameId] = useState<string | null>(null);
  const [mirrorLayout, setMirrorLayout] = useState<MirrorSplitLayout>('side');
  const [mirrorCapturing, setMirrorCapturing] = useState(false);
  const [beforeEraseTabId, setBeforeEraseTabId] = useState<string | null>(null);
  const [replayModalOpen, setReplayModalOpen] = useState(false);
  const [printPreviewOpen, setPrintPreviewOpen] = useState(false);
  const [printPreviewSource, setPrintPreviewSource] = useState<PrintPreviewPayload | null>(null);
  const [replayTabId, setReplayTabId] = useState<string | null>(null);
  const [replaySegments, setReplaySegments] = useState<ReplaySegmentItem[]>([]);
  const [replayHasLiveAudio, setReplayHasLiveAudio] = useState(false);
  const [pdfFooterOptions, setPdfFooterOptions] = useState<PdfFooterOptions>(() => {
    try {
      const raw = localStorage.getItem('sepanj_pdf_footer_options_v1');
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PdfFooterOptions>;
        return {
          includeBrowserCredit: parsed.includeBrowserCredit !== false,
          customWatermark: typeof parsed.customWatermark === 'string' ? parsed.customWatermark : '',
        };
      }
    } catch {}
    return { includeBrowserCredit: true, customWatermark: '' };
  });

  useEffect(() => {
    try {
      localStorage.setItem('sepanj_pdf_footer_options_v1', JSON.stringify(pdfFooterOptions));
    } catch {}
  }, [pdfFooterOptions]);

  useEffect(() => {
    try {
      localStorage.setItem('sepanj_slide_pdf_compression_v1', JSON.stringify(slidePdfCompression));
    } catch {}
  }, [slidePdfCompression]);

  const addressInputRef = useRef<HTMLInputElement | null>(null);
  const viewportMainRef = useRef<HTMLElement | null>(null);
  const cameraMenuRef = useRef<HTMLDivElement | null>(null);
  const passwordPopoverRef = useRef<HTMLDivElement | null>(null);
  const recorderRef = useRef<ViewportRecorderController | null>(null);
  const replayControllerRef = useRef<ClassReplayController | null>(null);
  const replayTabIdRef = useRef<string | null>(null);
  const replayStartingRef = useRef(false);
  const bossRestoreRef = useRef<{
    prevActiveTabId: string;
    prevSplitTabId: string | null;
    tempSafeTabId: string | null;
    didMuteOnEntry: boolean;
    mutedTabId: string | null;
  } | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const activeTabIdRef = useRef<string>(state.activeTabId);
  const lastSlideSigRef = useRef<Uint8Array | null>(null);
  const slideCounterRef = useRef(0);
  const pendingPermResolverRef = useRef<
    ((result: {
      cameraPolicy: CameraPolicy;
      micPolicy: MicPolicy;
      micIntensity: MicDegradeIntensity;
    }) => void) | null
  >(null);

  useEffect(() => {
    activeTabIdRef.current = state.activeTabId;
  }, [state.activeTabId]);

  useEffect(() => {
    replayTabIdRef.current = replayTabId;
  }, [replayTabId]);

  useEffect(() => {
    if (recordingStatus !== 'recording') return;
    const timer = window.setInterval(() => {
      setRecordingSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [recordingStatus]);

  useEffect(() => {
    return () => {
      recorderRef.current?.cancel();
      recorderRef.current = null;
      replayControllerRef.current?.stop();
      replayControllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!cameraMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (cameraMenuRef.current && !cameraMenuRef.current.contains(e.target as Node)) {
        setCameraMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [cameraMenuOpen]);

  useEffect(() => {
    if (!passwordPopoverOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (passwordPopoverRef.current && !passwordPopoverRef.current.contains(e.target as Node)) {
        setPasswordPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [passwordPopoverOpen]);

  const activeTab =
    state.tabs.find((t) => t.id === state.activeTabId) || state.tabs[0];
  const splitTab =
    state.splitTabId && state.splitTabId !== activeTab.id
      ? state.tabs.find((t) => t.id === state.splitTabId) || null
      : null;

  const isElectron = Boolean(getElectronBridge()?.isElectron);
  const isWindowOverlayPlatform =
    isElectron && getElectronBridge()?.platform !== 'darwin';
  const workspaces = state.workspaces || [];
  const activeWorkspaceId = state.activeWorkspaceId || DEFAULT_WORKSPACE_ID;
  const activeWorkspace =
    workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0] || null;
  const activePartition = getElectronPartitionForWorkspace(activeWorkspace);
  const activePartitionRef = useRef<string | undefined>(activePartition);
  activePartitionRef.current = activePartition;
  const localBlobFilesRef = useRef(localBlobFiles);
  localBlobFilesRef.current = localBlobFiles;
  const nativePdfFallbackRef = useRef(nativePdfFallbackTabs);
  nativePdfFallbackRef.current = nativePdfFallbackTabs;

  const shouldRenderPdfStudio = useCallback(
    (tab?: BrowserTab | null) =>
      Boolean(
        tab &&
          isBuiltInPdfTarget(tab.url, localBlobFilesRef.current[tab.url]?.mime) &&
          !nativePdfFallbackRef.current[tab.id]
      ),
    []
  );

  const usesNativeWebView = useCallback(
    (tab?: BrowserTab | null) =>
      Boolean(tab && isWebHttpUrl(tab.url) && !shouldRenderPdfStudio(tab)),
    [shouldRenderPdfStudio]
  );

  // Sync HTML .dark and Electron unified titleBarOverlay with UI theme
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    getElectronBridge()?.setWindowTheme?.(state.theme)?.catch(() => {});
  }, [state.theme]);

  useEffect(() => {
    document.documentElement.classList.toggle(
      'reduce-effects',
      Boolean(state.performance.reduceAnimations)
    );
  }, [state.performance.reduceAnimations]);

  // Sync Omnibox display value with active tab URL
  useEffect(() => {
    if (!activeTab) return;
    if (activeTab.url === 'sepanj://newtab') {
      setOmniboxValue('');
    } else if (activeTab.url.startsWith('sepanj://search')) {
      setOmniboxValue(parseSepanjSearchUrl(activeTab.url).query);
    } else {
      setOmniboxValue(activeTab.url);
    }
  }, [activeTab?.id, activeTab?.url]);

  // Persist session to localStorage (debounced to avoid blocking rapid UI interactions)
  const latestStateRef = useRef(state);
  latestStateRef.current = state;
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(latestStateRef.current));
      } catch {
        // Ignore quota errors
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [state]);

  // Flush pending session write or clear-on-exit hook
  useEffect(() => {
    const onBeforeUnload = () => {
      if (latestStateRef.current.privacy.clearDataOnExit) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(latestStateRef.current));
        } catch {
          // Ignore quota errors
        }
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  // =========================================================================
  // ELECTRON REAL WEBCONTENTSVIEW SYNCHRONIZATION
  // =========================================================================
  useEffect(() => {
    const bridge = getElectronBridge();
    if (!bridge?.isElectron) return;
    bridge.updatePrivacyConfig?.(state.privacy).catch(() => {});
  }, [state.privacy]);

  useEffect(() => {
    const bridge = getElectronBridge();
    if (!bridge?.isElectron || !bridge.onDataSaved) return;
    return bridge.onDataSaved((payload) => {
      setDataSavedStats((prev) => ({
        requests: prev.requests + 1,
        kb: prev.kb + (typeof payload?.savedKb === 'number' ? payload.savedKb : 32),
      }));
    });
  }, []);

  useEffect(() => {
    const bridge = getElectronBridge();
    if (!bridge?.isElectron) return;
    bridge.updateSpoofProfile?.(state.spoofProfile).catch(() => {});
  }, [state.spoofProfile]);

  useEffect(() => {
    const bridge = getElectronBridge();
    if (!bridge?.isElectron) return;
    bridge.setForceDark?.(state.forceDark).catch(() => {});
  }, [state.forceDark]);

  useEffect(() => {
    const bridge = getElectronBridge();
    if (!bridge?.isElectron) return;
    bridge
      .updateMediaConfig?.({
        cameraMode: state.cameraPolicy,
        micMode: state.micPolicy,
        micIntensity: state.micIntensity,
      })
      .catch(() => {});
  }, [state.cameraPolicy, state.micPolicy, state.micIntensity]);

  // Keep Electron WebContentsView viewport bounds pixel-accurate
  useEffect(() => {
    const bridge = getElectronBridge();
    const el = viewportMainRef.current;
    if (!bridge?.isElectron || !el) return;

    const sendBounds = () => {
      const rect = el.getBoundingClientRect();
      // Account for p-2 (8px) horizontal / pt-1.5 (6px) top / pb-2 (8px) bottom inset
      bridge
        .updateContentBounds?.({
          x: Math.round(rect.left + 8),
          y: Math.round(rect.top + 6),
          width: Math.max(200, Math.round(rect.width - 16)),
          height: Math.max(200, Math.round(rect.height - 14)),
        })
        .catch(() => {});
    };

    sendBounds();
    const ro = new ResizeObserver(sendBounds);
    ro.observe(el);
    window.addEventListener('resize', sendBounds);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', sendBounds);
    };
  }, [
    state.sidebarCollapsed,
    activeUtility,
    findBarOpen,
    screenshotBanner,
    bossModeActive,
    miniModeActive,
    recordingStatus !== 'idle',
    slideSnapperStatus !== 'idle',
    timeMirrorOpen,
    beforeEraseOpen,
    mirrorLayout,
    announcementFeed,
    announcementDismissMap,
    state.language,
  ]);

  const activeAnnouncements = useMemo(
    () =>
      filterActiveAnnouncements(
        announcementFeed,
        {
          currentVersion: updateState.currentVersion || '1.4.0',
          language: getBaseFallbackLanguage(language),
          isPortable: Boolean(updateState.isPortable),
          platform: getElectronBridge()?.platform || '',
        },
        announcementDismissMap
      ),
    [
      announcementFeed,
      announcementDismissMap,
      updateState.currentVersion,
      updateState.isPortable,
      state.language,
    ]
  );

  const activeAnnouncementBanner = useMemo(
    () => activeAnnouncements.find((a) => a.style === 'banner') || null,
    [activeAnnouncements]
  );
  const activeAnnouncementModal = useMemo(
    () => activeAnnouncements.find((a) => a.style === 'modal') || null,
    [activeAnnouncements]
  );
  const activeAnnouncementToast = useMemo(
    () => activeAnnouncements.find((a) => a.style === 'toast') || null,
    [activeAnnouncements]
  );

  const updateBannerVisible =
    !updateBannerDismissed &&
    !settingsOpen &&
    (updateState.status === 'available' ||
      updateState.status === 'downloading' ||
      updateState.status === 'downloaded' ||
      updateState.status === 'installing');

  // Slide WebContentsViews cleanly off-screen (still visible & full-sized!) when React UI modals/drawers open
  useEffect(() => {
    const bridge = getElectronBridge();
    if (!bridge?.isElectron) return;
    const overlayOpen = Boolean(
      showWelcome ||
        settingsOpen ||
        permissionRequest ||
        siteInfoOpen ||
        mobileSidebarOpen ||
        sidebarOverlayOpen ||
        cameraMenuOpen ||
        passwordPrompt ||
        (!bossModeActive && updateBannerVisible) ||
        passwordPopoverOpen ||
        activeExtensionPopup ||
        sepanjStoreOpen ||
        Boolean(activeStoreAppId) ||
        helpModalOpen ||
        powerToolsOpen ||
        assetGrabberOpen ||
        readerOpen ||
        slideSnapperOpen ||
        replayModalOpen ||
        printPreviewOpen ||
        screenRecordPickerOpen ||
        (!bossModeActive && Boolean(activeAnnouncementModal || (activeAnnouncementToast && !updateBannerVisible)))
    );
    bridge.setOverlayActive?.(overlayOpen).catch(() => {});
  }, [
    showWelcome,
    settingsOpen,
    permissionRequest,
    siteInfoOpen,
    mobileSidebarOpen,
    sidebarOverlayOpen,
    cameraMenuOpen,
    passwordPrompt,
    bossModeActive,
    updateBannerVisible,
    passwordPopoverOpen,
    activeExtensionPopup,
    sepanjStoreOpen,
    activeStoreAppId,
    helpModalOpen,
    powerToolsOpen,
    assetGrabberOpen,
    readerOpen,
    slideSnapperOpen,
    replayModalOpen,
    printPreviewOpen,
    screenRecordPickerOpen,
    activeAnnouncementModal,
    activeAnnouncementToast,
  ]);

  // Sync active tab + split view selection to Electron WebContentsView stack (workspace-partition & PDF-Studio aware)
  useEffect(() => {
    const bridge = getElectronBridge();
    if (!bridge?.isElectron || !activeTab) return;

    if (shouldRenderPdfStudio(activeTab)) {
      bridge.closeTab?.(activeTab.id).catch(() => {});
    } else if (!activeTab.sleeping && usesNativeWebView(activeTab)) {
      bridge.ensureTab?.(activeTab.id, activeTab.url, activePartition).catch(() => {});
    }

    if (splitTab) {
      if (shouldRenderPdfStudio(splitTab)) {
        bridge.closeTab?.(splitTab.id).catch(() => {});
      } else if (!splitTab.sleeping && usesNativeWebView(splitTab)) {
        bridge.ensureTab?.(splitTab.id, splitTab.url, activePartition).catch(() => {});
      }
    }

    bridge.setSplitView?.(activeTab.id, splitTab?.id || null, 0.5).catch(() => {});
  }, [
    activeTab?.id,
    activeTab?.url,
    activeTab?.sleeping,
    splitTab?.id,
    splitTab?.url,
    splitTab?.sleeping,
    activePartition,
    nativePdfFallbackTabs,
    shouldRenderPdfStudio,
    usesNativeWebView,
  ]);

  // Listen to Electron live tab navigation/title updates, target="_blank" opens, text selection, permissions, passwords & extensions
  useEffect(() => {
    const bridge = getElectronBridge();
    if (!bridge?.isElectron) return;

    // Initial hydration from Electron encrypted password store and installed Chrome extensions
    bridge
      .listPasswords?.()
      .then((res) => {
        if (!res) return;
        setState((prev) => ({
          ...prev,
          savedPasswords: Array.isArray(res.items) ? res.items : prev.savedPasswords,
          neverSavePasswordOrigins: Array.isArray(res.neverSaveOrigins)
            ? res.neverSaveOrigins
            : prev.neverSavePasswordOrigins,
        }));
      })
      .catch(() => {});

    const mergeElectronExtensions = (incoming: ExtensionItem[]) => {
      if (!Array.isArray(incoming)) return;
      const filtered = incoming.filter(
        (e) => e.id !== 'majdfhpaihoncoakbjgbdhglocklcgno' && !/veepn/i.test(e.name || '')
      );
      setState((prev) => {
        const pinnedMap = new Map(prev.extensions.map((e) => [e.id, e.pinned]));
        const localStoreApps = prev.extensions.filter((e) => e.source === 'sepanj-store');
        const merged = filtered.map((ext) => ({
          ...ext,
          pinned: pinnedMap.has(ext.id) ? pinnedMap.get(ext.id) : Boolean(ext.pinned),
        }));
        return { ...prev, extensions: [...localStoreApps, ...merged] };
      });
    };

    bridge
      .listExtensions?.()
      .then((list) => {
        if (Array.isArray(list)) mergeElectronExtensions(list);
      })
      .catch(() => {});

    const unsubTabUpdate = bridge.onTabUpdated?.((payload) => {
      setState((prev) => ({
        ...prev,
        tabs: prev.tabs.map((t) => {
          if (t.id !== payload.tabId) return t;
          return {
            ...t,
            url: payload.url || t.url,
            title: payload.title || t.title,
            loading: typeof payload.loading === 'boolean' ? payload.loading : t.loading,
            canGoBack: typeof payload.canGoBack === 'boolean' ? payload.canGoBack : t.canGoBack,
            canGoForward:
              typeof payload.canGoForward === 'boolean' ? payload.canGoForward : t.canGoForward,
          };
        }),
      }));
    });

    const unsubExternalOpen = bridge.onExternalOpen?.((url) => {
      const langNow = languageRef.current;
      const fresh = createNewTab(
        url,
        extractDisplayTitleFromUrl(url, langNow),
        false
      );
      setState((prev) => ({
        ...prev,
        tabs: [...prev.tabs, fresh],
        activeTabId: fresh.id,
      }));
      if (!isBuiltInPdfTarget(url)) {
        bridge.ensureTab?.(fresh.id, url, activePartitionRef.current).catch(() => {});
      }
      bridge.selectTab?.(fresh.id).catch(() => {});
    });

    const unsubTextSel = bridge.onTextSelected?.((text) => {
      if (text) {
        setTranslateInput(text);
        setTranslateTrigger((n) => n + 1);
      }
    });

    const unsubPerm = bridge.onPermissionRequest?.((payload) => {
      const kind = mapElectronPermissionToKind(payload.permission, payload.mediaTypes);
      setPermissionRequest({
        id: payload.requestId,
        origin: payload.origin || localizePair('وب‌سایت خارجی', 'External website', languageRef.current),
        kind,
        rawPermission: payload.permission,
        mediaTypes: payload.mediaTypes,
        fromElectron: true,
      });
    });

    const unsubPasswordPrompt = bridge.onPasswordSavePrompt?.((payload) => {
      if (payload && payload.origin && payload.password) {
        setPasswordPrompt(payload);
      }
    });

    const unsubExtensions = bridge.onExtensionsUpdated?.((list) => {
      mergeElectronExtensions(list);
    });

    const unsubDownloads = bridge.onDownloadUpdated?.((item) => {
      if (!item || !item.id) return;
      const mappedState: DownloadItem['state'] =
        item.paused
          ? 'paused'
          : item.state === 'completed'
            ? 'completed'
            : item.state === 'cancelled' || item.state === 'interrupted'
              ? 'cancelled'
              : 'progressing';
      setDownloads((prev) => {
        const exists = prev.some((d) => d.id === item.id);
        if (exists) {
          return prev.map((d) =>
            d.id === item.id
              ? {
                  ...d,
                  filename: item.filename || d.filename,
                  totalBytes: item.totalBytes || d.totalBytes,
                  receivedBytes: item.receivedBytes ?? d.receivedBytes,
                  state: mappedState,
                }
              : d
          );
        }
        return [
          {
            id: item.id,
            filename: item.filename || 'download',
            url: item.url || '',
            totalBytes: item.totalBytes || 0,
            receivedBytes: item.receivedBytes || 0,
            state: mappedState,
            startedAt: Date.now(),
          },
          ...prev,
        ];
      });
    });

    const unsubZapperExited = bridge.onZapperExited?.((payload) => {
      const targetId = payload?.tabId;
      if (!targetId) return;
      setTabToolsById((prev) => {
        const cur = prev[targetId];
        if (!cur || !cur.zapperActive) return prev;
        return { ...prev, [targetId]: { ...cur, zapperActive: false } };
      });
    });

    bridge
      .getUpdateState?.()
      .then((nextState) => {
        if (nextState) setUpdateState(nextState);
      })
      .catch(() => {});

    const unsubUpdater = bridge.onUpdateStatus?.((nextState) => {
      if (!nextState) return;
      setUpdateState((prev) => {
        if (
          (nextState.status === 'available' || nextState.status === 'downloaded') &&
          prev.status !== nextState.status
        ) {
          setUpdateBannerDismissed(false);
        }
        return nextState;
      });
    });

    bridge
      .getAnnouncementsState?.()
      .then((payload) => {
        if (payload?.feed) setAnnouncementFeed(payload.feed);
      })
      .catch(() => {});

    const unsubAnnouncements = bridge.onAnnouncementsUpdated?.((payload) => {
      if (payload?.feed) setAnnouncementFeed(payload.feed);
    });

    bridge
      .getHardwareAcceleration?.()
      .then((res) => {
        if (typeof res?.enabled === 'boolean') {
          setState((prev) =>
            prev.performance.hardwareAcceleration === res.enabled
              ? prev
              : {
                  ...prev,
                  performance: { ...prev.performance, hardwareAcceleration: res.enabled! },
                }
          );
        }
      })
      .catch(() => {});

    const unsubReplayAudio = bridge.onReplayAudioChunk?.((payload) => {
      if (
        payload &&
        typeof payload.b64 === 'string' &&
        payload.tabId &&
        payload.tabId === replayTabIdRef.current
      ) {
        replayControllerRef.current?.pushAudioChunk(
          payload.b64,
          Number(payload.sampleRate) || 24000
        );
      }
    });

    const unsubBossShortcut = bridge.onBossModeShortcut?.(() => {
      handleToggleBossModeRef.current();
    });

    bridge
      .getMiniWindowState?.()
      .then((res) => {
        if (!res) return;
        setMiniModeActive(Boolean(res.active));
        setAlwaysOnTop(Boolean(res.alwaysOnTop));
      })
      .catch(() => {});

    const unsubMiniState = bridge.onMiniWindowStateChanged?.((payload) => {
      if (!payload) return;
      setMiniModeActive(Boolean(payload.active));
      setAlwaysOnTop(Boolean(payload.alwaysOnTop));
    });

    const unsubReopenClosed = bridge.onReopenClosedShortcut?.(() => {
      handleReopenClosedTabEntryRef.current();
    });

    const unsubToggleMini = bridge.onToggleMiniShortcut?.(() => {
      void handleToggleMiniFloatingModeRef.current();
    });

    const unsubPrintShortcut = bridge.onPrintPreviewShortcut?.(() => {
      handleOpenPrintPreviewRef.current();
    });

    return () => {
      unsubTabUpdate?.();
      unsubExternalOpen?.();
      unsubTextSel?.();
      unsubPerm?.();
      unsubPasswordPrompt?.();
      unsubExtensions?.();
      unsubDownloads?.();
      unsubZapperExited?.();
      unsubUpdater?.();
      unsubAnnouncements?.();
      unsubReplayAudio?.();
      unsubBossShortcut?.();
      unsubMiniState?.();
      unsubReopenClosed?.();
      unsubToggleMini?.();
      unsubPrintShortcut?.();
    };
  }, []);

  // Web Preview fallback: listen for credential capture & rolling replay audio messages from proxied iframes
  useEffect(() => {
    if (isElectron) return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as
        | {
            type?: string;
            origin?: string;
            username?: string;
            password?: string;
            payload?: {
              b64?: string;
              sampleRate?: number;
              origin?: string;
              username?: string;
              password?: string;
            };
          }
        | undefined;
      if (!data) return;
      if (data.type === 'sepanj:replay-audio' && typeof data.payload?.b64 === 'string' && data.payload.b64.length <= 65536) {
        replayControllerRef.current?.pushAudioChunk(
          data.payload.b64,
          Number(data.payload.sampleRate) || 24000
        );
        return;
      }
      if (data.type !== 'sepanj:credentials-captured') return;
      const cred = data.payload && typeof data.payload === 'object' ? data.payload : data;
      const origin = (cred.origin || '').trim() || getSiteOriginKey(activeTab?.url || '');
      const username =
        (cred.username || '').trim() || localizePair('حساب کاربری', 'Account', languageRef.current);
      const password = cred.password || '';
      if (!origin || !password) return;
      if (state.neverSavePasswordOrigins.includes(origin)) return;

      const existing = state.savedPasswords.find(
        (p) => p.origin === origin && p.username.toLowerCase() === username.toLowerCase()
      );
      if (existing && existing.password === password) return;

      setPasswordPrompt({
        id: `pw-prompt-${Date.now()}`,
        origin,
        username,
        password,
        isUpdate: Boolean(existing),
      });
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [isElectron, activeTab?.url, state.neverSavePasswordOrigins, state.savedPasswords]);

  // Automatic Background Tab Sleep Timer (protects active, pinned, split, watched-slide, replay & internal tabs)
  useEffect(() => {
    if (!state.performance.autoSleepEnabled) return;
    const intervalId = window.setInterval(() => {
      const cur = stateRef.current;
      if (!cur.performance.autoSleepEnabled) return;
      const now = Date.now();
      const ctx = {
        activeTabId: cur.activeTabId,
        splitTabId: cur.splitTabId,
        watchedSlideTabId: slideSnapperStatus !== 'idle' ? slideSnapperTabId : null,
        replayTabId: replayTabIdRef.current,
        autoSleepMinutes: cur.performance.autoSleepMinutes,
      };
      const toSleep = cur.tabs.filter((t) => shouldAutoSleepTab(t, now, ctx));
      if (toSleep.length === 0) return;

      const bridge = getElectronBridge();
      const sleepSet = new Set(toSleep.map((t) => t.id));
      for (const tab of toSleep) {
        bridge?.sleepTab?.(tab.id).catch(() => {});
      }
      setState((prev) => ({
        ...prev,
        tabs: prev.tabs.map((t) => (sleepSet.has(t.id) ? { ...t, sleeping: true } : t)),
      }));
    }, 60_000);
    return () => window.clearInterval(intervalId);
  }, [state.performance.autoSleepEnabled, slideSnapperStatus, slideSnapperTabId]);

  // Forward Find-in-Page to Electron WebContentsView when open
  useEffect(() => {
    const bridge = getElectronBridge();
    if (!bridge?.isElectron || !activeTab) return;
    if (findBarOpen && findQuery.trim()) {
      bridge.findInPage?.(activeTab.id, findQuery.trim()).catch(() => {});
    } else {
      bridge.stopFindInPage?.(activeTab.id).catch(() => {});
    }
  }, [findBarOpen, findQuery, activeTab?.id]);

  // Sync document fullscreen state
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Simulate active downloads progress smoothly (web preview only — real Electron downloads use IPC)
  useEffect(() => {
    if (isElectron) return;
    const interval = window.setInterval(() => {
      setDownloads((prev) =>
        prev.map((d) => {
          if (d.state !== 'progressing') return d;
          const nextBytes = Math.min(d.totalBytes, d.receivedBytes + 420_000);
          return {
            ...d,
            receivedBytes: nextBytes,
            state: nextBytes >= d.totalBytes ? 'completed' : 'progressing',
          };
        })
      );
    }, 450);
    return () => window.clearInterval(interval);
  }, [isElectron]);

  const handleNewTab = useCallback((groupId?: string) => {
    const fresh = createNewTab(
      'sepanj://newtab',
      localizePair('تب جدید', 'New Tab', languageRef.current),
      false
    );
    const tabWithGroup: BrowserTab = groupId ? { ...fresh, groupId } : fresh;
    setState((prev) => ({
      ...prev,
      tabs: [...prev.tabs, tabWithGroup],
      activeTabId: tabWithGroup.id,
    }));
    getElectronBridge()?.selectTab?.(tabWithGroup.id).catch(() => {});
  }, []);

  const handleSelectWorkspace = useCallback((workspaceId: string) => {
    const cur = stateRef.current;
    const currentWs = (cur.workspaces || []).find(
      (w) => w.id === (cur.activeWorkspaceId || DEFAULT_WORKSPACE_ID)
    );
    const targetWs = (cur.workspaces || []).find((w) => w.id === workspaceId);
    if (!targetWs || targetWs.id === currentWs?.id) return;

    const bridge = getElectronBridge();
    if (bridge?.isElectron) {
      for (const tab of cur.tabs) {
        bridge.closeTab?.(tab.id).catch(() => {});
      }
      if (currentWs?.isGuest) {
        const guestPart = getElectronPartitionForWorkspace(currentWs);
        if (guestPart) {
          bridge.clearWorkspacePartition?.(guestPart).catch(() => {});
        }
      }
    }
    setActiveUtility(null);
    setSiteInfoOpen(false);
    setPasswordPopoverOpen(false);
    setState((prev) => switchWorkspaceState(prev, workspaceId, languageRef.current));
  }, []);

  const handleCreateWorkspace = useCallback(
    (input: { name: string; color: WorkspaceColor; icon: WorkspaceIcon; isGuest?: boolean }) => {
      const cur = stateRef.current;
      const currentWs = (cur.workspaces || []).find(
        (w) => w.id === (cur.activeWorkspaceId || DEFAULT_WORKSPACE_ID)
      );
      const bridge = getElectronBridge();
      if (bridge?.isElectron) {
        for (const tab of cur.tabs) {
          bridge.closeTab?.(tab.id).catch(() => {});
        }
        if (currentWs?.isGuest) {
          const guestPart = getElectronPartitionForWorkspace(currentWs);
          if (guestPart) bridge.clearWorkspacePartition?.(guestPart).catch(() => {});
        }
      }
      setState((prev) => createWorkspaceInState(prev, input, languageRef.current, true).nextState);
    },
    []
  );

  const handleDeleteWorkspace = useCallback((workspaceId: string) => {
    const cur = stateRef.current;
    const targetWs = (cur.workspaces || []).find((w) => w.id === workspaceId);
    const part = getElectronPartitionForWorkspace(targetWs);
    const result = deleteWorkspaceInState(cur, workspaceId, languageRef.current);
    const bridge = getElectronBridge();
    if (bridge?.isElectron) {
      for (const id of result.closedTabIds) {
        bridge.closeTab?.(id).catch(() => {});
      }
      if (part) {
        bridge.clearWorkspacePartition?.(part).catch(() => {});
      }
    }
    setState((prev) => deleteWorkspaceInState(prev, workspaceId, languageRef.current).nextState);
  }, []);

  const handleCreateTabGroup = useCallback(
    (options: { title: string; color: TabGroupColor; tabId?: string }) => {
      setState((prev) => createTabGroupInState(prev, options, languageRef.current).nextState);
    },
    []
  );

  const handleAssignTabToGroup = useCallback((tabId: string, groupId: string | null) => {
    setState((prev) => assignTabToGroupInState(prev, tabId, groupId));
  }, []);

  const handleToggleGroupCollapsed = useCallback((groupId: string) => {
    setState((prev) => toggleTabGroupCollapsedInState(prev, groupId));
  }, []);

  const handleUpdateTabGroup = useCallback(
    (groupId: string, patch: Partial<Pick<TabGroupItem, 'title' | 'color'>>) => {
      setState((prev) => updateTabGroupInState(prev, groupId, patch));
    },
    []
  );

  const handleUngroupTabGroup = useCallback((groupId: string) => {
    setState((prev) => ungroupTabGroupInState(prev, groupId));
  }, []);

  const handleCloseTabGroup = useCallback((groupId: string) => {
    const bridge = getElectronBridge();
    setState((prev) => {
      const wsId = prev.activeWorkspaceId || DEFAULT_WORKSPACE_ID;
      const curWs = (prev.workspaces || []).find((w) => w.id === wsId);
      const isGuest = Boolean(curWs?.isGuest || curWs?.id === 'ws-guest');
      const groupTabs = prev.tabs.filter((t) => t.groupId === groupId);
      const nextClosedTabs = isGuest
        ? prev.closedTabs
        : pushClosedTabsBatch(prev.closedTabs, groupTabs, wsId, prev.tabGroups);

      const { nextState, closedTabIds } = closeTabGroupInState(
        prev,
        groupId,
        languageRef.current
      );
      if (bridge?.isElectron) {
        for (const id of closedTabIds) {
          bridge.closeTab?.(id).catch(() => {});
        }
      }
      return {
        ...nextState,
        closedTabs: nextClosedTabs,
      };
    });
  }, []);

  const handleCloseTab = useCallback((id: string) => {
    getElectronBridge()?.closeTab?.(id).catch(() => {});
    if (id === slideSnapperTabId) {
      setSlideSnapperStatus('idle');
      setSlideSnapperTabId(null);
      lastSlideSigRef.current = null;
    }
    if (id === replayTabIdRef.current) {
      handleStopReplayBufferingRef.current();
    }
    setTabToolsById((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setState((prev) => {
      const closing = prev.tabs.find((t) => t.id === id);
      const wsId = prev.activeWorkspaceId || DEFAULT_WORKSPACE_ID;
      const curWs = (prev.workspaces || []).find((w) => w.id === wsId);
      const isGuest = Boolean(curWs?.isGuest || curWs?.id === 'ws-guest');
      const nextClosedTabs =
        !isGuest && closing
          ? pushClosedTab(prev.closedTabs, closing, wsId, prev.tabGroups)
          : prev.closedTabs;

      const remaining = prev.tabs.filter((t) => t.id !== id);
      if (remaining.length === 0) {
        const fallback = createNewTab(
          'sepanj://newtab',
          localizePair('تب جدید', 'New Tab', languageRef.current),
          false
        );
        return {
          ...prev,
          tabs: [fallback],
          activeTabId: fallback.id,
          splitTabId: null,
          closedTabs: nextClosedTabs,
        };
      }
      const nextActive =
        prev.activeTabId === id
          ? remaining[Math.max(0, remaining.length - 1)].id
          : prev.activeTabId;
      return {
        ...prev,
        tabs: remaining,
        activeTabId: nextActive,
        splitTabId:
          prev.splitTabId === id || prev.splitTabId === nextActive ? null : prev.splitTabId,
        closedTabs: nextClosedTabs,
      };
    });
  }, [slideSnapperTabId]);

  const handleReopenClosedTabEntry = useCallback((entryId?: string) => {
    const cur = stateRef.current;
    const list = cur.closedTabs || [];
    if (list.length === 0) {
      showQuickNotice(
        tr('تب بسته‌شده‌ای برای بازگردانی وجود ندارد.', 'No closed tabs to reopen.')
      );
      return;
    }
    const bridge = getElectronBridge();
    const res = reopenClosedTabInState(cur, languageRef.current, entryId);
    if (!res.reopenedTab) return;
    if (bridge?.isElectron) {
      for (const oldId of res.closedElectronTabIds) {
        bridge.closeTab?.(oldId).catch(() => {});
      }
      if (!isBuiltInPdfTarget(res.reopenedTab.url)) {
        bridge.ensureTab?.(res.reopenedTab.id, res.reopenedTab.url, activePartitionRef.current).catch(() => {});
      }
      bridge.selectTab?.(res.reopenedTab.id).catch(() => {});
    }
    setState((prev) => reopenClosedTabInState(prev, languageRef.current, entryId).nextState);
  }, [tr]);

  const handleClearClosedTabs = useCallback(() => {
    setState((prev) => ({ ...prev, closedTabs: [] }));
  }, []);

  const handleRestorePreviousSession = useCallback(() => {
    const cur = stateRef.current;
    if (!cur.previousSession || cur.previousSession.tabs.length === 0) return;
    const bridge = getElectronBridge();
    const prevTabIds = cur.tabs.map((t) => t.id);
    const { nextState, closedElectronTabIds } = restorePreviousSessionInState(
      cur,
      languageRef.current
    );
    if (bridge?.isElectron) {
      const keptSet = new Set(nextState.tabs.map((t) => t.id));
      for (const oldId of prevTabIds) {
        if (!keptSet.has(oldId) || closedElectronTabIds.includes(oldId)) {
          bridge.closeTab?.(oldId).catch(() => {});
        }
      }
      if (nextState.activeTabId) {
        bridge.selectTab?.(nextState.activeTabId).catch(() => {});
      }
    }
    setState((prev) => restorePreviousSessionInState(prev, languageRef.current).nextState);
    setActiveUtility((curUtil) => (curUtil === 'sessions' ? null : curUtil));
    showQuickNotice(
      tr('نشست قبلی با موفقیت بازگردانی شد.', 'Previous session restored.')
    );
  }, [tr]);

  const handleDismissPreviousSession = useCallback(() => {
    setState((prev) => dismissPreviousSessionInState(prev));
  }, []);

  const handleOpenWhatsNew = useCallback((fromVersion?: string | null) => {
    const targetUrl = buildWhatsNewUrl(fromVersion);
    const title = languageRef.current === 'en' ? "What's New" : 'تازه‌های این نسخه';
    setState((prev) => {
      const existing = prev.tabs.find((t) => t.url.startsWith(WHATS_NEW_URL));
      if (existing) {
        return {
          ...prev,
          activeTabId: existing.id,
          tabs: prev.tabs.map((t) =>
            t.id === existing.id
              ? {
                  ...t,
                  url: targetUrl,
                  title,
                  sleeping: false,
                  lastActiveAt: Date.now(),
                }
              : t
          ),
        };
      }
      const nextTab = createNewTab(targetUrl, title, false);
      return {
        ...prev,
        tabs: [...prev.tabs, nextTab],
        activeTabId: nextTab.id,
      };
    });
  }, []);

  const handleOpenReleaseUrlSafe = useCallback((url?: string) => {
    const safeUrl =
      url && url.startsWith('https://github.com/keyxerxes/sepanj-browser/')
        ? url
        : 'https://github.com/keyxerxes/sepanj-browser/releases/latest';
    const bridge = getElectronBridge();
    if (bridge?.openReleaseUrl) {
      bridge.openReleaseUrl(safeUrl).catch(() => {});
    } else {
      const tab = createNewTab(safeUrl, 'GitHub Releases', false);
      setState((prev) => ({
        ...prev,
        tabs: [...prev.tabs, tab],
        activeTabId: tab.id,
      }));
    }
  }, []);

  // Automatically open sepanj://whats-new once after upgrading to a newer version
  const upgradeCheckHandledRef = useRef<string | null>(null);
  useEffect(() => {
    const curVer = normalizeReleaseVersion(updateState.currentVersion);
    if (!curVer || upgradeCheckHandledRef.current === curVer) return;
    upgradeCheckHandledRef.current = curVer;
    try {
      const lastSeen = normalizeReleaseVersion(localStorage.getItem(LAST_SEEN_VERSION_KEY));
      if (!lastSeen) {
        localStorage.setItem(LAST_SEEN_VERSION_KEY, curVer);
        return;
      }
      if (compareReleaseSemver(curVer, lastSeen) > 0) {
        localStorage.setItem(LAST_SEEN_VERSION_KEY, curVer);
        handleOpenWhatsNew(lastSeen);
      }
    } catch {
      // Ignore storage access errors
    }
  }, [updateState.currentVersion, handleOpenWhatsNew]);

  const handleSaveSessionSnapshot = useCallback((name: string) => {
    setState((prev) => createSavedSessionInState(prev, name, languageRef.current).nextState);
    showQuickNotice(tr('نشست فعلی ذخیره شد.', 'Current session snapshot saved.'));
  }, [tr]);

  const handleRestoreSavedSession = useCallback(
    (sessionId: string, mode: 'replace' | 'merge') => {
      const cur = stateRef.current;
      const bridge = getElectronBridge();
      const prevTabIds = cur.tabs.map((t) => t.id);
      const { nextState, closedElectronTabIds } = restoreSavedSessionInState(
        cur,
        sessionId,
        mode,
        languageRef.current
      );
      if (bridge?.isElectron) {
        const keptSet = new Set(nextState.tabs.map((t) => t.id));
        for (const oldId of prevTabIds) {
          if (!keptSet.has(oldId) || closedElectronTabIds.includes(oldId)) {
            bridge.closeTab?.(oldId).catch(() => {});
          }
        }
        if (nextState.activeTabId) {
          bridge.selectTab?.(nextState.activeTabId).catch(() => {});
        }
      }
      setState((prev) =>
        restoreSavedSessionInState(prev, sessionId, mode, languageRef.current).nextState
      );
      if (mode === 'replace') {
        setActiveUtility((curUtil) => (curUtil === 'sessions' ? null : curUtil));
      }
      showQuickNotice(
        mode === 'replace'
          ? tr('نشست ذخیره‌شده باز شد.', 'Saved session opened.')
          : tr('تب‌های نشست به تب‌های فعلی اضافه شدند.', 'Session tabs added to current window.')
      );
    },
    [tr]
  );

  const handleDeleteSavedSession = useCallback((sessionId: string) => {
    setState((prev) => deleteSavedSessionInState(prev, sessionId));
  }, []);

  const handleToggleMiniFloatingMode = useCallback(
    async (targetTabId?: string) => {
      if (targetTabId && targetTabId !== stateRef.current.activeTabId) {
        setState((prev) => {
          const guarded = selectTabWithSplitGuard(prev.activeTabId, prev.splitTabId, targetTabId);
          return {
            ...prev,
            activeTabId: guarded.activeTabId,
            splitTabId: guarded.splitTabId,
            tabs: prev.tabs.map((t) =>
              t.id === targetTabId ? { ...t, sleeping: false, lastActiveAt: Date.now() } : t
            ),
          };
        });
        getElectronBridge()?.selectTab?.(targetTabId).catch(() => {});
      }

      const nextActive = targetTabId ? true : !miniModeActive;
      if (nextActive) {
        setActiveUtility(null);
        setCameraMenuOpen(false);
        setPasswordPopoverOpen(false);
        setSiteInfoOpen(false);
        setMobileSidebarOpen(false);
        setPowerToolsOpen(false);
      }

      const bridge = getElectronBridge();
      if (bridge?.isElectron && bridge.setMiniFloatingMode) {
        const res = await bridge
          .setMiniFloatingMode({ active: nextActive, alwaysOnTop: nextActive })
          .catch(() => null);
        if (res && typeof res.active === 'boolean') {
          setMiniModeActive(res.active);
          setAlwaysOnTop(Boolean(res.alwaysOnTop));
          return;
        }
      }
      setMiniModeActive(nextActive);
      setAlwaysOnTop(nextActive);
      if (!bridge?.isElectron) {
        showQuickNotice(
          nextActive
            ? tr(
                'نمای پنجره شناور کوچک فعال شد (سنجاق روی همه پنجره‌ها در نسخه دسکتاپ فعال است).',
                'Compact floating mode enabled (OS always-on-top pinning runs in the desktop app).'
              )
            : tr('بازگشت به نمای کامل پنجره.', 'Returned to full window mode.')
        );
      }
    },
    [miniModeActive, tr]
  );

  const handleToggleAlwaysOnTopPin = useCallback(async () => {
    const nextPinned = !alwaysOnTop;
    const bridge = getElectronBridge();
    if (bridge?.isElectron && bridge.setAlwaysOnTop) {
      const res = await bridge.setAlwaysOnTop(nextPinned).catch(() => null);
      if (res && typeof res.alwaysOnTop === 'boolean') {
        setAlwaysOnTop(res.alwaysOnTop);
        return;
      }
    }
    setAlwaysOnTop(nextPinned);
  }, [alwaysOnTop]);

  const handleRequestPrintPreview = useCallback((payload: PrintPreviewPayload) => {
    setSiteInfoOpen(false);
    setPasswordPopoverOpen(false);
    setPowerToolsOpen(false);
    setPrintPreviewSource(payload);
    setPrintPreviewOpen(true);
  }, []);

  const printPreviewOpenRef = useRef(printPreviewOpen);
  printPreviewOpenRef.current = printPreviewOpen;

  const handleOpenActiveTabPrintPreview = useCallback(() => {
    if (printPreviewOpenRef.current) return;
    const curState = stateRef.current;
    const curTab =
      curState.tabs.find((t) => t.id === curState.activeTabId) || curState.tabs[0];
    if (!curTab) return;
    if (shouldRenderPdfStudio(curTab)) {
      // Let PdfViewer's capture-phase Ctrl+P listener provide rawBytes + annotations
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'p', ctrlKey: true, cancelable: true })
      );
      return;
    }
    const bridge = getElectronBridge();
    handleRequestPrintPreview({
      kind: 'web',
      tabId: curTab.id,
      title: curTab.title || curTab.url,
      url: curTab.url,
      isNativeElectronTab: Boolean(bridge?.isElectron && usesNativeWebView(curTab)),
    });
  }, [handleRequestPrintPreview, shouldRenderPdfStudio, usesNativeWebView]);

  const handleTabTitleDetected = useCallback((targetId: string, detectedTitle: string) => {
    const clean = detectedTitle.trim();
    if (!clean) return;
    setState((p) => {
      let changed = false;
      const nextTabs = p.tabs.map((t) => {
        if (t.id === targetId && t.title !== clean) {
          changed = true;
          return { ...t, title: clean };
        }
        return t;
      });
      return changed ? { ...p, tabs: nextTabs } : p;
    });
  }, []);

  const handleForceNativePdfView = useCallback((targetId: string) => {
    setNativePdfFallbackTabs((prev) => (prev[targetId] ? prev : { ...prev, [targetId]: true }));
  }, []);

  const handleReopenClosedTabEntryRef = useRef(handleReopenClosedTabEntry);
  handleReopenClosedTabEntryRef.current = handleReopenClosedTabEntry;
  const handleToggleMiniFloatingModeRef = useRef(handleToggleMiniFloatingMode);
  handleToggleMiniFloatingModeRef.current = handleToggleMiniFloatingMode;
  const handleToggleTimeMirrorRef = useRef<() => Promise<void>>(async () => {});
  const handleOpenPrintPreviewRef = useRef(handleOpenActiveTabPrintPreview);
  handleOpenPrintPreviewRef.current = handleOpenActiveTabPrintPreview;
  const handleCloseTabRef = useRef(handleCloseTab);
  handleCloseTabRef.current = handleCloseTab;
  const handleNewTabRef = useRef(handleNewTab);
  handleNewTabRef.current = handleNewTab;

  // Keyboard Shortcuts: F9, Alt+Shift+B/S/R/P/M, Ctrl+O, Ctrl+P, Ctrl+T, Ctrl+Shift+T, Ctrl+W, Ctrl+F, Ctrl+L, Ctrl+=/-/0, Ctrl+B, Ctrl+H
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing) return;
      if (e.key === 'F9' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (e.repeat) return;
        e.preventDefault();
        handleToggleBossModeRef.current();
        return;
      }
      if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey) {
        if (e.repeat) return;
        const lower = e.key.toLowerCase();
        if (lower === 's') {
          e.preventDefault();
          void handleCaptureScreenshotRef.current();
          return;
        }
        if (lower === 'r') {
          e.preventDefault();
          void handleToggleScreenRecordingRef.current();
          return;
        }
        if (lower === 'b') {
          e.preventDefault();
          handleToggleBossModeRef.current();
          return;
        }
        if (lower === 'p') {
          e.preventDefault();
          void handleToggleMiniFloatingModeRef.current();
          return;
        }
        if (lower === 'm') {
          const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
          if (tag === 'input' || tag === 'textarea' || (e.target as HTMLElement | null)?.isContentEditable) {
            return;
          }
          e.preventDefault();
          void handleToggleTimeMirrorRef.current();
          return;
        }
      }

      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      const curState = stateRef.current;
      const curTab =
        curState.tabs.find((t) => t.id === curState.activeTabId) || curState.tabs[0];

      if (key === 'o' && !e.shiftKey && !e.altKey) {
        if (e.repeat) return;
        e.preventDefault();
        const bridge = getElectronBridge();
        if (bridge?.isElectron && bridge.openLocalFileDialog) {
          bridge
            .openLocalFileDialog()
            .then((res) => {
              if (!res?.ok || !Array.isArray(res.fileUrls) || res.fileUrls.length === 0) return;
              const targetId = stateRef.current.activeTabId;
              res.fileUrls.forEach((fileUrl, idx) => {
                if (idx === 0 && targetId) {
                  handleNavigateRef.current(targetId, fileUrl);
                } else {
                  const fresh = createNewTab(
                    fileUrl,
                    extractDisplayTitleFromUrl(fileUrl, languageRef.current),
                    false
                  );
                  setState((p) => ({
                    ...p,
                    tabs: [...p.tabs, fresh],
                    activeTabId: fresh.id,
                  }));
                  if (!isBuiltInPdfTarget(fileUrl)) {
                    bridge.ensureTab?.(fresh.id, fileUrl, activePartitionRef.current).catch(() => {});
                  }
                  bridge.selectTab?.(fresh.id).catch(() => {});
                }
              });
            })
            .catch(() => {});
        } else {
          filePickerInputRef.current?.click();
        }
      } else if (key === 'p' && !e.shiftKey && !e.altKey) {
        if (e.repeat) return;
        e.preventDefault();
        handleOpenPrintPreviewRef.current();
      } else if (key === 't' && e.shiftKey && !e.altKey) {
        if (e.repeat) return;
        e.preventDefault();
        handleReopenClosedTabEntryRef.current();
      } else if (key === 't' && !e.shiftKey && !e.altKey) {
        if (e.repeat) return;
        e.preventDefault();
        handleNewTabRef.current();
      } else if (key === 'w' && !e.shiftKey && !e.altKey) {
        if (e.repeat) return;
        e.preventDefault();
        if (curTab) handleCloseTabRef.current(curTab.id);
      } else if (key === 'f' && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        setFindBarOpen(true);
      } else if (key === 'l' && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        addressInputRef.current?.focus();
        addressInputRef.current?.select();
      } else if (key === 'b' && !e.shiftKey && !e.altKey) {
        const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || (e.target as HTMLElement | null)?.isContentEditable) return;
        e.preventDefault();
        setActiveUtility((cur) => (cur === 'bookmarks' ? null : 'bookmarks'));
      } else if (key === 'h' && !e.shiftKey && !e.altKey) {
        const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || (e.target as HTMLElement | null)?.isContentEditable) return;
        e.preventDefault();
        setActiveUtility((cur) => (cur === 'history' ? null : 'history'));
      } else if ((key === '=' || key === '+') && curTab) {
        e.preventDefault();
        const nextZoom = Math.min(1.6, Number((curTab.zoom + 0.1).toFixed(1)));
        getElectronBridge()?.setZoomFactor?.(curTab.id, nextZoom).catch(() => {});
        setState((p) => ({
          ...p,
          tabs: p.tabs.map((t) => (t.id === curTab.id ? { ...t, zoom: nextZoom } : t)),
        }));
      } else if (key === '-' && curTab) {
        e.preventDefault();
        const nextZoom = Math.max(0.7, Number((curTab.zoom - 0.1).toFixed(1)));
        getElectronBridge()?.setZoomFactor?.(curTab.id, nextZoom).catch(() => {});
        setState((p) => ({
          ...p,
          tabs: p.tabs.map((t) => (t.id === curTab.id ? { ...t, zoom: nextZoom } : t)),
        }));
      } else if (key === '0' && curTab) {
        e.preventDefault();
        getElectronBridge()?.setZoomFactor?.(curTab.id, 1).catch(() => {});
        setState((p) => ({
          ...p,
          tabs: p.tabs.map((t) => (t.id === curTab.id ? { ...t, zoom: 1 } : t)),
        }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectTab = useCallback((id: string) => {
    setState((p) => {
      const guarded = selectTabWithSplitGuard(p.activeTabId, p.splitTabId, id);
      return {
        ...p,
        activeTabId: guarded.activeTabId,
        splitTabId: guarded.splitTabId,
        tabs: p.tabs.map((t) => (t.id === id ? { ...t, lastActiveAt: Date.now() } : t)),
      };
    });
    getElectronBridge()?.selectTab?.(id).catch(() => {});
  }, []);

  const handleReloadTab = useCallback((tabId: string) => {
    const bridge = getElectronBridge();
    const target = state.tabs.find((t) => t.id === tabId);
    if (bridge?.isElectron && target && usesNativeWebView(target)) {
      bridge.reloadTab?.(tabId).catch(() => {});
    }
    setReloadCounters((prev) => ({ ...prev, [tabId]: (prev[tabId] || 0) + 1 }));
    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((t) => {
        if (t.id !== tabId) return t;
        const resolved = resolveNavigationInput(t.url, prev.privacy, {
          useGoogleSearch: Boolean(bridge?.isElectron),
          lang: languageRef.current,
        });
        return { ...t, title: resolved.displayTitle, sleeping: false };
      }),
    }));
  }, [state.tabs, usesNativeWebView]);

  const handleNavigate = (tabId: string, rawInput: string) => {
    const bridge = getElectronBridge();
    const resolved = resolveNavigationInput(rawInput, state.privacy, {
      useGoogleSearch: Boolean(bridge?.isElectron),
      lang: language,
    });
    const isBlocked =
      resolved.status === 'blocked-protocol' || resolved.status === 'blocked-domain';
    const isPdf = isBuiltInPdfTarget(resolved.url, localBlobFiles[resolved.url]?.mime);

    setNativePdfFallbackTabs((prev) => {
      if (!prev[tabId]) return prev;
      const next = { ...prev };
      delete next[tabId];
      return next;
    });

    if (bridge?.isElectron && !isBlocked) {
      if (isPdf) {
        bridge.closeTab?.(tabId).catch(() => {});
      } else {
        bridge.navigateTab?.(tabId, resolved.url, activePartition).catch(() => {});
      }
    }

    setState((prev) => {
      const updatedTabs = prev.tabs.map((t) => {
        if (t.id !== tabId) return t;
        const nextHist = appendTabHistory(t.history, t.historyIndex, resolved.url);
        return {
          ...t,
          url: resolved.url,
          title: resolved.displayTitle,
          sleeping: false,
          history: nextHist.history,
          historyIndex: nextHist.historyIndex,
          lastActiveAt: Date.now(),
        };
      });

      const nextHistoryLog =
        !isBlocked && resolved.url !== 'sepanj://newtab'
          ? [
              {
                id: `hist-${Date.now()}`,
                title: resolved.displayTitle,
                url: resolved.url,
                visitedAt: Date.now(),
              },
              ...prev.history.slice(0, 99),
            ]
          : prev.history;

      return {
        ...prev,
        tabs: updatedTabs,
        history: nextHistoryLog,
        blockedHitCount: isBlocked ? prev.blockedHitCount + 1 : prev.blockedHitCount,
      };
    });
  };

  const handleNavigateRef = useRef(handleNavigate);
  handleNavigateRef.current = handleNavigate;

  const handleOpenLocalFiles = useCallback((files: FileList | File[], targetTabId?: string) => {
    const list = Array.from(files || []);
    if (list.length === 0) return;
    const bridge = getElectronBridge();
    const preferredTabId = targetTabId || stateRef.current.activeTabId;

    list.forEach((file, idx) => {
      const diskPath = bridge?.isElectron ? bridge.getPathForFile?.(file) || '' : '';
      const fileUrl = diskPath ? localPathToFileUrl(diskPath) : null;

      if (fileUrl) {
        if (idx === 0 && preferredTabId) {
          handleNavigateRef.current(preferredTabId, fileUrl);
        } else {
          const fresh = createNewTab(
            fileUrl,
            file.name || extractDisplayTitleFromUrl(fileUrl, languageRef.current),
            false
          );
          setState((prev) => ({
            ...prev,
            tabs: [...prev.tabs, fresh],
            activeTabId: fresh.id,
          }));
          if (!isBuiltInPdfTarget(fileUrl)) {
            bridge?.ensureTab?.(fresh.id, fileUrl, activePartitionRef.current).catch(() => {});
          }
          bridge?.selectTab?.(fresh.id).catch(() => {});
        }
        return;
      }

      const blobUrl = URL.createObjectURL(file);
      const mime = file.type || '';
      setLocalBlobFiles((prev) => ({
        ...prev,
        [blobUrl]: { name: file.name, mime },
      }));

      if (idx === 0 && preferredTabId) {
        setState((prev) => {
          const updatedTabs = prev.tabs.map((t) => {
            if (t.id !== preferredTabId) return t;
            const nextHist = appendTabHistory(t.history, t.historyIndex, blobUrl);
            return {
              ...t,
              url: blobUrl,
              title: file.name || t.title,
              sleeping: false,
              history: nextHist.history,
              historyIndex: nextHist.historyIndex,
              lastActiveAt: Date.now(),
            };
          });
          return { ...prev, tabs: updatedTabs };
        });
      } else {
        const fresh = createNewTab(blobUrl, file.name || 'Local File', false);
        setState((prev) => ({
          ...prev,
          tabs: [...prev.tabs, fresh],
          activeTabId: fresh.id,
        }));
      }
    });
  }, []);

  const handleGoBack = async () => {
    if (!activeTab) return;
    const bridge = getElectronBridge();
    if (bridge?.isElectron && usesNativeWebView(activeTab) && activeTab.canGoBack) {
      const res = await bridge.goBack?.(activeTab.id).catch(() => ({ ok: false }));
      if (res?.ok) return;
    }
    if (activeTab.historyIndex <= 0) return;
    const prevIdx = activeTab.historyIndex - 1;
    const targetUrl = activeTab.history[prevIdx];
    const resolved = resolveNavigationInput(targetUrl, state.privacy, {
      useGoogleSearch: Boolean(bridge?.isElectron),
      lang: language,
    });
    if (bridge?.isElectron) {
      if (isBuiltInPdfTarget(targetUrl, localBlobFiles[targetUrl]?.mime)) {
        bridge.closeTab?.(activeTab.id).catch(() => {});
      } else {
        bridge.navigateTab?.(activeTab.id, targetUrl, activePartition).catch(() => {});
      }
    }
    setNativePdfFallbackTabs((prev) => {
      if (!prev[activeTab.id]) return prev;
      const next = { ...prev };
      delete next[activeTab.id];
      return next;
    });
    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((t) =>
        t.id === activeTab.id
          ? { ...t, url: targetUrl, title: resolved.displayTitle, historyIndex: prevIdx }
          : t
      ),
    }));
  };

  const handleGoForward = async () => {
    if (!activeTab) return;
    const bridge = getElectronBridge();
    if (bridge?.isElectron && usesNativeWebView(activeTab) && activeTab.canGoForward) {
      const res = await bridge.goForward?.(activeTab.id).catch(() => ({ ok: false }));
      if (res?.ok) return;
    }
    if (activeTab.historyIndex >= activeTab.history.length - 1) return;
    const nextIdx = activeTab.historyIndex + 1;
    const targetUrl = activeTab.history[nextIdx];
    const resolved = resolveNavigationInput(targetUrl, state.privacy, {
      useGoogleSearch: Boolean(bridge?.isElectron),
      lang: language,
    });
    if (bridge?.isElectron) {
      if (isBuiltInPdfTarget(targetUrl, localBlobFiles[targetUrl]?.mime)) {
        bridge.closeTab?.(activeTab.id).catch(() => {});
      } else {
        bridge.navigateTab?.(activeTab.id, targetUrl, activePartition).catch(() => {});
      }
    }
    setNativePdfFallbackTabs((prev) => {
      if (!prev[activeTab.id]) return prev;
      const next = { ...prev };
      delete next[activeTab.id];
      return next;
    });
    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((t) =>
        t.id === activeTab.id
          ? { ...t, url: targetUrl, title: resolved.displayTitle, historyIndex: nextIdx }
          : t
      ),
    }));
  };

  const handleToggleSplitView = () => {
    if (state.splitTabId) {
      setState((prev) => ({ ...prev, splitTabId: null }));
      return;
    }
    const candidate = state.tabs.find((t) => t.id !== activeTab.id);
    if (candidate) {
      setState((prev) => ({ ...prev, splitTabId: candidate.id }));
    } else {
      const secondary = createNewTab('sepanj://newtab', tr('تب جدید', 'New Tab'), false);
      setState((prev) => ({
        ...prev,
        tabs: [...prev.tabs, secondary],
        splitTabId: secondary.id,
      }));
    }
  };

  const handleToggleBookmark = () => {
    if (!activeTab) return;
    const exists = state.bookmarks.some((b) => b.url === activeTab.url);
    setState((prev) => ({
      ...prev,
      bookmarks: exists
        ? prev.bookmarks.filter((b) => b.url !== activeTab.url)
        : [
            {
              id: `bm-${Date.now()}`,
              title: activeTab.title,
              url: activeTab.url,
              createdAt: Date.now(),
            },
            ...prev.bookmarks,
          ],
    }));
  };

  const handleCaptureScreenshot = async () => {
    try {
      const bridge = getElectronBridge();
      let dataUrl: string | null = await captureViewportScreenshotDataUrl({
        tabId: activeTab.id,
        bridge: (bridge as CaptureBridge | null) || null,
        viewportEl: viewportMainRef.current,
      });

      if (!dataUrl && bridge?.captureScreenshot) {
        dataUrl = await bridge.captureScreenshot(activeTab.id);
      }

      if (!dataUrl) {
        const canvas = document.createElement('canvas');
        canvas.width = 1280;
        canvas.height = 720;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = state.theme === 'dark' ? '#14171F' : '#F8F9FB';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.fillStyle = state.theme === 'dark' ? '#1E2330' : '#FFFFFF';
          ctx.fillRect(48, 48, canvas.width - 96, canvas.height - 96);
          ctx.strokeStyle = state.theme === 'dark' ? '#2C3344' : '#E2E8F0';
          ctx.lineWidth = 2;
          ctx.strokeRect(48, 48, canvas.width - 96, canvas.height - 96);
          ctx.fillStyle = state.theme === 'dark' ? '#F8FAFC' : '#0F172A';
          ctx.font = isEn ? '600 28px Inter, system-ui, sans-serif' : '600 28px Vazirmatn, sans-serif';
          ctx.textAlign = isEn ? 'left' : 'right';
          ctx.fillText(
            tr(`مرورگر سپنج — ${activeTab.title}`, `Sepanj Browser — ${activeTab.title}`),
            isEn ? 88 : canvas.width - 88,
            128
          );
          ctx.fillStyle = '#6366F1';
          ctx.font = '400 18px monospace';
          ctx.textAlign = 'left';
          ctx.fillText(activeTab.url, 88, 178);
          ctx.fillStyle = state.theme === 'dark' ? '#94A3B8' : '#475569';
          ctx.font = isEn ? '400 16px Inter, system-ui, sans-serif' : '400 16px Vazirmatn, sans-serif';
          ctx.textAlign = isEn ? 'left' : 'right';
          ctx.fillText(
            tr(
              `زمان ثبت: ${new Date().toLocaleString(getLocaleForLanguage(language))}`,
              `Captured: ${new Date().toLocaleString(getLocaleForLanguage(language))}`
            ),
            isEn ? 88 : canvas.width - 88,
            canvas.height - 88
          );
          ctx.textAlign = isEn ? 'right' : 'left';
          ctx.fillText(
            tr('طراحی و توسعه توسط KeyXerxes', 'Designed & built by KeyXerxes'),
            isEn ? canvas.width - 88 : 88,
            canvas.height - 88
          );
          dataUrl = canvas.toDataURL('image/png');
        }
      }

      if (dataUrl) {
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = `sepanj-screenshot-${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        link.remove();
      }
      setScreenshotBanner(
        tr(
          'اسکرین‌شات مستقیم از صفحه ثبت و ذخیره شد (PNG · بدون نیاز به مجوز سایت).',
          'Direct page screenshot saved (PNG · no site permission required).'
        )
      );
    } catch {
      setScreenshotBanner(
        tr('ثبت اسکرین‌شات با خطا مواجه شد.', 'Failed to capture screenshot.')
      );
    }
    window.setTimeout(() => setScreenshotBanner(null), 2600);
  };

  const formatRecordingDuration = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const refreshDesktopSources = useCallback(async () => {
    const bridge = getElectronBridge();
    if (!bridge?.isElectron || !bridge.getDesktopSources) {
      setDesktopSources([]);
      return;
    }
    setDesktopSourcesLoading(true);
    try {
      const list = await bridge.getDesktopSources({
        types: ['screen', 'window'],
        thumbnailWidth: 320,
        thumbnailHeight: 190,
        fetchWindowIcons: true,
      });
      setDesktopSources(Array.isArray(list) ? list : []);
    } catch {
      setDesktopSources([]);
    } finally {
      setDesktopSourcesLoading(false);
    }
  }, []);

  const handleOpenScreenRecordPicker = async () => {
    if (recordingStatus !== 'idle') {
      handleStopAndSaveRecording();
      return;
    }
    setScreenRecordPickerOpen(true);
    await refreshDesktopSources();
  };

  const handleStartScreenRecording = async () => {
    if (recorderRef.current || recordingStatus !== 'idle') return;
    setScreenRecordPickerOpen(false);
    setRecordingSeconds(0);
    setRecordingTarget({
      mode: 'viewport',
      label: tr('نمای مرورگر سپنج', 'Sepanj Browser Viewport'),
    });
    const bridge = getElectronBridge();
    const controller = await startViewportRecording({
      tabIdRef: activeTabIdRef,
      bridge: (bridge as CaptureBridge | null) || null,
      getViewportEl: () => viewportMainRef.current,
      targetFps: bridge?.isElectron ? 18 : 15,
      onStatusChange: (st) => {
        setRecordingStatus(st);
      },
      onSaved: (blob, filename) => {
        recorderRef.current = null;
        setRecordingStatus('idle');
        setRecordingSeconds(0);
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
        setScreenshotBanner(
          tr(
            'ویدیو ضبط صفحه با موفقیت ذخیره شد (WebM · بدون نیاز به مجوز سایت).',
            'Screen recording saved successfully (WebM · no site permission required).'
          )
        );
        window.setTimeout(() => setScreenshotBanner(null), 3200);
      },
      onCancel: () => {
        recorderRef.current = null;
        setRecordingStatus('idle');
        setRecordingSeconds(0);
        setScreenshotBanner(tr('ضبط صفحه لغو شد.', 'Screen recording canceled.'));
        window.setTimeout(() => setScreenshotBanner(null), 2200);
      },
      onError: (msg) => {
        recorderRef.current = null;
        setRecordingStatus('idle');
        setRecordingSeconds(0);
        setScreenshotBanner(msg);
        window.setTimeout(() => setScreenshotBanner(null), 3000);
      },
    });
    if (controller) {
      recorderRef.current = controller;
    }
  };

  const handleStartDesktopRecording = async (source: DesktopCaptureSource) => {
    if (recorderRef.current || recordingStatus !== 'idle') return;
    setScreenRecordPickerOpen(false);
    setRecordingSeconds(0);
    setRecordingTarget({
      mode: 'desktop',
      label: source.name,
    });
    const bridge = getElectronBridge();
    const controller = await startDesktopRecording({
      sourceId: source.id,
      sourceName: source.name,
      includeSystemAudio: recordIncludeSystemAudio,
      bridge: (bridge as CaptureBridge | null) || null,
      targetFps: 20,
      onStatusChange: (st) => {
        setRecordingStatus(st);
      },
      onSaved: (blob, filename) => {
        recorderRef.current = null;
        setRecordingStatus('idle');
        setRecordingSeconds(0);
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
        setScreenshotBanner(
          tr(
            'ویدیو ضبط صفحه لپتاپ با موفقیت ذخیره شد (WebM · بدون کادر و اطلاع برنامه‌ها).',
            'Laptop screen recording saved successfully (WebM · borderless & undetectable).'
          )
        );
        window.setTimeout(() => setScreenshotBanner(null), 3400);
      },
      onCancel: () => {
        recorderRef.current = null;
        setRecordingStatus('idle');
        setRecordingSeconds(0);
        setScreenshotBanner(tr('ضبط صفحه لغو شد.', 'Screen recording canceled.'));
        window.setTimeout(() => setScreenshotBanner(null), 2200);
      },
      onError: (msg) => {
        recorderRef.current = null;
        setRecordingStatus('idle');
        setRecordingSeconds(0);
        setScreenshotBanner(msg);
        window.setTimeout(() => setScreenshotBanner(null), 3000);
      },
    });
    if (controller) {
      recorderRef.current = controller;
      if (recordMinimizeOnStart && bridge?.minimizeWindow) {
        window.setTimeout(() => {
          void bridge.minimizeWindow?.();
        }, 160);
      }
    }
  };

  const handleCaptureRecordingSnapshot = async () => {
    const ctrl = recorderRef.current;
    if (ctrl?.mode === 'desktop' && ctrl.captureSnapshotDataUrl) {
      try {
        const dataUrl = await ctrl.captureSnapshotDataUrl();
        if (dataUrl) {
          const link = document.createElement('a');
          link.href = dataUrl;
          link.download = `sepanj-desktop-snapshot-${Date.now()}.png`;
          document.body.appendChild(link);
          link.click();
          link.remove();
          setScreenshotBanner(
            tr(
              'اسکرین‌شات فوری از صفحه در حال ضبط ذخیره شد (PNG).',
              'Instant snapshot of active recording saved (PNG).'
            )
          );
          window.setTimeout(() => setScreenshotBanner(null), 2600);
          return;
        }
      } catch {}
    }
    await handleCaptureScreenshot();
  };

  const handleStopAndSaveRecording = () => {
    recorderRef.current?.stopAndSave();
  };

  const handlePauseResumeRecording = () => {
    const ctrl = recorderRef.current;
    if (!ctrl) return;
    if (ctrl.getStatus() === 'paused') {
      ctrl.resume();
    } else {
      ctrl.pause();
    }
  };

  const handleCancelRecording = () => {
    recorderRef.current?.cancel();
  };

  const handleToggleScreenRecording = async () => {
    if (recordingStatus !== 'idle') {
      handleStopAndSaveRecording();
      return;
    }
    await handleOpenScreenRecordPicker();
  };

  const handleCaptureScreenshotRef = useRef(handleCaptureScreenshot);
  handleCaptureScreenshotRef.current = handleCaptureScreenshot;
  const handleToggleScreenRecordingRef = useRef(handleToggleScreenRecording);
  handleToggleScreenRecordingRef.current = handleToggleScreenRecording;

  const handleRequestPermission = (
    kind: PermissionPromptRequest['kind'],
    origin: string
  ): Promise<{
    cameraPolicy: CameraPolicy;
    micPolicy: MicPolicy;
    micIntensity: MicDegradeIntensity;
  }> => {
    return new Promise((resolve) => {
      pendingPermResolverRef.current = resolve;
      setPermissionRequest({
        id: `perm-${Date.now()}`,
        origin,
        kind,
      });
    });
  };

  const isBookmarked = Boolean(
    activeTab && state.bookmarks.some((b) => b.url === activeTab.url)
  );
  const canBack = Boolean(
    activeTab && (activeTab.canGoBack || activeTab.historyIndex > 0)
  );
  const canForward = Boolean(
    activeTab &&
      (activeTab.canGoForward || activeTab.historyIndex < activeTab.history.length - 1)
  );

  // Quick live toggles for Camera Effects & Noisy Microphone (works live mid-call!)
  const isCameraEffectActive = state.cameraPolicy !== 'allow' && state.cameraPolicy !== 'deny';
  const isMicNoisy = state.micPolicy === 'degraded';

  const handleQuickToggleLoadingCamera = () => {
    const nextCamera: CameraPolicy = isCameraEffectActive ? 'allow' : 'loading';
    setState((p) => ({ ...p, cameraPolicy: nextCamera }));
  };

  const handleSelectCameraPolicy = (nextCamera: CameraPolicy) => {
    setState((p) => ({ ...p, cameraPolicy: nextCamera }));
    setCameraMenuOpen(false);
  };

  const handleQuickToggleNoisyMic = () => {
    const nextMic: MicPolicy = isMicNoisy ? 'allow' : 'degraded';
    setState((p) => ({ ...p, micPolicy: nextMic }));
  };

  const handleCycleMicIntensity = () => {
    setState((p) => ({ ...p, micIntensity: nextMicIntensity(p.micIntensity) }));
  };

  const handleOpenSettingsTab = (tab: SettingsTab = 'media') => {
    setSettingsInitialTab(tab);
    setSettingsOpen(true);
  };

  const persistAnnouncementDismissMap = useCallback((next: AnnouncementDismissMap) => {
    setAnnouncementDismissMap(next);
    try {
      localStorage.setItem(ANNOUNCEMENTS_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }, []);

  const handleDismissAnnouncement = useCallback(
    (id: string) => {
      persistAnnouncementDismissMap(recordAnnouncementDismiss(announcementDismissMap, id));
    },
    [announcementDismissMap, persistAnnouncementDismissMap]
  );

  const handleSnoozeAnnouncement = useCallback(
    (id: string, hours = 6) => {
      persistAnnouncementDismissMap(recordAnnouncementSnooze(announcementDismissMap, id, hours));
    },
    [announcementDismissMap, persistAnnouncementDismissMap]
  );

  const handleAnnouncementAction = useCallback(
    (item: AnnouncementItem, action: AnnouncementAction) => {
      const bridge = getElectronBridge();
      if (action.type === 'dismiss') {
        handleDismissAnnouncement(item.id);
        return;
      }
      if (action.type === 'open-url' && action.target) {
        if (bridge?.isElectron && bridge.openAnnouncementUrl) {
          bridge.openAnnouncementUrl(action.target).catch(() => {});
        } else {
          handleNavigate(activeTab.id, action.target);
        }
        handleDismissAnnouncement(item.id);
        return;
      }
      if (action.type === 'open-internal' && action.target) {
        if (action.target === 'sepanj://whats-new') {
          handleOpenWhatsNew(null);
        } else if (action.target === 'sepanj://settings') {
          handleOpenSettingsTab('about');
        } else if (action.target === 'sepanj://store') {
          setSepanjStoreTab('store');
          setSepanjStoreOpen(true);
        } else if (action.target === 'sepanj://help') {
          setHelpModalOpen(true);
        } else {
          handleNavigate(activeTab.id, action.target);
        }
        handleDismissAnnouncement(item.id);
        return;
      }
      if (action.type === 'open-settings') {
        const validTabs: SettingsTab[] = [
          'toolbar',
          'media',
          'datasaver',
          'performance',
          'passwords',
          'appearance',
          'national',
          'privacy',
          'spoof',
          'about',
        ];
        const targetTab = validTabs.includes(action.target as SettingsTab)
          ? (action.target as SettingsTab)
          : 'about';
        handleOpenSettingsTab(targetTab);
        handleDismissAnnouncement(item.id);
        return;
      }
      if (action.type === 'check-update') {
        handleOpenSettingsTab('about');
        bridge?.checkForUpdates?.().catch(() => {});
        handleDismissAnnouncement(item.id);
        return;
      }
      if (action.type === 'copy-text' && action.target) {
        navigator.clipboard?.writeText(action.target).catch(() => {});
      }
    },
    [activeTab?.id, handleDismissAnnouncement, handleOpenWhatsNew]
  );

  // Password Manager Handlers (works in Electron encrypted vault + Web Preview local state)
  const handleSavePassword = async (payload: {
    origin: string;
    username: string;
    password: string;
  }) => {
    const bridge = getElectronBridge();
    if (bridge?.isElectron && bridge.savePassword) {
      const res = await bridge.savePassword(payload).catch(() => null);
      if (res?.items) {
        setState((p) => ({
          ...p,
          savedPasswords: res.items!,
          neverSavePasswordOrigins: res.neverSaveOrigins || p.neverSavePasswordOrigins,
        }));
      }
    } else {
      setState((p) => {
        const now = Date.now();
        const idx = p.savedPasswords.findIndex(
          (item) =>
            item.origin === payload.origin &&
            item.username.toLowerCase() === payload.username.toLowerCase()
        );
        const nextList = [...p.savedPasswords];
        if (idx >= 0) {
          nextList[idx] = { ...nextList[idx], password: payload.password, updatedAt: now };
        } else {
          nextList.unshift({
            id: `pw-${now}-${Math.random().toString(36).slice(2, 6)}`,
            origin: payload.origin,
            username: payload.username,
            password: payload.password,
            updatedAt: now,
          });
        }
        return {
          ...p,
          savedPasswords: nextList,
          neverSavePasswordOrigins: p.neverSavePasswordOrigins.filter(
            (o) => o !== payload.origin
          ),
        };
      });
    }
    setPasswordPrompt(null);
  };

  const handleDeletePassword = async (id: string) => {
    const bridge = getElectronBridge();
    if (bridge?.isElectron && bridge.deletePassword) {
      const res = await bridge.deletePassword(id).catch(() => null);
      if (res?.items) {
        setState((p) => ({ ...p, savedPasswords: res.items! }));
        return;
      }
    }
    setState((p) => ({
      ...p,
      savedPasswords: p.savedPasswords.filter((item) => item.id !== id),
    }));
  };

  const handleNeverSavePassword = async (origin: string) => {
    const bridge = getElectronBridge();
    if (bridge?.isElectron && bridge.neverSavePassword) {
      const res = await bridge.neverSavePassword(origin).catch(() => null);
      if (res?.neverSaveOrigins) {
        setState((p) => ({ ...p, neverSavePasswordOrigins: res.neverSaveOrigins! }));
      }
    } else {
      setState((p) => ({
        ...p,
        neverSavePasswordOrigins: p.neverSavePasswordOrigins.includes(origin)
          ? p.neverSavePasswordOrigins
          : [origin, ...p.neverSavePasswordOrigins],
      }));
    }
    setPasswordPrompt(null);
  };

  const handleRemoveNeverSaveOrigin = async (origin: string) => {
    const bridge = getElectronBridge();
    if (bridge?.isElectron && bridge.removeNeverSavePassword) {
      const res = await bridge.removeNeverSavePassword(origin).catch(() => null);
      if (res?.neverSaveOrigins) {
        setState((p) => ({ ...p, neverSavePasswordOrigins: res.neverSaveOrigins! }));
        return;
      }
    }
    setState((p) => ({
      ...p,
      neverSavePasswordOrigins: p.neverSavePasswordOrigins.filter((o) => o !== origin),
    }));
  };

  const handleAutofillCredential = async (cred: SavedPasswordItem) => {
    const bridge = getElectronBridge();
    if (bridge?.isElectron && bridge.autofillActiveTab && activeTab) {
      await bridge.autofillActiveTab(activeTab.id, cred.username, cred.password).catch(() => {});
    }
    setPasswordPopoverOpen(false);
  };

  // Chrome Extensions & Sepanj Web Store Mini-App Handlers
  const handleInstallStoreApp = (app: SepanjStoreApp) => {
    const ext = createExtensionFromStoreApp(app);
    setState((p) => ({
      ...p,
      extensions: [ext, ...p.extensions.filter((e) => e.id !== ext.id)],
    }));
  };

  const handleRemoveStoreApp = (appId: string) => {
    const targetId = `sepanj-app-${appId}`;
    setState((p) => ({
      ...p,
      extensions: p.extensions.filter((e) => e.id !== targetId && e.storeAppId !== appId),
    }));
  };

  const handleOpenExtensionPopup = async (ext: ExtensionItem) => {
    if (!ext.enabled) return;
    if (ext.source === 'sepanj-store' && ext.storeAppId) {
      setActiveExtensionPopup(null);
      setActiveStoreAppId(ext.storeAppId);
      return;
    }
    setExtensionPopupError('');
    const bridge = getElectronBridge();
    if (bridge?.isElectron && bridge.openExtensionPopup) {
      const res = await bridge.openExtensionPopup(ext.id).catch(() => ({
        ok: false,
        error: tr(
          'خطا در ارتباط با موتور افزونه‌های دسکتاپ.',
          'Failed to communicate with the desktop extension engine.'
        ),
      }));
      if (res?.ok) {
        setActiveExtensionPopup(null);
        return;
      }
      setExtensionPopupError(res?.error || '');
      setActiveExtensionPopup(ext);
      return;
    }
    setActiveExtensionPopup((cur) => (cur?.id === ext.id ? null : ext));
  };

  const handleToggleExtension = async (id: string) => {
    const target = state.extensions.find((e) => e.id === id);
    const nextEnabled = target ? !target.enabled : true;
    const bridge = getElectronBridge();
    if (bridge?.isElectron && bridge.toggleExtension) {
      await bridge.toggleExtension(id, nextEnabled).catch(() => {});
    }
    setState((p) => ({
      ...p,
      extensions: p.extensions.map((e) => (e.id === id ? { ...e, enabled: nextEnabled } : e)),
    }));
    setActiveExtensionPopup((cur) => (cur && cur.id === id ? { ...cur, enabled: nextEnabled } : cur));
  };

  const handleRemoveExtension = async (id: string) => {
    const bridge = getElectronBridge();
    if (bridge?.isElectron && bridge.removeExtension) {
      await bridge.removeExtension(id).catch(() => {});
    }
    setState((p) => ({
      ...p,
      extensions: p.extensions.filter((e) => e.id !== id),
    }));
    setActiveExtensionPopup((cur) => (cur?.id === id ? null : cur));
  };

  const handleTogglePinExtension = (id: string) => {
    setState((p) => ({
      ...p,
      extensions: p.extensions.map((e) => (e.id === id ? { ...e, pinned: !e.pinned } : e)),
    }));
  };

  const showQuickNotice = (msg: string) => {
    setScreenshotBanner(msg);
    window.setTimeout(() => {
      setScreenshotBanner((cur) => (cur === msg ? null : cur));
    }, 2400);
  };

  const handleAdjustActiveZoom = (delta: number | 'reset') => {
    if (!activeTab) return;
    const nextZoom =
      delta === 'reset'
        ? 1
        : Math.max(0.7, Math.min(1.6, Number((activeTab.zoom + delta).toFixed(1))));
    getElectronBridge()?.setZoomFactor?.(activeTab.id, nextZoom).catch(() => {});
    setState((p) => ({
      ...p,
      tabs: p.tabs.map((t) => (t.id === activeTab.id ? { ...t, zoom: nextZoom } : t)),
    }));
  };

  const handleToggleActiveTabMute = () => {
    if (!activeTab) return;
    const nextMuted = !activeTab.muted;
    getElectronBridge()?.setTabMuted?.(activeTab.id, nextMuted).catch(() => {});
    setState((p) => ({
      ...p,
      tabs: p.tabs.map((t) => (t.id === activeTab.id ? { ...t, muted: nextMuted } : t)),
    }));
  };

  const handleCopyActiveUrl = () => {
    if (!activeTab) return;
    navigator.clipboard?.writeText(activeTab.url).catch(() => {});
    setCopiedPageUrl(true);
    showQuickNotice(tr('آدرس صفحه در حافظه کپی شد.', 'Page URL copied to clipboard.'));
    window.setTimeout(() => setCopiedPageUrl(false), 1600);
  };

  const handleToggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  };

  const handleQuickClearCache = () => {
    setState((p) => ({ ...p, history: [], blockedHitCount: 0 }));
    getElectronBridge()
      ?.clearBrowsingData?.({ cache: true, cookies: false }, activePartition)
      .catch(() => {});
    showQuickNotice(
      tr('تاریخچه و کش مرورگر با موفقیت پاک‌سازی شد.', 'Browser history and cache cleared.')
    );
  };

  const getTabTools = useCallback(
    (tabId?: string): TabPowerToolsState => {
      if (!tabId) return DEFAULT_TAB_TOOLS;
      return tabToolsById[tabId] || DEFAULT_TAB_TOOLS;
    },
    [tabToolsById]
  );

  const countActivePowerTools = (tools: TabPowerToolsState): number => {
    let count = 0;
    if (tools.unlockCopy) count += 1;
    if (tools.zapperActive) count += 1;
    if (tools.videoSpeed !== 1) count += 1;
    if (tools.timerSpeed !== 1) count += 1;
    if (tools.networkStutter !== 'off') count += 1;
    if ((tools.volumeBoost || 100) > 100) count += 1;
    if (tools.voiceClarity) count += 1;
    return count;
  };

  const handleUpdateTabTools = (
    patch: Partial<TabPowerToolsState>,
    targetTabId?: string
  ) => {
    const tid = targetTabId || activeTab?.id;
    if (!tid) return;
    const current = getTabTools(tid);
    const nextTools: TabPowerToolsState = { ...current, ...patch };
    setTabToolsById((prev) => ({ ...prev, [tid]: nextTools }));
    const bridge = getElectronBridge();
    if (bridge?.isElectron) {
      bridge.updateTabTools?.(tid, patch).catch(() => {});
    }
  };

  const handleForceTabPip = async () => {
    if (!activeTab) return;
    const bridge = getElectronBridge();
    if (bridge?.isElectron && bridge.forceTabPip) {
      const res = await bridge.forceTabPip(activeTab.id).catch(() => null);
      if (res?.ok) {
        setPowerToolsOpen(false);
        showQuickNotice(
          tr('ویدیوی صفحه به پنجره شناور (PiP) منتقل شد.', 'Video moved to Picture-in-Picture (PiP).')
        );
      } else {
        showQuickNotice(
          res?.error || tr('ویدیویی برای پنجره شناور در این تب پیدا نشد.', 'No video found for PiP in this tab.')
        );
      }
      return;
    }

    // Web preview fallback: try iframe guest tools or local DOM videos
    try {
      const iframe = document.querySelector(
        `iframe[data-sepanj-tab-frame="${activeTab.id}"]`
      ) as HTMLIFrameElement | null;
      const win = iframe?.contentWindow as
        | (Window & { __sepanjTools?: { forcePip?: () => Promise<boolean> } })
        | null
        | undefined;
      if (win?.__sepanjTools?.forcePip) {
        const ok = await win.__sepanjTools.forcePip();
        if (ok) {
          setPowerToolsOpen(false);
          showQuickNotice(
            tr('ویدیوی صفحه به پنجره شناور (PiP) منتقل شد.', 'Video moved to Picture-in-Picture (PiP).')
          );
          return;
        }
      }
      const videos = Array.from(
        (iframe?.contentDocument || viewportMainRef.current)?.querySelectorAll('video') || []
      ) as HTMLVideoElement[];
      const target = videos.find((v) => !v.paused) || videos[0];
      if (target && typeof target.requestPictureInPicture === 'function') {
        target.disablePictureInPicture = false;
        await target.requestPictureInPicture();
        setPowerToolsOpen(false);
        showQuickNotice(
          tr('ویدیوی صفحه به پنجره شناور (PiP) منتقل شد.', 'Video moved to Picture-in-Picture (PiP).')
        );
        return;
      }
    } catch {
      // ignore PiP errors
    }
    showQuickNotice(
      tr('ویدیوی فعالی برای پنجره شناور در این صفحه پیدا نشد.', 'No active video found for PiP on this page.')
    );
  };

  const extractAssetsFromRoot = (
    root: Document | HTMLElement,
    baseHref: string
  ): ExtractedPageAssets => {
    const images: ExtractedPageAssetItem[] = [];
    const pdfs: ExtractedPageAssetItem[] = [];
    const media: ExtractedPageAssetItem[] = [];
    const links: ExtractedPageAssetItem[] = [];
    const seen = new Set<string>();

    const toAbs = (raw: string): string => {
      if (!raw) return '';
      try {
        return new URL(raw, baseHref).href;
      } catch {
        return raw;
      }
    };

    root.querySelectorAll('img').forEach((img, idx) => {
      const src = toAbs(img.currentSrc || img.getAttribute('src') || '');
      if (!src || src.startsWith('javascript:') || seen.has(`img:${src}`)) return;
      seen.add(`img:${src}`);
      const w = img.naturalWidth || img.width || 0;
      const h = img.naturalHeight || img.height || 0;
      images.push({
        id: `img-${idx}`,
        kind: 'image',
        url: src,
        label: img.alt?.trim() || src.split('/').pop()?.split('?')[0] || tr('تصویر', 'Image'),
        meta: w && h ? `${w}×${h}` : '',
      });
    });

    root.querySelectorAll('video, audio, source').forEach((el, idx) => {
      const src = toAbs(
        (el as HTMLMediaElement).currentSrc || el.getAttribute('src') || ''
      );
      if (!src || src.startsWith('javascript:') || seen.has(`media:${src}`)) return;
      seen.add(`media:${src}`);
      const tag = el.tagName.toLowerCase();
      media.push({
        id: `media-${idx}`,
        kind: 'media',
        url: src,
        label:
          src.split('/').pop()?.split('?')[0] ||
          (tag === 'audio' ? tr('فایل صوتی', 'Audio file') : tr('ویدیو', 'Video')),
        meta: tag.toUpperCase(),
      });
    });

    const docRegex = /\.(pdf|docx?|xlsx?|pptx?|zip|rar|7z|epub|csv)(\?|$)/i;
    root.querySelectorAll('a[href]').forEach((a, idx) => {
      const href = toAbs(a.getAttribute('href') || '');
      if (
        !href ||
        href.startsWith('javascript:') ||
        href.startsWith('mailto:') ||
        href.startsWith('#')
      ) {
        return;
      }
      const text = (a.textContent || '').trim() || href.split('/').pop()?.split('?')[0] || href;
      if (docRegex.test(href)) {
        if (seen.has(`pdf:${href}`)) return;
        seen.add(`pdf:${href}`);
        const ext = (href.match(docRegex)?.[1] || 'FILE').toUpperCase();
        pdfs.push({ id: `pdf-${idx}`, kind: 'pdf', url: href, label: text, meta: ext });
      } else if (!seen.has(`link:${href}`) && links.length < 220) {
        seen.add(`link:${href}`);
        links.push({ id: `link-${idx}`, kind: 'link', url: href, label: text });
      }
    });

    return { images, pdfs, media, links };
  };

  const handleOpenAssetGrabber = async () => {
    if (!activeTab) return;
    setPowerToolsOpen(false);
    setAssetGrabberOpen(true);
    setAssetGrabberLoading(true);
    setExtractedAssets(null);

    const bridge = getElectronBridge();
    if (bridge?.isElectron && bridge.extractTabAssets) {
      const res = await bridge.extractTabAssets(activeTab.id).catch(() => null);
      setExtractedAssets(
        res?.assets || { images: [], pdfs: [], media: [], links: [] }
      );
      setAssetGrabberLoading(false);
      return;
    }

    // Web preview fallback: scan iframe contentDocument or internal page container
    try {
      const iframe = document.querySelector(
        `iframe[data-sepanj-tab-frame="${activeTab.id}"]`
      ) as HTMLIFrameElement | null;
      const win = iframe?.contentWindow as
        | (Window & { __sepanjTools?: { extractAssets?: () => ExtractedPageAssets } })
        | null
        | undefined;
      if (win?.__sepanjTools?.extractAssets) {
        setExtractedAssets(win.__sepanjTools.extractAssets());
      } else if (iframe?.contentDocument) {
        setExtractedAssets(
          extractAssetsFromRoot(iframe.contentDocument, activeTab.url || window.location.href)
        );
      } else if (viewportMainRef.current) {
        setExtractedAssets(
          extractAssetsFromRoot(viewportMainRef.current, window.location.href)
        );
      } else {
        setExtractedAssets({ images: [], pdfs: [], media: [], links: [] });
      }
    } catch {
      setExtractedAssets({ images: [], pdfs: [], media: [], links: [] });
    }
    setAssetGrabberLoading(false);
  };

  const handleDownloadExtractedAsset = (item: ExtractedPageAssetItem) => {
    const rawUrl = String(item.url || '').trim();
    const isAllowedProtocol =
      rawUrl.startsWith('http://') ||
      rawUrl.startsWith('https://') ||
      rawUrl.startsWith('blob:') ||
      /^data:(image|audio|video|application\/pdf)\//i.test(rawUrl);
    if (!isAllowedProtocol) {
      showQuickNotice(tr('آدرس این فایل برای دانلود مجاز نیست.', 'This file URL is not allowed for download.'));
      return;
    }
    const bridge = getElectronBridge();
    if (bridge?.isElectron && bridge.downloadAssetUrl) {
      bridge.downloadAssetUrl(rawUrl).catch(() => {});
      showQuickNotice(tr('دانلود فایل به لیست دانلودهای مرورگر اضافه شد.', 'File download added to the downloads list.'));
      return;
    }
    const link = document.createElement('a');
    link.href = rawUrl;
    link.download = item.label || 'asset';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleOpenCleanReader = async () => {
    if (!activeTab) return;
    setPowerToolsOpen(false);
    setReaderOpen(true);
    setReaderLoading(true);
    setReaderArticle(null);

    const bridge = getElectronBridge();
    if (bridge?.isElectron && bridge.extractTabArticle) {
      const res = await bridge.extractTabArticle(activeTab.id).catch(() => null);
      setReaderArticle(res?.article || null);
      setReaderLoading(false);
      return;
    }

    try {
      const iframe = document.querySelector(
        `iframe[data-sepanj-tab-frame="${activeTab.id}"]`
      ) as HTMLIFrameElement | null;
      const win = iframe?.contentWindow as
        | (Window & { __sepanjTools?: { extractArticle?: () => CleanArticleData | null } })
        | null
        | undefined;
      if (win?.__sepanjTools?.extractArticle) {
        setReaderArticle(win.__sepanjTools.extractArticle());
      } else if (iframe?.contentDocument) {
        setReaderArticle(
          extractCleanArticleFromDocument(
            iframe.contentDocument,
            activeTab.url || window.location.href,
            activeTab.url
          )
        );
      } else if (viewportMainRef.current) {
        setReaderArticle(
          extractCleanArticleFromDocument(
            document,
            window.location.href,
            activeTab.url
          )
        );
      }
    } catch {
      setReaderArticle(null);
    }
    setReaderLoading(false);
  };

  const handleExportArticlePdf = async () => {
    if (!readerArticle) return;
    const bridge = getElectronBridge();
    setExportingPdf(true);
    try {
      if (bridge?.isElectron && bridge.exportCleanPdf) {
        const res = await bridge.exportCleanPdf({
          kind: 'article',
          title: readerArticle.title,
          article: readerArticle,
          footerOptions: pdfFooterOptions,
          lang: language,
        });
        if (res?.ok) {
          showQuickNotice(tr('فایل PDF تمیز با موفقیت ذخیره شد.', 'Clean PDF saved successfully.'));
        } else if (!res?.canceled) {
          showQuickNotice(res?.error || tr('ذخیره PDF با خطا مواجه شد.', 'Failed to save PDF.'));
        }
      } else {
        const ok = printCleanArticleInBrowser(readerArticle, pdfFooterOptions, language);
        if (ok) {
          showQuickNotice(tr('پنجره چاپ / ذخیره به صورت PDF باز شد.', 'Print / Save as PDF window opened.'));
        }
      }
    } finally {
      setExportingPdf(false);
    }
  };

  const refreshSlideSnapperPreview = useCallback(async () => {
    const targetTabId = slideSnapperTabId || activeTabIdRef.current;
    const bridge = getElectronBridge() as CaptureBridge | undefined;
    setSlideSnapperPreviewLoading(true);
    try {
      const canvas = await captureViewportToCanvas({
        tabId: targetTabId,
        bridge,
        viewportEl: viewportMainRef.current,
        preferTabWebContents: true,
        maxWidth: 1600,
      });
      if (canvas) {
        setSlideSnapperPreviewUrl(canvas.toDataURL('image/png'));
      }
    } finally {
      setSlideSnapperPreviewLoading(false);
    }
  }, [slideSnapperTabId]);

  const captureSlideFrameOnce = useCallback(
    async (forceSave: boolean) => {
      const targetTabId = slideSnapperTabId || activeTabIdRef.current;
      const bridge = getElectronBridge() as CaptureBridge | undefined;
      const canvas = await captureViewportToCanvas({
        tabId: targetTabId,
        bridge,
        viewportEl: viewportMainRef.current,
        preferTabWebContents: true,
        maxWidth: 1920,
      });
      if (!canvas) return;

      const cropped = cropCanvasAndComputeDiff(
        canvas,
        slideSnapperCrop,
        lastSlideSigRef.current
      );
      if (!cropped) return;

      const shouldCapture =
        forceSave ||
        lastSlideSigRef.current === null ||
        cropped.diffPercent >= slideSnapperThreshold;

      if (shouldCapture) {
        lastSlideSigRef.current = cropped.signature;
        slideCounterRef.current += 1;
        const item: CapturedSlideItem = {
          id: `slide-${Date.now()}-${slideCounterRef.current}`,
          index: slideCounterRef.current,
          dataUrl: cropped.dataUrl,
          width: cropped.width,
          height: cropped.height,
          diffPercent: cropped.diffPercent,
          capturedAt: Date.now(),
          signature: Array.from(cropped.signature),
          manual: forceSave,
        };
        setSnappedSlides((prev) => [...prev, item].slice(-500));
        if (forceSave) {
          showQuickNotice(
            localizePair(
              `اسلاید شماره ${item.index} ذخیره شد.`,
              `Slide #${item.index} captured.`,
              languageRef.current
            )
          );
        }
      }
    },
    [slideSnapperTabId, slideSnapperCrop, slideSnapperThreshold]
  );

  // Live background Auto Slide-Snapper polling loop
  useEffect(() => {
    if (slideSnapperStatus !== 'watching') return;
    let cancelled = false;
    let timerId: number | null = null;

    const runStep = async () => {
      if (cancelled) return;
      await captureSlideFrameOnce(false).catch(() => {});
      if (!cancelled) {
        timerId = window.setTimeout(runStep, slideSnapperIntervalMs);
      }
    };

    void runStep();

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [slideSnapperStatus, slideSnapperIntervalMs, captureSlideFrameOnce]);

  const handleOpenSlideSnapper = async () => {
    if (!activeTab) return;
    setPowerToolsOpen(false);
    if (slideSnapperStatus === 'idle') {
      setSlideSnapperTabId(activeTab.id);
    }
    setSlideSnapperOpen(true);
    setSlideSnapperPreviewLoading(true);
    try {
      const bridge = getElectronBridge() as CaptureBridge | undefined;
      const canvas = await captureViewportToCanvas({
        tabId: slideSnapperStatus === 'idle' ? activeTab.id : slideSnapperTabId || activeTab.id,
        bridge,
        viewportEl: viewportMainRef.current,
        preferTabWebContents: true,
        maxWidth: 1600,
      });
      if (canvas) {
        setSlideSnapperPreviewUrl(canvas.toDataURL('image/png'));
      }
    } finally {
      setSlideSnapperPreviewLoading(false);
    }
  };

  const handleStartSlideWatching = () => {
    if (!slideSnapperTabId && activeTab) {
      setSlideSnapperTabId(activeTab.id);
    }
    lastSlideSigRef.current = null;
    setSlideSnapperStatus('watching');
    setSlideSnapperOpen(false);
    showQuickNotice(
      tr(
        'شکارچی خودکار اسلاید فعال شد؛ هر بار اسلاید عوض شود عکس ذخیره می‌شود.',
        'Auto Slide-Snapper enabled; a snapshot will be saved whenever the slide changes.'
      )
    );
  };

  const handleDownloadSingleSlide = (slide: CapturedSlideItem) => {
    const ext = slide.dataUrl.startsWith('data:image/webp')
      ? 'webp'
      : slide.dataUrl.startsWith('data:image/jpeg')
        ? 'jpg'
        : 'png';
    const link = document.createElement('a');
    link.href = slide.dataUrl;
    link.download = `sepanj-slide-${String(slide.index).padStart(2, '0')}.${ext}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  // --- Split-Time Mirror & Before-Erase Strip (100% local in-memory study tools) ---
  const captureBeforeEraseSample = useCallback(
    async (targetTabId: string): Promise<PendingStableFrame | null> => {
      const bridge = getElectronBridge() as CaptureBridge | undefined;
      const canvas = await captureViewportToCanvas({
        tabId: targetTabId,
        bridge,
        viewportEl: viewportMainRef.current,
        preferTabWebContents: true,
        maxWidth: 1600,
      });
      if (!canvas) return null;
      const signature = extractLumaSignatureFromCanvas(canvas);
      const dataUrl = encodeCanvasEfficiently(canvas);
      const thumbUrl = buildCompactThumbnailDataUrl(canvas, 240);
      return {
        dataUrl,
        thumbUrl: thumbUrl || dataUrl,
        width: canvas.width,
        height: canvas.height,
        capturedAt: Date.now(),
        signature,
      };
    },
    []
  );

  // Background watcher: advances `pending` on incremental writing, rescues `pending` on sudden erase/slide jump
  useEffect(() => {
    if (!beforeEraseWatching || bossModeActive) return;
    let cancelled = false;
    let timerId: number | null = null;

    const runStep = async () => {
      if (cancelled) return;
      const targetTabId = beforeEraseTabId || activeTabIdRef.current;
      if (targetTabId) {
        try {
          const sample = await captureBeforeEraseSample(targetTabId);
          if (!cancelled && sample) {
            const threshold = SENSITIVITY_THRESHOLDS[beforeEraseSensitivity];
            setBeforeEraseState((prev) => {
              const { state: nextState } = processBeforeEraseFrame(prev, sample, {
                eraseThresholdPercent: threshold,
              });
              return nextState;
            });
          }
        } catch {
          // Ignore transient capture errors
        }
      }
      if (!cancelled) {
        timerId = window.setTimeout(runStep, 2200);
      }
    };

    void runStep();

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [
    beforeEraseWatching,
    bossModeActive,
    beforeEraseTabId,
    beforeEraseSensitivity,
    captureBeforeEraseSample,
  ]);

  const handleFreezeTimeMirrorNow = useCallback(async () => {
    const targetTabId = beforeEraseTabId || activeTabIdRef.current;
    if (!targetTabId || mirrorCapturing) return;
    setMirrorCapturing(true);
    try {
      const sample = await captureBeforeEraseSample(targetTabId);
      if (!sample) return;
      let addedId: string | null = null;
      setBeforeEraseState((prev) => {
        const { state: nextState, added } = appendManualMirrorFrame(prev, sample);
        addedId = added.id;
        return nextState;
      });
      if (addedId) setSelectedMirrorFrameId(addedId);
      setTimeMirrorOpen(true);
      setBeforeEraseOpen(true);
    } finally {
      setMirrorCapturing(false);
    }
  }, [beforeEraseTabId, mirrorCapturing, captureBeforeEraseSample]);

  const handleToggleTimeMirror = useCallback(async () => {
    setPowerToolsOpen(false);
    if (timeMirrorOpen && beforeEraseOpen) {
      setTimeMirrorOpen(false);
      setBeforeEraseOpen(false);
      return;
    }
    const targetTabId = activeTabIdRef.current;
    if (!beforeEraseTabId && targetTabId) {
      setBeforeEraseTabId(targetTabId);
    }
    setBeforeEraseOpen(true);
    setTimeMirrorOpen(true);
    setBeforeEraseWatching(true);
    if (beforeEraseState.frames.length === 0 && targetTabId) {
      setMirrorCapturing(true);
      try {
        const sample = await captureBeforeEraseSample(targetTabId);
        if (sample) {
          let addedId: string | null = null;
          setBeforeEraseState((prev) => {
            if (prev.frames.length > 0) return { ...prev, pending: sample };
            const { state: nextState, added } = appendManualMirrorFrame(prev, sample);
            addedId = added.id;
            return nextState;
          });
          if (addedId) setSelectedMirrorFrameId(addedId);
        }
      } finally {
        setMirrorCapturing(false);
      }
    }
  }, [
    timeMirrorOpen,
    beforeEraseOpen,
    beforeEraseTabId,
    beforeEraseState.frames.length,
    captureBeforeEraseSample,
  ]);
  handleToggleTimeMirrorRef.current = handleToggleTimeMirror;

  const handleToggleBeforeErasePin = useCallback((id: string) => {
    setBeforeEraseState((prev) => ({
      ...prev,
      frames: togglePinBeforeEraseFrame(prev.frames, id),
    }));
  }, []);

  const handleDeleteBeforeEraseFrame = useCallback((id: string) => {
    setBeforeEraseState((prev) => ({
      ...prev,
      frames: removeBeforeEraseFrame(prev.frames, id),
    }));
    setSelectedMirrorFrameId((cur) => (cur === id ? null : cur));
  }, []);

  const handleClearUnpinnedBeforeErase = useCallback(() => {
    setBeforeEraseState((prev) => {
      const kept = clearUnpinnedBeforeEraseFrames(prev.frames);
      setSelectedMirrorFrameId((cur) =>
        cur && kept.some((f) => f.id === cur) ? cur : kept[kept.length - 1]?.id || null
      );
      return { ...prev, frames: kept };
    });
  }, []);

  const handleDownloadBeforeEraseFrame = useCallback((frame: BeforeEraseSnapshot) => {
    const ext = frame.dataUrl.startsWith('data:image/webp')
      ? 'webp'
      : frame.dataUrl.startsWith('data:image/jpeg')
        ? 'jpg'
        : 'png';
    const d = new Date(frame.capturedAt);
    const stamp = `${String(d.getHours()).padStart(2, '0')}-${String(d.getMinutes()).padStart(2, '0')}-${String(d.getSeconds()).padStart(2, '0')}`;
    const link = document.createElement('a');
    link.href = frame.dataUrl;
    link.download = `sepanj-board-${stamp}.${ext}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }, []);

  const handleSendBeforeEraseToSlideSnapper = useCallback(
    (frame: BeforeEraseSnapshot) => {
      slideCounterRef.current += 1;
      const item: CapturedSlideItem = {
        id: `slide-${Date.now()}-${slideCounterRef.current}`,
        index: slideCounterRef.current,
        dataUrl: frame.dataUrl,
        width: frame.width,
        height: frame.height,
        diffPercent: frame.diffPercent,
        capturedAt: frame.capturedAt,
        signature: frame.signature,
        manual: true,
      };
      setSnappedSlides((prev) => [...prev, item].slice(-500));
      showQuickNotice(
        localizePair(
          `تصویر تخته به عنوان اسلاید #${item.index} به شکارچی اسلاید ارسال شد.`,
          `Board frame sent to Slide Snapper as slide #${item.index}.`,
          languageRef.current
        )
      );
    },
    []
  );

  const handleExportSlidesPdf = async () => {
    if (snappedSlides.length === 0) return;
    const bridge = getElectronBridge();
    const watchedTab = slideSnapperTabId
      ? state.tabs.find((t) => t.id === slideSnapperTabId)
      : activeTab;
    const title = watchedTab?.title
      ? tr(`اسلایدهای ${watchedTab.title}`, `${watchedTab.title} Slides`)
      : tr('آلبوم اسلایدهای کلاس', 'Class Slides Album');
    setExportingPdf(true);
    setSlidePdfProgress({ done: 0, total: snappedSlides.length });
    try {
      const optimized = await optimizeSlidesForPdf(
        snappedSlides,
        slidePdfCompression,
        (done, total) => setSlidePdfProgress({ done, total })
      );
      if (optimized.slides.length === 0) return;

      if (bridge?.isElectron && bridge.exportCleanPdf) {
        const res = await bridge.exportCleanPdf({
          kind: 'slides',
          title,
          slides: optimized.slides,
          footerOptions: pdfFooterOptions,
          lang: language,
        });
        if (res?.ok) {
          const finalBytes = res.fileSizeBytes ?? optimized.optimizedBytes;
          const savedPct =
            optimized.originalBytes > 0
              ? Math.max(0, Math.round((1 - finalBytes / optimized.originalBytes) * 100))
              : 0;
          showQuickNotice(
            tr(
              `آلبوم PDF با ${optimized.slides.length} اسلاید ذخیره شد (${formatBytes(finalBytes)}${savedPct >= 5 ? ` • ${savedPct}٪ کاهش حجم` : ''}).`,
              `PDF album saved with ${optimized.slides.length} slides (${formatBytes(finalBytes)}${savedPct >= 5 ? ` • ${savedPct}% smaller` : ''}).`
            )
          );
        } else if (!res?.canceled) {
          showQuickNotice(
            res?.error || tr('ساخت فایل PDF اسلایدها ناموفق بود.', 'Failed to create slides PDF.')
          );
        }
      } else {
        const ok = printSlidesInBrowser(title, optimized.slides, pdfFooterOptions, language);
        if (ok) {
          showQuickNotice(
            tr(
              `پنجره ذخیره آلبوم PDF با ${optimized.slides.length} اسلاید بهینه‌شده باز شد.`,
              `Optimized slides PDF export window opened (${optimized.slides.length} slides).`
            )
          );
        }
      }
    } finally {
      setSlidePdfProgress(null);
      setExportingPdf(false);
    }
  };

  const handleToggleFreezeCamera = () => {
    const nextPolicy: CameraPolicy = state.cameraPolicy === 'freeze' ? 'allow' : 'freeze';
    setState((p) => ({ ...p, cameraPolicy: nextPolicy }));
    showQuickNotice(
      nextPolicy === 'freeze'
        ? tr(
            'وبکم روی فریم فعلی به‌صورت طبیعی فریز شد.',
            'Webcam naturally frozen on the current frame.'
          )
        : tr(
            'تصویر وبکم به حالت زنده و عادی برگشت.',
            'Webcam returned to live feed.'
          )
    );
  };

  const handleStopReplayBuffering = useCallback(() => {
    const activeReplayTab = replayTabIdRef.current;
    replayControllerRef.current?.stop();
    replayControllerRef.current = null;
    setReplayTabId(null);
    replayTabIdRef.current = null;
    setReplaySegments([]);
    setReplayHasLiveAudio(false);
    if (activeReplayTab) {
      setTabToolsById((prev) => {
        const cur = prev[activeReplayTab];
        if (!cur) return prev;
        return { ...prev, [activeReplayTab]: { ...cur, audioTap: false } };
      });
      getElectronBridge()?.updateTabTools?.(activeReplayTab, { audioTap: false }).catch(() => {});
    }
  }, []);

  const handleStartReplayBuffering = async () => {
    if (!activeTab || replayStartingRef.current) return;
    replayStartingRef.current = true;
    const targetTabId = activeTab.id;
    try {
      if (replayControllerRef.current) {
        handleStopReplayBuffering();
      }
      handleUpdateTabTools({ audioTap: true }, targetTabId);
      const bridge = getElectronBridge();
      const controller = await startClassReplayBuffer({
        tabId: targetTabId,
        bridge: (bridge as CaptureBridge | null) || null,
        getViewportEl: () => viewportMainRef.current,
        maxDurationSeconds: state.performance.replayDurationSeconds,
        fps: state.performance.replayFps,
        maxWidth: state.performance.replayMaxWidth,
        onSegmentsChange: (segs, liveAudio) => {
          setReplaySegments(segs);
          setReplayHasLiveAudio(liveAudio);
        },
        onError: (msg) => {
          replayControllerRef.current = null;
          setReplayTabId(null);
          replayTabIdRef.current = null;
          handleUpdateTabTools({ audioTap: false }, targetTabId);
          showQuickNotice(msg);
        },
      });
      if (controller) {
        replayControllerRef.current = controller;
        replayTabIdRef.current = targetTabId;
        setReplayTabId(targetTabId);
        setReplayHasLiveAudio(false);
      } else {
        handleUpdateTabTools({ audioTap: false }, targetTabId);
      }
    } finally {
      replayStartingRef.current = false;
    }
  };

  const handleOpenClassReplay = async () => {
    setPowerToolsOpen(false);
    setReplayModalOpen(true);
    if (replayControllerRef.current) {
      await replayControllerRef.current.flushCurrentSegment().catch(() => {});
    }
  };

  const handleToggleBossMode = () => {
    const bridge = getElectronBridge();
    if (!bossModeActive) {
      const currentTab =
        state.tabs.find((t) => t.id === state.activeTabId) || state.tabs[0];
      const needTempSafe =
        state.bossMode.switchToSafeTab &&
        (!currentTab || currentTab.url !== 'sepanj://newtab');
      const safeTab = needTempSafe ? createNewTab('sepanj://newtab', tr('تب جدید', 'New Tab'), false) : null;
      const shouldMute = Boolean(
        state.bossMode.muteActiveAudio && currentTab && !currentTab.muted
      );

      bossRestoreRef.current = {
        prevActiveTabId: state.activeTabId,
        prevSplitTabId: state.splitTabId,
        tempSafeTabId: safeTab?.id || null,
        didMuteOnEntry: shouldMute,
        mutedTabId: shouldMute && currentTab ? currentTab.id : null,
      };

      setPowerToolsOpen(false);
      setCameraMenuOpen(false);
      setPasswordPopoverOpen(false);
      setSiteInfoOpen(false);
      setActiveUtility(null);
      setReplayModalOpen(false);
      setSlideSnapperOpen(false);
      setSettingsOpen(false);
      setAssetGrabberOpen(false);
      setReaderOpen(false);
      setHelpModalOpen(false);
      setSepanjStoreOpen(false);
      setActiveStoreAppId(null);
      setActiveExtensionPopup(null);

      if (shouldMute && currentTab) {
        bridge?.setTabMuted?.(currentTab.id, true).catch(() => {});
      }
      if (safeTab) {
        bridge?.selectTab?.(safeTab.id).catch(() => {});
      }

      setState((prev) => ({
        ...prev,
        tabs: [
          ...prev.tabs.map((t) =>
            shouldMute && currentTab && t.id === currentTab.id ? { ...t, muted: true } : t
          ),
          ...(safeTab ? [safeTab] : []),
        ],
        activeTabId: safeTab ? safeTab.id : prev.activeTabId,
        splitTabId: state.bossMode.switchToSafeTab ? null : prev.splitTabId,
      }));
      setBossModeActive(true);
      return;
    }

    const snap = bossRestoreRef.current;
    bossRestoreRef.current = null;
    if (snap?.didMuteOnEntry && snap.mutedTabId) {
      bridge?.setTabMuted?.(snap.mutedTabId, false).catch(() => {});
    }
    if (snap?.tempSafeTabId) {
      bridge?.closeTab?.(snap.tempSafeTabId).catch(() => {});
    }

    const cur = stateRef.current;
    const cleanedPreview = cur.tabs.filter(
      (t) => !snap?.tempSafeTabId || t.id !== snap.tempSafeTabId
    );
    const prevExistsInCur = Boolean(
      snap?.prevActiveTabId && cleanedPreview.some((t) => t.id === snap.prevActiveTabId)
    );
    const restoredActiveId = prevExistsInCur
      ? snap!.prevActiveTabId
      : cleanedPreview[0]?.id || null;
    const fallbackNewTab =
      cleanedPreview.length === 0 ? createNewTab('sepanj://newtab', tr('تب جدید', 'New Tab'), false) : null;

    setState((prev) => {
      const cleanedTabs = prev.tabs
        .filter((t) => !snap?.tempSafeTabId || t.id !== snap.tempSafeTabId)
        .map((t) =>
          snap?.didMuteOnEntry && snap.mutedTabId && t.id === snap.mutedTabId
            ? { ...t, muted: false }
            : t
        );
      const safeList =
        cleanedTabs.length > 0
          ? cleanedTabs
          : [fallbackNewTab || createNewTab('sepanj://newtab', tr('تب جدید', 'New Tab'), false)];
      const prevExists = Boolean(
        snap?.prevActiveTabId && safeList.some((t) => t.id === snap.prevActiveTabId)
      );
      const nextActiveId = prevExists ? snap!.prevActiveTabId : safeList[0].id;
      const splitExists = Boolean(
        snap?.prevSplitTabId &&
          snap.prevSplitTabId !== nextActiveId &&
          safeList.some((t) => t.id === snap.prevSplitTabId)
      );
      return {
        ...prev,
        tabs: safeList,
        activeTabId: nextActiveId,
        splitTabId: splitExists ? snap!.prevSplitTabId : prev.splitTabId,
      };
    });
    const targetToSelect = restoredActiveId || fallbackNewTab?.id || null;
    if (targetToSelect) {
      bridge?.selectTab?.(targetToSelect).catch(() => {});
    }
    setBossModeActive(false);
  };

  const handleStopReplayBufferingRef = useRef(handleStopReplayBuffering);
  handleStopReplayBufferingRef.current = handleStopReplayBuffering;
  const handleToggleBossModeRef = useRef(handleToggleBossMode);
  handleToggleBossModeRef.current = handleToggleBossMode;

  const handleReclaimMemoryNow = async (): Promise<{ sleptCount: number }> => {
    const cur = stateRef.current;
    const farFuture = Date.now() + 365 * 24 * 60 * 60_000;
    const ctx = {
      activeTabId: cur.activeTabId,
      splitTabId: cur.splitTabId,
      watchedSlideTabId: slideSnapperStatus !== 'idle' ? slideSnapperTabId : null,
      replayTabId: replayTabIdRef.current,
      autoSleepMinutes: 1,
    };
    const toSleep = cur.tabs.filter((t) => shouldAutoSleepTab(t, farFuture, ctx));
    const bridge = getElectronBridge();
    if (toSleep.length > 0) {
      const sleepSet = new Set(toSleep.map((t) => t.id));
      for (const tab of toSleep) {
        bridge?.sleepTab?.(tab.id).catch(() => {});
      }
      setState((prev) => ({
        ...prev,
        tabs: prev.tabs.map((t) => (sleepSet.has(t.id) ? { ...t, sleeping: true } : t)),
      }));
    }
    await bridge?.reclaimMemory?.().catch(() => {});
    return { sleptCount: toSleep.length };
  };

  const handleTriggerWidget = (widgetId: ToolbarWidgetId) => {
    switch (widgetId) {
      case 'camera':
        handleQuickToggleLoadingCamera();
        break;
      case 'mic':
        handleQuickToggleNoisyMic();
        break;
      case 'extensions':
      case 'scratchpad':
      case 'timer':
      case 'translate':
      case 'downloads':
      case 'bookmarks':
      case 'history':
      case 'sessions':
        setActiveUtility((cur) => (cur === widgetId ? null : widgetId));
        break;
      case 'always-on-top':
        void handleToggleMiniFloatingMode();
        break;
      case 'find':
        setFindBarOpen((v) => !v);
        break;
      case 'screenshot':
        handleCaptureScreenshot();
        break;
      case 'screen-record':
        void handleToggleScreenRecording();
        break;
      case 'split-view':
        handleToggleSplitView();
        break;
      case 'force-dark':
        setState((p) => ({ ...p, forceDark: !p.forceDark }));
        break;
      case 'theme':
        setState((p) => ({ ...p, theme: p.theme === 'dark' ? 'light' : 'dark' }));
        break;
      case 'zoom':
        handleAdjustActiveZoom(activeTab && activeTab.zoom >= 1.4 ? 'reset' : 0.1);
        break;
      case 'mute-tab':
        handleToggleActiveTabMute();
        break;
      case 'copy-url':
        handleCopyActiveUrl();
        break;
      case 'home':
        if (activeTab) handleNavigate(activeTab.id, 'sepanj://newtab');
        break;
      case 'fullscreen':
        handleToggleFullscreen();
        break;
      case 'zen-mode':
        setActiveUtility(null);
        setState((p) => ({ ...p, sidebarCollapsed: !p.sidebarCollapsed }));
        break;
      case 'clear-cache':
        handleQuickClearCache();
        break;
      case 'passwords':
        handleOpenSettingsTab('passwords');
        break;
      case 'privacy-shield':
        setState((p) => ({
          ...p,
          privacy: {
            ...p.privacy,
            adAndTrackerBlocking: !p.privacy.adAndTrackerBlocking,
          },
        }));
        break;
      case 'data-saver':
        setState((p) => ({
          ...p,
          privacy: {
            ...p.privacy,
            dataSaverEnabled: !p.privacy.dataSaverEnabled,
          },
        }));
        break;
      case 'unlock-copy': {
        const nextUnlock = !getTabTools(activeTab?.id).unlockCopy;
        handleUpdateTabTools({ unlockCopy: nextUnlock });
        showQuickNotice(
          nextUnlock
            ? tr('آزادسازی کپی، انتخاب متن و راست‌کلیک برای این تب فعال شد.', 'Copy, text selection, and right-click unlocked for this tab.')
            : tr('آزادسازی کپی برای این تب خاموش شد.', 'Copy unlock turned off for this tab.')
        );
        break;
      }
      case 'element-zapper': {
        const nextZap = !getTabTools(activeTab?.id).zapperActive;
        handleUpdateTabTools({ zapperActive: nextZap });
        break;
      }
      case 'video-booster':
        setPowerToolsOpen((v) => !v);
        break;
      case 'timer-boost': {
        const curSpd = getTabTools(activeTab?.id).timerSpeed;
        const cycle = [1, 2, 5, 10];
        const nextSpd = cycle[(cycle.indexOf(curSpd) + 1) % cycle.length];
        handleUpdateTabTools({ timerSpeed: nextSpd });
        showQuickNotice(
          nextSpd === 1
            ? tr('سرعت تایمرهای این تب به حالت عادی برگشت.', 'Tab timer speed returned to normal.')
            : tr(`سرعت تایمرهای این تب روی ${nextSpd}x قرار گرفت.`, `Tab timer speed set to ${nextSpd}x.`)
        );
        break;
      }
      case 'asset-grabber':
        void handleOpenAssetGrabber();
        break;
      case 'network-stutter': {
        const curMode = getTabTools(activeTab?.id).networkStutter;
        const cycle: NetworkStutterMode[] = ['off', 'slow-2g', 'unstable', 'offline'];
        const nextMode = cycle[(cycle.indexOf(curMode) + 1) % cycle.length];
        handleUpdateTabTools({ networkStutter: nextMode });
        const nextLabel = tr(NETWORK_STUTTER_LABELS[nextMode], NETWORK_STUTTER_LABELS_EN[nextMode]);
        showQuickNotice(
          nextMode === 'off'
            ? tr('اینترنت این تب به سرعت واقعی برگشت.', 'Tab network speed returned to normal.')
            : tr(
                `حالت اینترنت ساختگی فقط برای این تب: ${nextLabel}`,
                `Simulated network mode (this tab only): ${nextLabel}`
              )
        );
        break;
      }
      case 'volume-boost': {
        const curBoost = getTabTools(activeTab?.id).volumeBoost || 100;
        const cycle = [100, 175, 250, 400];
        const nextBoost = cycle[(cycle.indexOf(curBoost) + 1) % cycle.length];
        handleUpdateTabTools({ volumeBoost: nextBoost });
        showQuickNotice(
          nextBoost === 100
            ? tr('تقویت صدای این تب به ۱۰۰٪ (عادی) برگشت.', 'Tab volume boost reset to 100% (normal).')
            : tr(`صدای این تب به ${nextBoost}% تقویت شد.`, `Tab audio boosted to ${nextBoost}%.`)
        );
        break;
      }
      case 'voice-clarity': {
        const nextClarity = !getTabTools(activeTab?.id).voiceClarity;
        handleUpdateTabTools({ voiceClarity: nextClarity });
        showQuickNotice(
          nextClarity
            ? tr('شفاف‌ساز صدای استاد (Voice Clarity) برای این تب فعال شد.', 'Voice Clarity EQ enabled for this tab.')
            : tr('شفاف‌ساز صدای استاد خاموش شد.', 'Voice Clarity EQ disabled.')
        );
        break;
      }
      case 'clean-reader':
        void handleOpenCleanReader();
        break;
      case 'slide-snapper':
        void handleOpenSlideSnapper();
        break;
      case 'time-mirror':
        void handleToggleTimeMirror();
        break;
      case 'class-replay':
        void handleOpenClassReplay();
        break;
      case 'boss-mode':
        handleToggleBossMode();
        break;
    }
  };

  const isWidgetActive = (widgetId: ToolbarWidgetId): boolean => {
    switch (widgetId) {
      case 'camera':
        return isCameraEffectActive || state.cameraPolicy === 'deny';
      case 'mic':
        return isMicNoisy;
      case 'extensions':
      case 'scratchpad':
      case 'timer':
      case 'translate':
      case 'downloads':
      case 'bookmarks':
      case 'history':
      case 'sessions':
        return activeUtility === widgetId;
      case 'always-on-top':
        return miniModeActive;
      case 'find':
        return findBarOpen;
      case 'screen-record':
        return recordingStatus !== 'idle';
      case 'split-view':
        return Boolean(splitTab);
      case 'force-dark':
        return state.forceDark;
      case 'theme':
        return state.theme === 'dark';
      case 'zoom':
        return Boolean(activeTab && activeTab.zoom !== 1);
      case 'mute-tab':
        return Boolean(activeTab?.muted);
      case 'copy-url':
        return copiedPageUrl;
      case 'fullscreen':
        return isFullscreen;
      case 'zen-mode':
        return state.sidebarCollapsed && !activeUtility;
      case 'privacy-shield':
        return state.privacy.adAndTrackerBlocking;
      case 'data-saver':
        return Boolean(state.privacy.dataSaverEnabled);
      case 'unlock-copy':
        return getTabTools(activeTab?.id).unlockCopy;
      case 'element-zapper':
        return getTabTools(activeTab?.id).zapperActive;
      case 'video-booster':
        return getTabTools(activeTab?.id).videoSpeed !== 1 || powerToolsOpen;
      case 'timer-boost':
        return getTabTools(activeTab?.id).timerSpeed > 1;
      case 'asset-grabber':
        return assetGrabberOpen;
      case 'network-stutter':
        return getTabTools(activeTab?.id).networkStutter !== 'off';
      case 'volume-boost':
        return (getTabTools(activeTab?.id).volumeBoost || 100) > 100;
      case 'voice-clarity':
        return getTabTools(activeTab?.id).voiceClarity;
      case 'clean-reader':
        return readerOpen;
      case 'slide-snapper':
        return slideSnapperStatus !== 'idle' || slideSnapperOpen;
      case 'time-mirror':
        return timeMirrorOpen || beforeEraseWatching;
      case 'class-replay':
        return Boolean(replayTabId) || replayModalOpen;
      case 'boss-mode':
        return bossModeActive;
      default:
        return false;
    }
  };

  const getWidgetTooltip = (widgetId: ToolbarWidgetId): string => {
    const meta = getLocalizedWidgetMeta(widgetId, language);
    const tools = getTabTools(activeTab?.id);
    const camMeta = getLocalizedCameraPolicyMeta(state.cameraPolicy, language);
    const micLabel = getLocalizedMicPresetLabel(state.micIntensity, language);
    switch (widgetId) {
      case 'camera':
        return isCameraEffectActive
          ? tr(`افکت دوربین فعال: ${camMeta?.label}`, `Camera effect active: ${camMeta?.label}`)
          : tr(
              'افکت زنده دوربین (لودینگ / تار / پیکسلی / نویز / فریز طبیعی)',
              'Live camera effects (Loading / Low-res / Pixelated / Noisy / Freeze)'
            );
      case 'mic':
        return isMicNoisy
          ? tr(`خش‌خش میکروفون فعال (${micLabel})`, `Mic static active (${micLabel})`)
          : tr('خش‌خش میکروفون حین تماس', 'Microphone static during calls');
      case 'zoom':
        return tr(
          `بزرگ‌نمایی صفحه (${Math.round((activeTab?.zoom || 1) * 100)}٪)`,
          `Page zoom (${Math.round((activeTab?.zoom || 1) * 100)}%)`
        );
      case 'mute-tab':
        return activeTab?.muted
          ? tr('وصل صدای تب فعال', 'Unmute active tab')
          : tr('قطع صدای تب فعال', 'Mute active tab');
      case 'privacy-shield':
        return state.privacy.adAndTrackerBlocking
          ? tr('مسدودساز تبلیغات و ردیاب‌ها فعال است', 'Ad & tracker blocker is on')
          : tr('فعال‌سازی مسدودساز تبلیغات و ردیاب‌ها', 'Enable ad & tracker blocker');
      case 'data-saver':
        return state.privacy.dataSaverEnabled
          ? tr('بهینه‌سازی مصرف اینترنت (Data Saver) فعال است', 'Data Saver is on')
          : tr('فعال‌سازی بهینه‌سازی مصرف اینترنت (Data Saver)', 'Enable Data Saver');
      case 'screen-record':
        return recordingStatus === 'recording'
          ? tr(
              `در حال ضبط صفحه (${formatRecordingDuration(recordingSeconds)}) — کلیک برای توقف و ذخیره`,
              `Recording screen (${formatRecordingDuration(recordingSeconds)}) — click to stop & save`
            )
          : recordingStatus === 'paused'
            ? tr(
                `ضبط صفحه در حالت مکث (${formatRecordingDuration(recordingSeconds)})`,
                `Screen recording paused (${formatRecordingDuration(recordingSeconds)})`
              )
            : tr(
                'ضبط مخفی صفحه مرورگر، کل لپتاپ و پنجره برنامه‌ها (بدون اطلاع)',
                'Stealth recording for browser, full laptop screen, or external apps'
              );
      case 'unlock-copy':
        return tools.unlockCopy
          ? tr('آزادسازی کپی و راست‌کلیک در این تب فعال است', 'Copy & right-click unlock is on for this tab')
          : tr('آزادسازی کپی، انتخاب متن و راست‌کلیک', 'Unlock copy, selection & right-click');
      case 'element-zapper':
        return tools.zapperActive
          ? tr('حذف‌کننده مزاحم فعال است (روی هر المانی کلیک کنید)', 'Element zapper active (click any element)')
          : tr('حذف‌کننده مزاحم‌های صفحه (Zapper)', 'Element Zapper (remove overlays)');
      case 'video-booster':
        return tr(
          `کنترل سرعت زوری ویدیو (فعلی: ${tools.videoSpeed}x) و پنجره شناور PiP`,
          `Forced video speed (${tools.videoSpeed}x) & floating PiP`
        );
      case 'timer-boost':
        return tools.timerSpeed > 1
          ? tr(`شتاب‌دهنده تایمر فعال است (${tools.timerSpeed}x)`, `Timer boost active (${tools.timerSpeed}x)`)
          : tr('شتاب‌دهنده تایمرهای انتظار سایت (تا 10x)', 'Countdown timer accelerator (up to 10x)');
      case 'asset-grabber':
        return tr('استخراج عکس‌ها، PDFها، ویدیو و لینک‌های صفحه', 'Extract images, PDFs, media & links');
      case 'network-stutter': {
        const stutterLabel = tr(NETWORK_STUTTER_LABELS[tools.networkStutter], NETWORK_STUTTER_LABELS_EN[tools.networkStutter]);
        return tools.networkStutter !== 'off'
          ? tr(
              `اینترنت ساختگی این تب: ${stutterLabel}`,
              `Simulated network: ${stutterLabel}`
            )
          : tr('اینترنت کُند ساختگی (فقط روی همین تب)', 'Simulated slow network (this tab only)');
      }
      case 'volume-boost':
        return tr(
          `تقویت صدای همین تب (فعلی: ${tools.volumeBoost || 100}% — کلیک برای تغییر تا ۴۰۰٪)`,
          `Tab volume boost (${tools.volumeBoost || 100}% — click to cycle up to 400%)`
        );
      case 'voice-clarity':
        return tools.voiceClarity
          ? tr('شفاف‌ساز صدای استاد (Voice Clarity) فعال است', 'Voice Clarity EQ is on')
          : tr('فعال‌سازی شفاف‌ساز صدای استاد (Voice Clarity EQ)', 'Enable Voice Clarity EQ');
      case 'clean-reader':
        return tr('مقاله‌خوان تمیز (حذف تبلیغات) و خروجی PDF', 'Clean reader (ad-free) & PDF export');
      case 'slide-snapper':
        return slideSnapperStatus !== 'idle'
          ? tr(
              `شکارچی خودکار اسلاید (${snappedSlides.length} اسلاید ثبت‌شده)`,
              `Auto Slide-Snapper (${snappedSlides.length} captured)`
            )
          : tr(
              'شکارچی خودکار اسلاید و تخته استاد + خروجی PDF',
              'Auto Slide-Snapper + PDF album export'
            );
      case 'time-mirror':
        return beforeEraseWatching
          ? tr(
              `آینه زمان و نجات تخته قبل از پاک شدن (${beforeEraseState.frames.length} فریم)`,
              `Split-Time Mirror & Before-Erase (${beforeEraseState.frames.length} frames)`
            )
          : tr(
              'آینه زمان روی یک تب و تاریخچه قبل از پاک شدن تخته (Alt+Shift+M)',
              'Split-Time Mirror & Before-Erase Strip (Alt+Shift+M)'
            );
      case 'class-replay':
        return replayTabId
          ? tr(
              `بازپخش کلاس فعال است (${Math.round(sumReplayDurationMs(replaySegments) / 1000)} ثانیه در رم)`,
              `Class replay active (${Math.round(sumReplayDurationMs(replaySegments) / 1000)}s buffered)`
            )
          : tr(
              'بازپخش چند لحظه قبل کلاس (تصویر + صدا)',
              'Class instant replay buffer (video + audio)'
            );
      case 'boss-mode':
        return tr('حالت امن اشتراک‌گذاری صفحه / کلید وحشت (F9)', 'Screen-share safe mode / Boss key (F9)');
      case 'sessions':
        return tr(
          `تب‌های بسته‌شده (${(state.closedTabs || []).length}) و نشست‌های ذخیره‌شده`,
          `Closed tabs (${(state.closedTabs || []).length}) & saved sessions`
        );
      case 'always-on-top':
        return miniModeActive
          ? tr(
              'بازگشت از پنجره شناور کوچک به نمای کامل (Alt+Shift+P)',
              'Exit Always-on-Top Mini Window (Alt+Shift+P)'
            )
          : tr(
              'تبدیل به پنجره شناور کوچک همیشه‌رو (Alt+Shift+P)',
              'Switch to Always-on-Top Mini Window (Alt+Shift+P)'
            );
      default:
        return meta?.label || widgetId;
    }
  };

  const activeOriginKey = getSiteOriginKey(activeTab?.url || '');
  const activeTabTools = getTabTools(activeTab?.id);
  const activePowerToolsCount =
    countActivePowerTools(activeTabTools) +
    (slideSnapperStatus !== 'idle' ? 1 : 0) +
    (timeMirrorOpen || beforeEraseWatching ? 1 : 0) +
    (replayTabId ? 1 : 0);
  const activeOriginPasswords = state.savedPasswords.filter((p) => p.origin === activeOriginKey);
  const pinnedExtensions = state.extensions.filter((e) => e.pinned);

  // Tabs rendered in the primary stack (keep non-sleeping tabs mounted so switching tabs NEVER reloads!)
  const primaryStackTabs = state.tabs.filter(
    (t) => t.id === activeTab.id || (!t.sleeping && t.id !== splitTab?.id && !isElectron)
  );
  const nativeWebViewActive = Boolean(
    isElectron &&
      ((usesNativeWebView(activeTab) && !activeTab?.sleeping) ||
        (splitTab && usesNativeWebView(splitTab) && !splitTab.sleeping))
  );

  return (
    <LanguageProvider
      language={language}
      additionalLanguagesEnabled={additionalLanguagesEnabled}
      onChangeLanguage={(next) => setState((p) => ({ ...p, language: next }))}
      onChangeAdditionalLanguagesEnabled={(enabled) =>
        setState((p) => ({
          ...p,
          additionalLanguagesEnabled: enabled,
          language: normalizeBrowserLanguage(p.language, enabled),
        }))
      }
    >
    <div
      dir="ltr"
      onDragOver={(e) => {
        if (e.dataTransfer?.types?.includes('Files')) {
          e.preventDefault();
        }
      }}
      onDrop={(e) => {
        if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
          e.preventDefault();
          handleOpenLocalFiles(e.dataTransfer.files, activeTab?.id);
        }
      }}
      className={
        miniModeActive && !isElectron
          ? 'fixed inset-0 m-auto flex h-[min(460px,92dvh)] w-[min(520px,95vw)] overflow-hidden rounded-2xl border-2 border-indigo-500/50 bg-[#F5F6F8] dark:bg-[#111318] text-slate-900 dark:text-slate-100 shadow-2xl'
          : 'flex h-[100dvh] w-screen overflow-hidden bg-[#F5F6F8] dark:bg-[#111318] text-slate-900 dark:text-slate-100'
      }
    >
      <input
        ref={filePickerInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleOpenLocalFiles(e.target.files, activeTab?.id);
          }
          e.target.value = '';
        }}
      />
      <WelcomeSplash visible={showWelcome} onFinish={() => setShowWelcome(false)} />

      {/* Left Collapsible Vertical Sidebar (Hidden in Compact Mini Floating Mode) */}
      {!miniModeActive && (
      <Sidebar
        tabs={state.tabs}
        tabGroups={state.tabGroups || []}
        workspaces={workspaces}
        activeWorkspaceId={activeWorkspaceId}
        activeTabId={state.activeTabId}
        splitTabId={state.splitTabId}
        collapsed={state.sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        bossModeActive={bossModeActive}
        nativeWebViewActive={nativeWebViewActive}
        onOverlayOpenChange={setSidebarOverlayOpen}
        sidebarWidgets={state.toolbarLayout.sidebar}
        activeDownloadsCount={downloads.filter((d) => d.state === 'progressing').length}
        isWidgetActive={isWidgetActive}
        getWidgetTooltip={getWidgetTooltip}
        onTriggerWidget={handleTriggerWidget}
        onToggleCollapse={() =>
          setState((p) => ({ ...p, sidebarCollapsed: !p.sidebarCollapsed }))
        }
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onSelectTab={handleSelectTab}
        onNewTab={handleNewTab}
        onCloseTab={handleCloseTab}
        onTogglePin={(id) =>
          setState((p) => ({
            ...p,
            tabs: p.tabs.map((t) => (t.id === id ? { ...t, pinned: !t.pinned } : t)),
          }))
        }
        onToggleMute={(id) => {
          const cur = state.tabs.find((t) => t.id === id);
          const nextMuted = !cur?.muted;
          getElectronBridge()?.setTabMuted?.(id, nextMuted).catch(() => {});
          setState((p) => ({
            ...p,
            tabs: p.tabs.map((t) => (t.id === id ? { ...t, muted: nextMuted } : t)),
          }));
        }}
        onToggleSleep={(id) => {
          const cur = state.tabs.find((t) => t.id === id);
          const nextSleeping = !cur?.sleeping;
          if (nextSleeping) {
            getElectronBridge()?.sleepTab?.(id).catch(() => {});
            if (id === slideSnapperTabId && slideSnapperStatus === 'watching') {
              setSlideSnapperStatus('paused');
              showQuickNotice(
                tr(
                  'تب تحت نظر به خواب رفت؛ شکارچی اسلاید موقتاً متوقف شد.',
                  'Watched tab went to sleep; Slide-Snapper paused.'
                )
              );
            }
            if (id === replayTabIdRef.current) {
              handleStopReplayBuffering();
            }
          } else {
            getElectronBridge()?.wakeTab?.(id).catch(() => {});
          }
          setState((p) => ({
            ...p,
            tabs: p.tabs.map((t) =>
              t.id === id ? { ...t, sleeping: nextSleeping } : t
            ),
          }));
        }}
        onOpenInSplit={(id) =>
          setState((p) => ({
            ...p,
            splitTabId: id === p.activeTabId ? p.splitTabId : id,
          }))
        }
        onDuplicateTab={(id) => {
          const orig = state.tabs.find((t) => t.id === id);
          if (!orig) return;
          const copy = createNewTab(orig.url, orig.title, false);
          if (orig.groupId) copy.groupId = orig.groupId;
          setState((p) => ({
            ...p,
            tabs: [...p.tabs, copy],
            activeTabId: copy.id,
          }));
        }}
        onOpenInFloatingMiniWindow={(id) => {
          void handleToggleMiniFloatingMode(id);
        }}
        onOpenSettings={() => handleOpenSettingsTab('toolbar')}
        onSelectWorkspace={handleSelectWorkspace}
        onCreateWorkspace={handleCreateWorkspace}
        onDeleteWorkspace={handleDeleteWorkspace}
        onCreateTabGroup={handleCreateTabGroup}
        onAssignTabToGroup={handleAssignTabToGroup}
        onToggleGroupCollapsed={handleToggleGroupCollapsed}
        onUpdateTabGroup={handleUpdateTabGroup}
        onUngroupTabGroup={handleUngroupTabGroup}
        onCloseTabGroup={handleCloseTabGroup}
      />
      )}

      {/* Collapsible Sidebar Utility Drawer */}
      <UtilityDrawer
        activeUtility={activeUtility}
        scratchpad={state.scratchpad}
        onChangeScratchpad={(val) => setState((p) => ({ ...p, scratchpad: val }))}
        translateInput={translateInput}
        translateTrigger={translateTrigger}
        onChangeTranslateInput={setTranslateInput}
        downloads={downloads}
        onPauseDownload={(id) => {
          getElectronBridge()?.pauseDownload?.(id).catch(() => {});
          setDownloads((p) =>
            p.map((d) => (d.id === id ? { ...d, state: 'paused' } : d))
          );
        }}
        onResumeDownload={(id) => {
          getElectronBridge()?.resumeDownload?.(id).catch(() => {});
          setDownloads((p) =>
            p.map((d) => (d.id === id ? { ...d, state: 'progressing' } : d))
          );
        }}
        onCancelDownload={(id) => {
          getElectronBridge()?.cancelDownload?.(id).catch(() => {});
          setDownloads((p) =>
            p.map((d) => (d.id === id ? { ...d, state: 'cancelled' } : d))
          );
        }}
        bookmarks={state.bookmarks}
        onRemoveBookmark={(id) =>
          setState((p) => ({
            ...p,
            bookmarks: p.bookmarks.filter((b) => b.id !== id),
          }))
        }
        history={state.history}
        onClearHistory={() => setState((p) => ({ ...p, history: [] }))}
        extensions={state.extensions}
        onAddExtension={(ext: ExtensionItem) =>
          setState((p) => ({
            ...p,
            extensions: [ext, ...p.extensions.filter((e) => e.id !== ext.id)],
          }))
        }
        onToggleExtension={handleToggleExtension}
        onRemoveExtension={handleRemoveExtension}
        onOpenExtensionPopup={handleOpenExtensionPopup}
        onTogglePinExtension={handleTogglePinExtension}
        onInstallExtensionFromStore={
          isElectron
            ? async (input: string) => {
                const res = await getElectronBridge()?.installExtensionFromWebStore?.(input);
                if (res?.ok) return { ok: true };
                return { ok: false, error: res?.error || tr('دانلود افزونه ناموفق بود.', 'Failed to download extension.') };
              }
            : undefined
        }
        onInstallExtensionFromCrxDialog={
          isElectron
            ? async () => {
                const res = await getElectronBridge()?.installExtensionFromCrxDialog?.();
                if (res?.ok || res?.canceled) return { ok: true };
                return { ok: false, error: res?.error || tr('نصب فایل CRX ناموفق بود.', 'Failed to install CRX file.') };
              }
            : undefined
        }
        onLoadUnpackedExtension={
          isElectron
            ? async () => {
                const res = await getElectronBridge()?.loadUnpackedExtension?.();
                if (res?.ok || res?.canceled) return { ok: true };
                return { ok: false, error: res?.error || tr('بارگذاری پوشه افزونه ناموفق بود.', 'Failed to load unpacked extension.') };
              }
            : undefined
        }
        onOpenSepanjStore={(initialTab = 'store') => {
          setSepanjStoreTab(initialTab);
          setSepanjStoreOpen(true);
        }}
        nationalInternetMode={Boolean(state.privacy.nationalInternetMode)}
        onOpenNationalSettings={() => handleOpenSettingsTab('national')}
        previousSession={state.previousSession || null}
        closedTabs={state.closedTabs || []}
        savedSessions={state.savedSessions || []}
        openTabsCount={state.tabs.length}
        isGuestWorkspace={Boolean(activeWorkspace?.isGuest || activeWorkspaceId === 'ws-guest')}
        onRestorePreviousSession={handleRestorePreviousSession}
        onDismissPreviousSession={handleDismissPreviousSession}
        onReopenLastClosedTab={() => handleReopenClosedTabEntry()}
        onReopenClosedTabEntry={handleReopenClosedTabEntry}
        onClearClosedTabs={handleClearClosedTabs}
        onSaveSessionSnapshot={handleSaveSessionSnapshot}
        onRestoreSavedSession={handleRestoreSavedSession}
        onDeleteSavedSession={handleDeleteSavedSession}
        onNavigate={(url) => handleNavigate(activeTab.id, url)}
        onClose={() => setActiveUtility(null)}
      />

      {/* Main Content Area: Top Toolbar + Viewport */}
      <div dir={dir} className="flex min-w-0 flex-1 flex-col">
        {/* Clean Minimal Chrome-Style Top Toolbar (Unified Draggable Title Bar in Electron) */}
        <header
          className={`app-region-drag flex h-[52px] shrink-0 items-center justify-between gap-1.5 sm:gap-2.5 bg-[#F5F6F8] dark:bg-[#111318] border-b border-slate-200/80 dark:border-slate-800/80 ${
            isWindowOverlayPlatform
              ? 'pl-2 sm:pl-3.5 pr-[140px]'
              : 'px-2 sm:px-3.5'
          }`}
        >
          {/* Navigation Controls + Mobile Tabs Drawer Button */}
          <div className="app-region-no-drag flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label={tr('باز کردن فهرست تب‌ها و ابزارها', 'Open tabs and tools drawer')}
              title={tr('تب‌ها و ابزارهای مرورگر', 'Browser tabs & tools')}
              className="relative flex md:hidden h-8 w-8 items-center justify-center rounded-lg bg-white dark:bg-[#181B22] border border-slate-200/90 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:scale-105 transition-all duration-200"
            >
              <Menu className="h-4 w-4" />
              <span
                className={`absolute -top-1 ${isEn ? '-right-1' : '-left-1'} flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[9.5px] font-mono-code text-white`}
              >
                {state.tabs.length}
              </span>
            </button>

            <button
              type="button"
              onClick={handleGoBack}
              disabled={!canBack}
              aria-label={tr('بازگشت به صفحه قبل', 'Go back')}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:scale-105 disabled:opacity-35 disabled:hover:scale-100 transition-all duration-200"
            >
              {isEn ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={handleGoForward}
              disabled={!canForward}
              aria-label={tr('رفتن به صفحه بعد', 'Go forward')}
              className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:scale-105 disabled:opacity-35 disabled:hover:scale-100 transition-all duration-200"
            >
              {isEn ? <ArrowRight className="h-4 w-4" /> : <ArrowLeft className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => handleReloadTab(activeTab.id)}
              aria-label={tr('بارگذاری مجدد صفحه', 'Reload page')}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:scale-105 transition-all duration-200"
            >
              <RotateCw className={`h-3.5 w-3.5 ${activeTab.loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* Omnibox Address / Search Bar */}
          <div className="app-region-no-drag relative flex min-w-0 max-w-2xl flex-1">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSiteInfoOpen(false);
                handleNavigate(activeTab.id, omniboxValue);
              }}
              className="flex min-w-0 flex-1 items-center rounded-xl bg-white dark:bg-[#181B22] border border-slate-200/90 dark:border-slate-800 px-2.5 sm:px-3 py-1.5 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/15 transition-all duration-200"
            >
              <button
                type="button"
                onClick={() => setSiteInfoOpen((v) => !v)}
                aria-label={tr('تنظیمات و دسترسی‌های این سایت', 'Site settings and permissions')}
                title={tr(
                  'دسترسی‌های سایت (دوربین، میکروفون، موقعیت مکانی و...)',
                  'Site permissions (camera, microphone, location, etc.)'
                )}
                className={`${isEn ? 'mr-1.5 sm:mr-2' : 'ml-1.5 sm:ml-2'} shrink-0 flex items-center justify-center rounded-md p-1 text-emerald-600 dark:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:scale-110 transition-all duration-200`}
              >
                {isLocalFileUrl(activeTab.url) ||
                activeTab.url.startsWith('blob:') ||
                activeTab.url.startsWith('data:') ? (
                  <FileText className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
                ) : activeTab.url.startsWith('http://') ? (
                  <ShieldAlert className="h-3.5 w-3.5 text-amber-500" />
                ) : (
                  <Lock className="h-3.5 w-3.5" />
                )}
              </button>

              <input
                ref={addressInputRef}
                type="text"
                value={omniboxValue}
                onChange={(e) => setOmniboxValue(e.target.value)}
                placeholder={tr(
                  'جستجو، آدرس سایت یا مسیر فایل...',
                  'Search, web URL, or file path...'
                )}
                aria-label={tr('نوار آدرس و جستجو', 'Address and search bar')}
                dir="auto"
                className="min-w-0 flex-1 bg-transparent text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
              />

              <div ref={passwordPopoverRef} className="relative flex items-center">
                <button
                  type="button"
                  onClick={() => {
                    setSiteInfoOpen(false);
                    setPasswordPopoverOpen((v) => !v);
                  }}
                  aria-label={tr('رمزهای عبور ذخیره‌شده برای این سایت', 'Saved passwords for this site')}
                  title={
                    activeOriginPasswords.length > 0
                      ? tr(
                          `${activeOriginPasswords.length} حساب ذخیره‌شده برای این سایت`,
                          `${activeOriginPasswords.length} saved account(s) for this site`
                        )
                      : tr('مدیریت رمزهای عبور', 'Password manager')
                  }
                  className={`relative ${isEn ? 'ml-1' : 'mr-1'} p-1 rounded-md hover:scale-110 transition-all duration-200 ${
                    activeOriginPasswords.length > 0
                      ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40'
                      : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                  }`}
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  {activeOriginPasswords.length > 0 && (
                    <span
                      className={`absolute -top-1 ${isEn ? '-right-1' : '-left-1'} flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-indigo-600 px-0.5 text-[9px] font-mono-code text-white`}
                    >
                      {activeOriginPasswords.length}
                    </span>
                  )}
                </button>

                {passwordPopoverOpen && (
                  <div
                    dir={dir}
                    role="dialog"
                    aria-label={tr('رمزهای عبور این سایت', 'Passwords for this site')}
                    className={`animate-pop-in fixed inset-x-3 top-14 sm:inset-x-auto sm:absolute sm:top-[calc(100%+10px)] ${isEn ? 'sm:right-0 text-left' : 'sm:left-0 text-right'} z-50 sm:w-72 rounded-2xl bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-700 shadow-2xl p-3 space-y-2.5`}
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {tr('رمزهای عبور این سایت', 'Passwords for this site')}
                        </div>
                        <div
                          dir="ltr"
                          className="truncate text-[10.5px] font-mono-code text-slate-400"
                        >
                          {activeOriginKey}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPasswordPopoverOpen(false)}
                        aria-label={tr('بستن', 'Close')}
                        className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {activeOriginPasswords.length === 0 ? (
                      <p className="py-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                        {tr(
                          'حسابی برای این سایت ذخیره نشده است. هنگام ورود به سایت، مرورگر به‌طور خودکار پیشنهاد ذخیره می‌دهد.',
                          'No saved accounts for this site yet. The browser will offer to save passwords when you sign in.'
                        )}
                      </p>
                    ) : (
                      <div className="space-y-1.5 max-h-48 overflow-y-auto">
                        {activeOriginPasswords.map((cred) => (
                          <div
                            key={cred.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#12151C] px-2.5 py-2"
                          >
                            <button
                              type="button"
                              onClick={() => handleAutofillCredential(cred)}
                              className={`min-w-0 flex-1 ${isEn ? 'text-left' : 'text-right'} hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors`}
                              title={tr('پر کردن خودکار فرم ورود', 'Autofill login form')}
                            >
                              <div
                                dir="ltr"
                                className={`truncate text-xs font-medium text-slate-800 dark:text-slate-100 ${isEn ? 'text-left' : 'text-right'} font-mono-code`}
                              >
                                {cred.username}
                              </div>
                              <div className="text-[10.5px] text-indigo-600 dark:text-indigo-400">
                                {tr('کلیک برای پر کردن خودکار', 'Click to autofill')}
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(cred.password).catch(() => {});
                                setCopiedCredId(cred.id);
                                window.setTimeout(() => setCopiedCredId(null), 1500);
                              }}
                              aria-label={tr('کپی رمز عبور', 'Copy password')}
                              title={tr('کپی رمز عبور', 'Copy password')}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-200/60 dark:hover:bg-slate-800"
                            >
                              {copiedCredId === cred.id ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setPasswordPopoverOpen(false);
                        handleOpenSettingsTab('passwords');
                      }}
                      className="w-full rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      {tr(
                        `مدیریت همه رمزهای عبور (${state.savedPasswords.length})`,
                        `Manage all passwords (${state.savedPasswords.length})`
                      )}
                    </button>
                  </div>
                )}
              </div>

              {!bossModeActive && (
                <button
                  type="button"
                  data-powertools-trigger="true"
                  onClick={() => {
                    setSiteInfoOpen(false);
                    setPasswordPopoverOpen(false);
                    setPowerToolsOpen((v) => !v);
                  }}
                  aria-label={tr('ابزارهای هوشمند این تب', 'Smart tab tools')}
                  title={
                    activePowerToolsCount > 0
                      ? tr(
                          `ابزارهای هوشمند تب (${activePowerToolsCount} ابزار فعال)`,
                          `Smart tab tools (${activePowerToolsCount} active)`
                        )
                      : tr(
                          'ابزارهای هوشمند تب (آزادسازی کپی، حذف مزاحم، سرعت ویدیو، تایمر، استخراج فایل و اینترنت کُند ساختگی)',
                          'Smart tab tools (copy unlock, zapper, video speed, timer boost, asset grabber & simulated network)'
                        )
                  }
                  className={`relative ${isEn ? 'ml-0.5 sm:ml-1' : 'mr-0.5 sm:mr-1'} p-1 rounded-md hover:scale-110 transition-all duration-200 ${
                    activePowerToolsCount > 0 || powerToolsOpen
                      ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40'
                      : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                  }`}
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  {activePowerToolsCount > 0 && (
                    <span
                      className={`absolute -top-1 ${isEn ? '-right-1' : '-left-1'} flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-indigo-600 px-0.5 text-[9px] font-mono-code text-white`}
                    >
                      {activePowerToolsCount}
                    </span>
                  )}
                </button>
              )}

              {!bossModeActive && (
                <button
                  type="button"
                  data-print-trigger="true"
                  onClick={handleOpenActiveTabPrintPreview}
                  aria-label={tr('چاپ صفحه و پیش‌نمایش', 'Print page and preview')}
                  title={tr('چاپ صفحه و پیش‌نمایش (Ctrl+P)', 'Print page and preview (Ctrl+P)')}
                  className={`${isEn ? 'ml-0.5 sm:ml-1' : 'mr-0.5 sm:mr-1'} p-1 rounded-md text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:scale-110 transition-all duration-200`}
                >
                  <Printer className="h-3.5 w-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={handleToggleBookmark}
                aria-label={
                  isBookmarked
                    ? tr('حذف از بوکمارک‌ها', 'Remove bookmark')
                    : tr('افزودن به بوکمارک‌ها', 'Add bookmark')
                }
                title={
                  isBookmarked
                    ? tr('حذف بوکمارک', 'Remove bookmark')
                    : tr('افزودن بوکمارک', 'Add bookmark')
                }
                className={`${isEn ? 'ml-0.5 sm:ml-1' : 'mr-0.5 sm:mr-1'} p-1 rounded-md hover:scale-110 transition-all duration-200 ${
                  isBookmarked
                    ? 'text-amber-500'
                    : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <Star className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
              </button>
            </form>

            <SitePermissionsPopover
              open={siteInfoOpen}
              origin={getSiteOriginKey(activeTab.url)}
              isHttps={!activeTab.url.startsWith('http://')}
              permissions={state.sitePermissions[getSiteOriginKey(activeTab.url)] || {}}
              globalCameraPolicy={state.cameraPolicy}
              globalMicPolicy={state.micPolicy}
              onClose={() => setSiteInfoOpen(false)}
              onChangeCamera={(next) => {
                const originKey = getSiteOriginKey(activeTab.url);
                setState((p) => ({
                  ...p,
                  cameraPolicy: next === 'ask' ? p.cameraPolicy : next,
                  sitePermissions: {
                    ...p.sitePermissions,
                    [originKey]: { ...(p.sitePermissions[originKey] || {}), camera: next },
                  },
                }));
                getElectronBridge()?.updateSitePermission?.(originKey, 'camera', next).catch(() => {});
              }}
              onChangeMic={(next) => {
                const originKey = getSiteOriginKey(activeTab.url);
                setState((p) => ({
                  ...p,
                  micPolicy: next === 'ask' ? p.micPolicy : next,
                  sitePermissions: {
                    ...p.sitePermissions,
                    [originKey]: { ...(p.sitePermissions[originKey] || {}), microphone: next },
                  },
                }));
                getElectronBridge()?.updateSitePermission?.(originKey, 'microphone', next).catch(() => {});
              }}
              onChangeGeneric={(kind, next) => {
                const originKey = getSiteOriginKey(activeTab.url);
                setState((p) => ({
                  ...p,
                  sitePermissions: {
                    ...p.sitePermissions,
                    [originKey]: { ...(p.sitePermissions[originKey] || {}), [kind]: next },
                  },
                }));
                getElectronBridge()?.updateSitePermission?.(originKey, kind, next).catch(() => {});
              }}
              onPromptPermission={(kind) => {
                setPermissionRequest({
                  id: `perm-${Date.now()}`,
                  origin: getSiteOriginKey(activeTab.url),
                  kind,
                });
              }}
              onResetSite={() => {
                const originKey = getSiteOriginKey(activeTab.url);
                setState((p) => {
                  const nextMap = { ...p.sitePermissions };
                  delete nextMap[originKey];
                  return { ...p, sitePermissions: nextMap };
                });
                getElectronBridge()?.resetSitePermissions?.(originKey).catch(() => {});
              }}
            />
          </div>

          {/* Customizable Minimal Top Action Controls (Or Compact Mini Floating Controls) */}
          <div className="app-region-no-drag flex items-center gap-1 sm:gap-1.5 shrink-0">
            {miniModeActive ? (
              <>
                <button
                  type="button"
                  onClick={() => void handleToggleAlwaysOnTopPin()}
                  aria-pressed={alwaysOnTop}
                  aria-label={alwaysOnTop ? tr('لغو حالت همیشه‌رو', 'Unpin from top') : tr('تثبیت همیشه‌رو روی پنجره‌ها', 'Pin always on top')}
                  title={
                    alwaysOnTop
                      ? tr('سنجاق همیشه‌رو فعال است (کلیک برای لغو)', 'Always-on-Top active (click to unpin)')
                      : tr('تثبیت روی همه پنجره‌ها', 'Pin always on top')
                  }
                  className={`flex h-8 w-8 items-center justify-center rounded-lg transition-all duration-200 ${
                    alwaysOnTop
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {alwaysOnTop ? <Pin className="h-3.5 w-3.5" /> : <PinOff className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => void handleToggleMiniFloatingMode()}
                  aria-label={tr('بازگشت به نمای کامل پنجره', 'Exit mini floating mode')}
                  title={tr('خروج از پنجره شناور کوچک (Alt+Shift+P)', 'Exit floating mini window (Alt+Shift+P)')}
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-slate-900 dark:bg-white px-2.5 text-[11px] font-semibold text-white dark:text-slate-900 hover:opacity-90 transition-opacity"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>{tr('بازگشت', 'Expand')}</span>
                </button>
              </>
            ) : (
            <>
            <button
              type="button"
              onClick={() =>
                setState((p) => ({
                  ...p,
                  language: getBaseFallbackLanguage(p.language || 'fa') === 'en' ? 'fa' : 'en',
                }))
              }
              data-testid="language-toggle-btn"
              aria-label={tr('تغییر زبان مرورگر به انگلیسی', 'Switch browser language to Persian')}
              title={tr('تغییر زبان مرورگر (فارسی / English)', 'Switch browser language (English / فارسی)')}
              className="flex h-8 items-center gap-1 rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#181B22] px-2 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:scale-105 transition-all duration-200 whitespace-nowrap"
            >
              <Globe className="h-3.5 w-3.5 shrink-0" />
              <span className="font-mono-code tracking-tight">{isEn ? 'FA' : 'EN'}</span>
            </button>

            {state.toolbarLayout.topBar
              .filter((id) => isWidgetVisibleInBossMode(id, bossModeActive))
              .map((widgetId) => {
              if (widgetId === 'camera') {
                const activeCamMeta = getLocalizedCameraPolicyMeta(state.cameraPolicy, language);
                return (
                  <div key="camera" ref={cameraMenuRef} className="relative flex items-center">
                    <button
                      type="button"
                      onClick={handleQuickToggleLoadingCamera}
                      aria-label={tr('تغییر سریع حالت لودینگ دوربین', 'Quick toggle camera loading effect')}
                      aria-pressed={isCameraEffectActive}
                      title={
                        isCameraEffectActive
                          ? tr(
                              `افکت وبکم فعال است (${activeCamMeta?.label}) — کلیک برای بازگشت به تصویر عادی`,
                              `Webcam effect active (${activeCamMeta?.label}) — click to return to normal`
                            )
                          : tr(
                              'قرار دادن دوربین روی حالت لودینگ (فقط دایره چرخان)',
                              'Set webcam to loading spinner'
                            )
                      }
                      className={`relative flex items-center justify-center gap-1.5 h-8 ${isEn ? 'rounded-l-lg' : 'rounded-r-lg'} text-xs font-medium hover:scale-[1.03] transition-all duration-200 whitespace-nowrap ${
                        isCameraEffectActive
                          ? 'px-2.5 bg-indigo-600 text-white shadow-2xs'
                          : state.cameraPolicy === 'deny'
                            ? 'px-2.5 bg-rose-600 text-white'
                            : 'w-8 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                      }`}
                    >
                      {isCameraEffectActive ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Video className="h-4 w-4" />
                      )}
                      {(isCameraEffectActive || state.cameraPolicy === 'deny') && (
                        <span className="hidden lg:inline">
                          {isCameraEffectActive
                            ? activeCamMeta?.shortLabel
                            : tr('مسدود', 'Blocked')}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCameraMenuOpen((v) => !v)}
                      aria-label={tr('انتخاب افکت تصویر دوربین', 'Choose camera effect')}
                      title={tr('انتخاب حالت و افکت زنده دوربین (وبکم)', 'Select live webcam effect')}
                      className={`flex h-8 px-1 items-center justify-center ${isEn ? 'rounded-r-lg' : 'rounded-l-lg'} text-xs hover:scale-105 transition-all duration-200 ${
                        isCameraEffectActive
                          ? `bg-indigo-700 hover:bg-indigo-800 text-white ${isEn ? 'border-l' : 'border-r'} border-indigo-500/50`
                          : state.cameraPolicy === 'deny'
                            ? `bg-rose-700 text-white ${isEn ? 'border-l' : 'border-r'} border-rose-500/50`
                            : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                      }`}
                    >
                      <ChevronDown className={`h-3 w-3 transition-transform duration-200 ${cameraMenuOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {cameraMenuOpen && (
                      <div
                        dir={dir}
                        role="menu"
                        aria-label={tr('منوی انتخاب افکت دوربین', 'Camera effects menu')}
                        className={`animate-pop-in fixed inset-x-3 top-14 sm:inset-x-auto sm:absolute sm:top-[calc(100%+8px)] ${isEn ? 'sm:right-0 text-left' : 'sm:left-0 text-right'} z-50 sm:w-64 rounded-2xl bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-700 shadow-2xl p-2 space-y-1`}
                      >
                        <div className="px-2.5 py-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                          {tr('حالت و افکت زنده دوربین (وبکم)', 'Live webcam mode & effect')}
                        </div>
                        {(
                          [
                            'allow',
                            'loading',
                            'low-quality',
                            'pixelated',
                            'noisy',
                            'glitch',
                            'freeze',
                            'deny',
                          ] as CameraPolicy[]
                        ).map((mode) => {
                          const meta = getLocalizedCameraPolicyMeta(mode, language);
                          const active = state.cameraPolicy === mode;
                          return (
                            <button
                              key={mode}
                              type="button"
                              role="menuitem"
                              onClick={() => handleSelectCameraPolicy(mode)}
                              className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs transition-colors ${
                                active
                                  ? mode === 'deny'
                                    ? 'bg-rose-600 text-white font-semibold'
                                    : 'bg-indigo-600 text-white font-semibold'
                                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              <span>{meta.label}</span>
                              <span
                                className={`text-[10.5px] ${
                                  active ? 'text-white/80' : 'text-slate-400 dark:text-slate-500'
                                }`}
                              >
                                {meta.description}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              if (widgetId === 'mic') {
                return (
                  <div key="mic" className="flex items-center">
                    <button
                      type="button"
                      onClick={handleQuickToggleNoisyMic}
                      aria-label={tr('تغییر سریع حالت خش‌خش میکروفون', 'Quick toggle microphone static')}
                      aria-pressed={isMicNoisy}
                      title={
                        isMicNoisy
                          ? tr(
                              'خش‌خش صدا فعال است (برای بازگشت به صدای عادی کلیک کنید)',
                              'Mic static active (click to return to clear audio)'
                            )
                          : tr(
                              'خش انداختن روی صدای میکروفون (حتی حین تماس فعال)',
                              'Add realistic static to microphone (works mid-call)'
                            )
                      }
                      className={`flex items-center justify-center gap-1.5 h-8 text-xs font-medium hover:scale-[1.03] transition-all duration-200 whitespace-nowrap ${
                        isMicNoisy
                          ? `px-2.5 ${isEn ? 'rounded-l-lg' : 'rounded-r-lg'} bg-amber-600 text-white shadow-2xs`
                          : 'w-8 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                      }`}
                    >
                      {isMicNoisy ? (
                        <Radio className="h-3.5 w-3.5" />
                      ) : (
                        <Mic className="h-4 w-4" />
                      )}
                      {isMicNoisy && (
                        <span className="hidden xl:inline">{tr('خش صدا', 'Static')}</span>
                      )}
                    </button>
                    {isMicNoisy && (
                      <button
                        type="button"
                        onClick={handleCycleMicIntensity}
                        aria-label={tr('تغییر شدت خش‌خش صدا', 'Cycle mic static intensity')}
                        title={tr(
                          'کلیک برای تغییر شدت خش‌خش (کم / متوسط / زیاد)',
                          'Click to cycle intensity (Low / Medium / High)'
                        )}
                        className={`h-8 px-1.5 sm:px-2 ${isEn ? 'rounded-r-lg border-l' : 'rounded-l-lg border-r'} bg-amber-700 hover:bg-amber-800 hover:scale-105 text-[11px] font-medium text-amber-50 border-amber-500/50 transition-all duration-200 whitespace-nowrap`}
                      >
                        {getLocalizedMicPresetLabel(state.micIntensity, language)}
                      </button>
                    )}
                  </div>
                );
              }

              if (widgetId === 'extensions') {
                return (
                  <div key="extensions" className="flex items-center gap-1">
                    {pinnedExtensions.map((ext) => {
                      const isOpen = activeExtensionPopup?.id === ext.id;
                      return (
                        <button
                          key={ext.id}
                          type="button"
                          disabled={!ext.enabled}
                          onClick={() => handleOpenExtensionPopup(ext)}
                          aria-label={tr(`باز کردن صفحه افزونه ${ext.name}`, `Open extension ${ext.name}`)}
                          title={
                            ext.enabled
                              ? tr(`باز کردن صفحه ${ext.name}`, `Open ${ext.name}`)
                              : tr(`${ext.name} (غیرفعال است)`, `${ext.name} (disabled)`)
                          }
                          className={`flex items-center gap-1.5 h-8 px-2 rounded-lg text-xs font-medium hover:scale-105 transition-all duration-200 whitespace-nowrap disabled:opacity-40 ${
                            isOpen
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'bg-white dark:bg-[#181B22] border border-slate-200/90 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {ext.iconDataUrl ? (
                            <img src={ext.iconDataUrl} alt="" className="h-4 w-4 rounded-xs shrink-0" />
                          ) : (
                            <Puzzle className="h-3.5 w-3.5 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() =>
                        setActiveUtility((cur) => (cur === 'extensions' ? null : 'extensions'))
                      }
                      aria-label={tr('مدیریت افزونه‌های کروم', 'Manage extensions')}
                      title={tr('افزونه‌های نصب‌شده', 'Installed extensions')}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg hover:scale-105 transition-all duration-200 ${
                        activeUtility === 'extensions'
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Puzzle className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              }

              if (widgetId === 'zoom') {
                const zoomPct = Math.round((activeTab?.zoom || 1) * 100);
                return (
                  <div
                    key="zoom"
                    dir="ltr"
                    className="flex items-center h-8 rounded-lg bg-white dark:bg-[#181B22] border border-slate-200/90 dark:border-slate-800 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => handleAdjustActiveZoom(-0.1)}
                      aria-label={tr('کوچک‌نمایی صفحه', 'Zoom out')}
                      title={tr('کوچک‌نمایی', 'Zoom out')}
                      className="flex h-full px-1.5 items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <ZoomOut className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAdjustActiveZoom('reset')}
                      title={tr('بازنشانی بزرگ‌نمایی به ۱۰۰٪', 'Reset zoom to 100%')}
                      className="px-1.5 text-[10.5px] font-mono-code tabular-nums text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 h-full"
                    >
                      {zoomPct}%
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAdjustActiveZoom(0.1)}
                      aria-label={tr('بزرگ‌نمایی صفحه', 'Zoom in')}
                      title={tr('بزرگ‌نمایی', 'Zoom in')}
                      className="flex h-full px-1.5 items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <ZoomIn className="h-3 w-3" />
                    </button>
                  </div>
                );
              }

              if (widgetId === 'screen-record') {
                const isRec = recordingStatus === 'recording';
                const isPaused = recordingStatus === 'paused';
                return (
                  <button
                    key="screen-record"
                    type="button"
                    onClick={() => void handleToggleScreenRecording()}
                    aria-label={getLocalizedWidgetMeta('screen-record', language)?.label || tr('ضبط صفحه', 'Screen Record')}
                    aria-pressed={recordingStatus !== 'idle'}
                    title={getWidgetTooltip('screen-record')}
                    className={`flex items-center justify-center gap-1.5 h-8 rounded-lg text-xs font-medium hover:scale-105 transition-all duration-200 whitespace-nowrap ${
                      isRec
                        ? 'px-2.5 bg-rose-600 text-white shadow-2xs'
                        : isPaused
                          ? 'px-2.5 bg-amber-600 text-white shadow-2xs'
                          : 'w-8 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                    }`}
                  >
                    {isRec ? (
                      <>
                        <span className="h-2 w-2 rounded-full bg-white animate-pulse shrink-0" />
                        <span className="font-mono-code tabular-nums text-[11px]">
                          {formatRecordingDuration(recordingSeconds)}
                        </span>
                      </>
                    ) : isPaused ? (
                      <>
                        <Pause className="h-3.5 w-3.5 shrink-0" />
                        <span className="font-mono-code tabular-nums text-[11px]">
                          {formatRecordingDuration(recordingSeconds)}
                        </span>
                      </>
                    ) : (
                      <Disc className="h-4 w-4 shrink-0" />
                    )}
                  </button>
                );
              }

              if (widgetId === 'theme') {
                return (
                  <button
                    key="theme"
                    type="button"
                    onClick={() =>
                      setState((p) => ({ ...p, theme: p.theme === 'dark' ? 'light' : 'dark' }))
                    }
                    aria-label={state.theme === 'dark' ? tr('تغییر به تم روز', 'Switch to light theme') : tr('تغییر به تم شب', 'Switch to dark theme')}
                    title={state.theme === 'dark' ? tr('تم روز', 'Light theme') : tr('تم شب', 'Dark theme')}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:scale-105 transition-all duration-200"
                  >
                    {state.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                  </button>
                );
              }

              // Generic customizable top-bar widget button
              const meta = getLocalizedWidgetMeta(widgetId, language);
              if (!meta) return null;
              const active = isWidgetActive(widgetId);
              const Icon =
                widgetId === 'mute-tab'
                  ? activeTab?.muted
                    ? VolumeX
                    : Volume2
                  : widgetId === 'fullscreen'
                    ? isFullscreen
                      ? Minimize2
                      : Maximize2
                    : widgetId === 'copy-url' && copiedPageUrl
                      ? Check
                      : widgetId === 'find'
                        ? Search
                        : widgetId === 'screenshot'
                          ? Camera
                          : widgetId === 'split-view'
                            ? Columns2
                            : widgetId === 'force-dark'
                              ? Contrast
                              : widgetId === 'home'
                                ? Home
                                : widgetId === 'zen-mode'
                                  ? PanelLeftClose
                                  : widgetId === 'clear-cache'
                                    ? Eraser
                                    : widgetId === 'passwords'
                                      ? KeyRound
                                      : widgetId === 'privacy-shield'
                                        ? Shield
                                        : widgetId === 'copy-url'
                                          ? Link2
                                          : getToolbarWidgetIcon(widgetId);

              return (
                <button
                  key={widgetId}
                  type="button"
                  onClick={() => handleTriggerWidget(widgetId)}
                  aria-label={meta.label}
                  aria-pressed={active}
                  title={getWidgetTooltip(widgetId)}
                  className={`relative flex h-8 w-8 items-center justify-center rounded-lg hover:scale-105 transition-all duration-200 ${
                    active
                      ? widgetId === 'privacy-shield' || widgetId === 'copy-url' || widgetId === 'data-saver'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : widgetId === 'mute-tab'
                          ? 'bg-rose-600 text-white shadow-xs'
                          : 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {widgetId === 'downloads' &&
                    downloads.filter((d) => d.state === 'progressing').length > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-indigo-600 px-0.5 text-[9px] font-mono-code text-white">
                        {downloads.filter((d) => d.state === 'progressing').length}
                      </span>
                    )}
                </button>
              );
            })}
            </>
            )}
          </div>
        </header>

        {/* Find-in-Page Floating Bar (Ctrl+F) */}
        {findBarOpen && (
          <div className="animate-pop-in flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171A22] px-4 py-2">
            <div className="flex items-center gap-2">
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                autoFocus
                value={findQuery}
                onChange={(e) => setFindQuery(e.target.value)}
                placeholder={tr('جستجوی عبارت در صفحه...', 'Find in page...')}
                aria-label={tr('جستجوی عبارت در صفحه', 'Find in page')}
                className="w-56 sm:w-64 bg-transparent text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setFindBarOpen(false);
                setFindQuery('');
              }}
              aria-label={tr('بستن نوار جستجو', 'Close find bar')}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Live Screen Recording Control Bar (above WebContentsView so never occluded or captured into video) */}
        {!bossModeActive && recordingStatus !== 'idle' && (
          <div
            dir={dir}
            className="animate-pop-in flex flex-wrap items-center justify-between gap-2 border-b border-rose-200/90 dark:border-rose-900/50 bg-rose-50/90 dark:bg-[#221218] px-4 py-1.5 text-xs"
          >
            <div className="flex items-center gap-2.5">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  recordingStatus === 'recording'
                    ? 'bg-rose-600 animate-pulse'
                    : 'bg-amber-500'
                }`}
              />
              <span className="font-semibold text-rose-900 dark:text-rose-100 truncate max-w-[260px] sm:max-w-sm">
                {recordingStatus === 'recording'
                  ? recordingTarget.mode === 'desktop'
                    ? `${tr('در حال ضبط مخفی لپتاپ:', 'Stealth desktop recording:')} ${recordingTarget.label}`
                    : tr('در حال ضبط مستقیم صفحه مرورگر', 'Recording browser viewport directly')
                  : tr('ضبط صفحه در حالت مکث', 'Screen recording paused')}
              </span>
              <span
                dir="ltr"
                className="rounded-md bg-white/80 dark:bg-black/30 px-2 py-0.5 font-mono-code text-[11px] font-semibold tabular-nums text-rose-700 dark:text-rose-200 border border-rose-200/70 dark:border-rose-800/50"
              >
                {formatRecordingDuration(recordingSeconds)}
              </span>
              <span className="hidden md:inline text-[11px] text-rose-700/80 dark:text-rose-300/80">
                {recordingTarget.mode === 'desktop'
                  ? tr('بدون کادر زرد و اطلاع برنامه‌ها', 'No yellow border or app alert')
                  : tr('بدون مجوز و اطلاع سایت', 'No site permission or alert')}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePauseResumeRecording}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {recordingStatus === 'paused' ? (
                  <>
                    <Play className="h-3 w-3 text-emerald-600" />
                    <span>{tr('ادامه', 'Resume')}</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-3 w-3 text-amber-600" />
                    <span>{tr('مکث', 'Pause')}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void handleCaptureRecordingSnapshot()}
                title={tr('ثبت عکس فوری حین ضبط', 'Take snapshot while recording')}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Camera className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
                <span className="hidden sm:inline">{tr('اسکرین‌شات', 'Screenshot')}</span>
              </button>

              <button
                type="button"
                onClick={handleStopAndSaveRecording}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 hover:bg-rose-700 px-3 py-1 text-[11px] font-semibold text-white shadow-2xs transition-colors"
              >
                <Square className="h-3 w-3 fill-current" />
                <span>{tr('توقف و ذخیره', 'Stop & Save')}</span>
              </button>

              <button
                type="button"
                onClick={handleCancelRecording}
                aria-label={tr('لغو ضبط', 'Cancel recording')}
                title={tr('لغو ضبط بدون ذخیره', 'Cancel recording without saving')}
                className="p-1 rounded-lg text-slate-500 hover:text-rose-700 dark:text-slate-400 dark:hover:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/50 transition-colors"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Auto Slide-Snapper Live Watcher Bar */}
        {!bossModeActive && slideSnapperStatus !== 'idle' && (
          <div
            dir={dir}
            className="animate-pop-in flex flex-wrap items-center justify-between gap-2 border-b border-indigo-200/90 dark:border-indigo-900/50 bg-indigo-50/90 dark:bg-[#13192B] px-4 py-1.5 text-xs"
          >
            <div className="flex items-center gap-2.5">
              <Aperture
                className={`h-4 w-4 text-indigo-600 dark:text-indigo-400 ${
                  slideSnapperStatus === 'watching' ? 'animate-spin' : ''
                }`}
              />
              <span className="font-semibold text-indigo-950 dark:text-indigo-100">
                {slideSnapperStatus === 'watching'
                  ? tr('شکارچی خودکار اسلاید فعال است', 'Auto Slide-Snapper is watching')
                  : tr('شکارچی اسلاید در حالت مکث', 'Auto Slide-Snapper is paused')}
              </span>
              <span className="rounded-md bg-white/80 dark:bg-black/30 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-200 border border-indigo-200/70 dark:border-indigo-800/50">
                {tr(
                  `${snappedSlides.length} اسلاید ذخیره شده`,
                  `${snappedSlides.length} slide(s) saved`
                )}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void captureSlideFrameOnce(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Camera className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
                <span>{tr('شکار فوری', 'Snap now')}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setSlideSnapperStatus((s) => (s === 'watching' ? 'paused' : 'watching'))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {slideSnapperStatus === 'paused' ? (
                  <>
                    <Play className="h-3 w-3 text-emerald-600" />
                    <span>{tr('ادامه', 'Resume')}</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-3 w-3 text-amber-600" />
                    <span>{tr('مکث', 'Pause')}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void handleOpenSlideSnapper()}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-3 py-1 text-[11px] font-semibold text-white"
              >
                <span>{tr('گالری و PDF', 'Gallery & PDF')}</span>
              </button>

              <button
                type="button"
                onClick={() => setSlideSnapperStatus('idle')}
                aria-label={tr('توقف شکار اسلاید', 'Stop slide watcher')}
                title={tr('توقف پایش خودکار', 'Stop auto-watching')}
                className="p-1 rounded-lg text-slate-500 hover:text-rose-700 dark:text-slate-400 dark:hover:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/50"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Screenshot / Recording Notification Banner */}
        {!bossModeActive && screenshotBanner && (
          <div className="border-b border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-2 text-xs text-emerald-800 dark:text-emerald-200">
            {screenshotBanner}
          </div>
        )}

        {/* Remote Global Announcement Slim Banner */}
        {!bossModeActive && activeAnnouncementBanner && (
          <AnnouncementBanner
            item={activeAnnouncementBanner}
            onAction={handleAnnouncementAction}
            onDismiss={handleDismissAnnouncement}
            onSnooze={handleSnoozeAnnouncement}
          />
        )}

        {/* Active Web Content / Split View + Time Mirror & Before-Erase Strip */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div
            className={`flex min-h-0 flex-1 overflow-hidden ${
              !bossModeActive && timeMirrorOpen && mirrorLayout === 'stack'
                ? 'flex-col'
                : 'flex-col md:flex-row'
            }`}
          >
            <main
              ref={viewportMainRef}
              className="relative flex flex-col md:flex-row min-h-0 min-w-0 flex-1 overflow-hidden p-1.5 sm:p-2 pt-1 sm:pt-1.5 gap-2"
            >
          <div className="relative min-w-0 flex-1 overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#14171F] shadow-2xs">
            {primaryStackTabs.map((tab) => {
              const isCurrent = tab.id === activeTab.id;
              return (
                <div
                  key={tab.id}
                  className={
                    isCurrent
                      ? 'relative z-10 h-full w-full'
                      : 'pointer-events-none invisible absolute inset-0 z-0 h-full w-full'
                  }
                >
                  <BrowserViewport
                    tab={tab}
                    isPrimary={isCurrent}
                    privacy={state.privacy}
                    forceDark={state.forceDark}
                    wallpaperId={state.wallpaperId}
                    customWallpaperUrl={state.customWallpaperUrl}
                    spoofProfile={state.spoofProfile}
                    cameraPolicy={state.cameraPolicy}
                    micPolicy={state.micPolicy}
                    micIntensity={state.micIntensity}
                    sitePermissions={state.sitePermissions}
                    findQuery={isCurrent ? findQuery : ''}
                    reloadNonce={reloadCounters[tab.id] || 0}
                    workspacePartition={activePartition}
                    forceNativePdfView={Boolean(nativePdfFallbackTabs[tab.id])}
                    onSelectWallpaper={(id) => setState((p) => ({ ...p, wallpaperId: id }))}
                    onSetCustomWallpaper={(url) =>
                      setState((p) => ({ ...p, customWallpaperUrl: url }))
                    }
                    onNavigate={handleNavigate}
                    onWakeTab={(id) => {
                      getElectronBridge()?.wakeTab?.(id).catch(() => {});
                      setState((p) => ({
                        ...p,
                        tabs: p.tabs.map((t) => (t.id === id ? { ...t, sleeping: false } : t)),
                      }));
                    }}
                    onFocusTab={() => {}}
                    onOpenSettings={() => setSettingsOpen(true)}
                    onOpenSitePermissions={() => setSiteInfoOpen(true)}
                    onQuickTranslate={(txt) => {
                      setTranslateInput(txt);
                      setTranslateTrigger((n) => n + 1);
                      setActiveUtility('translate');
                    }}
                    onCaptureScreenshot={handleCaptureScreenshot}
                    onRequestPermission={handleRequestPermission}
                    onChangeCameraPolicy={(policy) =>
                      setState((p) => ({ ...p, cameraPolicy: policy }))
                    }
                    onOpenHelp={() => setHelpModalOpen(true)}
                    onOpenStore={() => {
                      setSepanjStoreTab('store');
                      setSepanjStoreOpen(true);
                    }}
                    tabTools={getTabTools(tab.id)}
                    localFileMeta={localBlobFiles[tab.url]}
                    onOpenLocalFiles={handleOpenLocalFiles}
                    onForceNativeView={handleForceNativePdfView}
                    onTitleDetected={handleTabTitleDetected}
                    onRequestPrintPreview={handleRequestPrintPreview}
                    onZapperExited={(exitedTabId) => {
                      setTabToolsById((prev) => {
                        const cur = prev[exitedTabId];
                        if (!cur || !cur.zapperActive) return prev;
                        return { ...prev, [exitedTabId]: { ...cur, zapperActive: false } };
                      });
                    }}
                    previousSession={state.previousSession || null}
                    onRestorePreviousSession={handleRestorePreviousSession}
                    onDismissPreviousSession={handleDismissPreviousSession}
                    onOpenSessionsDrawer={() => setActiveUtility('sessions')}
                    updateState={updateState}
                    onOpenReleasePage={handleOpenReleaseUrlSafe}
                    onDownloadUpdate={() => {
                      const bridge = getElectronBridge();
                      bridge?.downloadUpdate?.().catch(() => {});
                    }}
                    onInstallUpdate={() => {
                      const bridge = getElectronBridge();
                      bridge?.installUpdate?.().catch(() => {});
                    }}
                  />
                </div>
              );
            })}
          </div>

          {splitTab && (
            <div className="min-w-0 flex-1 overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#14171F] shadow-2xs relative">
              <div className="flex items-center justify-between gap-2 px-3 py-1.5 border-b border-slate-200/70 dark:border-slate-800 bg-slate-50/80 dark:bg-[#181B22] text-[11px] text-slate-600 dark:text-slate-300">
                <span className="truncate font-medium">{splitTab.title}</span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleSelectTab(splitTab.id)}
                    aria-label={tr('جابه‌جایی تب اصلی و دوتایی', 'Swap primary and split tabs')}
                    title={tr('جابه‌جایی دو پنل', 'Swap panes')}
                    className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setState((p) => ({ ...p, splitTabId: null }))}
                    aria-label={tr('بستن نمای دوتایی', 'Close split view')}
                    className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="h-[calc(100%-30px)]">
                <BrowserViewport
                  tab={splitTab}
                  isPrimary={false}
                  privacy={state.privacy}
                  forceDark={state.forceDark}
                  wallpaperId={state.wallpaperId}
                  customWallpaperUrl={state.customWallpaperUrl}
                  spoofProfile={state.spoofProfile}
                  cameraPolicy={state.cameraPolicy}
                  micPolicy={state.micPolicy}
                  micIntensity={state.micIntensity}
                  sitePermissions={state.sitePermissions}
                  findQuery=""
                  reloadNonce={reloadCounters[splitTab.id] || 0}
                  workspacePartition={activePartition}
                  forceNativePdfView={Boolean(nativePdfFallbackTabs[splitTab.id])}
                  onSelectWallpaper={(id) => setState((p) => ({ ...p, wallpaperId: id }))}
                  onSetCustomWallpaper={(url) =>
                    setState((p) => ({ ...p, customWallpaperUrl: url }))
                  }
                  onNavigate={handleNavigate}
                  onWakeTab={(id) => {
                    getElectronBridge()?.wakeTab?.(id).catch(() => {});
                    setState((p) => ({
                      ...p,
                      tabs: p.tabs.map((t) => (t.id === id ? { ...t, sleeping: false } : t)),
                    }));
                  }}
                  onFocusTab={() => handleSelectTab(splitTab.id)}
                  onOpenSettings={() => setSettingsOpen(true)}
                  onOpenSitePermissions={() => setSiteInfoOpen(true)}
                  onQuickTranslate={(txt) => {
                    setTranslateInput(txt);
                    setTranslateTrigger((n) => n + 1);
                    setActiveUtility('translate');
                  }}
                  onCaptureScreenshot={handleCaptureScreenshot}
                  onRequestPermission={handleRequestPermission}
                  onChangeCameraPolicy={(policy) =>
                    setState((p) => ({ ...p, cameraPolicy: policy }))
                  }
                  onOpenHelp={() => setHelpModalOpen(true)}
                  onOpenStore={() => {
                    setSepanjStoreTab('store');
                    setSepanjStoreOpen(true);
                  }}
                  tabTools={getTabTools(splitTab.id)}
                  localFileMeta={localBlobFiles[splitTab.url]}
                  onOpenLocalFiles={handleOpenLocalFiles}
                  onForceNativeView={handleForceNativePdfView}
                  onTitleDetected={handleTabTitleDetected}
                  onRequestPrintPreview={handleRequestPrintPreview}
                  onZapperExited={(exitedTabId) => {
                    setTabToolsById((prev) => {
                      const cur = prev[exitedTabId];
                      if (!cur || !cur.zapperActive) return prev;
                      return { ...prev, [exitedTabId]: { ...cur, zapperActive: false } };
                    });
                  }}
                  previousSession={state.previousSession || null}
                  onRestorePreviousSession={handleRestorePreviousSession}
                  onDismissPreviousSession={handleDismissPreviousSession}
                  onOpenSessionsDrawer={() => setActiveUtility('sessions')}
                  updateState={updateState}
                  onOpenReleasePage={handleOpenReleaseUrlSafe}
                  onDownloadUpdate={() => {
                    const bridge = getElectronBridge();
                    bridge?.downloadUpdate?.().catch(() => {});
                  }}
                  onInstallUpdate={() => {
                    const bridge = getElectronBridge();
                    bridge?.installUpdate?.().catch(() => {});
                  }}
                />
              </div>
            </div>
          )}
            </main>

            {!bossModeActive && timeMirrorOpen && (
              <div
                className={
                  mirrorLayout === 'stack'
                    ? 'min-h-0 flex-1 p-1.5 pt-0 sm:p-2 sm:pt-0 flex'
                    : 'min-h-0 min-w-0 md:w-[44%] md:max-w-[580px] md:min-w-[300px] p-1.5 pt-0 sm:p-2 sm:pt-0 md:pt-1.5 md:ps-0 flex'
                }
              >
                <TimeMirrorPane
                  frames={beforeEraseState.frames}
                  selectedFrameId={selectedMirrorFrameId}
                  layout={mirrorLayout}
                  stripOpen={beforeEraseOpen}
                  capturing={mirrorCapturing}
                  onSelectFrame={(id) => setSelectedMirrorFrameId(id)}
                  onFreezeNow={() => {
                    void handleFreezeTimeMirrorNow();
                  }}
                  onTogglePin={handleToggleBeforeErasePin}
                  onDownloadFrame={handleDownloadBeforeEraseFrame}
                  onSendToSlideSnapper={handleSendBeforeEraseToSlideSnapper}
                  onToggleLayout={() =>
                    setMirrorLayout((prev) => (prev === 'side' ? 'stack' : 'side'))
                  }
                  onToggleStrip={() => setBeforeEraseOpen((prev) => !prev)}
                  onClose={() => setTimeMirrorOpen(false)}
                />
              </div>
            )}
          </div>

          {!bossModeActive && beforeEraseOpen && (
            <BeforeEraseStrip
              frames={beforeEraseState.frames}
              selectedFrameId={selectedMirrorFrameId}
              watching={beforeEraseWatching}
              sensitivity={beforeEraseSensitivity}
              mirrorOpen={timeMirrorOpen}
              capturing={mirrorCapturing}
              onSelectFrame={(id) => {
                setSelectedMirrorFrameId(id);
                setTimeMirrorOpen(true);
              }}
              onToggleWatching={() => {
                if (!beforeEraseTabId && activeTab) {
                  setBeforeEraseTabId(activeTab.id);
                }
                setBeforeEraseWatching((prev) => !prev);
              }}
              onChangeSensitivity={setBeforeEraseSensitivity}
              onCaptureNow={() => {
                void handleFreezeTimeMirrorNow();
              }}
              onTogglePin={handleToggleBeforeErasePin}
              onDownloadFrame={handleDownloadBeforeEraseFrame}
              onDeleteFrame={handleDeleteBeforeEraseFrame}
              onClearUnpinned={handleClearUnpinnedBeforeErase}
              onToggleMirror={() => setTimeMirrorOpen((prev) => !prev)}
              onClose={() => setBeforeEraseOpen(false)}
            />
          )}
        </div>
      </div>

      {/* Universal Chrome-Style Permission Prompt Modal */}
      <PermissionModal
        request={permissionRequest}
        defaultCameraPolicy={state.cameraPolicy}
        defaultMicPolicy={state.micPolicy}
        defaultIntensity={state.micIntensity}
        onRespond={(decision: PermissionPromptDecision) => {
          const req = permissionRequest;
          if (!req) return;

          const nextCamera = decision.cameraPolicy || state.cameraPolicy;
          const nextMic = decision.micPolicy || state.micPolicy;
          const nextIntensity = decision.micIntensity || state.micIntensity;

          setState((p) => {
            const nextSiteMap = { ...p.sitePermissions };
            if (decision.remember && req.origin) {
              const originKey = getSiteOriginKey(req.origin);
              const cur = { ...(nextSiteMap[originKey] || {}) };
              if (req.kind === 'camera' && decision.cameraPolicy) {
                cur.camera = decision.cameraPolicy;
              } else if (req.kind === 'microphone' && decision.micPolicy) {
                cur.microphone = decision.micPolicy;
              } else if (req.kind === 'media') {
                if (decision.cameraPolicy) cur.camera = decision.cameraPolicy;
                if (decision.micPolicy) cur.microphone = decision.micPolicy;
              } else {
                cur[req.kind] = decision.allowed ? 'allow' : 'deny';
              }
              nextSiteMap[originKey] = cur;
            }
            return {
              ...p,
              cameraPolicy: decision.cameraPolicy ? decision.cameraPolicy : p.cameraPolicy,
              micPolicy: decision.micPolicy ? decision.micPolicy : p.micPolicy,
              micIntensity: decision.micIntensity ? decision.micIntensity : p.micIntensity,
              sitePermissions: nextSiteMap,
            };
          });

          if (req.fromElectron) {
            getElectronBridge()
              ?.respondPermission?.(req.id, {
                allowed: decision.allowed,
                cameraMode: decision.cameraPolicy,
                micMode: decision.micPolicy,
                micIntensity: decision.micIntensity,
                remember: decision.remember,
              })
              .catch(() => {});
          }

          pendingPermResolverRef.current?.({
            cameraPolicy: nextCamera,
            micPolicy: nextMic,
            micIntensity: nextIntensity,
          });
          pendingPermResolverRef.current = null;
          setPermissionRequest(null);
        }}
        onDismiss={() => {
          const req = permissionRequest;
          if (req?.fromElectron) {
            getElectronBridge()
              ?.respondPermission?.(req.id, {
                allowed: false,
                cameraMode: 'deny',
                micMode: 'deny',
                remember: false,
              })
              .catch(() => {});
          }
          pendingPermResolverRef.current?.({
            cameraPolicy: 'deny',
            micPolicy: 'deny',
            micIntensity: state.micIntensity,
          });
          pendingPermResolverRef.current = null;
          setPermissionRequest(null);
        }}
      />

      {/* Chrome-Style Save / Update Password Floating Prompt */}
      <PasswordSavePrompt
        prompt={passwordPrompt}
        onSave={handleSavePassword}
        onNever={handleNeverSavePassword}
        onDismiss={() => setPasswordPrompt(null)}
      />

      {/* Auto-Update Notification Banner (NSIS in-place + Portable direct Releases link) */}
      <UpdateBanner
        updateState={updateState}
        visible={!bossModeActive && updateBannerVisible}
        onDownload={() => {
          const bridge = getElectronBridge();
          bridge?.downloadUpdate?.().catch(() => {});
        }}
        onInstall={() => {
          const bridge = getElectronBridge();
          bridge?.installUpdate?.().catch(() => {});
        }}
        onOpenRelease={handleOpenReleaseUrlSafe}
        onViewChanges={() => {
          setUpdateBannerDismissed(true);
          handleOpenWhatsNew(null);
        }}
        onDismiss={() => setUpdateBannerDismissed(true)}
      />

      {/* Remote Global Announcements (Toast & Modal Popup) */}
      {!bossModeActive && (
        <AnnouncementOverlays
          toastItem={activeAnnouncementToast}
          modalItem={activeAnnouncementModal}
          hideToast={updateBannerVisible}
          onAction={handleAnnouncementAction}
          onDismiss={handleDismissAnnouncement}
          onSnooze={handleSnoozeAnnouncement}
        />
      )}

      {/* Chrome-Style Extension Action Popup (Web Preview & Electron Download Fallback) */}
      <ExtensionPopupPopover
        extension={activeExtensionPopup}
        isElectron={isElectron}
        errorMessage={extensionPopupError}
        onClose={() => {
          setActiveExtensionPopup(null);
          setExtensionPopupError('');
        }}
        onToggleExtension={handleToggleExtension}
        onOpenExternalUrl={(url) => handleNavigate(activeTab.id, url)}
        onRetryElectronPopup={(id) => {
          const target = state.extensions.find((e) => e.id === id);
          if (target) handleOpenExtensionPopup(target);
        }}
      />

      {/* Full Settings Modal */}
      <SettingsModal
        open={settingsOpen}
        initialTab={settingsInitialTab}
        theme={state.theme}
        forceDark={state.forceDark}
        privacy={state.privacy}
        spoofProfile={state.spoofProfile}
        cameraPolicy={state.cameraPolicy}
        micPolicy={state.micPolicy}
        micIntensity={state.micIntensity}
        toolbarLayout={state.toolbarLayout}
        savedPasswords={state.savedPasswords}
        neverSaveOrigins={state.neverSavePasswordOrigins}
        blockedHitCount={state.blockedHitCount}
        dataSavedStats={dataSavedStats}
        isElectron={isElectron}
        updateState={updateState}
        onCheckForUpdates={() => {
          if (state.privacy.nationalInternetMode) {
            setUpdateState((prev) => ({
              ...prev,
              status: 'error',
              manual: true,
              errorMessage: tr(
                'در حالت نت ملی، ارتباط با سرورهای خارجی از جمله گیت‌هاب متوقف شده است.',
                'In National Net Mode, external update checks including GitHub are paused.'
              ),
              checkedAt: Date.now(),
            }));
            return;
          }
          const bridge = getElectronBridge();
          if (bridge?.checkForUpdates) {
            bridge.checkForUpdates().catch(() => {});
            return;
          }
          setUpdateState((prev) => ({ ...prev, status: 'checking', manual: true, errorMessage: '' }));
          fetch('https://api.github.com/repos/keyxerxes/sepanj-browser/releases/latest', {
            headers: { Accept: 'application/vnd.github+json' },
          })
            .then(async (res) => {
              if (res.status === 404) {
                setUpdateState((prev) => ({
                  ...prev,
                  status: 'not-available',
                  manual: true,
                  errorMessage: '',
                  checkedAt: Date.now(),
                }));
                return;
              }
              if (!res.ok) throw new Error(`HTTP ${res.status}`);
              const data = (await res.json()) as {
                tag_name?: string;
                body?: string;
                html_url?: string;
                assets?: { name?: string; browser_download_url?: string }[];
              };
              const remoteVer = String(data.tag_name || '').replace(/^v/i, '');
              const portableAsset = data.assets?.find(
                (a) =>
                  a.name &&
                  /portable/i.test(a.name) &&
                  /\.exe$/i.test(a.name) &&
                  a.browser_download_url?.startsWith('https://github.com/keyxerxes/sepanj-browser/')
              );
              const safeUrl =
                portableAsset?.browser_download_url ||
                (data.html_url?.startsWith('https://github.com/keyxerxes/sepanj-browser/')
                  ? data.html_url
                  : 'https://github.com/keyxerxes/sepanj-browser/releases/latest');
              const parseParts = (v: string) =>
                v
                  .replace(/^v/i, '')
                  .split('-')[0]
                  .split('.')
                  .map((n) => Number.parseInt(n, 10) || 0);
              const r = parseParts(remoteVer);
              const c = parseParts(updateState.currentVersion);
              const isNewer =
                r[0] > c[0] ||
                (r[0] === c[0] && r[1] > c[1]) ||
                (r[0] === c[0] && r[1] === c[1] && r[2] > c[2]);
              if (remoteVer && isNewer) {
                setUpdateState((prev) => ({
                  ...prev,
                  status: 'available',
                  latestVersion: remoteVer,
                  isPortable: true,
                  downloadUrl: safeUrl,
                  releaseNotes: String(data.body || '').slice(0, 12000),
                  errorMessage: '',
                  checkedAt: Date.now(),
                }));
              } else {
                setUpdateState((prev) => ({
                  ...prev,
                  status: 'not-available',
                  errorMessage: '',
                  checkedAt: Date.now(),
                }));
              }
            })
            .catch(() => {
              setUpdateState((prev) => ({
                ...prev,
                status: 'error',
                errorMessage: tr(
                  'ارتباط با سرور گیت‌هاب برقرار نشد. اتصال اینترنت خود را بررسی کنید.',
                  'Could not reach GitHub servers. Please check your internet connection.'
                ),
                checkedAt: Date.now(),
              }));
            });
        }}
        onDownloadUpdate={() => {
          const bridge = getElectronBridge();
          bridge?.downloadUpdate?.().catch(() => {});
        }}
        onInstallUpdate={() => {
          const bridge = getElectronBridge();
          bridge?.installUpdate?.().catch(() => {});
        }}
        onOpenReleasePage={handleOpenReleaseUrlSafe}
        onOpenWhatsNew={() => handleOpenWhatsNew(null)}
        onClose={() => setSettingsOpen(false)}
        onToggleTheme={() =>
          setState((p) => ({ ...p, theme: p.theme === 'dark' ? 'light' : 'dark' }))
        }
        onToggleForceDark={() => setState((p) => ({ ...p, forceDark: !p.forceDark }))}
        onUpdatePrivacy={(nextPrivacy: PrivacySettings) =>
          setState((p) => ({ ...p, privacy: nextPrivacy }))
        }
        onUpdateSpoof={(nextSpoof: SpoofProfile) =>
          setState((p) => ({ ...p, spoofProfile: nextSpoof }))
        }
        onUpdateMediaPolicies={(cam, mic, intensity) =>
          setState((p) => ({
            ...p,
            cameraPolicy: cam,
            micPolicy: mic,
            micIntensity: intensity,
          }))
        }
        onUpdateToolbarLayout={(nextLayout: ToolbarLayoutConfig) =>
          setState((p) => ({ ...p, toolbarLayout: sanitizeToolbarLayout(nextLayout) }))
        }
        onSavePassword={handleSavePassword}
        onDeletePassword={handleDeletePassword}
        onRemoveNeverSaveOrigin={handleRemoveNeverSaveOrigin}
        onClearDataNow={() => {
          getElectronBridge()
            ?.clearBrowsingData?.({ cache: true, cookies: true }, activePartition)
            .catch(() => {});
          setState((p) => ({ ...p, history: [], blockedHitCount: 0 }));
        }}
        performance={state.performance}
        bossMode={state.bossMode}
        sleepingTabsCount={state.tabs.filter((t) => t.sleeping).length}
        openTabsCount={state.tabs.length}
        onUpdatePerformance={(nextPerf: PerformanceSettings) => {
          if (nextPerf.hardwareAcceleration !== state.performance.hardwareAcceleration) {
            getElectronBridge()
              ?.setHardwareAcceleration?.(nextPerf.hardwareAcceleration)
              .catch(() => {});
          }
          setState((p) => ({ ...p, performance: sanitizePerformanceSettings(nextPerf) }));
        }}
        onUpdateBossMode={(nextBoss: BossModeSettings) =>
          setState((p) => ({ ...p, bossMode: sanitizeBossModeSettings(nextBoss) }))
        }
        onReclaimMemoryNow={handleReclaimMemoryNow}
        startupMode={state.startupMode || 'clean-with-restore'}
        onUpdateStartupMode={(mode: StartupSessionMode) =>
          setState((p) => ({ ...p, startupMode: sanitizeStartupMode(mode) }))
        }
      />

      {/* Sepanj Web Store (32 Educational, 3D Game, Casual & Utility Apps + Dev Guide) */}
      <SepanjWebStoreModal
        open={sepanjStoreOpen}
        initialTab={sepanjStoreTab}
        installedExtensions={state.extensions}
        onClose={() => setSepanjStoreOpen(false)}
        onInstallStoreApp={handleInstallStoreApp}
        onRemoveStoreApp={handleRemoveStoreApp}
        onLaunchStoreApp={(appId) => {
          setSepanjStoreOpen(false);
          setActiveStoreAppId(appId);
        }}
      />

      {/* Interactive Sepanj Store Extension App Runner */}
      <SepanjAppRunnerModal
        appId={activeStoreAppId}
        onClose={() => setActiveStoreAppId(null)}
        onOpenStore={() => {
          setSepanjStoreTab('store');
          setSepanjStoreOpen(true);
        }}
      />

      {/* Searchable Complete Browser User Guide (Bottom-Right Home Help Button) */}
      <BrowserHelpModal
        open={helpModalOpen}
        onClose={() => setHelpModalOpen(false)}
        onOpenStore={() => {
          setSepanjStoreTab('store');
          setSepanjStoreOpen(true);
        }}
        onOpenToolbarSettings={() => handleOpenSettingsTab('toolbar')}
      />

      {/* Per-Tab Smart Power Tools Popover */}
      <PagePowerToolsPopover
        open={powerToolsOpen}
        tabTitle={activeTab?.title || tr('تب فعال', 'Active Tab')}
        tools={activeTabTools}
        cameraPolicy={state.cameraPolicy}
        slideSnapperStatus={slideSnapperStatus}
        slideCount={snappedSlides.length}
        timeMirrorOpen={timeMirrorOpen}
        beforeEraseWatching={beforeEraseWatching}
        beforeEraseCount={beforeEraseState.frames.length}
        replayBuffering={Boolean(replayTabId)}
        replayBufferedSeconds={Math.round(sumReplayDurationMs(replaySegments) / 1000)}
        onClose={() => setPowerToolsOpen(false)}
        onUpdateTools={(patch) => handleUpdateTabTools(patch)}
        onForcePip={() => {
          void handleForceTabPip();
        }}
        onOpenAssetGrabber={() => {
          void handleOpenAssetGrabber();
        }}
        onOpenCleanReader={() => {
          void handleOpenCleanReader();
        }}
        onOpenSlideSnapper={() => {
          void handleOpenSlideSnapper();
        }}
        onToggleTimeMirror={() => {
          void handleToggleTimeMirror();
        }}
        onOpenClassReplay={() => {
          void handleOpenClassReplay();
        }}
        onToggleBossMode={handleToggleBossMode}
        onToggleFreezeCamera={handleToggleFreezeCamera}
      />

      {/* Page Assets, Images, PDFs & Links Grabber Modal */}
      <AssetGrabberModal
        open={assetGrabberOpen}
        loading={assetGrabberLoading}
        pageTitle={activeTab?.title || tr('تب فعال', 'Active Tab')}
        assets={extractedAssets}
        onClose={() => setAssetGrabberOpen(false)}
        onRefresh={() => {
          void handleOpenAssetGrabber();
        }}
        onDownloadAsset={handleDownloadExtractedAsset}
        onOpenLink={(url) => {
          if (activeTab) handleNavigate(activeTab.id, url);
        }}
      />

      {/* Distraction-Free Clean Reader & PDF Export Modal */}
      <CleanReaderModal
        open={readerOpen}
        loading={readerLoading}
        article={readerArticle}
        exportingPdf={exportingPdf}
        pdfFooterOptions={pdfFooterOptions}
        onClose={() => setReaderOpen(false)}
        onRefresh={() => {
          void handleOpenCleanReader();
        }}
        onExportPdf={() => {
          void handleExportArticlePdf();
        }}
        onChangePdfFooterOptions={setPdfFooterOptions}
      />

      {/* Auto Slide-Snapper & Multi-Page PDF Album Modal */}
      <SlideSnapperModal
        open={slideSnapperOpen}
        tabTitle={activeTab?.title || tr('تب فعال', 'Active Tab')}
        status={slideSnapperStatus}
        crop={slideSnapperCrop}
        intervalMs={slideSnapperIntervalMs}
        threshold={slideSnapperThreshold}
        previewDataUrl={slideSnapperPreviewUrl}
        previewLoading={slideSnapperPreviewLoading}
        slides={snappedSlides}
        exportingPdf={exportingPdf}
        pdfExportProgress={slidePdfProgress}
        pdfFooterOptions={pdfFooterOptions}
        pdfCompression={slidePdfCompression}
        onClose={() => setSlideSnapperOpen(false)}
        onRefreshPreview={() => {
          void refreshSlideSnapperPreview();
        }}
        onChangeCrop={(nextCrop) => {
          setSlideSnapperCrop(nextCrop);
          lastSlideSigRef.current = null;
        }}
        onChangeInterval={setSlideSnapperIntervalMs}
        onChangeThreshold={setSlideSnapperThreshold}
        onStartWatching={handleStartSlideWatching}
        onPauseWatching={() => setSlideSnapperStatus('paused')}
        onResumeWatching={() => setSlideSnapperStatus('watching')}
        onStopWatching={() => setSlideSnapperStatus('idle')}
        onSnapNow={() => {
          void captureSlideFrameOnce(true);
        }}
        onDeleteSlide={(id) =>
          setSnappedSlides((prev) => prev.filter((item) => item.id !== id))
        }
        onClearSlides={() => {
          setSnappedSlides([]);
          lastSlideSigRef.current = null;
        }}
        onDownloadSlide={handleDownloadSingleSlide}
        onExportSlidesPdf={() => {
          void handleExportSlidesPdf();
        }}
        onChangePdfFooterOptions={setPdfFooterOptions}
        onChangePdfCompression={setSlidePdfCompression}
      />

      {/* Rolling Class Replay Buffer (Video + Tab Audio) Modal */}
      <ClassReplayModal
        open={replayModalOpen}
        isBuffering={Boolean(replayTabId)}
        tabTitle={
          (replayTabId && state.tabs.find((t) => t.id === replayTabId)?.title) ||
          activeTab?.title ||
          tr('تب فعال', 'Active Tab')
        }
        bufferDurationSeconds={state.performance.replayDurationSeconds}
        hasLiveAudio={replayHasLiveAudio}
        segments={replaySegments}
        onClose={() => setReplayModalOpen(false)}
        onStartBuffering={() => {
          void handleStartReplayBuffering();
        }}
        onStopBuffering={handleStopReplayBuffering}
        onRefreshLatest={async () => {
          if (replayControllerRef.current) {
            await replayControllerRef.current.flushCurrentSegment();
          }
        }}
        onOpenPerformanceSettings={() => {
          setReplayModalOpen(false);
          handleOpenSettingsTab('performance');
        }}
      />
      {/* Dedicated In-App Print Preview & Settings Overlay */}
      <PrintPreviewModal
        open={printPreviewOpen}
        source={printPreviewSource}
        onClose={() => setPrintPreviewOpen(false)}
      />

      {/* Stealth Screen & External App Window Recorder Source Picker */}
      <ScreenRecordPickerModal
        open={screenRecordPickerOpen}
        isElectron={Boolean(getElectronBridge()?.isElectron)}
        loading={desktopSourcesLoading}
        sources={desktopSources}
        includeSystemAudio={recordIncludeSystemAudio}
        minimizeOnStart={recordMinimizeOnStart}
        onToggleSystemAudio={setRecordIncludeSystemAudio}
        onToggleMinimizeOnStart={setRecordMinimizeOnStart}
        onRefreshSources={() => {
          void refreshDesktopSources();
        }}
        onStartViewport={() => {
          void handleStartScreenRecording();
        }}
        onStartDesktopSource={(src) => {
          void handleStartDesktopRecording(src);
        }}
        onClose={() => setScreenRecordPickerOpen(false)}
      />
    </div>
    </LanguageProvider>
  );
}
