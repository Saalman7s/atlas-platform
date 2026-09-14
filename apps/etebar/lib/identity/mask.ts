/** کد ملی در console/لاگ برنامه فقط با ۴ رقم آخر (سند IDENTITY_VERIFICATION.md §۶.۲ — حریم خصوصی) */
export function maskNationalCode(nationalCode: string): string {
  return nationalCode.length <= 4 ? nationalCode : `••••••${nationalCode.slice(-4)}`
}
