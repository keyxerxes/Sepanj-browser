import type {
  BrowserLanguage,
  BrowserPersistedState,
  BrowserTab,
  ClosedTabEntry,
  PreviousSessionSnapshot,
  SavedSessionSnapshot,
  StartupSessionMode,
  TabGroupItem,
} from '../types/browser';
import { createNewTab } from './browserEngine';
import {
  DEFAULT_WORKSPACE_ID,
  GUEST_WORKSPACE_ID,
  switchWorkspaceState,
} from './workspaceEngine';
import { getLocaleForLanguage, localizePair } from '../i18n';

export const MAX_CLOSED_TABS = 25;
export const MAX_SAVED_SESSIONS = 30;

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function isMeaningfulSessionTab(tab?: Partial<BrowserTab> | null): boolean {
  if (!tab || typeof tab.url !== 'string') return false;
  const cleanUrl = tab.url.trim();
  if (!cleanUrl) return false;
  if (cleanUrl === 'sepanj://newtab') {
    return Array.isArray(tab.history) && tab.history.length > 1;
  }
  return true;
}

export function cloneTabForSnapshot(tab: BrowserTab): BrowserTab {
  return {
    ...tab,
    loading: false,
    sleeping: false,
    history: Array.isArray(tab.history) && tab.history.length > 0 ? [...tab.history] : [tab.url],
    historyIndex:
      typeof tab.historyIndex === 'number' && tab.historyIndex >= 0
        ? Math.min(tab.historyIndex, Math.max(0, (tab.history?.length || 1) - 1))
        : 0,
    zoom: typeof tab.zoom === 'number' ? tab.zoom : 1,
    lastActiveAt: typeof tab.lastActiveAt === 'number' ? tab.lastActiveAt : Date.now(),
  };
}

export function sanitizeStartupMode(mode?: unknown): StartupSessionMode {
  return mode === 'restore-auto' ? 'restore-auto' : 'clean-with-restore';
}

export function sanitizeClosedTabs(raw: unknown): ClosedTabEntry[] {
  if (!Array.isArray(raw)) return [];
  const list: ClosedTabEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const entry = item as Partial<ClosedTabEntry>;
    if (!entry.tab || typeof entry.tab.url !== 'string') continue;
    if (entry.workspaceId === GUEST_WORKSPACE_ID) continue;
    list.push({
      id: typeof entry.id === 'string' && entry.id ? entry.id : makeId('closed'),
      tab: cloneTabForSnapshot(entry.tab),
      closedAt: typeof entry.closedAt === 'number' ? entry.closedAt : Date.now(),
      workspaceId:
        typeof entry.workspaceId === 'string' && entry.workspaceId
          ? entry.workspaceId
          : DEFAULT_WORKSPACE_ID,
      groupSnapshot: entry.groupSnapshot ? { ...entry.groupSnapshot } : undefined,
    });
    if (list.length >= MAX_CLOSED_TABS) break;
  }
  return list;
}

export function sanitizePreviousSession(raw: unknown): PreviousSessionSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const snap = raw as Partial<PreviousSessionSnapshot>;
  if (!Array.isArray(snap.tabs) || snap.tabs.length === 0) return null;
  if (snap.workspaceId === GUEST_WORKSPACE_ID) return null;
  const cleanTabs = snap.tabs
    .filter((t): t is BrowserTab => Boolean(t && typeof t.url === 'string'))
    .map(cloneTabForSnapshot);
  if (cleanTabs.length === 0) return null;
  const workspaceId =
    typeof snap.workspaceId === 'string' && snap.workspaceId
      ? snap.workspaceId
      : DEFAULT_WORKSPACE_ID;
  const activeExists = cleanTabs.some((t) => t.id === snap.activeTabId);
  const splitExists = snap.splitTabId && cleanTabs.some((t) => t.id === snap.splitTabId);
  const cleanGroups = Array.isArray(snap.tabGroups)
    ? snap.tabGroups.map((g) => ({ ...g, workspaceId }))
    : [];

  return {
    id: typeof snap.id === 'string' && snap.id ? snap.id : makeId('prev-session'),
    savedAt: typeof snap.savedAt === 'number' ? snap.savedAt : Date.now(),
    workspaceId,
    tabs: cleanTabs,
    activeTabId: activeExists ? (snap.activeTabId as string) : cleanTabs[0].id,
    splitTabId: splitExists ? (snap.splitTabId as string) : null,
    tabGroups: cleanGroups,
    dismissed: Boolean(snap.dismissed),
  };
}

export function sanitizeSavedSessions(raw: unknown): SavedSessionSnapshot[] {
  if (!Array.isArray(raw)) return [];
  const out: SavedSessionSnapshot[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const snap = item as Partial<SavedSessionSnapshot>;
    if (!Array.isArray(snap.tabs) || snap.tabs.length === 0) continue;
    const cleanTabs = snap.tabs
      .filter((t): t is BrowserTab => Boolean(t && typeof t.url === 'string'))
      .map(cloneTabForSnapshot);
    if (cleanTabs.length === 0) continue;
    const workspaceId =
      typeof snap.workspaceId === 'string' && snap.workspaceId && snap.workspaceId !== GUEST_WORKSPACE_ID
        ? snap.workspaceId
        : DEFAULT_WORKSPACE_ID;
    out.push({
      id: typeof snap.id === 'string' && snap.id ? snap.id : makeId('session'),
      name: typeof snap.name === 'string' && snap.name.trim() ? snap.name.trim() : 'Session',
      createdAt: typeof snap.createdAt === 'number' ? snap.createdAt : Date.now(),
      workspaceId,
      tabs: cleanTabs,
      tabGroups: Array.isArray(snap.tabGroups)
        ? snap.tabGroups.map((g) => ({ ...g, workspaceId }))
        : [],
    });
    if (out.length >= MAX_SAVED_SESSIONS) break;
  }
  return out;
}

/**
 * Resolves startup session behavior:
 * - 'clean-with-restore' (default): archives the previous non-guest meaningful tabs into `previousSession`
 *   and opens a clean single New Tab so closed tabs never auto-reopen unexpectedly, while giving the user
 *   a prominent one-click Restore button.
 * - 'restore-auto': keeps open tabs immediately on startup.
 */
export function prepareStartupSessionState(
  hydratedState: BrowserPersistedState,
  lang: BrowserLanguage
): BrowserPersistedState {
  const startupMode = sanitizeStartupMode(hydratedState.startupMode);
  const closedTabs = sanitizeClosedTabs(hydratedState.closedTabs);
  const savedSessions = sanitizeSavedSessions(hydratedState.savedSessions);
  const existingPrevious = sanitizePreviousSession(hydratedState.previousSession);

  if (startupMode === 'restore-auto') {
    return {
      ...hydratedState,
      startupMode,
      closedTabs,
      savedSessions,
      previousSession: existingPrevious && !existingPrevious.dismissed ? existingPrevious : null,
    };
  }

  const activeWsId = hydratedState.activeWorkspaceId || DEFAULT_WORKSPACE_ID;
  const isGuestSession = activeWsId === GUEST_WORKSPACE_ID;
  const clearOnExit = Boolean(hydratedState.privacy?.clearDataOnExit);

  let nextPreviousSession: PreviousSessionSnapshot | null =
    existingPrevious && !existingPrevious.dismissed ? existingPrevious : null;

  if (!isGuestSession && !clearOnExit) {
    const meaningfulTabs = hydratedState.tabs.filter(isMeaningfulSessionTab);
    if (meaningfulTabs.length > 0) {
      const usedGroupIds = new Set(
        meaningfulTabs.map((t) => t.groupId).filter((id): id is string => Boolean(id))
      );
      const matchingGroups = (hydratedState.tabGroups || [])
        .filter((g) => usedGroupIds.has(g.id))
        .map((g) => ({ ...g, workspaceId: activeWsId }));

      const activeTabValid = meaningfulTabs.some((t) => t.id === hydratedState.activeTabId)
        ? hydratedState.activeTabId
        : meaningfulTabs[0].id;
      const splitTabValid =
        hydratedState.splitTabId &&
        hydratedState.splitTabId !== activeTabValid &&
        meaningfulTabs.some((t) => t.id === hydratedState.splitTabId)
          ? hydratedState.splitTabId
          : null;

      nextPreviousSession = {
        id: makeId('prev-session'),
        savedAt: Date.now(),
        workspaceId: activeWsId,
        tabs: meaningfulTabs.map(cloneTabForSnapshot),
        activeTabId: activeTabValid,
        splitTabId: splitTabValid,
        tabGroups: matchingGroups,
        dismissed: false,
      };
    }
  } else if (clearOnExit) {
    nextPreviousSession = null;
  }

  // Ensure Guest session never stays active across restarts
  const baseState =
    isGuestSession && (hydratedState.workspaces || []).some((w) => w.id === DEFAULT_WORKSPACE_ID)
      ? switchWorkspaceState(hydratedState, DEFAULT_WORKSPACE_ID, lang)
      : hydratedState;

  const cleanTab = createNewTab(
    'sepanj://newtab',
    localizePair('تب جدید', 'New Tab', lang),
    false
  );

  return {
    ...baseState,
    startupMode,
    tabs: [cleanTab],
    activeTabId: cleanTab.id,
    splitTabId: null,
    tabGroups: [],
    previousSession: nextPreviousSession,
    closedTabs: clearOnExit ? [] : closedTabs,
    savedSessions,
  };
}

export function pushClosedTab(
  closedTabs: ClosedTabEntry[] | undefined,
  tab: BrowserTab,
  workspaceId: string,
  tabGroups: TabGroupItem[] | undefined,
  closedAt = Date.now()
): ClosedTabEntry[] {
  const existing = sanitizeClosedTabs(closedTabs);
  if (workspaceId === GUEST_WORKSPACE_ID || !isMeaningfulSessionTab(tab)) {
    return existing;
  }
  const matchedGroup = tab.groupId
    ? (tabGroups || []).find((g) => g.id === tab.groupId)
    : undefined;
  const entry: ClosedTabEntry = {
    id: makeId('closed'),
    tab: cloneTabForSnapshot(tab),
    closedAt,
    workspaceId: workspaceId || DEFAULT_WORKSPACE_ID,
    groupSnapshot: matchedGroup
      ? {
          id: matchedGroup.id,
          title: matchedGroup.title,
          color: matchedGroup.color,
          collapsed: false,
        }
      : undefined,
  };
  return [entry, ...existing].slice(0, MAX_CLOSED_TABS);
}

export function pushClosedTabsBatch(
  closedTabs: ClosedTabEntry[] | undefined,
  tabs: BrowserTab[],
  workspaceId: string,
  tabGroups: TabGroupItem[] | undefined,
  closedAt = Date.now()
): ClosedTabEntry[] {
  let next = sanitizeClosedTabs(closedTabs);
  // Push in order so the last one pushed ends up at top, or reverse so first tab is easily accessible
  for (let i = tabs.length - 1; i >= 0; i--) {
    next = pushClosedTab(next, tabs[i], workspaceId, tabGroups, closedAt + i);
  }
  return next;
}

export function reopenClosedTabInState(
  state: BrowserPersistedState,
  lang: BrowserLanguage,
  entryId?: string
): {
  nextState: BrowserPersistedState;
  reopenedTab: BrowserTab | null;
  closedElectronTabIds: string[];
} {
  const currentList = sanitizeClosedTabs(state.closedTabs);
  if (currentList.length === 0) {
    return { nextState: state, reopenedTab: null, closedElectronTabIds: [] };
  }

  const targetIdx = entryId ? currentList.findIndex((e) => e.id === entryId) : 0;
  if (targetIdx < 0) {
    return { nextState: state, reopenedTab: null, closedElectronTabIds: [] };
  }

  const entry = currentList[targetIdx];
  const remainingTrash = currentList.filter((_, idx) => idx !== targetIdx);

  let workingState: BrowserPersistedState = state;
  const closedElectronTabIds: string[] = [];

  const targetWorkspaceExists = (state.workspaces || []).some(
    (w) => w.id === entry.workspaceId && !w.isGuest
  );
  const currentWsId = state.activeWorkspaceId || DEFAULT_WORKSPACE_ID;

  if (targetWorkspaceExists && entry.workspaceId !== currentWsId) {
    for (const t of state.tabs) {
      closedElectronTabIds.push(t.id);
    }
    workingState = switchWorkspaceState(state, entry.workspaceId, lang);
  }

  const resolvedWsId = workingState.activeWorkspaceId || DEFAULT_WORKSPACE_ID;
  const nextGroups = [...(workingState.tabGroups || [])];
  let resolvedGroupId = entry.tab.groupId;

  if (resolvedGroupId) {
    const groupExists = nextGroups.some((g) => g.id === resolvedGroupId);
    if (!groupExists) {
      if (entry.groupSnapshot) {
        nextGroups.push({
          ...entry.groupSnapshot,
          collapsed: false,
          workspaceId: resolvedWsId,
        });
      } else {
        resolvedGroupId = undefined;
      }
    } else {
      // Uncollapse target group so reopened tab is visible
      for (let i = 0; i < nextGroups.length; i++) {
        if (nextGroups[i].id === resolvedGroupId && nextGroups[i].collapsed) {
          nextGroups[i] = { ...nextGroups[i], collapsed: false };
        }
      }
    }
  }

  const freshTab: BrowserTab = {
    ...cloneTabForSnapshot(entry.tab),
    id: makeId('tab'),
    groupId: resolvedGroupId,
    lastActiveAt: Date.now(),
  };

  return {
    nextState: {
      ...workingState,
      tabs: [...workingState.tabs, freshTab],
      activeTabId: freshTab.id,
      tabGroups: nextGroups,
      closedTabs: remainingTrash,
    },
    reopenedTab: freshTab,
    closedElectronTabIds,
  };
}

function hydrateTabsWithFreshIds(
  sourceTabs: BrowserTab[],
  sourceGroups: TabGroupItem[],
  targetWorkspaceId: string,
  oldActiveTabId?: string,
  oldSplitTabId?: string | null
): {
  tabs: BrowserTab[];
  groups: TabGroupItem[];
  activeTabId: string;
  splitTabId: string | null;
} {
  const groupIdMap = new Map<string, string>();
  const freshGroups: TabGroupItem[] = sourceGroups.map((g) => {
    const newGid = makeId('grp');
    groupIdMap.set(g.id, newGid);
    return {
      ...g,
      id: newGid,
      workspaceId: targetWorkspaceId,
      collapsed: false,
    };
  });

  const tabIdMap = new Map<string, string>();
  const freshTabs: BrowserTab[] = sourceTabs.map((t) => {
    const newTid = makeId('tab');
    tabIdMap.set(t.id, newTid);
    return {
      ...cloneTabForSnapshot(t),
      id: newTid,
      groupId: t.groupId ? groupIdMap.get(t.groupId) : undefined,
      lastActiveAt: Date.now(),
    };
  });

  const activeTabId =
    (oldActiveTabId && tabIdMap.get(oldActiveTabId)) || freshTabs[0]?.id || '';
  const splitCandidate = oldSplitTabId ? tabIdMap.get(oldSplitTabId) || null : null;
  const splitTabId =
    splitCandidate && splitCandidate !== activeTabId ? splitCandidate : null;

  return { tabs: freshTabs, groups: freshGroups, activeTabId, splitTabId };
}

export function restorePreviousSessionInState(
  state: BrowserPersistedState,
  lang: BrowserLanguage
): {
  nextState: BrowserPersistedState;
  restoredTabs: BrowserTab[];
  closedElectronTabIds: string[];
} {
  const prevSnap = sanitizePreviousSession(state.previousSession);
  if (!prevSnap || prevSnap.tabs.length === 0) {
    return { nextState: state, restoredTabs: [], closedElectronTabIds: [] };
  }

  let workingState = state;
  const closedElectronTabIds: string[] = [];
  const currentWsId = state.activeWorkspaceId || DEFAULT_WORKSPACE_ID;
  const targetWsExists = (state.workspaces || []).some(
    (w) => w.id === prevSnap.workspaceId && !w.isGuest
  );

  if (targetWsExists && prevSnap.workspaceId !== currentWsId) {
    for (const t of state.tabs) {
      closedElectronTabIds.push(t.id);
    }
    workingState = switchWorkspaceState(state, prevSnap.workspaceId, lang);
  }

  const targetWsId = workingState.activeWorkspaceId || DEFAULT_WORKSPACE_ID;
  const hydrated = hydrateTabsWithFreshIds(
    prevSnap.tabs,
    prevSnap.tabGroups,
    targetWsId,
    prevSnap.activeTabId,
    prevSnap.splitTabId
  );

  const onlySingleBlankNewTab =
    workingState.tabs.length === 1 && !isMeaningfulSessionTab(workingState.tabs[0]);

  const nextTabs = onlySingleBlankNewTab
    ? hydrated.tabs
    : [...workingState.tabs, ...hydrated.tabs];
  const nextGroups = onlySingleBlankNewTab
    ? hydrated.groups
    : [...(workingState.tabGroups || []), ...hydrated.groups];

  return {
    nextState: {
      ...workingState,
      tabs: nextTabs,
      tabGroups: nextGroups,
      activeTabId: hydrated.activeTabId,
      splitTabId: onlySingleBlankNewTab ? hydrated.splitTabId : workingState.splitTabId,
      previousSession: null,
    },
    restoredTabs: hydrated.tabs,
    closedElectronTabIds,
  };
}

export function dismissPreviousSessionInState(
  state: BrowserPersistedState
): BrowserPersistedState {
  if (!state.previousSession) return state;
  return {
    ...state,
    previousSession: null,
  };
}

export function createSavedSessionInState(
  state: BrowserPersistedState,
  name: string,
  lang: BrowserLanguage
): { nextState: BrowserPersistedState; created: SavedSessionSnapshot | null } {
  const wsId = state.activeWorkspaceId || DEFAULT_WORKSPACE_ID;
  if (wsId === GUEST_WORKSPACE_ID) {
    return { nextState: state, created: null };
  }
  const meaningful = state.tabs.filter(isMeaningfulSessionTab);
  const sourceTabs = meaningful.length > 0 ? meaningful : state.tabs;
  if (sourceTabs.length === 0) {
    return { nextState: state, created: null };
  }
  const usedGroups = new Set(
    sourceTabs.map((t) => t.groupId).filter((id): id is string => Boolean(id))
  );
  const matchingGroups = (state.tabGroups || [])
    .filter((g) => usedGroups.has(g.id))
    .map((g) => ({ ...g, workspaceId: wsId }));

  const fallbackTime = new Date().toLocaleTimeString(getLocaleForLanguage(lang), {
    hour: '2-digit',
    minute: '2-digit',
  });
  const cleanName =
    name.trim() ||
    localizePair(`نشست ذخیره شده (${fallbackTime})`, `Saved Session (${fallbackTime})`, lang);

  const created: SavedSessionSnapshot = {
    id: makeId('session'),
    name: cleanName,
    createdAt: Date.now(),
    workspaceId: wsId,
    tabs: sourceTabs.map(cloneTabForSnapshot),
    tabGroups: matchingGroups,
  };

  const existing = sanitizeSavedSessions(state.savedSessions);
  return {
    nextState: {
      ...state,
      savedSessions: [created, ...existing].slice(0, MAX_SAVED_SESSIONS),
    },
    created,
  };
}

export function restoreSavedSessionInState(
  state: BrowserPersistedState,
  sessionId: string,
  mode: 'replace' | 'merge',
  lang: BrowserLanguage
): {
  nextState: BrowserPersistedState;
  restoredTabs: BrowserTab[];
  closedElectronTabIds: string[];
} {
  const list = sanitizeSavedSessions(state.savedSessions);
  const target = list.find((s) => s.id === sessionId);
  if (!target || target.tabs.length === 0) {
    return { nextState: state, restoredTabs: [], closedElectronTabIds: [] };
  }

  let workingState = state;
  const closedElectronTabIds: string[] = [];
  const currentWsId = state.activeWorkspaceId || DEFAULT_WORKSPACE_ID;

  // Never restore inside ephemeral Guest mode; jump to target workspace or Personal
  if (currentWsId === GUEST_WORKSPACE_ID) {
    const fallbackWsId = (state.workspaces || []).some(
      (w) => w.id === target.workspaceId && !w.isGuest
    )
      ? target.workspaceId
      : DEFAULT_WORKSPACE_ID;
    for (const t of state.tabs) closedElectronTabIds.push(t.id);
    workingState = switchWorkspaceState(state, fallbackWsId, lang);
  }

  const resolvedWsId = workingState.activeWorkspaceId || DEFAULT_WORKSPACE_ID;
  const hydrated = hydrateTabsWithFreshIds(
    target.tabs,
    target.tabGroups,
    resolvedWsId
  );

  const onlySingleBlankNewTab =
    workingState.tabs.length === 1 && !isMeaningfulSessionTab(workingState.tabs[0]);

  if (mode === 'replace' || onlySingleBlankNewTab) {
    if (mode === 'replace') {
      for (const t of workingState.tabs) {
        if (!closedElectronTabIds.includes(t.id)) {
          closedElectronTabIds.push(t.id);
        }
      }
    }
    const pinnedKept =
      mode === 'replace' ? workingState.tabs.filter((t) => t.pinned) : [];
    return {
      nextState: {
        ...workingState,
        tabs: [...pinnedKept, ...hydrated.tabs],
        tabGroups: mode === 'replace' ? hydrated.groups : [...(workingState.tabGroups || []), ...hydrated.groups],
        activeTabId: hydrated.activeTabId,
        splitTabId: null,
      },
      restoredTabs: hydrated.tabs,
      closedElectronTabIds:
        mode === 'replace'
          ? closedElectronTabIds.filter((id) => !pinnedKept.some((p) => p.id === id))
          : closedElectronTabIds,
    };
  }

  return {
    nextState: {
      ...workingState,
      tabs: [...workingState.tabs, ...hydrated.tabs],
      tabGroups: [...(workingState.tabGroups || []), ...hydrated.groups],
      activeTabId: hydrated.activeTabId,
    },
    restoredTabs: hydrated.tabs,
    closedElectronTabIds,
  };
}

export function deleteSavedSessionInState(
  state: BrowserPersistedState,
  sessionId: string
): BrowserPersistedState {
  const existing = sanitizeSavedSessions(state.savedSessions);
  return {
    ...state,
    savedSessions: existing.filter((s) => s.id !== sessionId),
  };
}

export interface ScreenWorkAreaRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Computes compact corner bounds for the Always-on-Top mini floating window
 * clamped strictly inside the display's usable workArea.
 */
export function computeMiniWindowBounds(
  workArea: ScreenWorkAreaRect,
  desiredWidth = 520,
  desiredHeight = 380,
  margin = 20
): { x: number; y: number; width: number; height: number } {
  const maxW = Math.max(360, workArea.width - margin * 2);
  const maxH = Math.max(260, workArea.height - margin * 2);
  const width = Math.min(Math.max(360, Math.round(desiredWidth)), maxW);
  const height = Math.min(Math.max(260, Math.round(desiredHeight)), maxH);
  const x = Math.round(workArea.x + workArea.width - width - margin);
  const y = Math.round(workArea.y + workArea.height - height - margin);
  return { x, y, width, height };
}
