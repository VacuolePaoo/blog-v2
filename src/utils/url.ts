import { site } from '../config/site';

type PostRef = { id: string };

function normalizeSiteBase(base: string | URL = site.info.url): string {
  const value = base instanceof URL ? base.href : base;
  return value.endsWith('/') ? value : `${value}/`;
}

export function getSiteRoot(base: string | URL = site.info.url): string {
  return normalizeSiteBase(base);
}

export function getAbsoluteUrl(path: string, base: string | URL = site.info.url): string {
  return new URL(path, normalizeSiteBase(base)).href;
}

export function getPostUrl(post: PostRef | string): string {
  const id = typeof post === 'string' ? post : post.id;
  return `/posts/${id}/`;
}

export function getPostMarkdownUrl(post: PostRef | string): string {
  const id = typeof post === 'string' ? post : post.id;
  return `/posts/${id}.md`;
}

export function getCategoryUrl(category: string): string {
  return `/categories/${encodeURIComponent(category)}/`;
}

export function getTagUrl(tag: string): string {
  return `/tags/${encodeURIComponent(tag)}/`;
}

export function getPageUrl(page: number): string {
  return page <= 1 ? '/' : `/page/${page}/`;
}
