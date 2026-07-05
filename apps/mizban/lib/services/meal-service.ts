import type { Event } from '@/lib/db'

export type MealName = 'BREAKFAST' | 'LUNCH' | 'DINNER'

export const mealLabels: Record<MealName, string> = {
  BREAKFAST: 'صبحانه',
  LUNCH: 'ناهار',
  DINNER: 'شام',
}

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
