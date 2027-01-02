import { type CodeLanguageMeta, iconsConfig } from '../config/icons';

function formatFallbackLabel(language: string): string {
  if (!language) return 'Text';
  return language.replace(/[-_]+/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

/** 将围栏语言标识归一为展示名称与图标键。 */
export function resolveCodeLanguage(language: string): CodeLanguageMeta {
  const normalized = language.trim().toLowerCase();
  const known = iconsConfig.codeLanguages[normalized];
  if (known) return known;
  return { label: formatFallbackLabel(normalized), icon: iconsConfig.codeLanguageFallback };
}
