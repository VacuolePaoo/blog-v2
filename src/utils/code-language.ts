import {
  CODE_LANGUAGE_FALLBACK_ICON,
  CODE_LANGUAGES,
  type CodeLanguageMeta,
} from '../config/code-languages';

function formatFallbackLabel(language: string): string {
  if (!language) return 'Text';
  return language.replace(/[-_]+/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

/** 将围栏语言标识归一为展示名称与图标键。 */
export function resolveCodeLanguage(language: string): CodeLanguageMeta {
  const normalized = language.trim().toLowerCase();
  const known = CODE_LANGUAGES[normalized];
  if (known) return known;
  return { label: formatFallbackLabel(normalized), icon: CODE_LANGUAGE_FALLBACK_ICON };
}
