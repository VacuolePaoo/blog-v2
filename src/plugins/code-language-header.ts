import { definePlugin, type ExpressiveCodePlugin } from '@expressive-code/core';
import type { Element, ElementContent } from '@expressive-code/core/hast';
import { h } from '@expressive-code/core/hast';
import { CODE_LANGUAGE_FALLBACK_ICON } from '../config/code-languages';
import { resolveCodeLanguage } from '../utils/code-language';
import type { CodeLanguageIcon } from './code-language-icons';

export type CodeLanguageIconMap = Readonly<Record<string, CodeLanguageIcon>>;

function hasClass(node: Element, className: string): boolean {
  const classes = node.properties?.className;
  return Array.isArray(classes) ? classes.includes(className) : classes === className;
}

function findChild(parent: Element, predicate: (node: Element) => boolean): Element | undefined {
  return parent.children.find(
    (node): node is Element => node.type === 'element' && predicate(node),
  );
}

function createLanguageIcon(icon: CodeLanguageIcon): Element {
  return h('span', { className: 'code-lang-icon', 'aria-hidden': 'true' }, [
    h(
      'svg',
      {
        xmlns: 'http://www.w3.org/2000/svg',
        viewBox: icon.viewBox,
        width: '16',
        height: '16',
        fill: 'none',
        'aria-hidden': 'true',
        focusable: 'false',
      },
      structuredClone(icon.children) as ElementContent[],
    ),
  ]);
}

/** 在代码块渲染阶段写入语言图标与名称，避免客户端后插引起标题位移。 */
export function pluginCodeLanguageHeader(icons: CodeLanguageIconMap): ExpressiveCodePlugin {
  return definePlugin({
    name: 'CodeLanguageHeader',
    hooks: {
      postprocessRenderedBlock({ renderData }) {
        const frame = renderData.blockAst;
        if (frame.tagName !== 'figure' || !hasClass(frame, 'frame')) return;

        const header = findChild(
          frame,
          (node) => node.tagName === 'figcaption' && hasClass(node, 'header'),
        );
        if (!header || findChild(header, (node) => hasClass(node, 'code-lang-icon'))) return;

        const pre = findChild(frame, (node) => node.tagName === 'pre');
        const dataLanguage = pre?.properties?.dataLanguage;
        const language = typeof dataLanguage === 'string' && dataLanguage ? dataLanguage : 'text';
        const meta = resolveCodeLanguage(language);
        const icon = icons[meta.icon] ?? icons[CODE_LANGUAGE_FALLBACK_ICON];
        if (!icon) return;

        header.children.unshift(createLanguageIcon(icon));
        if (!findChild(header, (node) => hasClass(node, 'title'))) {
          header.children.push(h('span', { className: 'code-lang-name' }, meta.label));
        }
      },
    },
  });
}
