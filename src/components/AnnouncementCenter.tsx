import { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Megaphone,
  PartyPopper,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import {
  type AnnouncementAccent,
  type AnnouncementAction,
  type AnnouncementItem,
  type AnnouncementTone,
  pickLocalizedAnnouncement,
} from '../utils/announcementEngine';
import { getBaseFallbackLanguage, useI18n } from '../i18n';

interface AnnouncementActionCallbacks {
  onAction: (item: AnnouncementItem, action: AnnouncementAction) => void;
  onDismiss: (id: string) => void;
  onSnooze: (id: string, hours?: number) => void;
}

const TONE_ICON_MAP: Record<AnnouncementTone, typeof Bell> = {
  info: Megaphone,
  success: CheckCircle2,
  warning: AlertTriangle,
  urgent: ShieldAlert,
  celebration: PartyPopper,
};

const ACCENT_STYLES: Record<
  AnnouncementAccent,
  {
    iconBg: string;
    button: string;
    banner: string;
    badge: string;
    dot: string;
  }
> = {
  indigo: {
    iconBg: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400',
    button: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    banner:
      'border-indigo-200/80 dark:border-indigo-900/60 bg-indigo-50/85 dark:bg-indigo-950/35 text-indigo-950 dark:text-indigo-100',
    badge: 'bg-indigo-100/90 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300',
    dot: 'bg-indigo-500',
  },
  emerald: {
    iconBg: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400',
    button: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    banner:
      'border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/85 dark:bg-emerald-950/35 text-emerald-950 dark:text-emerald-100',
    badge: 'bg-emerald-100/90 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300',
    dot: 'bg-emerald-500',
  },
  amber: {
    iconBg: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400',
    button: 'bg-amber-600 hover:bg-amber-700 text-white',
    banner:
      'border-amber-200/80 dark:border-amber-900/60 bg-amber-50/90 dark:bg-amber-950/35 text-amber-950 dark:text-amber-100',
    badge: 'bg-amber-100/90 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300',
    dot: 'bg-amber-500',
  },
  rose: {
    iconBg: 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400',
    button: 'bg-rose-600 hover:bg-rose-700 text-white',
    banner:
      'border-rose-200/80 dark:border-rose-900/60 bg-rose-50/90 dark:bg-rose-950/35 text-rose-950 dark:text-rose-100',
    badge: 'bg-rose-100/90 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300',
    dot: 'bg-rose-500',
  },
  sky: {
    iconBg: 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400',
    button: 'bg-sky-600 hover:bg-sky-700 text-white',
    banner:
      'border-sky-200/80 dark:border-sky-900/60 bg-sky-50/85 dark:bg-sky-950/35 text-sky-950 dark:text-sky-100',
    badge: 'bg-sky-100/90 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300',
    dot: 'bg-sky-500',
  },
  violet: {
    iconBg: 'bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400',
    button: 'bg-violet-600 hover:bg-violet-700 text-white',
    banner:
      'border-violet-200/80 dark:border-violet-900/60 bg-violet-50/85 dark:bg-violet-950/35 text-violet-950 dark:text-violet-100',
    badge: 'bg-violet-100/90 dark:bg-violet-900/50 text-violet-700 dark:text-violet-300',
    dot: 'bg-violet-500',
  },
};

function resolveAccent(item: AnnouncementItem): AnnouncementAccent {
  if (item.accent && ACCENT_STYLES[item.accent]) return item.accent;
  if (item.tone === 'success') return 'emerald';
  if (item.tone === 'warning') return 'amber';
  if (item.tone === 'urgent') return 'rose';
  if (item.tone === 'celebration') return 'violet';
  return 'indigo';
}

function ActionIcon({ type, copied }: { type: AnnouncementAction['type']; copied: boolean }) {
  if (type === 'copy-text') {
    return copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />;
  }
  if (type === 'open-url') {
    return <ExternalLink className="h-3.5 w-3.5" />;
  }
  if (type === 'open-internal' || type === 'check-update') {
    return <Sparkles className="h-3.5 w-3.5" />;
  }
  return null;
}

interface AnnouncementBannerProps extends AnnouncementActionCallbacks {
  item: AnnouncementItem | null;
}

export function AnnouncementBanner({
  item,
  onAction,
  onDismiss,
}: AnnouncementBannerProps) {
  const { language, isEn, dir } = useI18n();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  if (!item) return null;

  const localized = pickLocalizedAnnouncement(item, getBaseFallbackLanguage(language));
  const style = ACCENT_STYLES[resolveAccent(item)];
  const Icon = TONE_ICON_MAP[item.tone] || Megaphone;

  const handleTrigger = (action: AnnouncementAction) => {
    if (action.type === 'copy-text') {
      setCopiedId(item.id);
      setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1800);
    }
    onAction(item, action);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      dir={dir}
      className={`flex flex-wrap items-center justify-between gap-2.5 border-b px-3.5 sm:px-4 py-2 text-xs ${style.banner}`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${style.iconBg}`}>
          <Icon className="h-3.5 w-3.5" />
        </span>
        {localized.badge && (
          <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${style.badge}`}>
            {localized.badge}
          </span>
        )}
        <div className="min-w-0 flex-1 truncate">
          {localized.title && <span className="font-semibold">{localized.title}</span>}
          {localized.title && localized.message && <span className="opacity-50 mx-1.5">·</span>}
          {localized.message && <span className="opacity-85">{localized.message}</span>}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {localized.primaryAction && (
          <button
            type="button"
            onClick={() => handleTrigger(localized.primaryAction!)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${style.button}`}
          >
            <ActionIcon type={localized.primaryAction.type} copied={copiedId === item.id} />
            <span>
              {localized.primaryAction.type === 'copy-text' && copiedId === item.id
                ? isEn
                  ? 'Copied'
                  : 'کپی شد'
                : localized.primaryAction.labelText}
            </span>
          </button>
        )}
        {localized.secondaryAction && (
          <button
            type="button"
            onClick={() => handleTrigger(localized.secondaryAction!)}
            className="inline-flex items-center gap-1 rounded-lg border border-black/10 dark:border-white/15 bg-white/70 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10 px-2.5 py-1 text-[11px] font-medium transition-colors"
          >
            <span>{localized.secondaryAction.labelText}</span>
          </button>
        )}
        {item.dismissible && (
          <button
            type="button"
            onClick={() => onDismiss(item.id)}
            aria-label={isEn ? 'Dismiss announcement' : 'بستن اعلامیه'}
            className="rounded-lg p-1 opacity-70 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/10 transition-all"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

interface AnnouncementOverlaysProps extends AnnouncementActionCallbacks {
  toastItem: AnnouncementItem | null;
  modalItem: AnnouncementItem | null;
  hideToast?: boolean;
}

export function AnnouncementOverlays({
  toastItem,
  modalItem,
  hideToast = false,
  onAction,
  onDismiss,
  onSnooze,
}: AnnouncementOverlaysProps) {
  const { language, isEn, dir } = useI18n();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const triggerAction = (item: AnnouncementItem, action: AnnouncementAction) => {
    if (action.type === 'copy-text') {
      setCopiedId(item.id);
      setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1800);
    }
    onAction(item, action);
  };

  return (
    <>
      {/* Modal Popup Announcement */}
      {modalItem && (() => {
        const localized = pickLocalizedAnnouncement(modalItem, getBaseFallbackLanguage(language));
        const style = ACCENT_STYLES[resolveAccent(modalItem)];
        const Icon = TONE_ICON_MAP[modalItem.tone] || Megaphone;
        const showImage = Boolean(modalItem.imageUrl && !brokenImages[modalItem.id]);

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={localized.title || (isEn ? 'Sepanj Announcement' : 'اعلامیه سپنج')}
            dir={dir}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/55 backdrop-blur-[2px] p-4"
            onClick={() => {
              if (modalItem.dismissible) onSnooze(modalItem.id, 6);
            }}
          >
            <div
              className="animate-pop-in relative w-full max-w-[460px] overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700/90 bg-white dark:bg-[#171B24] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {showImage && (
                <div className="relative h-40 w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
                  <img
                    src={modalItem.imageUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setBrokenImages((prev) => ({ ...prev, [modalItem.id]: true }))
                    }
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              <div className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${style.iconBg}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      {localized.badge && (
                        <span className={`inline-block rounded-md px-2 py-0.5 text-[10.5px] font-semibold ${style.badge}`}>
                          {localized.badge}
                        </span>
                      )}
                      {localized.title && (
                        <h3 className="text-sm font-bold leading-snug text-slate-900 dark:text-slate-100">
                          {localized.title}
                        </h3>
                      )}
                    </div>
                  </div>
                  {modalItem.dismissible && (
                    <button
                      type="button"
                      onClick={() => onDismiss(modalItem.id)}
                      aria-label={isEn ? 'Close announcement' : 'بستن اعلامیه'}
                      className="rounded-lg p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {localized.message && (
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-line">
                    {localized.message}
                  </p>
                )}

                {localized.highlights.length > 0 && (
                  <ul className="space-y-1.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-[#11141C] p-3">
                    {localized.highlights.map((line, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-[11.5px] leading-relaxed text-slate-700 dark:text-slate-300"
                      >
                        <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`} />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {localized.primaryAction ? (
                    <button
                      type="button"
                      onClick={() => triggerAction(modalItem, localized.primaryAction!)}
                      className={`inline-flex flex-1 min-w-[140px] items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-xs transition-colors ${style.button}`}
                    >
                      <ActionIcon
                        type={localized.primaryAction.type}
                        copied={copiedId === modalItem.id}
                      />
                      <span>
                        {localized.primaryAction.type === 'copy-text' && copiedId === modalItem.id
                          ? isEn
                            ? 'Copied'
                            : 'کپی شد'
                          : localized.primaryAction.labelText}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onDismiss(modalItem.id)}
                      className={`inline-flex flex-1 items-center justify-center rounded-xl px-4 py-2.5 text-xs font-semibold shadow-xs transition-colors ${style.button}`}
                    >
                      {isEn ? 'Got it' : 'متوجه شدم'}
                    </button>
                  )}

                  {localized.secondaryAction ? (
                    <button
                      type="button"
                      onClick={() => triggerAction(modalItem, localized.secondaryAction!)}
                      className="inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1D222E] hover:bg-slate-50 dark:hover:bg-slate-800 px-3.5 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      {localized.secondaryAction.labelText}
                    </button>
                  ) : modalItem.dismissible ? (
                    <button
                      type="button"
                      onClick={() => onSnooze(modalItem.id, 6)}
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1D222E] hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 transition-colors"
                    >
                      <Clock className="h-3.5 w-3.5" />
                      <span>{isEn ? 'Later' : 'بعداً'}</span>
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Floating Corner Toast Announcement */}
      {!modalItem && !hideToast && toastItem && (() => {
        const localized = pickLocalizedAnnouncement(toastItem, getBaseFallbackLanguage(language));
        const style = ACCENT_STYLES[resolveAccent(toastItem)];
        const Icon = TONE_ICON_MAP[toastItem.tone] || Megaphone;
        const showImage = Boolean(toastItem.imageUrl && !brokenImages[toastItem.id]);

        return (
          <div
            role="status"
            aria-live="polite"
            aria-label={localized.title || (isEn ? 'Sepanj Notification' : 'اعلان سپنج')}
            dir={dir}
            className={`animate-pop-in fixed bottom-4 ${
              isEn ? 'right-3 sm:right-5 text-left' : 'left-3 sm:left-5 text-right'
            } z-50 w-[calc(100vw-24px)] max-w-[390px] overflow-hidden rounded-2xl bg-white/95 dark:bg-[#181B22]/95 backdrop-blur-md border border-slate-200 dark:border-slate-700/90 shadow-2xl`}
          >
            {showImage && (
              <div className="h-28 w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
                <img
                  src={toastItem.imageUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setBrokenImages((prev) => ({ ...prev, [toastItem.id]: true }))
                  }
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            <div className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${style.iconBg}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {localized.badge && (
                        <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${style.badge}`}>
                          {localized.badge}
                        </span>
                      )}
                      {localized.title && (
                        <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {localized.title}
                        </h3>
                      )}
                    </div>
                    {localized.message && (
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 whitespace-pre-line">
                        {localized.message}
                      </p>
                    )}
                  </div>
                </div>
                {toastItem.dismissible && (
                  <button
                    type="button"
                    onClick={() => onDismiss(toastItem.id)}
                    aria-label={isEn ? 'Dismiss notification' : 'بستن اعلان'}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {localized.highlights.length > 0 && (
                <ul className="space-y-1 border-t border-slate-100 dark:border-slate-800 pt-2">
                  {localized.highlights.slice(0, 3).map((line, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-[11px] text-slate-600 dark:text-slate-300"
                    >
                      <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`} />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex items-center gap-2">
                {localized.primaryAction ? (
                  <button
                    type="button"
                    onClick={() => triggerAction(toastItem, localized.primaryAction!)}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 px-3 text-xs font-medium shadow-xs transition-colors ${style.button}`}
                  >
                    <ActionIcon
                      type={localized.primaryAction.type}
                      copied={copiedId === toastItem.id}
                    />
                    <span>
                      {localized.primaryAction.type === 'copy-text' && copiedId === toastItem.id
                        ? isEn
                          ? 'Copied'
                          : 'کپی شد'
                        : localized.primaryAction.labelText}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onDismiss(toastItem.id)}
                    className={`flex flex-1 items-center justify-center rounded-xl py-2 px-3 text-xs font-medium shadow-xs transition-colors ${style.button}`}
                  >
                    {isEn ? 'Got it' : 'متوجه شدم'}
                  </button>
                )}

                {localized.secondaryAction ? (
                  <button
                    type="button"
                    onClick={() => triggerAction(toastItem, localized.secondaryAction!)}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    {localized.secondaryAction.labelText}
                  </button>
                ) : toastItem.dismissible ? (
                  <button
                    type="button"
                    onClick={() => onSnooze(toastItem.id, 6)}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    {isEn ? 'Later' : 'بعداً'}
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}
