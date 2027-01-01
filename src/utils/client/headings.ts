import { onPageMount } from './page-lifecycle';
import { scrollToElement } from './scroll';

interface HeadingAnchor {
  anchor: HTMLAnchorElement;
  onClick: (event: MouseEvent) => void;
}

export function initHeadingAnchors(): void {
  onPageMount(() => {
    const inserted: HeadingAnchor[] = [];
    document
      .querySelectorAll<HTMLElement>('.prose h2[id], .prose h3[id], .prose h4[id]')
      .forEach((heading) => {
        if (heading.querySelector('.heading-anchor')) return;
        const anchor = document.createElement('a');
        anchor.className = 'heading-anchor';
        anchor.href = `#${heading.id}`;
        anchor.textContent = '#';
        anchor.setAttribute('aria-label', '定位到本节');
        anchor.title = '链接到本节';
        const onClick = (event: MouseEvent) => {
          if (
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey ||
            event.button !== 0
          )
            return;
          event.preventDefault();
          scrollToElement(heading);
          window.history.pushState(window.history.state, '', `#${heading.id}`);
        };
        anchor.addEventListener('click', onClick);
        heading.appendChild(anchor);
        inserted.push({ anchor, onClick });
      });

    return () => {
      for (const { anchor, onClick } of inserted) {
        anchor.removeEventListener('click', onClick);
        anchor.remove();
      }
    };
  });
}
