import { onPageMount } from './page-lifecycle';
import { scrollPageTo } from './scroll';

const STORAGE_PREFIX = 'reading:';
const SAVE_DELAY = 180;
const COMPLETE_PROGRESS = 0.98;
const MIN_SAVE_PROGRESS = 0.02;
const PROMPT_HIDE_DISTANCE = 32;
const NEAR_SAVED_DISTANCE = 80;
const PROMPT_TIMEOUT = 10_000;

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
    let dismissTimer = 0;
    let dismissStartedAt = 0;
    let dismissRemaining = PROMPT_TIMEOUT;

    const stopDismissTimer = () => {
      if (!dismissTimer) return;
      window.clearTimeout(dismissTimer);
      dismissTimer = 0;
      dismissRemaining = Math.max(0, dismissRemaining - (performance.now() - dismissStartedAt));
    };

    const startDismissTimer = () => {
      if (dismissTimer || !prompt) return;
      dismissStartedAt = performance.now();
      dismissTimer = window.setTimeout(() => {
        dismissTimer = 0;
        hidePrompt();
      }, dismissRemaining);
    };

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

    const getTargetScroll = (progress: number) => {
      const metrics = getMetrics();
      return metrics.start + progress * (metrics.end - metrics.start);
    };

    const hidePrompt = () => {
      stopDismissTimer();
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
      element.setAttribute('role', 'status');
      element.innerHTML = `
        <span class="reading-prompt__text">上次读到 ${Math.round(progress * 100)}%</span>
        <button type="button" class="reading-prompt__action">继续阅读</button>
      `;
      document.body.appendChild(element);
      prompt = element;
      promptScrollY = window.scrollY;
      dismissRemaining = PROMPT_TIMEOUT;

      element.querySelector<HTMLButtonElement>('.reading-prompt__action')?.addEventListener(
        'click',
        () => {
          const target = getTargetScroll(progress);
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
      element.addEventListener('pointerenter', stopDismissTimer, { signal });
      element.addEventListener('pointerleave', startDismissTimer, { signal });
      element.addEventListener('focusin', stopDismissTimer, { signal });
      element.addEventListener(
        'focusout',
        (event: FocusEvent) => {
          const next = event.relatedTarget;
          if (!(next instanceof Node) || !element.contains(next)) startDismissTimer();
        },
        { signal },
      );
      startDismissTimer();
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
        else if (Math.abs(window.scrollY - getTargetScroll(saved)) > NEAR_SAVED_DISTANCE) {
          showPrompt(saved);
        }
      }
    }

    return () => {
      persist();
      hidePrompt();
    };
  });
}
