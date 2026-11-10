// فاز ۲۷ کارت ۰۶ — شمارش زیردرخت، برای صفحهٔ تأیید Q3=ب («اعمال فوری به زیرشاخه، با
// صفحهٔ تأیید و شمارش گروه‌ها/کالاها» — کارت ۱۱ رندرش می‌کند، این فایل فقط عدد می‌دهد).
import { db } from '@/lib/db'

export interface SubtreeCounts {
  /** تعداد زیرگروه‌ها، در هر عمقی — خودِ گره شمرده نمی‌شود */
  categoryCount: number
  /** تعداد کالاهای زیرِ این گره، شامل کالاهای مستقیمِ خودِ گره */
  productCount: number
}

/** دستهٔ یافت‌نشده = شمارش صفر، نه throw — فراخوان فقط یک عدد برای نمایش می‌خواهد. */
export async function getSubtreeCounts(organizationId: string, categoryId: string): Promise<SubtreeCounts> {
  const own = await db.category.findFirst({
    where: { id: categoryId, organizationId },
    select: { path: true },
  })
  if (!own) return { categoryCount: 0, productCount: 0 }

  const [categoryCount, productCount] = await Promise.all([
    db.category.count({
      where: { organizationId, path: { startsWith: own.path }, id: { not: categoryId } },
    }),
    db.product.count({
      where: { organizationId, category: { path: { startsWith: own.path } } },
    }),
  ])

  return { categoryCount, productCount }
}
