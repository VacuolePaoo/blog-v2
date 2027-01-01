import { onPageMount } from './page-lifecycle';

interface TocItem {
  id: string;
  link: HTMLAnchorElement;
  element: HTMLElement;
}

export function initTocSpy(): void {
  onPageMount(() => {
    const nav = document.querySelector<HTMLElement>('main .toc-desktop');
    if (!nav) return;

    const configuredShowCount = Number.parseInt(nav.dataset.showCount ?? '', 10);
    const showCount = configuredShowCount > 0 ? configuredShowCount : 5;
    const desktopLinks = Array.from(nav.querySelectorAll<HTMLAnchorElement>('[data-toc-link]'));
    const allLinks = Array.from(
      document.querySelectorAll<HTMLAnchorElement>('main [data-toc-link]'),
    );
    const items: TocItem[] = [];
    for (const link of desktopLinks) {
      const href = link.getAttribute('href') ?? '';
      const id = href.startsWith('#') ? href.slice(1) : '';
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
        if (activeIndex === -1) {
          end = showCount;
        } else {
          start = Math.max(0, activeIndex - 2);
          end = start + showCount;
          if (end > count) {
            end = count;
            start = Math.max(0, end - showCount);
          }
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
        const isCurrent = link.getAttribute('href') === `#${id}`;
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
      const anchor = viewportHeight * 0.2;
      const rects = items.map(({ element }) => {
        const rect = element.getBoundingClientRect();
        return { top: rect.top, docTop: rect.top + scrollY };
      });

      if (scrollY > 0 && scrollY + viewportHeight >= document.documentElement.scrollHeight - 100) {
        setActive(items[items.length - 1].id);
        return;
      }
      if (scrollY < rects[0].docTop - anchor) {
        setActive(items[0].id);
        return;
      }

      let bestId = items[0].id;
      let bestScore = Number.NEGATIVE_INFINITY;
      for (let i = 0; i < items.length; i++) {
        const { top, docTop } = rects[i];
        const next = rects[i + 1];
        const sectionHeight = Math.max(
          1,
          (next ? next.docTop : document.documentElement.scrollHeight) - docTop,
        );
        const sectionBottom = top + sectionHeight;
        const visible =
          Math.max(0, Math.min(sectionBottom, viewportHeight) - Math.max(top, 0)) / sectionHeight;
        let score = top <= anchor ? 500 - sectionHeight * 0.5 : 200 - sectionHeight;
        if (top <= anchor && top >= anchor - 100) score = 1000 - sectionHeight;
        score += visible * 300;
        if (top >= 0 && top <= anchor * 2) score += 400;
        if (score > bestScore) {
          bestScore = score;
          bestId = items[i].id;
        }
      }
      setActive(bestId);
    };

    const scheduleUpdate = () => {
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        updateActive();
      });
    };

    const onScroll = () => {
      if (rafId) return;
      scheduleUpdate();
    };

    const onMouseEnter = () => setExpanded(true);
    const onMouseLeave = () => setExpanded(false);
    const onFocusIn = () => setExpanded(true);
    const onFocusOut = (event: FocusEvent) => {
      const next = event.relatedTarget;
      if (next instanceof Node && nav.contains(next)) return;
      setExpanded(false);
    };

    const onClick = (event: MouseEvent) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
        return;
      const link = event.currentTarget as HTMLAnchorElement;
      const href = link.getAttribute('href') ?? '';
      const id = href.startsWith('#') ? href.slice(1) : '';
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      event.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 160;
      window.scrollTo({
        top,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'instant'
          : 'smooth',
      });
      window.history.pushState(window.history.state, '', `#${id}`);
      setActive(id);
    };

    const observer = new IntersectionObserver(
      () => {
        updateActive();
      },
      { rootMargin: '-20% 0px -20% 0px', threshold: [0, 0.25, 0.5, 0.75, 1] },
    );
    for (const item of items) observer.observe(item.element);

    nav.addEventListener('mouseenter', onMouseEnter);
    nav.addEventListener('mouseleave', onMouseLeave);
    nav.addEventListener('focusin', onFocusIn);
    nav.addEventListener('focusout', onFocusOut);
    for (const link of desktopLinks) link.addEventListener('click', onClick);
    window.addEventListener('scroll', onScroll, { passive: true });
    updateActive();

    return () => {
      observer.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
      nav.removeEventListener('mouseenter', onMouseEnter);
      nav.removeEventListener('mouseleave', onMouseLeave);
      nav.removeEventListener('focusin', onFocusIn);
      nav.removeEventListener('focusout', onFocusOut);
      for (const link of desktopLinks) link.removeEventListener('click', onClick);
      window.removeEventListener('scroll', onScroll);
    };
  });
}
