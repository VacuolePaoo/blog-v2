<script lang="ts">
  import { onMount } from 'svelte';

  interface SearchResult {
    id: string;
    title: string;
    url: string;
    description: string;
    category: string;
    tags: string[];
  }

  let dialog: HTMLDialogElement;
  let input: HTMLInputElement;
  let query = $state('');
  let results = $state<SearchResult[]>([]);
  let loading = $state(false);
  let loaded = $state(false);
  let activeIndex = $state(0);
  let loadError = $state('');

  type OramaDb = ReturnType<typeof import('../../utils/search')['createSearchIndex']>;
  let db: OramaDb | null = null;
  let searchFn: typeof import('@orama/orama').search | null = null;
  let initPromise: Promise<void> | null = null;

  function ensureIndex(): Promise<void> {
    if (loaded) return Promise.resolve();
    if (initPromise) return initPromise;
    loading = true;
    initPromise = (async () => {
      const [{ load, search }, { createSearchIndex }] = await Promise.all([
        import('@orama/orama'),
        import('../../utils/search'),
      ]);
      searchFn = search;
      db = createSearchIndex();
      const res = await fetch('/search.json');
      if (!res.ok) throw new Error('索引加载失败');
      const raw = await res.json();
      await load(db, raw);
      loaded = true;
      loading = false;
    })().catch((err) => {
      initPromise = null;
      loading = false;
      loadError = '搜索索引暂时无法加载，请稍后重试。';
      throw err;
    });
    return initPromise;
  }

  let debounceTimer: ReturnType<typeof setTimeout> | undefined;

  async function runSearch(term: string) {
    query = term;
    clearTimeout(debounceTimer);
    const value = term.trim();
    if (!value) {
      results = [];
      activeIndex = 0;
      return;
    }
    debounceTimer = setTimeout(async () => {
      try {
        await ensureIndex();
        if (!db || !searchFn || query.trim() !== value) return;
        const res = await searchFn(db, {
          term: value,
          limit: 12,
          properties: ['title', 'tags', 'category', 'description', 'body'],
        });
        results = res.hits.map((hit) => hit.document as unknown as SearchResult);
        activeIndex = 0;
      } catch {
        // 错误状态由 ensureIndex 中 loadError 提示
      }
    }, 120);
  }

  async function openSearch() {
    if (!dialog.open) {
      dialog.showModal();
      query = '';
      results = [];
      activeIndex = 0;
      loadError = '';
      setTimeout(() => input?.focus(), 20);
      ensureIndex().catch(() => {});
    } else {
      input?.focus();
    }
  }

  function closeSearch() {
    if (dialog?.open) dialog.close();
  }

  function focusResult(index: number) {
    const links = dialog?.querySelectorAll<HTMLAnchorElement>('a.search-result');
    if (!links || links.length === 0) return;
    const normalized = Math.min(Math.max(index, 0), links.length - 1);
    activeIndex = normalized;
    links[normalized]?.focus();
  }

  function onDialogKeydown(event: KeyboardEvent) {
    const target = event.target as HTMLElement | null;
    const fromInput = target?.tagName === 'INPUT';
    const fromResult = target?.classList.contains('search-result') ?? false;
    if (!fromInput && !fromResult) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (results.length === 0) return;
      const links = dialog?.querySelectorAll<HTMLAnchorElement>('a.search-result');
      const current = links ? Array.from(links).indexOf(document.activeElement as HTMLAnchorElement) : -1;
      focusResult(current === -1 ? 0 : current + 1);
      return;
    }
    if (event.key === 'ArrowUp') {
      const links = dialog?.querySelectorAll<HTMLAnchorElement>('a.search-result');
      const current = links ? Array.from(links).indexOf(document.activeElement as HTMLAnchorElement) : -1;
      event.preventDefault();
      if (current <= 0) {
        activeIndex = 0;
        input?.focus();
        return;
      }
      focusResult(current - 1);
    }
  }

  onMount(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = (e.target as Element | null)?.closest('[data-open-search]');
      if (target) {
        e.preventDefault();
        void openSearch();
      }
    };
    const onKeydown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        void openSearch();
        return;
      }
      const target = e.target as HTMLElement | null;
      const inField = target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
      if (e.key === '/' && !inField && !dialog.open) {
        e.preventDefault();
        void openSearch();
      }
    };
    const onBeforeSwap = () => closeSearch();

    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKeydown);
    document.addEventListener('astro:before-swap', onBeforeSwap);
    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onKeydown);
      document.removeEventListener('astro:before-swap', onBeforeSwap);
      clearTimeout(debounceTimer);
    };
  });
</script>

<dialog
  bind:this={dialog}
  class="search-dialog"
  aria-label="站内搜索"
  onkeydown={onDialogKeydown}
  onclick={(e) => {
    if (e.target === dialog) closeSearch();
  }}
>
  <div class="flex items-center justify-between border-b border-border-color pb-3">
    <input
      bind:this={input}
      type="search"
      value={query}
      oninput={(e) => runSearch(e.currentTarget.value)}
      placeholder="搜索标题、标签或正文…"
      class="text-text-primary placeholder:text-text-tertiary w-full bg-transparent text-base leading-6 outline-none"
      autocomplete="off"
    />
    <button type="button" class="btn-icon shrink-0" onclick={closeSearch} aria-label="关闭搜索">
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
    </button>
  </div>

  <div class="mt-3 max-h-[60vh] overflow-y-auto">
    {#if loadError}
      <p class="py-6 text-sm leading-5 text-text-second">{loadError}</p>
    {:else if !query.trim()}
      <p class="py-6 text-2xs leading-relaxed text-text-tertiary">输入关键词开始搜索，使用上下方向键选择，回车打开，Esc 关闭。</p>
    {:else if loading && results.length === 0}
      <p class="py-6 text-sm leading-5 text-text-second">正在准备搜索索引…</p>
    {:else if results.length === 0}
      <p class="py-6 text-sm leading-5 text-text-second">没有找到与「{query}」相关的文章。</p>
    {:else}
      <ul class="space-y-1">
        {#each results as item, i (item.id)}
          <li>
            <a
              href={item.url}
              class={`search-result block rounded-md px-3 py-2.5 no-underline ${i === activeIndex ? 'bg-background-secondary' : ''}`}
              onfocus={() => (activeIndex = i)}
            >
              <span class="block text-base leading-6 font-medium text-text-primary">{item.title}</span>
              <span class="mt-0.5 line-clamp-2 block text-2xs leading-5 text-text-second">{item.description || item.category}</span>
            </a>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</dialog>

<style>
  .search-dialog {
    width: min(560px, calc(100vw - 2rem));
    max-width: none;
    max-height: 85vh;
    margin: 12vh auto auto;
    padding: 18px 20px 20px;
    border: 1px solid var(--border-color);
    border-radius: var(--radius-lg);
    background: var(--background-color);
    color: var(--text-primary);
    box-shadow: 0 12px 32px -8px rgb(0 0 0 / 0.14);
  }
  :global(html.dark) .search-dialog {
    box-shadow: 0 12px 32px -8px rgb(0 0 0 / 0.5);
  }
  .search-dialog::backdrop {
    background: rgb(0 0 0 / 0.4);
  }
  .search-result:hover,
  .search-result:focus-visible {
    background: var(--background-secondary);
  }
</style>

