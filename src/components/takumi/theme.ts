export const OG_FONT_FAMILIES = ['Inter', 'Noto Sans SC'] as const;

export const OG_FONT_STACK = {
  /** Latin glyphs use Inter, CJK glyphs fall back to Noto Sans SC. */
  display: 'Inter, Noto Sans SC',
} as const;

export const OG_FONT_WEIGHT = {
  normal: 400,
  medium: 500,
  semibold: 550,
  bold: 550,
  extrabold: 600,
  black: 600,
} as const;

export function measureTitleWidth(text: string): number {
  return Array.from(text).reduce((total, char) => {
    if (char === ' ') return total + 0.26;
    const isWide = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/.test(char);
    return total + (isWide ? 1 : 0.5);
  }, 0);
}

export function fitTitleSize(
  visualWidth: number,
  sizes: readonly number[],
  maxWidth: number,
): number {
  return sizes.find((size) => visualWidth * size <= maxWidth) ?? sizes[sizes.length - 1];
}
