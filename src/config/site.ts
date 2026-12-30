export const site = {
  name: 'VacuolePao',
  brand: '液泡部落格',
  title: '液泡',
  subtitle: '记录所思所想，渴望与你共鸣。',
  description:
    'VacuolePao的个人博客——液泡部落格，记录生活日常、所思所想和技术内容。每一处都经过精心设计，为读者提供良好的观感和阅读体验。',
  url: 'https://www.vacu.top',
  lang: 'zh-CN',
  locale: 'zh_CN',
  author: {
    name: 'VacuolePao',
    motto: '一介书生，三尺微命。',
    avatar: '/favicon.svg',
  },
  since: '2025-08-01',
  defaultWarnDays: 180,
  pageSize: 8,
} as const;

export const navLinks = [
  { label: '文章', href: '/' },
  { label: '归档', href: '/archive/' },
  { label: '友链', href: '/friends/' },
  { label: '关于', href: '/about/' },
] as const;

export const socialLinks = [
  {
    name: 'GitHub',
    href: 'https://github.com/vacuolepaoo',
    icon: 'fa7-brands:github',
  },
  { name: 'Discord', href: 'https://dc.vacu.top/', icon: 'fa7-brands:discord' },
] as const;

export const commentConfig = {
  envId: 'https://twikoo.vacu.top/',
  scriptPath: '/twikoo/twikoo.nocss.js',
  cssPath: '/twikoo/twikoo.css',
} as const;

export const licenseConfig = {
  title: '许可协议',
  name: '署名-非商业性使用-相同方式共享 4.0 国际 (CC BY-NC-SA 4.0)',
  url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans',
} as const;

export const tocConfig = {
  minDepth: 2,
  maxDepth: 3,
} as const;
