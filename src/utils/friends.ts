import { parse } from 'yaml';
import rawFriends from '../data/friends.yaml?raw';

export interface FriendLink {
  name: string;
  url: string;
  avatar: string;
  description: string;
  feed?: string;
}

interface FriendsFile {
  friends?: FriendLink[];
}

/** 解析平铺的友链数据，供友链页与 OPML 端点共用。 */
export function getFriendLinks(): FriendLink[] {
  const data = parse(rawFriends) as FriendsFile | null;
  return (data?.friends ?? []).filter((friend) => Boolean(friend.name && friend.url));
}
