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
