import { type CollectionEntry, getCollection } from 'astro:content';
import { site } from '../config/site';

export type Post = CollectionEntry<'posts'>;

export function getPostUrl(post: Post): string {
  return `/posts/${post.id}/`;
}

export function getPostMarkdownUrl(post: Post): string {
  return `/posts/${post.id}.md`;
}

/** 生产环境过滤草稿，开发环境保留草稿供预览。 */
export async function getSortedPosts(): Promise<Post[]> {
  const posts = await getCollection('posts', ({ data }) => !import.meta.env.PROD || !data.draft);
  return posts.sort((a, b) => {
    const diff = b.data.published.valueOf() - a.data.published.valueOf();
    if (diff !== 0) return diff;
    return a.id.localeCompare(b.id);
  });
}

export function getPlainText(markdown: string): string {
  return markdown
    .replace(/^---[\s\S]*?---/m, '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/:::\w+[^\n]*\n/g, ' ')
    .replace(/:::/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*#{1,6}\s+/gm, '')
    .replace(/[*_`>#~|[\]]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getExcerpt(post: Post, maxLength = 160): string {
  if (post.data.description) return post.data.description;
  const text = getPlainText(post.body ?? '');
  return text.length > maxLength ? `${text.slice(0, maxLength)}…` : text;
}

export function getWordCount(post: Post): number {
  const text = getPlainText(post.body ?? '');
  const cjk = text.match(/[一-鿿]/g)?.length ?? 0;
  const latinWords = text
    .replace(/[一-鿿]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return cjk + latinWords;
}

export interface TaxonomyItem {
  name: string;
  count: number;
}

export function getCategories(posts: Post[]): TaxonomyItem[] {
  const map = new Map<string, number>();
  for (const post of posts) {
    const key = post.data.category || '未分类';
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

export function getTags(posts: Post[]): TaxonomyItem[] {
  const map = new Map<string, number>();
  for (const post of posts) {
    for (const tag of post.data.tags) {
      map.set(tag, (map.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export interface ArchiveGroup {
  year: number;
  posts: Post[];
}

export function groupPostsByYear(posts: Post[]): ArchiveGroup[] {
  const map = new Map<number, Post[]>();
  for (const post of posts) {
    const year = post.data.published.getFullYear();
    if (!map.has(year)) map.set(year, []);
    map.get(year)?.push(post);
  }
  return Array.from(map.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([year, list]) => ({ year, posts: list }));
}

export function getAdjacentPosts(posts: Post[], currentId: string) {
  const index = posts.findIndex((p) => p.id === currentId);
  return {
    prev: index > 0 ? posts[index - 1] : undefined,
    next: index >= 0 && index < posts.length - 1 ? posts[index + 1] : undefined,
  };
}

export function getAgeYears(): number {
  const start = new Date(site.date.since).getTime();
  return Math.max(0, (Date.now() - start) / (365.25 * 86_400_000));
}

export function isStale(post: Post): boolean {
  const warnDays = post.data.warnDays ?? site.date.defaultWarnDays;
  const updated = post.data.updated ?? post.data.published;
  const days = (Date.now() - updated.getTime()) / 86_400_000;
  return days > warnDays;
}
