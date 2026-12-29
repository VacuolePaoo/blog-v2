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
