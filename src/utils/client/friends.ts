import { onPageMount } from './page-lifecycle';

/** 友链页随机排序与随机串门，随 Swup 页面切换挂载和清理。 */
export function initFriends(): void {
  onPageMount(() => {
    const lists = document.querySelectorAll<HTMLElement>('[data-friends-list]');
    const button = document.getElementById('random-visit');
    if (lists.length === 0 && !button) return;

    for (const list of lists) {
      const items = Array.from(list.children) as HTMLElement[];
      for (let i = items.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [items[i], items[j]] = [items[j], items[i]];
      }
      for (const item of items) list.appendChild(item);
    }

    if (!(button instanceof HTMLButtonElement)) return;
    const onClick = () => {
      const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('.friend-name'));
      if (links.length === 0) return;
      const pick = links[Math.floor(Math.random() * links.length)];
      window.open(pick.href, '_blank', 'noopener,noreferrer');
    };
    button.addEventListener('click', onClick);

    return () => {
      button.removeEventListener('click', onClick);
    };
  });
}
