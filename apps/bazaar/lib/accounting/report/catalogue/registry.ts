// فاز ۲۴ گام ۳ / کارت ۲۶ — ensureSystemReportDefinitions: upsert idempotent کاتالوگ (ت۳۴).
// spec: docs/bazaar/tasks/phase-24/STEP-3-PACK.md (ت۳۴، ت۳۶)
//
// ت۳۴: کاتالوگ کدنویسی‌شده (SYSTEM_REPORTS) منبع حقیقت گزارش‌های سیستمی است؛ این فایل
// آن را روی اولین خواندن هر سازمان upsert می‌کند — نه یک migration/seed که فقط
// سازمان‌های امروز را می‌رسد و فردا از کد عقب می‌ماند.
// ت۳۶: فقط organizationId — bookSetId عمداً نادیده گرفته می‌شود، چون تعریف به دفتر
// وابسته نیست (سرفصل حساب مشترک سازمان است، نه یک دفتر).
//
// import پویا: `@/lib/db` فقط داخل ensureSystemReportDefinitions بار می‌شود، نه در
// سطح بالای فایل — تا import خودِ این فایل (برای تست toDefinitionRow) هیچ کلاینت
// Prisma ای را بار نکند و «خالص» بماند (همان الگوی enum-بدون-import-زمان‌اجرای
// apps/bazaar/lib/accounting/nature.ts، اینجا برای یک مقدار به‌جای یک تایپ).
import type { Prisma } from '@prisma/bazaar-client'

import type { ReportScope } from '../scope'
import type { ReportDefinitionShape } from '../types'
import { SYSTEM_REPORTS } from './index'

/** یک تعریفِ کد-محور را به شکل ستون‌های Json مدل ReportDefinition (کارت ۲۳) تبدیل می‌کند. */
export function toDefinitionRow(def: ReportDefinitionShape): {
  title: string
  description: string | null
  dataset: string
  parameters: Prisma.InputJsonValue
  columns: Prisma.InputJsonValue
  grouping: Prisma.InputJsonValue
  sort: Prisma.InputJsonValue
} {
  return {
    title: def.title,
    description: def.description ?? null,
    dataset: def.dataset,
    parameters: def.parameters as unknown as Prisma.InputJsonValue,
    columns: def.columns as unknown as Prisma.InputJsonValue,
    grouping: (def.grouping ?? null) as unknown as Prisma.InputJsonValue,
    sort: (def.sort ?? null) as unknown as Prisma.InputJsonValue,
  }
}

/**
 * کاتالوگ کدنویسی‌شده (SYSTEM_REPORTS) را برای سازمان این scope upsert می‌کند —
 * idempotent روی (organizationId, key). isSystem: true همیشه، isActive: true همیشه؛
 * ردیف‌های isSystem از مسیر API قابل ویرایش نیستند (کارت ۲۷).
 */
export async function ensureSystemReportDefinitions(scope: ReportScope): Promise<void> {
  const { db } = await import('@/lib/db')

  for (const def of SYSTEM_REPORTS) {
    const row = toDefinitionRow(def)
    await db.reportDefinition.upsert({
      where: { organizationId_key: { organizationId: scope.organizationId, key: def.key } },
      create: {
        organizationId: scope.organizationId,
        key: def.key,
        isSystem: true,
        isActive: true,
        isShared: true,
        ...row,
      },
      update: row,
    })
  }
}
