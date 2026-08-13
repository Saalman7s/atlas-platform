export const mealLabels: Record<string, string> = {
  BREAKFAST: 'صبحانه',
  LUNCH: 'ناهار',
  DINNER: 'شام',
}

/** ترتیب این نگاشت اهمیت دارد: از قبل از صبحانه تا بعد از شام (منطق در lib/services/meal-service.ts). */
export const mealSlotLabels: Record<string, string> = {
  BEFORE_BREAKFAST: 'قبل از صبحانه',
  AFTER_BREAKFAST: 'بعد از صبحانه',
  AFTER_LUNCH: 'بعد از نهار',
  AFTER_DINNER: 'بعد از شام',
}

/** ترتیب عددی MealSlot برای مقایسه (کوچک‌تر = زودتر در روز). */
export const mealSlotOrder: Record<string, number> = {
  BEFORE_BREAKFAST: 0,
  AFTER_BREAKFAST: 1,
  AFTER_LUNCH: 2,
  AFTER_DINNER: 3,
}
