import { site } from '../config/site';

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
