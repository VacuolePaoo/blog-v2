import { onPageMount } from './page-lifecycle';
import { scrollPageTo } from './scroll';

const STORAGE_PREFIX = 'reading:';
const SAVE_DELAY = 180;
const COMPLETE_PROGRESS = 0.98;
const MIN_SAVE_PROGRESS = 0.02;
const PROMPT_HIDE_DISTANCE = 32;

function readSavedProgress(key: string): number | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const progress = Number(raw);
    return Number.isFinite(progress) && progress > 0 && progress < 1 ? progress : null;
  } catch {
    return null;
  }
}

export function initReadingPosition(): void {
  onPageMount(({ signal }) => {
    const content = document.querySelector<HTMLElement>('main article .prose');
    if (!content) return;

    const key = `${STORAGE_PREFIX}${location.pathname}`;
    let saveTimer = 0;
    let restoring = false;
    let completed = false;
    let prompt: HTMLElement | null = null;
    let promptScrollY = 0;

    const removeSaved = () => {
      try {
        localStorage.removeItem(key);
      } catch {
        // 无痕模式或存储不可用时保持正常阅读
      }
    };

    const getMetrics = () => {
      const rect = content.getBoundingClientRect();
      const top = window.scrollY + rect.top;
      const height = rect.height;
      const headerHeight =
        document.getElementById('site-header')?.getBoundingClientRect().height ?? 0;
      const start = Math.max(0, top - headerHeight - 24);
      const end = Math.max(start, top + height - window.innerHeight);
      return { top, height, start, end, scrollY: window.scrollY, viewport: window.innerHeight };
    };

    const getProgress = () => {
      const metrics = getMetrics();
      if (metrics.height <= 0) return 0;
      if (metrics.top + metrics.height <= metrics.viewport) return 1;
      if (metrics.end <= metrics.start + 1) return metrics.scrollY >= metrics.start ? 1 : 0;
      return Math.min(
        1,
        Math.max(0, (metrics.scrollY - metrics.start) / (metrics.end - metrics.start)),
      );
    };

    const hidePrompt = () => {
      prompt?.remove();
      prompt = null;
    };

    const persist = () => {
      if (saveTimer) {
        window.clearTimeout(saveTimer);
        saveTimer = 0;
      }
      if (restoring || completed || !content.isConnected) return;
      const progress = getProgress();
      if (progress >= COMPLETE_PROGRESS) {
        completed = true;
        removeSaved();
        hidePrompt();
        return;
      }
      if (progress > MIN_SAVE_PROGRESS && progress < COMPLETE_PROGRESS) {
        try {
          localStorage.setItem(key, progress.toFixed(4));
        } catch {
          // 无痕模式或存储不可用时保持正常阅读
        }
      }
    };

    const showPrompt = (progress: number) => {
      const element = document.createElement('aside');
      element.id = 'reading-prompt';
      element.className = 'reading-prompt';
      element.setAttribute('aria-label', '阅读进度提示');
      element.innerHTML = `
        <span class="reading-prompt__text">上次阅读到了 <strong>${Math.round(progress * 100)}%</strong></span>
        <button type="button" class="reading-prompt__action">继续阅读</button>
        <button type="button" class="reading-prompt__close" aria-label="关闭阅读提示"><span aria-hidden="true">×</span></button>
      `;
      document.body.appendChild(element);
      prompt = element;
      promptScrollY = window.scrollY;

      element.querySelector<HTMLButtonElement>('.reading-prompt__action')?.addEventListener(
        'click',
        () => {
          const metrics = getMetrics();
          const target = metrics.start + progress * (metrics.end - metrics.start);
          hidePrompt();
          restoring = true;
          scrollPageTo(target, {
            onComplete: () => {
              restoring = false;
            },
            onCancel: () => {
              restoring = false;
            },
          });
        },
        { signal },
      );
      element
        .querySelector<HTMLButtonElement>('.reading-prompt__close')
        ?.addEventListener('click', hidePrompt, { signal });
    };

    const onScroll = () => {
      if (prompt && !restoring && Math.abs(window.scrollY - promptScrollY) > PROMPT_HIDE_DISTANCE) {
        hidePrompt();
      }
      if (restoring || completed) return;
      if (saveTimer) window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(persist, SAVE_DELAY);
    };

    window.addEventListener('scroll', onScroll, { passive: true, signal });
    window.addEventListener('pagehide', persist, { signal });

    const saved = readSavedProgress(key);
    if (saved !== null) {
      if (saved >= COMPLETE_PROGRESS) {
        removeSaved();
      } else if (!location.hash) {
        if (getProgress() >= COMPLETE_PROGRESS) removeSaved();
        else showPrompt(saved);
      }
    }

    return () => {
      persist();
      hidePrompt();
    };
  });
}
