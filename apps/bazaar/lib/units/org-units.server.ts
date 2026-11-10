// فاز ۲۷ کارت ۰۸ — نقشهٔ واحد سازمان: یک `findMany`، یک‌بار در طول عمر هر درخواست،
// سپس به‌عنوان آرگومان به توابع خالص `catalog.ts` پاس داده می‌شود (الگوی
// `lib/store-settings.ts` — تنظیمات یک‌بار از دیتابیس، بعد یک شیء ساده دست‌به‌دست).
//
// پسوند `.server` عمداً است، عیناً قرارداد `resolve-pricing.server.ts`: این فایل `db`
// ایمپورت می‌کند و هرگز نباید از یک کامپوننت کلاینت صدا زده شود.
//
// 🔴 بدون کش سطح-ماژول: بازار چندمستأجری است (هر خواندن با `organizationId`،
// `SURVEY.md` §۴ قاعدهٔ ۳) — یک نقشهٔ واحد در متغیر سطح-ماژول بین سازمان‌ها روی یک
// سرور طولانی‌عمر (dev یا prod) نشت می‌کند. هر فراخوانی یک نقشهٔ تازه می‌سازد؛ هزینه‌اش
// یک `findMany` کوچک (حداکثر چند ده ردیف) به‌ازای هر درخواست است، نه بیشتر.
import { db } from '@/lib/db'
import { buildUnitMap, type UnitMap } from './types'

export async function loadOrgUnitMap(organizationId: string): Promise<UnitMap> {
  const rows = await db.unit.findMany({
    where: { organizationId },
    select: {
      id: true,
      code: true,
      name: true,
      dimension: true,
      factorToBase: true,
      decimals: true,
      isSystem: true,
      isActive: true,
    },
  })
  return buildUnitMap(rows)
}
