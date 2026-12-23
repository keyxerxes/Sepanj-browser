import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { BedDouble, ShieldAlert, ExternalLink, RefreshCw, Globe, ShieldCheck } from 'lucide-react';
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
} from '../types/browser';
import { resolveNavigationInput, parseSepanjSearchUrl } from '../utils/browserEngine';
import { NewTabPage } from './NewTabPage';
import {
  MediaLabPage,
  IdentityLabPage,
  ArticleLabPage,
  SearchResultsPage,
} from './InternalPages';
import { useI18n } from '../i18n';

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
          onOpenHelp={onOpenHelp}
          onOpenStore={onOpenStore}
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
          reloadNonce={reloadNonce}
          onSearch={(nextQuery) => onNavigate(tab.id, nextQuery)}
          onNavigateUrl={(targetUrl) => onNavigate(tab.id, targetUrl)}
        />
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
