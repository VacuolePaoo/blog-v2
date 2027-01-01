import { onPageMount } from './page-lifecycle';
import { scrollPageTo } from './scroll';

const STORAGE_PREFIX = 'reading:';
const SAVE_DELAY = 180;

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
  onPageMount(() => {
    const content = document.querySelector<HTMLElement>('main article .prose');
    if (!content) return;

    const key = `${STORAGE_PREFIX}${location.pathname}`;
    let saveTimer = 0;
    let active = true;
    let restoring = false;

    const persist = () => {
      if (saveTimer) {
        window.clearTimeout(saveTimer);
        saveTimer = 0;
      }
      if (restoring || !content.isConnected) return;
      const rect = content.getBoundingClientRect();
      if (rect.height <= 0) return;
      try {
        if (rect.top >= -64 || rect.bottom <= window.innerHeight + 16) {
          localStorage.removeItem(key);
          return;
        }
        const progress = Math.min(1, Math.max(0, -rect.top / rect.height));
        if (progress > 0.01 && progress < 0.99) {
          localStorage.setItem(key, progress.toFixed(4));
        } else {
          localStorage.removeItem(key);
        }
      } catch {
        // 无痕模式或存储不可用时保持正常阅读
      }
    };

    const scheduleSave = () => {
      if (saveTimer) window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(persist, SAVE_DELAY);
    };

    const restore = async () => {
      const progress = readSavedProgress(key);
      if (progress === null || location.hash) return;
      const initialY = window.scrollY;

      await Promise.race([
        document.fonts?.ready ?? Promise.resolve(),
        new Promise<void>((resolve) => window.setTimeout(resolve, 400)),
      ]);
      if (!active || !content.isConnected || location.hash) return;
      if (Math.abs(window.scrollY - initialY) > 8) return;

      const rect = content.getBoundingClientRect();
      if (rect.height <= 0) return;
      if (rect.height * (1 - progress) <= window.innerHeight) return;

      const target = window.scrollY + rect.top + rect.height * progress;
      if (Math.abs(target - window.scrollY) < 8) return;

      restoring = true;
      scrollPageTo(target, {
        onComplete: () => {
          restoring = false;
        },
        onCancel: () => {
          restoring = false;
        },
      });
    };

    window.addEventListener('scroll', scheduleSave, { passive: true });
    window.addEventListener('pagehide', persist);
    void restore();

    return () => {
      persist();
      active = false;
      window.clearTimeout(saveTimer);
      window.removeEventListener('scroll', scheduleSave);
      window.removeEventListener('pagehide', persist);
    };
  });
}
