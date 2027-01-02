export type DateInput = Date | string;

function toDate(value: DateInput): Date {
  return value instanceof Date ? value : new Date(value);
}

/** 元数据日期：同年 M月D日，跨年 YY年M月D日，不补零。 */
export function formatMetaDate(date: DateInput, now: DateInput = new Date()): string {
  const target = toDate(date);
  const current = toDate(now);
  const month = target.getMonth() + 1;
  const day = target.getDate();
  const year = target.getFullYear();
  return year === current.getFullYear()
    ? `${month}月${day}日`
    : `${String(year).slice(-2)}年${month}月${day}日`;
}

/** 归档行日期：年份由分组标题给出，显示补零的 MM.DD。 */
export function formatRowDate(date: DateInput): string {
  const target = toDate(date);
  const month = String(target.getMonth() + 1).padStart(2, '0');
  const day = String(target.getDate()).padStart(2, '0');
  return `${month}.${day}`;
}
