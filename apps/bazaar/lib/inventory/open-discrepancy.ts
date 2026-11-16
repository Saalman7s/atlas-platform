// فاز ۱۹ کارت ۰۲ (سند docs/bazaar/features/inventory-discrepancy.md §۲-۲ ردیف ۱، §۲-۳؛
// تصمیم‌های پک ق۱/ق۲/ق۳): ثبت ردیف دفتر مغایرت «OPEN» برای کمبود ورودی تولید.
//
// الگو: apps/bazaar/lib/assets/system-expense-category.ts — create، گرفتن P2002 ناشی
// از رقابت، و دوباره‌خوانی (نه upsert). فرق اینجا: رقابت از دو کاربر هم‌زمان نمی‌آید،
// از یک **تأیید دوبارهٔ** همان سند تولید می‌آید — امروز `claimed.count === 0` در
// confirm/route.ts:74 این را قبل از رسیدن به اینجا رد می‌کند، ولی کارت ۰۶ همین تابع
// را از مسیر دیگری صدا می‌زند که تأیید دوباره واقعی است. upsert اینجا غلط است چون
// می‌تواند حکم بررسی‌ای که کسی قبلاً روی همین ردیف ثبت کرده را رونویسی کند؛ گرفتن
// P2002 و دوباره‌خواندن، ردیف موجود را دست‌نخورده برمی‌گرداند.
import type { Tx } from '@/lib/db'

export interface OpenProductionShortageDiscrepancyInput {
  organizationId: string
  productId: string
  /** @@unique([productionInputId]) در schema — ایدمپوتنسی همین تابع از همین کلید می‌آید */
  productionInputId: string
  /** `fresh.shortageQty` از buildProductionInputs — دوباره حساب نشود (ناوردای §۲-۳) */
  shortageQty: number
  /** `fresh.stockQtyAtProduction` — null یعنی trackInventory=false، نه صفر (ق۱۰ پک) */
  stockQtyAtProduction: number | null
  createdById: string
  /**
   * فاز ۲۷ کارت ۲۲ (Q32=الف، ../PACK.md §۴): اختیاری، همان ستون `batchId` کارت ۰۵ —
   * نبودنش (`undefined`/`null`) دقیقاً حالت امروز است. این کارت هیچ صدازنندهٔ این تابع
   * را به یک پارتی واقعی وصل نمی‌کند (کمبود تولید از مسیر دیگری می‌آید، خارج از این
   * کارت) — فقط امضا را آماده نگه می‌دارد تا صدازنندهٔ بعدی بدون تغییر امضا اضافه‌اش کند.
   */
  batchId?: string | null
}

/**
 * باید داخل همان `$transaction` تأیید سند تولید صدا زده شود (`tx`، نه `db`) — پیش از
 * خروج ماده از انبار، تا شکست بین این دو هرگز اتفاق نیفتد (🔴 سند کارت).
 *
 * `shortageQty <= 0` یعنی کمبودی نبود؛ هیچ ردیفی ساخته نمی‌شود و `null` برمی‌گردد.
 */
export async function openProductionShortageDiscrepancy(
  tx: Tx,
  input: OpenProductionShortageDiscrepancyInput,
): Promise<{ id: string } | null> {
  if (input.shortageQty <= 0) return null

  try {
    // 🔴 `create` اینجا داخل یک `$transaction` تودرتو است، نه مستقیم روی `tx`. بدون
    // این، P2002 کل تراکنش بیرونی را در Postgres «aborted» می‌کند (سنجیده — پیام
    // واقعی درایور: «current transaction is aborted, commands ignored until end of
    // transaction block») و `findUnique` در catch پایین هم با همان خطا شکست می‌خورد.
    // `tx.$transaction` یک SAVEPOINT واقعی می‌سازد (`@prisma/adapter-pg`)، پس شکست
    // این یک دستور را به کل تراکنشی که این تابع در دل آن صدا زده شده پس نمی‌کشد —
    // الگوی `ensureDepreciationExpenseCategory` (`lib/assets/system-expense-category.ts`)
    // بدون این لایه برای صدازدن از *درون* یک تراکنش دیگر درست کار نمی‌کند.
    return await tx.$transaction((sp) =>
      sp.inventoryDiscrepancy.create({
        data: {
          organizationId: input.organizationId,
          productId: input.productId,
          source: 'PRODUCTION_SHORTAGE',
          productionInputId: input.productionInputId,
          qty: input.shortageQty,
          systemQtyAtDiscovery: input.stockQtyAtProduction,
          status: 'OPEN',
          createdById: input.createdById,
          batchId: input.batchId ?? null,
        },
        select: { id: true },
      }),
    )
  } catch (error: any) {
    // @@unique([productionInputId]) — یک تأیید دوبارهٔ همان سند همین الان ردیف را
    // ساخت (کامنت بالای فایل). دوباره‌خواندن درست است، upsert یا نادیده‌گرفتن نه: اگر
    // بعد از re-read هم چیزی نبود، خطای دیگری بوده و باید پرتاب شود.
    if (error.code === 'P2002') {
      const existing = await tx.inventoryDiscrepancy.findUnique({
        where: { productionInputId: input.productionInputId },
        select: { id: true },
      })
      if (existing) return existing
    }
    throw error
  }
}
