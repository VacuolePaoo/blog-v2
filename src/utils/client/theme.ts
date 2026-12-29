export type ThemeMode = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'theme';
const media = window.matchMedia('(prefers-color-scheme: dark)');

export function getStoredTheme(): ThemeMode {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (value === 'light' || value === 'dark' || value === 'system') return value;
  } catch {
    // 隐私模式下忽略存储异常
  }
  return 'system';
}

export function applyTheme(mode: ThemeMode): void {
  const isDark = mode === 'dark' || (mode === 'system' && media.matches);
  document.documentElement.classList.toggle('dark', isDark);
  syncToggleButtons(mode);
}

export function cycleTheme(): ThemeMode {
  const isCurrentlyDark = document.documentElement.classList.contains('dark');
  const next: ThemeMode = isCurrentlyDark ? 'light' : 'dark';
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // 忽略存储失败，仍然即时切换当前页面主题
  }
  applyTheme(next);
  return next;
}

const LABELS: Record<ThemeMode, string> = {
  light: '浅色模式',
  dark: '深色模式',
  system: '跟随系统',
};

function syncToggleButtons(mode: ThemeMode): void {
  const resolved = mode === 'dark' || (mode === 'system' && media.matches) ? 'dark' : 'light';
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((btn) => {
    btn.setAttribute('aria-label', `当前为${LABELS[resolved]}，点击切换`);
    btn.title = `切换主题（当前：${LABELS[resolved]}）`;
    btn.querySelectorAll<HTMLElement>('[data-theme-icon]').forEach((icon) => {
      icon.hidden = icon.dataset.themeIcon !== resolved;
    });
  });
}

let bound = false;

export function initThemeController(): void {
  applyTheme(getStoredTheme());
  if (bound) return;
  bound = true;
  document.addEventListener('click', (event) => {
    const target = (event.target as Element | null)?.closest('[data-theme-toggle]');
    if (target) cycleTheme();
  });
  media.addEventListener('change', () => {
    if (getStoredTheme() === 'system') applyTheme('system');
  });
}
