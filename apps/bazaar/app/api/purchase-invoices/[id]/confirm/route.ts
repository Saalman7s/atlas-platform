// فاز ۱۷ گام ۱ (سند بند ۵-۱ و ۵-۲): تأیید فاکتور خرید.
//
// ⚠️ همهٔ اثرها در **یک `$transaction`**‌اند و این عمدی است (تلهٔ ۶-۱):
//   ۱. یک `StockMove` ورودی از نوع PURCHASE برای هر قلم
//   ۲. `CREDIT_OPEN` به مبلغ **کل فاکتور** برای شرکای فعال، تاریخ = invoiceDate
//   ۳. status = CONFIRMED
// اگر این‌ها جدا بودند، یک خطای وسط کار یعنی موجودی زیاد شده ولی آوردهٔ اعتباری ثبت
// نشده — و از آن به بعد سود همه غلط است، بدون هیچ علامتی.
//
// ⚠️ بند ۲ **بدون شرط** اجرا می‌شود (اصلاح ۱۴۰۵/۰۶/۱۴). در لحظهٔ تأیید هنوز هیچ پرداختی
// ثبت نشده، پس کل مبلغ روی اعتبار شرکاست؛ هر پرداختِ بعدی به همان اندازه `CREDIT_CLOSE`
// می‌سازد. فاکتوری که همان روز کامل نقد شود دو حرکت هم‌تاریخ می‌گیرد و صفر روز وزن —
// یعنی «نقدی» حالت خاصی نیست که کد بشناسدش، خودبه‌خود درمی‌آید.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { applyStockMove } from '@/lib/inventory/apply-stock-move'
import { NoActivePartnersError, openCreditForInvoice } from '@/lib/capital/credit-moves'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const invoice = await db.purchaseInvoice.findFirst({
    where: { id, organizationId },
    include: { items: { orderBy: { id: 'asc' } } },
  })
  if (!invoice) return jsonError('فاکتور خرید یافت نشد', 404)

  const organization = await db.organization.findUnique({
    where: { id: organizationId },
    select: { featureCapital: true },
  })
  if (!organization) return jsonError('سازمان یافت نشد', 404)
  if (invoice.status === 'CONFIRMED') return jsonError('این فاکتور قبلاً تأیید شده است', 409)
  if (invoice.status !== 'DRAFT') return jsonError('فقط فاکتور پیش‌نویس قابل تأیید است', 409)
  if (invoice.items.length === 0) return jsonError('فاکتور بدون قلم قابل تأیید نیست', 422)

  const now = new Date()

  try {
    await db.$transaction(async (tx) => {
      // قفل خوش‌بینانه روی خودِ وضعیت: اگر دو درخواست تأیید هم‌زمان برسند، فقط آن‌که
      // اول به این UPDATE می‌رسد count=1 می‌گیرد و دومی کاری نمی‌کند — بدون این، هر دو
      // StockMove می‌ساختند و موجودی دو برابر می‌شد.
      const claimed = await tx.purchaseInvoice.updateMany({
        where: { id: invoice.id, organizationId, status: 'DRAFT' },
        data: { status: 'CONFIRMED', confirmedAt: now },
      })
      if (claimed.count === 0) throw new Error('ALREADY_CONFIRMED')

      for (const item of invoice.items) {
        await applyStockMove(tx, {
          organizationId,
          productId: item.productId,
          type: 'PURCHASE',
          qty: item.qty,
          // در لحظهٔ تأیید هنوز هیچ هزینه‌ای سرشکن نشده، پس تمام‌شده = خودِ خرید. سند
          // هزینهٔ بعدی `landedUnitCost` قلم را بالا می‌برد ولی این حرکت انبار را
          // بازنویسی نمی‌کند — کاردکس دفتر رویداد است، نه عدد جاری (بند ۴-۳: روش
          // میانگین موزون **دوره‌ای** دقیقاً برای همین انتخاب شد).
          unitCost: item.landedUnitCost,
          purchaseInvoiceId: invoice.id,
          note: `فاکتور خرید #${invoice.number}`,
          createdById: user.id,
        })

        // «آخرین قیمت خرید» کالا. سود ناخالص لحظه‌ای سر صندوق از همین عدد می‌آید
        // (اسنپ‌شات InvoiceItem.purchaseUnitCost)؛ بدون این، ورود کالا از مسیر فاکتور
        // خرید هیچ اثری روی عدد صندوق نداشت و فقط مسیر import PDF به‌روزش می‌کرد.
        await tx.product.update({
          where: { id: item.productId },
          data: { purchasePrice: item.landedUnitCost },
        })
      }

      await openCreditForInvoice(tx, {
        organizationId,
        purchaseInvoiceId: invoice.id,
        total: invoice.total,
        invoiceDate: invoice.invoiceDate,
        createdById: user.id,
        featureCapital: organization.featureCapital,
      })
    })
  } catch (err) {
    if (err instanceof NoActivePartnersError) {
      return jsonError(
        'این سازمان ماژول سرمایه را روشن کرده ولی هیچ شریک فعالی ندارد — پیش از تأیید فاکتور، شریک را در «ذی‌نفعان و سرمایه» تعریف یا فعال کنید',
        422,
      )
    }
    const message = (err as Error).message
    if (message === 'ALREADY_CONFIRMED') return jsonError('این فاکتور قبلاً تأیید شده است', 409)
    throw err
  }

  const confirmed = await db.purchaseInvoice.findUnique({
    where: { id: invoice.id },
    include: {
      items: true,
      supplier: { select: { id: true, name: true } },
      capitalMoves: { include: { stakeholder: { select: { id: true, name: true } } } },
    },
  })

  return NextResponse.json({ success: true, data: confirmed })
}
