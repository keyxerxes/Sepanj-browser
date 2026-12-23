import { useEffect, useRef } from 'react';
import {
  X,
  ExternalLink,
  Puzzle,
  RefreshCw,
} from 'lucide-react';
import type { ExtensionItem } from '../types/browser';
import { useI18n } from '../i18n';

interface ExtensionPopupPopoverProps {
  extension: ExtensionItem | null;
  isElectron: boolean;
  onClose: () => void;
  onToggleExtension: (id: string) => void;
  onOpenExternalUrl: (url: string) => void;
  onRetryElectronPopup?: (id: string) => void;
  errorMessage?: string;
}

export function ExtensionPopupPopover({
  extension,
  isElectron,
  onClose,
  onToggleExtension,
  onOpenExternalUrl,
  onRetryElectronPopup,
  errorMessage,
}: ExtensionPopupPopoverProps) {
  const { isEn, dir } = useI18n();
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!extension) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onOutside);
    };
  }, [extension, onClose]);

  if (!extension) return null;

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label={isEn ? `${extension.name} extension popup` : `صفحه افزونه ${extension.name}`}
      dir={dir}
      className={`animate-pop-in fixed top-14 ${isEn ? 'right-3 sm:right-4 text-left' : 'left-3 sm:left-4 text-right'} z-50 w-[calc(100vw-24px)] max-w-[340px] overflow-hidden rounded-2xl bg-white dark:bg-[#161922] border border-slate-200 dark:border-slate-700/90 shadow-2xl`}
    >
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-[#12151C]">
        <div className="flex items-center gap-2 min-w-0">
          {extension.iconDataUrl ? (
            <img src={extension.iconDataUrl} alt="" className="h-5 w-5 rounded shrink-0" />
          ) : (
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Puzzle className="h-3.5 w-3.5" />
            </div>
          )}
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
              {extension.name}
            </div>
            <div className="text-[10.5px] text-slate-400 font-mono-code">v{extension.version}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={isEn ? 'Close extension popup' : 'بستن صفحه افزونه'}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 hover:scale-105 transition-all duration-200"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {errorMessage && (
        <div className="px-4 py-2.5 bg-amber-50 dark:bg-amber-950/35 border-b border-amber-200/70 dark:border-amber-900/50 text-[11px] leading-relaxed text-amber-800 dark:text-amber-200 space-y-2">
          <p>{errorMessage}</p>
          {isElectron && onRetryElectronPopup && (
            <button
              type="button"
              onClick={() => onRetryElectronPopup(extension.id)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 px-2.5 py-1 text-[11px] font-medium text-white"
            >
              <RefreshCw className="h-3 w-3" />
              <span>{isEn ? 'Retry opening extension' : 'تلاش مجدد برای باز کردن افزونه'}</span>
            </button>
          )}
        </div>
      )}

      <div className="p-4 space-y-3">
        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          {extension.description ||
            (isEn
              ? 'Chrome extension installed in Sepanj Browser.'
              : 'افزونه کروم نصب‌شده در مرورگر سپنج.')}
        </p>
        <div className="flex flex-wrap gap-1">
          {extension.permissions.map((perm) => (
            <span
              key={perm}
              className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10.5px] font-mono-code text-slate-600 dark:text-slate-300"
            >
              {perm}
            </span>
          ))}
        </div>
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => onToggleExtension(extension.id)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition-all duration-200 hover:scale-[1.02] ${
              extension.enabled
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {extension.enabled
              ? isEn
                ? 'Enabled'
                : 'فعال است'
              : isEn
                ? 'Disabled'
                : 'غیرفعال است'}
          </button>
          {extension.storeUrl && (
            <button
              type="button"
              onClick={() => {
                onOpenExternalUrl(extension.storeUrl!);
                onClose();
              }}
              className="inline-flex items-center gap-1 text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              <span>{isEn ? 'Chrome Web Store' : 'فروشگاه کروم'}</span>
              <ExternalLink className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
