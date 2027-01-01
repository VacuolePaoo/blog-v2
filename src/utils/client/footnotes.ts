import { onPageMount } from './page-lifecycle';
import { scrollToElement } from './scroll';

const FOOTNOTE_LINKS_SELECTOR = 'main a[data-footnote-ref], main a[data-footnote-backref]';

export function initFootnotes(): void {
  onPageMount(() => {
    const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(FOOTNOTE_LINKS_SELECTOR));
    if (links.length === 0) return;

    const cleanups: (() => void)[] = [];
    for (const link of links) {
      const onClick = (event: MouseEvent) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
          return;
        const href = link.getAttribute('href') ?? '';
        if (!href.startsWith('#')) return;
        const rawId = href.slice(1);
        let id = rawId;
        try {
          id = decodeURIComponent(rawId);
        } catch {
          // 保留原始 id，交给 getElementById 判断
        }
        const target = id ? document.getElementById(id) : null;
        if (!target) return;
        event.preventDefault();
        scrollToElement(target);
        window.history.pushState(window.history.state, '', `#${id}`);
      };
      link.addEventListener('click', onClick);
      cleanups.push(() => link.removeEventListener('click', onClick));
    }

    return () => {
      for (const cleanup of cleanups) cleanup();
    };
  });
}
