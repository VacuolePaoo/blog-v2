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
  icon: string;
  links: FriendLink[];
}

export interface FriendsData {
  categories: FriendCategory[];
}

/** 解析并过滤空分类，供友链页面与 OPML 端点共用。 */
export function getFriendsData(): FriendsData {
  const data = parse(rawFriends) as FriendsData;
  return {
    categories: data.categories.filter((category) => category.links.length > 0),
  };
}

export function getFriendLinks(): FriendLink[] {
  return getFriendsData().categories.flatMap((category) => category.links);
}
