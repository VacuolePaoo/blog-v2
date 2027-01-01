---
title: 代码块与长文目录示例
published: 2025-09-10
description: 展示代码块标题、语言图标、行号与行高亮，同时保留多标题目录测试。
category: 技术
tags:
  - TypeScript
  - 工程化
---

这篇文章用于展示当前代码块的标题、语言图标、行号与行高亮样式，同时保留多标题目录以测试侧栏目录的折叠与展开。

## 基础高亮与标题

有路径标题时，左上角显示语言图标与路径文字。

```ts title="src/utils/slug.ts"
export function toSlug(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-');
}
```

### 无标题代码块

没有定义标题时，左上角显示语言图标与语言名称。

```ts
export const siteName = '液泡';
```

### Shell 命令

自定义标题为「终端」时，只显示语言图标和自定义标题。

```bash title="终端"
pnpm dev
pnpm check
pnpm build
```

## 行号与三位数宽度

行号默认关闭，按代码块用 `showLineNumbers` 开启；三位数行号应保持右对齐且不被截断。

```ts showLineNumbers startLineNumber=98
const a = 1;
const b = 2;
const c = 3;
const d = 4;
const e = 5;
console.log(a + b + c + d + e);
```

## 行高亮

使用花括号指定需要高亮的行，支持单行和多行范围。

```ts {2,4-5}
export function sum(numbers: number[]): number {
  let total = 0;

  for (const number of numbers) {
    total += number;
  }

  return total;
}
```

### 行号与行高亮组合

```ts title="src/range.ts" showLineNumbers {2,5-6}
export function range(from: number, to: number): number[] {
  const length = to - from + 1;
  const values = Array.from({ length }, (_, index) => from + index);
  const filtered = values.filter((value) => value >= from);
  return filtered.slice(0, length);
}
```

## 深层标题测试

正文结束，检查文末翻页、许可协议与评论区挂载点。
