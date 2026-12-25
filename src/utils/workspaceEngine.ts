import type {
  BrowserLanguage,
  BrowserPersistedState,
  BrowserTab,
  TabGroupColor,
  TabGroupItem,
  WorkspaceColor,
  WorkspaceIcon,
  WorkspaceItem,
  WorkspaceSnapshot,
} from '../types/browser';
import { createNewTab, DEFAULT_BOOKMARKS } from './browserEngine';
import { localizePair } from '../i18n';

export const DEFAULT_WORKSPACE_ID = 'ws-default';
export const GUEST_WORKSPACE_ID = 'ws-guest';

export const WORKSPACE_COLOR_CLASSES: Record<
  WorkspaceColor,
  { dot: string; badge: string; ring: string; softBg: string }
> = {
  indigo: {
    dot: 'bg-indigo-500',
    badge: 'bg-indigo-600 text-white',
    ring: 'ring-indigo-500/40',
    softBg: 'bg-indigo-50/80 dark:bg-indigo-950/35 text-indigo-700 dark:text-indigo-300',
  },
  emerald: {
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-600 text-white',
    ring: 'ring-emerald-500/40',
    softBg: 'bg-emerald-50/80 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300',
  },
  amber: {
    dot: 'bg-amber-500',
    badge: 'bg-amber-600 text-white',
    ring: 'ring-amber-500/40',
    softBg: 'bg-amber-50/80 dark:bg-amber-950/35 text-amber-700 dark:text-amber-300',
  },
  rose: {
    dot: 'bg-rose-500',
    badge: 'bg-rose-600 text-white',
    ring: 'ring-rose-500/40',
    softBg: 'bg-rose-50/80 dark:bg-rose-950/35 text-rose-700 dark:text-rose-300',
  },
  sky: {
    dot: 'bg-sky-500',
    badge: 'bg-sky-600 text-white',
    ring: 'ring-sky-500/40',
    softBg: 'bg-sky-50/80 dark:bg-sky-950/35 text-sky-700 dark:text-sky-300',
  },
  violet: {
    dot: 'bg-violet-500',
    badge: 'bg-violet-600 text-white',
    ring: 'ring-violet-500/40',
    softBg: 'bg-violet-50/80 dark:bg-violet-950/35 text-violet-700 dark:text-violet-300',
  },
};

export const TAB_GROUP_COLOR_CLASSES: Record<
  TabGroupColor,
  { dot: string; guide: string; headerBg: string; text: string }
> = {
  indigo: {
    dot: 'bg-indigo-500',
    guide: 'bg-indigo-400/75 dark:bg-indigo-500/70',
    headerBg: 'bg-indigo-50/70 dark:bg-indigo-950/30 hover:bg-indigo-100/70 dark:hover:bg-indigo-950/50',
    text: 'text-indigo-800 dark:text-indigo-200',
  },
  emerald: {
    dot: 'bg-emerald-500',
    guide: 'bg-emerald-400/75 dark:bg-emerald-500/70',
    headerBg: 'bg-emerald-50/70 dark:bg-emerald-950/30 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/50',
    text: 'text-emerald-800 dark:text-emerald-200',
  },
  amber: {
    dot: 'bg-amber-500',
    guide: 'bg-amber-400/75 dark:bg-amber-500/70',
    headerBg: 'bg-amber-50/70 dark:bg-amber-950/30 hover:bg-amber-100/70 dark:hover:bg-amber-950/50',
    text: 'text-amber-800 dark:text-amber-200',
  },
  rose: {
    dot: 'bg-rose-500',
    guide: 'bg-rose-400/75 dark:bg-rose-500/70',
    headerBg: 'bg-rose-50/70 dark:bg-rose-950/30 hover:bg-rose-100/70 dark:hover:bg-rose-950/50',
    text: 'text-rose-800 dark:text-rose-200',
  },
  sky: {
    dot: 'bg-sky-500',
    guide: 'bg-sky-400/75 dark:bg-sky-500/70',
    headerBg: 'bg-sky-50/70 dark:bg-sky-950/30 hover:bg-sky-100/70 dark:hover:bg-sky-950/50',
    text: 'text-sky-800 dark:text-sky-200',
  },
  violet: {
    dot: 'bg-violet-500',
    guide: 'bg-violet-400/75 dark:bg-violet-500/70',
    headerBg: 'bg-violet-50/70 dark:bg-violet-950/30 hover:bg-violet-100/70 dark:hover:bg-violet-950/50',
    text: 'text-violet-800 dark:text-violet-200',
  },
  slate: {
    dot: 'bg-slate-500',
    guide: 'bg-slate-400/75 dark:bg-slate-500/70',
    headerBg: 'bg-slate-200/60 dark:bg-slate-800/70 hover:bg-slate-200 dark:hover:bg-slate-800',
    text: 'text-slate-800 dark:text-slate-200',
  },
};

export function createDefaultWorkspaces(lang: BrowserLanguage = 'fa'): WorkspaceItem[] {
  const baseTs = 1700000000000;
  return [
    {
      id: DEFAULT_WORKSPACE_ID,
      name: localizePair('شخصی (اصلی)', 'Personal', lang),
      color: 'indigo',
      icon: 'user',
      createdAt: baseTs,
    },
    {
      id: 'ws-study',
      name: localizePair('دانشگاه و کلاس', 'University', lang),
      color: 'emerald',
      icon: 'graduation',
      createdAt: baseTs + 1,
    },
    {
      id: 'ws-work',
      name: localizePair('کار و پروژه', 'Work', lang),
      color: 'amber',
      icon: 'briefcase',
      createdAt: baseTs + 2,
    },
    {
      id: GUEST_WORKSPACE_ID,
      name: localizePair('میهمان (ناشناس)', 'Guest (Ephemeral)', lang),
      color: 'rose',
      icon: 'shield',
      isGuest: true,
      createdAt: baseTs + 3,
    },
  ];
}

/**
 * Resolves the Electron Chromium session partition string for a workspace.
 * - Default workspace returns undefined (uses Electron defaultSession so existing sessions & extensions remain untouched).
 * - Guest workspace uses an in-memory partition (no "persist:" prefix), automatically wiped on exit.
 * - Persistent profiles use "persist:sepanj-<id>" for true cookie/storage/login isolation across accounts.
 */
export function getElectronPartitionForWorkspace(workspace?: WorkspaceItem | null): string | undefined {
  if (!workspace || workspace.id === DEFAULT_WORKSPACE_ID) return undefined;
  if (workspace.isGuest || workspace.id === GUEST_WORKSPACE_ID) {
    return `sepanj-${workspace.id}`;
  }
  const cleanId = workspace.id.replace(/[^a-zA-Z0-9_-]/g, '');
  return `persist:sepanj-${cleanId || 'custom'}`;
}

export function createFreshWorkspaceSnapshot(
  lang: BrowserLanguage = 'fa',
  isGuest = false
): WorkspaceSnapshot {
  const initialTab = createNewTab(
    'sepanj://newtab',
    localizePair('تب جدید', 'New Tab', lang),
    false
  );
  return {
    tabs: [initialTab],
    activeTabId: initialTab.id,
    splitTabId: null,
    bookmarks: isGuest ? [] : [...DEFAULT_BOOKMARKS],
    history: [],
    tabGroups: [],
  };
}

export function hydrateWorkspaceFields(
  state: BrowserPersistedState,
  lang: BrowserLanguage = 'fa'
): BrowserPersistedState {
  const defaults = createDefaultWorkspaces(lang);
  const existingWorkspaces =
    Array.isArray(state.workspaces) && state.workspaces.length > 0 ? state.workspaces : defaults;

  const hasDefault = existingWorkspaces.some((w) => w.id === DEFAULT_WORKSPACE_ID);
  const workspaces = hasDefault ? existingWorkspaces : [defaults[0], ...existingWorkspaces];

  const activeWorkspaceId =
    state.activeWorkspaceId && workspaces.some((w) => w.id === state.activeWorkspaceId)
      ? state.activeWorkspaceId
      : DEFAULT_WORKSPACE_ID;

  // On fresh startup, ensure ephemeral guest snapshots are not resurrected from disk if guest was active
  const snapshots = { ...(state.workspaceSnapshots || {}) };
  for (const ws of workspaces) {
    if (ws.isGuest && snapshots[ws.id]) {
      delete snapshots[ws.id];
    }
  }

  return {
    ...state,
    workspaces,
    activeWorkspaceId,
    workspaceSnapshots: snapshots,
    tabGroups: Array.isArray(state.tabGroups) ? state.tabGroups : [],
  };
}

export function switchWorkspaceState(
  state: BrowserPersistedState,
  targetWorkspaceId: string,
  lang: BrowserLanguage = 'fa'
): BrowserPersistedState {
  const hydrated = hydrateWorkspaceFields(state, lang);
  const workspaces = hydrated.workspaces || [];
  const currentId = hydrated.activeWorkspaceId || DEFAULT_WORKSPACE_ID;
  if (currentId === targetWorkspaceId) return hydrated;

  const targetWs = workspaces.find((w) => w.id === targetWorkspaceId);
  if (!targetWs) return hydrated;

  const currentWs = workspaces.find((w) => w.id === currentId);
  const nextSnapshots: Record<string, WorkspaceSnapshot> = {
    ...(hydrated.workspaceSnapshots || {}),
  };

  // Persist outgoing workspace snapshot (unless it's a Guest ephemeral profile)
  if (!currentWs?.isGuest) {
    nextSnapshots[currentId] = {
      tabs: hydrated.tabs,
      activeTabId: hydrated.activeTabId,
      splitTabId: hydrated.splitTabId,
      bookmarks: hydrated.bookmarks,
      history: hydrated.history,
      tabGroups: hydrated.tabGroups || [],
    };
  } else {
    delete nextSnapshots[currentId];
  }

  const incoming =
    !targetWs.isGuest && nextSnapshots[targetWorkspaceId]?.tabs?.length
      ? nextSnapshots[targetWorkspaceId]
      : createFreshWorkspaceSnapshot(lang, Boolean(targetWs.isGuest));

  const validActive = incoming.tabs.some((t) => t.id === incoming.activeTabId)
    ? incoming.activeTabId
    : incoming.tabs[0].id;
  const validSplit =
    incoming.splitTabId &&
    incoming.splitTabId !== validActive &&
    incoming.tabs.some((t) => t.id === incoming.splitTabId)
      ? incoming.splitTabId
      : null;

  return {
    ...hydrated,
    activeWorkspaceId: targetWorkspaceId,
    tabs: incoming.tabs,
    activeTabId: validActive,
    splitTabId: validSplit,
    bookmarks: incoming.bookmarks,
    history: incoming.history,
    tabGroups: (incoming.tabGroups || []).filter((g) => g.workspaceId === targetWorkspaceId),
    workspaceSnapshots: nextSnapshots,
  };
}

export function createWorkspaceInState(
  state: BrowserPersistedState,
  input: { name: string; color: WorkspaceColor; icon: WorkspaceIcon; isGuest?: boolean },
  lang: BrowserLanguage = 'fa',
  switchImmediately = true
): { nextState: BrowserPersistedState; created: WorkspaceItem } {
  const hydrated = hydrateWorkspaceFields(state, lang);
  const id = `ws-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const cleanName = input.name.trim() || localizePair('فضای کاری جدید', 'New Workspace', lang);
  const created: WorkspaceItem = {
    id,
    name: cleanName.slice(0, 32),
    color: input.color,
    icon: input.icon,
    isGuest: Boolean(input.isGuest),
    createdAt: Date.now(),
  };

  const withAdded: BrowserPersistedState = {
    ...hydrated,
    workspaces: [...(hydrated.workspaces || []), created],
    workspaceSnapshots: {
      ...(hydrated.workspaceSnapshots || {}),
      [id]: createFreshWorkspaceSnapshot(lang, Boolean(input.isGuest)),
    },
  };

  return {
    nextState: switchImmediately ? switchWorkspaceState(withAdded, id, lang) : withAdded,
    created,
  };
}

export function updateWorkspaceInState(
  state: BrowserPersistedState,
  workspaceId: string,
  patch: Partial<Pick<WorkspaceItem, 'name' | 'color' | 'icon'>>,
  lang: BrowserLanguage = 'fa'
): BrowserPersistedState {
  const hydrated = hydrateWorkspaceFields(state, lang);
  return {
    ...hydrated,
    workspaces: (hydrated.workspaces || []).map((w) =>
      w.id === workspaceId
        ? {
            ...w,
            ...(patch.name !== undefined && patch.name.trim()
              ? { name: patch.name.trim().slice(0, 32) }
              : {}),
            ...(patch.color ? { color: patch.color } : {}),
            ...(patch.icon ? { icon: patch.icon } : {}),
          }
        : w
    ),
  };
}

export function deleteWorkspaceInState(
  state: BrowserPersistedState,
  workspaceId: string,
  lang: BrowserLanguage = 'fa'
): { nextState: BrowserPersistedState; closedTabIds: string[] } {
  if (workspaceId === DEFAULT_WORKSPACE_ID) {
    return { nextState: state, closedTabIds: [] };
  }
  const hydrated = hydrateWorkspaceFields(state, lang);
  const currentId = hydrated.activeWorkspaceId || DEFAULT_WORKSPACE_ID;

  let working = hydrated;
  const closedTabIds: string[] = [];
  if (currentId === workspaceId) {
    closedTabIds.push(...working.tabs.map((t) => t.id));
    working = switchWorkspaceState(working, DEFAULT_WORKSPACE_ID, lang);
  } else {
    const snap = working.workspaceSnapshots?.[workspaceId];
    if (snap?.tabs) closedTabIds.push(...snap.tabs.map((t) => t.id));
  }

  const nextSnapshots = { ...(working.workspaceSnapshots || {}) };
  delete nextSnapshots[workspaceId];

  return {
    nextState: {
      ...working,
      workspaces: (working.workspaces || []).filter((w) => w.id !== workspaceId),
      workspaceSnapshots: nextSnapshots,
    },
    closedTabIds,
  };
}

// ============================================================================
// COLLAPSIBLE COLOR-CODED TAB GROUPS
// ============================================================================

export function createTabGroupInState(
  state: BrowserPersistedState,
  options: { title: string; color: TabGroupColor; tabId?: string },
  lang: BrowserLanguage = 'fa'
): { nextState: BrowserPersistedState; group: TabGroupItem } {
  const hydrated = hydrateWorkspaceFields(state, lang);
  const wsId = hydrated.activeWorkspaceId || DEFAULT_WORKSPACE_ID;
  const group: TabGroupItem = {
    id: `grp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    title: options.title.trim().slice(0, 28) || localizePair('گروه تب', 'Tab Group', lang),
    color: options.color,
    collapsed: false,
    workspaceId: wsId,
  };

  const nextTabs: BrowserTab[] = hydrated.tabs.map((t) =>
    options.tabId && t.id === options.tabId ? { ...t, groupId: group.id, pinned: false } : t
  );

  return {
    nextState: {
      ...hydrated,
      tabs: nextTabs,
      tabGroups: [...(hydrated.tabGroups || []), group],
    },
    group,
  };
}

export function assignTabToGroupInState(
  state: BrowserPersistedState,
  tabId: string,
  groupId: string | null
): BrowserPersistedState {
  return {
    ...state,
    tabs: state.tabs.map((t) => {
      if (t.id !== tabId) return t;
      if (!groupId) {
        const copy = { ...t };
        delete copy.groupId;
        return copy;
      }
      return { ...t, groupId, pinned: false };
    }),
  };
}

export function toggleTabGroupCollapsedInState(
  state: BrowserPersistedState,
  groupId: string
): BrowserPersistedState {
  return {
    ...state,
    tabGroups: (state.tabGroups || []).map((g) =>
      g.id === groupId ? { ...g, collapsed: !g.collapsed } : g
    ),
  };
}

export function updateTabGroupInState(
  state: BrowserPersistedState,
  groupId: string,
  patch: Partial<Pick<TabGroupItem, 'title' | 'color' | 'collapsed'>>
): BrowserPersistedState {
  return {
    ...state,
    tabGroups: (state.tabGroups || []).map((g) =>
      g.id === groupId
        ? {
            ...g,
            ...(patch.title !== undefined && patch.title.trim()
              ? { title: patch.title.trim().slice(0, 28) }
              : {}),
            ...(patch.color ? { color: patch.color } : {}),
            ...(typeof patch.collapsed === 'boolean' ? { collapsed: patch.collapsed } : {}),
          }
        : g
    ),
  };
}

export function ungroupTabGroupInState(
  state: BrowserPersistedState,
  groupId: string
): BrowserPersistedState {
  return {
    ...state,
    tabGroups: (state.tabGroups || []).filter((g) => g.id !== groupId),
    tabs: state.tabs.map((t) => {
      if (t.groupId !== groupId) return t;
      const copy = { ...t };
      delete copy.groupId;
      return copy;
    }),
  };
}

export function closeTabGroupInState(
  state: BrowserPersistedState,
  groupId: string,
  lang: BrowserLanguage = 'fa'
): { nextState: BrowserPersistedState; closedTabIds: string[] } {
  const closedTabIds = state.tabs.filter((t) => t.groupId === groupId).map((t) => t.id);
  const remainingTabs = state.tabs.filter((t) => t.groupId !== groupId);
  const nextGroups = (state.tabGroups || []).filter((g) => g.id !== groupId);

  if (remainingTabs.length === 0) {
    const fallback = createNewTab('sepanj://newtab', localizePair('تب جدید', 'New Tab', lang), false);
    return {
      nextState: {
        ...state,
        tabs: [fallback],
        activeTabId: fallback.id,
        splitTabId: null,
        tabGroups: nextGroups,
      },
      closedTabIds,
    };
  }

  const nextActive = remainingTabs.some((t) => t.id === state.activeTabId)
    ? state.activeTabId
    : remainingTabs[remainingTabs.length - 1].id;
  const nextSplit =
    state.splitTabId &&
    state.splitTabId !== nextActive &&
    remainingTabs.some((t) => t.id === state.splitTabId)
      ? state.splitTabId
      : null;

  return {
    nextState: {
      ...state,
      tabs: remainingTabs,
      activeTabId: nextActive,
      splitTabId: nextSplit,
      tabGroups: nextGroups,
    },
    closedTabIds,
  };
}
