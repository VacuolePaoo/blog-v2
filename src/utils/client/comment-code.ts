import { CODE_LANGUAGE_ICONS } from 'virtual:code-language-icons';
import type { ExpressiveCodeEngine } from '@expressive-code/core';
import type { toHtml } from 'hast-util-to-html';
import { pluginCodeLanguageHeader } from '../../plugins/code-language-header';
import { pluginLineHighlight } from '../../plugins/line-highlight';

interface CodeRuntime {
  engine: ExpressiveCodeEngine;
  toHtml: typeof toHtml;
}

interface PendingBlock {
  pre: HTMLPreElement;
  code: string;
  language: string;
}

const COMMENT_CODE_ATTR = 'data-comment-code';
const STYLE_ATTR = 'data-comment-code-styles';
const PRISM_CDN = 'https://s4.zstatic.net/npm/prismjs@1.30.0';

let runtimePromise: Promise<CodeRuntime> | null = null;
let languagesPromise: Promise<Record<string, unknown>> | null = null;
let stylesPromise: Promise<void> | null = null;
let ownStylesInjected = false;
const queue: PendingBlock[] = [];
let processing = false;

const PLAIN_LANGUAGES = new Set(['text', 'ansi']);

/** Twikoo 后台若仍开着自带高亮，至少让 Prism 从国内可访问的 CDN 加载。 */
export const twikooPrismCdn = PRISM_CDN;

function loadRuntime(): Promise<CodeRuntime> {
  if (runtimePromise) return runtimePromise;

  runtimePromise = Promise.all([
    import('expressive-code'),
    import('hast-util-to-html'),
    import('@shikijs/themes/min-light'),
    import('@shikijs/themes/aurora-x'),
  ])
    .then(([ec, html, light, dark]) => {
      const engine = new ec.ExpressiveCode({
        themes: [
          new ec.ExpressiveCodeTheme(light.default),
          new ec.ExpressiveCodeTheme(dark.default),
        ],
        useDarkModeMediaQuery: false,
        themeCssSelector: (theme) => (theme.type === 'dark' ? '.dark' : ':root'),
        useThemedScrollbars: false,
        textMarkers: false,
        plugins: [pluginLineHighlight(), pluginCodeLanguageHeader(CODE_LANGUAGE_ICONS)],
        frames: {
          showCopyToClipboardButton: false,
        },
        styleOverrides: {
          borderRadius: 'var(--radius-md)',
          borderWidth: '0px',
          borderColor: 'transparent',
          codeFontFamily: 'var(--font-mono)',
          codeFontSize: '0.875rem',
          codeLineHeight: '1.7142857',
          uiFontFamily: 'var(--font-sans)',
          codeBackground: 'var(--code-bg)',
          frames: {
            shadowColor: 'transparent',
            frameBoxShadowCssValue: 'none',
            editorActiveTabBackground: 'transparent',
          },
        },
      });
      return { engine, toHtml: html.toHtml };
    })
    .catch((error: unknown) => {
      runtimePromise = null;
      throw error;
    });

  return runtimePromise;
}

function injectStyles(engine: ExpressiveCodeEngine): Promise<void> {
  if (ownStylesInjected) return Promise.resolve();
  if (document.querySelector(`style[${STYLE_ATTR}]`)) {
    ownStylesInjected = true;
    return Promise.resolve();
  }
  if (document.querySelector('.expressive-code link[rel="stylesheet"]')) {
    return Promise.resolve();
  }
  if (stylesPromise) return stylesPromise;

  stylesPromise = Promise.all([engine.getBaseStyles(), engine.getThemeStyles()])
    .then(([base, themes]) => {
      if (!document.querySelector(`style[${STYLE_ATTR}]`)) {
        const style = document.createElement('style');
        style.setAttribute(STYLE_ATTR, '');
        style.textContent = `${base}\n${themes}`;
        document.head.appendChild(style);
      }
      ownStylesInjected = true;
    })
    .catch((error: unknown) => {
      stylesPromise = null;
      throw error;
    });

  return stylesPromise;
}

function loadLanguages(): Promise<Record<string, unknown>> {
  if (languagesPromise) return languagesPromise;
  languagesPromise = import('shiki/langs')
    .then((mod) => {
      const map = mod.bundledLanguages as unknown as Record<string, unknown>;
      if (!map || typeof map !== 'object') {
        throw new Error('Shiki 语言表加载失败');
      }
      return map;
    })
    .catch((error: unknown) => {
      languagesPromise = null;
      throw error;
    });
  return languagesPromise;
}

async function isLanguageSupported(language: string): Promise<boolean> {
  if (PLAIN_LANGUAGES.has(language)) return true;
  const languages = await loadLanguages();
  return Object.hasOwn(languages, language);
}

function detectLanguage(pre: HTMLPreElement, code: HTMLElement): string {
  const className = `${code.className} ${pre.className}`;
  const match = className.match(/(?:^|\s)(?:language|lang)-([^\s]+)/i);
  const language = (match?.[1] ?? '').trim().toLowerCase();
  if (!language) return 'text';
  if (language === 'plain' || language === 'plaintext' || language === 'txt') return 'text';
  return language;
}

function extractCode(codeEl: HTMLElement): string {
  const raw = codeEl.textContent ?? '';
  return raw.endsWith('\n') ? raw.slice(0, -1) : raw;
}

function collectBlocks(root: ParentNode): void {
  const pres = root.querySelectorAll<HTMLPreElement>('.tk-content pre');
  for (const pre of pres) {
    if (!pre.isConnected) continue;
    if (pre.closest('.expressive-code')) continue;
    if (pre.closest(`[${COMMENT_CODE_ATTR}]`)) continue;
    const codeEl = pre.querySelector<HTMLElement>('code');
    if (!codeEl) continue;
    if (!pre.closest('.tk-content')) continue;

    pre.setAttribute(COMMENT_CODE_ATTR, 'pending');
    queue.push({
      pre,
      code: extractCode(codeEl),
      language: detectLanguage(pre, codeEl),
    });
  }
  if (queue.length) void processQueue();
}

async function processQueue(): Promise<void> {
  if (processing) return;
  processing = true;

  try {
    while (queue.length) {
      const item = queue.shift();
      if (!item?.pre.isConnected) continue;

      try {
        if (!(await isLanguageSupported(item.language))) {
          item.pre.setAttribute(COMMENT_CODE_ATTR, 'unsupported');
          continue;
        }

        const runtime = await loadRuntime();
        await injectStyles(runtime.engine);
        const rendered = await runtime.engine.render({
          code: item.code,
          language: item.language,
        });
        const html = runtime.toHtml(rendered.renderedGroupAst);

        if (!item.pre.isConnected) continue;
        const wrapper = document.createElement('template');
        wrapper.innerHTML = html.trim();
        const block = wrapper.content.firstElementChild;
        if (!(block instanceof HTMLElement)) {
          throw new Error('Expressive Code 未返回有效节点');
        }
        block.setAttribute(COMMENT_CODE_ATTR, 'rendered');

        const target = item.pre.closest<HTMLElement>('.code-toolbar') ?? item.pre;
        target.replaceWith(block);
      } catch (error) {
        item.pre.setAttribute(COMMENT_CODE_ATTR, 'failed');
        console.warn('[Comments] 评论代码块高亮失败，已保留原代码块：', error);
      }
    }
  } finally {
    processing = false;
    if (queue.length) void processQueue();
  }
}

export interface CommentCodeController {
  scan(): void;
  destroy(): void;
}

/** 监听评论正文，按需将 Twikoo 代码块替换为博客的 Expressive Code 渲染结果。 */
export function setupCommentCodeRendering(host: HTMLElement): CommentCodeController {
  let cancelled = false;
  let timer: number | null = null;

  const scheduleScan = () => {
    if (cancelled || timer !== null) return;
    timer = window.setTimeout(() => {
      timer = null;
      if (cancelled || !host.isConnected) return;
      collectBlocks(host);
    }, 0);
  };

  const observer = new MutationObserver(scheduleScan);
  observer.observe(host, { childList: true, subtree: true });

  return {
    scan: scheduleScan,
    destroy() {
      cancelled = true;
      observer.disconnect();
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
    },
  };
}
