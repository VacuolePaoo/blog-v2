import { decorateCodeHeader } from './code-language';
import { onPageMount } from './page-lifecycle';

const SVG_ATTRS =
  'xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

const ICONS = {
  copy: `<svg ${SVG_ATTRS}><path d="M7 9.667A2.667 2.667 0 0 1 9.667 7h8.666A2.667 2.667 0 0 1 21 9.667v8.666A2.667 2.667 0 0 1 18.333 21H9.667A2.667 2.667 0 0 1 7 18.333z"/><path d="M4.012 16.737A2 2 0 0 1 3 15V5c0-1.1.9-2 2-2h10c.75 0 1.158.385 1.5 1"/></svg>`,
  copied: `<svg ${SVG_ATTRS}><path d="m5 12l5 5L20 7"/></svg>`,
  failed: `<svg ${SVG_ATTRS}><path d="M18 6L6 18M6 6l12 12"/></svg>`,
} as const;

type CopyState = keyof typeof ICONS;

const LABELS: Record<CopyState, string> = {
  copy: '复制代码',
  copied: '复制成功',
  failed: '复制失败',
};

const RESET_DELAY = 1800;
const ICON_SWAP_CLEANUP = 180;
const resetTimers = new WeakMap<HTMLButtonElement, number>();
const iconCleanupTimers = new WeakMap<HTMLButtonElement, number>();

function createCopyIcon(state: CopyState): HTMLSpanElement {
  const icon = document.createElement('span');
  icon.className = 'code-copy-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.innerHTML = ICONS[state];
  return icon;
}

function extractCode(block: HTMLElement): string {
  const lineCodes = block.querySelectorAll<HTMLElement>('.ec-line > .code');
  if (lineCodes.length > 0) {
    return Array.from(lineCodes, (line) => line.textContent ?? '').join('\n');
  }
  const code = block.querySelector('pre code');
  const raw = code?.textContent ?? '';
  return raw.endsWith('\n') ? raw.slice(0, -1) : raw;
}

function legacyCopy(text: string): boolean {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '0';
  textarea.style.left = '-9999px';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  let copied = false;
  try {
    const legacyDocument = document as unknown as {
      execCommand?: (commandId: string) => boolean;
    };
    copied = legacyDocument.execCommand?.('copy') ?? false;
  } catch {
    copied = false;
  }
  textarea.remove();
  return copied;
}

async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // 权限或非安全上下文失败时回退到选区复制
    }
  }
  return legacyCopy(text);
}

function setButtonState(button: HTMLButtonElement, state: CopyState): void {
  const timer = resetTimers.get(button);
  if (timer !== undefined) {
    window.clearTimeout(timer);
    resetTimers.delete(button);
  }

  button.classList.toggle('is-copied', state === 'copied');
  button.classList.toggle('is-failed', state === 'failed');
  button.setAttribute('aria-label', LABELS[state]);

  if (button.dataset.codeCopyState !== state) {
    button.dataset.codeCopyState = state;
    for (const icon of button.querySelectorAll<HTMLElement>('.code-copy-icon')) {
      icon.classList.add('is-leaving');
    }
    const nextIcon = createCopyIcon(state);
    nextIcon.classList.add('is-entering');
    button.appendChild(nextIcon);
    void nextIcon.offsetWidth;
    nextIcon.classList.remove('is-entering');

    const previousCleanup = iconCleanupTimers.get(button);
    if (previousCleanup !== undefined) window.clearTimeout(previousCleanup);
    const cleanup = window.setTimeout(() => {
      iconCleanupTimers.delete(button);
      for (const icon of button.querySelectorAll('.code-copy-icon.is-leaving')) {
        icon.remove();
      }
    }, ICON_SWAP_CLEANUP);
    iconCleanupTimers.set(button, cleanup);
  }

  if (state !== 'copy') {
    const next = window.setTimeout(() => {
      resetTimers.delete(button);
      if (button.isConnected) setButtonState(button, 'copy');
    }, RESET_DELAY);
    resetTimers.set(button, next);
  }
}

function updateScrollRegion(pre: HTMLElement): void {
  const scrollable = pre.scrollWidth > pre.clientWidth;
  if (scrollable) {
    if (!pre.hasAttribute('tabindex')) pre.tabIndex = 0;
    pre.setAttribute('role', 'region');
  } else if (pre.hasAttribute('tabindex')) {
    pre.removeAttribute('tabindex');
    pre.removeAttribute('role');
  }
}

function decorateBlock(block: HTMLElement, resizeObservers: ResizeObserver[]): void {
  if (block.dataset.codeCopyReady === 'true') return;
  const frame =
    block.querySelector<HTMLElement>(':scope > .frame') ??
    block.querySelector<HTMLElement>('.frame');
  if (!frame) return;

  block.dataset.codeCopyReady = 'true';
  decorateCodeHeader(block);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'code-copy';
  button.dataset.codeCopyState = 'copy';
  button.setAttribute('aria-label', LABELS.copy);
  button.appendChild(createCopyIcon('copy'));
  frame.appendChild(button);

  const pre = frame.querySelector<HTMLElement>(':scope > pre');
  if (pre) {
    updateScrollRegion(pre);
    const observer = new ResizeObserver(() => updateScrollRegion(pre));
    observer.observe(pre);
    resizeObservers.push(observer);
  }
}

/** 为正文与评论里的 Expressive Code 代码块注入自绘复制按钮。 */
export function initCodeCopy(): void {
  onPageMount(() => {
    const root = document.getElementById('main') ?? document.body;
    const resizeObservers: ResizeObserver[] = [];
    const decorate = (block: HTMLElement) => decorateBlock(block, resizeObservers);

    const scan = () => {
      root
        .querySelectorAll<HTMLElement>('.expressive-code:not([data-code-copy-ready])')
        .forEach(decorate);
    };

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const button = target.closest<HTMLButtonElement>('.code-copy');
      if (!button) return;
      const block = button.closest<HTMLElement>('.expressive-code');
      if (!block) return;
      void copyText(extractCode(block)).then((copied) => {
        if (button.isConnected) setButtonState(button, copied ? 'copied' : 'failed');
      });
    };

    const observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!(node instanceof Element) || !node.isConnected) continue;
          if (node.matches('.expressive-code:not([data-code-copy-ready])')) {
            decorate(node as HTMLElement);
          }
          node
            .querySelectorAll<HTMLElement>('.expressive-code:not([data-code-copy-ready])')
            .forEach(decorate);
        }
      }
    });

    document.addEventListener('click', onClick);
    observer.observe(root, { childList: true, subtree: true });
    scan();

    return () => {
      document.removeEventListener('click', onClick);
      observer.disconnect();
      for (const resizeObserver of resizeObservers) resizeObserver.disconnect();
    };
  });
}
