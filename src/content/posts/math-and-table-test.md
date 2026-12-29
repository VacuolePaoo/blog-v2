---
title: 数学公式与表格渲染测试
published: 2026-12-20
updated: 2026-12-26
description: 验证按需 KaTeX 公式渲染与 GFM 表格样式，非公式文章不会加载公式资源。
category: 技术
tags:
  - Astro
  - 排版
katex: true
---

本文开启了 `katex: true`，用于验证 Sätteri 的 `math` 节点经 KaTeX 渲染后的效果。行内公式例如质能方程 $E = mc^2$，以及二次方程求根公式 $x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$。

## 块级公式

$$
\sum_{i=1}^{n} i = \frac{n(n+1)}{2}
$$

> 当 `katex` 未开启时，`$E=mc^2$` 这样的内容应当保留为普通文本，不触发公式渲染。

## 对比表格

| 特性 | 默认状态 | 本文状态 |
| :--- | :---: | ---: |
| KaTeX CSS | 不加载 | 按需加载 |
| 行内公式 | 原文显示 | $a+b$ 渲染 |
| 块级公式 | 原文显示 | $$\int_0^1 x\,dx$$ 渲染 |
