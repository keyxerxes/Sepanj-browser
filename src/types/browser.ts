export type ThemeMode = 'light' | 'dark';
export type CoreBrowserLanguage = 'fa' | 'en';
export type ExtendedBrowserLanguage =
  | 'prs'
  | 'tg'
  | 'pl'
  | 'ru'
  | 'de'
  | 'az-IR'
  | 'ckb'
  | 'lrc'
  | 'bal'
  | 'glk';
export type BrowserLanguage = CoreBrowserLanguage | ExtendedBrowserLanguage;

export type CameraPolicy =
  | 'allow'
  | 'loading'
  | 'low-quality'
  | 'pixelated'
  | 'noisy'
  | 'glitch'
  | 'freeze'
  | 'deny';
export type MicPolicy = 'allow' | 'deny' | 'degraded';
export type MicDegradeIntensity = 'low' | 'medium' | 'high';

export type GenericPermissionState = 'allow' | 'deny' | 'ask';

export type SitePermissionKind =
  | 'camera'
  | 'microphone'
  | 'media'
  | 'geolocation'
  | 'notifications'
  | 'clipboard-read'
  | 'clipboard-write'
  | 'display-capture'
  | 'midi'
  | 'pointerLock'
  | 'openExternal'
  | 'fullscreen'
  | 'other';

export interface SiteOriginPermissions {
  camera?: CameraPolicy | 'ask';
  microphone?: MicPolicy | 'ask';
  geolocation?: GenericPermissionState;
  notifications?: GenericPermissionState;
  'clipboard-read'?: GenericPermissionState;
  'clipboard-write'?: GenericPermissionState;
  'display-capture'?: GenericPermissionState;
  midi?: GenericPermissionState;
  pointerLock?: GenericPermissionState;
  openExternal?: GenericPermissionState;
  fullscreen?: GenericPermissionState;
  other?: GenericPermissionState;
}

export type SidebarUtility =
  | null
  | 'sessions'
  | 'scratchpad'
  | 'timer'
  | 'translate'
  | 'downloads'
  | 'history'
  | 'bookmarks'
  | 'extensions';

export interface RubaiPoem {
  id: string;
  title: string;
  poet: string;
  couplets: [string[], string[]];
  ganjoorUrl?: string;
  source: 'ganjoor' | 'offline';
}

export type WorkspaceColor = 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky' | 'violet';
export type WorkspaceIcon = 'user' | 'graduation' | 'briefcase' | 'shield' | 'sparkles';
export type TabGroupColor = 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky' | 'violet' | 'slate';

export interface WorkspaceItem {
  id: string;
  name: string;
  color: WorkspaceColor;
  icon: WorkspaceIcon;
  isGuest?: boolean;
  createdAt: number;
}

export interface TabGroupItem {
  id: string;
  title: string;
  color: TabGroupColor;
  collapsed: boolean;
  workspaceId: string;
}

export interface BrowserTab {
  id: string;
  title: string;
  url: string;
  pinned: boolean;
  muted: boolean;
  sleeping: boolean;
  history: string[];
  historyIndex: number;
  zoom: number;
  accentColor?: string;
  groupId?: string;
  lastActiveAt: number;
  canGoBack?: boolean;
  canGoForward?: boolean;
  loading?: boolean;
}

export interface WorkspaceSnapshot {
  tabs: BrowserTab[];
  activeTabId: string;
  splitTabId: string | null;
  bookmarks: BookmarkItem[];
  history: HistoryItem[];
  tabGroups: TabGroupItem[];
}

export type PdfAnnotationTool = 'select' | 'highlight' | 'pen' | 'text' | 'note' | 'eraser';

export interface PdfNormalizedRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PdfHighlightAnnotation {
  id: string;
  page: number;
  color: string;
  rects: PdfNormalizedRect[];
  textSnippet?: string;
  createdAt: number;
}

export interface PdfNormalizedPoint {
  x: number;
  y: number;
}

export interface PdfStrokeAnnotation {
  id: string;
  page: number;
  color: string;
  widthRatio: number;
  opacity: number;
  points: PdfNormalizedPoint[];
  createdAt: number;
}

export interface PdfTextAnnotation {
  id: string;
  page: number;
  x: number;
  y: number;
  text: string;
  color: string;
  fontSize: number;
  dir: 'auto' | 'rtl' | 'ltr';
  createdAt: number;
}

export interface PdfStickyNoteAnnotation {
  id: string;
  page: number;
  x: number;
  y: number;
  text: string;
  color: string;
  collapsed?: boolean;
  createdAt: number;
}

export interface PdfDocumentAnnotations {
  highlights: PdfHighlightAnnotation[];
  strokes: PdfStrokeAnnotation[];
  textNotes: PdfTextAnnotation[];
  stickyNotes: PdfStickyNoteAnnotation[];
  rotations: Record<number, number>;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  createdAt: number;
}

export interface HistoryItem {
  id: string;
  title: string;
  url: string;
  visitedAt: number;
}

export interface DownloadItem {
  id: string;
  filename: string;
  url: string;
  totalBytes: number;
  receivedBytes: number;
  state: 'progressing' | 'paused' | 'completed' | 'cancelled';
  startedAt: number;
}

export interface ExtensionItem {
  id: string;
  runtimeId?: string;
  name: string;
  version: string;
  description: string;
  source: 'webstore' | 'crx' | 'unpacked' | 'sepanj-store';
  storeAppId?: string;
  enabled: boolean;
  permissions: string[];
  actionPopup?: string;
  optionsPage?: string;
  iconDataUrl?: string;
  storeUrl?: string;
  pinned?: boolean;
  installed?: boolean;
}

export interface SavedPasswordItem {
  id: string;
  origin: string;
  username: string;
  password: string;
  updatedAt: number;
}

export interface PasswordPromptRequest {
  id: string;
  origin: string;
  username: string;
  password: string;
  isUpdate?: boolean;
}

export interface SpoofProfile {
  id: 'native' | 'win11-chrome' | 'macos-safari' | 'linux-firefox' | 'custom';
  label: string;
  userAgent: string;
  platform: string;
  chPlatform: string;
  platformVersion: string;
  brands: { brand: string; version: string }[];
}

export interface WallpaperOption {
  id: string;
  name: string;
  url: string | null;
  previewClass?: string;
  tone: 'light' | 'dark';
}

export type NationalSearchEngine = 'zarebin' | 'parsijoo' | 'gerdoo' | 'local';

export interface PrivacySettings {
  httpsOnly: boolean;
  adAndTrackerBlocking: boolean;
  webrtcIpProtection: boolean;
  safeSearch: boolean;
  clearDataOnExit: boolean;
  customBlockedDomains: string[];
  dataSaverEnabled?: boolean;
  dataSaverBlockImages?: boolean;
  dataSaverBlockWebFonts?: boolean;
  dataSaverBlockMediaAutoplay?: boolean;
  nationalInternetMode?: boolean;
  nationalSearchEngine?: NationalSearchEngine;
}

export interface PermissionPromptRequest {
  id: string;
  origin: string;
  kind: SitePermissionKind;
  rawPermission?: string;
  mediaTypes?: ('video' | 'audio')[];
  fromElectron?: boolean;
}

export interface PermissionPromptDecision {
  allowed: boolean;
  cameraPolicy?: CameraPolicy;
  micPolicy?: MicPolicy;
  micIntensity?: MicDegradeIntensity;
  remember: boolean;
}

export type ToolbarWidgetId =
  | 'camera'
  | 'mic'
  | 'extensions'
  | 'find'
  | 'screenshot'
  | 'screen-record'
  | 'split-view'
  | 'force-dark'
  | 'theme'
  | 'scratchpad'
  | 'timer'
  | 'translate'
  | 'downloads'
  | 'bookmarks'
  | 'history'
  | 'zoom'
  | 'mute-tab'
  | 'copy-url'
  | 'home'
  | 'fullscreen'
  | 'zen-mode'
  | 'clear-cache'
  | 'passwords'
  | 'privacy-shield'
  | 'data-saver'
  | 'unlock-copy'
  | 'element-zapper'
  | 'video-booster'
  | 'timer-boost'
  | 'asset-grabber'
  | 'network-stutter'
  | 'volume-boost'
  | 'voice-clarity'
  | 'clean-reader'
  | 'slide-snapper'
  | 'class-replay'
  | 'boss-mode'
  | 'sessions'
  | 'always-on-top'
  | 'time-mirror';

export type NetworkStutterMode = 'off' | 'slow-2g' | 'unstable' | 'offline';

export interface TabPowerToolsState {
  unlockCopy: boolean;
  zapperActive: boolean;
  videoSpeed: number;
  timerSpeed: number;
  networkStutter: NetworkStutterMode;
  volumeBoost: number;
  voiceClarity: boolean;
  audioTap?: boolean;
}

export type PerformancePreset = 'eco' | 'balanced' | 'performance';

export interface PerformanceSettings {
  preset: PerformancePreset;
  autoSleepEnabled: boolean;
  autoSleepMinutes: 5 | 15 | 30 | 60;
  replayDurationSeconds: 30 | 60 | 120;
  replayFps: 8 | 10 | 15;
  replayMaxWidth: 960 | 1280;
  reduceAnimations: boolean;
  hardwareAcceleration: boolean;
}

export interface BossModeSettings {
  switchToSafeTab: boolean;
  muteActiveAudio: boolean;
}

export interface ReplaySegmentItem {
  id: string;
  startedAt: number;
  endedAt: number;
  durationMs: number;
  blob: Blob;
  url: string;
  mimeType: string;
  sizeBytes: number;
  hasAudio: boolean;
}

export interface CleanArticleBlock {
  type: 'heading' | 'paragraph' | 'quote' | 'code' | 'list' | 'image';
  level?: number;
  text?: string;
  items?: string[];
  src?: string;
  alt?: string;
}

export interface CleanArticleData {
  title: string;
  byline: string;
  siteName: string;
  url: string;
  dir: 'rtl' | 'ltr';
  wordCount: number;
  readingMinutes: number;
  blocks: CleanArticleBlock[];
}

export interface SlideCropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CapturedSlideItem {
  id: string;
  index: number;
  dataUrl: string;
  width: number;
  height: number;
  diffPercent: number;
  capturedAt: number;
  signature?: number[];
  manual?: boolean;
}

export type SlidePdfCompressionMode = 'auto' | 'compact' | 'original';

export interface SlidePdfCompressionOptions {
  mode: SlidePdfCompressionMode;
  dedupeSimilar: boolean;
}

export interface PdfFooterOptions {
  includeBrowserCredit: boolean;
  customWatermark: string;
}

export interface ExtractedPageAssetItem {
  id: string;
  kind: 'image' | 'pdf' | 'media' | 'link';
  url: string;
  label: string;
  meta?: string;
}

export interface ExtractedPageAssets {
  images: ExtractedPageAssetItem[];
  pdfs: ExtractedPageAssetItem[];
  media: ExtractedPageAssetItem[];
  links: ExtractedPageAssetItem[];
}

export type StartupSessionMode = 'clean-with-restore' | 'restore-auto';

export interface ClosedTabEntry {
  id: string;
  tab: BrowserTab;
  closedAt: number;
  workspaceId: string;
  groupSnapshot?: Omit<TabGroupItem, 'workspaceId'>;
}

export interface PreviousSessionSnapshot {
  id: string;
  savedAt: number;
  workspaceId: string;
  tabs: BrowserTab[];
  activeTabId: string;
  splitTabId: string | null;
  tabGroups: TabGroupItem[];
  dismissed?: boolean;
}

export interface SavedSessionSnapshot {
  id: string;
  name: string;
  createdAt: number;
  workspaceId: string;
  tabs: BrowserTab[];
  tabGroups: TabGroupItem[];
}

export interface ToolbarLayoutConfig {
  topBar: ToolbarWidgetId[];
  sidebar: ToolbarWidgetId[];
}

export interface BrowserPersistedState {
  language?: BrowserLanguage;
  additionalLanguagesEnabled?: boolean;
  theme: ThemeMode;
  forceDark: boolean;
  wallpaperId: string;
  customWallpaperUrl: string;
  sidebarCollapsed: boolean;
  startupMode?: StartupSessionMode;
  previousSession?: PreviousSessionSnapshot | null;
  closedTabs?: ClosedTabEntry[];
  savedSessions?: SavedSessionSnapshot[];
  tabs: BrowserTab[];
  activeTabId: string;
  splitTabId: string | null;
  tabGroups?: TabGroupItem[];
  workspaces?: WorkspaceItem[];
  activeWorkspaceId?: string;
  workspaceSnapshots?: Record<string, WorkspaceSnapshot>;
  bookmarks: BookmarkItem[];
  history: HistoryItem[];
  scratchpad: string;
  privacy: PrivacySettings;
  performance: PerformanceSettings;
  bossMode: BossModeSettings;
  spoofProfile: SpoofProfile;
  toolbarLayout: ToolbarLayoutConfig;
  savedPasswords: SavedPasswordItem[];
  neverSavePasswordOrigins: string[];
  cameraPolicy: CameraPolicy;
  micPolicy: MicPolicy;
  micIntensity: MicDegradeIntensity;
  sitePermissions: Record<string, SiteOriginPermissions>;
  extensions: ExtensionItem[];
  blockedHitCount: number;
}

export type AppUpdateStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'not-available'
  | 'downloading'
  | 'downloaded'
  | 'installing'
  | 'error';

export interface AppUpdateState {
  status: AppUpdateStatus;
  currentVersion: string;
  latestVersion: string | null;
  releaseNotes: string;
  isPortable: boolean;
  downloadUrl: string;
  percent: number;
  bytesPerSecond: number;
  transferred: number;
  total: number;
  errorMessage: string;
  manual: boolean;
  checkedAt: number | null;
  isPackaged: boolean;
}
