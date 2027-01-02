import { type CollectionEntry, getCollection } from 'astro:content';
import {
  categoryConfig,
  defaultCategory,
  defaultCategoryIcon,
  profileConfig,
  site,
} from '../config/site';
import { getCategoryUrl, getPageUrl, getPostUrl } from './url';

export type Post = CollectionEntry<'posts'>;

interface PostContentData {
  plainText: string;
  wordCount: number;
}

const contentCache = new Map<string, { body: string; data: PostContentData }>();

/** 列表、归档、订阅与搜索统一过滤草稿。 */
export async function getSortedPosts(): Promise<Post[]> {
  return getPosts(false);
}

/** 文章路由入口：开发环境额外生成草稿页，便于通过 URL 直接预览。 */
export async function getPostRoutes(): Promise<Post[]> {
  return getPosts(import.meta.env.DEV);
}

async function getPosts(includeDrafts: boolean): Promise<Post[]> {
  const posts = await getCollection('posts', ({ data }) => includeDrafts || !data.draft);
  return posts.sort((a, b) => {
    const diff = b.data.published.valueOf() - a.data.published.valueOf();
    if (diff !== 0) return diff;
    return a.id.localeCompare(b.id);
  });
}

function stripMarkdown(markdown: string): string {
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

function countWords(text: string): number {
  const cjk = text.match(/[\u4e00-\u9fff]/g)?.length ?? 0;
  const latinWords = text
    .replace(/[\u4e00-\u9fff]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return cjk + latinWords;
}

function getPostContent(post: Post): PostContentData {
  const body = post.body ?? '';
  const cached = contentCache.get(post.id);
  if (cached && cached.body === body) return cached.data;
  const plainText = stripMarkdown(body);
  const data = { plainText, wordCount: countWords(plainText) };
  contentCache.set(post.id, { body, data });
  return data;
}

/** 同一篇文章的正文字符串，摘要、字数、搜索与元数据共用。 */
export function getPostPlainText(post: Post): string {
  return getPostContent(post).plainText;
}

export function getExcerpt(post: Post, maxLength = 160): string {
  if (post.data.description) return post.data.description;
  const text = getPostPlainText(post);
  return text.length > maxLength ? `${text.slice(0, maxLength)}…` : text;
}

export function getWordCount(post: Post): number {
  return getPostContent(post).wordCount;
}

export function getPostCategory(post: Pick<Post, 'data'>): string {
  return post.data.category || defaultCategory;
}

export function getCategoryIcon(category?: string): string {
  return categoryConfig[category ?? '']?.icon ?? defaultCategoryIcon;
}

export interface PostMetaData {
  title: string;
  published: Date;
  updated: Date;
  showUpdated: boolean;
  category: string;
  categoryIcon: string;
  categoryUrl: string;
  wordCount: number;
  postUrl: string;
  stale: boolean;
}

/** 汇总文章卡片与文章页头部共用的展示数据。 */
export function getPostMeta(post: Post): PostMetaData {
  const published = post.data.published;
  const updated = post.data.updated ?? published;
  const category = getPostCategory(post);
  return {
    title: post.data.title,
    published,
    updated,
    showUpdated:
      post.data.updated !== undefined && post.data.updated.valueOf() !== published.valueOf(),
    category,
    categoryIcon: getCategoryIcon(category),
    categoryUrl: getCategoryUrl(category),
    wordCount: getWordCount(post),
    postUrl: getPostUrl(post),
    stale: isStale(post),
  };
}

export interface TaxonomyItem {
  name: string;
  count: number;
}

export function getCategories(posts: Post[]): TaxonomyItem[] {
  const map = new Map<string, number>();
  for (const post of posts) {
    const key = getPostCategory(post);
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

export function getTotalWordCount(posts: Post[]): number {
  return posts.reduce((total, post) => total + getWordCount(post), 0);
}

export interface ArchiveGroup {
  year: number;
  posts: Post[];
}

export interface ArchiveYearMeta {
  age: number;
  identity?: string;
}

/** 归档年份标题的年龄与身份信息，年龄按出生年份与归档年份的差值计算。 */
export function getArchiveYearMeta(year: number): ArchiveYearMeta {
  const identity = profileConfig.identities.find(
    ({ startYear, endYear }) => year >= startYear && year <= endYear,
  )?.label;
  return {
    age: Math.max(0, year - profileConfig.birthYear),
    identity,
  };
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

export type PostPage = {
  currentPage: number;
  totalPages: number;
  posts: Post[];
  prevUrl?: string;
  nextUrl?: string;
};

/** 统一文章分页计算，首页与分页页共用同一套切片和链接逻辑。 */
export function getPostPage(
  posts: Post[],
  requestedPage = 1,
  pageSize = site.date.pageSize,
): PostPage {
  const totalPages = Math.max(1, Math.ceil(posts.length / pageSize));
  const currentPage = Math.min(Math.max(1, Math.trunc(requestedPage) || 1), totalPages);
  const start = (currentPage - 1) * pageSize;
  return {
    currentPage,
    totalPages,
    posts: posts.slice(start, start + pageSize),
    prevUrl: currentPage > 1 ? getPageUrl(currentPage - 1) : undefined,
    nextUrl: currentPage < totalPages ? getPageUrl(currentPage + 1) : undefined,
  };
}

export function isStale(post: Post): boolean {
  const warnDays = post.data.warnDays ?? site.date.defaultWarnDays;
  const updated = post.data.updated ?? post.data.published;
  const days = (Date.now() - updated.getTime()) / 86_400_000;
  return days > warnDays;
}
