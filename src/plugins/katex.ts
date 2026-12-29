import katex from 'katex';
import type { MdastPluginDefinition, PluginFactoryContext } from 'satteri';

/** 仅在文章 frontmatter 开启 katex 时渲染公式，否则保留原始 $ 文本。 */
export const katexPlugin = (ctx: PluginFactoryContext): MdastPluginDefinition | null => {
  if (!ctx.source.includes('$')) return null;

  if (
    (ctx.data as { astro?: { frontmatter?: { katex?: boolean } } }).astro?.frontmatter?.katex !==
    true
  ) {
    return {
      name: 'katex-restore',
      math(node, c) {
        c.replaceNode(node, { type: 'text', value: `$$${node.value}$$` });
      },
      inlineMath(node, c) {
        c.replaceNode(node, { type: 'text', value: `$${node.value}$` });
      },
    };
  }

  return {
    name: 'katex-render',
    math(node, c) {
      const html = katex.renderToString(node.value, {
        displayMode: true,
        throwOnError: false,
        output: 'htmlAndMathml',
      });
      c.replaceNode(node, {
        raw: `<div class="math-block">${html}</div>`,
        mdxExpressions: false,
      });
    },
    inlineMath(node, c) {
      const html = katex.renderToString(node.value, {
        displayMode: false,
        throwOnError: false,
        output: 'htmlAndMathml',
      });
      c.replaceNode(node, { raw: html, mdxExpressions: false });
    },
  };
};
