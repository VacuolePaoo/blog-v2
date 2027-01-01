import {
  type AnnotationRenderOptions,
  addClassName,
  definePlugin,
  ExpressiveCodeAnnotation,
} from '@expressive-code/core';

class LineHighlightAnnotation extends ExpressiveCodeAnnotation {
  constructor() {
    super({});
  }

  render({ nodesToTransform }: AnnotationRenderOptions) {
    return nodesToTransform.map((node) => {
      if (node.type === 'element') addClassName(node, 'highlight');
      return node;
    });
  }
}

function parseLineNumbers(range: string): number[] {
  const lineNumbers: number[] = [];

  for (const part of range.split(',')) {
    const token = part.trim();
    if (!token) continue;

    const match = token.match(/^(\d+)(?:\s*(?:-|\.\.\.?)\s*(\d+))?$/);
    if (!match) continue;

    const start = Number(match[1]);
    const end = match[2] ? Number(match[2]) : start;
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || end < 1) continue;

    const step = start <= end ? 1 : -1;
    for (let line = start; step > 0 ? line <= end : line >= end; line += step) {
      lineNumbers.push(line);
    }
  }

  return lineNumbers;
}

/** 仅解析代码围栏上的 `{行号}` 范围，用于整行高亮。 */
export function pluginLineHighlight() {
  return definePlugin({
    name: 'LineHighlight',
    hooks: {
      preprocessMetadata({ codeBlock }) {
        for (const range of codeBlock.metaOptions.getRanges('')) {
          for (const lineNumber of parseLineNumbers(range)) {
            codeBlock.getLine(lineNumber - 1)?.addAnnotation(new LineHighlightAnnotation());
          }
        }
      },
    },
  });
}
