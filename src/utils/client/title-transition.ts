interface SwupVisitLike {
  from: { url: string };
  to: { url: string; document?: Document | null };
  trigger: { el?: Element | null };
  history: { popstate: boolean };
  animation: { native: boolean; wait: boolean };
  scroll: { reset: boolean; target?: string | false };
}

interface SwupHooksLike {
  on(hook: string, handler: (visit: SwupVisitLike) => void | Promise<void>): () => void;
  before(hook: string, handler: (visit: SwupVisitLike) => void | Promise<void>): () => void;
}

interface SwupLike {
  options: { animateHistoryBrowsing: boolean };
  hooks: SwupHooksLike;
}

interface ListTitlePair {
  postUrl: string;
  name: string;
  sourceFontSize: number;
}

type SharedTransition =
  | { kind: 'to-post'; postUrl: string; sourceFontSize: number }
  | { kind: 'to-list'; postUrl: string; sourceFontSize: number }
  | { kind: 'list-to-list'; pairs: ListTitlePair[] };

declare global {
  interface Window {
    swup?: SwupLike;
  }
}

const TITLE_VIEW_TRANSITION_NAME = 'post-title';
const LIST_TITLE_VIEW_TRANSITION_NAMES = ['post-title', 'post-title-2', 'post-title-3'] as const;
const SCROLL_STORAGE_KEY = 'vacuole:scroll-positions';
const SUPPRESS_ATTRIBUTE = 'data-vt-title-suppress';
const TARGET_READY_TIMEOUT = 800;
const FONT_READY_TIMEOUT = 500;

const scrollPositions = new Map<number, number>();
const markedTitles = new Set<HTMLElement>();
const preloadedLinks = new Set<HTMLLinkElement>();

let initialized = false;
let swupBound = false;
let sharedTransition: SharedTransition | null = null;
let pendingPopstateScroll: number | null = null;
let suppressStyle: HTMLStyleElement | null = null;
let scrollFrame = 0;
let reloadRestore: {
  target: number;
  lastSet: number;
  observer: ResizeObserver | null;
} | null = null;

function normalizePath(url: string): string {
  try {
    return new URL(url, window.location.origin).pathname;
  } catch {
    return url;
  }
}

function isPostPath(path: string): boolean {
  return path.startsWith('/posts/') && path.length > '/posts/'.length && path.endsWith('/');
}

function isListPath(path: string): boolean {
  return path === '/' || path === '/archive/' || /^\/page\/\d+\/$/.test(path);
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function supportsViewTransitions(): boolean {
  return typeof document.startViewTransition === 'function';
}

function getMain(): HTMLElement | null {
  return document.querySelector<HTMLElement>('main');
}

function getHistoryIndex(): number | null {
  const state = window.history.state as { index?: unknown } | null;
  return typeof state?.index === 'number' && Number.isFinite(state.index) ? state.index : null;
}

function applyInstantScroll(top: number): void {
  const maxTop = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const target = Math.min(Math.max(0, top), maxTop);
  window.scrollTo({ top: target, left: 0, behavior: 'instant' });
}

function readStoredScrollPositions(): void {
  try {
    const raw = window.sessionStorage.getItem(SCROLL_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    for (const [key, value] of Object.entries(parsed)) {
      const index = Number(key);
      if (
        Number.isFinite(index) &&
        typeof value === 'number' &&
        Number.isFinite(value) &&
        value >= 0
      ) {
        scrollPositions.set(index, value);
      }
    }
  } catch {
    // 存储不可用时仅保留内存中的位置
  }
}

function persistScrollPositions(): void {
  try {
    const data: Record<string, number> = {};
    for (const [index, top] of scrollPositions) data[String(index)] = Math.round(top);
    window.sessionStorage.setItem(SCROLL_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // 无痕模式或存储不可用时忽略
  }
}

function saveCurrentScroll(): void {
  const index = getHistoryIndex();
  if (index === null) return;
  scrollPositions.set(index, window.scrollY);
}

function getSavedScrollForCurrentEntry(): number | undefined {
  const index = getHistoryIndex();
  if (index === null) return undefined;
  return scrollPositions.get(index);
}

function stopReloadRestore(): void {
  reloadRestore?.observer?.disconnect();
  reloadRestore = null;
}

function restoreScrollOnReload(): void {
  const navigation = performance.getEntriesByType('navigation')[0] as
    | PerformanceNavigationTiming
    | undefined;
  if (navigation?.type !== 'reload') return;
  const index = getHistoryIndex();
  if (index === null) return;
  const saved = scrollPositions.get(index);
  if (typeof saved !== 'number' || saved <= 0) return;

  applyInstantScroll(saved);
  if (window.scrollY >= saved - 1) return;

  // 样式与字体尚未就绪时页面可能不够高，等布局稳定后补一次且不干扰用户主动滚动
  const state = {
    target: saved,
    lastSet: window.scrollY,
    observer: null as ResizeObserver | null,
  };
  const retry = () => {
    if (reloadRestore !== state) return;
    if (Math.abs(window.scrollY - state.lastSet) > 2) {
      stopReloadRestore();
      return;
    }
    applyInstantScroll(state.target);
    state.lastSet = window.scrollY;
    if (state.lastSet >= state.target - 1) stopReloadRestore();
  };
  reloadRestore = state;
  const observer = new ResizeObserver(retry);
  observer.observe(document.documentElement);
  state.observer = observer;
  window.addEventListener('load', retry, { once: true });
  document.fonts?.ready.then(retry).catch(() => {});
  window.setTimeout(stopReloadRestore, 4000);
}

function clearMarkedTitles(): void {
  for (const element of markedTitles) {
    element.style.removeProperty('view-transition-name');
    if (element.getAttribute('style') === '') element.removeAttribute('style');
  }
  markedTitles.clear();
}

function markTitle(element: HTMLElement, name = TITLE_VIEW_TRANSITION_NAME): void {
  element.style.setProperty('view-transition-name', name);
  markedTitles.add(element);
}

function getFontSize(element: Element): number {
  const size = Number.parseFloat(window.getComputedStyle(element).fontSize);
  return Number.isFinite(size) && size > 0 ? size : 16;
}

function clearTitleScaleVars(): void {
  document.documentElement.style.removeProperty('--vt-title-new-scale');
}

function setTitleScaleVars(sourceFontSize: number, destination: HTMLElement): void {
  const destinationFontSize = getFontSize(destination);
  if (sourceFontSize <= 0 || destinationFontSize <= 0) return;
  const ratio = destinationFontSize / sourceFontSize;
  if (Math.abs(ratio - 1) < 0.02) return;
  document.documentElement.style.setProperty(
    '--vt-title-new-scale',
    (1 / ratio).toFixed(4),
  );
}

function removeSuppressStyle(): void {
  suppressStyle?.remove();
  suppressStyle = null;
}

function suppressTitleTransition(names: readonly string[]): void {
  if (names.length === 0) return;
  removeSuppressStyle();
  const style = document.createElement('style');
  style.setAttribute(SUPPRESS_ATTRIBUTE, '');
  style.textContent = names
    .map((name) => `::view-transition-group(${name}) { display: none !important; }`)
    .join('\n');
  document.head.appendChild(style);
  suppressStyle = style;
}

function isVisibleInViewport(element: HTMLElement): boolean {
  const rect = element.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  const headerBottom = document.getElementById('site-header')?.getBoundingClientRect().bottom ?? 0;
  return rect.bottom > Math.max(0, headerBottom - 4) && rect.top < window.innerHeight;
}

function findListTitleForPost(root: ParentNode, postUrl: string): HTMLElement | null {
  for (const anchor of root.querySelectorAll<HTMLAnchorElement>('a[href]')) {
    if (normalizePath(anchor.href) !== postUrl) continue;
    const title = anchor.querySelector<HTMLElement>('[data-post-title]');
    if (title) return title;
  }
  return null;
}

function collectVisibleListTitles(
  root: ParentNode
): { element: HTMLElement; postUrl: string }[] {
  const seen = new Set<string>();
  const candidates: { element: HTMLElement; postUrl: string; top: number }[] = [];
  for (const anchor of root.querySelectorAll<HTMLAnchorElement>('a[href]')) {
    const postUrl = normalizePath(anchor.href);
    if (!isPostPath(postUrl) || seen.has(postUrl)) continue;
    const title = anchor.querySelector<HTMLElement>('[data-post-title]');
    if (!title || !isVisibleInViewport(title)) continue;
    seen.add(postUrl);
    candidates.push({ element: title, postUrl, top: title.getBoundingClientRect().top });
  }
  candidates.sort((a, b) => a.top - b.top);
  return candidates.map(({ element, postUrl }) => ({ element, postUrl }));
}

function getTransitionTitleNames(transition: SharedTransition): string[] {
  if (transition.kind !== 'list-to-list') return [TITLE_VIEW_TRANSITION_NAME];
  return transition.pairs.map((pair) => pair.name);
}

function resetTransitionState(): void {
  cleanupPreloadedLinks();
  clearMarkedTitles();
  clearTitleScaleVars();
  removeSuppressStyle();
  sharedTransition = null;
  pendingPopstateScroll = null;
}

function withTimeout(promise: Promise<unknown>, timeout: number): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(finish, timeout);
    promise.then(finish, finish);
  });
}

function cleanupPreloadedLinks(): void {
  for (const link of preloadedLinks) link.remove();
  preloadedLinks.clear();
}

function preloadStylesheet(href: string): Promise<void> {
  return new Promise((resolve) => {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'style';
    link.href = href;
    link.addEventListener('load', () => resolve(), { once: true });
    link.addEventListener('error', () => resolve(), { once: true });
    document.head.appendChild(link);
    preloadedLinks.add(link);
  });
}

function preloadImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    const image = new Image();
    image.decoding = 'async';
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    image.addEventListener(
      'load',
      () => {
        if (typeof image.decode === 'function') image.decode().then(finish, finish);
        else finish();
      },
      { once: true }
    );
    image.addEventListener('error', finish, { once: true });
    image.src = src;
  });
}

async function waitForFonts(): Promise<void> {
  if (!document.fonts?.ready) return;
  await withTimeout(document.fonts.ready, FONT_READY_TIMEOUT);
}

// 目标页 HTML 已加载后再等新页面的字体、样式和图片就绪，避免快照拍早了导致转场截断
async function waitForVisitReady(visit: SwupVisitLike): Promise<void> {
  if (!visit.animation.native) return;
  const tasks: Promise<unknown>[] = [waitForFonts()];
  const documentToLoad = visit.to.document;
  if (documentToLoad) {
    const pageUrl = new URL(visit.to.url, window.location.origin);
    const currentStylesheets = new Set(
      Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][href]')).map(
        (link) => link.href
      )
    );
    const seenStylesheets = new Set<string>();
    for (const sheet of documentToLoad.querySelectorAll<HTMLLinkElement>(
      'link[rel="stylesheet"][href]'
    )) {
      const rawHref = sheet.getAttribute('href');
      if (!rawHref) continue;
      let href: string;
      try {
        href = new URL(rawHref, pageUrl).href;
      } catch {
        continue;
      }
      if (currentStylesheets.has(href) || seenStylesheets.has(href)) continue;
      seenStylesheets.add(href);
      tasks.push(preloadStylesheet(href));
    }

    const seenImages = new Set<string>();
    for (const image of documentToLoad.querySelectorAll<HTMLImageElement>('main img')) {
      const source =
        image.getAttribute('src') ??
        image.getAttribute('srcset')?.split(',')[0]?.trim().split(/\s+/)[0];
      if (!source) continue;
      let src: string;
      try {
        src = new URL(source, pageUrl).href;
      } catch {
        continue;
      }
      if (seenImages.has(src)) continue;
      seenImages.add(src);
      tasks.push(preloadImage(src));
    }
  }
  await withTimeout(Promise.allSettled(tasks), TARGET_READY_TIMEOUT);
}

function onVisitStart(visit: SwupVisitLike): void {
  resetTransitionState();

  const fromPath = normalizePath(visit.from.url);
  const toPath = normalizePath(visit.to.url);
  const fromPost = isPostPath(fromPath);
  const toPost = isPostPath(toPath);
  const fromList = isListPath(fromPath);
  const toList = isListPath(toPath);

  if (visit.history.popstate) {
    // 历史返回统一由本站恢复滚动位置，进入文章页则固定回到顶部
    visit.scroll.reset = false;
    visit.scroll.target = false;
    pendingPopstateScroll = toPost ? 0 : (getSavedScrollForCurrentEntry() ?? 0);
  }

  visit.animation.native = false;
  if (prefersReducedMotion() || !supportsViewTransitions()) return;

  const shouldAnimatePage =
    (fromList && toPost) || (fromPost && toList) || (fromList && toList);
  if (!shouldAnimatePage) return;

  const main = getMain();
  if (!main) return;

  // 页面主体统一淡入淡出；标题能否配对成功只决定是否额外播放共享元素转场
  visit.animation.native = true;
  visit.animation.wait = true;

  if (fromList && toPost) {
    const trigger = visit.trigger.el instanceof Element ? visit.trigger.el.closest('a[href]') : null;
    let source: HTMLElement | null = null;
    if (trigger instanceof HTMLAnchorElement && normalizePath(trigger.href) === toPath) {
      source = trigger.querySelector<HTMLElement>('[data-post-title]');
    }
    if (!source && visit.history.popstate) source = findListTitleForPost(main, toPath);
    if (source && isVisibleInViewport(source)) {
      markTitle(source);
      sharedTransition = { kind: 'to-post', postUrl: toPath, sourceFontSize: getFontSize(source) };
    }
  } else if (fromPost && toList) {
    const title = main.querySelector<HTMLElement>('[data-post-title]');
    if (title && isVisibleInViewport(title)) {
      markTitle(title);
      sharedTransition = { kind: 'to-list', postUrl: fromPath, sourceFontSize: getFontSize(title) };
    }
  } else if (fromList && toList) {
    const candidates = collectVisibleListTitles(main).slice(
      0,
      LIST_TITLE_VIEW_TRANSITION_NAMES.length
    );
    if (candidates.length > 0) {
      const pairs = candidates.map((candidate, index) => {
        const name = LIST_TITLE_VIEW_TRANSITION_NAMES[index];
        markTitle(candidate.element, name);
        return {
          postUrl: candidate.postUrl,
          name,
          sourceFontSize: getFontSize(candidate.element),
        };
      });
      sharedTransition = { kind: 'list-to-list', pairs };
    }
  }
}

async function onContentReplace(visit: SwupVisitLike): Promise<void> {
  // 在拍摄新页面快照前完成定位：进入文章与普通跳转回顶部，历史返回恢复列表位置
  const targetTop = visit.history.popstate ? (pendingPopstateScroll ?? 0) : 0;
  applyInstantScroll(targetTop);

  if (visit.animation.native) await waitForFonts();

  if (!sharedTransition || !visit.animation.native) {
    removeSuppressStyle();
    return;
  }

  const main = getMain();
  if (!main) {
    suppressTitleTransition(getTransitionTitleNames(sharedTransition));
    return;
  }

  if (sharedTransition.kind === 'to-post') {
    const destination = main.querySelector<HTMLElement>('h1[data-post-title]');
    if (destination && isVisibleInViewport(destination)) {
      markTitle(destination);
      setTitleScaleVars(sharedTransition.sourceFontSize, destination);
    } else {
      suppressTitleTransition([TITLE_VIEW_TRANSITION_NAME]);
    }
    return;
  }

  if (sharedTransition.kind === 'to-list') {
    const destination = findListTitleForPost(main, sharedTransition.postUrl);
    if (destination && isVisibleInViewport(destination)) {
      markTitle(destination);
      setTitleScaleVars(sharedTransition.sourceFontSize, destination);
    } else {
      suppressTitleTransition([TITLE_VIEW_TRANSITION_NAME]);
    }
    return;
  }

  const unmatchedNames: string[] = [];
  for (const pair of sharedTransition.pairs) {
    const destination = findListTitleForPost(main, pair.postUrl);
    if (destination && isVisibleInViewport(destination)) {
      markTitle(destination, pair.name);
    } else {
      unmatchedNames.push(pair.name);
    }
  }
  suppressTitleTransition(unmatchedNames);
}

function cleanupTransition(): void {
  resetTransitionState();
}

function bindSwup(swup: SwupLike): void {
  if (swupBound) return;
  swupBound = true;
  swup.options.animateHistoryBrowsing = true;
  swup.hooks.before('visit:transition', waitForVisitReady);
  swup.hooks.on('visit:start', onVisitStart);
  swup.hooks.on('content:replace', onContentReplace);
  swup.hooks.on('visit:end', cleanupTransition);
  swup.hooks.on('visit:fail', cleanupTransition);
  swup.hooks.on('visit:abort', cleanupTransition);
}

export function initTitleTransition(): void {
  if (initialized) return;
  initialized = true;

  // 自行接管历史滚动位置，保证进入文章回到顶部、刷新同篇保持原位
  if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
  readStoredScrollPositions();
  restoreScrollOnReload();

  window.addEventListener(
    'scroll',
    () => {
      if (reloadRestore && Math.abs(window.scrollY - reloadRestore.lastSet) > 2) {
        stopReloadRestore();
      }
      if (scrollFrame) return;
      scrollFrame = window.requestAnimationFrame(() => {
        scrollFrame = 0;
        saveCurrentScroll();
      });
    },
    { passive: true }
  );
  const cancelReloadRestore = () => stopReloadRestore();
  window.addEventListener('wheel', cancelReloadRestore, { passive: true });
  window.addEventListener('touchmove', cancelReloadRestore, { passive: true });
  window.addEventListener('keydown', cancelReloadRestore);

  const persist = () => {
    saveCurrentScroll();
    persistScrollPositions();
  };
  window.addEventListener('pagehide', persist);
  window.addEventListener('beforeunload', persist);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') persist();
  });

  if (window.swup) {
    bindSwup(window.swup);
  } else {
    document.addEventListener('swup:enable', () => {
      if (window.swup) bindSwup(window.swup);
    }, { once: true });
  }
}
