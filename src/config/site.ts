import avatar from '../assets/images/avatar.jpg';
import favicon from '../assets/images/favicon.png';

export const site = {
  info: {
    name: 'VacuolePao',
    brand: '液泡部落格',
    title: '液泡',
    subtitle: '记录所思所想，渴望与你共鸣。',
    description:
      'VacuolePao的个人博客——液泡部落格，记录生活日常、所思所想和技术内容。每一处都经过精心设计，为读者提供良好的观感和阅读体验。',
    url: 'https://www.vacu.top',
    lang: 'zh-CN',
    locale: 'zh_CN',
    favicon: favicon.src,
  },
  author: {
    name: 'VacuolePao',
    motto: '一介书生，三尺微命。',
    avatar: avatar.src,
  },
  date: {
    since: '2025-08-01',
    defaultWarnDays: 180,
    pageSize: 8,
  },
} as const;

export const navigation = [
  { label: '文章', href: '/archive/', icon: 'tabler:archive' },
  { label: '友链', href: '/friends/', icon: 'tabler:users' },
  { label: '关于', href: '/about/', icon: 'tabler:user' },
] as const;

/** 社交账号，保留用于结构化数据，不在顶栏展示图标。 */
export const socialLinks = [
  {
    label: 'GitHub',
    href: 'https://github.com/vacuolepaoo',
    icon: 'fa7-brands:github',
  },
  { label: 'Discord', href: 'https://dc.vacu.top/', icon: 'fa7-brands:discord' },
] as const;

export const profileConfig = {
  /** 出生年份，用于归档页按年份粗略计算年龄 */
  birthYear: 2009,
  /** 年份区间身份，起止年份均包含；未命中区间时不展示身份 */
  identities: [{ startYear: 2025, endYear: 2027, label: '高中生' }],
} as const;

export const defaultCategory = '未分类';
export const defaultCategoryIcon = 'tabler:folder';

/** 分类图标映射；未配置的分类使用默认 folder 图标。 */
export const categoryConfig: Record<string, { icon: string }> = {
  技术: { icon: 'tabler:code' },
  随笔: { icon: 'tabler:feather' },
};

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
  showCount: 5,
} as const;
