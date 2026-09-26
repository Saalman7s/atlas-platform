// منطق خالص — بدون دیتابیس، بدون Next — تا با vitest اثبات شود، نه با کلیک در مرورگر
// (تست پذیرش کارت ۶ در docs/bazaar/tasks/phase-24/PACK.md، بخش «⚠️ اعتبارسنجی
// همپوشانی‌نداشتن ... منطق خالص است»).
//
// «همپوشانی» شامل تماس در نقطهٔ مرزی هم می‌شود: دوره‌ای که در ۱۴۰۵/۱۲/۲۹ تمام می‌شود
// و دورهٔ بعدی که از همان روز شروع می‌شود عمداً همپوشان حساب می‌شوند — یک روز نباید به
// دو دوره تعلق داشته باشد. اگر روزِ بعد از پایان (۱۴۰۶/۰۱/۰۱) شروع دورهٔ بعدی باشد،
// همپوشانی نیست.
export interface DateRange {
  startDate: Date | string
  endDate: Date | string
}

function toTime(value: Date | string): number {
  return value instanceof Date ? value.getTime() : new Date(value).getTime()
}

/** آیا دو بازهٔ تاریخ با هم همپوشانی دارند (شامل تماس مرزی). */
export function rangesOverlap(a: DateRange, b: DateRange): boolean {
  return toTime(a.startDate) <= toTime(b.endDate) && toTime(b.startDate) <= toTime(a.endDate)
}

/** اولین بازهٔ موجود که با `candidate` همپوشانی دارد، یا `undefined` اگر هیچ‌کدام نبود. */
export function findOverlappingRange<T extends DateRange>(candidate: DateRange, existing: readonly T[]): T | undefined {
  return existing.find((item) => rangesOverlap(candidate, item))
}
