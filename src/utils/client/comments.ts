import { onPageMount } from './page-lifecycle';

declare global {
  interface Window {
    twikoo?: {
      init(options: Record<string, unknown>): Promise<unknown> | undefined;
    };
  }
}

let assetsPromise: Promise<void> | null = null;

function loadAssets(cssPath: string, scriptPath: string): Promise<void> {
  if (assetsPromise) return assetsPromise;
  assetsPromise = new Promise<void>((resolve, reject) => {
    if (!document.querySelector(`link[href="${cssPath}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = cssPath;
      document.head.appendChild(link);
    }
    if (window.twikoo) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = scriptPath;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      assetsPromise = null;
      reject(new Error('Twikoo 脚本加载失败'));
    };
    document.body.appendChild(script);
  });
  return assetsPromise;
}

export interface CommentMountOptions {
  envId: string;
  cssPath: string;
  scriptPath: string;
}

export function initComments(options: CommentMountOptions): void {
  onPageMount(() => {
    const el = document.getElementById('twikoo');
    if (!el) return;

    let cancelled = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          loadAssets(options.cssPath, options.scriptPath)
            .then(() => {
              if (cancelled || !window.twikoo) return;
              window.twikoo.init({
                el: '#twikoo',
                envId: options.envId,
                path: location.pathname,
              });
            })
            .catch(() => {});
        }
      },
      { rootMargin: '300px' },
    );
    observer.observe(el);

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  });
}
