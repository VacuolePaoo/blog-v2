/// <reference types="astro/client" />

declare module 'virtual:code-language-icons' {
  import type { CodeLanguageIcon } from './plugins/code-language-icons';

  export const CODE_LANGUAGE_ICONS: Readonly<Record<string, CodeLanguageIcon>>;
}
