// بارگذاری یک پروژه، **یک بار** برای کل رندر یک درخواست.
//
// `layout.tsx` (سربرگ و تب‌ها) و `page.tsx` (نمای کلی) هر دو همین پروژه را
// می‌خواهند. بی `cache` ی React این یعنی دو رفت‌وبرگشت به ERPNext برای یک
// صفحه — و با `force-dynamic` هیچ کش دیگری نیست که جلویش را بگیرد.
//
// در `_components/` است چون کارت ۶ تنها همین زیرپوشه را برای فایل‌های کمکی
// این مسیر مالک است.
import 'server-only'
import { cache } from 'react'
import { requirePmContext, type PmContext } from '@/lib/pm/guard'
import { getProject } from '@/lib/pm/projects'
import type { ErpProjectRow } from '@/lib/pm/types'

export type LoadedProject =
  | { ok: true; ctx: PmContext; project: ErpProjectRow }
  | { ok: false; error: unknown }

/** هرگز throw نمی‌کند — صفحه خودش تصمیم می‌گیرد چه نشان دهد (ErpUnavailable یا پیام نقش). */
export const loadProject = cache(async (id: string): Promise<LoadedProject> => {
  try {
    const ctx = await requirePmContext()
    const project = await getProject(ctx, id)
    return { ok: true, ctx, project }
  } catch (error) {
    return { ok: false, error }
  }
})
