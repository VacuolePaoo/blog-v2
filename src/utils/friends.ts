import { parse } from 'yaml';
import rawFriends from '../data/friends.yaml?raw';

export interface FriendLink {
  name: string;
  url: string;
  avatar: string;
  description: string;
  feed?: string;
}

export interface FriendCategory {
  title: string;
  links: FriendLink[];
}

interface FriendsFile {
  categories?: FriendCategory[];
}

function isValidFriend(friend: FriendLink | null | undefined): friend is FriendLink {
  return Boolean(friend?.name && friend.url);
}

/** 解析并过滤空分类，供友链页面与 OPML 端点共用。 */
export function getFriendCategories(): FriendCategory[] {
  const data = parse(rawFriends) as FriendsFile | null;
  return (data?.categories ?? [])
    .map((category) => ({
      title: category.title,
      links: (category.links ?? []).filter(isValidFriend),
    }))
    .filter((category) => Boolean(category.title && category.links.length > 0));
}

export function getFriendLinks(): FriendLink[] {
  return getFriendCategories().flatMap((category) => category.links);
}
