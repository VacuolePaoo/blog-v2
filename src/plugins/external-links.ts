import type { HastPluginDefinition } from 'satteri';

/** 外部链接新窗口打开，站内锚点与相对链接保持原生行为。 */
export const externalLinksPlugin: HastPluginDefinition = {
  name: 'external-links',
  element: {
    filter: ['a'],
    visit(node, ctx) {
      const href = typeof node.properties.href === 'string' ? node.properties.href : '';
      if (!/^https?:\/\//i.test(href)) return;
      ctx.setField(node, 'properties', {
        ...node.properties,
        target: '_blank',
        rel: ['noopener', 'noreferrer'],
      });
    },
  },
};
