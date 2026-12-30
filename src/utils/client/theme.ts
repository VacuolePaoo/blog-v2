export type ThemeMode = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'theme';
const MODES: ThemeMode[] = ['light', 'dark', 'system'];
const media = window.matchMedia('(prefers-color-scheme: dark)');

const LABELS: Record<ThemeMode, string> = {
  light: '浅色模式',
  dark: '深色模式',
  system: '跟随系统',
};

function isThemeMode(value: string | null): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system';
}

export function getStoredTheme(): ThemeMode {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (isThemeMode(value)) return value;
  } catch {
    // 隐私模式下忽略存储异常
  }
  return 'system';
}

let currentMode: ThemeMode = getStoredTheme();

function isDarkMode(mode: ThemeMode): boolean {
  return mode === 'dark' || (mode === 'system' && media.matches);
}

/** 主题切换不做颜色过渡：切换瞬间临时关闭全局 transition，落地后恢复。 */
function applyTheme(mode: ThemeMode, instant = true): void {
  const root = document.documentElement;
  if (instant) root.classList.add('theme-switching');
  root.classList.toggle('dark', isDarkMode(mode));
  if (instant) {
    void root.offsetHeight;
    root.classList.remove('theme-switching');
  }
  syncToggleButtons(mode);
}

export function setTheme(mode: ThemeMode): void {
  currentMode = mode;
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // 忽略存储失败，仍然即时切换当前页面主题
  }
  applyTheme(mode);
}

export function cycleTheme(): ThemeMode {
  const next = MODES[(MODES.indexOf(currentMode) + 1) % MODES.length];
  setTheme(next);
  return next;
}

function getThemeToggle(): HTMLButtonElement | null {
  return document.querySelector<HTMLButtonElement>('[data-theme-toggle]');
}

function getThemeOptions(): HTMLButtonElement[] {
  return Array.from(document.querySelectorAll<HTMLButtonElement>('[data-theme-option]'));
}

function setThemeMenuOpen(open: boolean): void {
  const toggle = getThemeToggle();
  const container = toggle?.closest<HTMLElement>('.theme-toggle');
  if (!toggle || !container) return;
  container.classList.toggle('is-menu-open', open);
  toggle.setAttribute('aria-expanded', String(open));
}

function focusThemeOption(index: number): void {
  const options = getThemeOptions();
  if (options.length === 0) return;
  const normalized = ((index % options.length) + options.length) % options.length;
  options[normalized]?.focus();
}

function moveThemeOptionFocus(step: number): void {
  const options = getThemeOptions();
  const current = options.indexOf(document.activeElement as HTMLButtonElement);
  focusThemeOption(current === -1 ? (step > 0 ? 0 : -1) : current + step);
}

function syncToggleButtons(mode: ThemeMode): void {
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((btn) => {
    btn.setAttribute('aria-label', `当前主题：${LABELS[mode]}，点击切换`);
    btn.title = `切换主题（当前：${LABELS[mode]}）`;
    btn.querySelectorAll<HTMLElement>('[data-theme-icon]').forEach((icon) => {
      icon.hidden = icon.dataset.themeIcon !== mode;
    });
  });
  document.querySelectorAll<HTMLButtonElement>('[data-theme-option]').forEach((option) => {
    const checked = option.dataset.themeOption === mode;
    option.setAttribute('aria-checked', String(checked));
    const check = option.querySelector<HTMLElement>('[data-theme-check]');
    if (check) check.hidden = !checked;
  });
}

let bound = false;

export function initThemeController(): void {
  applyTheme(currentMode);
  if (bound) return;
  bound = true;

  const hoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
  let pointerInside = false;
  const getContainer = (target: EventTarget | null): HTMLElement | null => {
    if (!(target instanceof Element)) return null;
    return target.closest<HTMLElement>('.theme-toggle');
  };

  document.addEventListener('click', (event) => {
    const target = (event.target as Element | null)?.closest<HTMLElement>(
      '[data-theme-option], [data-theme-toggle]',
    );
    if (!target) return;
    const container = getContainer(target);
    if (target.dataset.themeOption) {
      if (isThemeMode(target.dataset.themeOption)) setTheme(target.dataset.themeOption);
      if (event.detail === 0 && container) {
        getThemeToggle()?.focus();
        setThemeMenuOpen(false);
      }
      return;
    }
    cycleTheme();
    if (container && hoverQuery.matches && pointerInside) setThemeMenuOpen(true);
  });

  document.addEventListener('pointerover', (event) => {
    if (!hoverQuery.matches) return;
    const container = getContainer(event.target);
    if (!container) return;
    pointerInside = true;
    setThemeMenuOpen(true);
  });

  document.addEventListener('pointerout', (event) => {
    if (!hoverQuery.matches) return;
    const container = getContainer(event.target);
    if (!container) return;
    const next = event.relatedTarget;
    if (next instanceof Node && container.contains(next)) return;
    pointerInside = false;
    const active = document.activeElement;
    if (
      active instanceof HTMLElement &&
      container.contains(active) &&
      active.matches(':focus-visible')
    ) {
      return;
    }
    setThemeMenuOpen(false);
  });

  document.addEventListener('focusin', (event) => {
    const target = event.target;
    const container = getContainer(target);
    if (!container || !(target instanceof HTMLElement)) return;
    if (target.matches('[data-theme-option]') || target.matches(':focus-visible')) {
      setThemeMenuOpen(true);
    }
  });

  document.addEventListener('focusout', (event) => {
    const container = getContainer(event.target);
    if (!container || pointerInside) return;
    const next = event.relatedTarget;
    if (next instanceof Node && container.contains(next)) return;
    setThemeMenuOpen(false);
  });

  document.addEventListener('keydown', (event) => {
    const container = getContainer(event.target);
    const toggle = getThemeToggle();
    if (!container || !toggle) return;
    const active = document.activeElement;
    const menuOpen = container.classList.contains('is-menu-open');
    const inMenu = active instanceof HTMLElement && active !== toggle && container.contains(active);

    if (event.key === 'Escape' && menuOpen) {
      event.preventDefault();
      toggle.focus();
      setThemeMenuOpen(false);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (active === toggle) {
        event.preventDefault();
        setThemeMenuOpen(true);
        focusThemeOption(event.key === 'ArrowDown' ? 0 : -1);
        return;
      }
      if (inMenu) {
        event.preventDefault();
        moveThemeOptionFocus(event.key === 'ArrowDown' ? 1 : -1);
      }
      return;
    }
    if (inMenu && (event.key === 'Home' || event.key === 'End')) {
      event.preventDefault();
      focusThemeOption(event.key === 'Home' ? 0 : -1);
    }
  });

  media.addEventListener('change', () => {
    if (currentMode === 'system') applyTheme('system');
  });
}
