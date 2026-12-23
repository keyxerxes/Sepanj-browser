import { useState } from 'react';
import {
  GripVertical,
  RotateCcw,
  ArrowUp,
  ArrowLeft,
  X,
  PanelTop,
  PanelLeft,
  LayoutGrid,
} from 'lucide-react';
import type { ToolbarLayoutConfig, ToolbarWidgetId } from '../types/browser';
import {
  TOOLBAR_WIDGET_MAP,
  DEFAULT_TOOLBAR_LAYOUT,
  getAvailableWidgets,
  moveToolbarWidget,
  type ToolbarZone,
} from '../utils/toolbarWidgets';
import { getToolbarWidgetIcon } from './ToolbarWidgetIcon';
import { useI18n } from '../i18n';
import { getLocalizedWidgetMeta } from '../i18n/dictionaries/catalog';

interface ToolbarCustomizerProps {
  layout: ToolbarLayoutConfig;
  onChangeLayout: (next: ToolbarLayoutConfig) => void;
}

export function ToolbarCustomizer({ layout, onChangeLayout }: ToolbarCustomizerProps) {
  const { language, isEn } = useI18n();
  const [draggingId, setDraggingId] = useState<ToolbarWidgetId | null>(null);
  const [hoverZone, setHoverZone] = useState<ToolbarZone | null>(null);
  const [hoverItemId, setHoverItemId] = useState<ToolbarWidgetId | null>(null);
  const [availableFilter, setAvailableFilter] = useState<'all' | 'core' | 'extra'>('all');

  const availableIds = getAvailableWidgets(layout);
  const filteredAvailableIds = availableIds.filter((id) => {
    if (availableFilter === 'all') return true;
    const cat = TOOLBAR_WIDGET_MAP[id].category;
    if (availableFilter === 'extra') return cat === 'extra';
    return cat === 'core' || cat === 'utility';
  });

  const handleDragStart = (e: React.DragEvent, id: ToolbarWidgetId) => {
    setDraggingId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setHoverZone(null);
    setHoverItemId(null);
  };

  const handleDropOnZone = (e: React.DragEvent, zone: ToolbarZone) => {
    e.preventDefault();
    const rawId = (e.dataTransfer.getData('text/plain') || draggingId || '') as ToolbarWidgetId;
    if (!rawId || !TOOLBAR_WIDGET_MAP[rawId]) {
      handleDragEnd();
      return;
    }
    onChangeLayout(moveToolbarWidget(layout, rawId, zone));
    handleDragEnd();
  };

  const handleDropOnItem = (
    e: React.DragEvent,
    zone: 'topBar' | 'sidebar',
    targetId: ToolbarWidgetId
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const rawId = (e.dataTransfer.getData('text/plain') || draggingId || '') as ToolbarWidgetId;
    if (!rawId || !TOOLBAR_WIDGET_MAP[rawId] || rawId === targetId) {
      handleDragEnd();
      return;
    }
    const listWithoutDragged = layout[zone].filter((id) => id !== rawId);
    const targetIdx = listWithoutDragged.indexOf(targetId);
    onChangeLayout(
      moveToolbarWidget(
        layout,
        rawId,
        zone,
        targetIdx >= 0 ? targetIdx : listWithoutDragged.length
      )
    );
    handleDragEnd();
  };

  const renderPlacedChip = (id: ToolbarWidgetId, zone: 'topBar' | 'sidebar') => {
    const meta = getLocalizedWidgetMeta(id, language);
    if (!meta) return null;
    const Icon = getToolbarWidgetIcon(id);
    const isDragging = draggingId === id;
    const isTarget = hoverItemId === id && draggingId && draggingId !== id;

    return (
      <div
        key={id}
        draggable
        onDragStart={(e) => handleDragStart(e, id)}
        onDragEnd={handleDragEnd}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setHoverZone(zone);
          setHoverItemId(id);
        }}
        onDragLeave={() => {
          if (hoverItemId === id) setHoverItemId(null);
        }}
        onDrop={(e) => handleDropOnItem(e, zone, id)}
        title={meta.description}
        className={`group flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs select-none cursor-grab active:cursor-grabbing transition-all duration-150 ${
          isDragging
            ? 'opacity-40 scale-95 border-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/30'
            : isTarget
              ? 'border-indigo-500 ring-2 ring-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-950/40'
              : 'border-slate-200 dark:border-slate-700/90 bg-white dark:bg-[#1B202C] text-slate-800 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600'
        }`}
      >
        <GripVertical className="h-3.5 w-3.5 shrink-0 text-slate-400" />
        <Icon className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
        <span className="font-medium whitespace-nowrap">{meta.shortLabel}</span>

        <div
          className={`${isEn ? 'ml-1 border-l pl-1' : 'mr-1 border-r pr-1'} flex items-center gap-0.5 border-slate-200/80 dark:border-slate-700/80`}
        >
          {zone === 'topBar' ? (
            <button
              type="button"
              onClick={() => onChangeLayout(moveToolbarWidget(layout, id, 'sidebar'))}
              title={isEn ? 'Move to left sidebar' : 'انتقال به نوار سمت چپ'}
              aria-label={isEn ? `Move ${meta.label} to left sidebar` : `انتقال ${meta.label} به نوار سمت چپ`}
              className="p-0.5 rounded text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-3 w-3" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onChangeLayout(moveToolbarWidget(layout, id, 'topBar'))}
              title={isEn ? 'Move to top toolbar' : 'انتقال به نوار بالا'}
              aria-label={isEn ? `Move ${meta.label} to top toolbar` : `انتقال ${meta.label} به نوار بالا`}
              className="p-0.5 rounded text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ArrowUp className="h-3 w-3" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onChangeLayout(moveToolbarWidget(layout, id, 'available'))}
            title={isEn ? 'Remove from toolbar' : 'حذف از نوار'}
            aria-label={isEn ? `Remove ${meta.label} from toolbar` : `حذف ${meta.label} از نوار`}
            className="p-0.5 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Intro & Reset Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 max-w-lg">
          {isEn
            ? 'Drag any tool into the top toolbar, left sidebar, or hidden tools tray. Reorder buttons by dragging them onto each other.'
            : 'هر ابزار را بکشید و در نوار بالا، نوار سمت چپ یا بخش ابزارهای مخفی رها کنید. ترتیب دکمه‌ها نیز با کشیدن روی یکدیگر تغییر می‌کند.'}
        </p>
        <button
          type="button"
          onClick={() =>
            onChangeLayout({
              topBar: [...DEFAULT_TOOLBAR_LAYOUT.topBar],
              sidebar: [...DEFAULT_TOOLBAR_LAYOUT.sidebar],
            })
          }
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#13161D] hover:bg-slate-100 dark:hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{isEn ? 'Reset minimal layout' : 'چیدمان پیش‌فرض خلوت'}</span>
        </button>
      </div>

      {/* Drop Zone 1: Top Toolbar */}
      <section className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
            <PanelTop className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>
              {isEn ? 'Top Toolbar (beside address bar)' : 'نوار ابزار بالا (کنار نوار آدرس)'}
            </span>
          </div>
          <span className="text-[11px] font-mono-code tabular-nums text-slate-500 dark:text-slate-400">
            {isEn ? `${layout.topBar.length} tools` : `${layout.topBar.length} ابزار`}
          </span>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setHoverZone('topBar');
          }}
          onDragLeave={() => {
            if (hoverZone === 'topBar') setHoverZone(null);
          }}
          onDrop={(e) => handleDropOnZone(e, 'topBar')}
          className={`min-h-[64px] rounded-xl border border-dashed p-3 flex flex-wrap items-center gap-2 transition-all duration-150 ${
            hoverZone === 'topBar'
              ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/25 ring-2 ring-indigo-500/20'
              : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#12151C]'
          }`}
        >
          {layout.topBar.length === 0 ? (
            <div className="w-full text-center text-[11px] text-slate-400 py-2">
              {isEn
                ? 'Top toolbar is empty — drag any tool here to add it'
                : 'نوار بالا کاملاً خلوت است — برای افزودن، ابزاری را اینجا بکشید و رها کنید'}
            </div>
          ) : (
            layout.topBar.map((id) => renderPlacedChip(id, 'topBar'))
          )}
        </div>
      </section>

      {/* Drop Zone 2: Left Sidebar Bottom Dock */}
      <section className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
            <PanelLeft className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>
              {isEn ? 'Left Sidebar Dock (bottom of rail)' : 'نوار ابزار سمت چپ (پایین سایدبار)'}
            </span>
          </div>
          <span className="text-[11px] font-mono-code tabular-nums text-slate-500 dark:text-slate-400">
            {isEn
              ? `${layout.sidebar.length} tools · Settings button is pinned`
              : `${layout.sidebar.length} ابزار · دکمه تنظیمات ثابت است`}
          </span>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setHoverZone('sidebar');
          }}
          onDragLeave={() => {
            if (hoverZone === 'sidebar') setHoverZone(null);
          }}
          onDrop={(e) => handleDropOnZone(e, 'sidebar')}
          className={`min-h-[64px] rounded-xl border border-dashed p-3 flex flex-wrap items-center gap-2 transition-all duration-150 ${
            hoverZone === 'sidebar'
              ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/25 ring-2 ring-indigo-500/20'
              : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#12151C]'
          }`}
        >
          {layout.sidebar.length === 0 ? (
            <div className="w-full text-center text-[11px] text-slate-400 py-2">
              {isEn
                ? 'No extra tools pinned to the sidebar yet — drop tools here'
                : 'ابزاری در پایین سایدبار قرار نگرفته است — می‌توانید ابزارها را اینجا رها کنید'}
            </div>
          ) : (
            layout.sidebar.map((id) => renderPlacedChip(id, 'sidebar'))
          )}
        </div>
      </section>

      {/* Drop Zone 3: Available / Hidden Tools Palette */}
      <section className="space-y-3 pt-2 border-t border-slate-200/80 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
            <LayoutGrid className="h-4 w-4 text-slate-500" />
            <span>
              {isEn
                ? `Available Tools (${availableIds.length})`
                : `ابزارهای آماده افزودن (${availableIds.length})`}
            </span>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 p-0.5 text-[11px]">
            {(
              [
                { id: 'all', label: isEn ? 'All' : 'همه' },
                { id: 'core', label: isEn ? 'Browser Tools' : 'ابزارهای مرورگر' },
                { id: 'extra', label: isEn ? 'Power Features' : 'امکانات اضافی جدید' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setAvailableFilter(tab.id)}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors whitespace-nowrap ${
                  availableFilter === tab.id
                    ? 'bg-white dark:bg-[#1E2330] text-slate-900 dark:text-slate-100 shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setHoverZone('available');
          }}
          onDragLeave={() => {
            if (hoverZone === 'available') setHoverZone(null);
          }}
          onDrop={(e) => handleDropOnZone(e, 'available')}
          className={`min-h-[88px] rounded-xl border border-dashed p-3 transition-all duration-150 ${
            hoverZone === 'available'
              ? 'border-rose-400 bg-rose-50/40 dark:bg-rose-950/20'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-[#11131A]'
          }`}
        >
          {filteredAvailableIds.length === 0 ? (
            <div className="py-5 text-center text-xs text-slate-400">
              {availableIds.length === 0
                ? isEn
                  ? 'Every tool is placed in the top bar or sidebar. Drag any button back here to hide it.'
                  : 'تمام ابزارها در نوار بالا یا سمت چپ قرار داده شده‌اند. برای مخفی کردن، هر دکمه را به این کادر بکشید.'
                : isEn
                  ? 'No tools left in this category.'
                  : 'در این دسته ابزاری باقی نمانده است.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {filteredAvailableIds.map((id) => {
                const meta = getLocalizedWidgetMeta(id, language);
                if (!meta) return null;
                const Icon = getToolbarWidgetIcon(id);
                const isDragging = draggingId === id;

                return (
                  <div
                    key={id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, id)}
                    onDragEnd={handleDragEnd}
                    className={`flex items-center justify-between gap-2.5 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#181C26] p-2.5 select-none cursor-grab active:cursor-grabbing transition-all duration-150 hover:border-indigo-300 dark:hover:border-indigo-800 ${
                      isDragging ? 'opacity-40 scale-95' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <GripVertical className="h-3.5 w-3.5 shrink-0 text-slate-300 dark:text-slate-600" />
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400">
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {meta.label}
                        </div>
                        <div className="truncate text-[10.5px] text-slate-500 dark:text-slate-400">
                          {meta.description}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onChangeLayout(moveToolbarWidget(layout, id, 'topBar'))}
                        title={isEn ? 'Add to top toolbar' : 'افزودن به نوار بالا'}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[10.5px] font-medium text-slate-600 dark:text-slate-300 hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap"
                      >
                        {isEn ? '+ Top' : '+ بالا'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeLayout(moveToolbarWidget(layout, id, 'sidebar'))}
                        title={isEn ? 'Add to left sidebar' : 'افزودن به نوار چپ'}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[10.5px] font-medium text-slate-600 dark:text-slate-300 hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap"
                      >
                        {isEn ? '+ Rail' : '+ چپ'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
