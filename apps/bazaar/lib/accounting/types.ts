// فاز ۲۴ گام ۱ / کارت ۲ — تایپ‌های مشترک منطق خالص کدینگ حساب.
// spec: docs/bazaar/features/accounting-suite.md بخش ۲-۱ · docs/bazaar/tasks/phase-24/PACK.md (ت۵، ت۸، ت۱۱، ت۱۲)
//
// 🔴 این فایل به دیتابیس دست نمی‌زند و هیچ‌چیز از @prisma/bazaar-client را در زمان اجرا
// import نمی‌کند — فقط تایپ enum را (که با ماژول‌های ژنراتور Prisma حذف می‌شود، طبق
// همان الگویی که apps/bazaar/lib/costing/expense-stage.ts برای $Enums به‌کار می‌برد) تا
// «GROUP»/«KOL»/«MOIN»/«TAFSILI» یک‌بار در schema.prisma تعریف بماند و اینجا کپی نشود.
import type { $Enums } from '@prisma/bazaar-client'

export type AccountLevel = $Enums.AccountLevel
export type AccountNature = $Enums.AccountNature

/**
 * ت۱۱ + ت۱۲: چهار نسخهٔ کدینگ پیش‌فرض. برچسب فارسی از سند («فروشگاهی»/«بازرگانی»/
 * «تولیدی») + نسخهٔ چهارم افزوده‌شده بعد از رسیدن خروجی نصب واقعی تدبیر. این یک enum پایگاه‌داده
 * نیست — Organization.chartVariant عمداً `String?` است (کارت ۱، ت۱۲) تا نسخهٔ پنجم migration
 * نخواهد؛ این‌جا فقط یک union سطح تایپ‌اسکریپت برای امنیت کامپایل در همین کارت و
 * مصرف‌کنندگانش (کارت ۵) است.
 * 🔴 ت۱۵: نام «الگوی رایج» انتخاب شد چون نصب واقعی دارای عرض ۱/۳/۵ بود، نه ۲/۴/۶؛ ادعای «یک استاندارد واحد» دروغ است.
 */
export type ChartVariantKey = 'RETAIL' | 'TRADING' | 'MANUFACTURING' | 'IRAN_STANDARD'

export const CHART_VARIANT_LABELS: Record<ChartVariantKey, string> = {
  RETAIL: 'فروشگاهی',
  TRADING: 'بازرگانی',
  MANUFACTURING: 'تولیدی',
  IRAN_STANDARD: 'الگوی رایج کدینگ حسابداری ایران',
}

/**
 * یک ردیف از درخت پیش‌فرض — هنوز شناسهٔ دیتابیسی ندارد (`buildDefaultChart` هیچ‌جا
 * دیتابیس را لمس نمی‌کند، ت۶ بند ۴ کارت ۲)؛ پیوند والد/فرزند با خودِ `code` است، نه با
 * `id`. نوشتنش در دیتابیس (تخصیص `organizationId`/`id` واقعی) کار کارت ۵ است.
 */
export interface DefaultAccountSeed {
  code: string
  name: string
  level: AccountLevel
  nature: AccountNature
  parentCode: string | null
  /** ت۸: کلید پایدار برای منطق برنامه (PostingRule گام ۴). فقط حساب‌های شناخته‌شده دارند. */
  systemKey?: string
}

/**
 * عرض تجمعی کد در هر سطح: `[گروه, کل, معین]`. تفصیلی سطح جداگانه در این آرایه ندارد —
 * همیشه `<کد معین با طول عرض معین>` + `-` + چهار رقم است (بخش ۲-۱ سند، ثابت در هر
 * نسخه). ت۱۲: این خودِ چیزی است که پارامتر می‌شود، نه عدد ثابت در کد.
 */
export type LevelWidths = readonly [group: number, kol: number, moin: number]

export interface DefaultChart {
  rows: DefaultAccountSeed[]
  levelWidths: LevelWidths
}
