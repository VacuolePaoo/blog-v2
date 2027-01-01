# AGENTS.md

本文件面向在本仓库工作的开发者与 AI Agent，规定工程边界、技术栈、命令与协作规范。
视觉、颜色、字体、排版与组件外观规范见 `DESIGN.md`，修改任何 UI 或样式前必须先阅读并遵守它。

## 1. 项目定位与硬边界

- 本仓库是「液泡」（Vacuole Blog）的全新博客工程，基于 **Astro 7** 从零开发，**不是 Fuwari 模板或旧项目的分支**。
- **禁止照搬旧项目**：不得从 `D:\dinos-projects\vacuoleblog` 复制代码、Markdown 管线、组件模板或样式表。只能参考其实现思路、功能逻辑与配置值（如站名、域名、主题色相、评论环境 ID）。所有实现必须按新目录结构与新设计系统重新编写。
- **不迁移旧数据**：不得把旧项目的文章、图片、头像、友链数据批量拷入本仓库。仓库内的少量示例文章仅用于功能与排版验证，可随时替换。
- **暂不实现 GitHub Issues 友链自动收录**：友链仅由人工维护 `src/data/friends.yaml`，不做 Issue 模板、自动校验/同步脚本与相关 GitHub Actions 工作流。本项目会放到一个新的独立 GitHub 仓库中。
- **保持克制，不提前魔改**：
  - 不做全局通知栏 / Toast 系统；
  - 代码块复制按钮采用本站轻量自绘实现（悬浮显示、图标状态反馈、无气泡提示），不额外引入全局通知或复杂容器；
  - 评论提交反馈使用 Twikoo 原生行为，不额外弹全局通知；
  - 不做图片景深/深度图/视差等未要求的扩展。
- **优先使用现代原生能力**：能用 Astro 7 默认 Sätteri 引擎内置能力、框架原生 API、CSS 原生能力或库自带默认功能解决的，不引入额外插件栈或自写补丁。

## 2. 技术栈

| 领域 | 选型 | 说明 |
|---|---|---|
| 框架与构建 | Astro 7（静态站点生成）+ Vite 8 / Rolldown | `site: https://www.vacu.top/`，`trailingSlash: "always"` |
| Markdown / MDX 渲染 | **Sätteri**（Astro 7 默认 Rust 管线，`@astrojs/markdown-satteri` 显式配置） | 不回退到 unified；内置 GFM、脚注、标题 ID、`directive`、`math` 能力 |
| 样式 | Tailwind CSS 4（`@tailwindcss/vite`）+ `@tailwindcss/typography` | CSS-first 配置（`@theme` / `@theme inline` / `@utility`），深色模式用 `.dark` 类 |
| 交互组件 | **Svelte 5** | 仅用于需要状态的交互块（如搜索弹窗内容、归档筛选等） |
| TSX / React | React 19（可选；当前未安装，仅在确有 TSX 需求时用 `pnpm add` 安装，如 OG 渲染器） | 不与 Svelte 混写页面 UI 组件，不为了单个小按钮引入 React 岛屿 |
| 代码块 | `astro-expressive-code` + 官方行号插件 + 本站行高亮插件 | 渲染与行号用 EC 原生能力，仅保留 `{行号}` 行高亮；语言标题图标由 `src/config/code-languages.ts` 映射表在构建时按前缀从对应 Iconify 图标库（Catppuccin、Tabler、Font Awesome Brands）按需解析，并由 `src/plugins/code-language-header.ts` 在渲染阶段写入 header（文章构建与评论运行时共用，不在客户端后插），复制按钮由本站客户端自绘，颜色字体接设计 token |
| 图标 | `astro-icon` + `@iconify-json/tabler` + `@iconify-json/fa7-brands` | 构建期内联 SVG，全站只此一套图标机制 |
| 搜索 | Orama（`@orama/orama`）+ 官方中文分词器（`@orama/tokenizers`） | 构建期静态索引 `/search.json`，首次打开搜索时再拉取 |
| 评论 | 自托管 Twikoo fork 客户端（`public/twikoo/twikoo.nocss.js`） | `envId: https://twikoo.vacu.top/`，进入视口懒加载，样式轻量 token 化覆盖 |
| 灯箱 | PhotoSwipe 5（官方 `PhotoSwipeLightbox` API） | 核心库通过 `pswpModule` 动态加载，首次打开灯箱才下载 |
| 页面切换 | `@swup/astro` | 仅替换 `main` 容器，页面内滚动由统一滚动工具负责 |
| 代码规范 | TypeScript strict + Biome + `pnpm`（锁定版本） | 包管理器只允许 pnpm |

## 3. 环境与常用命令

- 本地开发 Node 版本：必须 >=22.23.4（Astro 7.5 的硬性要求；CI 推荐 Node 24）。
- 本机注意：豆包运行时自带 Node（22.23.2）在 PATH 最前会触发 Astro 版本拒绝；执行命令前请先在 PowerShell 中执行 `$env:PATH = "C:\Program Files\nodejs;" + $env:PATH` 将系统 Node（`C:\Program Files\nodejs`）放到 PATH 最前。
- 包管理器：`pnpm`（仓库锁定版本，禁止混用 npm/yarn 生成额外 lockfile）。
- **新增依赖必须用命令**：一律使用 `pnpm add <pkg>` / `pnpm add -D <pkg>` 安装并自动写入依赖，禁止手写依赖到 `package.json` 再 install。
- 本机无目录符号链接权限，`pnpm-workspace.yaml` 配置了 `nodeLinker: hoisted` 与 `packageImportMethod: copy`，请勿擅自改回 isolated。

常用命令：

- 安装依赖：`pnpm install`
- 普通开发：`pnpm dev`
- **后台启动开发服务器（AI Agent 必须使用此方式）**：`pnpm exec astro dev --background`
  - 查看状态：`pnpm exec astro dev status`
  - 查看日志：`pnpm exec astro dev logs`
  - 停止服务：`pnpm exec astro dev stop`
- 类型与 Astro 诊断检查：`pnpm check`（执行 `astro check`）
- 生产构建：`pnpm build`
- 本地预览生产构建：`pnpm preview`
- 代码格式检查与修复：`pnpm lint`（`biome check src`）、`pnpm format`（`biome format --write src`）

提交前必须通过：`pnpm check` 与 `pnpm build`，并进行后台 dev 服务器下的浏览器验证。

## 4. 目录结构约定

- `src/config/`：站点、导航、个人信息、许可、评论、代码块等纯配置对象与类型，不写组件逻辑。
- `src/content.config.ts`：Content Layer 集合与 frontmatter Zod schema（只放纯业务字段）。
- `src/content/posts/`：文章 Markdown 文件（文件名即 slug）；`src/content/spec/`：关于等独立内容页。
- `src/data/`：人工维护的数据文件（如 `friends.yaml`）。
- `src/assets/`：随构建优化的本地静态资源（头像、正文测试图、OG 默认图等）。
- `src/components/`：
  - `ui/`：按钮、标签、分页、主题切换等通用原子组件；
  - `post/`：文章卡片、元信息、目录、翻页、许可协议、提示块相关展示；
  - `widget/`：侧栏、搜索弹窗等；
  - `comments/`：评论封装组件与加载器。
- `src/layouts/`：页面级骨架（`BaseLayout`、`PostLayout` 等）。
- `src/pages/`：文件路由与静态端点（RSS、Atom、sitemap、`llms.txt`、搜索索引、`.md` 导出等）。
- `src/plugins/`：自写的 Sätteri MDAST / HAST 插件、Expressive Code 插件与 Vite 虚拟模块插件，**每个插件只做一件事，保持短小纯粹**。
- `src/styles/`：设计 token、字体、排版梯度、正文元素、代码块、评论区覆盖与全局样式。
- `src/utils/`：纯函数工具（文章查询与派生计算、日期格式化、字数统计等）。

## 5. 内容系统规范

文章 frontmatter 字段：

| 字段 | 类型 / 默认值 | 说明 |
|---|---|---|
| `title` | string（必填） | 文章标题 |
| `published` | date（必填） | 发布日期，推荐 `YYYY-MM-DD` |
| `updated` | date? | 最后更新日期 |
| `description` | string，默认 `""` | 摘要与 SEO 描述；留空时由工具函数截取正文生成摘要 |
| `category` | string，默认 `""` | 单个分类，空值归入未分类展示逻辑 |
| `tags` | string[]，默认 `[]` | 标签列表 |
| `image` | string，默认 `""` | 可选封面图（相对路径或 URL） |
| `draft` | boolean，默认 `false` | 草稿：不进入任何文章列表、归档、分类/标签、搜索与订阅；仅开发环境可通过文章 URL 直接预览，生产构建中过滤 |
| `katex` | boolean，默认 `false` | 公式开关：为 `true` 时才渲染 `$...$` 公式并加载 KaTeX CSS |
| `warnDays` | number? | 可选时效提醒天数覆盖（非负整数） |
| `extraNote` | string，默认 `""` | 许可协议卡片附加说明（横线分隔显示） |
| `lang` | string，默认 `""` | 可选文章语言标记（如 `en`） |

- 正文标题从 `##` 开始（页面 `h1` 为文章标题），以保证标题层级与 TOC 干净。
- 提示块使用标准容器指令语法：`:::note` / `:::tip` / `:::important` / `:::warning` / `:::caution`（可带 `[自定义标题]`）。
- 公式仅在 `katex: true` 时启用渲染；公式语法 `$...$` 与 `$$...$$`。
- 正文本地图片放在文章同目录或 `src/assets/` 下并使用相对路径引用，由 Astro 原生图片优化处理（外部 URL 图片不优化）。不要在 `public/` 里手动堆放预压缩多档位图片。

## 6. 样式与交互注意事项

- 所有颜色、圆角、过渡时长、字体栈、字重、字号梯度统一取自 `src/styles/` 中的 token 或语义 Tailwind 类，**禁止在组件内随意写死 hex/rgb/oklch 色值**。
- 视觉基线以 `blog.viki.moe` 实测为准（颜色、排版梯度、组件形态），字体与深浅色遵循纸鹿实践，详见 DESIGN.md；与 Viki 的有意差异仅限字重体系（550/500）、段落左对齐、归档不显示摘要、标签展示位置与顶栏图标取舍，不额外自创风格。
- Tailwind v4 样式分层要求：会被工具类覆盖的通用规则（`:root`、`a`、`.link`、`.btn-*`、`.toc-*`、`.skip-link`）必须写在 `@layer base` 或 `@layer components` 中；针对 Expressive Code / PhotoSwipe / Twikoo 的覆盖保持未分层并用 `!important` 盖过库样式。未分层的基础规则会压过 `@layer utilities`，导致 `hidden`、`text-accent`、`hover:*` 等工具类失效。
- 正文字体栈不用 `system-ui`，不写字体平滑/`antialiased`；数字与中文单位之间不留空格；等宽数字仅用于密集对齐数据。
- 顶栏（`Header.astro`）桌面显示导航、搜索与主题切换图标，移动端（`sm` 以下）只留搜索、主题、菜单 3 枚按钮；导航未选中项使用正文字重（`font-normal`），选中态加重为 `font-semibold`；RSS/Atom 与社交图标均不常驻顶栏，RSS 入口放在页脚作者名称右侧；移动菜单由 `nav-active.ts` 的 `initMobileMenu()` 驱动，切页后自动收起；交互逻辑随 Swup 用局部 `AbortController` 清理。
- 构建缓存注意：修改 `astro.config.mjs` 中的 Expressive Code 主题或 Markdown 渲染配置后，需同时删除 `.astro/data-store.json` 与 `node_modules/.astro/data-store.json` 再 `pnpm build`，否则 Content Layer 会复用旧 HTML 与旧 EC 资产（当前 Astro 7 实际内容层缓存仍可能在后者）。
- Swup 切页兼容要求：
  - 固定外壳（导航栏、主题切换按钮）使用 `data-swup-persist` 防止反复重建与状态丢失；
  - 页面级事件监听使用 `onPageMount()`（或局部 `AbortController`）在页面替换钩子中统一清理；不得在模块顶层直接累加全局监听器；
  - 灯箱、评论、TOC 高亮等绑定具体 DOM 的实例，必须在换页时正确销毁并在新 DOM 上重新挂载；
  - 不用 `opacity: 0` + CSS `@keyframes ... forwards` 做 Swup 容器入场动画，避免 DOM 重挂后二次闪烁；普通 hover 过渡不受此限。
- 页面滚动统一走 `src/utils/client/scroll.ts`：标题锚点、TOC 跳转、脚注/返回引用、阅读位置恢复都通过 `scrollToElement` / `scrollPageTo`，不要在各组件里另写 `window.scrollTo`。目标位置按顶栏实际高度加 24px 留白，时长按距离曲线计算，并尊重 `prefers-reduced-motion` 与用户中断；原生 CSS 平滑滚动只作未接管链接的降级。
- `<html lang="zh-CN">` 必须设置，确保简体中文字形（locl）正确。

## 7. Git 提交规范

- 格式：`标识(模块): 标题`，空一行后写正文说明。
  - 标识使用常见 Conventional Commits 类型：`feat`、`fix`、`refactor`、`chore`、`docs`、`style`、`perf`、`test` 等；
  - 模块名用小写英文短词（如 `setup`、`theme`、`markdown`、`comments`、`search`、`post`）；
  - 正文简洁说明改动原因、行为与影响范围，使用常见字符，避免箭头符号（`->` 等）与花哨装饰。
- 按模块拆分提交，不把所有改动揉成一个大提交。
- **执行 `git commit` 前，先向用户列出拟提交标题清单并等待确认**；用户确认后才执行提交。推送（`git push`）也必须经用户明确要求。
- 代码注释只写必要的一句话意图，不写解释显而易见的冗余注释。

## 8. 参考文档

- Astro 官方文档：https://docs.astro.build
- 路由：https://docs.astro.build/en/guides/routing/
- Astro 组件：https://docs.astro.build/en/basics/astro-components/
- 框架组件集成：https://docs.astro.build/en/guides/framework-components/
- 内容集合：https://docs.astro.build/en/guides/content-collections/
- Tailwind / 样式：https://docs.astro.build/en/guides/styling/
- Sätteri 引擎：https://satteri.bruits.org/
- Expressive Code：https://expressive-code.com/


