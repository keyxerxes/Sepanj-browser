import { useState, useEffect } from 'react';
import {
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  X,
  Volume2,
  VolumeX,
  Pin,
  PinOff,
  Moon,
  Sun,
  Columns2,
  Copy,
  Settings,
  Globe,
  Camera,
  ShieldCheck,
  BookOpen,
  BedDouble,
  Search,
} from 'lucide-react';
import type { BrowserTab, ToolbarWidgetId } from '../types/browser';
import { TOOLBAR_WIDGET_MAP } from '../utils/toolbarWidgets';
import { isWidgetVisibleInBossMode } from '../utils/performanceControl';
import { getToolbarWidgetIcon } from './ToolbarWidgetIcon';
import { useI18n } from '../i18n';
import { getLocalizedWidgetMeta } from '../i18n/dictionaries/catalog';

interface SidebarProps {
  tabs: BrowserTab[];
  activeTabId: string;
  splitTabId: string | null;
  collapsed: boolean;
  mobileOpen?: boolean;
  sidebarWidgets: ToolbarWidgetId[];
  activeDownloadsCount: number;
  isWidgetActive: (id: ToolbarWidgetId) => boolean;
  getWidgetTooltip?: (id: ToolbarWidgetId) => string;
  onTriggerWidget: (id: ToolbarWidgetId) => void;
  onToggleCollapse: () => void;
  onCloseMobile?: () => void;
  onSelectTab: (id: string) => void;
  onNewTab: () => void;
  onCloseTab: (id: string) => void;
  onTogglePin: (id: string) => void;
  onToggleMute: (id: string) => void;
  onToggleSleep: (id: string) => void;
  onOpenInSplit: (id: string) => void;
  onDuplicateTab: (id: string) => void;
  onOpenSettings: () => void;
  bossModeActive?: boolean;
}

function getTabIcon(url: string) {
  if (url === 'sepanj://newtab') return Sun;
  if (url === 'sepanj://media-lab') return Camera;
  if (url === 'sepanj://identity-lab') return ShieldCheck;
  if (url === 'sepanj://article') return BookOpen;
  if (url.startsWith('sepanj://search')) return Search;
  return Globe;
}

function getPreviewSummary(tab: BrowserTab, tr: (fa: string, en: string) => string): string {
  if (tab.sleeping) {
    return tr(
      'این تب برای آزادسازی حافظه رم در حالت خواب است.',
      'This tab is sleeping to free up memory.'
    );
  }
  if (tab.url === 'sepanj://newtab') {
    return tr(
      'صفحه اصلی مرورگر · رباعیات خیام و جستجوی امن',
      'Browser Home Page · Khayyam Poetry & Safe Search'
    );
  }
  if (tab.url === 'sepanj://media-lab') {
    return tr(
      'تست زنده وبکم حالت لودینگ و میکروفون با فیلتر خش‌خش',
      'Live test for loading camera and crackle mic filters'
    );
  }
  if (tab.url === 'sepanj://identity-lab') {
    return tr(
      'بررسی پایداری فوکوس تب و جعل مشخصات سیستم‌عامل',
      'Inspect tab focus stability and OS spoofing profile'
    );
  }
  if (tab.url === 'sepanj://article') {
    return tr(
      'مقاله نمونه برای آزمایش حالت تاریک اجباری و ترجمه سریع',
      'Sample article to test Force Dark and Quick Translate'
    );
  }
  if (tab.url.startsWith('sepanj://search')) {
    return tr(`نتایج جستجوی امن وب · ${tab.title}`, `Safe web search results · ${tab.title}`);
  }
  return tr(`صفحه وب فعال · ${tab.url}`, `Active web page · ${tab.url}`);
}

export function Sidebar({
  tabs,
  activeTabId,
  splitTabId,
  collapsed,
  mobileOpen = false,
  sidebarWidgets,
  activeDownloadsCount,
  isWidgetActive,
  getWidgetTooltip,
  onTriggerWidget,
  onToggleCollapse,
  onCloseMobile,
  onSelectTab,
  onNewTab,
  onCloseTab,
  onTogglePin,
  onToggleMute,
  onToggleSleep,
  onOpenInSplit,
  onDuplicateTab,
  onOpenSettings,
  bossModeActive = false,
}: SidebarProps) {
  const { language, isEn, dir, tr } = useI18n();
  const [hoveredTab, setHoveredTab] = useState<{ tab: BrowserTab; top: number } | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    tab: BrowserTab;
    x: number;
    y: number;
  } | null>(null);

  // On mobile drawer, always show expanded labels so tab titles are readable
  const isCollapsed = collapsed && !mobileOpen;

  useEffect(() => {
    if (!contextMenu) return;
    const close = () => setContextMenu(null);
    window.addEventListener('click', close);
    window.addEventListener('keydown', close);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('keydown', close);
    };
  }, [contextMenu]);

  const pinnedTabs = tabs.filter((t) => t.pinned);
  const regularTabs = tabs.filter((t) => !t.pinned);

  const handleContextMenu = (e: React.MouseEvent, tab: BrowserTab) => {
    e.preventDefault();
    setHoveredTab(null);
    setContextMenu({
      tab,
      x: Math.max(8, Math.min(e.clientX, window.innerWidth - 220)),
      y: Math.max(8, Math.min(e.clientY, window.innerHeight - 255)),
    });
  };

  return (
    <>
      {/* Mobile Slide-Over Backdrop */}
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          aria-hidden="true"
          className="animate-fade-in fixed inset-0 z-40 bg-black/45 backdrop-blur-[1px] md:hidden"
        />
      )}

      <aside
        dir={dir}
        aria-label={tr('سایدبار عمودی تب‌ها', 'Vertical tab sidebar')}
        className={`${
          mobileOpen
            ? 'animate-drawer-in fixed inset-y-0 left-0 z-50 flex w-[272px] max-w-[85vw] shadow-2xl'
            : 'hidden'
        } md:relative md:z-30 md:flex md:shadow-none h-full shrink-0 flex-col bg-[#F1F3F6] dark:bg-[#14171F] border-r border-slate-200/90 dark:border-slate-800/90 select-none transition-[width] duration-200 ${
          isCollapsed ? 'md:w-[62px]' : 'md:w-[258px]'
        }`}
      >
        {/* Top Brand + Collapse Control */}
        <div className="flex items-center justify-between gap-2 px-3 pt-3 pb-2">
          {!isCollapsed && (
            <span className="text-sm font-semibold tracking-tight text-slate-800 dark:text-slate-100 whitespace-nowrap truncate">
              {tr('مرورگر سپنج', 'Sepanj Browser')}
            </span>
          )}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={isCollapsed ? tr('باز کردن سایدبار', 'Expand sidebar') : tr('جمع کردن سایدبار', 'Collapse sidebar')}
              title={isCollapsed ? tr('باز کردن سایدبار', 'Expand sidebar') : tr('جمع کردن سایدبار', 'Collapse sidebar')}
              className="hidden md:flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:scale-105 transition-all duration-200"
            >
              {isCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
            {mobileOpen && (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label={tr('بستن منوی تب‌ها', 'Close tabs menu')}
                className="flex md:hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Pinned Tabs Section */}
        {pinnedTabs.length > 0 && (
          <div className="px-2.5 pb-2">
            {!isCollapsed && (
              <div className="px-1.5 pb-1.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                {tr('سنجاق‌شده', 'Pinned')}
              </div>
            )}
            <div className={`grid gap-1.5 ${isCollapsed ? 'grid-cols-1' : 'grid-cols-3'}`}>
              {pinnedTabs.map((tab) => {
                const Icon = getTabIcon(tab.url);
                const isActive = tab.id === activeTabId || tab.id === splitTabId;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setHoveredTab(null);
                      onSelectTab(tab.id);
                      onCloseMobile?.();
                    }}
                    onContextMenu={(e) => handleContextMenu(e, tab)}
                    onMouseEnter={(e) =>
                      setHoveredTab({
                        tab,
                        top: e.currentTarget.getBoundingClientRect().top,
                      })
                    }
                    onMouseLeave={() => setHoveredTab(null)}
                    aria-label={tr(`تب سنجاق‌شده ${tab.title}`, `Pinned tab ${tab.title}`)}
                    title={tab.title}
                    className={`relative flex h-10 items-center justify-center rounded-xl border transition-all duration-200 hover:scale-105 ${
                      isActive
                        ? 'bg-white dark:bg-[#1E2330] border-indigo-500/50 text-indigo-600 dark:text-indigo-400 shadow-2xs'
                        : 'bg-white/60 dark:bg-[#1A1E28]/70 border-slate-200/70 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-[#222736] hover:shadow-xs'
                    } ${tab.sleeping ? 'opacity-55' : ''}`}
                  >
                    <Icon className="h-4 w-4" />
                    {tab.muted && (
                      <VolumeX className="absolute bottom-1 left-1 h-2.5 w-2.5 text-rose-500" />
                    )}
                  </button>
                );
              })}
            </div>
            <div className="mt-2.5 border-b border-slate-200/80 dark:border-slate-800" />
          </div>
        )}

        {/* New Tab Button */}
        <div className="px-2.5 py-1.5">
          <button
            type="button"
            onClick={() => {
              onNewTab();
              onCloseMobile?.();
            }}
            aria-label={tr('تب جدید', 'New tab')}
            className={`flex w-full items-center gap-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-[#1A1E28] hover:bg-white dark:hover:bg-[#222736] hover:scale-[1.02] hover:shadow-xs text-slate-700 dark:text-slate-200 transition-all duration-200 text-xs font-medium ${
              isCollapsed ? 'justify-center h-9 px-0' : 'px-3 py-2'
            }`}
          >
            <Plus className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
            {!isCollapsed && <span className="whitespace-nowrap">{tr('تب جدید', 'New Tab')}</span>}
          </button>
        </div>

        {/* Regular Tabs Vertical List */}
        <nav
          aria-label={tr('فهرست تب‌های باز', 'Open tabs list')}
          onScroll={() => setHoveredTab(null)}
          className="flex-1 overflow-y-auto px-2.5 py-1 space-y-1"
        >
          {regularTabs.map((tab) => {
            const Icon = getTabIcon(tab.url);
            const isActive = tab.id === activeTabId;
            const isSplit = tab.id === splitTabId;

            return (
              <div
                key={tab.id}
                onContextMenu={(e) => handleContextMenu(e, tab)}
                onMouseEnter={(e) =>
                  setHoveredTab({
                    tab,
                    top: e.currentTarget.getBoundingClientRect().top,
                  })
                }
                onMouseLeave={() => setHoveredTab(null)}
                className={`group flex items-center gap-1.5 rounded-xl transition-all duration-200 hover:scale-[1.01] ${
                  isActive
                    ? 'bg-white dark:bg-[#1E2330] text-slate-900 dark:text-slate-100 shadow-2xs ring-1 ring-slate-200/90 dark:ring-slate-700/80'
                    : isSplit
                      ? 'bg-indigo-50/80 dark:bg-indigo-950/35 text-indigo-900 dark:text-indigo-200 ring-1 ring-indigo-200 dark:ring-indigo-800/60'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/55 dark:hover:bg-slate-800/60'
                } ${tab.sleeping ? 'opacity-60' : ''} ${isCollapsed ? 'justify-center p-1.5' : 'px-2 py-1.5'}`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setHoveredTab(null);
                    onSelectTab(tab.id);
                    onCloseMobile?.();
                  }}
                  className={`flex min-w-0 flex-1 items-center gap-2 ${isEn ? 'text-left' : 'text-right'} focus:outline-none ${
                    isCollapsed ? 'justify-center' : ''
                  }`}
                  aria-label={tr(`انتخاب تب ${tab.title}`, `Select tab ${tab.title}`)}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive
                        ? 'text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  />
                  {!isCollapsed && (
                    <span className="truncate text-xs font-medium">{tab.title}</span>
                  )}
                  {!isCollapsed && tab.sleeping && (
                    <BedDouble
                      className="h-3.5 w-3.5 shrink-0 text-slate-400"
                      aria-label={tr('در حالت خواب', 'Sleeping')}
                    />
                  )}
                </button>

                {!isCollapsed && (
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleMute(tab.id)}
                      aria-label={
                        tab.muted
                          ? tr(`وصل صدای ${tab.title}`, `Unmute ${tab.title}`)
                          : tr(`قطع صدای ${tab.title}`, `Mute ${tab.title}`)
                      }
                      title={tab.muted ? tr('وصل صدا', 'Unmute') : tr('قطع صدا', 'Mute')}
                      className={`p-1 rounded-md transition-colors ${
                        tab.muted
                          ? 'text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                          : 'md:opacity-0 md:group-hover:opacity-100 focus:opacity-100 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                      }`}
                    >
                      {tab.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => onCloseTab(tab.id)}
                      aria-label={tr(`بستن تب ${tab.title}`, `Close tab ${tab.title}`)}
                      title={tr('بستن تب', 'Close tab')}
                      className="md:opacity-0 md:group-hover:opacity-100 focus:opacity-100 p-1 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Bottom Customizable Utility Dock */}
        <div className="border-t border-slate-200/80 dark:border-slate-800 px-2 py-2">
          <div
            className={`grid gap-1 ${
              isCollapsed ? 'grid-cols-1' : 'grid-cols-4'
            }`}
          >
            {sidebarWidgets
              .filter((widgetId) => isWidgetVisibleInBossMode(widgetId, bossModeActive))
              .map((widgetId) => {
              const meta = getLocalizedWidgetMeta(widgetId, language) || TOOLBAR_WIDGET_MAP[widgetId];
              if (!meta) return null;
              const Icon = getToolbarWidgetIcon(widgetId);
              const active = isWidgetActive(widgetId);
              const tooltip = getWidgetTooltip?.(widgetId) || meta.label;

              return (
                <button
                  key={widgetId}
                  type="button"
                  onClick={() => {
                    onTriggerWidget(widgetId);
                    if (widgetId !== 'zen-mode') {
                      onCloseMobile?.();
                    }
                  }}
                  aria-label={meta.label}
                  aria-pressed={active}
                  title={tooltip}
                  className={`relative flex h-9 items-center justify-center rounded-lg transition-all duration-200 hover:scale-105 ${
                    active
                      ? widgetId === 'privacy-shield'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : widgetId === 'mic'
                          ? 'bg-amber-600 text-white shadow-xs'
                          : widgetId === 'screen-record'
                            ? 'bg-rose-600 text-white shadow-xs animate-pulse'
                            : 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {widgetId === 'downloads' && activeDownloadsCount > 0 && (
                    <span
                      className={`absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-mono-code ${
                        active
                          ? 'bg-white text-indigo-700 ring-1 ring-indigo-600'
                          : 'bg-indigo-600 text-white'
                      }`}
                    >
                      {activeDownloadsCount}
                    </span>
                  )}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                onCloseMobile?.();
                onOpenSettings();
              }}
              aria-label={tr('تنظیمات مرورگر', 'Browser settings')}
              title={tr('تنظیمات مرورگر و چیدمان نوارها', 'Browser settings & toolbar layout')}
              className="flex h-9 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:scale-105 transition-all duration-200"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Floating Chrome-Style Tab Hover Preview Card */}
        {hoveredTab && !contextMenu && !mobileOpen && (
          <div
            role="tooltip"
            style={{
              top: Math.max(12, Math.min(hoveredTab.top, window.innerHeight - 185)),
            }}
            className={`animate-pop-in hidden md:block pointer-events-none fixed z-40 w-64 rounded-2xl bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-700 shadow-lg p-3 ${isEn ? 'text-left' : 'text-right'} ${
              isCollapsed ? 'left-[70px]' : 'left-[266px]'
            }`}
          >
            <div className="mb-2.5 h-24 w-full overflow-hidden rounded-xl bg-gradient-to-br from-slate-100 to-slate-200/70 dark:from-[#1E2330] dark:to-[#13161D] border border-slate-200/70 dark:border-slate-800 p-2.5 flex flex-col justify-between">
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span>{tr('پیش‌نمایش زنده', 'Live preview')}</span>
                <span>
                  {hoveredTab.tab.sleeping
                    ? tr('حالت خواب', 'Sleeping')
                    : hoveredTab.tab.muted
                      ? tr('بی‌صدا', 'Muted')
                      : tr('فعال', 'Active')}
                </span>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-3">
                {getPreviewSummary(hoveredTab.tab, tr)}
              </p>
            </div>
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
              {hoveredTab.tab.title}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono-code" dir="ltr">
              {hoveredTab.tab.url}
            </div>
          </div>
        )}

        {/* Right-Click Context Menu for Tab Actions (Pin, Mute, Manual Sleep, Split View, Duplicate, Close) */}
        {contextMenu && (
          <div
            role="menu"
            style={{ top: contextMenu.y, left: contextMenu.x }}
            className={`animate-pop-in fixed z-50 w-52 rounded-xl bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-700 shadow-xl p-1.5 ${isEn ? 'text-left' : 'text-right'} text-xs`}
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onTogglePin(contextMenu.tab.id);
                setContextMenu(null);
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {contextMenu.tab.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
              <span>
                {contextMenu.tab.pinned
                  ? tr('برداشتن سنجاق', 'Unpin tab')
                  : tr('سنجاق کردن تب', 'Pin tab')}
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onToggleMute(contextMenu.tab.id);
                setContextMenu(null);
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {contextMenu.tab.muted ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span>
                {contextMenu.tab.muted
                  ? tr('وصل صدای تب', 'Unmute tab')
                  : tr('قطع صدای تب', 'Mute tab')}
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onToggleSleep(contextMenu.tab.id);
                setContextMenu(null);
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Moon className="h-3.5 w-3.5" />
              <span>
                {contextMenu.tab.sleeping
                  ? tr('بیدار کردن تب', 'Wake tab')
                  : tr('خواباندن تب (آزادسازی رم)', 'Sleep tab (Free RAM)')}
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onOpenInSplit(contextMenu.tab.id);
                setContextMenu(null);
                onCloseMobile?.();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Columns2 className="h-3.5 w-3.5" />
              <span>{tr('نمایش در تقسیم صفحه', 'Open in Split View')}</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onDuplicateTab(contextMenu.tab.id);
                setContextMenu(null);
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>{tr('تکثیر تب', 'Duplicate tab')}</span>
            </button>

            <div className="my-1 border-t border-slate-200 dark:border-slate-800" />

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onCloseTab(contextMenu.tab.id);
                setContextMenu(null);
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
            >
              <X className="h-3.5 w-3.5" />
              <span>{tr('بستن تب', 'Close tab')}</span>
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
