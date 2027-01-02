# DESIGN.md — 液泡博客设计系统

本项目的视觉基线来自对 `https://blog.viki.moe/` 的实测（颜色、字号梯度、间距、组件形态），字体加载与深浅色实现遵循纸鹿的两篇实践（`blog.zhilu.site/2025/font-tips` 与 `/2025/dark-mode-guide`）。所有数值以 `src/styles/` 中的 token 与语义类为准，组件内不写死颜色。

## 1. 设计定位与边界

- **先复刻，再演进**：先尽量贴近 Viki 的观感与排版节奏，只复刻本站已有的页面与组件；Viki 没有的页面（分类/标签、友链等）沿用同一套 token 与排版语汇，不自创风格。
- **有意差异**（来自用户既定规范）：
  - 字重遵循液泡体系（浅色 400/500/550/600，深色降档 380/470/500/560），Viki 的 700/600 标题在这里落到 550/500；
  - 加粗与标题统一 550（深色 500），表头 600（深色 560）；
  - 正文段落左对齐，不做两端对齐；
  - 归档 `/archive/` 只保留日期列、分类图标与标题，不显示摘要；
  - `#标签` 只在文章页「关于本文」卡片与标签页出现；
  - 顶栏右侧只保留搜索、主题切换与移动端菜单按钮，移除 RSS、Atom 与 GitHub、Discord 图标；桌面单行排列，移动端只留搜索、主题、菜单 3 枚按钮。页脚作者名称右侧提供 RSS 图标入口，默认二级文字色、悬浮过渡到一级文字色，无底纹和按下缩放。
- **克制原则**：不提前魔改库能力；代码块用 Expressive Code 原生渲染与行号，行高亮与语言标题图标由本站轻量插件补充，复制按钮由本站自绘；评论用 Twikoo 原生行为；灯箱用 PhotoSwipe 原生交互；不加全局 Toast、通知栏、装饰动画。

## 2. 颜色系统（`tokens.css`）

全部用 `oklch` 中性灰阶，链接强调色取 Viki 实测蓝。浅色定义在 `:root`，深色覆盖在 `html.dark`，并各自声明 `color-scheme`。

| Token | 浅色 | 深色 | 用途 |
|---|---|---|---|
| `--background-color` | `oklch(0.99 0 0)` | `#0d0d0d` | 页面底色（深浅色均与 Viki 实测一致） |
| `--background-secondary` | `oklch(0.96 0 0)` | `oklch(0.2 0 0)` | 激活项、表头、卡片浅底 |
| `--background-tertiary` | `oklch(0.94 0 0)` | `oklch(0.24 0 0)` | hover 底、按钮 hover |
| `--background-quaternary` | `oklch(0.9 0 0)` | `oklch(0.36 0 0)` | 更强一级的底色 |
| `--text` / `--text-primary` | `oklch(0.2 0 0)` | `oklch(0.95 0 0)` | 主文本 |
| `--text-second` | `oklch(0.48 0 0)` | `oklch(0.73 0 0)` | 摘要、meta、次级信息 |
| `--text-tertiary` | `oklch(0.55 0 0)` | `oklch(0.62 0 0)` | 目录、代码标题、图标弱态 |
| `--text-quaternary` | `oklch(0.75 0 0)` | `oklch(0.35 0 0)` | 占位与极弱文本 |
| `--text-inverse` | `oklch(0.99 0 0)` | `oklch(0.16 0 0)` | 强调色上的文字 |
| `--border-color` | `oklch(0.92 0 0)` | `oklch(0.22 0 0)` | 分隔线、边框 |
| `--border-secondary` | `oklch(0.9 0 0)` | `oklch(0.28 0 0)` | 次级边框、hr、归档竖线 |
| `--border-tertiary` | `oklch(0.88 0 0)` | `oklch(0.32 0 0)` | 滚动条等 |
| `--code-bg` | `oklch(0.97 0 0)` | `oklch(0.22 0 0)` | 代码块底色 |
| `--code-text` | `oklch(0.25 0 0)` | `oklch(0.8 0 0)` | 代码块基础文字 |
| `--accent` | `#0071e3` | `#67adff` | 链接、标题强调、主按钮 |
| `--accent-hover` | `#005fc4` | `#8bc0ff` | 主按钮 hover |
| `--accent-soft` | `color-mix(accent 10%)` | `color-mix(accent 14%)` | 强调淡底 |

其他 token：

- **语义提示色**：`--sem-note/tip/important/warning/caution`，浅色中低明度、深色抬高亮度，只用于提示块标题与边框。
- **圆角**：`--radius-xs/sm/md/lg/xl = 2/4/6/8/12px`。按钮、代码块、表格容器 6px；图标按钮、行内 code 与代码块复制按钮 4px；弹窗 8px。
- **动效**：`--duration-fast: 150ms`、`--duration-normal: 300ms`、`--ease-out: cubic-bezier(0.2, 0, 0, 1)`。
- **选择与图片占位**：`--selection-bg`、`--image-bg` 随深浅色切换，深色 `--image-bg` 与浅色同取 Viki 的 `oklch(0.5 0 0 / 0.1)`。
- **Tailwind 映射**：`global.css` 用 `@theme inline` 把以上变量映射为 `bg-background-color`、`bg-background-secondary/tertiary`、`text-text-primary/second/tertiary`、`border-border-color/secondary/tertiary`、`text-accent`、`ring-accent` 等语义类，优先使用语义类而非任意值。

## 3. 字体与字重

### 3.1 字体栈（`global.css`）

- 正文：`-apple-system, BlinkMacSystemFont, "PingFang SC", "Inter", "Noto Sans SC", "Noto Sans SC-Local", sans-serif`
- 标题：同栈并把 `"Google Sans Flex"` 插在中文之前（苹果系统字体 → Google Sans Flex → Noto Sans SC → sans-serif）
- 代码：`"Cascadia Code", ui-monospace, SFMono-Regular, Menlo, Consolas, "Noto Sans Mono", monospace`

要点（纸鹿实践）：

- **不用 `system-ui`**：Windows 上会命中微软雅黑，让 `sans-serif` 提前命中浏览器默认 Noto Sans SC；macOS 由 `-apple-system`/`PingFang SC` 优先。
- **不写字体平滑**：不设 `-webkit-font-smoothing: antialiased`、`font-smooth`。
- `html` 根元素：`font-synthesis: style`（只允许合成斜体，不合成粗体）、`text-autospace: normal`、`font-optical-sizing: auto`；`code/pre` 关闭 `text-autospace`。
- 使用 Google Fonts 的 Inter 裁剪版，不启用 `font-variant-alternates` / `styleset`（`ss01–ss03`、`cv01–cv14`、`zero`、`ordn` 等高级特性已被移除，`tnum`、`frac`、`calt`、`kern`、`locl` 仍可用）。
- `<html lang="zh-CN">` 必须保留，确保简体中文字形（locl）正确；中文不使用假斜体强调。
- 根字号固定 `16px`，让 Tailwind 布局间距与参考站基准一致；正文 `.prose` 单独按窄屏16px、桌面端17px响应，移动端表单控件 `font-size: 16px` 避免 iOS 聚焦缩放。

### 3.2 字体加载（`BaseLayout.astro` + `fonts.css`）

- **目标：网络字体不阻塞首屏文本绘制**，使用 `font-display: swap` 先显示回退字体，再切换到网络字体；不做自托管。
- Inter、Google Sans Flex、Noto Sans SC、Cascadia Code 全部通过 Google Fonts 中国域名样式表加载，URL 使用 `display=swap`，对 `fonts.googleapis.cn` 与 `fonts.gstatic.cn` 做 `preconnect`。
- Inter 请求可变轴 `ital,opsz,wght@0,14..32,100..900;1,14..32,100..900`：单变量字体文件按 unicode-range 子集加载（`latin` 子集约 48–73KB），`wght` 100–900 连续可变，支持浅色 550 与深色 380/470/500/560，斜体轴避免合成斜体。
- `font-display: swap` 会在网络字体就绪前先用回退字体绘制文本，字体加载完成后替换为最终字体；这是为避免阻塞首屏绘制而接受的字体切换。
- 本地 Noto Sans SC 兜底：在 `@supports (box-decoration-break: clone)` 内声明本地 `@font-face`（`"Noto Sans SC-Local"`），排在网络 Noto 之后，网络字体异常超时时退回系统字体。
- Google Sans Flex 请求可变轴 `opsz,wght@1..144,1..1000`；Inter 仅正文与数字用途；代码块只用 Cascadia Code。

### 3.3 字重体系（`tokens.css`）

| 语义 | 浅色 | 深色 | 典型用途 |
|---|---|---|---|
| `--font-weight-normal` | 400 | 380 | 正文、摘要、meta、导航默认 |
| `--font-weight-medium` | 500 | 470 | 列表标题、按钮、目录、链接 |
| `--font-weight-semibold` | 550 | 500 | 正文 h2–h4、strong、导航选中态、友链卡片标题 |
| `--font-weight-bold` | 550 | 500 | 页面 h1、文章标题、年份标题 |
| `--font-weight-extrabold` | 600 | 560 | 表头 |

- 标题与加粗均为 550（深色 500）；表头 600（深色 560）；深色整体降一档减轻眩光。
- 等宽数字只用于侧栏状态卡片这类密集对齐数据、首页与文章页 meta 中的日期；归档页 `MM.DD` 日期列沿用正文无衬线栈（数字走 Inter）并开启 `tabular-nums` 等宽数字对齐；归档年龄、字数、篇数等稀疏数据使用默认字体。
- 数字与中文单位之间不留空格（如 `共 3篇`、`约需 1分钟`、`345字`）。

### 3.4 字号刻度与标题梯度（`tokens.css`、`typography.css`）

字号采用 Tailwind 式命名刻度，只保留实际使用到的档位，值全部为固定整数 px，不随根字号用 rem 缩放：

| token | 值 | 工具类 | 行高 |
|---|---|---|---|
| `--font-size-2xs` | 12px | `text-2xs` | 16px |
| `--font-size-xs` | 13px | `text-xs` | 20px |
| `--font-size-sm` | 14px | `text-sm` | 20px |
| `--font-size-base` | 16px | `text-base` | 24px |
| `--font-size-lg` | 17px | `text-lg` | 28px |
| `--font-size-xl` | 20px | `text-xl` | 28px |
| `--font-size-2xl` | 24px | `text-2xl` | 32px |
| `--font-size-3xl` | 30px | `text-3xl` | 36px |
| `--font-size-4xl` | 36px | `text-4xl` | 40px |
| `--font-size-5xl` | 48px | `text-5xl` | 48px |

`global.css` 通过 `@theme inline` 映射为上述 Tailwind 风格字号类并配对固定 px 行高；不再定义 11px、15px 等未使用档位。组件按场景直接配合 `leading-*`、字重、颜色类使用。

`typography.css` 只保留标题层级的组合工具类：

| 类 | 字号 / 行高 | 字重 | 颜色 | 用途 |
|---|---|---|---|---|
| `type-display` | 30/36 → sm 36/40 | bold | primary | 首页、归档、分类/标签索引页 h1 |
| `type-home-title` | `clamp(20px, 6.2vw, 26px)` / 1.25 → sm 36/40 | bold | primary | 首页个人介绍标题（配合 `home-title-row` 与头像 40/48px 固定尺寸） |
| `type-article-title` | 24 → sm 30 → md 36 → lg 48，行高 1.3 | bold | primary | 文章页 h1 |
| `type-section-title` | 20/28 → sm 24/32 | bold | primary | 区块标题、评论标题、友链分类名、归档年份 |
| `type-item-title` | 固定16px/22px | 500（浅深固定） | accent | 文章列表标题、归档条目 |

- 标题统一 `text-wrap: balance`；标题字重派生自 `--font-weight-bold`，不在组件中写死数字。
- 其余正文、说明、meta 直接在组件使用字号工具类：说明文字 `text-sm leading-5 sm:text-base sm:leading-6`；文章页 meta `text-sm leading-5 sm:text-base sm:leading-6`；首页列表标题 `type-item-title`、摘要 `text-sm leading-relaxed`、meta `text-2xs leading-4`；目录标题 `text-2xs leading-4`、链接 14/20。
- 固定整数 px 字号刻度避免根字号变化放大 `rem` 尺寸；`/` 根字号始终为 `16px`，`17px` 只作用于 `.prose` 的 `sm` 以上字号。

## 4. 布局与间距

- 内容列：`max-w-[768px]` 居中，左右 `px-4 sm:px-6`；`main` 上下留白 `pt-8 pb-8 sm:pt-12 sm:pb-12`。
- 顶栏（`Header.astro`）：
  - `sticky top-0 z-40`、`border-b border-border-color`、`bg-background-color/72 backdrop-blur-sm`、`select-none`；
  - 内层 `flex items-center justify-between py-0.5 sm:py-2`；桌面高约 56px，移动 41px；
  - 左侧品牌：站名 `text-sm sm:text-base font-semibold` + 副标题 `hidden sm:block text-2xs`；
  - 桌面导航 `hidden sm:block`：`px-1.5 py-0.5 rounded font-normal`，hover `bg-background-tertiary`，当前页 `aria-current="page"` 时 `bg-background-secondary` + `font-semibold`（默认字重与正文一致，选中态再加重）；
  - 右侧图标：搜索、主题切换与移动端菜单按钮；图标按钮 `.btn-icon` 移动 36×36、桌面 28×28，圆角 4px，无默认底色，hover/active 才出现灰底；
  - 移动菜单 `#mobile-menu`：点击汉堡按钮展开，绝对定位在顶栏下方，背景与边框吃 token，切页、点击链接、点击外部或 Esc 自动收起。
- 页脚（`Footer.astro`）：四行结构——头像 + 站名 + RSS 图标、副标题、CC 协议说明、版权；`border-t`，左右与内容列对齐。RSS 图标链接 `.footer-rss` 为 24×24 可点击区域、默认 `--text-second`，hover 仅颜色过渡到 `--text-primary`，不加底纹、不缩放。
- 导航文本：未选中项统一 `font-normal`（与正文字重一致）；当前项 `aria-current="page"` 时字重升为 `font-semibold` 并加 `background-secondary` 底；桌面导航用「可见文本 + 隐形 semibold 副本」的 grid 叠放占位，选中态切换字重时项宽不变。右侧图标按钮按下时图标 `scale(0.9)` 缩放（`--duration-fast`）。
- 主题切换（`ThemeToggle`）：按钮图标按 `light → dark → system` 顺序轮换，依次展示太阳 / 月亮 / 桌面图标；悬浮按钮或其下拉菜单（以及键盘聚焦）时显示三项下拉菜单（浅色 / 深色 / 跟随系统，当前项 accent 色 + 勾选），菜单最小宽度 144px、文字不换行，避免出现勾选图标后挤压换行；点击按钮或菜单项后只要指针仍在菜单组件上就保持显示；切换主题时给 `html` 临时加 `theme-switching` 关闭全局过渡，颜色即时切换。
- 页面节奏：页面头部 `mb-12 space-y-3`；列表条目间距 `space-y-6`；归档年份区块间距 `space-y-12`；正文段落上下边距 1.25em。
- 首页头部（对齐 Viki）：外层 `home-page-stack`（24/32px）；个人信息区 `home-intro-stack`（12/24px），标题使用 `home-title-row` + `type-home-title`，头像 40/48px 固定尺寸、与文字间距 12px，移动端字号 `clamp(20px, 6.2vw, 26px)` 保持单行，`sm` 起 36/40；简介复用 `.prose.prose-single`（窄屏16px、桌面端17px、行高1.75，首尾段无边距）；下方 `border-t border-border-secondary` 分割线；「最近文章」区 `list-section-stack`（16/24px），标题使用 `text-xl leading-7 font-semibold text-text-primary`；仅展示最近 3 篇文章，列表条目间距 `list-stack`（24px），列表下方提供「探索更多（总数）」链接跳转 `/archive/`。

## 5. 正文排版（`.prose`）

基准：窄屏字号16px、桌面端17px、行高1.75、字重 normal、颜色 `--text-primary`、左对齐、`overflow-wrap: anywhere`。

- 段落：`margin-block: 1.25em`，`text-wrap: wrap`，孤儿/寡行控制 2。
- 标题：h2 窄屏24px、桌面端约26px，`margin-top 3em`、`margin-bottom 1.5em`；h3 窄屏20px、桌面端约21px，上32px下12px；h4 窄屏16px、桌面端17px；h1 不在正文中出现。h2/h3 字重 semibold，颜色 primary。标题锚点由构建期插件 `src/plugins/heading-anchor.ts` 直接写入空元素 `<a class="heading-anchor" href="#id" aria-label="定位到本节" title="链接到本节"></a>`（仅 h2–h4，使用 github-slugger 预生成与 Astro 一致的标题 id），`#` 由 `typography.css` 的 `.heading-anchor::before` 伪元素渲染，不污染标题文本与目录；默认隐藏、hover 或聚焦标题时显示，点击由统一滚动工具定位并更新 URL hash。
- 加粗：semibold 550/500，primary 色；行内斜体：正常斜体，primary 色 80% 不透明。
- 链接：accent 色、medium 500，默认无下划线，hover 下划线（偏移 `0.24em`）；外链自动带目标属性。
- 行内代码：Cascadia Code、`14.875px`、medium 500、`background-color: var(--background-secondary)`、`1px solid var(--border-color)` 边框、4px 圆角、`0.15em 0.35em` 内边距。
- 引用块：无左边框；`::before` 用 Viki 实测大引号 SVG mask（11×9），左内边距 1.2em 让出引号位置；文字随正文为窄屏16px、桌面端17px，斜体、`--text-second`。
- 列表：`ul/ol` 随正文为窄屏16px、桌面端17px，行高1.75，上20px、左内距26px；`li` 上下8px；marker为tertiary/secondary色。
- 表格：外层可横向滚动（`display:block; overflow-x:auto`），表格 14px、边框 `1px var(--border-color)`、6px 圆角、表头 `background-secondary`、th 600、单元格 `0.75em 1em`、`white-space: nowrap`；行分隔用 border-color；移动端保持可横滑不撑破布局。
- 提示块（`:::note` 等）：1px 语义色浅边框 + 低透明度语义浅底、6px 圆角、左侧无粗竖条；标题为语义色 medium，正文 15px。
- 代码块（Expressive Code，`astro.config.mjs` + `overrides.css` + `code-copy.ts` + `code-language-header.ts`）：
  - 主题：`min-light` / `aurora-x`；无边框、无阴影，背景 `--code-bg`，圆角 6px（所有代码块四角统一裁切），字号 14px、行高 1.714；
  - 紧凑内边距：`pre` 不设内边距，由 EC 行内 padding 提供左右 16px、上下 12px，标题、代码与行号左对齐；整行高亮背景贯穿代码块左右边缘（由圆角容器裁切）；
  - 所有代码块左上角以角标形式展示 header：背景 `--background-tertiary`，贴合代码块上边与左边，左上与右下为 6px 圆角（左上随容器裁切），文字 12px `--text-second`、内边距 6px 12px，最大宽度为容器宽减去 44px，单行省略且不遮挡复制按钮；有路径或自定义 `title`（如「终端」）时显示「语言图标 + 标题文字」，无标题时显示「语言图标 + 语言名称」；图标映射统一维护在 `src/config/icons.ts` 的 `iconsConfig`（`codeLanguages` 与 `codeLanguageFallback`，后续可扩展域名等其他图标映射），`src/utils/code-language.ts` 按语言别名解析出 `图标库前缀:图标名`（如 `catppuccin:typescript`、`tabler:terminal`），构建时由 `src/plugins/code-language-icons.ts` 按前缀从 Catppuccin、Tabler、Font Awesome Brands 数据集按需解析 SVG（不绑定单一图标库），不手抄 SVG 数据；图标与语言名称由 `src/plugins/code-language-header.ts` 在 Expressive Code 渲染阶段直接写入 header（文章构建时与评论运行时共用同一插件），不依赖客户端后插，避免刷新页面时标题向右位移；
  - 代码块自带复制按钮关闭，由客户端 `code-copy.ts` 为正文与评论中的 EC 块共享一个 ResizeObserver 注入自绘按钮：28×28、圆角 4px、无底色，右上角 `0.5rem` 悬浮；图标为 `tabler:copy`（16px）；桌面默认透明，hover/focus-within/聚焦按钮时显示，hover 灰底主文字色，按下时图标 `scale(0.9)` 缩放（`--duration-fast`）；触屏与窄屏（<640px）常驻；
  - 点击复制后按钮状态通过 `data-code-copy-state` 切换，按钮内预渲染复制、成功、失败三枚叠放图标（`.code-copy-icon[data-icon]`），由透明度交叉渐变（`--duration-fast`）显示单个对勾或叉，不带语义色、保持当前中性文字色，1.8 秒后渐变恢复 `tabler:copy`，不显示气泡文本；使用 `aria-label` 同步「复制代码 / 复制成功 / 复制失败」；复制只调用 `navigator.clipboard.writeText`，不再保留 `execCommand` 回退；可横向滚动的 `pre` 由同一 ResizeObserver 自动维护 `tabindex`、`role="region"` 与 `aria-label="代码"`；
  - 仅保留 `{行号}` 整行高亮（自定义 `line-highlight` 插件，关闭 EC `textMarkers`）：高亮行使用 `--accent-soft` 底色和 2px 左侧 `--accent` 竖条，行号切换为 `--text-second`；关闭行内标记、diff、新增删除标签与折叠等可选功能；
  - 行号使用 EC 行号插件，默认关闭，按代码块 `showLineNumbers` 开启；行号区按三位数预留宽度、右对齐、不贴左边缘，颜色 `--text-tertiary`、等宽数字；EC 无原生缩进主线能力，不开启。
- 脚注：`section[data-footnotes]` 顶部细分隔线、字号 14px、secondary 色；返回引用链接使用 `↩` 文本。
- 数学公式：仅 `katex: true` 的文章加载 KaTeX CSS；`katex-display` 允许横向滚动。
- 图片：圆角 6px，占位底色 `--image-bg`；点击由 PhotoSwipe 打开灯箱，底部居中黑底圆角 ALT 说明（无 ALT 不显示）。

## 6. 组件规范

- **文章列表条目（PostItem）**：整块 `<a>`，圆角4px，active底色secondary；条目内垂直间距移动端4px、`sm`起6px；标题 `type-item-title` 固定16px、22px 行高、500（浅深固定）、accent，平衡换行，hover下划线，长词断行；摘要 `text-sm leading-relaxed text-text-second`，两行截断；meta `text-xs leading-5 text-text-second`，顺序为发布时间（`tabler:pencil-minus`）、更新时间（`tabler:clock-edit`，仅更新时显示）、分类（`tabler:folder`）、字数（`tabler:pilcrow`），图标 16px，日期同年 `M月D日`、跨年 `YY年M月D日` 且使用等宽数字，项之间用 flex gap 分隔；条目间距 `list-stack`（24px）。
- **归档条目（ArchiveItem）**：网格三列 `auto auto minmax(0,1fr)`（sm：`5rem auto minmax(0,1fr)`），依次为日期、分类图标、标题；日期使用基准字号 `text-base leading-6`、`font-semibold` 与 `text-text-second`，沿用正文无衬线栈并开启 `tabular-nums` 等宽数字对齐，按补零的 `MM.DD` 显示；分类图标使用 `categoryConfig` 映射（未定义回退 `tabler:folder`），20px、`text-text-second`、垂直居中；标题 `type-item-title`，hover下划线；外层年份组带 `border-l-2 border-border-secondary pl-4 sm:pl-6`，行上下 `py-2 sm:py-1.5`，无摘要。归档页头部对齐参考站：`type-display` 标题「文章」+ `text-base text-text-second` 说明（总篇数、累计字数、按年份分组）；年份标题使用 `type-section-title`，依次展示年份、斜线、`N岁，身份` 与篇数，年龄由 `profileConfig.birthYear` 按年份粗略计算，身份由 `profileConfig.identities` 的起止年份区间匹配；右侧目录复用文章页 `Toc`，以年份为锚点。
- **文章页头部（PostLayout）**：h1 `type-article-title`；meta `text-sm leading-5 sm:text-base sm:leading-6 text-text-second`，顺序为发布时间（`tabler:pencil-minus`）、更新时间（`tabler:clock-edit`，仅更新时显示）、分类（`tabler:folder`）、字数（`tabler:pilcrow`），图标 16px，日期同年 `M月D日`、跨年 `YY年M月D日` 且使用等宽数字，项之间用 flex gap 分隔，meta 内链接 secondary hover accent；meta 下方为 `.prose`，正文结束后直接接 PostAbout 与 Comments（不再显示底部最后更新时间、Markdown 原文入口与上一篇/下一篇翻页）。
- **目录（Toc）**：桌面 `fixed` 于正文右侧 `left: calc(50% + 384px + 24px)`、宽 240px、`max-height: 72vh` 超出可滚、默认 `opacity: 0.7` 且 hover / focus-within 变为 1（150ms 过渡）；标题「目录」`text-2xs leading-4` medium tertiary、下边距 16px。条目 14px/500/20px 单行省略，默认 tertiary、hover 仅显示下划线；当前项 `aria-current` 主文字色。首项在构建期直接写入 `aria-current="location"` 与 `data-active="true"`，进入页面时立即显示高亮，避免等待客户端定位前全部呈灰色。条目超过 5 条时仅显示以当前项为中心的 5 条窗口（偏移取 `Math.floor(showCount / 2)`，首尾自动夹紧），其余条目以 `max-height: 0 / margin-bottom: 0 / opacity: 0` 的 200ms 过渡收起；hover 或 focus 进入目录时全部展开，展开态非当前项变为 secondary；点击条目不绑定独立监听，统一由 `scroll.ts` 的全局锚点委托处理，经统一滚动工具定位标题（顶栏实际高度 + 24px 留白，按距离曲线计算时长）并写入 hash（尊重减少动态效果）。当前项高亮由 `toc.ts` 的单一窗口滚动 + rAF 路径计算：取最后一个距视口顶部不超过视口高度 25% 的标题，滚到底部时强制最后一项。移动端收起为 `<details class="toc-disclosure">` 卡片（`background-secondary`、6px 圆角、summary `text-sm leading-5` 显示「本文目录」+ 箭头旋转）。
- **关于本文（PostAbout）**：浅灰卡片 `bg-background-secondary` 圆角 6px、无内部分隔线，`id="post-about"` 并通过 `aria-labelledby` 关联标题 `h2#post-about-title`（`text-xl` 加标题字重）；依次展示许可协议（`text-base`，链接用 `.link`）、标签行（`tabler:tags` 图标 + `#标签` 链接，`text-sm`，flex gap 分隔，无顿号或逗号）与 `extraNote`（`text-sm`）。
- **阅读进度（reading-position）**：按文章正文区间（顶栏高度 + 24px 留白至正文底部）计算进度并写入 `reading:${pathname}`；进入文章不自动滚动，存在未完成记录且当前滚动位置距上次位置超过 80px 时在页面底部显示 `aside#reading-prompt`（`role="status"`、`aria-label="阅读进度提示"`，文案「上次读到 N%」+「继续阅读」按钮，无关闭按钮），带 URL hash 进入时不弹出；提示容器宽 356px、最小高 58px、距底部 `2rem`，背景 `--background-color`、边框 `--border-tertiary`、文字与按钮主色 `--text-primary`，按钮为反色底并加大为 `text-sm` 字号、24px 行高与 `6px 12px` 内边距，悬浮或聚焦时暂停倒计时，10 秒倒计时结束后自动关闭；滚动到 98% 视为读完并清除记录，用户手动滚动超过 32px 自动隐藏提示；「继续阅读」通过统一滚动工具恢复到保存比例，恢复期间不写入进度；换页与 `pagehide` 前持久化当前进度。
- **按钮**：`.btn-primary`（accent 底、inverse 字、36px 高、6px 圆角、hover accent-hover）、`.btn-secondary`（透明底、1px border-color、primary 字、hover secondary 底）、`.btn-ghost`（透明底、无边框、secondary 字、13px、6px 圆角、移动 36px/桌面 32px 高，hover/active 显示 secondary 底色并转 primary 字，按下图标 scale(0.9)）、`.btn-icon`（仅图标、无默认底色、hover 灰底）。
- **搜索弹窗（SearchModal）**：原生 `<dialog>` 居中，背景 `--background-color`、1px 边框、8px 圆角、阴影随深浅色；输入框无边框不抢焦，结果条目 hover/键盘选中 `background-secondary` 圆角 6px；搜索索引首次打开时才拉取。
- **评论（Comments）**：Twikoo 放在文章底部，懒加载；输入区、按钮、链接吃 token（accent 按钮、6px 圆角、secondary 输入底），无额外卡片嵌套。评论正文中的代码块由博客侧按需接管：`comments.ts` 仅在 Twikoo 渲染后检测到尚未接管的 `.tk-content pre` 时才动态导入 `comment-code.ts`，运行时并行加载 Expressive Code、Shiki 主题、语言标题插件与全量语言图标虚拟模块，在浏览器内渲染任意语言代码（未知语言回退 `txt` 与通用文件图标，且不输出控制台警告），并复用正文的标题图标插件与 `code-copy.ts` 复制按钮装饰；不改 Twikoo 源码，不引入 Prism CDN，Twikoo 高亮保持关闭；样式与正文代码块一致并隔离 Twikoo 的 `code`/`pre` 规则。
- **友链页**：页头标题 + 描述（`type-display` + secondary 说明），右侧无分类归属的操作按钮「随便逛逛」（`tabler:dice-5`，随机访问一位好友）与「聚合订阅」（`tabler:rss`，下载 `/friends.opml`）放在页头描述下方，统一使用 `.btn-ghost`。友链按分类分组，每个分类使用 `type-section-title` 标题 + 归档页同款括号计数 `({N})`（`text-base leading-6 font-normal text-text-tertiary sm:text-lg sm:leading-7`），分类之间以 `border-border-secondary` 分割线分隔，空分类不展示。分类内为单列（`sm` 起双列）网格，列间距 8px、行间距 12px；卡片无内边距、无 hover/active 底纹，左侧头像与内容列左边缘对齐；整卡覆盖链接，52px 圆角方形头像（描边、secondary 底、首字占位；头像图片自带 `bg-background-secondary` 遮住占位字，加载失败时隐藏图片回退首字），头像悬浮或卡片内聚焦时用 `transform: scale(1.05)` 与 `--duration-normal` 缓动平滑放大；标题行 `gap-2`、`sm` 起高 28px，标题为 `h3` `text-base font-medium` 单行省略，订阅源为 24/28px 可点击 RSS 图标（位于整卡链接上层），默认 secondary、hover/focus-visible 仅颜色过渡到 primary，不加底纹；描述 `text-sm leading-relaxed` secondary 两行截断、无上边距。数据文件 `src/data/friends.yaml` 使用 `categories[].links` 分组结构，`getFriendCategories()` 供页面使用，`getFriendLinks()` 供 OPML 使用。
- **分类/标签页**：索引页为带 hover 灰底的行/胶囊列表；详情页头部与首页同风格（`type-display` + 「分类/标签 · 共 N篇 · 全部分类/标签」）；文章列表复用 PostItem。
- **草稿标识（DraftBadge）**：描边文字小徽标（禁删除线），只在草稿文章页标题旁展示；草稿不进入任何文章列表、归档、分类/标签、搜索与订阅，仅开发环境可通过文章 URL 直接预览，生产构建过滤。
- **404 / 关于**：沿用同一内容列与 `.prose`。

## 7. 深色模式实现（纸鹿实践）

- **两套 CSS 变量**：浅色在 `:root`，深色在 `html.dark` 覆盖，不在组件内写两遍样式。
- **调色用 oklch**：保持中性灰阶的感知一致性。
- **防闪烁**：`<head>` 内联脚本在首屏绘制前读取 `localStorage.theme` 与 `prefers-color-scheme`，提前给 `<html>` 加上 `dark` 类；同时输出 `<meta name="color-scheme" content="light dark">`。
- **`color-scheme` 用 CSS 声明**：根 `:root { color-scheme: light }`、`html.dark { color-scheme: dark }`，不通过 JS 写内联 `style.colorScheme`。
- **监听系统主题**：`matchMedia('(prefers-color-scheme: dark)')` 的 change 事件仅在用户处于「跟随系统」时重新应用主题，用户手动选择后不再被系统切换覆盖。
- **主题持久化**：`theme.ts` 负责读写偏好（`light` / `dark` / `system`）、切换 `html.dark`、更新按钮 `aria-label`、图标（浅色太阳、深色月亮、跟随系统桌面图标）与下拉菜单当前项状态，并与 Swup 切页兼容（`data-swup-persist` 保留按钮状态）。

## 8. 交互、动效与响应式

- 过渡只用 token 时长与 `--ease-out`；列表标题 hover 直接下划线着色，不做位移。
- 不做 `opacity: 0` + `@keyframes forwards` 的容器入场动画，避免 Swup 重挂闪烁。
- 页面滚动由 `src/utils/client/scroll.ts` 统一处理：在 `window` 捕获阶段委托所有站内 `a[href^="#"]`（跳过 `.skip-link`、修饰键与非左键，先于 Swup 的 document 捕获监听），标题锚点、目录、脚注/返回引用与「继续阅读」恢复共用同一套 rAF 动画。目标位置取常驻顶栏实际高度再额外留 24px；时长按滚动距离的指数收敛曲线计算（160ms 起、封顶 880ms），缓动为 `easeInOutCubic`；支持用户滚轮/触摸/滚动键中断，并尊重 `prefers-reduced-motion`。Swup 与 Astro 的平滑滚动已关闭（`smoothScrolling: false`），CSS 原生平滑滚动与 `scroll-padding-top` 仅作直接加载带 hash URL 等未接管场景的降级。
- 页面级监听统一经 `src/utils/client/page-lifecycle.ts` 的 `onPageMount({ signal })` 挂载：`astro:before-swap` 先中止 `AbortSignal` 再执行各模块清理函数，`astro:page-load` 重新挂载；导航当前项同步、移动菜单收起合并在 `nav-active.ts` 的同一挂载回调中，滚动、目录高亮、评论、代码复制、阅读进度与灯箱都绑定各自生命周期。
- 断点沿用 Tailwind：`sm: 640px`（顶栏导航、桌面图标按钮 28px、友链双列）、`md: 768px`、`lg: 1024px`（文章大标题 48px、固定目录）。
- 移动端（390px）无横向溢出：正文区 `px-4`，代码块内部横滑，表格容器横滑，顶栏仅 3 枚 36px 按钮。

## 9. 样式分层与约束

- `src/styles/` 职责：`tokens.css`（变量）、`global.css`（`@theme inline` 映射 + `@layer base` 根/元素规则 + 字体加载）、`typography.css`（`@utility` 梯度 + `.prose`）、`overrides.css`（通用组件类、EC、PhotoSwipe、Twikoo）。
- **层级规则（Tailwind v4）**：
  - 会被 Tailwind 工具类覆盖的通用规则（根元素、`a`、`.link`、`.btn-*`、`.toc-*`、`.skip-link`）必须写在 `@layer base` / `@layer components` 中，否则未分层规则会压过 `@layer utilities`，导致 `hidden`、`sm:inline-flex`、`text-accent`、`hover:*` 等失效；
  - 针对第三方库（Expressive Code、PhotoSwipe、Twikoo）的覆盖保持**未分层**并带 `!important`，确保盖过库自带样式；
  - 标题层级保留 `@utility type-*`；其他文本直接使用 Tailwind 式固定整数 px 字号工具类（`text-2xs`、`text-sm`、`text-base`、`text-xl` 等）配合 `leading-*`，不使用语义字号变量或语义正文类。
- 禁止在组件内写死 hex/rgb/oklch 色值、字号梯度与圆角；颜色使用语义 token，字号使用整数 px 字号刻度与标题梯度类（不使用 rem 计算字号）。
- 正文字体栈不出现 `system-ui`；不增加 `antialiased`/字体平滑；数字与中文单位不留空格。
- `astro.config.mjs` 中的 EC 主题或插件变更后，若构建输出仍是旧主题/旧 CSS 资产名，需删除 `node_modules/.astro/data-store.json` 再 `pnpm build`，让 Content Layer 重新渲染 Markdown。
