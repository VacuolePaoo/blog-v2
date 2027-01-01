import type { Element, ElementContent } from '@expressive-code/core/hast';
import { getIconData, iconToSVG } from '@iconify/utils';
import { icons as catppuccinIcons } from '@iconify-json/catppuccin';
import { icons as fa7BrandsIcons } from '@iconify-json/fa7-brands';
import { icons as tablerIcons } from '@iconify-json/tabler';
import { fromHtml } from 'hast-util-from-html';
import { CODE_LANGUAGE_FALLBACK_ICON, CODE_LANGUAGES } from '../config/code-languages';

const VIRTUAL_MODULE_ID = 'virtual:code-language-icons';
const RESOLVED_VIRTUAL_MODULE_ID = `\0${VIRTUAL_MODULE_ID}`;

const ICON_SETS = {
  catppuccin: catppuccinIcons,
  tabler: tablerIcons,
  'fa7-brands': fa7BrandsIcons,
};

export interface CodeLanguageIcon {
  viewBox: string;
  children: ElementContent[];
}

function parseSvgChildren(iconName: string, body: string): ElementContent[] {
  const tree = fromHtml(`<svg xmlns="http://www.w3.org/2000/svg">${body}</svg>`, {
    fragment: true,
  });
  const svg = tree.children.find(
    (node): node is Element => node.type === 'element' && node.tagName === 'svg',
  );
  if (!svg) throw new Error(`[code-language-icons] 无法解析图标：${iconName}`);
  return svg.children;
}

let iconCache: Record<string, CodeLanguageIcon> | undefined;

/** 按映射表前缀从对应图标库解析代码块语言图标节点。 */
export function getCodeLanguageIcons(): Record<string, CodeLanguageIcon> {
  if (iconCache) return iconCache;

  const iconNames = new Set<string>([CODE_LANGUAGE_FALLBACK_ICON]);
  for (const { icon } of Object.values(CODE_LANGUAGES)) {
    iconNames.add(icon);
  }

  const icons: Record<string, CodeLanguageIcon> = {};
  for (const iconName of iconNames) {
    const [prefix, name, ...rest] = iconName.split(':');
    if (!prefix || !name || rest.length > 0 || !Object.hasOwn(ICON_SETS, prefix)) {
      throw new Error(`[code-language-icons] 不支持的图标名：${iconName}`);
    }

    const iconSet = ICON_SETS[prefix as keyof typeof ICON_SETS];
    const iconData = getIconData(iconSet, name);
    if (!iconData) {
      throw new Error(`[code-language-icons] ${prefix} 图标库中未找到图标：${iconName}`);
    }

    const { attributes, body } = iconToSVG(iconData);
    icons[iconName] = {
      viewBox: attributes.viewBox ?? '0 0 16 16',
      children: parseSvgChildren(iconName, body),
    };
  }

  iconCache = icons;
  return icons;
}

/** 构建时按映射表前缀解析代码块语言图标，供评论端与 Expressive Code 插件共用。 */
export function codeLanguageIconsPlugin() {
  return {
    name: 'code-language-icons',
    resolveId(id: string) {
      if (id === VIRTUAL_MODULE_ID) return RESOLVED_VIRTUAL_MODULE_ID;
    },
    load(id: string) {
      if (id !== RESOLVED_VIRTUAL_MODULE_ID) return;
      return `export const CODE_LANGUAGE_ICONS = ${JSON.stringify(getCodeLanguageIcons())};`;
    },
  };
}
