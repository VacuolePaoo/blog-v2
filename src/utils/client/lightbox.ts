import PhotoSwipeLightbox from 'photoswipe/lightbox';
import { onPageMount } from './page-lifecycle';

export function initLightbox(scope: ParentNode = document): void {
  onPageMount(() => {
    const containers = Array.from(scope.querySelectorAll<HTMLElement>('[data-lightbox-gallery]'));
    if (containers.length === 0) return;

    const instances: PhotoSwipeLightbox[] = [];
    for (const gallery of containers) {
      const lightbox = new PhotoSwipeLightbox({
        gallery,
        children: 'img:not(.no-lightbox)',
        pswpModule: () => import('photoswipe'),
        wheelToZoom: true,
        showHideAnimationType: 'zoom',
      });

      lightbox.on('itemData', ({ itemData }) => {
        const img = itemData.element as HTMLImageElement | undefined;
        if (!img) return;
        itemData.src = img.currentSrc || img.src;
        itemData.width = img.naturalWidth || img.width || 1200;
        itemData.height = img.naturalHeight || img.height || 800;
        itemData.msrc = '';
        itemData.alt = img.getAttribute('alt') || '';
      });

      lightbox.on('uiRegister', () => {
        const pswp = lightbox.pswp;
        if (!pswp?.ui) return;
        let caption: HTMLElement | null = null;
        const updateCaption = () => {
          if (!caption) return;
          const slideData = pswp.currSlide?.data as
            | { alt?: string; element?: HTMLImageElement }
            | undefined;
          const alt = slideData?.alt ?? slideData?.element?.alt ?? '';
          caption.textContent = alt;
          caption.hidden = alt.trim().length === 0;
        };
        pswp.ui.registerElement({
          name: 'altCaption',
          order: 9,
          isButton: false,
          appendTo: 'root',
          html: 'div',
          onInit: (el) => {
            caption = el;
            el.className = 'pswp-alt-caption';
            updateCaption();
          },
        });
        pswp.on('change', updateCaption);
      });

      lightbox.init();
      instances.push(lightbox);
    }

    return () => {
      for (const lightbox of instances) {
        lightbox.destroy();
      }
    };
  });
}
