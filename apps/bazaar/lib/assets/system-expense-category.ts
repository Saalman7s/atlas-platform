// فاز ۲۱ کارت ۰۵ (سند fixed-assets.md §۵-۲، §۵-۳، ق۵ پک): دستهٔ هزینهٔ سیستم‌ساختهٔ
// «استهلاک دارایی ثابت» — در اولین اجرای استهلاک سازمان پیدا یا ساخته می‌شود، هرگز
// دوباره.
//
// الگو: apps/bazaar/lib/costing/expense-lines.ts (`resolveExpenseCategory`) — پیدا با
// findFirst روی @@unique([organizationId, name])، نبود یعنی ساخت. دو فرق عمدی با آن
// الگو:
//   ۱. نام و stage این‌جا ثابت‌اند (کاربر چیزی انتخاب نمی‌کند) و isSystem: true —
//      یعنی مسیر PATCH/DELETE این دسته (کارت ۰۸) باید تغییر stage یا حذف ردیف‌های
//      isSystem=true را رد کند، وگرنه کسی stage را به PACKAGING عوض می‌کند و استهلاک
//      بی‌صدا از periodExpenses بیرون می‌افتد (بند ۵-۲).
//   ۲. این تابع P2002 ناشی از رقابتِ دو اجرای هم‌زمانِ «اولین ماه» را می‌گیرد و دوباره
//      می‌خواند — `resolveExpenseCategory` این را نمی‌گیرد چون آن‌جا هر فراخوان از یک
//      کاربر با یک سند متفاوت است و برخورد واقعی نادر است؛ این‌جا دو ADMIN که هم‌زمان
//      ماه فروردین و ماه اردیبهشت را برای همان سازمانِ بدون‌دسته اجرا کنند دقیقاً همین
//      رقابت را می‌سازند، پس گرفتنش نقطه‌ضعف نیست، لازمه است.
//
// 🔴 `kind` هرگز literal نوشته نمی‌شود — همیشه از `expenseKindForStage('OVERHEAD')`.
// اگر همان تابع روزی تغییر کند، این فایل خودکار همراهش می‌رود؛ یک literal این
// هم‌ترازیِ «یک نگاشت، یک‌جا» را می‌شکند (کارت این فایل: «هرگز یک literal
// 'PERIOD_COST'»).
import type { Prisma } from '@prisma/bazaar-client'
import { expenseKindForStage } from '@/lib/costing/expense-stage'

type Tx = Prisma.TransactionClient

export const DEPRECIATION_EXPENSE_CATEGORY_NAME = 'استهلاک دارایی ثابت'

/**
 * دستهٔ هزینهٔ «استهلاک دارایی ثابت» سازمان را پیدا یا می‌سازد.
 *
 * باید داخل همان `$transaction`ِ اجرای استهلاک صدا زده شود (`tx`، نه `db` معمولی) —
 * هم برای اتمیک‌بودن با بقیهٔ نوشتن‌های آن اجرا، هم چون تنها راه درستِ گرفتنِ P2002
 * رقابتی همین است.
 */
export async function ensureDepreciationExpenseCategory(
  tx: Tx,
  organizationId: string,
): Promise<{ id: string }> {
  const existing = await tx.expenseCategory.findFirst({
    where: { organizationId, name: DEPRECIATION_EXPENSE_CATEGORY_NAME },
    select: { id: true },
  })
  if (existing) return existing

  try {
    return await tx.expenseCategory.create({
      data: {
        organizationId,
        name: DEPRECIATION_EXPENSE_CATEGORY_NAME,
        stage: 'OVERHEAD',
        kind: expenseKindForStage('OVERHEAD'),
        isSystem: true,
      },
      select: { id: true },
    })
  } catch (error: any) {
    // @@unique([organizationId, name]) — یک تراکنش هم‌زمان همین الان ساختش (کارت این
    // فایل: «someone else created it, re-read»). دوباره‌خواندن درست است، upsert یا
    // catch-and-ignore نه: اگر بعد از re-read هم چیزی نبود، یعنی خطای دیگری بوده و
    // باید پرتاب شود.
    if (error.code === 'P2002') {
      const raced = await tx.expenseCategory.findFirst({
        where: { organizationId, name: DEPRECIATION_EXPENSE_CATEGORY_NAME },
        select: { id: true },
      })
      if (raced) return raced
    }
    throw error
  }
}
