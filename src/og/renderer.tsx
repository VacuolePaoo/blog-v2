import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import type { RenderFunction, RenderFunctionInput } from 'astro-takumi';
import BlogPostTemplate from '../components/takumi/image/blog-post';
import SiteCard from '../components/takumi/image/site-card';

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;
const COVER_QUALITY = 78;

interface OgRendererOptions {
  siteName: string;
  siteBrand: string;
  siteSubtitle: string;
  siteHost: string;
}

async function toDataUri(source: Buffer): Promise<string> {
  const jpeg = await sharp(source, { animated: false })
    .resize(OG_WIDTH, OG_HEIGHT, { fit: 'cover' })
    .jpeg({ quality: COVER_QUALITY, mozjpeg: true })
    .toBuffer();
  return `data:image/jpeg;base64,${jpeg.toString('base64')}`;
}

export function createOgRenderer({
  siteName,
  siteBrand,
  siteSubtitle,
  siteHost,
}: OgRendererOptions): RenderFunction {
  const tagline = siteSubtitle.replace(/[。．.!！]+$/u, '').trim() || siteSubtitle.trim();

  const coverCache = new Map<string, Promise<string>>();
  const loadCover = (src: string, dir: URL): Promise<string> => {
    const cached = coverCache.get(src);
    if (cached) return cached;

    const promise = (async () => {
      if (src.startsWith('data:')) return src;

      let bytes: Buffer;
      if (/^https?:\/\//i.test(src)) {
        const response = await fetch(src);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status} while fetching cover`);
        }
        bytes = Buffer.from(await response.arrayBuffer());
      } else {
        const relativePath = decodeURIComponent(src.replace(/^\/+/, ''));
        const filePath = fileURLToPath(new URL(relativePath, dir));
        bytes = await fs.readFile(filePath);
      }

      return toDataUri(bytes);
    })();

    coverCache.set(src, promise);
    return promise;
  };

  return async ({ title, pathname, type, document, dir }: RenderFunctionInput) => {
    const normalizedPath = pathname.replace(/\/+$/, '') || '/';
    const isArticle = type === 'article' || normalizedPath.startsWith('/posts/');

    if (isArticle) {
      const coverSrc =
        document.querySelector('#post-cover img')?.getAttribute('src')?.trim() ?? '';
      let cover: string | undefined;

      if (coverSrc) {
        try {
          cover = await loadCover(coverSrc, dir);
        } catch (error) {
          console.warn(`[og] Failed to load cover for ${pathname}, using white card:`, error);
        }
      }

      return <BlogPostTemplate title={title} cover={cover} brand={siteName} siteHost={siteHost} />;
    }

    return <SiteCard brand={siteBrand} tagline={tagline} siteHost={siteHost} />;
  };
}
