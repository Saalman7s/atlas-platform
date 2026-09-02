// حذف یک پیش‌فاکتور که در صفحهٔ فروش «ادامه» داده شد (۱۴۰۵/۰۶/۱۲).
//
// چرا مسیر جدا و نه `DELETE /api/invoices/[id]`: آن مسیر «ابطال» است — فقط مدیر، و
// وضعیت را CANCELLED می‌کند تا رد حسابداری بماند. این‌جا فرق دارد: اپراتور یک
// پیش‌فاکتور (یا پیش‌نویسِ ذخیرهٔ خودکار) را به سبد برگردانده و بعد از ثبت مجددش، ردیف
// قدیمی باید واقعاً برود، نه اینکه به‌شکل «ابطال‌شده» در فهرست بماند و گزارش را شلوغ کند.
//
// حذف امن است چون DRAFT هیچ عارضه‌ای نساخته: نه حرکت انبار، نه مصرف سقف پشتیبان، نه
// پرداخت. هر سه شرط این‌جا دوباره بررسی می‌شوند.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '@/lib/api-helpers'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = user.organizationId ?? null
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.invoice.findFirst({
    where: { id, organizationId },
    select: { id: true, status: true, beneficiaryId: true, _count: { select: { payments: true } } },
  })
  if (!existing) return jsonError('فاکتور یافت نشد', 404)

  if (existing.status !== 'DRAFT') {
    return jsonError('فقط پیش‌فاکتور را می‌توان حذف کرد — فاکتور ثبت‌شده باید ابطال شود', 409)
  }
  if (existing._count.payments > 0) {
    return jsonError('این پیش‌فاکتور پرداخت ثبت‌شده دارد و حذف نمی‌شود', 409)
  }
  // شرط سوم برای احتیاط: DRAFT هرگز سقف مصرف نمی‌کند (بند ب-۳)، ولی اگر روزی این قاعده
  // عوض شد بهتر است این‌جا صریح شکست بخورد تا بی‌صدا سقف کسی را نگه دارد
  if (existing.beneficiaryId) {
    return jsonError('این پیش‌فاکتور به سقف شرکت پشتیبان گره خورده و حذف نمی‌شود', 409)
  }

  // InvoiceItem با onDelete: Cascade پاک می‌شود
  await db.invoice.delete({ where: { id } })

  return NextResponse.json({ success: true, data: null })
}
