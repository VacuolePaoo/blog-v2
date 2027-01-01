import { getIconData, iconToSVG } from '@iconify/utils';
import { icons as catppuccinIcons } from '@iconify-json/catppuccin';
import { CODE_LANGUAGE_FALLBACK_ICON, CODE_LANGUAGES } from '../config/code-languages';

const VIRTUAL_MODULE_ID = 'virtual:code-language-icons';
const RESOLVED_VIRTUAL_MODULE_ID = `\0${VIRTUAL_MODULE_ID}`;

function createCodeLanguageIcons(): Record<string, string> {
  const iconNames = new Set<string>([CODE_LANGUAGE_FALLBACK_ICON]);
  for (const { icon } of Object.values(CODE_LANGUAGES)) {
    iconNames.add(icon);
  }

  const icons: Record<string, string> = {};
  for (const iconName of iconNames) {
    const [prefix, name] = iconName.split(':');
    if (prefix !== 'catppuccin' || !name) {
      throw new Error(`[code-language-icons] 不支持的图标名：${iconName}`);
    }

    const iconData = getIconData(catppuccinIcons, name);
    if (!iconData) {
      throw new Error(`[code-language-icons] Catppuccin 中未找到图标：${iconName}`);
    }

    const { attributes, body } = iconToSVG(iconData);
    const viewBox = attributes.viewBox ?? '0 0 16 16';
    icons[iconName] =
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="16" height="16" fill="none" aria-hidden="true" focusable="false">${body}</svg>`;
  }

  return icons;
}

/** 构建时按映射表从 Catppuccin 图标库解析代码块语言图标。 */
export function codeLanguageIconsPlugin() {
  return {
    name: 'code-language-icons',
    resolveId(id: string) {
      if (id === VIRTUAL_MODULE_ID) return RESOLVED_VIRTUAL_MODULE_ID;
    },
    load(id: string) {
      if (id !== RESOLVED_VIRTUAL_MODULE_ID) return;
      return `export const CODE_LANGUAGE_ICONS = ${JSON.stringify(createCodeLanguageIcons())};`;
    },
  };
}
