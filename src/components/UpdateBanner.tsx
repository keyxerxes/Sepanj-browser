import { Download, ExternalLink, RefreshCw, Sparkles, X } from 'lucide-react';
import type { AppUpdateState } from '../types/browser';
import { formatBytes } from '../utils/browserEngine';
import { useI18n } from '../i18n';
import {
  parseBilingualReleaseMarkdown,
  pickLocalizedReleaseSection,
} from '../utils/releaseNotes';

interface UpdateBannerProps {
  updateState: AppUpdateState;
  visible: boolean;
  onDownload: () => void;
  onInstall: () => void;
  onOpenRelease: (url?: string) => void;
  onViewChanges?: () => void;
  onDismiss: () => void;
}

export function UpdateBanner({
  updateState,
  visible,
  onDownload,
  onInstall,
  onOpenRelease,
  onViewChanges,
  onDismiss,
}: UpdateBannerProps) {
  const { language, isEn, dir, tr } = useI18n();
  if (!visible) return null;

  const { status, latestVersion, isPortable, releaseNotes, percent, transferred, total, bytesPerSecond } =
    updateState;

  if (
    status !== 'available' &&
    status !== 'downloading' &&
    status !== 'downloaded' &&
    status !== 'installing'
  ) {
    return null;
  }

  const parsedNotes = parseBilingualReleaseMarkdown(releaseNotes);
  const pickedNotes = pickLocalizedReleaseSection(parsedNotes, language);
  const cleanPreviewText =
    pickedNotes.section.summary ||
    pickedNotes.section.features[0] ||
    pickedNotes.section.improvements[0] ||
    pickedNotes.section.title ||
    '';

  const roundedPercent = Math.max(0, Math.min(100, Math.round(percent || 0)));

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={tr('اعلان به‌روزرسانی مرورگر سپنج', 'Sepanj Browser update notification')}
      dir={dir}
      className={`animate-pop-in fixed bottom-4 ${isEn ? 'right-3 sm:right-5 text-left' : 'left-3 sm:left-5 text-right'} z-50 w-[calc(100vw-24px)] max-w-[380px] rounded-2xl bg-white/95 dark:bg-[#181B22]/95 backdrop-blur-md border border-slate-200 dark:border-slate-700/90 shadow-2xl p-4`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <div
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              status === 'downloaded' || status === 'installing'
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400'
                : 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400'
            }`}
          >
            {status === 'installing' ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : status === 'downloaded' ? (
              <RefreshCw className="h-4 w-4" />
            ) : status === 'downloading' ? (
              <Download className="h-4 w-4 animate-bounce" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {status === 'installing'
                  ? tr('در حال اعمال به‌روزرسانی...', 'Applying update...')
                  : status === 'downloaded'
                    ? tr('به‌روزرسانی آماده اعمال است', 'Update ready to apply')
                    : status === 'downloading'
                      ? tr('در حال دریافت به‌روزرسانی کم‌حجم...', 'Downloading update in background...')
                      : isPortable
                        ? tr('نسخه جدید موجود است (پرتابل)', 'New version available (Portable)')
                        : tr('نسخه جدید مرورگر سپنج آماده است', 'New Sepanj Browser version available')}
              </h3>
              {latestVersion && (
                <span
                  dir="ltr"
                  className="font-mono-code text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                >
                  v{latestVersion}
                </span>
              )}
            </div>

            {status === 'available' && (
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 line-clamp-2">
                {cleanPreviewText ||
                  (isPortable
                    ? tr('شما از نسخه پرتابل استفاده می‌کنید؛ برای به‌روزرسانی، فایل جدید را مستقیماً از گیت‌هاب دانلود کنید.', 'You are running the portable build; download the latest release directly from GitHub.')
                    : tr('فقط تغییرات نسخه جدید به‌صورت خودکار و کم‌حجم در پس‌زمینه دریافت می‌شود.', 'Only changed blocks are downloaded automatically in the background.'))}
              </p>
            )}

            {status === 'downloaded' && (
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                {tr('نسخه جدید دریافت و اعتبارسنجی شد. با یک کلیک، بی‌صدا درون مرورگر جایگزین و باز راه‌اندازی می‌شود.', 'Downloaded and verified. Click below to restart and apply silently with no installer wizard.')}
              </p>
            )}

            {status === 'installing' && (
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                {tr('در حال جایگزینی بی‌صدای فایل‌ها و باز شدن مجدد مرورگر سپنج...', 'Swapping files silently and reopening Sepanj Browser in a moment...')}
              </p>
            )}
          </div>
        </div>

        {status !== 'installing' && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label={tr('بستن اعلان به‌روزرسانی', 'Dismiss update notification')}
            title={
              status === 'downloading'
                ? tr('مخفی کردن (دانلود در پس‌زمینه ادامه دارد)', 'Hide (download continues in background)')
                : tr('بستن', 'Close')
            }
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {status === 'downloading' && (
        <div className="mt-3 space-y-1.5">
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              style={{ width: `${roundedPercent}%` }}
              className={`h-full rounded-full ${isEn ? 'bg-gradient-to-r' : 'bg-gradient-to-l'} from-indigo-500 to-emerald-500 transition-all duration-300`}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono-code">
            <span dir="ltr">{roundedPercent}%</span>
            <span dir="ltr">
              {total > 0 ? `${formatBytes(transferred)} / ${formatBytes(total)}` : formatBytes(transferred)}
              {bytesPerSecond > 0 ? ` · ${formatBytes(bytesPerSecond)}/s` : ''}
            </span>
          </div>
        </div>
      )}

      {(status === 'available' || status === 'downloaded') && (
        <div className="mt-3 flex items-center gap-2">
          {status === 'downloaded' ? (
            <button
              type="button"
              onClick={onInstall}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 py-2 px-3 text-xs font-medium text-white shadow-xs transition-all duration-200 hover:scale-[1.01]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{tr('راه‌اندازی مجدد و اعمال', 'Restart & Apply')}</span>
            </button>
          ) : isPortable ? (
            <button
              type="button"
              onClick={() => onOpenRelease(updateState.downloadUrl)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 py-2 px-3 text-xs font-medium text-white shadow-xs transition-all duration-200 hover:scale-[1.01]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>{tr('دانلود مستقیم از Releases', 'Download from Releases')}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onDownload}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 py-2 px-3 text-xs font-medium text-white shadow-xs transition-all duration-200 hover:scale-[1.01]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{tr('دانلود', 'Download')}</span>
            </button>
          )}

          {onViewChanges && (
            <button
              type="button"
              onClick={onViewChanges}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {tr('تغییرات', 'Changes')}
            </button>
          )}

          <button
            type="button"
            onClick={onDismiss}
            className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            {tr('بعداً', 'Later')}
          </button>
        </div>
      )}
    </div>
  );
}
