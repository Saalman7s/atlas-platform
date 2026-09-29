/**
 * Jalali (Persian) calendar date-grid math, built on react-multi-date-picker's
 * DateObject + the persian calendar/locale — the same library already used by
 * components/common/jalali-date-picker.tsx.
 *
 * Convention (matches lib/date-time.ts): every public function here takes and
 * returns plain Gregorian `Date` objects. Jalali is only used internally for
 * grid/format math — callers never see a DateObject.
 */
import { DateObject } from 'react-multi-date-picker';
import persian from 'react-date-object/calendars/persian';
import persian_fa from 'react-date-object/locales/persian_fa';

// Normalize to noon local time so day-level arithmetic never crosses a
// midnight/DST boundary and stays stable across add/subtract chains.
function toJalali(date: Date): DateObject {
  const noon = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0, 0);
  return new DateObject({ date: noon, calendar: persian, locale: persian_fa });
}

function fromJalali(jd: DateObject): Date {
  return jd.toDate();
}

export function startOfJalaliMonth(date: Date): Date {
  const jd = toJalali(date);
  jd.toFirstOfMonth();
  return fromJalali(jd);
}

export function endOfJalaliMonth(date: Date): Date {
  const jd = toJalali(date);
  jd.toLastOfMonth();
  return fromJalali(jd);
}

/** 0 = شنبه (Saturday) .. 6 = جمعه (Friday) */
export function getJalaliWeekdayIndex(date: Date): number {
  return toJalali(date).weekDay.index;
}

export function startOfJalaliWeek(date: Date): Date {
  const jd = toJalali(date);
  jd.subtract(jd.weekDay.index, 'day');
  return fromJalali(jd);
}

export function endOfJalaliWeek(date: Date): Date {
  return addJalaliDays(startOfJalaliWeek(date), 6);
}

export function addJalaliDays(date: Date, amount: number): Date {
  const jd = toJalali(date);
  jd.add(amount, 'day');
  return fromJalali(jd);
}

export function addJalaliMonths(date: Date, amount: number): Date {
  const jd = toJalali(date);
  jd.add(amount, 'month');
  return fromJalali(jd);
}

export function isSameJalaliDay(a: Date, b: Date): boolean {
  const ja = toJalali(a);
  const jb = toJalali(b);
  return ja.year === jb.year && ja.month.number === jb.month.number && ja.day === jb.day;
}

export function isSameJalaliMonth(a: Date, b: Date): boolean {
  const ja = toJalali(a);
  const jb = toJalali(b);
  return ja.year === jb.year && ja.month.number === jb.month.number;
}

/** Handles Esfand 29 vs 30 (leap year) via the persian calendar's own leap algorithm. */
export function getJalaliMonthLength(date: Date): number {
  return toJalali(date).month.length;
}

export function getJalaliDayOfMonth(date: Date): number {
  return toJalali(date).day;
}

export function getJalaliMonthNumber(date: Date): number {
  return toJalali(date).month.number;
}

export function getJalaliYear(date: Date): number {
  return toJalali(date).year;
}

/** e.g. formatJalali(d, 'YYYY/MM/DD'), formatJalali(d, 'dddd DD MMMM') */
export function formatJalali(date: Date, pattern: string): string {
  return toJalali(date).format(pattern);
}

/**
 * Full weeks (Saturday-first) covering the Jalali month containing `date`,
 * including leading/trailing days from adjacent months — variable length
 * (35 or 42 days) depending on where the month falls across week boundaries.
 */
export function getJalaliMonthGrid(date: Date): Date[] {
  const gridStart = startOfJalaliWeek(startOfJalaliMonth(date));
  const gridEnd = endOfJalaliWeek(endOfJalaliMonth(date));

  const days: Date[] = [];
  let cursor = gridStart;
  while (cursor.getTime() <= gridEnd.getTime()) {
    days.push(cursor);
    cursor = addJalaliDays(cursor, 1);
  }
  return days;
}

/** The 7 days (Saturday-first) of the Jalali week containing `date`. */
export function getJalaliWeekDays(date: Date): Date[] {
  const start = startOfJalaliWeek(date);
  return Array.from({ length: 7 }, (_, i) => addJalaliDays(start, i));
}
