import { onPageMount } from './page-lifecycle';

type TwikooModule = {
  init(options: Record<string, unknown>): Promise<unknown> | undefined;
};

declare global {
  interface Window {
    // 脚本全局与页面元素 id 同名时会被元素命名属性遮蔽，这里显式缓存模块引用。
    twikoo?: TwikooModule;
  }
}

let assetsPromise: Promise<TwikooModule> | null = null;
let twikooModule: TwikooModule | null = null;
let commentCodePromise: Promise<typeof import('./comment-code')> | null = null;

function loadAssets(cssPath: string, scriptPath: string): Promise<TwikooModule> {
  if (twikooModule) return Promise.resolve(twikooModule);
  if (assetsPromise) return assetsPromise;

  assetsPromise = new Promise<TwikooModule>((resolve, reject) => {
    if (!document.querySelector(`link[href="${cssPath}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = cssPath;
      document.head.appendChild(link);
    }

    const existing = document.querySelector<HTMLScriptElement>('script[data-twikoo-loader]');
    const finish = () => {
      const mod = window.twikoo;
      if (mod && typeof mod.init === 'function') {
        twikooModule = mod;
        resolve(mod);
      } else {
        assetsPromise = null;
        reject(new Error('Twikoo 脚本加载完成但未找到 init 方法'));
      }
    };

    if (existing) {
      if (existing.dataset.loaded === 'true') finish();
      else {
        existing.addEventListener('load', finish, { once: true });
        existing.addEventListener(
          'error',
          () => {
            assetsPromise = null;
            existing.remove();
            reject(new Error('Twikoo 脚本加载失败'));
          },
          { once: true },
        );
      }
      return;
    }

    const script = document.createElement('script');
    script.src = scriptPath;
    script.async = true;
    script.dataset.twikooLoader = 'true';
    script.addEventListener(
      'load',
      () => {
        script.dataset.loaded = 'true';
        finish();
      },
      { once: true },
    );
    script.addEventListener(
      'error',
      () => {
        script.remove();
        assetsPromise = null;
        reject(new Error('Twikoo 脚本加载失败'));
      },
      { once: true },
    );
    document.head.appendChild(script);
  });

  return assetsPromise;
}

export interface CommentMountOptions {
  envId: string;
  cssPath: string;
  scriptPath: string;
}

function labelCommentControls(host: HTMLElement): void {
  host
    .querySelectorAll<HTMLTextAreaElement>('textarea.tk-textarea__inner:not([aria-label])')
    .forEach((el) => {
      el.setAttribute('aria-label', '评论内容');
    });
  host
    .querySelectorAll<HTMLInputElement>('input.tk-input-image:not([aria-label])')
    .forEach((el) => {
      el.setAttribute('aria-label', '上传图片');
    });
  host
    .querySelectorAll<HTMLButtonElement>('button.tk-admin-close:not([aria-label])')
    .forEach((el) => {
      el.setAttribute('aria-label', '关闭管理面板');
    });
}

function hasPendingCommentCode(host: HTMLElement): boolean {
  for (const pre of host.querySelectorAll('.tk-content pre')) {
    if (!pre.closest('.expressive-code, [data-comment-code]')) return true;
  }
  return false;
}

function ensureCommentCode(host: HTMLElement): void {
  if (!hasPendingCommentCode(host)) return;
  commentCodePromise ??= import('./comment-code');
  commentCodePromise
    .then((mod) => mod.renderCommentCode(host))
    .catch((error: unknown) => {
      commentCodePromise = null;
      console.warn('[Comments] 评论代码块模块加载失败：', error);
    });
}

export function initComments(options: CommentMountOptions): void {
  onPageMount(() => {
    const host = document.getElementById('tcomment');
    if (!host) return;

    let cancelled = false;
    let contentObserver: MutationObserver | null = null;
    const section = host.closest('section') ?? host;

    const syncContent = () => {
      if (cancelled) return;
      labelCommentControls(host);
      ensureCommentCode(host);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        loadAssets(options.cssPath, options.scriptPath)
          .then((twikoo) => {
            if (cancelled || !host.isConnected) return;
            labelCommentControls(host);
            let queued = false;
            contentObserver = new MutationObserver(() => {
              if (queued) return;
              queued = true;
              queueMicrotask(() => {
                queued = false;
                if (!cancelled && host.isConnected) syncContent();
              });
            });
            contentObserver.observe(host, { childList: true, subtree: true });
            return twikoo.init({
              el: host,
              envId: options.envId,
              path: location.pathname,
              lang: 'zh-CN',
              onCommentLoaded: syncContent,
            });
          })
          .catch((error: unknown) => {
            console.error('[Twikoo] 评论加载失败：', error);
          });
      },
      { rootMargin: '600px 0px' },
    );
    observer.observe(section);

    return () => {
      cancelled = true;
      observer.disconnect();
      contentObserver?.disconnect();
    };
  });
}
