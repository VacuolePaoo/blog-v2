import { onPageMount } from './page-lifecycle';

interface TocItem {
  id: string;
  link: HTMLAnchorElement;
  element: HTMLElement;
}

const ACTIVE_ANCHOR_RATIO = 0.25;
const BOTTOM_TOLERANCE = 2;

function getLinkId(link: HTMLAnchorElement): string {
  const href = link.getAttribute('href') ?? '';
  if (!href.startsWith('#')) return '';
  const raw = href.slice(1);
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function initTocSpy(): void {
  onPageMount(({ signal }) => {
    const nav = document.querySelector<HTMLElement>('main .toc-desktop');
    if (!nav) return;

    const configuredShowCount = Number.parseInt(nav.dataset.showCount ?? '', 10);
    const showCount = configuredShowCount > 0 ? configuredShowCount : 5;
    const desktopLinks = Array.from(nav.querySelectorAll<HTMLAnchorElement>('[data-toc-link]'));
    const allLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-toc-link]'));
    const items: TocItem[] = [];
    for (const link of desktopLinks) {
      const id = getLinkId(link);
      const element = id ? document.getElementById(id) : null;
      if (id && element) items.push({ id, link, element });
    }
    if (items.length === 0) return;

    let activeId = '';
    let expanded = false;
    let rafId = 0;

    const applyWindow = () => {
      const count = items.length;
      let start = 0;
      let end = count;
      if (!expanded && count > showCount) {
        const activeIndex = items.findIndex((item) => item.id === activeId);
        if (activeIndex !== -1) {
          start = Math.max(0, activeIndex - Math.floor(showCount / 2));
          end = start + showCount;
          if (end > count) {
            end = count;
            start = Math.max(0, end - showCount);
          }
        } else {
          end = showCount;
        }
      }
      items.forEach((item, index) => {
        const li = item.link.closest<HTMLElement>('.toc-item');
        li?.classList.toggle('is-visible', index >= start && index < end);
      });
    };

    const setExpanded = (next: boolean) => {
      if (expanded === next) return;
      expanded = next;
      nav.dataset.expanded = String(expanded);
      applyWindow();
    };

    const setActive = (id: string) => {
      if (id === activeId) return;
      activeId = id;
      for (const link of allLinks) {
        const isCurrent = getLinkId(link) === id;
        if (isCurrent) {
          link.setAttribute('aria-current', 'location');
          link.dataset.active = 'true';
        } else {
          link.removeAttribute('aria-current');
          delete link.dataset.active;
        }
      }
      applyWindow();
    };

    const updateActive = () => {
      const scrollY = window.scrollY;
      const viewportHeight = window.innerHeight;
      const atBottom =
        scrollY + viewportHeight >= document.documentElement.scrollHeight - BOTTOM_TOLERANCE;
      if (scrollY > 0 && atBottom) {
        setActive(items[items.length - 1].id);
        return;
      }

      const anchor = viewportHeight * ACTIVE_ANCHOR_RATIO;
      let current = items[0].id;
      for (const item of items) {
        if (item.element.getBoundingClientRect().top <= anchor) current = item.id;
        else break;
      }
      setActive(current);
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        updateActive();
      });
    };

    const onMouseEnter = () => setExpanded(true);
    const onMouseLeave = () => setExpanded(false);
    const onFocusIn = () => setExpanded(true);
    const onFocusOut = (event: FocusEvent) => {
      const next = event.relatedTarget;
      if (!(next instanceof Node) || !nav.contains(next)) setExpanded(false);
    };

    nav.addEventListener('mouseenter', onMouseEnter, { signal });
    nav.addEventListener('mouseleave', onMouseLeave, { signal });
    nav.addEventListener('focusin', onFocusIn, { signal });
    nav.addEventListener('focusout', onFocusOut, { signal });
    window.addEventListener('scroll', onScroll, { passive: true, signal });
    updateActive();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  });
}
