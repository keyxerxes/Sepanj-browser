import { useEffect, useRef } from 'react';
import {
  Camera,
  Mic,
  MapPin,
  Bell,
  Clipboard,
  MonitorUp,
  RotateCcw,
  Lock,
  ShieldAlert,
  X,
} from 'lucide-react';
import type {
  CameraPolicy,
  MicPolicy,
  GenericPermissionState,
  SiteOriginPermissions,
  SitePermissionKind,
} from '../types/browser';
import { useI18n } from '../i18n';

interface SitePermissionsPopoverProps {
  open: boolean;
  origin: string;
  isHttps: boolean;
  permissions: SiteOriginPermissions;
  globalCameraPolicy: CameraPolicy;
  globalMicPolicy: MicPolicy;
  onClose: () => void;
  onChangeCamera: (next: CameraPolicy | 'ask') => void;
  onChangeMic: (next: MicPolicy | 'ask') => void;
  onChangeGeneric: (
    kind: 'geolocation' | 'notifications' | 'clipboard-read' | 'display-capture',
    next: GenericPermissionState
  ) => void;
  onPromptPermission: (kind: SitePermissionKind) => void;
  onResetSite: () => void;
}

export function SitePermissionsPopover({
  open,
  origin,
  isHttps,
  permissions,
  globalCameraPolicy,
  globalMicPolicy,
  onClose,
  onChangeCamera,
  onChangeMic,
  onChangeGeneric,
  onPromptPermission,
  onResetSite,
}: SitePermissionsPopoverProps) {
  const { isEn, dir } = useI18n();
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onClickOutside);
    };
  }, [open, onClose]);

  if (!open) return null;

  const camVal = permissions.camera || globalCameraPolicy;
  const micVal = permissions.microphone || globalMicPolicy;

  const genericRows: Array<{
    key: 'geolocation' | 'notifications' | 'clipboard-read' | 'display-capture';
    label: string;
    icon: typeof MapPin;
  }> = [
    { key: 'geolocation', label: isEn ? 'Location' : 'موقعیت مکانی', icon: MapPin },
    { key: 'notifications', label: isEn ? 'Notifications' : 'اعلان‌ها (Notifications)', icon: Bell },
    { key: 'clipboard-read', label: isEn ? 'Clipboard' : 'کلیپ‌بورد', icon: Clipboard },
    { key: 'display-capture', label: isEn ? 'Screen Share' : 'اشتراک صفحه', icon: MonitorUp },
  ];

  const cameraOpts = [
    { id: 'allow', label: isEn ? 'Normal' : 'عادی' },
    { id: 'loading', label: isEn ? 'Loading' : 'لودینگ' },
    { id: 'low-quality', label: isEn ? 'Low-res' : 'کم‌کیفیت' },
    { id: 'pixelated', label: isEn ? 'Pixel' : 'پیکسلی' },
    { id: 'noisy', label: isEn ? 'Noisy' : 'نویزدار' },
    { id: 'glitch', label: isEn ? 'Glitch' : 'قطع‌و‌وصل' },
    { id: 'freeze', label: isEn ? 'Freeze' : 'فریز طبیعی' },
    { id: 'ask', label: isEn ? 'Ask' : 'پرسش' },
    { id: 'deny', label: isEn ? 'Block' : 'مسدود' },
  ] as const;

  const micOpts = [
    { id: 'allow', label: isEn ? 'Allow' : 'اجازه' },
    { id: 'degraded', label: isEn ? 'Static' : 'خش‌خش' },
    { id: 'ask', label: isEn ? 'Ask' : 'پرسش' },
    { id: 'deny', label: isEn ? 'Block' : 'مسدود' },
  ] as const;

  const genericOpts = [
    { id: 'allow', label: isEn ? 'Allow' : 'اجازه' },
    { id: 'ask', label: isEn ? 'Ask' : 'پرسش' },
    { id: 'deny', label: isEn ? 'Block' : 'مسدود' },
  ] as const;

  return (
    <div
      ref={panelRef}
      dir={dir}
      role="dialog"
      aria-label={isEn ? 'Site settings and permissions' : 'تنظیمات و دسترسی‌های سایت'}
      className={`animate-pop-in fixed inset-x-3 top-14 sm:inset-x-auto sm:absolute sm:top-[calc(100%+8px)] ${isEn ? 'sm:left-0 text-left' : 'sm:right-0 text-right'} z-50 sm:w-[360px] max-w-[94vw] max-h-[82dvh] overflow-y-auto rounded-2xl bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-700/90 shadow-2xl p-4 space-y-3`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
            {isHttps ? (
              <Lock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <ShieldAlert className="h-3.5 w-3.5 text-amber-500 shrink-0" />
            )}
            <span>
              {isHttps
                ? isEn
                  ? 'Connection is secure'
                  : 'اتصال امن است'
                : isEn
                  ? 'Not encrypted (HTTP)'
                  : 'اتصال غیررمزنگاری‌شده'}
            </span>
          </div>
          <div
            className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-code truncate mt-0.5"
            dir="ltr"
            title={origin}
          >
            {origin}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={isEn ? 'Close site permissions panel' : 'بستن پنل دسترسی‌های سایت'}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Camera */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
            <Camera className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            {isEn ? 'Camera (Webcam & Effects)' : 'دوربین (وبکم و افکت‌ها)'}
          </span>
          <button
            type="button"
            onClick={() => {
              onClose();
              onPromptPermission('camera');
            }}
            className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            {isEn ? 'Show prompt' : 'نمایش پنجره پرسش'}
          </button>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {cameraOpts.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeCamera(opt.id)}
              className={`py-1.5 px-1 rounded-lg text-[10.5px] font-medium transition-all duration-200 hover:scale-[1.04] truncate ${
                camVal === opt.id
                  ? opt.id === 'deny'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Microphone */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
            <Mic className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            {isEn ? 'Microphone' : 'میکروفون'}
          </span>
          <button
            type="button"
            onClick={() => {
              onClose();
              onPromptPermission('microphone');
            }}
            className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            {isEn ? 'Show prompt' : 'نمایش پنجره پرسش'}
          </button>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {micOpts.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeMic(opt.id)}
              className={`py-1 rounded-lg text-[11px] font-medium transition-all duration-200 hover:scale-[1.04] ${
                micVal === opt.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Other Chrome-like site permissions */}
      <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
        {genericRows.map((row) => {
          const Icon = row.icon;
          const val: GenericPermissionState = permissions[row.key] || 'ask';
          return (
            <div key={row.key} className="flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPromptPermission(row.key);
                }}
                className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 truncate"
                title={isEn ? 'Click to preview permission prompt' : 'کلیک برای نمایش پنجره پرسش دسترسی'}
              >
                <Icon className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{row.label}</span>
              </button>
              <div className="flex items-center gap-1 shrink-0">
                {genericOpts.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeGeneric(row.key, opt.id)}
                    className={`px-2 py-0.5 rounded-md text-[10.5px] font-medium transition-colors ${
                      val === opt.id
                        ? opt.id === 'deny'
                          ? 'bg-rose-600 text-white'
                          : 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Reset footer */}
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            onClose();
            onPromptPermission('media');
          }}
          className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          {isEn ? 'Prompt camera & mic together' : 'پرسش هم‌زمان دوربین و میکروفون'}
        </button>
        <button
          type="button"
          onClick={onResetSite}
          className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-rose-600 dark:hover:text-rose-400"
        >
          <RotateCcw className="h-3 w-3" />
          <span>{isEn ? 'Reset' : 'بازنشانی'}</span>
        </button>
      </div>
    </div>
  );
}
