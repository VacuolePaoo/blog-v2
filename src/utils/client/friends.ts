import { onPageMount } from './page-lifecycle';

/** 友链页随机排序、随机串门与头像失败兜底，随 Swup 页面切换挂载和清理。 */
export function initFriends(): void {
  onPageMount(() => {
    const lists = document.querySelectorAll<HTMLElement>('[data-friends-list]');
    const button = document.getElementById('random-visit');
    const avatars = Array.from(
      document.querySelectorAll<HTMLImageElement>('main [data-friend-avatar]'),
    );
    if (lists.length === 0 && !button && avatars.length === 0) return;

    const cleanups: (() => void)[] = [];

    for (const list of lists) {
      const items = Array.from(list.children) as HTMLElement[];
      for (let i = items.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [items[i], items[j]] = [items[j], items[i]];
      }
      for (const item of items) list.appendChild(item);
    }

    for (const avatar of avatars) {
      const onError = () => {
        avatar.hidden = true;
      };
      avatar.addEventListener('error', onError);
      if (avatar.complete && avatar.naturalWidth === 0) avatar.hidden = true;
      cleanups.push(() => avatar.removeEventListener('error', onError));
    }

    if (button instanceof HTMLButtonElement) {
      const onClick = () => {
        const links = Array.from(
          document.querySelectorAll<HTMLAnchorElement>('main [data-friend-link]'),
        );
        if (links.length === 0) return;
        const pick = links[Math.floor(Math.random() * links.length)];
        window.open(pick.href, '_blank', 'noopener,noreferrer');
      };
      button.addEventListener('click', onClick);
      cleanups.push(() => button.removeEventListener('click', onClick));
    }

    return () => {
      for (const cleanup of cleanups) cleanup();
    };
  });
}
