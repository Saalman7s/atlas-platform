// فاز ۱۹ کارت ۰۸ (سند docs/bazaar/features/inventory-discrepancy.md §۵ پ۱۱؛ تصمیم‌های
// پک ق۸/ق۹/ق۱۰، و فاز ۲۱ ق۵ برای شکل خودِ دسته): دستهٔ هزینهٔ سیستم‌ساختهٔ «ضایعات
// انبار» — در اولین نتیجهٔ ضایعاتِ هر سازمان پیدا یا ساخته می‌شود، هرگز دوباره.
//
// الگو: apps/bazaar/lib/assets/system-expense-category.ts (`ensureDepreciationExpenseCategory`)
// — تقریباً عیناً کپی، با دو فرق عمدی:
//   ۱. نام/stage اینجا «ضایعات انبار»/OVERHEAD است (به‌جای «استهلاک دارایی ثابت»)،
//      ولی `kind` همان‌جا هم هرگز literal نیست — همیشه از `expenseKindForStage('OVERHEAD')`
//      (کارت این فایل: «هرگز یک literal 'PERIOD_COST'»؛ اگر آن تابع روزی تغییر کند،
//      این فایل خودکار همراهش می‌رود).
//   ۲. 🔴 این تابع همیشه از *داخل* تراکنش resolveDiscrepancy (کارت ۰۷، lib/inventory/
//      resolve-discrepancy.ts) صدا زده می‌شود — یعنی رقابتِ P2002 را نباید مستقیم روی
//      همان `tx` گرفت. زیر Prisma 7 + `@prisma/adapter-pg` یک P2002ِ گرفته‌شده داخل یک
//      `$transaction` کل تراکنشِ بیرونی را در Postgres «aborted» می‌کند (پیام واقعی
//      درایور: «current transaction is aborted, commands ignored until end of
//      transaction block») — همان یادداشت lib/inventory/open-discrepancy.ts:40-47 و
//      همان شکاف که آن کارت در system-expense-category.ts سنجید (ثبت در PACK.md، کارت
//      ۰۲: «same latent hole noted in lib/assets/system-expense-category.ts»). پس
//      `create` اینجا یک `tx.$transaction` تودرتو می‌گیرد (SAVEPOINT واقعی
//      `@prisma/adapter-pg`)، نه مستقیم روی `tx` — system-expense-category.ts این لایه
//      را ندارد چون آن تابع فقط از ریشهٔ تراکنش استهلاک صدا زده می‌شود، نه از دل یک
//      تراکنش دیگر؛ اینجا دقیقاً برعکس است.
import type { Prisma } from '@prisma/bazaar-client'
import { expenseKindForStage } from '@/lib/costing/expense-stage'

type Tx = Prisma.TransactionClient

export const WASTAGE_EXPENSE_CATEGORY_NAME = 'ضایعات انبار'

/**
 * دستهٔ هزینهٔ «ضایعات انبار» سازمان را پیدا یا می‌سازد.
 *
 * باید داخل همان `$transaction`ِ ثبت نتیجهٔ ضایعات صدا زده شود (`tx`، نه `db` معمولی) —
 * هم برای اتمیک‌بودن با بقیهٔ نوشتن‌های آن نتیجه، هم چون تنها راه درستِ گرفتنِ P2002
 * رقابتی (کامنت بالای فایل) همین است.
 */
export async function ensureWastageExpenseCategory(
  tx: Tx,
  organizationId: string,
): Promise<{ id: string }> {
  const existing = await tx.expenseCategory.findFirst({
    where: { organizationId, name: WASTAGE_EXPENSE_CATEGORY_NAME },
    select: { id: true },
  })
  if (existing) return existing

  try {
    // 🔴 نگاه کامنت بالای فایل، بند ۲ — `create` اینجا داخل یک `$transaction` تودرتو
    // است، نه مستقیم روی `tx`، تا شکست این یک دستور تراکنشِ بیرونی (resolveDiscrepancy)
    // را پس نکشد.
    return await tx.$transaction((sp) =>
      sp.expenseCategory.create({
        data: {
          organizationId,
          name: WASTAGE_EXPENSE_CATEGORY_NAME,
          stage: 'OVERHEAD',
          kind: expenseKindForStage('OVERHEAD'),
          isSystem: true,
        },
        select: { id: true },
      }),
    )
  } catch (error: any) {
    // @@unique([organizationId, name]) — یک تراکنش هم‌زمان (نتیجهٔ ضایعات دیگری همین
    // سازمان) همین الان ساختش. دوباره‌خواندن درست است، upsert یا catch-and-ignore نه:
    // اگر بعد از re-read هم چیزی نبود، خطای دیگری بوده و باید پرتاب شود.
    if (error.code === 'P2002') {
      const raced = await tx.expenseCategory.findFirst({
        where: { organizationId, name: WASTAGE_EXPENSE_CATEGORY_NAME },
        select: { id: true },
      })
      if (raced) return raced
    }
    throw error
  }
}
