import { fileURLToPath } from 'node:url';
import { satteri } from '@astrojs/markdown-satteri';
import svelte from '@astrojs/svelte';
import tailwindcss from '@tailwindcss/vite';
import { pluginCollapsibleSections } from '@expressive-code/plugin-collapsible-sections';
import { pluginLineNumbers } from '@expressive-code/plugin-line-numbers';
import swup from '@swup/astro';
import { defineConfig } from 'astro/config';
import astroExpressiveCode from 'astro-expressive-code';
import icon from 'astro-icon';
import sitemap from '@astrojs/sitemap';
import { admonitionPlugin } from './src/plugins/admonition.ts';
import { externalLinksPlugin } from './src/plugins/external-links.ts';
import { katexPlugin } from './src/plugins/katex.ts';

export default defineConfig({
  site: 'https://www.vacu.top/',
  trailingSlash: 'always',
  image: {
    formats: ['avif', 'webp'],
  },
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  },
  markdown: {
    syntaxHighlight: false,
    processor: satteri({
      features: {
        directive: true,
        math: true,
      },
      mdastPlugins: [admonitionPlugin, katexPlugin],
      hastPlugins: [externalLinksPlugin],
    }),
  },
  integrations: [
    astroExpressiveCode({
      themes: ['one-light', 'one-dark-pro'],
      useDarkModeMediaQuery: false,
      themeCssSelector: (theme) => (theme.type === 'dark' ? '.dark' : ':root'),
      useThemedScrollbars: false,
      plugins: [pluginLineNumbers(), pluginCollapsibleSections()],
      defaultProps: {
        showCopyToClipboardButton: true,
        showLineNumbers: false,
        overridesByLang: {
          'bash,shell,sh': { showLineNumbers: false },
        },
      },
      styleOverrides: {
        borderRadius: 'var(--radius-md)',
        borderWidth: '0px',
        borderColor: 'transparent',
        codeFontFamily: 'var(--font-mono)',
        codeFontSize: '0.875rem',
        codeLineHeight: '1.7142857',
        uiFontFamily: 'var(--font-sans)',
        codeBackground: 'var(--code-bg)',
        frames: {
          shadowColor: 'transparent',
          frameBoxShadowCssValue: 'none',
          titlebarBackground: 'transparent',
          titlebarBorderBottomColor: 'transparent',
          editorActiveTabBackground: 'transparent',
          copyButtonBackground: 'transparent',
          copyButtonForeground: 'var(--text-tertiary)',
        },
      },
    }),
    svelte(),
    icon({ iconDir: 'src/assets/icons' }),
    sitemap(),
    swup({
      containers: ['main'],
      theme: false,
      animationClass: false,
      smoothScrolling: true,
      updateBodyClass: false,
      preload: { hover: true, visible: false },
      globalInstance: true,
    }),
  ],
});

