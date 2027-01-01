import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { site } from '../config/site';
import { getExcerpt, getSortedPosts } from '../utils/posts';
import { getPostUrl } from '../utils/url';

export const prerender = true;

export const GET: APIRoute = async (context) => {
  const posts = await getSortedPosts();
  return rss({
    title: `${site.info.title} - ${site.info.subtitle}`,
    description: site.info.description,
    site: context.site ?? site.info.url,
    trailingSlash: true,
    items: posts.map((post) => ({
      title: post.data.title,
      description: getExcerpt(post),
      pubDate: post.data.published,
      link: getPostUrl(post),
      categories: [...(post.data.category ? [post.data.category] : []), ...post.data.tags],
    })),
    customData: `<language>zh-CN</language>`,
  });
};
