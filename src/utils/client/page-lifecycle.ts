type Cleanup = () => void;
type MountFn = () => Cleanup | undefined;

interface MountEntry {
  mount: MountFn;
  cleanup?: Cleanup;
}

const entries = new Set<MountEntry>();
let initialized = false;
let swapped = false;

function runAll(): void {
  for (const entry of entries) {
    entry.cleanup?.();
    entry.cleanup = undefined;
    const result = entry.mount();
    if (typeof result === 'function') entry.cleanup = result;
  }
}

function cleanupAll(): void {
  for (const entry of entries) {
    entry.cleanup?.();
    entry.cleanup = undefined;
  }
}

function initLifecycle(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  document.addEventListener('astro:before-swap', () => {
    swapped = true;
    cleanupAll();
  });
  document.addEventListener('astro:page-load', () => {
    if (!swapped) return;
    swapped = false;
    runAll();
  });
}

/** 绑定当前页面 DOM 的挂载逻辑，在 Swup 换页前清理、换页后重挂。 */
export function onPageMount(mount: MountFn): () => void {
  initLifecycle();
  const entry: MountEntry = { mount };
  entries.add(entry);
  const result = mount();
  if (typeof result === 'function') entry.cleanup = result;
  return () => {
    entry.cleanup?.();
    entries.delete(entry);
  };
}
