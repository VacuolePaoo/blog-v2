import { CODE_LANGUAGE_ICONS } from 'virtual:code-language-icons';
import { CODE_LANGUAGE_FALLBACK_ICON, CODE_LANGUAGES } from '../../config/code-languages';

interface LanguageMeta {
  label: string;
  icon: string;
}

function formatFallbackLabel(language: string): string {
  if (!language) return 'Text';
  return language.replace(/[-_]+/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

function resolveLanguage(language: string): LanguageMeta {
  const normalized = language.trim().toLowerCase();
  const known = CODE_LANGUAGES[normalized];
  if (known) return known;
  return { label: formatFallbackLabel(normalized), icon: CODE_LANGUAGE_FALLBACK_ICON };
}

function createLanguageIcon(icon: string): HTMLSpanElement {
  const wrapper = document.createElement('span');
  wrapper.className = 'code-lang-icon';
  wrapper.setAttribute('aria-hidden', 'true');
  wrapper.innerHTML =
    CODE_LANGUAGE_ICONS[icon] ?? CODE_LANGUAGE_ICONS[CODE_LANGUAGE_FALLBACK_ICON] ?? '';
  return wrapper;
}

/** 为代码块左上角标题栏补充语言图标；无自定义标题时显示语言图标与名称。 */
export function decorateCodeHeader(block: HTMLElement): void {
  if (block.dataset.codeHeaderReady === 'true') return;

  const frame =
    block.querySelector<HTMLElement>(':scope > .frame') ??
    block.querySelector<HTMLElement>('.frame');
  if (!frame) return;
  const header = frame.querySelector<HTMLElement>(':scope > .header');
  if (!header) return;

  const language =
    frame.querySelector<HTMLElement>(':scope > pre')?.getAttribute('data-language') ?? 'text';
  const meta = resolveLanguage(language);

  for (const node of header.querySelectorAll('.code-lang-icon, .code-lang-name')) {
    node.remove();
  }
  header.prepend(createLanguageIcon(meta.icon));

  if (!header.querySelector('.title')) {
    const label = document.createElement('span');
    label.className = 'code-lang-name';
    label.textContent = meta.label;
    header.append(label);
  }

  block.dataset.codeHeaderReady = 'true';
}
