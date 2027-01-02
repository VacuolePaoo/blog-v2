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

const friendCategories: FriendCategory[] = (
  (parse(rawFriends) as FriendsFile | null)?.categories ?? []
)
  .map((category) => ({
    title: category.title,
    links: (category.links ?? []).filter(isValidFriend),
  }))
  .filter((category) => Boolean(category.title && category.links.length > 0));

const friendLinks: FriendLink[] = friendCategories.flatMap((category) => category.links);

/** 供友链页面使用的已解析分类数据。 */
export function getFriendCategories(): FriendCategory[] {
  return friendCategories;
}

/** 供 OPML 端点使用的已解析友链列表。 */
export function getFriendLinks(): FriendLink[] {
  return friendLinks;
}
