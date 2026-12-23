import { useState, useMemo } from 'react';
import {
  X,
  Image as ImageIcon,
  FileText,
  Film,
  Link2,
  Download,
  Copy,
  Check,
  Search,
  RefreshCw,
} from 'lucide-react';
import type { ExtractedPageAssetItem, ExtractedPageAssets } from '../types/browser';
import { useI18n } from '../i18n';

interface AssetGrabberModalProps {
  open: boolean;
  loading: boolean;
  pageTitle: string;
  assets: ExtractedPageAssets | null;
  onClose: () => void;
  onRefresh: () => void;
  onDownloadAsset: (item: ExtractedPageAssetItem) => void;
  onOpenLink: (url: string) => void;
}

type AssetTab = 'all' | 'image' | 'pdf' | 'media' | 'link';

export function AssetGrabberModal({
  open,
  loading,
  pageTitle,
  assets,
  onClose,
  onRefresh,
  onDownloadAsset,
  onOpenLink,
}: AssetGrabberModalProps) {
  const { isEn, dir } = useI18n();
  const [tab, setTab] = useState<AssetTab>('all');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const items = useMemo(() => {
    if (!assets) return [];
    const combined: ExtractedPageAssetItem[] = [
      ...(tab === 'all' || tab === 'image' ? assets.images : []),
      ...(tab === 'all' || tab === 'pdf' ? assets.pdfs : []),
      ...(tab === 'all' || tab === 'media' ? assets.media : []),
      ...(tab === 'all' || tab === 'link' ? assets.links : []),
    ];
    const q = query.trim().toLowerCase();
    if (!q) return combined;
    return combined.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.url.toLowerCase().includes(q) ||
        (item.meta || '').toLowerCase().includes(q)
    );
  }, [assets, tab, query]);

  if (!open) return null;

  const counts = {
    all:
      (assets?.images.length || 0) +
      (assets?.pdfs.length || 0) +
      (assets?.media.length || 0) +
      (assets?.links.length || 0),
    image: assets?.images.length || 0,
    pdf: assets?.pdfs.length || 0,
    media: assets?.media.length || 0,
    link: assets?.links.length || 0,
  };

  const tabDefs: { id: AssetTab; label: string; icon: typeof ImageIcon }[] = [
    { id: 'all', label: isEn ? 'All' : 'همه', icon: FileText },
    { id: 'image', label: isEn ? 'Images' : 'عکس‌ها', icon: ImageIcon },
    { id: 'pdf', label: isEn ? 'PDF & Files' : 'PDF و فایل', icon: FileText },
    { id: 'media', label: isEn ? 'Video & Audio' : 'ویدیو و صوت', icon: Film },
    { id: 'link', label: isEn ? 'Links' : 'لینک‌ها', icon: Link2 },
  ];

  return (
    <div
      dir={dir}
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={
          isEn
            ? 'Page asset, media, and link extractor'
            : 'استخراج‌گر فایل‌ها، تصاویر و لینک‌های صفحه'
        }
        onClick={(e) => e.stopPropagation()}
        className="animate-pop-in flex h-[82vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-700 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {isEn
                ? 'Extract Images, PDFs, Media & Links'
                : 'استخراج‌گر عکس‌ها، PDFها، رسانه و لینک‌ها'}
            </h2>
            <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
              {isEn ? `Extracted from: ${pageTitle}` : `محتوای استخراج‌شده از: ${pageTitle}`}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onRefresh}
              title={isEn ? 'Rescan page' : 'اسکن مجدد صفحه'}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{isEn ? 'Rescan' : 'اسکن مجدد'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={isEn ? 'Close' : 'بستن'}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Filters & Search */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 px-5 py-2.5 bg-slate-50/70 dark:bg-[#13161D]">
          <div className="flex flex-wrap items-center gap-1">
            {tabDefs.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                  <span
                    className={`rounded px-1 text-[10px] font-mono-code ${
                      active ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {counts[t.id]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2.5 py-1">
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isEn ? 'Filter name or URL...' : 'فیلتر نام یا آدرس...'}
              className="w-40 bg-transparent text-xs text-slate-800 dark:text-slate-100 focus:outline-none"
            />
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex h-full items-center justify-center text-xs text-slate-500">
              {isEn
                ? 'Scanning page files and images...'
                : 'در حال اسکن فایل‌ها و تصاویر صفحه...'}
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-xs text-slate-500 dark:text-slate-400">
              {isEn
                ? 'No items matched this filter on the page.'
                : 'فایلی با این فیلتر در صفحه پیدا نشد.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {items.map((item) => (
                <div
                  key={`${item.kind}-${item.id}`}
                  className="flex items-center gap-3 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-[#13161D] p-2.5"
                >
                  {item.kind === 'image' ? (
                    <img
                      src={item.url}
                      alt={item.label}
                      loading="lazy"
                      className="h-12 w-12 rounded-lg object-cover bg-slate-200 dark:bg-slate-800 shrink-0"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
                      {item.kind === 'pdf' ? (
                        <FileText className="h-5 w-5" />
                      ) : item.kind === 'media' ? (
                        <Film className="h-5 w-5" />
                      ) : (
                        <Link2 className="h-5 w-5" />
                      )}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-medium text-slate-800 dark:text-slate-100">
                        {item.label}
                      </span>
                      {item.meta && (
                        <span className="shrink-0 rounded bg-slate-200/80 dark:bg-slate-800 px-1.5 py-0.5 text-[9.5px] font-mono-code text-slate-600 dark:text-slate-300">
                          {item.meta}
                        </span>
                      )}
                    </div>
                    <div
                      dir="ltr"
                      className={`mt-0.5 truncate ${isEn ? 'text-left' : 'text-right'} font-mono-code text-[10.5px] text-slate-400`}
                    >
                      {item.url}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(item.url).catch(() => {});
                        setCopiedId(`${item.kind}-${item.id}`);
                        window.setTimeout(() => setCopiedId(null), 1400);
                      }}
                      title={isEn ? 'Copy link' : 'کپی لینک'}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-200/60 dark:hover:bg-slate-800"
                    >
                      {copiedId === `${item.kind}-${item.id}` ? (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                    {item.kind === 'link' ? (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenLink(item.url);
                          onClose();
                        }}
                        className="rounded-lg bg-indigo-600 hover:bg-indigo-700 px-2.5 py-1 text-[11px] font-medium text-white"
                      >
                        {isEn ? 'Open' : 'باز کردن'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onDownloadAsset(item)}
                        title={isEn ? 'Download directly' : 'دانلود مستقیم'}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 text-[11px] font-medium text-white"
                      >
                        <Download className="h-3 w-3" />
                        <span>{isEn ? 'Download' : 'دانلود'}</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
