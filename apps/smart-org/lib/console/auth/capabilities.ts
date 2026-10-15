// قابلیت‌های کنسول روی PermissionGrant.capability ی موجود (مدل تازه لازم نیست).
// کارشناس فنی = ۰۴، اپراتور = هر کسی که سعید این قابلیت را به او بدهد.

/** تأیید جانشین در زنجیره‌ی موجود (کارت ۳۰؛ ثابتش همین‌جا تعریف می‌شود — کارت ۲۹) */
export const CONSOLE_APPROVE_SUCCESSOR = 'console.successor.approve'

/** آیا membership یکی از PermissionGrantهایش این قابلیت است */
export function hasCapability(grants: { capability: string }[], capability: string): boolean {
  return grants.some((g) => g.capability === capability)
}
