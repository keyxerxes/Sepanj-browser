import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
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
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  User,
  GraduationCap,
  Briefcase,
  Shield,
  Sparkles,
  FolderPlus,
  FolderMinus,
  Trash2,
  Layers,
  Check,
  FileText,
  PictureInPicture2,
} from 'lucide-react';
import type {
  BrowserTab,
  TabGroupColor,
  TabGroupItem,
  ToolbarWidgetId,
  WorkspaceColor,
  WorkspaceIcon,
  WorkspaceItem,
} from '../types/browser';
import { TOOLBAR_WIDGET_MAP } from '../utils/toolbarWidgets';
import { isWidgetVisibleInBossMode } from '../utils/performanceControl';
import {
  DEFAULT_WORKSPACE_ID,
  TAB_GROUP_COLOR_CLASSES,
  WORKSPACE_COLOR_CLASSES,
} from '../utils/workspaceEngine';
import { detectMediaKindFromUrl } from '../utils/browserEngine';
import { getToolbarWidgetIcon } from './ToolbarWidgetIcon';
import { useI18n } from '../i18n';
import { getLocalizedWidgetMeta } from '../i18n/dictionaries/catalog';

interface SidebarProps {
  tabs: BrowserTab[];
  tabGroups: TabGroupItem[];
  workspaces: WorkspaceItem[];
  activeWorkspaceId: string;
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
  onNewTab: (groupId?: string) => void;
  onCloseTab: (id: string) => void;
  onTogglePin: (id: string) => void;
  onToggleMute: (id: string) => void;
  onToggleSleep: (id: string) => void;
  onOpenInSplit: (id: string) => void;
  onDuplicateTab: (id: string) => void;
  onOpenInFloatingMiniWindow?: (id: string) => void;
  onOpenSettings: () => void;
  onSelectWorkspace: (workspaceId: string) => void;
  onCreateWorkspace: (input: {
    name: string;
    color: WorkspaceColor;
    icon: WorkspaceIcon;
    isGuest?: boolean;
  }) => void;
  onDeleteWorkspace: (workspaceId: string) => void;
  onCreateTabGroup: (options: { title: string; color: TabGroupColor; tabId?: string }) => void;
  onAssignTabToGroup: (tabId: string, groupId: string | null) => void;
  onToggleGroupCollapsed: (groupId: string) => void;
  onUpdateTabGroup: (
    groupId: string,
    patch: Partial<Pick<TabGroupItem, 'title' | 'color'>>
  ) => void;
  onUngroupTabGroup: (groupId: string) => void;
  onCloseTabGroup: (groupId: string) => void;
  onOverlayOpenChange?: (open: boolean) => void;
  nativeWebViewActive?: boolean;
  bossModeActive?: boolean;
}

const WORKSPACE_COLORS: WorkspaceColor[] = [
  'indigo',
  'emerald',
  'amber',
  'rose',
  'sky',
  'violet',
];

const GROUP_COLORS: TabGroupColor[] = [
  'indigo',
  'emerald',
  'amber',
  'rose',
  'sky',
  'violet',
  'slate',
];

const WORKSPACE_ICONS: WorkspaceIcon[] = [
  'user',
  'graduation',
  'briefcase',
  'shield',
  'sparkles',
];

function getWorkspaceIconComponent(icon: WorkspaceIcon) {
  switch (icon) {
    case 'graduation':
      return GraduationCap;
    case 'briefcase':
      return Briefcase;
    case 'shield':
      return Shield;
    case 'sparkles':
      return Sparkles;
    case 'user':
    default:
      return User;
  }
}

function getTabIcon(url: string) {
  if (url === 'sepanj://newtab') return Sun;
  if (url === 'sepanj://media-lab') return Camera;
  if (url === 'sepanj://identity-lab') return ShieldCheck;
  if (url === 'sepanj://article') return BookOpen;
  if (url.startsWith('sepanj://search')) return Search;
  if (detectMediaKindFromUrl(url) === 'pdf') return FileText;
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
  if (detectMediaKindFromUrl(tab.url) === 'pdf') {
    return tr(
      `سند PDF و ابزار یادداشت‌برداری · ${tab.title}`,
      `PDF document & annotation studio · ${tab.title}`
    );
  }
  return tr(`صفحه وب فعال · ${tab.url}`, `Active web page · ${tab.url}`);
}

export function Sidebar({
  tabs,
  tabGroups,
  workspaces,
  activeWorkspaceId,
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
  onOpenInFloatingMiniWindow,
  onOpenSettings,
  onSelectWorkspace,
  onCreateWorkspace,
  onDeleteWorkspace,
  onCreateTabGroup,
  onAssignTabToGroup,
  onToggleGroupCollapsed,
  onUpdateTabGroup,
  onUngroupTabGroup,
  onCloseTabGroup,
  onOverlayOpenChange,
  nativeWebViewActive = false,
  bossModeActive = false,
}: SidebarProps) {
  const { language, isEn, dir, tr } = useI18n();
  const [hoveredTab, setHoveredTab] = useState<{ tab: BrowserTab; top: number } | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    tab: BrowserTab;
    x: number;
    y: number;
  } | null>(null);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [creatingWorkspace, setCreatingWorkspace] = useState(false);
  const [newWsName, setNewWsName] = useState('');
  const [newWsColor, setNewWsColor] = useState<WorkspaceColor>('sky');
  const [newWsIcon, setNewWsIcon] = useState<WorkspaceIcon>('sparkles');
  const [newWsGuest, setNewWsGuest] = useState(false);
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [editingGroupTitle, setEditingGroupTitle] = useState('');
  const [groupMenuId, setGroupMenuId] = useState<string | null>(null);

  const workspaceMenuRef = useRef<HTMLDivElement | null>(null);
  const workspacePopoverRef = useRef<HTMLDivElement | null>(null);
  const contextMenuRef = useRef<HTMLDivElement | null>(null);

  // On mobile drawer, always show expanded labels so tab titles are readable
  const isCollapsed = collapsed && !mobileOpen;

  const activeWorkspace =
    workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0];
  const activeWsStyle =
    WORKSPACE_COLOR_CLASSES[activeWorkspace?.color || 'indigo'] ||
    WORKSPACE_COLOR_CLASSES.indigo;
  const ActiveWsIcon = getWorkspaceIconComponent(activeWorkspace?.icon || 'user');

  // Notify Electron host layout so WebContentsView yields cleanly while sidebar popovers are open
  useEffect(() => {
    onOverlayOpenChange?.(Boolean(contextMenu || workspaceMenuOpen));
  }, [contextMenu, workspaceMenuOpen, onOverlayOpenChange]);

  useEffect(() => {
    return () => {
      onOverlayOpenChange?.(false);
    };
  }, [onOverlayOpenChange]);

  useEffect(() => {
    if (!contextMenu) return;
    const onPointerDown = (e: MouseEvent) => {
      if (contextMenuRef.current?.contains(e.target as Node)) return;
      setContextMenu(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setContextMenu(null);
    };
    const onBlur = () => setContextMenu(null);
    window.addEventListener('mousedown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('mousedown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', onBlur);
    };
  }, [contextMenu]);

  useLayoutEffect(() => {
    if (!contextMenu || !contextMenuRef.current) return;
    const rect = contextMenuRef.current.getBoundingClientRect();
    const maxBottom = window.innerHeight - 8;
    const maxRight = window.innerWidth - 8;
    let nextX = contextMenu.x;
    let nextY = contextMenu.y;
    if (rect.bottom > maxBottom) {
      nextY = Math.max(8, window.innerHeight - rect.height - 8);
    }
    if (rect.right > maxRight) {
      nextX = Math.max(8, window.innerWidth - rect.width - 8);
    }
    if (nextX !== contextMenu.x || nextY !== contextMenu.y) {
      setContextMenu((cur) => (cur ? { ...cur, x: nextX, y: nextY } : null));
    }
  }, [contextMenu]);

  useEffect(() => {
    if (!workspaceMenuOpen && !groupMenuId) return;
    const onOutside = (e: MouseEvent) => {
      const targetNode = e.target as Node;
      if (
        workspaceMenuOpen &&
        !workspaceMenuRef.current?.contains(targetNode) &&
        !workspacePopoverRef.current?.contains(targetNode)
      ) {
        setWorkspaceMenuOpen(false);
        setCreatingWorkspace(false);
      }
      if (groupMenuId) {
        const targetEl = e.target as HTMLElement | null;
        if (!targetEl?.closest?.('[data-group-menu-root="true"]')) {
          setGroupMenuId(null);
        }
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setWorkspaceMenuOpen(false);
        setCreatingWorkspace(false);
        setGroupMenuId(null);
      }
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [workspaceMenuOpen, groupMenuId]);

  const pinnedTabs = tabs.filter((t) => t.pinned);
  const regularTabs = tabs.filter((t) => !t.pinned);

  const validGroupIds = new Set(tabGroups.map((g) => g.id));
  const ungroupedTabs = regularTabs.filter((t) => !t.groupId || !validGroupIds.has(t.groupId));
  const visibleGroups = tabGroups.filter((g) =>
    regularTabs.some((t) => t.groupId === g.id)
  );

  const handleContextMenu = (e: React.MouseEvent, tab: BrowserTab) => {
    e.preventDefault();
    setHoveredTab(null);
    setWorkspaceMenuOpen(false);
    setContextMenu({
      tab,
      x: Math.max(8, Math.min(e.clientX, window.innerWidth - 236)),
      y: Math.max(8, Math.min(e.clientY, window.innerHeight - 360)),
    });
  };

  const renderTabRow = (tab: BrowserTab) => {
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
          onAuxClick={(e) => {
            if (e.button === 1) {
              e.preventDefault();
              setHoveredTab(null);
              onCloseTab(tab.id);
            }
          }}
          title={tab.title}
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
        {/* Top Brand + Collapse Control (Draggable in Electron unified title bar) */}
        <div
          className={`app-region-drag flex items-center justify-between gap-2 px-3 pb-1.5 ${
            typeof window !== 'undefined' &&
            (window as unknown as { sepanjAPI?: { platform?: string } }).sepanjAPI?.platform === 'darwin'
              ? 'pt-8'
              : 'pt-3'
          }`}
        >
          {!isCollapsed && (
            <span className="text-sm font-semibold tracking-tight text-slate-800 dark:text-slate-100 whitespace-nowrap truncate">
              {tr('مرورگر سپنج', 'Sepanj Browser')}
            </span>
          )}
          <div className="app-region-no-drag flex items-center gap-1">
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

        {/* Isolated Workspace / Profile Switcher */}
        <div ref={workspaceMenuRef} className="relative px-2.5 pb-2">
          <button
            type="button"
            onClick={() => {
              setWorkspaceMenuOpen((v) => !v);
              setCreatingWorkspace(false);
            }}
            data-testid="workspace-switcher-btn"
            aria-expanded={workspaceMenuOpen}
            aria-label={tr('تغییر فضای کاری و پروفایل ایزوله', 'Switch isolated workspace profile')}
            title={
              activeWorkspace
                ? `${activeWorkspace.name} · ${tr('کوکی‌ها و تب‌های کاملاً مجزا', 'Isolated cookies & tabs')}`
                : tr('فضای کاری', 'Workspace')
            }
            className={`flex w-full items-center gap-2 rounded-xl border border-slate-200/85 dark:border-slate-800 bg-white/85 dark:bg-[#191D28] hover:bg-white dark:hover:bg-[#202534] transition-colors ${
              isCollapsed ? 'h-9 justify-center px-0' : 'px-2.5 py-1.5'
            }`}
          >
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${activeWsStyle.badge}`}
            >
              <ActiveWsIcon className="h-3.5 w-3.5" />
            </span>
            {!isCollapsed && (
              <>
                <div className={`min-w-0 flex-1 ${isEn ? 'text-left' : 'text-right'}`}>
                  <div className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {activeWorkspace?.name}
                  </div>
                  <div className="truncate text-[10px] text-slate-400 dark:text-slate-500">
                    {activeWorkspace?.isGuest
                      ? tr('پاک‌سازی خودکار پس از خروج', 'Ephemeral session')
                      : tr(`${tabs.length} تب · نشست مجزا`, `${tabs.length} tabs · isolated`)}
                  </div>
                </div>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${
                    workspaceMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </>
            )}
          </button>

          {workspaceMenuOpen &&
            createPortal(
              <div
                ref={workspacePopoverRef}
                dir={dir}
                role="dialog"
                aria-label={tr('مدیریت فضاهای کاری ایزوله', 'Manage isolated workspaces')}
                className={`animate-pop-in fixed z-[70] w-64 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] shadow-2xl p-2 space-y-2 ${
                  isCollapsed
                    ? 'top-14 left-[70px]'
                    : 'top-20 left-3'
                }`}
              >
              <div className="flex items-center justify-between px-1.5 pt-0.5">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {tr('فضاهای کاری ایزوله (پروفایل)', 'Isolated Workspaces')}
                </span>
                <span className="text-[10px] tabular-nums text-slate-400">
                  {workspaces.length}
                </span>
              </div>

              <div className="max-h-56 overflow-y-auto space-y-1">
                {workspaces.map((ws) => {
                  const WsIcon = getWorkspaceIconComponent(ws.icon);
                  const style =
                    WORKSPACE_COLOR_CLASSES[ws.color] || WORKSPACE_COLOR_CLASSES.indigo;
                  const isCurrent = ws.id === activeWorkspaceId;
                  return (
                    <div
                      key={ws.id}
                      className={`group flex items-center gap-1.5 rounded-xl px-2 py-1.5 transition-colors ${
                        isCurrent
                          ? 'bg-indigo-50/90 dark:bg-indigo-950/40 ring-1 ring-indigo-300/70 dark:ring-indigo-700/60'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectWorkspace(ws.id);
                          setWorkspaceMenuOpen(false);
                        }}
                        className={`flex min-w-0 flex-1 items-center gap-2 ${
                          isEn ? 'text-left' : 'text-right'
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${style.badge}`}
                        >
                          <WsIcon className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-medium text-slate-800 dark:text-slate-100">
                            {ws.name}
                          </div>
                          <div className="truncate text-[10px] text-slate-400 dark:text-slate-500">
                            {ws.isGuest
                              ? tr('ناشناس · موقت در رم', 'Guest · memory only')
                              : tr('پروفایل ذخیره‌دار مجزا', 'Separate saved cookies')}
                          </div>
                        </div>
                        {isCurrent && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                        )}
                      </button>
                      {ws.id !== DEFAULT_WORKSPACE_ID && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteWorkspace(ws.id);
                          }}
                          aria-label={tr(`حذف ${ws.name}`, `Delete ${ws.name}`)}
                          title={tr('حذف فضای کاری', 'Delete workspace')}
                          className="p-1 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 md:opacity-0 md:group-hover:opacity-100"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {!creatingWorkspace ? (
                <button
                  type="button"
                  onClick={() => setCreatingWorkspace(true)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{tr('ایجاد فضای کاری جدید', 'New workspace')}</span>
                </button>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onCreateWorkspace({
                      name: newWsName,
                      color: newWsColor,
                      icon: newWsIcon,
                      isGuest: newWsGuest,
                    });
                    setNewWsName('');
                    setNewWsGuest(false);
                    setCreatingWorkspace(false);
                    setWorkspaceMenuOpen(false);
                  }}
                  className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-[#12151C] p-2"
                >
                  <input
                    type="text"
                    autoFocus
                    value={newWsName}
                    onChange={(e) => setNewWsName(e.target.value)}
                    placeholder={tr('نام (مثلاً کدنویسی، مالی...)', 'Name (e.g. Coding, Study...)')}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                  />
                  <div className="flex items-center justify-between gap-1">
                    {WORKSPACE_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewWsColor(c)}
                        aria-label={c}
                        className={`h-5 w-5 rounded-full ${WORKSPACE_COLOR_CLASSES[c].dot} ${
                          newWsColor === c ? 'ring-2 ring-offset-1 ring-slate-700 dark:ring-white' : 'opacity-70 hover:opacity-100'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    {WORKSPACE_ICONS.map((ic) => {
                      const Ico = getWorkspaceIconComponent(ic);
                      return (
                        <button
                          key={ic}
                          type="button"
                          onClick={() => setNewWsIcon(ic)}
                          className={`flex h-7 flex-1 items-center justify-center rounded-lg border text-xs ${
                            newWsIcon === ic
                              ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400'
                              : 'border-transparent text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Ico className="h-3.5 w-3.5" />
                        </button>
                      );
                    })}
                  </div>
                  <label className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newWsGuest}
                      onChange={(e) => setNewWsGuest(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <span>{tr('نشست موقت (حذف کوکی پس از خروج)', 'Ephemeral session (no disk cookies)')}</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="submit"
                      className="flex-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 py-1.5 text-xs font-semibold text-white"
                    >
                      {tr('ساخت و ورود', 'Create')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCreatingWorkspace(false)}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {tr('لغو', 'Cancel')}
                    </button>
                  </div>
                </form>
              )}
              </div>,
              document.body
            )}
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

        {/* New Tab & New Group Controls */}
        <div className="px-2.5 py-1.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              onNewTab();
              onCloseMobile?.();
            }}
            aria-label={tr('تب جدید', 'New tab')}
            className={`flex flex-1 items-center gap-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-[#1A1E28] hover:bg-white dark:hover:bg-[#222736] hover:scale-[1.02] hover:shadow-xs text-slate-700 dark:text-slate-200 transition-all duration-200 text-xs font-medium ${
              isCollapsed ? 'justify-center h-9 px-0' : 'px-3 py-2'
            }`}
          >
            <Plus className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
            {!isCollapsed && <span className="whitespace-nowrap">{tr('تب جدید', 'New Tab')}</span>}
          </button>

          {!isCollapsed && (
            <button
              type="button"
              onClick={() =>
                onCreateTabGroup({
                  title: tr(`گروه ${tabGroups.length + 1}`, `Group ${tabGroups.length + 1}`),
                  color: GROUP_COLORS[tabGroups.length % GROUP_COLORS.length],
                  tabId: activeTabId,
                })
              }
              title={tr('گروه‌بندی تب فعلی', 'Group current tab')}
              aria-label={tr('ایجاد گروه تب', 'Create tab group')}
              className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-[#1A1E28] text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-white dark:hover:bg-[#222736]"
            >
              <FolderPlus className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Regular Tabs + Collapsible Color-Coded Tab Groups */}
        <nav
          aria-label={tr('فهرست تب‌های باز', 'Open tabs list')}
          onScroll={() => setHoveredTab(null)}
          className="flex-1 overflow-y-auto px-2.5 py-1 space-y-1.5"
        >
          {/* Collapsible Color-Coded Groups */}
          {visibleGroups.map((group) => {
            const groupTabs = regularTabs.filter((t) => t.groupId === group.id);
            const gStyle =
              TAB_GROUP_COLOR_CLASSES[group.color] || TAB_GROUP_COLOR_CLASSES.indigo;

            if (isCollapsed) {
              return (
                <div key={group.id} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => onToggleGroupCollapsed(group.id)}
                    title={`${group.title} (${groupTabs.length})`}
                    className="flex h-7 w-full items-center justify-center rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800/70"
                  >
                    <span className={`h-2.5 w-2.5 rounded-full ${gStyle.dot}`} />
                  </button>
                  {(!group.collapsed ? groupTabs : groupTabs.filter((t) => t.id === activeTabId)).map(
                    (tab) => renderTabRow(tab)
                  )}
                </div>
              );
            }

            return (
              <div key={group.id} data-group-menu-root="true" className="relative space-y-1">
                <div
                  className={`flex items-center justify-between gap-1 rounded-xl px-2 py-1.5 transition-colors ${gStyle.headerBg}`}
                >
                  <button
                    type="button"
                    onClick={() => onToggleGroupCollapsed(group.id)}
                    className={`flex min-w-0 flex-1 items-center gap-1.5 ${
                      isEn ? 'text-left' : 'text-right'
                    }`}
                  >
                    {group.collapsed ? (
                      isEn ? (
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      ) : (
                        <ChevronLeft className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      )
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                    )}
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${gStyle.dot}`} />
                    {editingGroupId === group.id ? (
                      <input
                        type="text"
                        autoFocus
                        value={editingGroupTitle}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => setEditingGroupTitle(e.target.value)}
                        onBlur={() => {
                          onUpdateTabGroup(group.id, { title: editingGroupTitle });
                          setEditingGroupId(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            onUpdateTabGroup(group.id, { title: editingGroupTitle });
                            setEditingGroupId(null);
                          } else if (e.key === 'Escape') {
                            setEditingGroupId(null);
                          }
                        }}
                        className="w-full rounded bg-white dark:bg-[#14171F] px-1.5 py-0.5 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none"
                      />
                    ) : (
                      <span
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          setEditingGroupId(group.id);
                          setEditingGroupTitle(group.title);
                        }}
                        className={`truncate text-xs font-semibold ${gStyle.text}`}
                      >
                        {group.title}
                      </span>
                    )}
                    <span className="shrink-0 text-[10px] font-mono-code tabular-nums text-slate-500 dark:text-slate-400">
                      {groupTabs.length}
                    </span>
                  </button>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onNewTab(group.id)}
                      title={tr('تب جدید در این گروه', 'New tab in group')}
                      aria-label={tr('تب جدید در این گروه', 'New tab in group')}
                      className="p-1 rounded-md text-slate-500 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-white/70 dark:hover:bg-black/20"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setGroupMenuId((cur) => (cur === group.id ? null : group.id))
                      }
                      title={tr('تنظیمات گروه', 'Group options')}
                      aria-label={tr('تنظیمات گروه', 'Group options')}
                      className="p-1 rounded-md text-slate-500 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-white/70 dark:hover:bg-black/20"
                    >
                      <Layers className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {groupMenuId === group.id && (
                  <div
                    dir={dir}
                    className="animate-pop-in rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] shadow-lg p-2 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-1">
                      {GROUP_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => onUpdateTabGroup(group.id, { color: c })}
                          aria-label={c}
                          className={`h-4 w-4 rounded-full ${TAB_GROUP_COLOR_CLASSES[c].dot} ${
                            group.color === c ? 'ring-2 ring-offset-1 ring-slate-700 dark:ring-white' : 'opacity-70 hover:opacity-100'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="flex items-center gap-1 pt-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingGroupId(group.id);
                          setEditingGroupTitle(group.title);
                          setGroupMenuId(null);
                        }}
                        className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 py-1 text-[11px] hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        {tr('تغییر نام', 'Rename')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onUngroupTabGroup(group.id);
                          setGroupMenuId(null);
                        }}
                        className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 py-1 text-[11px] hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        {tr('خروج از گروه', 'Ungroup')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onCloseTabGroup(group.id);
                          setGroupMenuId(null);
                        }}
                        className="rounded-lg bg-rose-50 dark:bg-rose-950/40 px-2 py-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-100"
                      >
                        {tr('بستن همه', 'Close')}
                      </button>
                    </div>
                  </div>
                )}

                {!group.collapsed && (
                  <div
                    className={`relative space-y-1 ${
                      isEn ? 'pl-2.5 ml-2' : 'pr-2.5 mr-2'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute top-1 bottom-1 w-0.5 rounded-full ${gStyle.guide} ${
                        isEn ? 'left-0' : 'right-0'
                      }`}
                    />
                    {groupTabs.map((tab) => renderTabRow(tab))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Ungrouped Tabs */}
          {ungroupedTabs.map((tab) => renderTabRow(tab))}
        </nav>

        {/* Bottom Customizable Utility Dock */}
        <div className="border-t border-slate-200/80 dark:border-slate-800 px-2 py-2">
          {(() => {
            const visibleDockWidgets = sidebarWidgets.filter((widgetId) =>
              isWidgetVisibleInBossMode(widgetId, bossModeActive)
            );
            return (
          <div
            className={`grid gap-1 ${
              isCollapsed
                ? 'grid-cols-1'
                : visibleDockWidgets.length >= 4
                  ? 'grid-cols-5'
                  : 'grid-cols-4'
            }`}
          >
            {visibleDockWidgets.map((widgetId) => {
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
            );
          })()}
        </div>

        {/* Floating Chrome-Style Tab Hover Preview Card (suppressed over live Electron WebContentsView so it never clips behind native webviews) */}
        {hoveredTab &&
          !nativeWebViewActive &&
          !contextMenu &&
          !workspaceMenuOpen &&
          !mobileOpen &&
          createPortal(
            <div
              dir={dir}
              role="tooltip"
              style={{
                top: Math.max(12, Math.min(hoveredTab.top, window.innerHeight - 185)),
              }}
              className={`animate-pop-in hidden md:block pointer-events-none fixed z-[65] w-64 rounded-2xl bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-700 shadow-lg p-3 ${isEn ? 'text-left' : 'text-right'} ${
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
            </div>,
            document.body
          )}

        {/* Right-Click Context Menu for Tab Actions + Tab Groups */}
        {contextMenu &&
          createPortal(
            <div
              ref={contextMenuRef}
              dir={dir}
              role="menu"
              style={{ top: contextMenu.y, left: contextMenu.x }}
              onClick={(e) => e.stopPropagation()}
              className={`animate-pop-in fixed z-[70] w-56 max-h-[calc(100dvh-16px)] overflow-y-auto rounded-xl bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-700 shadow-2xl p-1.5 ${isEn ? 'text-left' : 'text-right'} text-xs`}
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

            {onOpenInFloatingMiniWindow && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onOpenInFloatingMiniWindow(contextMenu.tab.id);
                  setContextMenu(null);
                  onCloseMobile?.();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <PictureInPicture2 className="h-3.5 w-3.5 text-indigo-500" />
                <span>{tr('پنجره شناور همیشه‌رو', 'Always-on-Top Mini Window')}</span>
              </button>
            )}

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

            {/* Tab Group Controls */}
            <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
            <div className="px-2.5 py-1 text-[10.5px] font-semibold text-slate-400 dark:text-slate-500">
              {tr('گروه‌بندی تب', 'Tab group')}
            </div>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onCreateTabGroup({
                  title: tr(`گروه ${tabGroups.length + 1}`, `Group ${tabGroups.length + 1}`),
                  color: GROUP_COLORS[tabGroups.length % GROUP_COLORS.length],
                  tabId: contextMenu.tab.id,
                });
                setContextMenu(null);
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <FolderPlus className="h-3.5 w-3.5 text-indigo-500" />
              <span>{tr('افزودن به گروه جدید', 'Add to new group')}</span>
            </button>

            {tabGroups.map((grp) => {
              const inThis = contextMenu.tab.groupId === grp.id;
              return (
                <button
                  key={grp.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onAssignTabToGroup(contextMenu.tab.id, grp.id);
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                        (TAB_GROUP_COLOR_CLASSES[grp.color] || TAB_GROUP_COLOR_CLASSES.indigo).dot
                      }`}
                    />
                    <span className="truncate">{grp.title}</span>
                  </span>
                  {inThis && <Check className="h-3 w-3 shrink-0 text-indigo-600" />}
                </button>
              );
            })}

            {contextMenu.tab.groupId && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onAssignTabToGroup(contextMenu.tab.id, null);
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <FolderMinus className="h-3.5 w-3.5" />
                <span>{tr('خارج کردن از گروه', 'Remove from group')}</span>
              </button>
            )}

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
            </div>,
            document.body
          )}
      </aside>
    </>
  );
}

