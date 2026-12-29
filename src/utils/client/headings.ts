import { onPageMount } from './page-lifecycle';

export function initHeadingAnchors(): void {
  onPageMount(() => {
    const inserted: HTMLAnchorElement[] = [];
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
        heading.appendChild(anchor);
        inserted.push(anchor);
      });

    return () => {
      for (const anchor of inserted) anchor.remove();
    };
  });
}
