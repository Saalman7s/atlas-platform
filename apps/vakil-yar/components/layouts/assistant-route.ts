// VKL-M11/3c — تصمیمِ «کدام روت سایدبار demo4 می‌گیرد» کنار پوسته زندگی می‌کند
// (الگو: apps/smart-org/components/layouts/workshop-route.ts) تا هم پوسته و هم
// هدر موبایل یک جا را بخوانند و تستِ واحدش درخت React را بار نکند.

export const ASSISTANT_ROOT = '/dashboard/assistant'

/** مرزِ segment: `/dashboard/assistant` و زیرشاخه‌هایش، نه `/dashboard/assistant-x`. */
export function isAssistantRoute(pathname: string): boolean {
  return pathname === ASSISTANT_ROOT || pathname.startsWith(ASSISTANT_ROOT + '/')
}
