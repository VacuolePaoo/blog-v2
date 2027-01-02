import Slugger from 'github-slugger';
import type { HastPluginDefinition } from 'satteri';

const ANCHOR_TAGS = new Set(['h2', 'h3', 'h4']);

/** 构建期生成标题 ID 并在正文标题末尾写入锚点链接，避免客户端再注入脚本。 */
export function headingAnchorPlugin(): HastPluginDefinition {
  const slugger = new Slugger();
  return {
    name: 'heading-anchor',
    element: {
      filter: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
      visit(node, ctx) {
        const existingId = node.properties?.id;
        const id =
          typeof existingId === 'string' ? existingId : slugger.slug(ctx.textContent(node));
        if (typeof existingId !== 'string') ctx.setProperty(node, 'id', id);
        if (!id || !ANCHOR_TAGS.has(node.tagName)) return;

        const hasAnchor = node.children.some(
          (child) =>
            child.type === 'element' &&
            Array.isArray(child.properties.className) &&
            child.properties.className.includes('heading-anchor'),
        );
        if (hasAnchor) return;
        ctx.appendChild(node, {
          type: 'element',
          tagName: 'a',
          properties: {
            className: ['heading-anchor'],
            href: `#${id}`,
            ariaLabel: '定位到本节',
            title: '链接到本节',
          },
          children: [],
        });
      },
    },
  };
}
