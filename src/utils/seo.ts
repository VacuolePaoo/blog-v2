import { navigation, site } from '../config/site';
import { getExcerpt, getPostCategory, type Post } from './posts';
import { getAbsoluteUrl, getCategoryUrl, getPostUrl, getSiteRoot } from './url';

export const DEFAULT_LANG = site.info.lang;
export const OG_IMAGE_FORMAT = 'jpeg';
export const OG_IMAGE_TYPE = 'image/jpeg';
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;

export function toHtmlLang(lang?: string): string {
  return lang?.trim().replace(/_/g, '-') || DEFAULT_LANG;
}

export function toOgLocale(lang: string): string {
  try {
    const { language, region } = new Intl.Locale(lang).maximize();
    return region ? `${language}_${region}` : language;
  } catch {
    return site.info.locale;
  }
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/** Matches the file path emitted by astro-takumi for each generated page. */
export function getOgImageUrl(pathname: string, siteUrl: string = site.info.url): string {
  const base = siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`;
  const normalized = pathname.replace(/^\/+/, '');

  let relative: string;
  if (!normalized) {
    relative = `index.${OG_IMAGE_FORMAT}`;
  } else if (/^404(?:\.html)?\/?$/.test(normalized)) {
    relative = `404.${OG_IMAGE_FORMAT}`;
  } else if (normalized.endsWith('/')) {
    relative = `${normalized}index.${OG_IMAGE_FORMAT}`;
  } else {
    relative = `${normalized}.${OG_IMAGE_FORMAT}`;
  }

  return new URL(relative, base).href;
}

interface PageSeoOptions {
  pathname: string;
  title?: string;
  description?: string;
  lang?: string;
}

/** 集中生成页面标题、描述、语言、canonical 与 OG 图片地址。 */
export function getPageSeo({
  pathname,
  title,
  description = site.info.description,
  lang = site.info.lang,
}: PageSeoOptions) {
  const fullTitle = title
    ? `${title} - ${site.info.title}`
    : `${site.info.title} - ${site.info.subtitle}`;
  const pageDescription = description.trim() || site.info.description;
  const htmlLang = toHtmlLang(lang);
  return {
    fullTitle,
    ogTitle: title ?? fullTitle,
    description: pageDescription,
    htmlLang,
    ogLocale: toOgLocale(htmlLang),
    canonicalUrl: getAbsoluteUrl(pathname, site.info.url),
    ogImageUrl: getOgImageUrl(pathname, site.info.url),
  };
}

export function getSiteJsonLd() {
  const siteRoot = getSiteRoot();
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${siteRoot}#website`,
        name: site.info.title,
        alternateName: [site.info.name, site.info.brand],
        url: siteRoot,
        description: site.info.description,
        inLanguage: site.info.lang,
        publisher: { '@id': `${siteRoot}#person` },
      },
      {
        '@type': 'Person',
        '@id': `${siteRoot}#person`,
        name: site.author.name,
        url: siteRoot,
        image: getAbsoluteUrl(site.author.avatar, siteRoot),
        sameAs: navigation.filter((link) => link.href.startsWith('http')).map((link) => link.href),
      },
    ],
  };
}

export function getPostJsonLd(post: Post) {
  const siteRoot = getSiteRoot();
  const category = getPostCategory(post);
  const postPath = getPostUrl(post);
  const postUrl = getAbsoluteUrl(postPath, site.info.url);
  const categoryUrl = getAbsoluteUrl(getCategoryUrl(category), site.info.url);
  const ogImageUrl = getOgImageUrl(postPath, site.info.url);
  const updated = post.data.updated ?? post.data.published;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        '@id': `${postUrl}#article`,
        headline: post.data.title,
        description: getExcerpt(post),
        image: [ogImageUrl],
        url: postUrl,
        mainEntityOfPage: { '@type': 'WebPage', '@id': postUrl },
        keywords: post.data.tags.length > 0 ? post.data.tags : undefined,
        articleSection: post.data.category || undefined,
        author: {
          '@type': 'Person',
          '@id': `${siteRoot}#person`,
          name: site.author.name,
          url: siteRoot,
        },
        publisher: {
          '@type': 'Organization',
          name: site.info.title,
          logo: { '@type': 'ImageObject', url: getAbsoluteUrl(site.author.avatar, siteRoot) },
        },
        datePublished: post.data.published.toISOString(),
        dateModified: updated.toISOString(),
        inLanguage: toHtmlLang(post.data.lang || site.info.lang),
        isPartOf: {
          '@type': 'WebSite',
          '@id': `${siteRoot}#website`,
          name: site.info.title,
          url: siteRoot,
        },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${postUrl}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '首页', item: siteRoot },
          { '@type': 'ListItem', position: 2, name: category, item: categoryUrl },
          { '@type': 'ListItem', position: 3, name: post.data.title, item: postUrl },
        ],
      },
    ],
  };
}
