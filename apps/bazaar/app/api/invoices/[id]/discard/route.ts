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
import { jsonError, requireOrgId, requireSession } from '@/lib/api-helpers'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.invoice.findFirst({
    where: { id, organizationId },
    select: { id: true, status: true, eligibleAmount: true, sponsorAmount: true, _count: { select: { payments: true } } },
  })
  if (!existing) return jsonError('فاکتور یافت نشد', 404)

  if (existing.status !== 'DRAFT') {
    return jsonError('فقط پیش‌فاکتور را می‌توان حذف کرد — فاکتور ثبت‌شده باید ابطال شود', 409)
  }
  if (existing._count.payments > 0) {
    return jsonError('این پیش‌فاکتور پرداخت ثبت‌شده دارد و حذف نمی‌شود', 409)
  }
  // ⚠️ معیار «مصرف واقعی سقف» است، نه صرفِ داشتن beneficiaryId. از ۱۴۰۵/۰۶/۱۲ پیش‌فاکتور
  // هم beneficiaryId دارد — ولی فقط برای نگه‌داشتن کد ملی، بدون مصرف سقف. اگر این‌جا روی
  // خودِ beneficiaryId شرط بگذاریم، «ادامه خرید» دیگر نمی‌تواند پیش‌فاکتور قبلی را حذف کند
  // و در فهرست دو ردیف تکراری می‌ماند. DRAFT هرگز سقف مصرف نمی‌کند (بند ب-۳)، پس این شرط
  // در عمل هرگز نباید بگیرد — و اگر گرفت یعنی جایی قاعده شکسته و باید صریح شکست بخورد.
  if (existing.eligibleAmount > 0 || existing.sponsorAmount > 0) {
    return jsonError('این پیش‌فاکتور از سقف شرکت پشتیبان مصرف کرده و حذف نمی‌شود', 409)
  }

  // InvoiceItem با onDelete: Cascade پاک می‌شود
  await db.invoice.delete({ where: { id } })

  return NextResponse.json({ success: true, data: null })
}
