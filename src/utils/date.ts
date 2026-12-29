/** 列表日期：同年只显示 M.D，跨年显示 YYYY.M.D。 */
export function formatListDate(date: Date): string {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  return date.getFullYear() === new Date().getFullYear()
    ? `${month}.${day}`
    : `${date.getFullYear()}.${month}.${day}`;
}

/** 归档行日期：年份由分组标题给出，只显示 M.D。 */
export function formatRowDate(date: Date): string {
  return `${date.getMonth() + 1}.${date.getDate()}`;
}

/** 文章页日期：YYYY 年 M 月 D 日。 */
export function formatChineseDate(date: Date): string {
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日`;
}

export function formatDate(date: Date | string, separator = '-'): string {
  const d = date instanceof Date ? date : new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${separator}${m}${separator}${day}`;
}

/** 列表卡片的友好日期：当天、近三天、本年或跨年分级显示。 */
export function formatSmartDate(date: Date): string {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.floor((startOfToday - target) / 86_400_000);
  if (diffDays === 0) return '今天';
  if (diffDays === 1) return '昨天';
  if (diffDays > 1 && diffDays <= 3) return `${diffDays} 天前`;
  if (date.getFullYear() === now.getFullYear()) return formatDate(date, '.').slice(5);
  return formatDate(date);
}
