import type { ImageMetadata } from 'astro';

const localImages = import.meta.glob<ImageMetadata>(
  '/src/assets/**/*.{png,jpg,jpeg,webp,avif,svg}',
  {
    import: 'default',
    eager: true,
  },
);

/** 将 frontmatter 的 image 字符串解析为本地优化元数据或外部 URL。 */
export function resolveCoverImage(image: string): ImageMetadata | string {
  if (!image) return '';
  const cleaned = image.replace(/^\.?\//, '');
  const candidates = [
    image,
    `/src/assets/${cleaned.replace(/^src\/assets\//, '')}`,
    `/src/${cleaned.replace(/^src\//, '')}`,
  ];
  for (const key of candidates) {
    if (localImages[key]) return localImages[key];
  }
  const suffixMatch = Object.keys(localImages).find((key) => key.endsWith(`/${cleaned}`));
  return suffixMatch ? localImages[suffixMatch] : image;
}
