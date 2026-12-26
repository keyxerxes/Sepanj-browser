import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  GlobalWorkerOptions,
  getDocument,
  type PDFDocumentProxy,
} from 'pdfjs-dist/legacy/build/pdf.mjs';
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Droplets,
  Eye,
  FileText,
  Globe,
  Loader2,
  Printer,
  RotateCcw,
  ScanLine,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { exportAnnotatedPdfBytes, hasAnyPdfAnnotations } from '../utils/pdfAnnotator';
import {
  DEFAULT_PRINT_SETTINGS,
  DEFAULT_SCAN_THRESHOLD,
  MAX_INK_DENSITY_PERCENT,
  MAX_SCAN_THRESHOLD,
  MIN_INK_DENSITY_PERCENT,
  MIN_SCAN_THRESHOLD,
  PAPER_SIZES_MM,
  PRINT_QUALITY_PRESETS,
  SAVE_AS_PDF_PRINTER_ID,
  applyInkSaverToRgba,
  buildElectronPrintOptions,
  clampPrintNumber,
  estimatePhysicalSheets,
  getPaperDimensionsMm,
  resolveInkProfile,
  resolveMarginsMm,
  resolveSelectedPages,
  sanitizePrintFilename,
  type PrintColorMode,
  type PrintDuplexMode,
  type PrintMarginMode,
  type PrintOrientation,
  type PrintPageRangeMode,
  type PrintPaperSize,
  type PrintPreviewPayload,
  type PrintPrinterInfo,
  type PrintQualityPreset,
  type PrintSettings,
} from '../utils/printEngine';

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PrintBridgeSubset {
  isElectron?: boolean;
  getPrinters?: () => Promise<{ ok?: boolean; printers?: PrintPrinterInfo[] }>;
  captureScreenshot?: (tabId?: string) => Promise<string | null>;
  savePdfAs?: (
    suggestedName: string,
    bytes: Uint8Array
  ) => Promise<{ ok?: boolean; canceled?: boolean; filePath?: string; error?: string }>;
  printTab?: (
    tabId: string,
    options: Record<string, unknown>
  ) => Promise<{ ok?: boolean; canceled?: boolean; error?: string }>;
  saveTabAsPdf?: (
    tabId: string,
    suggestedName: string,
    options: Record<string, unknown>
  ) => Promise<{ ok?: boolean; canceled?: boolean; filePath?: string; error?: string }>;
  printRenderedPages?: (payload: {
    pages: string[];
    options: Record<string, unknown>;
    saveAsPdf?: boolean;
    suggestedName?: string;
    preFiltered?: boolean;
  }) => Promise<{ ok?: boolean; canceled?: boolean; filePath?: string; error?: string }>;
}

export interface PrintPreviewModalProps {
  open: boolean;
  source: PrintPreviewPayload | null;
  onClose: () => void;
}

const PAPER_ORDER: PrintPaperSize[] = ['A4', 'A3', 'A5', 'Letter', 'Legal'];

function ToggleRow({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label
      className={`flex items-center justify-between gap-3 py-1.5 text-[12.5px] text-slate-700 dark:text-slate-200 ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      }`}
    >
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
          checked
            ? 'bg-indigo-600 dark:bg-indigo-500'
            : 'bg-slate-300 dark:bg-slate-700'
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'left-[18px]' : 'left-0.5'
          }`}
        />
      </button>
    </label>
  );
}

export function PrintPreviewModal({ open, source, onClose }: PrintPreviewModalProps) {
  const { dir, isEn, language, tr } = useI18n();
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const webScanCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const basePreviewImageRef = useRef<{
    width: number;
    height: number;
    data: Uint8ClampedArray;
  } | null>(null);
  const webBaseImageRef = useRef<{
    width: number;
    height: number;
    data: Uint8ClampedArray;
  } | null>(null);
  const statusTimerRef = useRef<number | null>(null);
  const cancelRenderRef = useRef(false);

  const [settings, setSettings] = useState<PrintSettings>(DEFAULT_PRINT_SETTINGS);
  const [printers, setPrinters] = useState<PrintPrinterInfo[]>([]);
  const [loadingPrinters, setLoadingPrinters] = useState(false);

  const [previewDoc, setPreviewDoc] = useState<PDFDocumentProxy | null>(null);
  const [previewBytes, setPreviewBytes] = useState<Uint8Array | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewPageIdx, setPreviewPageIdx] = useState(0);
  const [previewZoom, setPreviewZoom] = useState(1);
  const [previewRenderTick, setPreviewRenderTick] = useState(0);
  const [webRenderTick, setWebRenderTick] = useState(0);
  const [compareOriginal, setCompareOriginal] = useState(false);
  const [webScreenshot, setWebScreenshot] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitProgress, setSubmitProgress] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const isPdf = source?.kind === 'pdf';
  const totalPages = isPdf ? Math.max(1, source.numPages) : 1;
  const currentSourcePage = isPdf ? source.currentPage : 1;
  const isSaveAsPdf =
    !settings.destination || settings.destination === SAVE_AS_PDF_PRINTER_ID;

  const hasPdfAnns = useMemo(
    () => (source?.kind === 'pdf' ? hasAnyPdfAnnotations(source.annotations) : false),
    [source]
  );

  const showFeedback = useCallback((kind: 'ok' | 'err', text: string) => {
    setFeedback({ kind, text });
    if (statusTimerRef.current !== null) {
      window.clearTimeout(statusTimerRef.current);
    }
    statusTimerRef.current = window.setTimeout(() => {
      statusTimerRef.current = null;
      setFeedback((cur) => (cur?.text === text ? null : cur));
    }, 4500);
  }, []);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current !== null) {
        window.clearTimeout(statusTimerRef.current);
      }
    };
  }, []);

  // Reset state and fetch printers whenever the overlay opens with a new source
  useEffect(() => {
    if (!open || !source) return;
    let active = true;
    cancelRenderRef.current = false;
    setFeedback(null);
    setSubmitProgress(null);
    setSubmitting(false);
    setPreviewPageIdx(0);
    setPreviewZoom(1);
    setCompareOriginal(false);
    setWebScreenshot(null);
    basePreviewImageRef.current = null;
    webBaseImageRef.current = null;
    setSettings((prev) => ({
      ...DEFAULT_PRINT_SETTINGS,
      paperSize: prev.paperSize,
      orientation: prev.orientation,
      colorMode: prev.colorMode,
      qualityPreset: prev.qualityPreset,
      inkDensityPercent: prev.inkDensityPercent,
      lightenHeavyFills: prev.lightenHeavyFills,
      documentScan: prev.documentScan,
      scanThreshold: prev.scanThreshold,
      duplexMode: prev.duplexMode,
      destination: prev.destination || SAVE_AS_PDF_PRINTER_ID,
      customPageRange:
        source.kind === 'pdf' ? `1-${Math.max(1, source.numPages)}` : '1',
      includeAnnotations: true,
    }));

    const bridge = (window as unknown as { sepanjAPI?: PrintBridgeSubset }).sepanjAPI;
    if (bridge?.isElectron && bridge.getPrinters) {
      setLoadingPrinters(true);
      bridge
        .getPrinters()
        .then((res) => {
          if (!active) return;
          const list = Array.isArray(res?.printers) ? res.printers : [];
          setPrinters(list);
        })
        .catch(() => {
          if (active) setPrinters([]);
        })
        .finally(() => {
          if (active) setLoadingPrinters(false);
        });
    } else {
      setPrinters([]);
    }

    if (source.kind === 'web' && bridge?.isElectron && bridge.captureScreenshot) {
      bridge
        .captureScreenshot(source.tabId)
        .then((img) => {
          if (!active) return;
          if (typeof img === 'string' && img.startsWith('data:image/')) {
            setWebScreenshot(img);
          }
        })
        .catch(() => {});
    }

    return () => {
      active = false;
      cancelRenderRef.current = true;
    };
  }, [open, source]);

  // Build PDF preview document whenever source or includeAnnotations toggles
  useEffect(() => {
    if (!open || !source || source.kind !== 'pdf') {
      setPreviewDoc(null);
      setPreviewBytes(null);
      return;
    }
    let active = true;
    let activeDoc: PDFDocumentProxy | null = null;
    let loadingTask: ReturnType<typeof getDocument> | null = null;
    setPreviewLoading(true);

    const prepare = async () => {
      try {
        const bytes =
          settings.includeAnnotations && hasAnyPdfAnnotations(source.annotations)
            ? await exportAnnotatedPdfBytes(source.rawBytes, source.annotations)
            : source.rawBytes;
        if (!active) return;
        setPreviewBytes(bytes);

        loadingTask = getDocument({ data: bytes.slice() });
        const doc = await loadingTask.promise;
        if (!active) {
          await doc.cleanup().catch(() => {});
          await loadingTask.destroy().catch(() => {});
          return;
        }
        activeDoc = doc;
        setPreviewDoc(doc);
      } catch {
        if (active) {
          setPreviewDoc(null);
          showFeedback(
            'err',
            tr('خطا در ساخت پیش‌نمایش PDF.', 'Failed to generate PDF preview.')
          );
        }
      } finally {
        if (active) setPreviewLoading(false);
      }
    };

    void prepare();

    return () => {
      active = false;
      if (activeDoc) void activeDoc.cleanup().catch(() => {});
      if (loadingTask) void loadingTask.destroy().catch(() => {});
    };
  }, [open, source, settings.includeAnnotations, showFeedback, tr]);

  const parsedRange = useMemo(
    () => resolveSelectedPages(settings, totalPages, currentSourcePage, language),
    [settings, totalPages, currentSourcePage, language]
  );

  const selectedPages = parsedRange.ok ? parsedRange.pages : [];
  const safePreviewIdx =
    selectedPages.length > 0
      ? Math.max(0, Math.min(selectedPages.length - 1, previewPageIdx))
      : 0;
  const activePreviewPageNumber = selectedPages[safePreviewIdx] || 1;

  const inkProfile = useMemo(() => resolveInkProfile(settings), [settings]);

  // Render the active PDF page once into cache (raw ImageData), then apply ink-saver instantly on change
  useEffect(() => {
    if (!open || !isPdf || !previewDoc || !previewCanvasRef.current) return;
    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;

    previewDoc
      .getPage(activePreviewPageNumber)
      .then(async (page) => {
        if (cancelled) return;
        const canvas = previewCanvasRef.current;
        if (!canvas) return;
        const rotation =
          source?.kind === 'pdf'
            ? ((page.rotate || 0) + (source.annotations.rotations?.[activePreviewPageNumber] || 0)) % 360
            : page.rotate || 0;
        const baseVp = page.getViewport({ scale: 1, rotation });
        const targetWidth = 760;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const vp = page.getViewport({ scale: (targetWidth / Math.max(1, baseVp.width)) * dpr, rotation });
        const w = Math.max(64, Math.floor(vp.width));
        const h = Math.max(64, Math.floor(vp.height));

        const offscreen = document.createElement('canvas');
        offscreen.width = w;
        offscreen.height = h;
        const offCtx = offscreen.getContext('2d', { willReadFrequently: true });
        if (!offCtx) return;
        offCtx.fillStyle = '#FFFFFF';
        offCtx.fillRect(0, 0, w, h);
        renderTask = page.render({ canvasContext: offCtx, canvas: offscreen, viewport: vp });
        await renderTask.promise;
        if (cancelled) return;

        const imgData = offCtx.getImageData(0, 0, w, h);
        basePreviewImageRef.current = {
          width: w,
          height: h,
          data: new Uint8ClampedArray(imgData.data),
        };
        canvas.width = w;
        canvas.height = h;
        setPreviewRenderTick((t) => t + 1);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      try {
        renderTask?.cancel();
      } catch {}
    };
  }, [activePreviewPageNumber, isPdf, open, previewDoc, source]);

  // Repaint cached PDF page pixels with current ink-saver settings in real time (zero PDF re-render lag)
  useEffect(() => {
    if (!open || !isPdf) return;
    const canvas = previewCanvasRef.current;
    const base = basePreviewImageRef.current;
    if (!canvas || !base) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (canvas.width !== base.width || canvas.height !== base.height) {
      canvas.width = base.width;
      canvas.height = base.height;
    }
    const out = ctx.createImageData(base.width, base.height);
    if (compareOriginal || inkProfile.isLosslessDefault) {
      out.data.set(base.data);
    } else {
      applyInkSaverToRgba(base.data, out.data, base.width, base.height, inkProfile);
    }
    ctx.putImageData(out, 0, 0);
  }, [compareOriginal, inkProfile, isPdf, open, previewRenderTick]);

  // Decode web screenshot once so Document Scan mode can render true adaptive B&W preview
  useEffect(() => {
    if (!open || isPdf || !webScreenshot) {
      webBaseImageRef.current = null;
      return;
    }
    let active = true;
    const img = new Image();
    img.onload = () => {
      if (!active) return;
      const maxW = 900;
      const scale = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
      const w = Math.max(32, Math.round(img.naturalWidth * scale));
      const h = Math.max(32, Math.round(img.naturalHeight * scale));
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const offCtx = off.getContext('2d', { willReadFrequently: true });
      if (!offCtx) return;
      offCtx.fillStyle = '#FFFFFF';
      offCtx.fillRect(0, 0, w, h);
      offCtx.drawImage(img, 0, 0, w, h);
      const data = offCtx.getImageData(0, 0, w, h).data;
      webBaseImageRef.current = { width: w, height: h, data: new Uint8ClampedArray(data) };
      setWebRenderTick((t) => t + 1);
    };
    img.src = webScreenshot;
    return () => {
      active = false;
    };
  }, [isPdf, open, webScreenshot]);

  // Repaint cached web screenshot with adaptive Document Scan threshold in real time
  useEffect(() => {
    if (!open || isPdf || !webScreenshot || !inkProfile.documentScan || compareOriginal) return;
    const canvas = webScanCanvasRef.current;
    const base = webBaseImageRef.current;
    if (!canvas || !base) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (canvas.width !== base.width || canvas.height !== base.height) {
      canvas.width = base.width;
      canvas.height = base.height;
    }
    const out = ctx.createImageData(base.width, base.height);
    applyInkSaverToRgba(base.data, out.data, base.width, base.height, inkProfile);
    ctx.putImageData(out, 0, 0);
  }, [compareOriginal, inkProfile, isPdf, open, webRenderTick, webScreenshot]);

  // Keyboard navigation inside overlay (Escape closes)
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (!submitting) onClose();
        return;
      }
      if (e.key === 'ArrowRight' && selectedPages.length > 1) {
        const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
        setPreviewPageIdx((idx) =>
          Math.max(0, Math.min(selectedPages.length - 1, idx + (isEn ? 1 : -1)))
        );
      } else if (e.key === 'ArrowLeft' && selectedPages.length > 1) {
        const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
        setPreviewPageIdx((idx) =>
          Math.max(0, Math.min(selectedPages.length - 1, idx + (isEn ? -1 : 1)))
        );
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isEn, onClose, open, selectedPages.length, submitting]);

  const updateSettings = useCallback((patch: Partial<PrintSettings>) => {
    setSettings((cur) => ({ ...cur, ...patch }));
  }, []);

  const applyQualityPreset = useCallback((preset: PrintQualityPreset) => {
    const spec = PRINT_QUALITY_PRESETS[preset];
    setSettings((cur) => ({
      ...cur,
      qualityPreset: preset,
      inkDensityPercent: spec.inkDensityPercent,
      lightenHeavyFills: spec.lightenHeavyFills,
      // Auto-switch to grayscale when selecting ink-saving presets for real toner/color ink savings
      colorMode: preset === 'eco' || preset === 'draft' ? 'grayscale' : cur.colorMode,
    }));
  }, []);

  const renderPdfPagesAsImages = useCallback(
    async (doc: PDFDocumentProxy, pagesToRender: number[], rotationMap: Record<number, number>) => {
      const rendered: string[] = [];
      const activeProfile = resolveInkProfile(settings);
      for (let i = 0; i < pagesToRender.length; i += 1) {
        if (cancelRenderRef.current) {
          throw new Error('__PRINT_CANCELLED__');
        }
        const pNum = pagesToRender[i];
        setSubmitProgress(
          tr(
            `در حال آماده‌سازی صفحه ${i + 1} از ${pagesToRender.length}...`,
            `Rendering page ${i + 1} of ${pagesToRender.length}...`
          )
        );
        const page = await doc.getPage(pNum);
        if (cancelRenderRef.current) {
          throw new Error('__PRINT_CANCELLED__');
        }
        const rotation = ((page.rotate || 0) + (rotationMap[pNum] || 0)) % 360;
        const baseVp = page.getViewport({ scale: 1, rotation });
        const vp = page.getViewport({
          scale: Math.max(
            1.1,
            Math.min(2.6, activeProfile.renderWidth / Math.max(1, baseVp.width))
          ),
          rotation,
        });
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(100, Math.floor(vp.width));
        canvas.height = Math.max(100, Math.floor(vp.height));
        const ctx = canvas.getContext('2d', { willReadFrequently: !activeProfile.isLosslessDefault });
        if (!ctx) continue;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, canvas, viewport: vp }).promise;
        if (cancelRenderRef.current) {
          throw new Error('__PRINT_CANCELLED__');
        }
        if (!activeProfile.isLosslessDefault) {
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const out = new Uint8ClampedArray(imgData.data.length);
          applyInkSaverToRgba(imgData.data, out, canvas.width, canvas.height, activeProfile);
          imgData.data.set(out);
          ctx.putImageData(imgData, 0, 0);
        }
        rendered.push(canvas.toDataURL('image/jpeg', activeProfile.jpegQuality));
      }
      return rendered;
    },
    [settings, tr]
  );

  const handleExecutePrint = useCallback(async () => {
    if (!source || submitting || !parsedRange.ok || selectedPages.length === 0) return;
    cancelRenderRef.current = false;
    setSubmitting(true);
    setFeedback(null);
    setSubmitProgress(null);

    const bridge = (window as unknown as { sepanjAPI?: PrintBridgeSubset }).sepanjAPI;
    const printOptions = buildElectronPrintOptions(settings, totalPages, currentSourcePage, {
      title: source.title,
      url: source.url,
    });
    const suggestedName = sanitizePrintFilename(source.title);

    try {
      // CASE 1: PDF source
      if (source.kind === 'pdf') {
        const activeInkProfile = resolveInkProfile(settings);
        const useDirectPdfBytes =
          isSaveAsPdf &&
          settings.marginMode === 'default' &&
          !settings.headersFooters &&
          activeInkProfile.isLosslessDefault &&
          settings.scalePercent === 100 &&
          settings.pageRangeMode === 'all' &&
          previewBytes;

        if (useDirectPdfBytes && previewBytes) {
          if (bridge?.isElectron && bridge.savePdfAs) {
            const res = await bridge.savePdfAs(suggestedName, previewBytes);
            if (res?.ok) {
              showFeedback('ok', tr('فایل PDF با موفقیت ذخیره شد.', 'PDF saved successfully.'));
            } else if (!res?.canceled && res?.error) {
              showFeedback('err', res.error);
            }
          } else {
            const blob = new Blob([new Uint8Array(previewBytes)], { type: 'application/pdf' });
            const dlUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = dlUrl;
            a.download = suggestedName;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.setTimeout(() => URL.revokeObjectURL(dlUrl), 4000);
            showFeedback('ok', tr('دانلود PDF آغاز شد.', 'PDF download started.'));
          }
          return;
        }

        if (bridge?.isElectron && bridge.printRenderedPages && previewDoc) {
          const images = await renderPdfPagesAsImages(
            previewDoc,
            selectedPages,
            source.annotations.rotations || {}
          );
          const res = await bridge.printRenderedPages({
            pages: images,
            options: printOptions as unknown as Record<string, unknown>,
            saveAsPdf: isSaveAsPdf,
            suggestedName,
            preFiltered: true,
          });
          if (res?.ok) {
            showFeedback(
              'ok',
              isSaveAsPdf
                ? tr('فایل PDF با تمام تنظیمات ذخیره شد.', 'PDF saved with your print settings.')
                : tr('دستور چاپ با موفقیت ارسال شد.', 'Print job sent successfully.')
            );
          } else if (!res?.canceled && res?.error) {
            showFeedback('err', res.error);
          }
          return;
        }

        // Web preview fallback for PDF
        const fallbackBytes = previewBytes || source.rawBytes;
        if (isSaveAsPdf) {
          const blob = new Blob([new Uint8Array(fallbackBytes)], { type: 'application/pdf' });
          const dlUrl = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = dlUrl;
          a.download = suggestedName;
          document.body.appendChild(a);
          a.click();
          a.remove();
          window.setTimeout(() => URL.revokeObjectURL(dlUrl), 4000);
          showFeedback('ok', tr('فایل PDF دانلود شد.', 'PDF downloaded.'));
        } else {
          const blob = new Blob([new Uint8Array(fallbackBytes)], { type: 'application/pdf' });
          const printUrl = URL.createObjectURL(blob);
          const iframe = document.createElement('iframe');
          iframe.style.position = 'fixed';
          iframe.style.width = '1px';
          iframe.style.height = '1px';
          iframe.style.opacity = '0';
          iframe.src = printUrl;
          iframe.onload = () => {
            try {
              iframe.contentWindow?.focus();
              iframe.contentWindow?.print();
            } catch {}
            window.setTimeout(() => {
              iframe.remove();
              URL.revokeObjectURL(printUrl);
            }, 60_000);
          };
          document.body.appendChild(iframe);
          showFeedback('ok', tr('در حال باز کردن چاپگر مرورگر...', 'Opening browser print dialog...'));
        }
        return;
      }

      // CASE 2: Web / Native Tab source
      if (bridge?.isElectron && source.isNativeElectronTab) {
        if (isSaveAsPdf && bridge.saveTabAsPdf) {
          const res = await bridge.saveTabAsPdf(
            source.tabId,
            suggestedName,
            printOptions as unknown as Record<string, unknown>
          );
          if (res?.ok) {
            showFeedback('ok', tr('صفحه به‌عنوان PDF ذخیره شد.', 'Page saved as PDF.'));
          } else if (!res?.canceled && res?.error) {
            showFeedback('err', res.error);
          }
          return;
        }
        if (!isSaveAsPdf && bridge.printTab) {
          const res = await bridge.printTab(
            source.tabId,
            printOptions as unknown as Record<string, unknown>
          );
          if (res?.ok) {
            showFeedback('ok', tr('دستور چاپ با موفقیت ارسال شد.', 'Print job sent successfully.'));
          } else if (!res?.canceled && res?.error) {
            showFeedback('err', res.error);
          }
          return;
        }
      }

      // Web preview fallback for non-native tab
      window.print();
      showFeedback('ok', tr('دیالوگ چاپ مرورگر باز شد.', 'Browser print dialog opened.'));
    } catch (err) {
      if (err instanceof Error && err.message === '__PRINT_CANCELLED__') {
        showFeedback('ok', tr('آماده‌سازی صفحات لغو شد.', 'Page rendering canceled.'));
        return;
      }
      showFeedback(
        'err',
        err instanceof Error ? err.message : tr('خطا در اجرای چاپ.', 'Print failed.')
      );
    } finally {
      cancelRenderRef.current = false;
      setSubmitting(false);
      setSubmitProgress(null);
    }
  }, [
    currentSourcePage,
    isSaveAsPdf,
    parsedRange.ok,
    previewBytes,
    previewDoc,
    renderPdfPagesAsImages,
    selectedPages,
    settings,
    showFeedback,
    source,
    submitting,
    totalPages,
    tr,
  ]);

  if (!open || !source) return null;

  const paperMm = getPaperDimensionsMm(settings.paperSize, settings.orientation);
  const marginsMm = resolveMarginsMm(settings);
  const physicalSheets = estimatePhysicalSheets(
    selectedPages.length,
    settings.copies,
    settings.duplexMode,
    isSaveAsPdf
  );
  const dateLabel = new Date().toLocaleDateString(isEn ? 'en-US' : 'fa-IR');

  const padPctTop = (marginsMm.top / paperMm.heightMm) * 100;
  const padPctRight = (marginsMm.right / paperMm.widthMm) * 100;
  const padPctBottom = (marginsMm.bottom / paperMm.heightMm) * 100;
  const padPctLeft = (marginsMm.left / paperMm.widthMm) * 100;

  return (
    <div
      dir={dir}
      role="dialog"
      aria-modal="true"
      aria-label={tr('پیش‌نمایش و تنظیمات چاپ', 'Print Preview and Settings')}
      className="fixed inset-0 z-[70] flex flex-col lg:flex-row bg-slate-200 dark:bg-[#0C0F15] text-slate-900 dark:text-slate-100 animate-pop-in"
    >
      {/* MAIN LIVE PREVIEW DESK */}
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-slate-200/90 dark:bg-[#0C0F15]">
        {/* Subtle floating top desk bar */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-300/60 dark:border-slate-800/80 bg-white/80 dark:bg-[#131720]/85 backdrop-blur-md px-4 py-2.5 shrink-0">
          <div className="flex min-w-0 items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            {isPdf ? (
              <FileText className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
            ) : (
              <Globe className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
            )}
            <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
              {source.title}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {(!inkProfile.isLosslessDefault || inkProfile.estimatedInkSavingsPercent > 0) && (
              <button
                type="button"
                onClick={() => setCompareOriginal((v) => !v)}
                aria-pressed={compareOriginal}
                title={tr('مقایسه با نسخه اصلی قبل از صرفه‌جویی', 'Toggle original vs ink-saver preview')}
                className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
                  compareOriginal
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181C26] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>{compareOriginal ? tr('نمایش نسخه اصلی', 'Showing original') : tr('مقایسه با اصلی', 'Compare')}</span>
              </button>
            )}

            {selectedPages.length > 1 && (
              <div className="flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181C26] px-1 py-0.5">
                <button
                  type="button"
                  disabled={safePreviewIdx <= 0}
                  onClick={() => setPreviewPageIdx((i) => Math.max(0, i - 1))}
                  aria-label={tr('صفحه قبلی', 'Previous page')}
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
                >
                  {isEn ? <ChevronLeft className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                </button>
                <span className="px-1.5 text-[11px] font-mono-code tabular-nums text-slate-700 dark:text-slate-200">
                  {safePreviewIdx + 1} / {selectedPages.length}
                </span>
                <button
                  type="button"
                  disabled={safePreviewIdx >= selectedPages.length - 1}
                  onClick={() =>
                    setPreviewPageIdx((i) => Math.min(selectedPages.length - 1, i + 1))
                  }
                  aria-label={tr('صفحه بعدی', 'Next page')}
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
                >
                  {isEn ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
                </button>
              </div>
            )}

            <div className="flex items-center gap-0.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181C26] px-1 py-0.5">
              <button
                type="button"
                onClick={() => setPreviewZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
                aria-label={tr('کوچک‌نمایی پیش‌نمایش', 'Zoom out preview')}
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewZoom(1)}
                className="px-1.5 text-[11px] font-mono-code tabular-nums text-slate-700 dark:text-slate-200 hover:text-indigo-600"
              >
                {Math.round(previewZoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => setPreviewZoom((z) => Math.min(1.9, Number((z + 0.15).toFixed(2))))}
                aria-label={tr('بزرگ‌نمایی پیش‌نمایش', 'Zoom in preview')}
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Centered Paper Desk Canvas */}
        <div className="flex-1 overflow-auto p-6 sm:p-8 flex items-center justify-center">
          {!parsedRange.ok ? (
            <div className="max-w-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#181B22] p-6 text-center space-y-2 shadow-sm">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {tr('صفحه‌ای برای پیش‌نمایش انتخاب نشده است', 'No valid pages selected')}
              </p>
              <p className="text-xs text-rose-600 dark:text-rose-400">{parsedRange.error}</p>
            </div>
          ) : (
            <div
              className="relative bg-white text-slate-900 shadow-[0_18px_48px_-12px_rgba(15,23,42,0.28)] ring-1 ring-slate-900/8 transition-all duration-200 overflow-hidden shrink-0"
              style={{
                aspectRatio: `${paperMm.widthMm} / ${paperMm.heightMm}`,
                width:
                  settings.orientation === 'landscape'
                    ? `${Math.round(Math.min(760, Math.max(320, 680 * previewZoom)))}px`
                    : `${Math.round(Math.min(590, Math.max(260, 490 * previewZoom)))}px`,
                maxWidth: previewZoom > 1 ? 'none' : '100%',
              }}
            >
              {/* Inner printable area representing live margins */}
              <div
                className="absolute inset-0 flex flex-col justify-between overflow-hidden"
                style={{
                  paddingTop: `${padPctTop}%`,
                  paddingRight: `${padPctRight}%`,
                  paddingBottom: `${padPctBottom}%`,
                  paddingLeft: `${padPctLeft}%`,
                }}
              >
                {settings.headersFooters && (
                  <div className="flex items-center justify-between gap-2 pb-1.5 text-[9.5px] text-slate-500 border-b border-slate-200/70 shrink-0">
                    <span className="truncate font-medium">{source.title}</span>
                    <span className="font-mono-code tabular-nums shrink-0">{dateLabel}</span>
                  </div>
                )}

                <div
                  className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden"
                  style={{
                    backgroundColor: settings.backgroundGraphics ? undefined : '#FFFFFF',
                  }}
                >
                  {isPdf ? (
                    previewLoading ? (
                      <div className="flex flex-col items-center gap-2 text-xs text-slate-500">
                        <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
                        <span>{tr('در حال آماده‌سازی پیش‌نمایش...', 'Preparing preview...')}</span>
                      </div>
                    ) : (
                      <canvas
                        ref={previewCanvasRef}
                        className="max-h-full max-w-full object-contain transition-transform duration-150"
                        style={{
                          transform: `scale(${settings.scalePercent / 100})`,
                        }}
                      />
                    )
                  ) : webScreenshot ? (
                    inkProfile.documentScan && !compareOriginal && webBaseImageRef.current ? (
                      <canvas
                        ref={webScanCanvasRef}
                        className="max-h-full max-w-full object-contain transition-transform duration-150"
                        style={{
                          transform: `scale(${settings.scalePercent / 100})`,
                        }}
                      />
                    ) : (
                      <img
                        src={webScreenshot}
                        alt={source.title}
                        className="max-h-full max-w-full object-contain transition-transform duration-150"
                        style={{
                          transform: `scale(${settings.scalePercent / 100})`,
                          filter: compareOriginal ? 'none' : inkProfile.cssFilter,
                        }}
                      />
                    )
                  ) : (
                    <div
                      className="flex h-full w-full flex-col justify-start p-5 space-y-3 transition-transform duration-150"
                      style={{
                        transform: `scale(${settings.scalePercent / 100})`,
                        filter: compareOriginal ? 'none' : inkProfile.cssFilter,
                      }}
                    >
                      <div
                        className={`rounded-lg p-3 border ${
                          settings.backgroundGraphics && !(settings.lightenHeavyFills && !compareOriginal)
                            ? 'bg-indigo-900 border-indigo-950 text-white'
                            : 'bg-white border-slate-300 text-slate-900'
                        }`}
                      >
                        <div className="text-sm font-bold truncate">
                          {source.title}
                        </div>
                        <div
                          className={`mt-1 text-[10px] font-mono-code truncate ${
                            settings.backgroundGraphics && !(settings.lightenHeavyFills && !compareOriginal)
                              ? 'text-indigo-200'
                              : 'text-slate-500'
                          }`}
                        >
                          {source.url}
                        </div>
                      </div>
                      <div className="space-y-2 pt-2">
                        <div className="text-[11px] font-semibold text-slate-900">
                          {tr('نمونه متن خوانا در حالت صرفه‌جویی جوهر', 'Sample readable body text in ink-saver mode')}
                        </div>
                        <div className="h-2.5 w-3/4 rounded bg-slate-800/90" />
                        <div className="h-2.5 w-full rounded bg-slate-400" />
                        <div className="h-2.5 w-5/6 rounded bg-slate-300" />
                        <div className="h-2.5 w-2/3 rounded bg-slate-500/80" />
                      </div>
                      <p className="pt-3 text-[10.5px] leading-relaxed text-slate-500">
                        {tr(
                          'در نسخه دسکتاپ، تصویر واقعی صفحه وب اینجا نمایش داده می‌شود و تمام تنظیمات کیفیت و صرفه‌جویی جوهر مستقیم روی چاپگر یا PDF اعمال می‌گردد.',
                          'In desktop mode, the live page capture renders here and all quality & ink-saving settings apply directly to your printer or saved PDF.'
                        )}
                      </p>
                    </div>
                  )}
                </div>

                {settings.headersFooters && (
                  <div className="flex items-center justify-between gap-2 pt-1.5 text-[9.5px] text-slate-500 border-t border-slate-200/70 shrink-0">
                    <span className="truncate font-mono-code">{source.url}</span>
                    <span className="font-mono-code tabular-nums shrink-0">
                      {safePreviewIdx + 1} / {selectedPages.length}
                    </span>
                  </div>
                )}
              </div>

              {/* Subtle dashed margin guide when custom margins > 0 */}
              {settings.marginMode === 'custom' && (
                <div
                  className="pointer-events-none absolute border border-dashed border-indigo-400/45"
                  style={{
                    top: `${padPctTop}%`,
                    right: `${padPctRight}%`,
                    bottom: `${padPctBottom}%`,
                    left: `${padPctLeft}%`,
                  }}
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* SINGLE-ELEVATION SETTINGS SIDEBAR */}
      <aside
        className={`flex w-full lg:w-[336px] shrink-0 flex-col bg-white dark:bg-[#141720] ${
          isEn
            ? 'border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800'
            : 'border-t lg:border-t-0 lg:border-r border-slate-200 dark:border-slate-800'
        }`}
      >
        {/* Sidebar Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Printer className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {tr('چاپ و پیش‌نمایش', 'Print')}
              </h2>
            </div>
            <p className="mt-1 text-[11.5px] font-mono-code tabular-nums text-slate-500 dark:text-slate-400">
              {isSaveAsPdf
                ? tr(
                    `${selectedPages.length} صفحه · ${settings.paperSize}`,
                    `${selectedPages.length} page${selectedPages.length === 1 ? '' : 's'} · ${settings.paperSize}`
                  )
                : tr(
                    `${selectedPages.length} صفحه · ${physicalSheets} برگ · ${settings.paperSize}`,
                    `${selectedPages.length} page${selectedPages.length === 1 ? '' : 's'} · ${physicalSheets} sheet${physicalSheets === 1 ? '' : 's'} · ${settings.paperSize}`
                  )}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setCompareOriginal(false);
                setSettings((prev) => ({
                  ...DEFAULT_PRINT_SETTINGS,
                  destination: prev.destination || SAVE_AS_PDF_PRINTER_ID,
                  customPageRange:
                    source.kind === 'pdf' ? `1-${Math.max(1, source.numPages)}` : '1',
                }));
              }}
              title={tr('بازنشانی تمام تنظیمات چاپ', 'Reset print settings')}
              aria-label={tr('بازنشانی تمام تنظیمات چاپ', 'Reset print settings')}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              aria-label={tr('بستن پیش‌نمایش چاپ', 'Close print preview')}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Settings List */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Destination */}
          <div className="space-y-1.5">
            <label className="block text-[11.5px] font-semibold text-slate-600 dark:text-slate-300">
              {tr('مقصد / چاپگر', 'Destination')}
            </label>
            <select
              value={settings.destination}
              onChange={(e) => updateSettings({ destination: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1B1F2A] px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value={SAVE_AS_PDF_PRINTER_ID}>
                {tr('ذخیره به‌عنوان PDF', 'Save as PDF')}
              </option>
              {printers.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.displayName}
                  {p.isDefault ? tr(' (پیش‌فرض)', ' (Default)') : ''}
                </option>
              ))}
            </select>
            {loadingPrinters && (
              <p className="text-[10.5px] text-slate-400">
                {tr('در حال خواندن چاپگرهای سیستم...', 'Detecting system printers...')}
              </p>
            )}
          </div>

          <div className="h-px bg-slate-200/80 dark:bg-slate-800" />

          {/* Pages */}
          <div className="space-y-2">
            <label className="block text-[11.5px] font-semibold text-slate-600 dark:text-slate-300">
              {tr('صفحات', 'Pages')}
            </label>
            <select
              value={settings.pageRangeMode}
              onChange={(e) => {
                const mode = e.target.value as PrintPageRangeMode;
                updateSettings({ pageRangeMode: mode });
                setPreviewPageIdx(0);
              }}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1B1F2A] px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">{tr(`همه صفحات (${totalPages})`, `All (${totalPages})`)}</option>
              <option value="current">
                {tr(`صفحه فعلی (${currentSourcePage})`, `Current page (${currentSourcePage})`)}
              </option>
              <option value="custom">{tr('محدوده دلخواه', 'Custom range')}</option>
            </select>
            {settings.pageRangeMode === 'custom' && (
              <div className="space-y-1">
                <input
                  type="text"
                  value={settings.customPageRange}
                  onChange={(e) => {
                    updateSettings({ customPageRange: e.target.value });
                    setPreviewPageIdx(0);
                  }}
                  placeholder={tr('مثلاً 1-3, 5', 'e.g. 1-3, 5')}
                  dir="ltr"
                  className={`w-full rounded-lg border px-3 py-1.5 text-xs font-mono-code tabular-nums bg-white dark:bg-[#1B1F2A] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 ${
                    parsedRange.ok
                      ? 'border-slate-300 dark:border-slate-700 focus:ring-indigo-500'
                      : 'border-rose-400 focus:ring-rose-500'
                  }`}
                />
                {!parsedRange.ok && (
                  <p className="text-[11px] text-rose-600 dark:text-rose-400">
                    {parsedRange.error}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Copies */}
          {!isSaveAsPdf && (
            <div className="flex items-center justify-between gap-3">
              <label className="text-[11.5px] font-semibold text-slate-600 dark:text-slate-300">
                {tr('تعداد نسخه', 'Copies')}
              </label>
              <input
                type="number"
                min={1}
                max={99}
                value={settings.copies}
                onChange={(e) =>
                  updateSettings({
                    copies: clampPrintNumber(Number(e.target.value), 1, 99, 1),
                  })
                }
                className="w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1B1F2A] px-2.5 py-1.5 text-center text-xs font-mono-code tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}

          {/* Orientation */}
          <div className="space-y-1.5">
            <label className="block text-[11.5px] font-semibold text-slate-600 dark:text-slate-300">
              {tr('جهت صفحه', 'Layout')}
            </label>
            <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 dark:bg-[#1B1F2A] p-1">
              {(['portrait', 'landscape'] as PrintOrientation[]).map((orient) => {
                const active = settings.orientation === orient;
                return (
                  <button
                    key={orient}
                    type="button"
                    onClick={() => updateSettings({ orientation: orient })}
                    className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-white dark:bg-[#262B38] text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    {orient === 'portrait' ? tr('عمودی', 'Portrait') : tr('افقی', 'Landscape')}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color Mode */}
          <div className="space-y-1.5">
            <label className="block text-[11.5px] font-semibold text-slate-600 dark:text-slate-300">
              {tr('رنگ چاپ', 'Color')}
            </label>
            <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 dark:bg-[#1B1F2A] p-1">
              {(['color', 'grayscale'] as PrintColorMode[]).map((cm) => {
                const active = settings.colorMode === cm;
                return (
                  <button
                    key={cm}
                    type="button"
                    onClick={() =>
                      updateSettings({
                        colorMode: cm,
                        ...(cm === 'color' ? { documentScan: false } : {}),
                      })
                    }
                    className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-white dark:bg-[#262B38] text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    {cm === 'color' ? tr('رنگی', 'Color') : tr('سیاه‌وسفید', 'Grayscale')}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Print Quality & Smart Ink-Saver */}
          <div className="rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/80 dark:bg-[#181C26]/90 p-3 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-700 dark:text-slate-200">
                <Droplets className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>{tr('کیفیت و صرفه‌جویی جوهر', 'Quality & Ink Saver')}</span>
              </div>
              {inkProfile.estimatedInkSavingsPercent > 0 && (
                <span className="text-[11px] font-mono-code tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                  {tr(
                    `~${inkProfile.estimatedInkSavingsPercent}% صرفه‌جویی`,
                    `~${inkProfile.estimatedInkSavingsPercent}% saved`
                  )}
                </span>
              )}
            </div>

            {/* Quality Preset Selector */}
            <div className="grid grid-cols-4 gap-1 rounded-lg bg-slate-200/70 dark:bg-[#11141C] p-0.5">
              {(
                [
                  { id: 'best', fa: 'بهترین', en: 'Best' },
                  { id: 'normal', fa: 'عادی', en: 'Normal' },
                  { id: 'eco', fa: 'صرفه‌جویی', en: 'Eco' },
                  { id: 'draft', fa: 'پیش‌نویس', en: 'Draft' },
                ] as Array<{ id: PrintQualityPreset; fa: string; en: string }>
              ).map((preset) => {
                const active = settings.qualityPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyQualityPreset(preset.id)}
                    className={`rounded-md py-1.5 text-[11px] font-medium transition-colors ${
                      active
                        ? preset.id === 'eco' || preset.id === 'draft'
                          ? 'bg-white dark:bg-[#262B38] text-emerald-700 dark:text-emerald-300 shadow-xs'
                          : 'bg-white dark:bg-[#262B38] text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    {tr(preset.fa, preset.en)}
                  </button>
                );
              })}
            </div>

            {/* Fine Ink Density Slider (with readability floor at 45%) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <label className="font-medium text-slate-600 dark:text-slate-300">
                  {tr('غلظت جوهر / پررنگی', 'Ink density')}
                </label>
                <div className="flex items-center gap-1">
                  <span className="font-mono-code tabular-nums font-semibold text-slate-800 dark:text-slate-100">
                    {inkProfile.inkDensityPercent}%
                  </span>
                  {inkProfile.inkDensityPercent !== 100 && (
                    <button
                      type="button"
                      onClick={() => updateSettings({ inkDensityPercent: 100, qualityPreset: 'normal' })}
                      title={tr('بازگشت به پررنگی کامل (۱۰۰٪)', 'Reset to 100%')}
                      className="p-0.5 text-slate-400 hover:text-indigo-600"
                    >
                      <RotateCcw className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
              <input
                type="range"
                min={MIN_INK_DENSITY_PERCENT}
                max={MAX_INK_DENSITY_PERCENT}
                step={1}
                value={inkProfile.inkDensityPercent}
                onChange={(e) => {
                  const val = clampPrintNumber(
                    Number(e.target.value),
                    MIN_INK_DENSITY_PERCENT,
                    MAX_INK_DENSITY_PERCENT,
                    100
                  );
                  updateSettings({
                    inkDensityPercent: val,
                    qualityPreset:
                      val === 100
                        ? settings.qualityPreset === 'best'
                          ? 'best'
                          : 'normal'
                        : val >= 72
                          ? 'eco'
                          : 'draft',
                  });
                }}
                aria-label={tr('تنظیم غلظت جوهر', 'Adjust ink density')}
                className="w-full accent-emerald-600"
              />
              <div className="flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500">
                <span>{tr('کم‌مصرف (خوانا)', 'Light & readable')}</span>
                <span>{tr('پررنگ کامل', 'Full dark')}</span>
              </div>

              {/* Clean Ink Usage / Savings Meter */}
              <div className="pt-0.5 space-y-1">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700/80">
                  <div
                    className={`h-full rounded-full transition-all duration-150 ${
                      inkProfile.estimatedInkSavingsPercent >= 25
                        ? 'bg-emerald-500'
                        : inkProfile.estimatedInkSavingsPercent > 0
                          ? 'bg-indigo-500'
                          : 'bg-slate-500 dark:bg-slate-400'
                    }`}
                    style={{ width: `${Math.max(20, 100 - inkProfile.estimatedInkSavingsPercent)}%` }}
                  />
                </div>
                <p className="text-[10.5px] leading-snug text-slate-500 dark:text-slate-400">
                  {inkProfile.documentScan
                    ? tr(
                        'حالت اسکن سند فعال است؛ پس‌زمینه عکس‌ها کاملاً سفید می‌شود و میزان سیاهی متن با این اسلایدر تنظیم می‌گردد.',
                        'Document Scan active — photo backgrounds turn pure white; adjust text darkness with this slider.'
                      )
                    : inkProfile.inkDensityPercent >= 95
                      ? tr(
                          'پررنگی کامل؛ برای صرفه‌جویی در تونر، حالت «صرفه‌جویی» را بزنید.',
                          'Full density. Pick Eco for lighter, crisp prints that save ink.'
                        )
                      : inkProfile.inkDensityPercent >= 70
                        ? tr(
                            'متعادل و کاملاً خوانا — از غلظت سیاهی اضافی کم می‌کند تا جوهر کمتری مصرف شود.',
                            'Crisp & easy to read — gently lifts excess darkness to save ink.'
                          )
                        : tr(
                            'حالت اقتصادی شدید؛ مناسب جزوه، مرور و چاپ‌های پیش‌نویس.',
                            'Extra-light toner mode, ideal for notes and draft handouts.'
                          )}
                </p>
              </div>
            </div>

            <div className="h-px bg-slate-200/80 dark:bg-slate-700/70" />

            <ToggleRow
              label={tr(
                'روشن کردن پس‌زمینه‌های تیره (حفظ وضوح متن)',
                'Soften dark fills (keeps text sharp)'
              )}
              checked={settings.lightenHeavyFills}
              onChange={(next) => updateSettings({ lightenHeavyFills: next })}
            />

            <div className="h-px bg-slate-200/80 dark:bg-slate-700/70" />

            {/* CamScanner-style Pure Black & White Document Scan */}
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-800 dark:text-slate-100">
                    <ScanLine className="h-3.5 w-3.5 text-slate-700 dark:text-slate-200 shrink-0" />
                    <span>
                      {tr('اسکن سند (فقط سفید و سیاه)', 'Document Scan (Pure B&W)')}
                    </span>
                  </div>
                  <p className="text-[10.5px] leading-snug text-slate-500 dark:text-slate-400">
                    {tr(
                      'مشابه CamScanner؛ پس‌زمینه عکس‌ها را کاملاً سفید و متن را سیاه و شفاف می‌کند.',
                      'Like CamScanner: turns photo backgrounds pure white and keeps ink crisp black.'
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.documentScan}
                  aria-label={tr('اسکن سند سفید و سیاه خالص', 'Toggle pure B&W document scan')}
                  onClick={() =>
                    updateSettings({
                      documentScan: !settings.documentScan,
                      ...(!settings.documentScan ? { colorMode: 'grayscale' } : {}),
                    })
                  }
                  className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors ${
                    settings.documentScan
                      ? 'bg-slate-900 dark:bg-emerald-500'
                      : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                      settings.documentScan ? 'left-[18px]' : 'left-0.5'
                    }`}
                  />
                </button>
              </div>

              {settings.documentScan && (
                <div className="space-y-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700/70 bg-white/80 dark:bg-[#131720] px-2.5 py-2">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <label className="font-medium text-slate-600 dark:text-slate-300">
                      {tr('حساسیت تشخیص متن', 'Stroke sensitivity')}
                    </label>
                    <div className="flex items-center gap-1">
                      <span className="font-mono-code tabular-nums font-semibold text-slate-800 dark:text-slate-100">
                        {inkProfile.scanThreshold}%
                      </span>
                      {inkProfile.scanThreshold !== DEFAULT_SCAN_THRESHOLD && (
                        <button
                          type="button"
                          onClick={() =>
                            updateSettings({ scanThreshold: DEFAULT_SCAN_THRESHOLD })
                          }
                          title={tr('بازنشانی حساسیت', 'Reset sensitivity')}
                          className="p-0.5 text-slate-400 hover:text-indigo-600"
                        >
                          <RotateCcw className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    type="range"
                    min={MIN_SCAN_THRESHOLD}
                    max={MAX_SCAN_THRESHOLD}
                    step={1}
                    value={inkProfile.scanThreshold}
                    onChange={(e) =>
                      updateSettings({
                        scanThreshold: clampPrintNumber(
                          Number(e.target.value),
                          MIN_SCAN_THRESHOLD,
                          MAX_SCAN_THRESHOLD,
                          DEFAULT_SCAN_THRESHOLD
                        ),
                      })
                    }
                    aria-label={tr('تنظیم حساسیت اسکن سند', 'Adjust document scan sensitivity')}
                    className="w-full accent-slate-800 dark:accent-emerald-400"
                  />
                  <div className="flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500">
                    <span>{tr('کاغذ تمیزتر', 'Cleaner paper')}</span>
                    <span>{tr('جذب خط‌های کمرنگ', 'Keep faint ink')}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="h-px bg-slate-200/80 dark:bg-slate-800" />

          {/* Paper Size */}
          <div className="flex items-center justify-between gap-3">
            <label className="text-[11.5px] font-semibold text-slate-600 dark:text-slate-300 shrink-0">
              {tr('اندازه کاغذ', 'Paper size')}
            </label>
            <select
              value={settings.paperSize}
              onChange={(e) =>
                updateSettings({ paperSize: e.target.value as PrintPaperSize })
              }
              className="w-40 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1B1F2A] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {PAPER_ORDER.map((sz) => (
                <option key={sz} value={sz}>
                  {PAPER_SIZES_MM[sz].label}
                </option>
              ))}
            </select>
          </div>

          {/* Margins */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <label className="text-[11.5px] font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                {tr('حاشیه‌ها', 'Margins')}
              </label>
              <select
                value={settings.marginMode}
                onChange={(e) =>
                  updateSettings({ marginMode: e.target.value as PrintMarginMode })
                }
                className="w-40 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1B1F2A] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="default">{tr('پیش‌فرض (12 mm)', 'Default (12 mm)')}</option>
                <option value="minimum">{tr('حداقل (5 mm)', 'Minimum (5 mm)')}</option>
                <option value="none">{tr('بدون حاشیه', 'None')}</option>
                <option value="custom">{tr('دلخواه (mm)', 'Custom (mm)')}</option>
              </select>
            </div>
            {settings.marginMode === 'custom' && (
              <div className="grid grid-cols-4 gap-1.5">
                {(['top', 'right', 'bottom', 'left'] as const).map((side) => (
                  <label key={side} className="space-y-0.5 text-center">
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                      {side === 'top'
                        ? tr('بالا', 'Top')
                        : side === 'right'
                          ? tr('راست', 'Right')
                          : side === 'bottom'
                            ? tr('پایین', 'Bottom')
                            : tr('چپ', 'Left')}
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={settings.customMarginsMm[side]}
                      onChange={(e) =>
                        updateSettings({
                          customMarginsMm: {
                            ...settings.customMarginsMm,
                            [side]: clampPrintNumber(Number(e.target.value), 0, 50, 0),
                          },
                        })
                      }
                      className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1B1F2A] px-1 py-1 text-center text-[11px] font-mono-code tabular-nums"
                    />
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Scale */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11.5px] font-semibold text-slate-600 dark:text-slate-300">
                {tr('مقیاس (درصد)', 'Scale')}
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={25}
                  max={200}
                  value={settings.scalePercent}
                  onChange={(e) =>
                    updateSettings({
                      scalePercent: clampPrintNumber(Number(e.target.value), 25, 200, 100),
                    })
                  }
                  className="w-16 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1B1F2A] px-2 py-1 text-center text-xs font-mono-code tabular-nums"
                />
                <span className="text-xs text-slate-400">%</span>
                {settings.scalePercent !== 100 && (
                  <button
                    type="button"
                    onClick={() => updateSettings({ scalePercent: 100 })}
                    title={tr('بازنشانی به ۱۰۰٪', 'Reset to 100%')}
                    className="p-1 text-slate-400 hover:text-indigo-600"
                  >
                    <RotateCcw className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
            <input
              type="range"
              min={25}
              max={200}
              step={5}
              value={settings.scalePercent}
              onChange={(e) => updateSettings({ scalePercent: Number(e.target.value) })}
              className="w-full accent-indigo-600"
            />
          </div>

          {/* Double-sided (Duplex) */}
          {!isSaveAsPdf && (
            <div className="flex items-center justify-between gap-3">
              <label className="text-[11.5px] font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                {tr('چاپ دورو', 'Two-sided')}
              </label>
              <select
                value={settings.duplexMode}
                onChange={(e) =>
                  updateSettings({ duplexMode: e.target.value as PrintDuplexMode })
                }
                className="w-40 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1B1F2A] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="simplex">{tr('یک‌رو (خاموش)', 'Off')}</option>
                <option value="longEdge">{tr('دورو (لبه بلند)', 'Flip on long edge')}</option>
                <option value="shortEdge">{tr('دورو (لبه کوتاه)', 'Flip on short edge')}</option>
              </select>
            </div>
          )}

          <div className="h-px bg-slate-200/80 dark:bg-slate-800" />

          {/* Options Toggles */}
          <div className="space-y-1">
            <ToggleRow
              label={tr('سربرگ و پاورقی', 'Headers and footers')}
              checked={settings.headersFooters}
              onChange={(next) => updateSettings({ headersFooters: next })}
            />
            <ToggleRow
              label={tr('گرافیک پس‌زمینه', 'Background graphics')}
              checked={settings.backgroundGraphics}
              onChange={(next) => updateSettings({ backgroundGraphics: next })}
            />
            {isPdf && (
              <ToggleRow
                label={tr(
                  hasPdfAnns ? 'چاپ حاشیه‌نویسی‌های PDF' : 'حاشیه‌نویسی‌های PDF (بدون مورد)',
                  hasPdfAnns ? 'Include PDF annotations' : 'PDF annotations (none)'
                )}
                checked={settings.includeAnnotations}
                onChange={(next) => updateSettings({ includeAnnotations: next })}
              />
            )}
          </div>
        </div>

        {/* Sticky Footer CTA */}
        <div className="border-t border-slate-200/80 dark:border-slate-800 px-5 py-3.5 space-y-2.5 shrink-0 bg-slate-50/70 dark:bg-[#11141C]">
          {(feedback || submitProgress) && (
            <div
              className={`flex items-center gap-2 text-[11.5px] ${
                feedback?.kind === 'err'
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {submitProgress ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0 text-indigo-600" />
              ) : feedback?.kind === 'ok' ? (
                <Check className="h-3.5 w-3.5 shrink-0" />
              ) : null}
              <span className="leading-snug text-slate-700 dark:text-slate-200">
                {submitProgress || feedback?.text}
              </span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={submitting || !parsedRange.ok || selectedPages.length === 0}
              onClick={() => void handleExecutePrint()}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white transition-colors"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : isSaveAsPdf ? (
                <Download className="h-3.5 w-3.5" />
              ) : (
                <Printer className="h-3.5 w-3.5" />
              )}
              <span>
                {isSaveAsPdf
                  ? tr('ذخیره PDF', 'Save PDF')
                  : tr('چاپ', 'Print')}
              </span>
            </button>
            <button
              type="button"
              disabled={submitting && !submitProgress}
              onClick={() => {
                if (submitting && submitProgress) {
                  cancelRenderRef.current = true;
                  return;
                }
                onClose();
              }}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1B1F2A] hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
            >
              {submitting && submitProgress ? tr('لغو آماده‌سازی', 'Stop') : tr('انصراف', 'Cancel')}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
