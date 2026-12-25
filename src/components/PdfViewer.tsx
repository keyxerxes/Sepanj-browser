import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  GlobalWorkerOptions,
  TextLayer,
  getDocument,
  type PDFDocumentProxy,
  type PDFPageProxy,
} from 'pdfjs-dist/legacy/build/pdf.mjs';
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Columns2,
  Copy,
  Download,
  Eraser,
  ExternalLink,
  FileText,
  Highlighter,
  Languages,
  LayoutGrid,
  ListTree,
  Lock,
  Maximize2,
  MessageSquarePlus,
  Moon,
  MousePointer2,
  PanelLeft,
  PenTool,
  Printer,
  Redo2,
  RefreshCw,
  RotateCw,
  Save,
  Search,
  Sparkles,
  StickyNote,
  Sun,
  Trash2,
  Type,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  PdfAnnotationTool,
  PdfDocumentAnnotations,
  PdfHighlightAnnotation,
  PdfNormalizedPoint,
  PdfNormalizedRect,
  PdfStickyNoteAnnotation,
  PdfStrokeAnnotation,
  PdfTextAnnotation,
} from '../types/browser';
import {
  PDF_HIGHLIGHT_COLORS,
  PDF_INK_COLORS,
  createAnnotationHistoryState,
  createEmptyPdfAnnotations,
  exportAnnotatedPdfBytes,
  getPdfDraftStorageKey,
  hasAnyPdfAnnotations,
  loadPdfAnnotationsDraft,
  pushAnnotationHistory,
  redoAnnotationHistory,
  savePdfAnnotationsDraft,
  undoAnnotationHistory,
  type PdfAnnotationHistoryState,
} from '../utils/pdfAnnotator';
import { useI18n } from '../i18n';
import type { PrintPreviewPayload } from '../utils/printEngine';

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

type PaperTone = 'original' | 'sepia' | 'night';
type SidebarTab = 'thumbnails' | 'outline' | 'notes';

interface PdfOutlineNode {
  title: string;
  pageNumber: number | null;
  items: PdfOutlineNode[];
}

interface PdfSearchMatch {
  page: number;
  snippet: string;
}

interface PdfBridgeSubset {
  isElectron?: boolean;
  readPdfFile?: (fileUrl: string) => Promise<{
    ok?: boolean;
    bytes?: Uint8Array;
    filename?: string;
    notPdf?: boolean;
    error?: string;
  }>;
  fetchPdfUrl?: (
    url: string,
    partition?: string
  ) => Promise<{
    ok?: boolean;
    bytes?: Uint8Array;
    filename?: string;
    notPdf?: boolean;
    blocked?: boolean;
    error?: string;
  }>;
  savePdfFile?: (
    fileUrl: string,
    bytes: Uint8Array
  ) => Promise<{ ok?: boolean; filePath?: string; error?: string }>;
  savePdfAs?: (
    suggestedName: string,
    bytes: Uint8Array
  ) => Promise<{ ok?: boolean; canceled?: boolean; filePath?: string; error?: string }>;
}

export interface PdfViewerProps {
  tabId: string;
  url: string;
  title: string;
  partition?: string;
  reloadNonce?: number;
  findQuery?: string;
  onQuickTranslate?: (text: string) => void;
  onForceNativeView?: (tabId: string) => void;
  onTitleDetected?: (tabId: string, detectedTitle: string) => void;
  onRequestPrintPreview?: (payload: PrintPreviewPayload) => void;
}

interface PageCardProps {
  pdfDoc: PDFDocumentProxy;
  pageNumber: number;
  scale: number;
  userRotation: number;
  paperTone: PaperTone;
  activeTool: PdfAnnotationTool;
  highlightColor: string;
  inkColor: string;
  inkWidthRatio: number;
  textColor: string;
  textFontSize: number;
  annotations: PdfDocumentAnnotations;
  editingTextId: string | null;
  openStickyId: string | null;
  isCurrentSearchPage: boolean;
  onSetEditingTextId: (id: string | null) => void;
  onSetOpenStickyId: (id: string | null) => void;
  onAddHighlight: (ann: PdfHighlightAnnotation) => void;
  onAddStroke: (ann: PdfStrokeAnnotation) => void;
  onAddTextNote: (ann: PdfTextAnnotation) => void;
  onUpdateTextNote: (id: string, patch: Partial<PdfTextAnnotation>, commit?: boolean) => void;
  onDeleteTextNote: (id: string) => void;
  onAddStickyNote: (ann: PdfStickyNoteAnnotation) => void;
  onUpdateStickyNote: (id: string, text: string) => void;
  onDeleteStickyNote: (id: string) => void;
  onEraseHit: (pageNum: number, nx: number, ny: number) => void;
  onPageVisible: (pageNum: number, ratio: number) => void;
  registerPageEl: (pageNum: number, el: HTMLDivElement | null) => void;
  onPageDimensions?: (widthPt: number, heightPt: number) => void;
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

function toUint8Array(raw: Uint8Array | ArrayBuffer | ArrayLike<number>): Uint8Array {
  if (raw instanceof Uint8Array) return raw;
  if (raw instanceof ArrayBuffer) return new Uint8Array(raw);
  return new Uint8Array(Array.from(raw));
}

function PdfPageCard({
  pdfDoc,
  pageNumber,
  scale,
  userRotation,
  paperTone,
  activeTool,
  highlightColor,
  inkColor,
  inkWidthRatio,
  textColor,
  textFontSize,
  annotations,
  editingTextId,
  openStickyId,
  isCurrentSearchPage,
  onSetEditingTextId,
  onSetOpenStickyId,
  onAddHighlight,
  onAddStroke,
  onAddTextNote,
  onUpdateTextNote,
  onDeleteTextNote,
  onAddStickyNote,
  onUpdateStickyNote,
  onDeleteStickyNote,
  onEraseHit,
  onPageVisible,
  registerPageEl,
  onPageDimensions,
}: PageCardProps) {
  const { tr } = useI18n();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textLayerRef = useRef<HTMLDivElement | null>(null);

  const [inView, setInView] = useState(pageNumber <= 3);
  const [sizePx, setSizePx] = useState<{ w: number; h: number }>({
    w: Math.round(595 * scale),
    h: Math.round(842 * scale),
  });
  const [draftBox, setDraftBox] = useState<PdfNormalizedRect | null>(null);
  const [draftStroke, setDraftStroke] = useState<PdfNormalizedPoint[] | null>(null);
  const dragMoveRef = useRef<{
    kind: 'text' | 'sticky';
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const onPageDimensionsRef = useRef(onPageDimensions);
  onPageDimensionsRef.current = onPageDimensions;

  const activeDrawRef = useRef<{
    mode: 'highlight-box' | 'pen' | 'eraser' | null;
    startX: number;
    startY: number;
    points: PdfNormalizedPoint[];
    pointerId: number;
  }>({ mode: null, startX: 0, startY: 0, points: [], pointerId: -1 });

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            onPageVisible(pageNumber, entry.intersectionRatio);
          } else if (entry.intersectionRatio === 0) {
            onPageVisible(pageNumber, 0);
          }
        }
      },
      { rootMargin: '550px 0px', threshold: [0, 0.25, 0.55, 0.85] }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [onPageVisible, pageNumber]);

  useEffect(() => {
    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;
    let textLayerInstance: TextLayer | null = null;

    pdfDoc
      .getPage(pageNumber)
      .then(async (page: PDFPageProxy) => {
        if (cancelled) return;
        const baseViewport = page.getViewport({
          scale: 1,
          rotation: ((page.rotate || 0) + userRotation) % 360,
        });
        if (pageNumber === 1) {
          onPageDimensionsRef.current?.(baseViewport.width, baseViewport.height);
        }

        const viewport = page.getViewport({
          scale,
          rotation: ((page.rotate || 0) + userRotation) % 360,
        });
        setSizePx({
          w: Math.max(120, Math.round(viewport.width)),
          h: Math.max(160, Math.round(viewport.height)),
        });

        if (!inView) return;

        const canvas = canvasRef.current;
        const textContainer = textLayerRef.current;
        if (!canvas || !textContainer) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        renderTask = page.render({
          canvasContext: ctx,
          canvas,
          viewport,
          transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
        });
        await renderTask.promise;
        if (cancelled) return;

        textContainer.innerHTML = '';
        textContainer.style.setProperty('--total-scale-factor', String(viewport.scale));
        const textContent = await page.getTextContent();
        if (cancelled) return;

        textLayerInstance = new TextLayer({
          textContentSource: textContent,
          container: textContainer,
          viewport,
        });
        await textLayerInstance.render();
      })
      .catch(() => {
        // Cancelled on re-zoom or unmount
      });

    return () => {
      cancelled = true;
      try {
        renderTask?.cancel();
      } catch {}
      try {
        textLayerInstance?.cancel();
      } catch {}
    };
  }, [inView, pageNumber, pdfDoc, scale, userRotation]);

  const getNormalizedCoords = (clientX: number, clientY: number): PdfNormalizedPoint => {
    const rect = surfaceRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return { x: 0.5, y: 0.5 };
    return {
      x: clamp01((clientX - rect.left) / rect.width),
      y: clamp01((clientY - rect.top) / rect.height),
    };
  };

  const handleSurfacePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-pdf-overlay-interactive="true"]')) return;

    const pt = getNormalizedCoords(e.clientX, e.clientY);

    if (activeTool === 'text') {
      e.preventDefault();
      const id = `txt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      onAddTextNote({
        id,
        page: pageNumber,
        x: Math.min(0.84, pt.x),
        y: Math.min(0.92, pt.y),
        text: '',
        color: textColor,
        fontSize: textFontSize,
        dir: 'auto',
        createdAt: Date.now(),
      });
      onSetEditingTextId(id);
      return;
    }

    if (activeTool === 'note') {
      e.preventDefault();
      const id = `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      onAddStickyNote({
        id,
        page: pageNumber,
        x: clamp01(pt.x),
        y: clamp01(pt.y),
        text: '',
        color: '#F59E0B',
        createdAt: Date.now(),
      });
      onSetOpenStickyId(id);
      return;
    }

    if (activeTool === 'pen') {
      e.preventDefault();
      surfaceRef.current?.setPointerCapture?.(e.pointerId);
      activeDrawRef.current = {
        mode: 'pen',
        startX: pt.x,
        startY: pt.y,
        points: [pt],
        pointerId: e.pointerId,
      };
      setDraftStroke([pt]);
      return;
    }

    if (activeTool === 'eraser') {
      e.preventDefault();
      surfaceRef.current?.setPointerCapture?.(e.pointerId);
      activeDrawRef.current = {
        mode: 'eraser',
        startX: pt.x,
        startY: pt.y,
        points: [pt],
        pointerId: e.pointerId,
      };
      onEraseHit(pageNumber, pt.x, pt.y);
      return;
    }

    if (activeTool === 'highlight') {
      // If user clicked directly on a text span, let native text selection happen cleanly!
      if (target && target.closest('.sepanj-pdf-text-layer span')) {
        return;
      }
      e.preventDefault();
      surfaceRef.current?.setPointerCapture?.(e.pointerId);
      activeDrawRef.current = {
        mode: 'highlight-box',
        startX: pt.x,
        startY: pt.y,
        points: [pt],
        pointerId: e.pointerId,
      };
      setDraftBox({ x: pt.x, y: pt.y, w: 0, h: 0 });
    }
  };

  const handleSurfacePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragMoveRef.current) {
      const rect = surfaceRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0 || rect.height <= 0) return;
      const dx = (e.clientX - dragMoveRef.current.startX) / rect.width;
      const dy = (e.clientY - dragMoveRef.current.startY) / rect.height;
      const nextX = clamp01(dragMoveRef.current.origX + dx);
      const nextY = clamp01(dragMoveRef.current.origY + dy);
      if (dragMoveRef.current.kind === 'text') {
        onUpdateTextNote(dragMoveRef.current.id, { x: nextX, y: nextY }, false);
      }
      return;
    }

    const mode = activeDrawRef.current.mode;
    if (!mode) return;
    const pt = getNormalizedCoords(e.clientX, e.clientY);

    if (mode === 'pen') {
      const pts = activeDrawRef.current.points;
      const prev = pts[pts.length - 1];
      if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) > 0.0022) {
        pts.push(pt);
        setDraftStroke([...pts]);
      }
    } else if (mode === 'eraser') {
      onEraseHit(pageNumber, pt.x, pt.y);
    } else if (mode === 'highlight-box') {
      const sx = activeDrawRef.current.startX;
      const sy = activeDrawRef.current.startY;
      setDraftBox({
        x: Math.min(sx, pt.x),
        y: Math.min(sy, pt.y),
        w: Math.abs(pt.x - sx),
        h: Math.abs(pt.y - sy),
      });
    }
  };

  const finishPointerAction = () => {
    if (dragMoveRef.current) {
      const d = dragMoveRef.current;
      dragMoveRef.current = null;
      if (d.kind === 'text') {
        onUpdateTextNote(d.id, {}, true);
      }
      return;
    }

    const draw = activeDrawRef.current;
    if (!draw.mode) return;
    const mode = draw.mode;
    activeDrawRef.current = { mode: null, startX: 0, startY: 0, points: [], pointerId: -1 };

    if (mode === 'pen' && draw.points.length > 0) {
      onAddStroke({
        id: `stk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        page: pageNumber,
        points: draw.points,
        color: inkColor,
        widthRatio: inkWidthRatio,
        opacity: 0.92,
        createdAt: Date.now(),
      });
      setDraftStroke(null);
    } else if (mode === 'highlight-box') {
      if (draftBox && draftBox.w > 0.01 && draftBox.h > 0.008) {
        onAddHighlight({
          id: `hl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          page: pageNumber,
          rects: [draftBox],
          color: highlightColor,
          createdAt: Date.now(),
        });
      }
      setDraftBox(null);
    }
  };

  // Capture text selection rects when highlight tool is active and user drags across text
  const handleSurfaceMouseUp = () => {
    if (activeTool !== 'highlight') return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
    const textLayer = textLayerRef.current;
    const surface = surfaceRef.current;
    if (!textLayer || !surface) return;
    const range = sel.getRangeAt(0);
    if (!textLayer.contains(range.commonAncestorContainer)) return;

    const surfaceRect = surface.getBoundingClientRect();
    if (surfaceRect.width <= 0 || surfaceRect.height <= 0) return;
    const selectedText = sel.toString().trim();
    const clientRects = Array.from(range.getClientRects()).filter(
      (r) => r.width >= 2 && r.height >= 2
    );
    if (clientRects.length === 0) return;

    const normalizedRects: PdfNormalizedRect[] = clientRects.map((r) => ({
      x: clamp01((r.left - surfaceRect.left) / surfaceRect.width),
      y: clamp01((r.top - surfaceRect.top) / surfaceRect.height),
      w: clamp01(r.width / surfaceRect.width),
      h: clamp01(r.height / surfaceRect.height),
    }));

    onAddHighlight({
      id: `hl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      page: pageNumber,
      rects: normalizedRects,
      color: highlightColor,
      textSnippet: selectedText.slice(0, 180),
      createdAt: Date.now(),
    });
    sel.removeAllRanges();
  };

  const pageHighlights = annotations.highlights.filter((h) => h.page === pageNumber);
  const pageStrokes = annotations.strokes.filter((s) => s.page === pageNumber);
  const pageTextNotes = annotations.textNotes.filter((t) => t.page === pageNumber);
  const pageStickyNotes = annotations.stickyNotes.filter((n) => n.page === pageNumber);

  const toneFilter =
    paperTone === 'sepia'
      ? 'sepia(0.28) brightness(0.97) contrast(0.98)'
      : paperTone === 'night'
        ? 'invert(0.9) hue-rotate(180deg) contrast(0.95)'
        : undefined;

  const toolCursorClass =
    activeTool === 'pen'
      ? 'cursor-crosshair'
      : activeTool === 'eraser'
        ? 'cursor-cell'
        : activeTool === 'text'
          ? 'cursor-text'
          : activeTool === 'note'
            ? 'cursor-copy'
            : activeTool === 'highlight'
              ? 'cursor-text'
              : 'cursor-auto';

  return (
    <div
      ref={(el) => {
        wrapperRef.current = el;
        registerPageEl(pageNumber, el);
      }}
      data-pdf-page={pageNumber}
      className="relative flex flex-col items-center shrink-0"
    >
      <div
        ref={surfaceRef}
        onPointerDown={handleSurfacePointerDown}
        onPointerMove={handleSurfacePointerMove}
        onPointerUp={() => {
          finishPointerAction();
          handleSurfaceMouseUp();
        }}
        onPointerCancel={finishPointerAction}
        style={{ width: `${sizePx.w}px`, height: `${sizePx.h}px` }}
        className={`relative bg-white shadow-[0_8px_28px_rgba(15,23,42,0.16)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.55)] ring-1 transition-shadow select-text overflow-hidden ${
          isCurrentSearchPage
            ? 'ring-2 ring-amber-500'
            : 'ring-slate-300/80 dark:ring-slate-700/80'
        } ${toolCursorClass}`}
      >
        <canvas
          ref={canvasRef}
          style={{ filter: toneFilter }}
          className="block h-full w-full pointer-events-none"
        />

        {/* Real PDF.js Selectable Text Layer */}
        <div
          ref={textLayerRef}
          data-pdf-text-page={pageNumber}
          className={`sepanj-pdf-text-layer ${
            activeTool === 'select' || activeTool === 'highlight'
              ? 'pointer-events-auto'
              : 'pointer-events-none'
          }`}
        />

        {/* Vector Highlights Layer (SVG/DOM blend above canvas) */}
        <div className="pointer-events-none absolute inset-0 z-10 mix-blend-multiply">
          {pageHighlights.map((h) =>
            h.rects.map((r, idx) => (
              <div
                key={`${h.id}-${idx}`}
                style={{
                  left: `${r.x * 100}%`,
                  top: `${r.y * 100}%`,
                  width: `${r.w * 100}%`,
                  height: `${r.h * 100}%`,
                  backgroundColor: h.color,
                  opacity: 0.42,
                }}
                className="absolute rounded-[2px]"
              />
            ))
          )}
          {draftBox && (
            <div
              style={{
                left: `${draftBox.x * 100}%`,
                top: `${draftBox.y * 100}%`,
                width: `${draftBox.w * 100}%`,
                height: `${draftBox.h * 100}%`,
                backgroundColor: highlightColor,
                opacity: 0.36,
              }}
              className="absolute rounded-[2px] border border-slate-500/40"
            />
          )}
        </div>

        {/* Ink / Freehand Pen Strokes SVG Overlay */}
        <svg
          viewBox="0 0 1000 1000"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full"
        >
          {pageStrokes.map((stk) => {
            const pathD = stk.points
              .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${(p.x * 1000).toFixed(1)} ${(p.y * 1000).toFixed(1)}`)
              .join(' ');
            const strokeW = Math.max(1.8, stk.widthRatio * 1000);
            if (stk.points.length === 1) {
              const p = stk.points[0];
              return (
                <circle
                  key={stk.id}
                  cx={p.x * 1000}
                  cy={p.y * 1000}
                  r={Math.max(2, strokeW / 2)}
                  fill={stk.color}
                  opacity={stk.opacity ?? 0.92}
                />
              );
            }
            return (
              <path
                key={stk.id}
                d={pathD}
                fill="none"
                stroke={stk.color}
                strokeWidth={strokeW}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={stk.opacity ?? 0.92}
              />
            );
          })}
          {draftStroke && draftStroke.length > 0 && (
            <path
              d={draftStroke
                .map(
                  (p, idx) =>
                    `${idx === 0 ? 'M' : 'L'} ${(p.x * 1000).toFixed(1)} ${(p.y * 1000).toFixed(1)}`
                )
                .join(' ')}
              fill="none"
              stroke={inkColor}
              strokeWidth={Math.max(1.8, inkWidthRatio * 1000)}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.92}
            />
          )}
        </svg>

        {/* Inline Editable RTL / LTR Text Boxes */}
        <div className="pointer-events-none absolute inset-0 z-30">
          {pageTextNotes.map((note) => {
            const isEditing = editingTextId === note.id;
            const scaledFont = Math.max(10, Math.round(note.fontSize * scale));
            return (
              <div
                key={note.id}
                data-pdf-overlay-interactive="true"
                style={{ left: `${note.x * 100}%`, top: `${note.y * 100}%` }}
                className="pointer-events-auto absolute group max-w-[78%]"
              >
                {isEditing ? (
                  <div className="rounded-lg border border-indigo-500 bg-white/95 shadow-lg p-1.5 min-w-[160px]">
                    <textarea
                      autoFocus
                      dir="auto"
                      value={note.text}
                      placeholder={tr('یادداشت خود را بنویسید...', 'Type your note...')}
                      onChange={(e) => onUpdateTextNote(note.id, { text: e.target.value }, false)}
                      onBlur={() => {
                        if (!note.text.trim()) {
                          onDeleteTextNote(note.id);
                        } else {
                          onUpdateTextNote(note.id, {}, true);
                        }
                        onSetEditingTextId(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          onSetEditingTextId(null);
                        }
                      }}
                      style={{ color: note.color, fontSize: `${scaledFont}px` }}
                      rows={2}
                      className="w-full min-w-[150px] resize bg-transparent font-semibold leading-snug focus:outline-none"
                    />
                    <div className="mt-1 flex items-center justify-between gap-2 border-t border-slate-100 pt-1 text-[10px] text-slate-400">
                      <span>{tr('خارج از کادر کلیک کنید', 'Click outside to commit')}</span>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          onDeleteTextNote(note.id);
                          onSetEditingTextId(null);
                        }}
                        className="text-rose-600 hover:underline"
                      >
                        {tr('حذف', 'Delete')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onMouseDown={(e) => {
                      if (activeTool === 'eraser') {
                        e.stopPropagation();
                        onDeleteTextNote(note.id);
                        return;
                      }
                      if (activeTool === 'select' || activeTool === 'text') {
                        e.stopPropagation();
                        dragMoveRef.current = {
                          kind: 'text',
                          id: note.id,
                          startX: e.clientX,
                          startY: e.clientY,
                          origX: note.x,
                          origY: note.y,
                        };
                      }
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      onSetEditingTextId(note.id);
                    }}
                    dir="auto"
                    style={{ color: note.color, fontSize: `${scaledFont}px` }}
                    className="relative cursor-move whitespace-pre-wrap rounded px-1 py-0.5 font-semibold leading-snug hover:bg-indigo-500/10 hover:ring-1 hover:ring-indigo-400/60"
                    title={tr('دوبار کلیک برای ویرایش · کشیدن برای جابه‌جایی', 'Double-click to edit · Drag to move')}
                  >
                    {note.text}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteTextNote(note.id);
                      }}
                      className="hidden group-hover:flex absolute -top-2 -right-2 h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-white shadow"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {/* Collapsible Sticky Comment Notes */}
          {pageStickyNotes.map((sticky, idx) => {
            const isOpen = openStickyId === sticky.id;
            return (
              <div
                key={sticky.id}
                data-pdf-overlay-interactive="true"
                style={{ left: `${sticky.x * 100}%`, top: `${sticky.y * 100}%` }}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2"
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (activeTool === 'eraser') {
                      onDeleteStickyNote(sticky.id);
                      return;
                    }
                    onSetOpenStickyId(isOpen ? null : sticky.id);
                  }}
                  title={sticky.text || tr('یادداشت چسبان', 'Sticky comment')}
                  className={`flex h-7 w-7 items-center justify-center rounded-lg border shadow-md transition-transform hover:scale-110 ${
                    isOpen
                      ? 'border-amber-600 bg-amber-400 text-slate-900 scale-110'
                      : 'border-amber-500/80 bg-amber-300 text-slate-900'
                  }`}
                >
                  <StickyNote className="h-3.5 w-3.5" />
                  <span className="sr-only">{idx + 1}</span>
                </button>

                {isOpen && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="animate-pop-in absolute top-8 left-0 z-40 w-60 rounded-xl border border-amber-300 bg-amber-50 dark:border-amber-700/70 dark:bg-[#231F16] p-2.5 shadow-2xl space-y-2"
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold text-amber-900 dark:text-amber-200">
                      <span>{tr(`حاشیه صفحه ${pageNumber}`, `Page ${pageNumber} Note`)}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onDeleteStickyNote(sticky.id)}
                          aria-label={tr('حذف حاشیه', 'Delete note')}
                          className="rounded p-0.5 text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onSetOpenStickyId(null)}
                          aria-label={tr('بستن', 'Close')}
                          className="rounded p-0.5 text-slate-500 hover:bg-amber-200/60 dark:hover:bg-slate-800"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <textarea
                      autoFocus
                      dir="auto"
                      rows={3}
                      value={sticky.text}
                      onChange={(e) => onUpdateStickyNote(sticky.id, e.target.value)}
                      placeholder={tr('توضیح یا نکته این بخش را بنویسید...', 'Write your comment on this section...')}
                      className="w-full resize-none rounded-lg border border-amber-200 dark:border-amber-800/60 bg-white dark:bg-[#161922] p-2 text-xs leading-relaxed text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-1.5 text-[10.5px] font-mono-code tabular-nums text-slate-400 dark:text-slate-500">
        {pageNumber}
      </div>
    </div>
  );
}

function PdfThumbnailTile({
  pdfDoc,
  pageNumber,
  active,
  onSelect,
}: {
  pdfDoc: PDFDocumentProxy;
  pageNumber: number;
  active: boolean;
  onSelect: () => void;
}) {
  const tileRef = useRef<HTMLButtonElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    const el = tileRef.current;
    if (!el || rendered) return;
    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        pdfDoc
          .getPage(pageNumber)
          .then(async (page) => {
            if (cancelled) return;
            const canvas = canvasRef.current;
            if (!canvas) return;
            const vp = page.getViewport({ scale: 0.24 });
            canvas.width = Math.max(40, Math.floor(vp.width));
            canvas.height = Math.max(50, Math.floor(vp.height));
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            renderTask = page.render({ canvasContext: ctx, canvas, viewport: vp });
            await renderTask.promise;
            if (!cancelled) setRendered(true);
          })
          .catch(() => {});
      },
      { rootMargin: '180px 0px' }
    );
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
      try {
        renderTask?.cancel();
      } catch {}
    };
  }, [pageNumber, pdfDoc, rendered]);

  return (
    <button
      ref={tileRef}
      type="button"
      onClick={onSelect}
      className={`group flex flex-col items-center gap-1 rounded-xl p-1.5 transition-colors ${
        active
          ? 'bg-indigo-600/12 ring-2 ring-indigo-500 dark:bg-indigo-500/20'
          : 'hover:bg-slate-200/70 dark:hover:bg-slate-800/70'
      }`}
    >
      <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700 bg-white shadow-xs">
        <canvas ref={canvasRef} className="block max-w-[116px] h-auto" />
      </div>
      <span
        className={`text-[10.5px] font-mono-code tabular-nums ${
          active ? 'font-bold text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'
        }`}
      >
        {pageNumber}
      </span>
    </button>
  );
}

export function PdfViewer({
  tabId,
  url,
  title,
  partition,
  reloadNonce = 0,
  findQuery = '',
  onQuickTranslate,
  onForceNativeView,
  onTitleDetected,
  onRequestPrintPreview,
}: PdfViewerProps) {
  const { dir, tr } = useI18n();
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const pageElementsRef = useRef<Map<number, HTMLDivElement>>(new Map());
  const visibleRatiosRef = useRef<Map<number, number>>(new Map());
  const rawBytesRef = useRef<Uint8Array | null>(null);
  const textCacheRef = useRef<Map<number, string>>(new Map());
  const toastTimerRef = useRef<number | null>(null);

  const onTitleDetectedRef = useRef(onTitleDetected);
  onTitleDetectedRef.current = onTitleDetected;
  const titleRef = useRef(title);
  titleRef.current = title;
  const trRef = useRef(tr);
  trRef.current = tr;
  const onRequestPrintPreviewRef = useRef(onRequestPrintPreview);
  onRequestPrintPreviewRef.current = onRequestPrintPreview;

  const [localRetryNonce, setLocalRetryNonce] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string>('');
  const [notPdfFallback, setNotPdfFallback] = useState(false);
  const [passwordPromptOpen, setPasswordPromptOpen] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [pdfPassword, setPdfPassword] = useState('');
  const passwordCallbackRef = useRef<((pw: string) => void) | null>(null);

  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [docFilename, setDocFilename] = useState(title || 'document.pdf');
  const [outline, setOutline] = useState<PdfOutlineNode[]>([]);
  const [basePageSizePt, setBasePageSizePt] = useState<{ w: number; h: number }>({ w: 595, h: 842 });

  const [scale, setScale] = useState(1.1);
  const [fitMode, setFitMode] = useState<'custom' | 'fit-width'>('fit-width');
  const [twoPageSpread, setTwoPageSpread] = useState(false);
  const [paperTone, setPaperTone] = useState<PaperTone>('original');

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('thumbnails');

  const [activeTool, setActiveTool] = useState<PdfAnnotationTool>('select');
  const [highlightColor, setHighlightColor] = useState<string>(PDF_HIGHLIGHT_COLORS[0].hex);
  const [inkColor, setInkColor] = useState<string>(PDF_INK_COLORS[0].hex);
  const [inkWidthRatio, setInkWidthRatio] = useState<number>(0.0038);
  const [textColor, setTextColor] = useState<string>('#1E293B');
  const [textFontSize, setTextFontSize] = useState<number>(14);

  // Keep draftKey pinned strictly to the document URL so title detection never resets annotation history
  const draftKey = useMemo(
    () => getPdfDraftStorageKey(url, url ? '' : titleRef.current),
    [url]
  );
  const [historyState, setHistoryState] = useState<PdfAnnotationHistoryState>(() =>
    createAnnotationHistoryState(loadPdfAnnotationsDraft(draftKey))
  );
  const annotations = historyState.present;

  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [openStickyId, setOpenStickyId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  // Local PDF search bar + selection quick actions
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [searchMatches, setSearchMatches] = useState<PdfSearchMatch[]>([]);
  const [searchIdx, setSearchIdx] = useState(0);
  const [selectionPopup, setSelectionPopup] = useState<{
    text: string;
    page: number;
    rects: PdfNormalizedRect[];
    x: number;
    y: number;
  } | null>(null);

  const notify = useCallback((msg: string) => {
    setStatusToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setStatusToast((cur) => (cur === msg ? null : cur));
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Reload annotation draft when switching tabs/URLs
  useEffect(() => {
    setHistoryState(createAnnotationHistoryState(loadPdfAnnotationsDraft(draftKey)));
    setEditingTextId(null);
    setOpenStickyId(null);
  }, [draftKey]);

  // Persist annotation draft in localStorage automatically
  useEffect(() => {
    savePdfAnnotationsDraft(draftKey, annotations);
  }, [annotations, draftKey]);

  const commitAnnotations = useCallback((updater: (prev: PdfDocumentAnnotations) => PdfDocumentAnnotations) => {
    setHistoryState((prev) => pushAnnotationHistory(prev, updater(prev.present)));
  }, []);

  const replacePresentWithoutPush = useCallback(
    (updater: (prev: PdfDocumentAnnotations) => PdfDocumentAnnotations) => {
      setHistoryState((prev) => ({
        ...prev,
        present: updater(prev.present),
      }));
    },
    []
  );

  // Load PDF bytes (local file://, blob:, data:, or remote URL) & initialize pdfjs-dist
  // Strictly keyed to document identity (url, partition, reloadNonce, localRetryNonce, tabId)
  // so tab title updates or parent callback re-creations NEVER trigger an infinite reload loop.
  useEffect(() => {
    let active = true;
    let activeDoc: PDFDocumentProxy | null = null;
    let currentLoadingTask: ReturnType<typeof getDocument> | null = null;
    const t = (fa: string, en: string) => trRef.current(fa, en);

    textCacheRef.current.clear();
    visibleRatiosRef.current.clear();
    rawBytesRef.current = null;
    passwordCallbackRef.current = null;
    setPdfDoc(null);
    setNumPages(0);
    setLoading(true);
    setLoadError('');
    setNotPdfFallback(false);
    setPasswordPromptOpen(false);
    setPasswordError('');
    setPdfPassword('');
    setOutline([]);
    setCurrentPage(1);
    setPageInput('1');

    const load = async () => {
      try {
        const bridge = (window as unknown as { sepanjAPI?: PdfBridgeSubset }).sepanjAPI;
        let bytes: Uint8Array | null = null;
        let detectedName = titleRef.current || 'document.pdf';

        if (url.startsWith('file://')) {
          if (!bridge?.readPdfFile) {
            throw new Error(t('باز کردن مستقیم فایل دیسک نیازمند نسخه دسکتاپ است.', 'Direct disk access requires Desktop mode.'));
          }
          const res = await bridge.readPdfFile(url);
          if (!active) return;
          if (!res?.ok || !res.bytes) {
            if (res?.notPdf) {
              setNotPdfFallback(true);
            }
            throw new Error(res?.error || t('امکان خواندن فایل PDF وجود نداشت.', 'Failed to read PDF file.'));
          }
          bytes = toUint8Array(res.bytes);
          if (res.filename) detectedName = res.filename;
        } else if (url.startsWith('blob:') || url.startsWith('data:')) {
          const resp = await fetch(url);
          if (!active) return;
          const buf = await resp.arrayBuffer();
          bytes = new Uint8Array(buf);
        } else if (url.startsWith('http://') || url.startsWith('https://')) {
          if (bridge?.isElectron && bridge.fetchPdfUrl) {
            const res = await bridge.fetchPdfUrl(url, partition);
            if (!active) return;
            if (!res?.ok || !res.bytes) {
              if (res?.notPdf) {
                setNotPdfFallback(true);
              }
              throw new Error(res?.error || t('دریافت فایل PDF از این آدرس ناموفق بود.', 'Failed to fetch PDF from URL.'));
            }
            bytes = toUint8Array(res.bytes);
            if (res.filename) detectedName = res.filename;
          } else {
            const proxyUrl = `/api/proxy?url=${encodeURIComponent(url)}`;
            const resp = await fetch(proxyUrl);
            if (!active) return;
            if (!resp.ok) {
              throw new Error(`HTTP ${resp.status}`);
            }
            const ctype = (resp.headers.get('content-type') || '').toLowerCase();
            const buf = await resp.arrayBuffer();
            if (!active) return;
            const arr = new Uint8Array(buf);
            const sig = String.fromCharCode(...arr.subarray(0, 8));
            if (!sig.includes('%PDF-') && !ctype.includes('application/pdf')) {
              setNotPdfFallback(true);
              throw new Error(
                t('این لینک خروجی مستقیم PDF نیست و یک صفحه وب ارسال کرده است.', 'This link returned HTML instead of raw PDF bytes.')
              );
            }
            bytes = arr;
          }
        }

        if (!bytes || !active) return;
        rawBytesRef.current = new Uint8Array(bytes);

        const loadingTask = getDocument({ data: bytes.slice() });
        currentLoadingTask = loadingTask;
        loadingTask.onPassword = (callback: (pw: string) => void, reason: number) => {
          if (!active) return;
          passwordCallbackRef.current = callback;
          setPasswordError(
            reason === 2
              ? t('رمز عبور اشتباه است، دوباره تلاش کنید.', 'Incorrect password, please try again.')
              : ''
          );
          setPasswordPromptOpen(true);
        };

        const loadedDoc = await loadingTask.promise;
        if (!active) {
          await loadedDoc.cleanup().catch(() => {});
          await loadingTask.destroy().catch(() => {});
          return;
        }
        activeDoc = loadedDoc;
        setPdfDoc(loadedDoc);
        setNumPages(loadedDoc.numPages);
        setDocFilename(detectedName);
        if (detectedName && detectedName !== titleRef.current) {
          onTitleDetectedRef.current?.(tabId, detectedName);
        }
        setPasswordPromptOpen(false);
        setLoading(false);

        // Extract outline / Table of Contents safely
        loadedDoc
          .getOutline()
          .then(async (rawOutline) => {
            if (!active || !rawOutline || rawOutline.length === 0) return;
            const resolveOutlineNodes = async (nodes: typeof rawOutline): Promise<PdfOutlineNode[]> => {
              const out: PdfOutlineNode[] = [];
              for (const item of nodes) {
                let pageNumber: number | null = null;
                try {
                  const dest =
                    typeof item.dest === 'string'
                      ? await loadedDoc.getDestination(item.dest)
                      : item.dest;
                  if (Array.isArray(dest) && dest[0]) {
                    const pageIndex = await loadedDoc.getPageIndex(dest[0]);
                    pageNumber = pageIndex + 1;
                  }
                } catch {}
                const children =
                  Array.isArray(item.items) && item.items.length > 0
                    ? await resolveOutlineNodes(item.items)
                    : [];
                out.push({ title: item.title || t('بخش بدون عنوان', 'Untitled'), pageNumber, items: children });
              }
              return out;
            };
            const resolved = await resolveOutlineNodes(rawOutline);
            if (active) setOutline(resolved);
          })
          .catch(() => {});
      } catch (err) {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : t('خطا در بارگذاری PDF', 'Failed to load PDF'));
        setLoading(false);
      }
    };

    void load();

    return () => {
      active = false;
      passwordCallbackRef.current = null;
      const taskToDestroy = currentLoadingTask;
      const docToDestroy = activeDoc;
      if (docToDestroy) {
        void docToDestroy.cleanup().catch(() => {});
      }
      if (taskToDestroy) {
        void taskToDestroy.destroy().catch(() => {});
      }
    };
  }, [localRetryNonce, partition, reloadNonce, tabId, url]);

  const handlePageDimensions = useCallback((w: number, h: number) => {
    setBasePageSizePt((cur) => (cur.w === w && cur.h === h ? cur : { w, h }));
  }, []);

  // Fit-width auto-scale responsive to container width
  const recomputeFitWidth = useCallback(() => {
    const scroller = scrollContainerRef.current;
    if (!scroller || fitMode !== 'fit-width') return;
    const availW = scroller.clientWidth - 56;
    if (availW <= 100) return;
    const divisor = twoPageSpread ? 2 : 1;
    const perPageW = Math.max(240, (availW - (twoPageSpread ? 24 : 0)) / divisor);
    const next = Math.max(0.55, Math.min(2.2, Number((perPageW / basePageSizePt.w).toFixed(2))));
    setScale((cur) => (Math.abs(cur - next) < 0.01 ? cur : next));
  }, [basePageSizePt.w, fitMode, twoPageSpread]);

  useEffect(() => {
    if (fitMode !== 'fit-width') return;
    recomputeFitWidth();
    const el = scrollContainerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(recomputeFitWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fitMode, recomputeFitWidth]);

  const registerPageEl = useCallback((pageNum: number, el: HTMLDivElement | null) => {
    if (el) pageElementsRef.current.set(pageNum, el);
    else pageElementsRef.current.delete(pageNum);
  }, []);

  const scrollToPage = useCallback(
    (targetPage: number) => {
      const clamped = Math.max(1, Math.min(numPages || 1, targetPage));
      const el = pageElementsRef.current.get(clamped);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setCurrentPage(clamped);
        setPageInput(String(clamped));
      }
    },
    [numPages]
  );

  const handlePageVisible = useCallback((pageNum: number, ratio: number) => {
    visibleRatiosRef.current.set(pageNum, ratio);
    let bestPage = pageNum;
    let bestRatio = -1;
    for (const [p, r] of visibleRatiosRef.current.entries()) {
      if (r > bestRatio) {
        bestRatio = r;
        bestPage = p;
      }
    }
    if (bestRatio > 0.12) {
      setCurrentPage(bestPage);
      setPageInput(String(bestPage));
    }
  }, []);

  // Floating Quick Selection Action Bar when Select Cursor is active
  useEffect(() => {
    if (activeTool !== 'select') {
      setSelectionPopup(null);
      return;
    }
    const onSelectionDone = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        setSelectionPopup(null);
        return;
      }
      const txt = sel.toString().trim();
      if (!txt) {
        setSelectionPopup(null);
        return;
      }
      const range = sel.getRangeAt(0);
      const containerEl =
        range.commonAncestorContainer.nodeType === 1
          ? (range.commonAncestorContainer as HTMLElement)
          : range.commonAncestorContainer.parentElement;
      const textLayer = containerEl?.closest('.sepanj-pdf-text-layer') as HTMLElement | null;
      if (!textLayer) {
        setSelectionPopup(null);
        return;
      }
      const pageNum = Number(textLayer.getAttribute('data-pdf-text-page') || '0');
      const layerRect = textLayer.getBoundingClientRect();
      const rangeRect = range.getBoundingClientRect();
      const clientRects = Array.from(range.getClientRects()).filter(
        (r) => r.width >= 2 && r.height >= 2
      );
      if (!pageNum || clientRects.length === 0 || layerRect.width <= 0 || layerRect.height <= 0) {
        setSelectionPopup(null);
        return;
      }
      const rects: PdfNormalizedRect[] = clientRects.map((r) => ({
        x: clamp01((r.left - layerRect.left) / layerRect.width),
        y: clamp01((r.top - layerRect.top) / layerRect.height),
        w: clamp01(r.width / layerRect.width),
        h: clamp01(r.height / layerRect.height),
      }));
      setSelectionPopup({
        text: txt,
        page: pageNum,
        rects,
        x: rangeRect.left + rangeRect.width / 2,
        y: Math.max(88, rangeRect.top - 10),
      });
    };

    document.addEventListener('mouseup', onSelectionDone);
    return () => document.removeEventListener('mouseup', onSelectionDone);
  }, [activeTool]);

  // Search across all PDF pages (supports both internal Ctrl+F bar and parent findQuery)
  const effectiveSearchTerm = (searchInput || findQuery).trim();
  useEffect(() => {
    if (!pdfDoc || !effectiveSearchTerm) {
      setSearchMatches([]);
      setSearchIdx(0);
      return;
    }
    let cancelled = false;
    const runSearch = async () => {
      const q = effectiveSearchTerm.toLowerCase();
      const matches: PdfSearchMatch[] = [];
      for (let p = 1; p <= pdfDoc.numPages; p += 1) {
        if (cancelled) return;
        let fullText = textCacheRef.current.get(p);
        if (typeof fullText !== 'string') {
          try {
            const page = await pdfDoc.getPage(p);
            const tc = await page.getTextContent();
            fullText = tc.items
              .map((it) => ('str' in it ? it.str : ''))
              .join(' ')
              .replace(/\s+/g, ' ');
            textCacheRef.current.set(p, fullText);
          } catch {
            fullText = '';
          }
        }
        const hitIdx = fullText.toLowerCase().indexOf(q);
        if (hitIdx >= 0) {
          const start = Math.max(0, hitIdx - 28);
          const end = Math.min(fullText.length, hitIdx + q.length + 38);
          matches.push({ page: p, snippet: fullText.slice(start, end) });
        }
      }
      if (!cancelled) {
        setSearchMatches(matches);
        setSearchIdx(0);
        if (matches[0]) {
          scrollToPage(matches[0].page);
        }
      }
    };
    const timer = window.setTimeout(runSearch, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [effectiveSearchTerm, pdfDoc, scrollToPage]);

  const handleSavePdf = useCallback(
    async (forceSaveAs = false) => {
      if (!rawBytesRef.current || saving) return;
      setSaving(true);
      try {
        const finalBytes = hasAnyPdfAnnotations(annotations)
          ? await exportAnnotatedPdfBytes(rawBytesRef.current, annotations)
          : rawBytesRef.current;

        const bridge = (window as unknown as { sepanjAPI?: PdfBridgeSubset }).sepanjAPI;
        const canDirectOverwrite = url.startsWith('file://') && bridge?.savePdfFile && !forceSaveAs;

        if (canDirectOverwrite) {
          const res = await bridge!.savePdfFile!(url, finalBytes);
          if (res?.ok) {
            rawBytesRef.current = finalBytes;
            notify(tr('تغییرات مستقیماً روی فایل PDF ذخیره شد.', 'Annotations saved directly to PDF file.'));
            return;
          }
          notify(res?.error || tr('ذخیره روی فایل ناموفق بود.', 'Failed to write PDF file.'));
          return;
        }

        if (bridge?.isElectron && bridge.savePdfAs) {
          const suggested = docFilename.replace(/\.pdf$/i, '') + (hasAnyPdfAnnotations(annotations) ? '-annotated.pdf' : '.pdf');
          const res = await bridge.savePdfAs(suggested, finalBytes);
          if (res?.ok) {
            notify(tr('فایل PDF جدید با موفقیت ذخیره شد.', 'Annotated PDF saved successfully.'));
          } else if (!res?.canceled && res?.error) {
            notify(res.error);
          }
          return;
        }

        // Web preview download fallback
        const blob = new Blob([new Uint8Array(finalBytes)], { type: 'application/pdf' });
        const dlUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = dlUrl;
        link.download =
          docFilename.replace(/\.pdf$/i, '') +
          (hasAnyPdfAnnotations(annotations) ? '-annotated.pdf' : '.pdf');
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(dlUrl), 4000);
        notify(tr('فایل PDF حاشیه‌نویسی‌شده دانلود شد.', 'Annotated PDF downloaded.'));
      } catch (err) {
        notify(err instanceof Error ? err.message : tr('خطا در ذخیره PDF', 'Failed to export PDF'));
      } finally {
        setSaving(false);
      }
    },
    [annotations, docFilename, notify, saving, tr, url]
  );

  const handlePrintPdf = useCallback(async () => {
    if (!rawBytesRef.current || numPages <= 0) {
      notify(tr('ابتدا صبر کنید تا فایل PDF کامل بارگذاری شود.', 'Please wait for the PDF to finish loading.'));
      return;
    }
    if (onRequestPrintPreviewRef.current) {
      onRequestPrintPreviewRef.current({
        kind: 'pdf',
        title: docFilename,
        url,
        currentPage,
        numPages,
        rawBytes: rawBytesRef.current,
        annotations,
      });
      return;
    }
    try {
      const bytes = hasAnyPdfAnnotations(annotations)
        ? await exportAnnotatedPdfBytes(rawBytesRef.current, annotations)
        : rawBytesRef.current;
      const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
      const printUrl = URL.createObjectURL(blob);
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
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
    } catch {
      notify(tr('خطا در آماده‌سازی چاپ PDF.', 'Failed to prepare PDF print preview.'));
    }
  }, [annotations, currentPage, docFilename, notify, numPages, tr, url]);

  // Scoped shortcuts: Ctrl+Z / Ctrl+Y / Ctrl+S / Ctrl+F / Ctrl+P
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing) return;
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const k = e.key.toLowerCase();
      if (k === 'p' && !e.shiftKey && !e.altKey) {
        if (e.repeat) return;
        e.preventDefault();
        e.stopPropagation();
        void handlePrintPdf();
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      if (k === 'z' && !e.shiftKey) {
        e.preventDefault();
        setHistoryState((h) => undoAnnotationHistory(h));
      } else if ((k === 'y' && !e.shiftKey) || (k === 'z' && e.shiftKey)) {
        e.preventDefault();
        setHistoryState((h) => redoAnnotationHistory(h));
      } else if (k === 's' && !e.shiftKey && !e.altKey) {
        if (e.repeat) return;
        e.preventDefault();
        void handleSavePdf(false);
      } else if (k === 'f' && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        e.stopPropagation();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [handlePrintPdf, handleSavePdf]);

  // Erase hit tester (checks highlights, strokes, text notes, sticky notes on page)
  const handleEraseHit = useCallback(
    (pageNum: number, nx: number, ny: number) => {
      const hitHighlight = annotations.highlights.find(
        (h) =>
          h.page === pageNum &&
          h.rects.some((r) => nx >= r.x && nx <= r.x + r.w && ny >= r.y && ny <= r.y + r.h)
      );
      if (hitHighlight) {
        commitAnnotations((p) => ({
          ...p,
          highlights: p.highlights.filter((h) => h.id !== hitHighlight.id),
        }));
        return;
      }

      const hitStroke = annotations.strokes.find(
        (s) =>
          s.page === pageNum &&
          s.points.some((pt) => Math.hypot(pt.x - nx, pt.y - ny) <= 0.022)
      );
      if (hitStroke) {
        commitAnnotations((p) => ({
          ...p,
          strokes: p.strokes.filter((s) => s.id !== hitStroke.id),
        }));
        return;
      }

      const hitSticky = annotations.stickyNotes.find(
        (n) => n.page === pageNum && Math.hypot(n.x - nx, n.y - ny) <= 0.032
      );
      if (hitSticky) {
        commitAnnotations((p) => ({
          ...p,
          stickyNotes: p.stickyNotes.filter((n) => n.id !== hitSticky.id),
        }));
      }
    },
    [annotations.highlights, annotations.stickyNotes, annotations.strokes, commitAnnotations]
  );

  const totalAnnotationsCount =
    annotations.highlights.length +
    annotations.strokes.length +
    annotations.textNotes.filter((t) => t.text.trim()).length +
    annotations.stickyNotes.length;

  const currentRotation = annotations.rotations?.[currentPage] || 0;

  if (passwordPromptOpen) {
    return (
      <div
        dir={dir}
        className="flex h-full w-full items-center justify-center bg-[#EEF1F5] dark:bg-[#101319] p-6"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            passwordCallbackRef.current?.(pdfPassword);
          }}
          className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#181B22] p-6 shadow-xl space-y-4 text-center"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
            <Lock className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {tr('این فایل PDF دارای رمز عبور است', 'Password-Protected PDF')}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{docFilename}</p>
          </div>
          <input
            type="password"
            autoFocus
            value={pdfPassword}
            onChange={(e) => setPdfPassword(e.target.value)}
            placeholder={tr('رمز عبور فایل را وارد کنید...', 'Enter PDF password...')}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#111318] px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {passwordError && <p className="text-[11px] text-rose-600">{passwordError}</p>}
          <button
            type="submit"
            className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 py-2 text-xs font-semibold text-white transition-colors"
          >
            {tr('باز کردن سند', 'Unlock Document')}
          </button>
        </form>
      </div>
    );
  }

  if (loadError) {
    return (
      <div
        dir={dir}
        className="flex h-full w-full items-center justify-center bg-[#EEF1F5] dark:bg-[#101319] p-6 text-center"
      >
        <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#181B22] p-6 shadow-md space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400">
            <FileText className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {notPdfFallback
                ? tr('این آدرس یک سند PDF مستقیم نیست', 'This URL is not a direct PDF')
                : tr('خطا در باز کردن PDF', 'Unable to open PDF')}
            </h3>
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">{loadError}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setLocalRetryNonce((n) => n + 1)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#111318] hover:bg-slate-100 dark:hover:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{tr('تلاش مجدد', 'Retry')}</span>
            </button>
            {onForceNativeView && (
              <button
                type="button"
                onClick={() => onForceNativeView(tabId)}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-semibold text-white"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>{tr('باز کردن در نمای وب کرومیوم', 'Open in Web / Chromium View')}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const pageNumbers = Array.from({ length: numPages }, (_, i) => i + 1);

  return (
    <div
      dir={dir}
      className="relative flex h-full w-full flex-col overflow-hidden bg-[#E5E7EB] dark:bg-[#0D1017] text-slate-900 dark:text-slate-100"
    >
      {/* Microsoft Edge-Grade Studio Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/90 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#151821] px-2.5 py-1.5 shrink-0 z-30">
        {/* Left Section: Sidebar + Page Navigator + Zoom */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            title={tr('پنل صفحات، فهرست و یادداشت‌ها', 'Thumbnails, outline & notes')}
            className={`flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-medium whitespace-nowrap ${
              sidebarOpen
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
            }`}
          >
            <PanelLeft className="h-3.5 w-3.5" />
            {totalAnnotationsCount > 0 && (
              <span className="font-mono-code tabular-nums text-[10.5px]">
                {totalAnnotationsCount}
              </span>
            )}
          </button>

          <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />

          {/* Page Navigator */}
          <div dir="ltr" className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => scrollToPage(currentPage - 1)}
              disabled={currentPage <= 1}
              aria-label={tr('صفحه قبل', 'Previous page')}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-35"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = Number.parseInt(pageInput, 10);
                if (Number.isFinite(parsed)) scrollToPage(parsed);
              }}
              className="flex items-center gap-1 text-xs font-mono-code tabular-nums"
            >
              <input
                type="text"
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                onBlur={() => setPageInput(String(currentPage))}
                aria-label={tr('شماره صفحه', 'Page number')}
                className="h-6 w-10 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10131A] text-center text-[11px] font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              <span className="text-[11px] text-slate-400">/ {numPages || '—'}</span>
            </form>
            <button
              type="button"
              onClick={() => scrollToPage(currentPage + 1)}
              disabled={currentPage >= numPages}
              aria-label={tr('صفحه بعد', 'Next page')}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-35"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />

          {/* Zoom + Fit Width + Rotate + Two-Page + Paper Tone */}
          <div
            dir="ltr"
            className="flex items-center h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10131A] overflow-hidden"
          >
            <button
              type="button"
              onClick={() => {
                setFitMode('custom');
                setScale((s) => Math.max(0.5, Number((s - 0.15).toFixed(2))));
              }}
              aria-label={tr('کوچک‌نمایی', 'Zoom out')}
              className="flex h-full px-1.5 items-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="px-1.5 text-[11px] font-mono-code tabular-nums text-slate-700 dark:text-slate-200">
              {Math.round(scale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => {
                setFitMode('custom');
                setScale((s) => Math.min(3.0, Number((s + 0.15).toFixed(2))));
              }}
              aria-label={tr('بزرگ‌نمایی', 'Zoom in')}
              className="flex h-full px-1.5 items-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setFitMode((m) => (m === 'fit-width' ? 'custom' : 'fit-width'))}
            title={tr('تطبیق با عرض صفحه', 'Fit to width')}
            className={`flex h-7 w-7 items-center justify-center rounded-lg ${
              fitMode === 'fit-width'
                ? 'bg-indigo-600/15 text-indigo-600 dark:text-indigo-400'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
            }`}
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() =>
              commitAnnotations((p) => ({
                ...p,
                rotations: {
                  ...p.rotations,
                  [currentPage]: ((p.rotations?.[currentPage] || 0) + 90) % 360,
                },
              }))
            }
            title={tr(`چرخش ۹۰ درجه صفحه فعلی (${currentRotation}°)`, `Rotate page 90° (${currentRotation}°)`)}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setTwoPageSpread((v) => !v)}
            title={tr('نمای دوصفحه‌ای کتابی', 'Two-page spread')}
            className={`flex h-7 w-7 items-center justify-center rounded-lg ${
              twoPageSpread
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() =>
              setPaperTone((t) => (t === 'original' ? 'sepia' : t === 'sepia' ? 'night' : 'original'))
            }
            title={tr('تغییر رنگ کاغذ (عادی / کرم مطالعه / شب)', 'Cycle paper tone (Original / Sepia / Night)')}
            className={`flex h-7 w-7 items-center justify-center rounded-lg ${
              paperTone !== 'original'
                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
            }`}
          >
            {paperTone === 'night' ? (
              <Moon className="h-3.5 w-3.5" />
            ) : paperTone === 'sepia' ? (
              <BookOpen className="h-3.5 w-3.5" />
            ) : (
              <Sun className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* Center Section: Microsoft Edge-Inspired Annotation Tools */}
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10131A] p-0.5 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTool('select')}
            title={tr('انتخاب و کپی متن', 'Select text')}
            className={`flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-medium whitespace-nowrap ${
              activeTool === 'select'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <MousePointer2 className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">{tr('انتخاب', 'Select')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTool('highlight')}
            title={tr('هایلایت متن یا محدوده', 'Highlight text or area')}
            className={`flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-medium whitespace-nowrap ${
              activeTool === 'highlight'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Highlighter className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">{tr('هایلایت', 'Highlight')}</span>
            <span
              className="h-2.5 w-2.5 rounded-full border border-black/20"
              style={{ backgroundColor: highlightColor }}
            />
          </button>

          <button
            type="button"
            onClick={() => setActiveTool('pen')}
            title={tr('قلم طراحی و خط‌کشی آزاد', 'Freehand draw pen')}
            className={`flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-medium whitespace-nowrap ${
              activeTool === 'pen'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <PenTool className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">{tr('قلم', 'Draw')}</span>
            <span
              className="h-2.5 w-2.5 rounded-full border border-black/20"
              style={{ backgroundColor: inkColor }}
            />
          </button>

          <button
            type="button"
            onClick={() => setActiveTool('text')}
            title={tr('افزودن متن فارسی یا انگلیسی روی صفحه', 'Add text note (RTL/LTR)')}
            className={`flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-medium whitespace-nowrap ${
              activeTool === 'text'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Type className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">{tr('متن', 'Text')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTool('note')}
            title={tr('افزودن حاشیه / یادداشت چسبان', 'Add sticky comment note')}
            className={`flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-medium whitespace-nowrap ${
              activeTool === 'note'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">{tr('حاشیه', 'Comment')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTool('eraser')}
            title={tr('پاک‌کن هایلایت، خط و یادداشت‌ها', 'Eraser')}
            className={`flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-medium whitespace-nowrap ${
              activeTool === 'eraser'
                ? 'bg-rose-600 text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Eraser className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">{tr('پاک‌کن', 'Erase')}</span>
          </button>
        </div>

        {/* Right Section: Undo/Redo + Search + Save + Save As + Print */}
        <div className="flex items-center gap-1 flex-wrap">
          <button
            type="button"
            disabled={historyState.past.length === 0}
            onClick={() => setHistoryState((h) => undoAnnotationHistory(h))}
            title={tr('بازگشت (Ctrl+Z)', 'Undo (Ctrl+Z)')}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-35"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={historyState.future.length === 0}
            onClick={() => setHistoryState((h) => redoAnnotationHistory(h))}
            title={tr('تکرار (Ctrl+Y)', 'Redo (Ctrl+Y)')}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-35"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            title={tr('جستجو در متن PDF (Ctrl+F)', 'Find in PDF (Ctrl+F)')}
            className={`flex h-7 w-7 items-center justify-center rounded-lg ${
              searchOpen
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
            }`}
          >
            <Search className="h-3.5 w-3.5" />
          </button>

          {url.startsWith('file://') && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSavePdf(false)}
              title={tr('ذخیره مستقیم روی همین فایل PDF (Ctrl+S)', 'Save changes back to PDF (Ctrl+S)')}
              className="flex h-7 items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-2.5 text-[11px] font-semibold text-white whitespace-nowrap disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{tr('ذخیره', 'Save')}</span>
            </button>
          )}

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSavePdf(true)}
            title={tr('ذخیره نسخه جدید PDF همراه با یادداشت‌ها', 'Save As / Download annotated PDF')}
            className="flex h-7 items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10131A] px-2 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden md:inline">{tr('ذخیره با نام', 'Save As')}</span>
          </button>

          <button
            type="button"
            onClick={() => void handlePrintPdf()}
            title={tr('چاپ سند PDF', 'Print PDF')}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
          >
            <Printer className="h-3.5 w-3.5" />
          </button>

          {onForceNativeView && (
            <button
              type="button"
              onClick={() => onForceNativeView(tabId)}
              title={tr('باز کردن با نمایشگر استاندارد کرومیوم', 'Switch to Chromium Native View')}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Contextual Secondary Sub-Toolbar for Active Annotation Tool (Colors, Thickness, Font Size) */}
      {(activeTool === 'highlight' || activeTool === 'pen' || activeTool === 'text') && (
        <div className="flex flex-wrap items-center justify-center gap-3 border-b border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-[#181B23]/95 px-3 py-1 text-[11px] shrink-0 z-20">
          {activeTool === 'highlight' && (
            <>
              <span className="font-medium text-slate-500 dark:text-slate-400">
                {tr('رنگ هایلایت (روی متن بکشید یا کادر رسم کنید):', 'Highlight color (drag across text or draw a box):')}
              </span>
              <div className="flex items-center gap-1.5">
                {PDF_HIGHLIGHT_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setHighlightColor(c.hex)}
                    title={tr(c.labelFa, c.labelEn)}
                    style={{ backgroundColor: c.hex }}
                    className={`h-4.5 w-4.5 rounded-full border transition-transform ${
                      highlightColor === c.hex
                        ? 'scale-115 border-slate-900 dark:border-white ring-2 ring-indigo-500/40'
                        : 'border-slate-400/50 hover:scale-110'
                    }`}
                  />
                ))}
              </div>
            </>
          )}

          {activeTool === 'pen' && (
            <>
              <span className="font-medium text-slate-500 dark:text-slate-400">
                {tr('رنگ قلم:', 'Ink color:')}
              </span>
              <div className="flex items-center gap-1.5">
                {PDF_INK_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setInkColor(c.hex)}
                    title={tr(c.labelFa, c.labelEn)}
                    style={{ backgroundColor: c.hex }}
                    className={`h-4.5 w-4.5 rounded-full border transition-transform ${
                      inkColor === c.hex
                        ? 'scale-115 border-slate-900 dark:border-white ring-2 ring-indigo-500/40'
                        : 'border-white/60 hover:scale-110'
                    }`}
                  />
                ))}
              </div>
              <div className="h-3.5 w-px bg-slate-200 dark:bg-slate-700" />
              <span className="font-medium text-slate-500 dark:text-slate-400">
                {tr('ضخامت:', 'Thickness:')}
              </span>
              {[
                { label: 'S', val: 0.0022 },
                { label: 'M', val: 0.0038 },
                { label: 'L', val: 0.0065 },
                { label: 'XL', val: 0.011 },
              ].map((sz) => (
                <button
                  key={sz.label}
                  type="button"
                  onClick={() => setInkWidthRatio(sz.val)}
                  className={`rounded-md px-2 py-0.5 text-[10.5px] font-mono-code font-semibold ${
                    inkWidthRatio === sz.val
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {sz.label}
                </button>
              ))}
            </>
          )}

          {activeTool === 'text' && (
            <>
              <span className="font-medium text-slate-500 dark:text-slate-400">
                {tr('برای درج متن، هر جای صفحه کلیک کنید — رنگ و اندازه:', 'Click anywhere to insert text — color & size:')}
              </span>
              <div className="flex items-center gap-1.5">
                {['#1E293B', '#2563EB', '#DC2626', '#059669', '#7C3AED'].map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setTextColor(hex)}
                    style={{ backgroundColor: hex }}
                    className={`h-4 w-4 rounded-full border ${
                      textColor === hex
                        ? 'scale-115 border-slate-900 dark:border-white ring-2 ring-indigo-500/40'
                        : 'border-slate-400/50'
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1">
                {[12, 14, 18, 24].map((fs) => (
                  <button
                    key={fs}
                    type="button"
                    onClick={() => setTextFontSize(fs)}
                    className={`rounded-md px-1.5 py-0.5 text-[10.5px] font-mono-code tabular-nums ${
                      textFontSize === fs
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {fs}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* In-PDF Search Bar */}
      {searchOpen && (
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#181C26] px-3 py-1.5 text-xs shrink-0 z-20">
          <div className="flex items-center gap-2 min-w-0 flex-1 max-w-md">
            <Search className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <input
              type="text"
              autoFocus
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={tr('جستجو در صفحات این PDF...', 'Search across PDF pages...')}
              className="min-w-0 flex-1 bg-transparent text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
            />
            {effectiveSearchTerm && (
              <span className="font-mono-code tabular-nums text-[11px] text-slate-500 shrink-0">
                {searchMatches.length > 0
                  ? `${searchIdx + 1} / ${searchMatches.length}`
                  : tr('یافت نشد', '0 / 0')}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={searchMatches.length === 0}
              onClick={() => {
                const next = (searchIdx - 1 + searchMatches.length) % searchMatches.length;
                setSearchIdx(next);
                scrollToPage(searchMatches[next].page);
              }}
              className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
            >
              <ChevronUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={searchMatches.length === 0}
              onClick={() => {
                const next = (searchIdx + 1) % searchMatches.length;
                setSearchIdx(next);
                scrollToPage(searchMatches[next].page);
              }}
              className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setSearchOpen(false);
                setSearchInput('');
              }}
              className="rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Status / Save Toast */}
      {statusToast && (
        <div className="animate-pop-in absolute bottom-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 rounded-xl bg-slate-900/95 dark:bg-white/95 text-white dark:text-slate-900 px-3.5 py-2 text-xs font-medium shadow-xl">
          <Check className="h-3.5 w-3.5 text-emerald-400 dark:text-emerald-600" />
          <span>{statusToast}</span>
        </div>
      )}

      {/* Floating Selection Quick Actions (Highlight, Copy, Translate) */}
      {selectionPopup && (
        <div
          style={{
            left: `${Math.max(120, Math.min(window.innerWidth - 140, selectionPopup.x))}px`,
            top: `${selectionPopup.y}px`,
          }}
          className="animate-pop-in fixed -translate-x-1/2 -translate-y-full z-50 flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] p-1 shadow-2xl"
        >
          {PDF_HIGHLIGHT_COLORS.slice(0, 3).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                commitAnnotations((p) => ({
                  ...p,
                  highlights: [
                    ...p.highlights,
                    {
                      id: `hl-${Date.now()}`,
                      page: selectionPopup.page,
                      rects: selectionPopup.rects,
                      color: c.hex,
                      text: selectionPopup.text.slice(0, 180),
                      createdAt: Date.now(),
                    },
                  ],
                }));
                window.getSelection()?.removeAllRanges();
                setSelectionPopup(null);
              }}
              title={tr(`هایلایت ${c.labelFa}`, `Highlight ${c.labelEn}`)}
              style={{ backgroundColor: c.hex }}
              className="h-5 w-5 rounded-full border border-black/20 hover:scale-110"
            />
          ))}
          <div className="mx-0.5 h-4 w-px bg-slate-200 dark:bg-slate-700" />
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(selectionPopup.text).catch(() => {});
              setSelectionPopup(null);
              notify(tr('متن کپی شد.', 'Copied to clipboard.'));
            }}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Copy className="h-3 w-3" />
            <span>{tr('کپی', 'Copy')}</span>
          </button>
          {onQuickTranslate && (
            <button
              type="button"
              onClick={() => {
                onQuickTranslate(selectionPopup.text);
                setSelectionPopup(null);
              }}
              className="flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-2 py-1 text-[11px] font-semibold text-white"
            >
              <Languages className="h-3 w-3" />
              <span>{tr('ترجمه', 'Translate')}</span>
            </button>
          )}
        </div>
      )}

      {/* Main Split: Collapsible Left Navigator Drawer + Continuous Scrollable Pages */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {sidebarOpen && pdfDoc && (
          <aside className="flex w-60 shrink-0 flex-col border-e border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#141720]">
            <div className="grid grid-cols-3 gap-1 border-b border-slate-200 dark:border-slate-800 p-1.5 text-[11px] font-medium">
              <button
                type="button"
                onClick={() => setSidebarTab('thumbnails')}
                className={`flex items-center justify-center gap-1 rounded-lg py-1.5 ${
                  sidebarTab === 'thumbnails'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                <LayoutGrid className="h-3 w-3" />
                <span>{tr('صفحات', 'Pages')}</span>
              </button>
              <button
                type="button"
                onClick={() => setSidebarTab('outline')}
                className={`flex items-center justify-center gap-1 rounded-lg py-1.5 ${
                  sidebarTab === 'outline'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                <ListTree className="h-3 w-3" />
                <span>{tr('فهرست', 'TOC')}</span>
              </button>
              <button
                type="button"
                onClick={() => setSidebarTab('notes')}
                className={`flex items-center justify-center gap-1 rounded-lg py-1.5 ${
                  sidebarTab === 'notes'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                <span>{tr('نکات', 'Notes')}</span>
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-2.5">
              {sidebarTab === 'thumbnails' && (
                <div className="grid grid-cols-2 gap-2">
                  {pageNumbers.map((pn) => (
                    <PdfThumbnailTile
                      key={pn}
                      pdfDoc={pdfDoc}
                      pageNumber={pn}
                      active={pn === currentPage}
                      onSelect={() => scrollToPage(pn)}
                    />
                  ))}
                </div>
              )}

              {sidebarTab === 'outline' && (
                <div className="space-y-1 text-xs">
                  {outline.length === 0 ? (
                    <p className="py-6 text-center text-[11px] text-slate-400">
                      {tr('این PDF سرفصل فهرست‌شده ندارد.', 'No document outline embedded.')}
                    </p>
                  ) : (
                    outline.map((node, i) => (
                      <div key={i} className="space-y-0.5">
                        <button
                          type="button"
                          onClick={() => node.pageNumber && scrollToPage(node.pageNumber)}
                          className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-start text-[11.5px] text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                        >
                          <span className="truncate">{node.title}</span>
                          {node.pageNumber && (
                            <span className="font-mono-code text-[10px] text-slate-400 shrink-0">
                              {node.pageNumber}
                            </span>
                          )}
                        </button>
                        {node.items.map((child, j) => (
                          <button
                            key={j}
                            type="button"
                            onClick={() => child.pageNumber && scrollToPage(child.pageNumber)}
                            className="flex w-full items-center justify-between gap-2 rounded-lg ps-5 pe-2 py-1 text-start text-[11px] text-slate-500 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800"
                          >
                            <span className="truncate">{child.title}</span>
                            {child.pageNumber && (
                              <span className="font-mono-code text-[10px] shrink-0">
                                {child.pageNumber}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    ))
                  )}
                </div>
              )}

              {sidebarTab === 'notes' && (
                <div className="space-y-2.5 text-xs">
                  {totalAnnotationsCount > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        commitAnnotations(() => createEmptyPdfAnnotations())
                      }
                      className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-200 dark:border-rose-900/50 bg-rose-50/70 dark:bg-rose-950/20 py-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-100/70"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>{tr('پاک کردن همه یادداشت‌ها', 'Clear all annotations')}</span>
                    </button>
                  )}

                  {totalAnnotationsCount === 0 ? (
                    <p className="py-6 text-center text-[11px] leading-relaxed text-slate-400">
                      {tr(
                        'هنوز هایلایت، خط، متن یا حاشیه‌ای ثبت نکرده‌اید.',
                        'No highlights, drawings, text boxes, or comments yet.'
                      )}
                    </p>
                  ) : (
                    <>
                      {annotations.stickyNotes.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            scrollToPage(n.page);
                            setOpenStickyId(n.id);
                          }}
                          className="w-full rounded-xl border border-amber-200 dark:border-amber-800/50 bg-amber-50/70 dark:bg-amber-950/20 p-2 text-start space-y-1 hover:border-amber-400"
                        >
                          <div className="flex items-center justify-between text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                            <span>{tr(`حاشیه صفحه ${n.page}`, `Comment · P.${n.page}`)}</span>
                            <StickyNote className="h-3 w-3" />
                          </div>
                          <p className="text-[11px] text-slate-700 dark:text-slate-200 line-clamp-2">
                            {n.text || tr('(خالی)', '(Empty)')}
                          </p>
                        </button>
                      ))}

                      {annotations.textNotes
                        .filter((t) => t.text.trim())
                        .map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => scrollToPage(t.page)}
                            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#191D26] p-2 text-start space-y-1 hover:border-indigo-400"
                          >
                            <div className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                              {tr(`متن صفحه ${t.page}`, `Text · P.${t.page}`)}
                            </div>
                            <p className="text-[11px] text-slate-700 dark:text-slate-200 line-clamp-2">
                              {t.text}
                            </p>
                          </button>
                        ))}

                      {annotations.highlights.map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => scrollToPage(h.page)}
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#191D26] p-2 text-start space-y-1 hover:border-indigo-400"
                        >
                          <div className="flex items-center justify-between text-[10px] text-slate-500">
                            <span>{tr(`هایلایت صفحه ${h.page}`, `Highlight · P.${h.page}`)}</span>
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: h.color }}
                            />
                          </div>
                          {h.textSnippet && (
                            <p className="text-[11px] text-slate-700 dark:text-slate-200 line-clamp-2">
                              {h.textSnippet}
                            </p>
                          )}
                        </button>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>
          </aside>
        )}

        {/* Page Stack Viewport */}
        <div
          ref={scrollContainerRef}
          className="relative min-w-0 flex-1 overflow-auto p-4 sm:p-6"
        >
          {loading ? (
            <div className="flex h-full w-full items-center justify-center">
              <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#181B22] px-4 py-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 shadow-sm">
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                <span>{tr('در حال آماده‌سازی سند PDF...', 'Loading PDF Studio...')}</span>
              </div>
            </div>
          ) : (
            pdfDoc && (
              <div
                className={
                  twoPageSpread
                    ? 'mx-auto flex max-w-fit flex-wrap items-start justify-center gap-5'
                    : 'mx-auto flex flex-col items-center gap-5'
                }
              >
                {pageNumbers.map((pn) => (
                  <PdfPageCard
                    key={pn}
                    pdfDoc={pdfDoc}
                    pageNumber={pn}
                    scale={scale}
                    userRotation={annotations.rotations?.[pn] || 0}
                    paperTone={paperTone}
                    activeTool={activeTool}
                    highlightColor={highlightColor}
                    inkColor={inkColor}
                    inkWidthRatio={inkWidthRatio}
                    textColor={textColor}
                    textFontSize={textFontSize}
                    annotations={annotations}
                    editingTextId={editingTextId}
                    openStickyId={openStickyId}
                    isCurrentSearchPage={
                      searchMatches.length > 0 && searchMatches[searchIdx]?.page === pn
                    }
                    onSetEditingTextId={setEditingTextId}
                    onSetOpenStickyId={setOpenStickyId}
                    onAddHighlight={(ann) =>
                      commitAnnotations((p) => ({ ...p, highlights: [...p.highlights, ann] }))
                    }
                    onAddStroke={(ann) =>
                      commitAnnotations((p) => ({ ...p, strokes: [...p.strokes, ann] }))
                    }
                    onAddTextNote={(ann) =>
                      commitAnnotations((p) => ({ ...p, textNotes: [...p.textNotes, ann] }))
                    }
                    onUpdateTextNote={(id, patch, commit) => {
                      const fn = commit ? commitAnnotations : replacePresentWithoutPush;
                      fn((p) => ({
                        ...p,
                        textNotes: p.textNotes.map((t) => (t.id === id ? { ...t, ...patch } : t)),
                      }));
                    }}
                    onDeleteTextNote={(id) =>
                      commitAnnotations((p) => ({
                        ...p,
                        textNotes: p.textNotes.filter((t) => t.id !== id),
                      }))
                    }
                    onAddStickyNote={(ann) =>
                      commitAnnotations((p) => ({ ...p, stickyNotes: [...p.stickyNotes, ann] }))
                    }
                    onUpdateStickyNote={(id, text) =>
                      replacePresentWithoutPush((p) => ({
                        ...p,
                        stickyNotes: p.stickyNotes.map((n) =>
                          n.id === id ? { ...n, text } : n
                        ),
                      }))
                    }
                    onDeleteStickyNote={(id) =>
                      commitAnnotations((p) => ({
                        ...p,
                        stickyNotes: p.stickyNotes.filter((n) => n.id !== id),
                      }))
                    }
                    onEraseHit={handleEraseHit}
                    onPageVisible={handlePageVisible}
                    registerPageEl={registerPageEl}
                    onPageDimensions={handlePageDimensions}
                  />
                ))}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
