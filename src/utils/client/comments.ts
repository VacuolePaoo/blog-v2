import {
  type CommentCodeController,
  setupCommentCodeRendering,
  twikooPrismCdn,
} from './comment-code';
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

export function initComments(options: CommentMountOptions): void {
  onPageMount(() => {
    const host = document.getElementById('tcomment');
    if (!host) return;

    let cancelled = false;
    let labelObserver: MutationObserver | null = null;
    let codeController: CommentCodeController | null = null;
    const section = host.closest('section') ?? host;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        loadAssets(options.cssPath, options.scriptPath)
          .then((twikoo) => {
            if (cancelled || !host.isConnected) return;
            labelCommentControls(host);
            labelObserver = new MutationObserver(() => labelCommentControls(host));
            labelObserver.observe(host, { childList: true, subtree: true });
            codeController = setupCommentCodeRendering(host);
            return twikoo.init({
              el: host,
              envId: options.envId,
              path: location.pathname,
              lang: 'zh-CN',
              prismCdn: twikooPrismCdn,
              onCommentLoaded: () => codeController?.scan(),
            });
          })
          .catch((error) => {
            console.error('[Twikoo] 评论加载失败：', error);
          });
      },
      { rootMargin: '600px 0px' },
    );
    observer.observe(section);

    return () => {
      cancelled = true;
      observer.disconnect();
      labelObserver?.disconnect();
      codeController?.destroy();
    };
  });
}
