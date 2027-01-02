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
const resetTimers = new WeakMap<HTMLButtonElement, number>();

function createCopyButton(): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'code-copy';
  button.dataset.codeCopyState = 'copy';
  button.setAttribute('aria-label', LABELS.copy);
  button.innerHTML = (Object.keys(ICONS) as CopyState[])
    .map(
      (state) =>
        `<span class="code-copy-icon" data-icon="${state}" aria-hidden="true">${ICONS[state]}</span>`,
    )
    .join('');
  return button;
}

function extractCode(block: HTMLElement): string {
  const lines = block.querySelectorAll<HTMLElement>('.ec-line > .code');
  if (lines.length > 0) {
    return Array.from(lines, (line) => line.textContent ?? '').join('\n');
  }
  return (block.querySelector('pre')?.textContent ?? '').replace(/\n$/, '');
}

async function copyCode(block: HTMLElement): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(extractCode(block));
    return true;
  } catch {
    return false;
  }
}

function setButtonState(button: HTMLButtonElement, state: CopyState): void {
  const timer = resetTimers.get(button);
  if (timer !== undefined) {
    window.clearTimeout(timer);
    resetTimers.delete(button);
  }

  button.dataset.codeCopyState = state;
  button.setAttribute('aria-label', LABELS[state]);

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
    pre.setAttribute('aria-label', '代码');
  } else if (pre.hasAttribute('tabindex')) {
    pre.removeAttribute('tabindex');
    pre.removeAttribute('role');
    pre.removeAttribute('aria-label');
  }
}

function decorateBlock(block: HTMLElement, resizeObserver: ResizeObserver): void {
  if (block.dataset.codeCopyReady === 'true') return;
  const frame =
    block.querySelector<HTMLElement>(':scope > .frame') ??
    block.querySelector<HTMLElement>('.frame');
  if (!frame) return;

  block.dataset.codeCopyReady = 'true';
  frame.appendChild(createCopyButton());

  const pre = frame.querySelector<HTMLElement>(':scope > pre');
  if (pre) {
    updateScrollRegion(pre);
    resizeObserver.observe(pre);
  }
}

/** 为正文与评论里的 Expressive Code 代码块注入自绘复制按钮。 */
export function initCodeCopy(): void {
  onPageMount(({ signal }) => {
    const root = document.getElementById('main') ?? document.body;
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        updateScrollRegion(entry.target as HTMLElement);
      }
    });
    const decorate = (block: HTMLElement) => decorateBlock(block, resizeObserver);

    const scan = () => {
      root
        .querySelectorAll<HTMLElement>('.expressive-code:not([data-code-copy-ready])')
        .forEach(decorate);
    };

    document.addEventListener(
      'click',
      (event) => {
        const target = event.target;
        if (!(target instanceof Element)) return;
        const button = target.closest<HTMLButtonElement>('.code-copy');
        const block = button?.closest<HTMLElement>('.expressive-code');
        if (!button || !block) return;
        void copyCode(block).then((copied) => {
          if (button.isConnected) setButtonState(button, copied ? 'copied' : 'failed');
        });
      },
      { signal },
    );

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

    observer.observe(root, { childList: true, subtree: true });
    scan();

    return () => {
      observer.disconnect();
      resizeObserver.disconnect();
    };
  });
}
