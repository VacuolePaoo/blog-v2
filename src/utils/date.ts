export type DateInput = Date | string | number;

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

function toValidDate(value: Date): Date {
  if (Number.isNaN(value.getTime())) {
    throw new RangeError('无法解析日期');
  }
  return value;
}

/** 统一日期解析入口，纯日期字符串按本地日历日期处理，避免跨时区偏移。 */
export function parseDate(value: DateInput): Date {
  if (value instanceof Date) {
    return new Date(toValidDate(value).getTime());
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    const dateOnly = DATE_ONLY.exec(trimmed);
    if (dateOnly) {
      const date = new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
      return toValidDate(date);
    }
    return toValidDate(new Date(trimmed));
  }

  return toValidDate(new Date(value));
}

/** 元数据日期：同年 M月D日，跨年 YY年M月D日，不补零。 */
export function formatMetaDate(date: DateInput, now: DateInput = new Date()): string {
  const target = parseDate(date);
  const current = parseDate(now);
  const month = target.getMonth() + 1;
  const day = target.getDate();
  const year = target.getFullYear();
  return year === current.getFullYear()
    ? `${month}月${day}日`
    : `${String(year).slice(-2)}年${month}月${day}日`;
}

/** 归档行日期：年份由分组标题给出，显示补零的 MM.DD。 */
export function formatRowDate(date: DateInput): string {
  const target = parseDate(date);
  const month = String(target.getMonth() + 1).padStart(2, '0');
  const day = String(target.getDate()).padStart(2, '0');
  return `${month}.${day}`;
}

export function formatDate(date: DateInput, separator = '-'): string {
  const target = parseDate(date);
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, '0');
  const day = String(target.getDate()).padStart(2, '0');
  return `${y}${separator}${m}${separator}${day}`;
}
