const ROOT_CLASS = 'has-custom-scrollbar';

/**
 * 页面主滚动条：固定叠加在视口右侧。
 * 原生滚动条隐藏但保留 6px 右侧留白，避免出现/消失时页面水平位移；
 * 自绘滑块通过 CSS transition 实现吸附变宽与变色。
 */
export function initCustomScrollbar(): void {
  if (typeof window === 'undefined') return;

  const root = document.documentElement;
  const canOverlay = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!canOverlay) return;

  root.classList.add(ROOT_CLASS);

  const existing = root.querySelector<HTMLElement>('.page-scrollbar');
  if (existing || root.dataset.pageScrollbarInit === 'true') return;
  root.dataset.pageScrollbarInit = 'true';

  const bar = document.createElement('div');
  bar.className = 'page-scrollbar';
  bar.setAttribute('aria-hidden', 'true');

  const thumb = document.createElement('div');
  thumb.className = 'page-scrollbar__thumb';
  bar.appendChild(thumb);
  root.appendChild(bar);

  const scroller = document.scrollingElement ?? root;
  let thumbHeight = 0;
  let dragging = false;
  let grabOffset = 0;
  let frameId = 0;

  const update = () => {
    const viewportHeight = window.innerHeight;
    const scrollHeight = scroller.scrollHeight;
    const overflow = scrollHeight - viewportHeight;
    const scrollable = overflow > 1 && viewportHeight > 0;

    bar.dataset.hidden = scrollable ? 'false' : 'true';
    if (!scrollable) return;

    thumbHeight = Math.min(
      viewportHeight,
      Math.max(32, Math.round((viewportHeight / scrollHeight) * viewportHeight)),
    );
    const maxTop = Math.max(0, viewportHeight - thumbHeight);
    const progress = Math.min(1, Math.max(0, scroller.scrollTop / overflow));

    thumb.style.height = `${thumbHeight}px`;
    thumb.style.transform = `translate3d(0, ${Math.round(progress * maxTop)}px, 0)`;
  };

  const scheduleUpdate = () => {
    if (frameId) return;
    frameId = window.requestAnimationFrame(() => {
      frameId = 0;
      update();
    });
  };

  const scrollToThumbTop = (top: number) => {
    const viewportHeight = window.innerHeight;
    const overflow = scroller.scrollHeight - viewportHeight;
    const maxTop = Math.max(0, viewportHeight - thumbHeight);
    if (overflow <= 0 || maxTop <= 0) return;

    const clamped = Math.min(maxTop, Math.max(0, top));
    const targetTop = (clamped / maxTop) * overflow;

    // 拖动滚动条必须直接跟手，不能用全站的 scroll-behavior: smooth 产生阻尼延迟
    const previousBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    scroller.scrollTop = targetTop;
    root.style.scrollBehavior = previousBehavior;
  };

  bar.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;

    const thumbRect = thumb.getBoundingClientRect();
    const barRect = bar.getBoundingClientRect();
    const onThumb = event.clientY >= thumbRect.top && event.clientY <= thumbRect.bottom;

    grabOffset = onThumb ? event.clientY - thumbRect.top : thumbRect.height / 2;
    if (!onThumb) {
      scrollToThumbTop(event.clientY - barRect.top - grabOffset);
    }

    dragging = true;
    bar.classList.add('is-dragging');
    bar.setPointerCapture(event.pointerId);
    event.preventDefault();
  });

  bar.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    scrollToThumbTop(event.clientY - grabOffset);
  });

  const stopDragging = (event: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    bar.classList.remove('is-dragging');
    if (bar.hasPointerCapture(event.pointerId)) bar.releasePointerCapture(event.pointerId);
  };

  bar.addEventListener('pointerup', stopDragging);
  bar.addEventListener('pointercancel', stopDragging);
  bar.addEventListener('lostpointercapture', () => {
    dragging = false;
    bar.classList.remove('is-dragging');
  });

  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate, { passive: true });

  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(scheduleUpdate);
    observer.observe(document.body);
    observer.observe(root);
  }

  document.addEventListener('astro:page-load', scheduleUpdate);
  window.addEventListener('load', scheduleUpdate, { once: true });
  document.fonts?.ready.then(scheduleUpdate).catch(() => {});
  update();
}
