import type { ExpressiveCodeEngine } from '@expressive-code/core';
import type { toHtml } from 'hast-util-to-html';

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

let runtimePromise: Promise<CodeRuntime> | null = null;
let stylesPromise: Promise<void> | null = null;
let ownStylesInjected = false;
const queue: PendingBlock[] = [];
let processing = false;

function loadRuntime(): Promise<CodeRuntime> {
  if (runtimePromise) return runtimePromise;

  runtimePromise = Promise.all([
    import('expressive-code'),
    import('hast-util-to-html'),
    import('@shikijs/themes/min-light'),
    import('@shikijs/themes/aurora-x'),
    import('virtual:code-language-icons'),
    import('../../plugins/code-language-header'),
    import('../../plugins/line-highlight'),
  ])
    .then(([ec, html, light, dark, iconModule, headerPlugin, lineHighlight]) => {
      const engine = new ec.ExpressiveCode({
        themes: [
          new ec.ExpressiveCodeTheme(light.default),
          new ec.ExpressiveCodeTheme(dark.default),
        ],
        useDarkModeMediaQuery: false,
        themeCssSelector: (theme) => (theme.type === 'dark' ? '.dark' : ':root'),
        useThemedScrollbars: false,
        textMarkers: false,
        // 评论区可能出现任意语言，未知语言回退 txt 属预期，不输出控制台警告
        logger: { warn: () => {} },
        plugins: [
          lineHighlight.pluginLineHighlight(),
          headerPlugin.pluginCodeLanguageHeader(iconModule.CODE_LANGUAGE_ICONS),
        ],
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
  if (
    ownStylesInjected ||
    document.querySelector(`style[${STYLE_ATTR}]`) ||
    document.querySelector('.expressive-code')
  ) {
    ownStylesInjected = true;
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
    if (pre.closest('.expressive-code') || pre.closest(`[${COMMENT_CODE_ATTR}]`)) continue;
    const codeEl = pre.querySelector<HTMLElement>('code');
    if (!codeEl) continue;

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
        if (item.pre.isConnected) item.pre.setAttribute(COMMENT_CODE_ATTR, 'failed');
        console.warn('[Comments] 评论代码块高亮失败，已保留原代码块：', error);
      }
    }
  } finally {
    processing = false;
    if (queue.length) void processQueue();
  }
}

/** 按需把评论正文里的 Twikoo 代码块替换为博客的 Expressive Code 渲染结果。 */
export function renderCommentCode(host: HTMLElement): void {
  if (!host.isConnected) return;
  collectBlocks(host);
}
