import { Component, useState, useEffect, useMemo, useRef, useCallback, type ReactNode } from 'react';
import {
  BedDouble,
  ShieldAlert,
  ExternalLink,
  RefreshCw,
  Globe,
  ShieldCheck,
  FileText,
  FolderOpen,
  Upload,
  Music,
} from 'lucide-react';
import type {
  BrowserTab,
  CameraPolicy,
  MicPolicy,
  MicDegradeIntensity,
  SpoofProfile,
  PermissionPromptRequest,
  PrivacySettings,
  SiteOriginPermissions,
  TabPowerToolsState,
  PreviousSessionSnapshot,
  AppUpdateState,
} from '../types/browser';
import {
  resolveNavigationInput,
  parseSepanjSearchUrl,
  detectMediaKindFromUrl,
  isLocalFileUrl,
  extractLocalDisplayPath,
  isBuiltInPdfTarget,
} from '../utils/browserEngine';
import { NewTabPage } from './NewTabPage';
import { PdfViewer } from './PdfViewer';
import {
  MediaLabPage,
  IdentityLabPage,
  ArticleLabPage,
  SearchResultsPage,
} from './InternalPages';
import { WhatsNewPage } from './WhatsNewPage';
import { parseWhatsNewUrl, WHATS_NEW_URL } from '../utils/releaseNotes';
import { useI18n } from '../i18n';
import type { PrintPreviewPayload } from '../utils/printEngine';

class PdfViewerErrorBoundary extends Component<
  {
    resetKey: string;
    onFallback?: () => void;
    labels: { title: string; retry: string; native: string };
    children: ReactNode;
  },
  { hasError: boolean; message: string }
> {
  state = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'PDF rendering error' };
  }

  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, message: '' });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-[#EEF1F5] dark:bg-[#101319] p-6 text-center">
          <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#181B22] p-6 shadow-md space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400">
              <FileText className="h-6 w-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {this.props.labels.title}
              </h3>
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {this.state.message}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#111318] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{this.props.labels.retry}</span>
              </button>
              {this.props.onFallback && (
                <button
                  type="button"
                  onClick={this.props.onFallback}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-semibold text-white"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>{this.props.labels.native}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

interface BrowserViewportProps {
  tab: BrowserTab;
  isPrimary: boolean;
  privacy: PrivacySettings;
  forceDark: boolean;
  wallpaperId: string;
  customWallpaperUrl: string;
  spoofProfile: SpoofProfile;
  cameraPolicy: CameraPolicy;
  micPolicy: MicPolicy;
  micIntensity: MicDegradeIntensity;
  sitePermissions: Record<string, SiteOriginPermissions>;
  findQuery: string;
  reloadNonce?: number;
  workspacePartition?: string;
  forceNativePdfView?: boolean;
  onSelectWallpaper: (id: string) => void;
  onSetCustomWallpaper: (url: string) => void;
  onNavigate: (tabId: string, input: string) => void;
  onWakeTab: (tabId: string) => void;
  onFocusTab: () => void;
  onOpenSettings: () => void;
  onOpenSitePermissions: () => void;
  onQuickTranslate: (text: string) => void;
  onCaptureScreenshot: () => void;
  onRequestPermission: (kind: PermissionPromptRequest['kind'], origin: string) => Promise<{
    cameraPolicy: CameraPolicy;
    micPolicy: MicPolicy;
    micIntensity: MicDegradeIntensity;
  }>;
  onChangeCameraPolicy?: (policy: CameraPolicy) => void;
  onOpenHelp?: () => void;
  onOpenStore?: () => void;
  tabTools?: TabPowerToolsState;
  onZapperExited?: (tabId: string) => void;
  localFileMeta?: { name: string; mime: string };
  onOpenLocalFiles?: (files: FileList | File[], targetTabId?: string) => void;
  onForceNativeView?: (tabId: string) => void;
  onTitleDetected?: (tabId: string, detectedTitle: string) => void;
  onRequestPrintPreview?: (payload: PrintPreviewPayload) => void;
  previousSession?: PreviousSessionSnapshot | null;
  onRestorePreviousSession?: () => void;
  onDismissPreviousSession?: () => void;
  onOpenSessionsDrawer?: () => void;
  updateState?: AppUpdateState;
  onOpenReleasePage?: (url?: string) => void;
  onDownloadUpdate?: () => void;
  onInstallUpdate?: () => void;
}

function TextPreviewViewer({ url, title }: { url: string; title: string }) {
  const { tr } = useI18n();
  const [content, setContent] = useState<string>('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    fetch(url, { signal: controller.signal })
      .then((r) => r.text())
      .then((txt) => {
        if (active) {
          setContent(txt.slice(0, 1_500_000));
          setFailed(false);
        }
      })
      .catch((err) => {
        if (active && err?.name !== 'AbortError') setFailed(true);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [url]);

  if (failed) {
    return (
      <div className="flex h-full w-full items-center justify-center p-8 text-xs text-slate-500 dark:text-slate-400">
        {tr('امکان خواندن متن این فایل وجود نداشت.', 'Unable to read text content from this file.')}
      </div>
    );
  }

  return (
    <div className="h-full w-full overflow-auto bg-[#FAFAFA] dark:bg-[#0F1218] p-4 sm:p-6">
      <div className="mx-auto max-w-4xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161A23] shadow-sm overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-4 py-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          <span className="truncate font-mono-code" dir="ltr">
            {title}
          </span>
        </div>
        <pre
          dir="auto"
          className="p-4 sm:p-5 text-xs sm:text-[13px] leading-relaxed font-mono-code text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words"
        >
          {content}
        </pre>
      </div>
    </div>
  );
}

function getOriginSafe(rawUrl: string): string {
  try {
    return new URL(rawUrl).origin;
  } catch {
    return rawUrl;
  }
}

export function BrowserViewport({
  tab,
  isPrimary,
  privacy,
  forceDark,
  wallpaperId,
  customWallpaperUrl,
  spoofProfile,
  cameraPolicy,
  micPolicy,
  micIntensity,
  sitePermissions,
  findQuery,
  reloadNonce = 0,
  workspacePartition,
  forceNativePdfView = false,
  onSelectWallpaper,
  onSetCustomWallpaper,
  onNavigate,
  onWakeTab,
  onFocusTab,
  onOpenSettings,
  onOpenSitePermissions,
  onQuickTranslate,
  onCaptureScreenshot,
  onRequestPermission,
  onChangeCameraPolicy,
  onOpenHelp,
  onOpenStore,
  tabTools,
  onZapperExited,
  localFileMeta,
  onOpenLocalFiles,
  onForceNativeView,
  onTitleDetected,
  onRequestPrintPreview,
  previousSession,
  onRestorePreviousSession,
  onDismissPreviousSession,
  onOpenSessionsDrawer,
  updateState,
  onOpenReleasePage,
  onDownloadUpdate,
  onInstallUpdate,
}: BrowserViewportProps) {
  const { language, dir, tr } = useI18n();
  const isExternalHttp =
    tab.url.startsWith('https://') || tab.url.startsWith('http://');
  const isElectronRuntime =
    typeof window !== 'undefined' &&
    Boolean((window as unknown as { sepanjAPI?: { isElectron?: boolean } }).sepanjAPI?.isElectron);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [compatMode, setCompatMode] = useState<'auto' | 'direct' | 'proxy'>('proxy');

  // Resolve effective camera & microphone mode for the current site origin
  const { effectiveCamera, effectiveMic } = useMemo(() => {
    const origin = getOriginSafe(tab.url);
    const site = sitePermissions[origin] || {};
    return {
      effectiveCamera:
        site.camera && site.camera !== 'ask' ? site.camera : cameraPolicy,
      effectiveMic:
        site.microphone && site.microphone !== 'ask' ? site.microphone : micPolicy,
    };
  }, [tab.url, sitePermissions, cameraPolicy, micPolicy]);

  // Reset compat override when navigating to a new external URL
  useEffect(() => {
    setCompatMode('proxy');
  }, [tab.url]);

  const postMediaConfigToFrame = useCallback(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(
        {
          type: 'sepanj:media-config',
          payload: {
            cameraMode: effectiveCamera,
            micMode: effectiveMic,
            micIntensity,
            forceDark,
            dataSaverEnabled: Boolean(privacy.dataSaverEnabled),
            dataSaverBlockMediaAutoplay: privacy.dataSaverBlockMediaAutoplay !== false,
            spoof: spoofProfile,
          },
        },
        '*'
      );
    } catch {
      // ignore cross-origin postMessage errors
    }
  }, [
    effectiveCamera,
    effectiveMic,
    micIntensity,
    forceDark,
    privacy.dataSaverEnabled,
    privacy.dataSaverBlockMediaAutoplay,
    spoofProfile,
  ]);

  const postTabToolsToFrame = useCallback(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win || !tabTools) return;
    try {
      win.postMessage(
        {
          type: 'sepanj:tab-tools',
          payload: tabTools,
        },
        '*'
      );
    } catch {
      // ignore cross-origin postMessage errors
    }
  }, [tabTools]);

  // Broadcast live camera/mic effect changes to the iframe without reloading it
  useEffect(() => {
    if (!isExternalHttp || isElectronRuntime) return;
    postMediaConfigToFrame();
  }, [isExternalHttp, isElectronRuntime, postMediaConfigToFrame]);

  // Broadcast live per-tab power tools (Unlock Copy, Zapper, Video Speed, Timer Boost, Network Stutter)
  useEffect(() => {
    if (!isExternalHttp || isElectronRuntime) return;
    postTabToolsToFrame();
  }, [isExternalHttp, isElectronRuntime, postTabToolsToFrame]);

  // Handle link navigation and power-tool messages from compatibility-proxied frames
  useEffect(() => {
    if (!isExternalHttp) return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (
        iframeRef.current?.contentWindow &&
        event.source !== iframeRef.current.contentWindow
      ) {
        return;
      }
      if (
        event.data &&
        event.data.type === 'sepanj:compat-navigate' &&
        typeof event.data.url === 'string' &&
        isPrimary
      ) {
        const nextUrl = event.data.url.trim();
        if (nextUrl.startsWith('http://') || nextUrl.startsWith('https://')) {
          onNavigate(tab.id, nextUrl);
        }
      } else if (
        event.data &&
        event.data.type === 'sepanj:zapper-exited'
      ) {
        onZapperExited?.(tab.id);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [isExternalHttp, isPrimary, onNavigate, onZapperExited, tab.id]);

  // Build real Permissions-Policy allow attribute for external iframes based on Settings + Per-Site rules
  const { iframeAllowAttr, permKey } = useMemo(() => {
    const origin = getOriginSafe(tab.url);
    const site = sitePermissions[origin] || {};

    const allowCamera = effectiveCamera !== 'deny';
    const allowMic = effectiveMic !== 'deny';
    const allowGeo = site.geolocation !== 'deny';
    const allowDisplay = site['display-capture'] !== 'deny';
    const allowClipRead = site['clipboard-read'] !== 'deny';
    const allowClipWrite = site['clipboard-write'] !== 'deny';
    const allowMidi = site.midi !== 'deny';
    const allowFullscreen = site.fullscreen !== 'deny';

    const tokens: string[] = ['autoplay *', 'encrypted-media *', 'speaker-selection *'];
    if (allowCamera) tokens.push('camera *');
    if (allowMic) tokens.push('microphone *');
    if (allowGeo) tokens.push('geolocation *');
    if (allowDisplay) tokens.push('display-capture *');
    if (allowClipRead) tokens.push('clipboard-read *');
    if (allowClipWrite) tokens.push('clipboard-write *');
    if (allowMidi) tokens.push('midi *');
    if (allowFullscreen) tokens.push('fullscreen *');

    return {
      iframeAllowAttr: tokens.join('; '),
      permKey: `${allowCamera ? 1 : 0}${allowMic ? 1 : 0}${allowGeo ? 1 : 0}${allowDisplay ? 1 : 0}`,
    };
  }, [tab.url, sitePermissions, effectiveCamera, effectiveMic]);

  if (tab.sleeping) {
    return (
      <div
        dir={dir}
        onClick={onFocusTab}
        className="flex h-full w-full flex-col items-center justify-center bg-[#F5F6F8] dark:bg-[#111318] p-8 text-center"
      >
        <div className="max-w-sm rounded-2xl bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-800 p-7 space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300">
            <BedDouble className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {tr('این تب در حالت خواب است', 'This tab is sleeping')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {tr(
                'برای آزادسازی حافظه رم، پردازش این صفحه متوقف شده است.',
                'This tab was suspended to free up memory.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onWakeTab(tab.id)}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-medium text-white transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{tr('بیدار کردن تب', 'Wake tab')}</span>
          </button>
        </div>
      </div>
    );
  }

  const securityCheck = resolveNavigationInput(tab.url, privacy, { lang: language });
  if (securityCheck.status === 'blocked-protocol' || securityCheck.status === 'blocked-domain') {
    return (
      <div
        dir={dir}
        onClick={onFocusTab}
        className="flex h-full w-full flex-col items-center justify-center bg-[#F5F6F8] dark:bg-[#111318] p-8 text-center"
      >
        <div className="max-w-md rounded-2xl bg-white dark:bg-[#181B22] border border-rose-200 dark:border-rose-900/60 p-7 space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {securityCheck.status === 'blocked-protocol'
                ? tr('پروتکل ناامن مسدود شد', 'Unsafe protocol blocked')
                : tr('دسترسی به این دامنه مسدود شد', 'Access to this domain is blocked')}
            </h2>
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {tr('سپر امنیتی مرورگر سپنج بر اساس قانون', 'Sepanj security shield blocked this URL by rule')}{' '}
              <span className="font-mono-code font-semibold text-rose-600 dark:text-rose-400">
                {securityCheck.matchedRule}
              </span>
              {tr(' از بارگذاری این آدرس جلوگیری کرد.', '.')}
            </p>
          </div>
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate(tab.id, 'sepanj://newtab')}
              className="rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2 text-xs font-medium"
            >
              {tr('بازگشت به صفحه اصلی', 'Back to home')}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              {tr('تنظیمات سپر امنیتی', 'Security settings')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const zoomStyle = tab.zoom !== 1 ? { zoom: tab.zoom } : undefined;

  const renderContent = () => {
    if (tab.url === 'sepanj://newtab') {
      return (
        <NewTabPage
          wallpaperId={wallpaperId}
          customWallpaperUrl={customWallpaperUrl}
          onSelectWallpaper={onSelectWallpaper}
          onSetCustomWallpaper={onSetCustomWallpaper}
          onNavigate={(input) => onNavigate(tab.id, input)}
          safeSearch={privacy.safeSearch}
          nationalInternetMode={Boolean(privacy.nationalInternetMode)}
          nationalSearchEngine={privacy.nationalSearchEngine || 'zarebin'}
          onOpenHelp={onOpenHelp}
          onOpenStore={onOpenStore}
          previousSession={previousSession}
          onRestorePreviousSession={onRestorePreviousSession}
          onDismissPreviousSession={onDismissPreviousSession}
          onOpenSessionsDrawer={onOpenSessionsDrawer}
        />
      );
    }

    if (tab.url === 'sepanj://media-lab') {
      return (
        <MediaLabPage
          cameraPolicy={cameraPolicy}
          micPolicy={micPolicy}
          micIntensity={micIntensity}
          onRequestPermission={onRequestPermission}
          onCaptureScreenshot={onCaptureScreenshot}
          onChangeCameraPolicy={onChangeCameraPolicy}
        />
      );
    }

    if (tab.url === 'sepanj://identity-lab') {
      return <IdentityLabPage spoofProfile={spoofProfile} onOpenSettings={onOpenSettings} />;
    }

    if (tab.url === 'sepanj://article') {
      return (
        <ArticleLabPage
          findQuery={isPrimary ? findQuery : ''}
          onQuickTranslate={onQuickTranslate}
        />
      );
    }

    if (tab.url.startsWith('sepanj://search')) {
      const parsed = parseSepanjSearchUrl(tab.url);
      return (
        <SearchResultsPage
          query={parsed.query}
          safeSearch={privacy.safeSearch}
          nationalInternetMode={Boolean(privacy.nationalInternetMode || parsed.national)}
          reloadNonce={reloadNonce}
          onSearch={(nextQuery) => onNavigate(tab.id, nextQuery)}
          onNavigateUrl={(targetUrl) => onNavigate(tab.id, targetUrl)}
        />
      );
    }

    if (tab.url.startsWith(WHATS_NEW_URL)) {
      const { fromVersion } = parseWhatsNewUrl(tab.url);
      return (
        <WhatsNewPage
          currentVersion={updateState?.currentVersion || '1.3.0'}
          fromVersion={fromVersion}
          updateState={updateState}
          onGoHome={() => onNavigate(tab.id, 'sepanj://newtab')}
          onOpenReleasePage={onOpenReleasePage}
          onDownloadUpdate={onDownloadUpdate}
          onInstallUpdate={onInstallUpdate}
        />
      );
    }

    const canReadDirectlyInStudio = isElectronRuntime || !isLocalFileUrl(tab.url);
    const usePdfStudio =
      canReadDirectlyInStudio &&
      isBuiltInPdfTarget(tab.url, localFileMeta?.mime) &&
      !forceNativePdfView;

    if (usePdfStudio) {
      return (
        <PdfViewerErrorBoundary
          resetKey={`${tab.id}:${tab.url}:${reloadNonce}`}
          onFallback={onForceNativeView ? () => onForceNativeView(tab.id) : undefined}
          labels={{
            title: tr('خطای غیرمنتظره در نمایشگر PDF', 'Unexpected PDF Viewer error'),
            retry: tr('تلاش مجدد', 'Retry'),
            native: tr('باز کردن در نمای وب کرومیوم', 'Open in Web / Chromium View'),
          }}
        >
          <PdfViewer
            tabId={tab.id}
            url={tab.url}
            title={localFileMeta?.name || tab.title}
            partition={workspacePartition}
            reloadNonce={reloadNonce}
            findQuery={isPrimary ? findQuery : ''}
            onQuickTranslate={onQuickTranslate}
            onForceNativeView={onForceNativeView}
            onTitleDetected={onTitleDetected}
            onRequestPrintPreview={onRequestPrintPreview}
          />
        </PdfViewerErrorBoundary>
      );
    }

    // In Electron Desktop mode, real Chromium WebContentsView renders directly over this surface
    if (isElectronRuntime) {
      return (
        <div
          dir={dir}
          className="relative flex h-full w-full items-center justify-center bg-white dark:bg-[#14171F]"
        >
          {tab.loading && (
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#181B22] px-4 py-2 text-xs text-slate-500 dark:text-slate-400">
              <RefreshCw className="h-3.5 w-3.5 animate-spin text-indigo-600 dark:text-indigo-400" />
              <span>{tr('در حال بارگذاری صفحه...', 'Loading page...')}</span>
            </div>
          )}
        </div>
      );
    }

    // Web preview: local disk file:// URLs (require drag/drop or file selection inside browser sandbox)
    if (isLocalFileUrl(tab.url)) {
      const displayPath = extractLocalDisplayPath(tab.url);
      return (
        <div
          dir={dir}
          className="flex h-full w-full flex-col items-center justify-center bg-[#F5F6F8] dark:bg-[#111318] p-6 sm:p-8 text-center"
        >
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-800 p-6 sm:p-7 space-y-4 shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
              <FolderOpen className="h-6 w-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {tr('باز کردن فایل از سیستم', 'Open Local System File')}
              </h2>
              <p
                dir="ltr"
                className="font-mono-code text-[11px] text-indigo-600 dark:text-indigo-400 bg-slate-50 dark:bg-slate-900/70 rounded-lg px-2.5 py-1.5 break-all"
              >
                {displayPath}
              </p>
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 pt-1">
                {tr(
                  'در نسخه دسکتاپ (Electron)، آدرس‌های فایل مثل C:/.../work.pdf مستقیماً باز می‌شوند. در پیش‌نمایش وب، مرورگر میزبان به‌خاطر امنیت سیستم‌عامل اجازه دسترسی خودکار به دیسک ندارد؛ فایل را بکشید و رها کنید یا یک‌بار انتخاب کنید:',
                  'In Desktop mode (Electron), local paths like C:/.../work.pdf open directly. In Web Preview, browser sandboxing requires dropping or picking the file once to display it:'
                )}
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2.5 text-xs font-medium text-white transition-colors">
              <Upload className="h-3.5 w-3.5" />
              <span>{tr('انتخاب و نمایش فایل', 'Choose & View File')}</span>
              <input
                type="file"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0 && onOpenLocalFiles) {
                    onOpenLocalFiles(e.target.files, tab.id);
                  }
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </div>
      );
    }

    // Web preview: locally opened blob: or data: files (PDF, image, video, audio, text, HTML)
    if (tab.url.startsWith('blob:') || tab.url.startsWith('data:')) {
      const mediaKind = detectMediaKindFromUrl(
        localFileMeta?.name ? `${tab.url}#${localFileMeta.name}` : tab.url,
        localFileMeta?.mime
      );
      const displayName = localFileMeta?.name || tab.title;

      if (mediaKind === 'image') {
        return (
          <div className="flex h-full w-full items-center justify-center bg-[#0F1218] p-4 overflow-auto">
            <img
              src={tab.url}
              alt={displayName}
              className="max-h-full max-w-full object-contain rounded-lg shadow-2xl"
            />
          </div>
        );
      }

      if (mediaKind === 'video') {
        return (
          <div className="flex h-full w-full items-center justify-center bg-[#0B0D12] p-4">
            <video
              src={tab.url}
              controls
              autoPlay
              className="max-h-full max-w-full rounded-xl shadow-2xl bg-black"
            />
          </div>
        );
      }

      if (mediaKind === 'audio') {
        return (
          <div
            dir={dir}
            className="flex h-full w-full items-center justify-center bg-[#F5F6F8] dark:bg-[#111318] p-6"
          >
            <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#181B22] p-6 space-y-4 shadow-md text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
                <Music className="h-6 w-6" />
              </div>
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {displayName}
              </div>
              <audio src={tab.url} controls autoPlay className="w-full" />
            </div>
          </div>
        );
      }

      if (mediaKind === 'text') {
        return <TextPreviewViewer url={tab.url} title={displayName} />;
      }

      if (mediaKind === 'pdf' || mediaKind === 'html') {
        return (
          <iframe
            src={tab.url}
            title={displayName}
            sandbox={mediaKind === 'html' ? 'allow-scripts allow-forms' : undefined}
            className={`h-full w-full border-0 ${mediaKind === 'pdf' ? 'bg-[#525659]' : 'bg-white'}`}
          />
        );
      }

      return (
        <div
          dir={dir}
          className="flex h-full w-full flex-col items-center justify-center bg-[#F5F6F8] dark:bg-[#111318] p-6 text-center"
        >
          <div className="max-w-sm w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#181B22] p-6 space-y-3 shadow-sm">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              <FileText className="h-5 w-5" />
            </div>
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {displayName}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tr(
                'این فرمت فایل پیش‌نمایش مستقیم درون‌مرورگری ندارد؛ می‌توانید آن را دانلود یا در سیستم باز کنید.',
                'This file format cannot be previewed directly inline; you can download or open it locally.'
              )}
            </p>
            <a
              href={tab.url}
              download={displayName}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-medium text-white transition-colors"
            >
              <span>{tr('ذخیره / باز کردن فایل', 'Download / Open File')}</span>
            </a>
          </div>
        </div>
      );
    }

    // Web preview fallback: External HTTP/HTTPS website viewport
    const useCompatProxy = compatMode !== 'direct';

    // Keep frameSrc stable across live camera toggles so the iframe & webcam NEVER reload or disconnect!
    const frameSrc = useCompatProxy
      ? `/api/proxy?url=${encodeURIComponent(tab.url)}`
      : tab.url;

    return (
      <div className="relative h-full w-full bg-white">
        <iframe
          ref={iframeRef}
          data-sepanj-tab-frame={tab.id}
          key={`${frameSrc}-${reloadNonce}-${permKey}`}
          src={frameSrc}
          title={tab.title}
          allow={iframeAllowAttr}
          onLoad={() => {
            postMediaConfigToFrame();
            postTabToolsToFrame();
          }}
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads allow-presentation"
          referrerPolicy="strict-origin-when-cross-origin"
          className={`h-full w-full border-0 ${forceDark ? 'force-dark-frame' : ''}`}
        />
        <div
          dir={dir}
          className="absolute bottom-2 inset-x-2 sm:inset-x-auto sm:bottom-3 sm:left-3 flex flex-wrap items-center justify-between sm:justify-start gap-2 rounded-xl bg-white/95 dark:bg-[#181B22]/95 backdrop-blur-md border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-[11px] text-slate-600 dark:text-slate-300 shadow-sm"
        >
          <button
            type="button"
            onClick={onOpenSitePermissions}
            className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
          >
            <ShieldCheck className="h-3 w-3" />
            <span>{tr('دسترسی‌های سایت', 'Site Permissions')}</span>
          </button>

          <span className="text-slate-300 dark:text-slate-600">|</span>
          <button
            type="button"
            onClick={() => setCompatMode(useCompatProxy ? 'direct' : 'proxy')}
            className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400"
          >
            <Globe className="h-3 w-3" />
            <span>
              {useCompatProxy
                ? tr('حالت شبیه‌ساز دوربین/صدا (فعال)', 'Camera/Mic Simulator (On)')
                : tr('حالت مستقیم (بدون شبیه‌ساز)', 'Direct Mode (No Simulator)')}
            </span>
          </button>

          <span className="text-slate-300 dark:text-slate-600">|</span>
          <a
            href={tab.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            <span>{tr('باز کردن مستقیم', 'Open directly')}</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    );
  };

  return (
    <div
      onMouseDown={onFocusTab}
      style={zoomStyle}
      className={`@container relative h-full w-full overflow-hidden ${
        forceDark && tab.url.startsWith('sepanj://article') ? 'force-dark-frame' : ''
      }`}
    >
      {renderContent()}
    </div>
  );
}
