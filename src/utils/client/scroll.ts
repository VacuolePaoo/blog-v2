import { onPageMount } from './page-lifecycle';

export interface ScrollOptions {
  /** 目标在视口中距顶部的位置（px），默认按常驻顶栏高度再加留白计算 */
  offset?: number;
  /** 指定固定动画时长（ms） */
  duration?: number;
  /** 忽略动画，直接定位 */
  instant?: boolean;
  onComplete?: () => void;
  onCancel?: () => void;
}

const HEADER_ID = 'site-header';
const EXTRA_OFFSET = 24;
const MIN_DURATION = 160;
const MAX_DURATION = 880;
const DURATION_DISTANCE_SCALE = 1600;
const MIN_DISTANCE = 4;
const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);

interface ActiveScroll {
  cancel: (completed: boolean) => void;
}

let activeScroll: ActiveScroll | null = null;

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function easeInOutCubic(progress: number): number {
  return progress < 0.5 ? 4 * progress * progress * progress : 1 - (-2 * progress + 2) ** 3 / 2;
}

/** 滚动时长随距离增长并逐渐收敛到上限，避免短距离拖沓、长距离太久。 */
export function getScrollDuration(distance: number): number {
  const clampedDistance = Math.max(0, Math.abs(distance));
  if (clampedDistance < MIN_DISTANCE) return 0;
  const ratio = 1 - Math.exp(-clampedDistance / DURATION_DISTANCE_SCALE);
  return Math.round(MIN_DURATION + (MAX_DURATION - MIN_DURATION) * ratio);
}

function applyScroll(top: number): void {
  window.scrollTo({ top, left: 0, behavior: 'instant' });
}

export function cancelPageScroll(): void {
  activeScroll?.cancel(false);
}

/** 统一页面滚动的目标计算：顶栏实际高度 + 固定留白。 */
export function getAnchorTop(element: Element, extraOffset = EXTRA_OFFSET): number {
  const header = document.getElementById(HEADER_ID);
  const headerHeight = header?.getBoundingClientRect().height ?? 0;
  const top = window.scrollY + element.getBoundingClientRect().top - headerHeight - extraOffset;
  return Math.max(0, top);
}

export function scrollPageTo(targetTop: number, options: ScrollOptions = {}): void {
  activeScroll?.cancel(false);

  const start = window.scrollY;
  const target = Math.max(0, targetTop);
  const distance = Math.abs(target - start);
  const instant = options.instant === true || prefersReducedMotion() || distance < MIN_DISTANCE;
  const duration = options.duration ?? getScrollDuration(distance);

  if (instant || duration <= 0) {
    applyScroll(target);
    options.onComplete?.();
    return;
  }

  const controller = new AbortController();
  let frameId = 0;
  let settled = false;

  const finish = (completed: boolean) => {
    if (settled) return;
    settled = true;
    window.cancelAnimationFrame(frameId);
    controller.abort();
    if (activeScroll === entry) activeScroll = null;
    if (completed) options.onComplete?.();
    else options.onCancel?.();
  };

  const entry: ActiveScroll = {
    cancel: (completed) => finish(completed),
  };
  activeScroll = entry;

  const interrupt = () => finish(false);
  for (const eventName of ['wheel', 'touchstart', 'pointerdown', 'popstate']) {
    window.addEventListener(eventName, interrupt, { passive: true, signal: controller.signal });
  }
  window.addEventListener(
    'keydown',
    (event) => {
      if (SCROLL_KEYS.has(event.key) || event.key === 'Escape') interrupt();
    },
    { signal: controller.signal },
  );

  const startedAt = performance.now();
  const step = (now: number) => {
    if (settled) return;
    const progress = Math.min(1, Math.max(0, (now - startedAt) / duration));
    const eased = easeInOutCubic(progress);
    applyScroll(start + (target - start) * eased);
    if (progress < 1) {
      frameId = window.requestAnimationFrame(step);
    } else {
      applyScroll(target);
      finish(true);
    }
  };
  frameId = window.requestAnimationFrame(step);
}

export function scrollToElement(element: Element, options: ScrollOptions = {}): void {
  scrollPageTo(getAnchorTop(element, options.offset), options);
}

function onHashLinkClick(event: MouseEvent): void {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const targetElement = event.target;
  if (!(targetElement instanceof Element)) return;
  const link = targetElement.closest<HTMLAnchorElement>('a[href^="#"]');
  if (!link || link.classList.contains('skip-link')) return;

  let id: string;
  try {
    id = decodeURIComponent(link.hash.slice(1));
  } catch {
    id = link.hash.slice(1);
  }
  const target = id ? document.getElementById(id) : null;
  if (!target) return;

  event.preventDefault();
  // 阻止事件继续冒泡到 html 上 Swup 的链接委托，避免它再触发原生锚点滚动
  event.stopPropagation();
  scrollToElement(target);
  history.pushState(history.state, '', `#${id}`);
}

/** 站内所有锚点点击统一走自绘滚动，页面切换或离开时终止残留动画。 */
export function initPageScroll(): void {
  onPageMount(({ signal }) => {
    signal.addEventListener('abort', cancelPageScroll);
    window.addEventListener('pagehide', cancelPageScroll, { signal });
    window.addEventListener('click', onHashLinkClick, { capture: true, signal });
    return undefined;
  });
}
