import { normalizePersianText } from '@atlas/excel-import'

/**
 * نام و نام‌خانوادگی وارد‌شده توسط کاربر را با رکورد Personnel مقایسه می‌کند.
 * فاصله‌های داخلی نادیده گرفته می‌شوند (مثلاً «آخوند صنوبری» با «آخوندصنوبری» یکسان
 * در نظر گرفته می‌شود) چون همین اختلاف واقعاً در داده‌های ایمپورت‌شده دیده شده؛
 * ترتیب نام/نام‌خانوادگی هم بی‌اهمیت است. عمداً substring/fuzzy نیست تا صرفاً دانستن
 * بخشی از نام یک نفر برای claim کردن رکورد او کافی نباشد.
 */
function compactName(firstName: string, lastName: string): string {
  return normalizePersianText(`${firstName} ${lastName}`).replace(/\s+/g, '')
}

export function personnelNameMatches(
  inputFirstName: string,
  inputLastName: string,
  recordFirstName: string,
  recordLastName: string,
): boolean {
  const input = compactName(inputFirstName, inputLastName)
  const recordForward = compactName(recordFirstName, recordLastName)
  const recordReversed = compactName(recordLastName, recordFirstName)
  return input === recordForward || input === recordReversed
}
