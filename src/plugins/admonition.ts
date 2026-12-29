import type { MdastPluginDefinition } from 'satteri';

const TITLES: Record<string, string> = {
  note: '提示',
  tip: '建议',
  important: '重要',
  warning: '警告',
  caution: '小心',
};

/** 将 :::note 等容器指令映射为带标题的结构化提示块。 */
export const admonitionPlugin: MdastPluginDefinition = {
  name: 'admonition',
  containerDirective(node, ctx) {
    const defaultTitle = TITLES[node.name];
    if (!defaultTitle) return;

    const labelNode = (node.children[0]?.data as { directiveLabel?: boolean } | undefined)
      ?.directiveLabel
      ? node.children[0]
      : undefined;
    const title = labelNode ? ctx.textContent(labelNode) : defaultTitle;
    const rest = labelNode ? node.children.slice(1) : node.children;

    ctx.setField(node, 'data', {
      hName: 'aside',
      hProperties: { className: ['admonition', `admonition-${node.name}`] },
    });
    ctx.setField(node, 'children', rest);
    ctx.prependChild(node, {
      type: 'paragraph',
      data: {
        hName: 'div',
        hProperties: { className: ['admonition-title'] },
      },
      children: [{ type: 'text', value: title }],
    });
  },
};
