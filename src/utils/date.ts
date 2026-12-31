/** 元数据日期：同年 M月D日，跨年 YY年M月D日，不补零。 */
export function formatMetaDate(date: Date, now = new Date()): string {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const year = date.getFullYear();
  return year === now.getFullYear()
    ? `${month}月${day}日`
    : `${String(year).slice(-2)}年${month}月${day}日`;
}

/** 归档行日期：年份由分组标题给出，只显示 M.D。 */
export function formatRowDate(date: Date): string {
  return `${date.getMonth() + 1}.${date.getDate()}`;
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
