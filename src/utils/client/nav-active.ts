/** 在 header 持久保留时，根据当前 URL 同步文本导航的 aria-current 状态。 */
export function syncActiveNav(): void {
  const pathname = location.pathname;
  document.querySelectorAll<HTMLAnchorElement>('[data-nav-link]').forEach((link) => {
    const href = link.dataset.navLink || '/';
    let active = false;
    if (href === '/archive/') {
      active =
        pathname === href ||
        pathname.startsWith(href) ||
        pathname.startsWith('/posts/') ||
        pathname.startsWith('/page/');
    } else {
      active = pathname === href || pathname.startsWith(href);
    }
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

let menuBound = false;

function closeMobileMenu(restoreFocus = false): void {
  const toggle = document.querySelector<HTMLButtonElement>('[data-mobile-menu-toggle]');
  const menu = document.getElementById('mobile-menu');
  if (!menu || menu.hidden) return;
  menu.hidden = true;
  toggle?.setAttribute('aria-expanded', 'false');
  toggle?.setAttribute('aria-label', '打开菜单');
  if (restoreFocus) toggle?.focus();
}

/** 移动端折叠菜单：header 跨页保留，事件只绑定一次，换页时收起。 */
export function initMobileMenu(): void {
  if (menuBound) return;
  menuBound = true;
  document.addEventListener('click', (event) => {
    const target = event.target as Element | null;
    if (!target) return;
    if (target.closest('[data-mobile-menu-toggle]')) {
      const menu = document.getElementById('mobile-menu');
      const toggle = target.closest<HTMLButtonElement>('[data-mobile-menu-toggle]');
      if (!menu || !toggle) return;
      const willOpen = menu.hidden;
      menu.hidden = !willOpen;
      toggle.setAttribute('aria-expanded', String(willOpen));
      toggle.setAttribute('aria-label', willOpen ? '关闭菜单' : '打开菜单');
      return;
    }
    if (target.closest('#mobile-menu a') || !target.closest('#mobile-menu')) closeMobileMenu();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      const menu = document.getElementById('mobile-menu');
      if (menu && !menu.hidden) {
        event.preventDefault();
        closeMobileMenu(true);
      }
    }
  });
  document.addEventListener('astro:page-load', () => closeMobileMenu());
}

let bound = false;
export function initActiveNav(): void {
  syncActiveNav();
  if (bound) return;
  bound = true;
  document.addEventListener('astro:page-load', syncActiveNav);
  document.addEventListener('astro:after-swap', syncActiveNav);
}
