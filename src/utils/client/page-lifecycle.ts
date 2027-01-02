type Cleanup = () => void;
export type MountFn = (context: { signal: AbortSignal }) => Cleanup | undefined;

interface MountEntry {
  mount: MountFn;
  cleanup?: Cleanup;
  controller?: AbortController;
}

const entries = new Set<MountEntry>();
let initialized = false;
let swapped = false;

function mountEntry(entry: MountEntry): void {
  const controller = new AbortController();
  entry.controller = controller;
  const cleanup = entry.mount({ signal: controller.signal });
  if (typeof cleanup === 'function') entry.cleanup = cleanup;
}

function cleanupEntry(entry: MountEntry): void {
  entry.controller?.abort();
  entry.controller = undefined;
  entry.cleanup?.();
  entry.cleanup = undefined;
}

function initLifecycle(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  document.addEventListener('astro:before-swap', () => {
    swapped = true;
    for (const entry of entries) cleanupEntry(entry);
  });
  document.addEventListener('astro:page-load', () => {
    if (!swapped) return;
    swapped = false;
    for (const entry of entries) mountEntry(entry);
  });
}

/** 挂载绑定当前页面 DOM 的逻辑，换页前自动中止 signal 并执行清理，换页后重新挂载。 */
export function onPageMount(mount: MountFn): void {
  initLifecycle();
  const entry: MountEntry = { mount };
  entries.add(entry);
  mountEntry(entry);
}
