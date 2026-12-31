---
title: 代码块与长文目录示例
published: 2025-09-10
description: 验证 Expressive Code 原生复制按钮、行号折叠插件与多标题 TOC，同时测试时效提醒。
category: 技术
tags:
  - TypeScript
  - 工程化
---

这篇文章用于测试代码块的原生表现与多级标题目录，同时因为发布时间较久会触发时效提醒。

## TypeScript 类型

使用语言标记与文件标题，Expressive Code 会渲染标题栏，博客会在右上角提供悬浮复制按钮。

```ts title="src/utils/slug.ts"
export function toSlug(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-');
}
```

## Shell 命令

```bash
pnpm dev
pnpm check
pnpm build
```

### 行号开关示例

通过代码块元信息开启行号，不使用任何自定义复制容器：

```ts showLineNumbers {2}
const a = 1;
const b = 2;
console.log(a + b);
```

## 深层标题测试

正文结束，检查文末翻页、许可协议与评论区挂载点。

## 11

## 11

## 11

## 11

## 11

## 11

## 11

## 11

## 11

## 11

## 11

## 11

## 11

## 11

## 11

## 11

## 11

## 11

## 11

