import * as fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { satteri } from '@astrojs/markdown-satteri';
import svelte from '@astrojs/svelte';
import tailwindcss from '@tailwindcss/vite';
import { pluginLineNumbers } from '@expressive-code/plugin-line-numbers';
import swup from '@swup/astro';
import { defineConfig } from 'astro/config';
import astroExpressiveCode from 'astro-expressive-code';
import icon from 'astro-icon';
import sitemap from '@astrojs/sitemap';
import astroTakumi from 'astro-takumi';
import { OG_FONT_FAMILIES } from './src/components/takumi/theme.ts';
import { site } from './src/config/site.ts';
import { createOgRenderer } from './src/og/renderer.tsx';
import { admonitionPlugin } from './src/plugins/admonition.ts';
import { pluginCodeLanguageHeader } from './src/plugins/code-language-header.ts';
import { codeLanguageIconsPlugin, getCodeLanguageIcons } from './src/plugins/code-language-icons.ts';
import { externalLinksPlugin } from './src/plugins/external-links.ts';
import { headingAnchorPlugin } from './src/plugins/heading-anchor.ts';
import { katexPlugin } from './src/plugins/katex.ts';
import { pluginLineHighlight } from './src/plugins/line-highlight.ts';

const readFont = (path) => {
  let cache;
  return () => (cache ??= fs.readFileSync(path));
};

const ogFonts = [
  {
    name: OG_FONT_FAMILIES[0],
    data: readFont(
      fileURLToPath(
        import.meta.resolve('@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'),
      ),
    ),
  },
  {
    name: OG_FONT_FAMILIES[1],
    weight: 400,
    data: readFont(
      fileURLToPath(
        import.meta.resolve(
          '@fontsource/noto-sans-sc/files/noto-sans-sc-chinese-simplified-400-normal.woff2',
        ),
      ),
    ),
  },
  {
    name: OG_FONT_FAMILIES[1],
    weight: 500,
    data: readFont(
      fileURLToPath(
        import.meta.resolve(
          '@fontsource/noto-sans-sc/files/noto-sans-sc-chinese-simplified-500-normal.woff2',
        ),
      ),
    ),
  },
  {
    name: OG_FONT_FAMILIES[1],
    weight: 600,
    data: readFont(
      fileURLToPath(
        import.meta.resolve(
          '@fontsource/noto-sans-sc/files/noto-sans-sc-chinese-simplified-600-normal.woff2',
        ),
      ),
    ),
  },
];

export default defineConfig({
  site: 'https://www.vacu.top/',
  trailingSlash: 'always',
  image: {
    formats: ['avif', 'webp'],
  },
  vite: {
    plugins: [tailwindcss(), codeLanguageIconsPlugin()],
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
      hastPlugins: [externalLinksPlugin, headingAnchorPlugin()],
    }),
  },
  integrations: [
    astroExpressiveCode({
      themes: ['min-light', 'aurora-x'],
      useDarkModeMediaQuery: false,
      themeCssSelector: (theme) => (theme.type === 'dark' ? '.dark' : ':root'),
      useThemedScrollbars: false,
      textMarkers: false,
      plugins: [
        pluginLineHighlight(),
        pluginLineNumbers(),
        pluginCodeLanguageHeader(getCodeLanguageIcons()),
      ],
      frames: {
        showCopyToClipboardButton: false,
      },
      defaultProps: {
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
          editorActiveTabBackground: 'transparent',
        },
      },
    }),
    svelte(),
    icon({ iconDir: 'src/assets/icons' }),
    astroTakumi({
      options: {
        fonts: ogFonts,
        fontFamilies: [...OG_FONT_FAMILIES],
        format: 'jpeg',
        quality: 72,
        verbose: true,
      },
      render: createOgRenderer({
        siteName: site.info.name,
        siteBrand: site.info.brand,
        siteSubtitle: site.info.subtitle,
        siteHost: new URL(site.info.url).host,
      }),
    }),
    sitemap(),
    swup({
      containers: ['main'],
      theme: false,
      animationClass: false,
      smoothScrolling: false,
      updateBodyClass: false,
      native: true,
      globalInstance: true,
      preload: { hover: true, visible: false },
    }),
  ],
});

