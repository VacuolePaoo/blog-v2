import { onPageMount } from './page-lifecycle';

export function initTocSpy(offset = 120): void {
  onPageMount(() => {
    const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('main [data-toc-link]'));
    if (links.length === 0) return;

    const headings = Array.from(
      document.querySelectorAll<HTMLElement>('.prose h2[id], .prose h3[id]'),
    );
    if (headings.length === 0) return;

    let ticking = false;
    const update = () => {
      ticking = false;
      let activeId = '';
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40) {
        activeId = headings[headings.length - 1].id;
      } else {
        for (const heading of headings) {
          if (heading.getBoundingClientRect().top <= offset) activeId = heading.id;
        }
      }

      for (const link of links) {
        const isCurrent = activeId !== '' && link.getAttribute('href') === `#${activeId}`;
        if (isCurrent) {
          link.setAttribute('aria-current', 'location');
          link.dataset.active = 'true';
        } else {
          link.removeAttribute('aria-current');
          delete link.dataset.active;
        }
      }
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  });
}
