import { useCallback, useRef } from 'react';
import { router, useFocusEffect, type Href } from 'expo-router';

type NavigationContainerLike = {
  isReady?: () => boolean;
  getRootState?: () => any;
  getCurrentRoute?: () => any;
};

type RouterMethod<K extends keyof typeof router> = (typeof router)[K];

const PUSH_COOLDOWN_MS = 650;
const BACK_COOLDOWN_MS = 450;
const REPLACE_COOLDOWN_MS = 500;

const INTERNAL_PARAM_KEYS = new Set([
  'screen',
  'params',
  'initial',
  '__EXPO_ROUTER_IS_PREVIEW_NAVIGATION__',
  '__EXPO_ROUTER_NO_ANIMATION__',
]);

let isInstalled = false;
let navigationContainerRef: NavigationContainerLike | null = null;
let trackedPathname = '/';

let lastPushAt = 0;
let lastBackAt = 0;
let lastReplaceAt = 0;
let lastReplaceKey = '';

function normalizePathnameString(rawPath: string): string {
  const withoutOrigin = rawPath.trim() || '/';
  const [pathOnly] = withoutOrigin.split('#');
  const [cleanPath] = (pathOnly || '/').split('?');
  const withoutGroups = cleanPath.replace(/\/\([^/]+\)/g, '');
  const collapsed = withoutGroups.replace(/\/+/g, '/');
  const withoutIndex = collapsed.replace(/\/index$/i, '') || '/';
  if (withoutIndex.length > 1 && withoutIndex.endsWith('/')) {
    return withoutIndex.slice(0, -1);
  }
  return withoutIndex.startsWith('/') ? withoutIndex : `/${withoutIndex}`;
}

function buildParamSignature(params: Record<string, any> | undefined): string {
  if (!params || typeof params !== 'object') {
    return '';
  }
  const entries = Object.keys(params)
    .filter((key) => !INTERNAL_PARAM_KEYS.has(key) && params[key] !== undefined && params[key] !== null && params[key] !== '')
    .sort()
    .map((key) => `${key}=${Array.isArray(params[key]) ? params[key].join(',') : String(params[key])}`);
  return entries.join('&');
}

function parseQueryString(query: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!query) return result;
  for (const part of query.split('&')) {
    if (!part) continue;
    const eqIdx = part.indexOf('=');
    const key = eqIdx >= 0 ? decodeURIComponent(part.slice(0, eqIdx)) : decodeURIComponent(part);
    const val = eqIdx >= 0 ? decodeURIComponent(part.slice(eqIdx + 1)) : '';
    if (key) result[key] = val;
  }
  return result;
}

function resolveDynamicPathAndRemainingParams(
  rawPathname: string,
  params?: Record<string, any>
): { resolvedPath: string; remainingParams: Record<string, any> } {
  const remaining: Record<string, any> = params ? { ...params } : {};
  const resolved = rawPathname.replace(/\[([^\]]+)\]/g, (fullMatch, token: string) => {
    const key = token.startsWith('...') ? token.slice(3) : token;
    if (remaining[key] !== undefined && remaining[key] !== null) {
      const value = Array.isArray(remaining[key])
        ? remaining[key].join('/')
        : String(remaining[key]);
      delete remaining[key];
      return value;
    }
    return fullMatch;
  });
  return { resolvedPath: resolved, remainingParams: remaining };
}

function extractRouteGroup(rawPathname: string): string | null {
  const match = rawPathname.match(/^\/?(\([^/]+\))(?:\/|$)/);
  return match ? match[1] : null;
}

interface NormalizedTarget {
  isExternal: boolean;
  pathname: string;
  paramSignature: string;
  fullKey: string;
  routeGroup: string | null;
}

function normalizeTarget(href: Href): NormalizedTarget {
  const rawString: string = typeof href === 'string' ? href : String(href?.pathname || '/');
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(rawString) || rawString.startsWith('//')) {
    return {
      isExternal: true,
      pathname: rawString,
      paramSignature: '',
      fullKey: rawString,
      routeGroup: null,
    };
  }

  let pathnamePart: string = rawString;
  let queryParams: Record<string, any> = {};

  if (typeof href === 'string') {
    const qIdx = rawString.indexOf('?');
    if (qIdx >= 0) {
      pathnamePart = rawString.slice(0, qIdx);
      queryParams = parseQueryString(rawString.slice(qIdx + 1));
    }
  } else if (href && typeof href === 'object') {
    queryParams = href.params ? { ...href.params } : {};
  }

  const routeGroup = extractRouteGroup(pathnamePart);
  const { resolvedPath, remainingParams } = resolveDynamicPathAndRemainingParams(pathnamePart, queryParams);
  const normalizedPath = normalizePathnameString(resolvedPath);
  const paramSignature = buildParamSignature(remainingParams);
  const fullKey = paramSignature ? `${normalizedPath}?${paramSignature}` : normalizedPath;

  return {
    isExternal: false,
    pathname: normalizedPath,
    paramSignature,
    fullKey,
    routeGroup,
  };
}

interface StackEntryInfo {
  normalizedPath: string;
  paramSignature: string;
  routeName: string;
}

interface InspectedState {
  topLeaf: StackEntryInfo | null;
  stackEntries: StackEntryInfo[];
  stackGroupNames: Set<string>;
}

function normalizeStackRoute(route: any): StackEntryInfo {
  const rawName = String(route?.name || 'index');
  const { resolvedPath, remainingParams } = resolveDynamicPathAndRemainingParams(
    rawName.startsWith('/') ? rawName : `/${rawName}`,
    route?.params
  );
  return {
    normalizedPath: normalizePathnameString(resolvedPath),
    paramSignature: buildParamSignature(remainingParams),
    routeName: rawName,
  };
}

function inspectRootState(rootState: any): InspectedState {
  const stackEntries: StackEntryInfo[] = [];
  const stackGroupNames = new Set<string>();
  let topLeaf: StackEntryInfo | null = null;

  let currentState = rootState;
  while (currentState && Array.isArray(currentState.routes) && currentState.routes.length > 0) {
    const activeIndex =
      typeof currentState.index === 'number' && currentState.routes[currentState.index]
        ? currentState.index
        : currentState.routes.length - 1;

    if (currentState.type === 'stack') {
      for (const route of currentState.routes) {
        if (!route?.name) continue;
        if (/^\([^/]+\)$/.test(route.name)) {
          stackGroupNames.add(route.name);
        } else {
          stackEntries.push(normalizeStackRoute(route));
        }
      }
    }

    const activeRoute = currentState.routes[activeIndex];
    if (!activeRoute) break;

    if (activeRoute.state && Array.isArray(activeRoute.state.routes) && activeRoute.state.routes.length > 0) {
      currentState = activeRoute.state;
    } else {
      topLeaf = normalizeStackRoute(activeRoute);
      break;
    }
  }

  return { topLeaf, stackEntries, stackGroupNames };
}

function matchesEntry(entry: StackEntryInfo, target: NormalizedTarget): boolean {
  if (entry.normalizedPath !== target.pathname) {
    return false;
  }
  if (!target.paramSignature) {
    return true;
  }
  return entry.paramSignature === target.paramSignature;
}

function isTargetTopScreen(inspected: InspectedState | null, target: NormalizedTarget): boolean {
  if (inspected?.topLeaf) {
    return matchesEntry(inspected.topLeaf, target);
  }
  return (
    trackedPathname === target.pathname &&
    !target.paramSignature
  );
}

function isTargetInEarlierStack(inspected: InspectedState | null, target: NormalizedTarget): boolean {
  if (!inspected) return false;
  if (inspected.topLeaf && matchesEntry(inspected.topLeaf, target)) {
    return false;
  }
  if (inspected.stackEntries.some((entry) => matchesEntry(entry, target))) {
    return true;
  }
  if (target.routeGroup && inspected.stackGroupNames.has(target.routeGroup)) {
    // Only navigate-back when target's parent navigator group (e.g. `(tab)`) sits underneath another stack screen
    if (inspected.topLeaf && inspected.stackEntries.length > 1) {
      const topEntry = inspected.stackEntries[inspected.stackEntries.length - 1];
      if (topEntry && !inspected.stackGroupNames.has(topEntry.routeName)) {
        return true;
      }
    }
  }
  return false;
}

function getInspectedState(): InspectedState | null {
  try {
    if (!navigationContainerRef?.getRootState) {
      return null;
    }
    if (typeof navigationContainerRef.isReady === 'function' && !navigationContainerRef.isReady()) {
      return null;
    }
    const state = navigationContainerRef.getRootState();
    return state ? inspectRootState(state) : null;
  } catch {
    return null;
  }
}

export function setNavigationGuardRef(ref: NavigationContainerLike | null): void {
  navigationContainerRef = ref;
}

export function syncCurrentNavigationPathname(pathname: string | null | undefined): void {
  if (typeof pathname === 'string' && pathname.length > 0) {
    trackedPathname = normalizePathnameString(pathname);
  }
}

export function installGlobalNavigationGuard(): void {
  if (isInstalled) {
    return;
  }
  isInstalled = true;

  const originalPush = router.push.bind(router) as RouterMethod<'push'>;
  const originalNavigate = router.navigate.bind(router) as RouterMethod<'navigate'>;
  const originalReplace = router.replace.bind(router) as RouterMethod<'replace'>;
  const originalBack = router.back.bind(router) as RouterMethod<'back'>;
  const originalDismiss = router.dismiss.bind(router) as RouterMethod<'dismiss'>;
  const originalDismissTo = router.dismissTo.bind(router) as RouterMethod<'dismissTo'>;
  const originalDismissAll = router.dismissAll.bind(router) as RouterMethod<'dismissAll'>;

  const routerMutable = router as unknown as {
    push: RouterMethod<'push'>;
    navigate: RouterMethod<'navigate'>;
    replace: RouterMethod<'replace'>;
    back: RouterMethod<'back'>;
    dismiss: RouterMethod<'dismiss'>;
    dismissTo: RouterMethod<'dismissTo'>;
    dismissAll: RouterMethod<'dismissAll'>;
  };

  routerMutable.push = ((href: Href, options?: any) => {
    const target = normalizeTarget(href);
    if (target.isExternal) {
      return originalPush(href, options);
    }

    const now = Date.now();
    if (now - lastPushAt < PUSH_COOLDOWN_MS) {
      return;
    }

    const inspected = getInspectedState();
    if (isTargetTopScreen(inspected, target)) {
      return;
    }

    lastPushAt = now;
    lastReplaceKey = '';

    if (isTargetInEarlierStack(inspected, target)) {
      return originalNavigate(href, options);
    }

    return originalPush(href, options);
  }) as RouterMethod<'push'>;

  routerMutable.navigate = ((href: Href, options?: any) => {
    const target = normalizeTarget(href);
    if (target.isExternal) {
      return originalNavigate(href, options);
    }

    const now = Date.now();
    if (now - lastPushAt < PUSH_COOLDOWN_MS) {
      return;
    }

    const inspected = getInspectedState();
    if (isTargetTopScreen(inspected, target)) {
      return;
    }

    lastPushAt = now;
    lastReplaceKey = '';
    return originalNavigate(href, options);
  }) as RouterMethod<'navigate'>;

  routerMutable.replace = ((href: Href, options?: any) => {
    const target = normalizeTarget(href);
    if (target.isExternal) {
      return originalReplace(href, options);
    }

    const now = Date.now();
    if (lastReplaceKey === target.fullKey && now - lastReplaceAt < REPLACE_COOLDOWN_MS) {
      return;
    }

    lastReplaceAt = now;
    lastReplaceKey = target.fullKey;
    lastPushAt = 0;
    return originalReplace(href, options);
  }) as RouterMethod<'replace'>;

  routerMutable.back = (() => {
    const now = Date.now();
    if (now - lastBackAt < BACK_COOLDOWN_MS) {
      return;
    }
    lastBackAt = now;
    lastPushAt = 0;
    lastReplaceKey = '';
    return originalBack();
  }) as RouterMethod<'back'>;

  routerMutable.dismiss = ((count?: number) => {
    const now = Date.now();
    if (now - lastBackAt < BACK_COOLDOWN_MS) {
      return;
    }
    lastBackAt = now;
    lastPushAt = 0;
    lastReplaceKey = '';
    return originalDismiss(count);
  }) as RouterMethod<'dismiss'>;

  routerMutable.dismissTo = ((href: Href, options?: any) => {
    const now = Date.now();
    if (now - lastBackAt < BACK_COOLDOWN_MS) {
      return;
    }
    lastBackAt = now;
    lastPushAt = 0;
    lastReplaceKey = '';
    return originalDismissTo(href, options);
  }) as RouterMethod<'dismissTo'>;

  routerMutable.dismissAll = (() => {
    lastPushAt = 0;
    lastBackAt = 0;
    lastReplaceAt = 0;
    lastReplaceKey = '';
    return originalDismissAll();
  }) as RouterMethod<'dismissAll'>;
}

export function useNavigationSubmitLock() {
  const lockedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      lockedRef.current = false;
      return () => {
        if (timerRef.current) {
          clearTimeout(timerRef.current);
          timerRef.current = null;
        }
      };
    }, [])
  );

  const tryAcquire = useCallback(() => {
    if (lockedRef.current) {
      return false;
    }
    lockedRef.current = true;
    return true;
  }, []);

  const releaseImmediately = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    lockedRef.current = false;
  }, []);

  const releaseAfterTransition = useCallback((delayMs = 800) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      lockedRef.current = false;
      timerRef.current = null;
    }, delayMs);
  }, []);

  return { tryAcquire, releaseImmediately, releaseAfterTransition };
}
