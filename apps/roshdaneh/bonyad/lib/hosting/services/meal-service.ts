import type { Event } from '@/bonyad/lib/hosting/db'

export type MealName = 'BREAKFAST' | 'LUNCH' | 'DINNER'

export type MealWindow = { meal: MealName; start: string; end: string }

/** ترکیب رشته‌ی "HH:mm" با یک تاریخ مشخص (همان روز). */
export function parseHHMM(time: string, onDate: Date): Date {
  const [hours, minutes] = time.split(':').map(Number)
  const result = new Date(onDate)
  result.setHours(hours, minutes, 0, 0)
  return result
}

export function getMealWindows(
  event: Pick<Event, 'breakfastStart' | 'breakfastEnd' | 'lunchStart' | 'lunchEnd' | 'dinnerStart' | 'dinnerEnd'>
): MealWindow[] {
  return [
    { meal: 'BREAKFAST', start: event.breakfastStart, end: event.breakfastEnd },
    { meal: 'LUNCH', start: event.lunchStart, end: event.lunchEnd },
    { meal: 'DINNER', start: event.dinnerStart, end: event.dinnerEnd },
  ]
}

export type MissedMeal = { meal: MealName; windowStart: Date; windowEnd: Date }

/**
 * برای هر روزِ بین from و to (شامل چندروزه)، هر سه وعده را می‌سازد و هر واحدی که windowEnd آن
 * در بازه‌ی [from, to) باشد را «از دست‌رفته» برمی‌گرداند (یعنی وعده تمام می‌شود قبل از بازگشت فرد).
 */
export function getMissedMeals(
  event: Pick<Event, 'breakfastStart' | 'breakfastEnd' | 'lunchStart' | 'lunchEnd' | 'dinnerStart' | 'dinnerEnd'>,
  from: Date,
  to: Date
): MissedMeal[] {
  const windows = getMealWindows(event)
  const missed: MissedMeal[] = []

  const dayStart = new Date(from)
  dayStart.setHours(0, 0, 0, 0)

  for (let cursor = new Date(dayStart); cursor.getTime() <= to.getTime(); cursor.setDate(cursor.getDate() + 1)) {
    for (const w of windows) {
      const windowStart = parseHHMM(w.start, cursor)
      const windowEnd = parseHHMM(w.end, cursor)
      if (windowEnd.getTime() >= from.getTime() && windowEnd.getTime() < to.getTime()) {
        missed.push({ meal: w.meal, windowStart, windowEnd })
      }
    }
  }

  return missed
}

export function willMissAnyMeal(
  event: Pick<Event, 'breakfastStart' | 'breakfastEnd' | 'lunchStart' | 'lunchEnd' | 'dinnerStart' | 'dinnerEnd'>,
  from: Date,
  to: Date
): boolean {
  return getMissedMeals(event, from, to).length > 0
}

export type MealSlotName = 'BEFORE_BREAKFAST' | 'AFTER_BREAKFAST' | 'AFTER_LUNCH' | 'AFTER_DINNER'

/** موقعیت اسلات درون یک روز؛ 0=قبل از صبحانه ... 3=بعد از شام. */
const MEAL_SLOT_POSITION: Record<MealSlotName, number> = {
  BEFORE_BREAKFAST: 0,
  AFTER_BREAKFAST: 1,
  AFTER_LUNCH: 2,
  AFTER_DINNER: 3,
}

/** ایندکس هر وعده در همان مقیاس (صبحانه=0، ناهار=1، شام=2)، هم‌راستا با MEAL_SLOT_POSITION. */
const MEAL_INDEX: Record<MealName, number> = { BREAKFAST: 0, LUNCH: 1, DINNER: 2 }

function toDayKey(date: Date): string {
  return date.toISOString().slice(0, 10)
}

/**
 * آیا گروهی با بازه‌ی اعلامی [entryDate+entrySlot, exitDate+exitSlot] در وعده‌ی `meal` از روز
 * `day` حضور دارد؟ قاعده: ورود با موقعیت p یعنی از همان وعده‌ای که p قبل از آن است حاضر می‌شود؛
 * خروج با موقعیت p یعنی تا همان وعده‌ای که p بعد از آن است حاضر می‌ماند.
 */
export function isGroupPresentForMeal(
  window: { entryDate: Date; entrySlot: MealSlotName; exitDate: Date; exitSlot: MealSlotName },
  day: Date,
  meal: MealName
): boolean {
  const dayKey = toDayKey(day)
  const entryDayKey = toDayKey(window.entryDate)
  const exitDayKey = toDayKey(window.exitDate)
  if (dayKey < entryDayKey || dayKey > exitDayKey) return false

  const mealIndex = MEAL_INDEX[meal]
  if (dayKey === entryDayKey && MEAL_SLOT_POSITION[window.entrySlot] > mealIndex) return false
  if (dayKey === exitDayKey && MEAL_SLOT_POSITION[window.exitSlot] < mealIndex + 1) return false
  return true
}

/**
 * فهرست روزهای بین from و to (شامل هر دو سر)، به‌صورت نیمه‌شب UTC هر روز. عمداً از متدهای UTC
 * استفاده می‌شود نه local (setHours/setDate) — چون entryDate/exitDate/startDate/endDate همه از
 * رشته‌ی تاریخ‌محض («YYYY-MM-DD») ساخته شده‌اند که همیشه نیمه‌شب UTC است؛ ترکیب متدهای local با
 * توابع UTC-محور مثل toISOString() در timezoneهای غیر UTC (مثل Asia/Tehran) یک روز جابه‌جا می‌شود.
 */
export function eachDay(from: Date, to: Date): Date[] {
  const days: Date[] = []
  const cursor = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()))
  const end = new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), to.getUTCDate()))
  while (cursor.getTime() <= end.getTime()) {
    days.push(new Date(cursor))
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
  return days
}
