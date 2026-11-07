// فاز ۱۷ گام ۱ (سند بند ۵-۱ و ۵-۲): تأیید فاکتور خرید.
//
// ⚠️ همهٔ اثرها در **یک `$transaction`**‌اند و این عمدی است (تلهٔ ۶-۱):
//   ۱. یک `StockMove` ورودی از نوع PURCHASE برای هر قلم
//   ۲. تطبیق دفتر سرمایه با پرداخت‌های ثبت‌شدهٔ روی همین پیش‌نویس: `CONTRIBUTION` برای
//      هرکدام که سرمایه‌گذار/شریک مستقیم پرداخته + `CREDIT_OPEN` فقط برای ماندهٔ
//      واقعاً پرداخت‌نشده (نه کل مبلغ فاکتور — افزودهٔ ۱۴۰۵/۰۶/۱۵)
//   ۳. status = CONFIRMED
// اگر این‌ها جدا بودند، یک خطای وسط کار یعنی موجودی زیاد شده ولی دفتر سرمایه ثبت
// نشده — و از آن به بعد سود همه غلط است، بدون هیچ علامتی.
//
// ⚠️ افزودهٔ ۱۴۰۵/۰۶/۱۵ — چرا مانده به‌جای کل مبلغ: قبلاً بند ۲ **بدون شرط** روی کل
// `total` اجرا می‌شد چون در لحظهٔ تأیید هیچ پرداختی ممکن نبود ثبت شده باشد. حالا که
// پرداخت روی پیش‌نویس هم مجاز است، فاکتوری که همان روز کامل نقد شد و همان روز هم
// تأیید شد دیگر نباید یک `CREDIT_OPEN` و `CREDIT_CLOSE` هم‌تاریخ بسازد — آن جفت هیچ
// وزن زمانی‌ای تولید نمی‌کرد ولی دفتر سرمایه را برای ممیزی شلوغ می‌کرد (سند بند ۲-۱،
// محرک این تصمیم: دو فاکتور نقدی سازمان آوین که با هم ۱۳ حرکت هم‌روز ساختند).
// `openCreditForInvoice` (lib/capital/credit-moves.ts) خودش این حساب را انجام می‌دهد —
// این‌جا فقط پرداخت‌های از قبل ثبت‌شدهٔ همین فاکتور را می‌خوانیم و پاس می‌دهیم.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { applyStockMove } from '@/lib/inventory/apply-stock-move'
import { NoActivePartnersError, openCreditForInvoice } from '@/lib/capital/credit-moves'
import { assertPeriodOpen, ClosedPeriodError, closedPeriodMessage } from '@/lib/periods/closed-period-guard'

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
      // ق۷ پک: دورهٔ بسته‌ای که `invoiceDate` داخلش می‌افتد این تأیید را رد می‌کند —
      // پیش از هر نوشتن، همان‌طور که closed-period-guard.ts می‌خواهد.
      await assertPeriodOpen(tx, organizationId, invoice.invoiceDate)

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
        //
        // ⚠️ بخش د (بازطراحی ۱۴۰۵/۰۶/۱۹): `currentUnitCost` هم همین‌جا نوشته می‌شود.
        // قبلاً فقط `import/pdf/[id]/confirm` و `production-orders/[id]/confirm` این
        // ستون را می‌نوشتند و این مسیر ننوشته بود — `resolveCostBasis` با `??` به
        // `purchasePrice` برمی‌گشت پس چیزی نمی‌شکست، ولی دو منبع حقیقت نیمه‌پر می‌ماند.
        // این‌جا خودِ فاکتور خرید دقیقاً `landedUnitCost` را هم به‌عنوان تمام‌شده می‌داند
        // (حمل و هزینهٔ جانبی هنوز سرشکن نشده، پس در همین لحظه هر دو عدد یکی‌اند).
        await tx.product.update({
          where: { id: item.productId },
          data: { purchasePrice: item.landedUnitCost, currentUnitCost: item.landedUnitCost },
        })
      }

      // پرداخت‌های ثبت‌شده روی همین پیش‌نویس، تازه‌خوانی‌شده داخل همین تراکنش: اگر یک
      // پرداخت هم‌زمان با این تأیید در حال ثبت باشد، قفل ردیف فاکتور (هر دو مسیر آن را
      // می‌گیرند) ترتیب را قطعی می‌کند — یا این تراکنش زودتر commit می‌شود و آن پرداخت
      // از مسیر «پس از تأیید» می‌رود، یا برعکس و این‌جا دیده می‌شود.
      const prePayments = await tx.paymentOut.findMany({
        where: { purchaseInvoiceId: invoice.id },
        orderBy: [{ paidAt: 'asc' }, { id: 'asc' }],
        select: { id: true, amount: true, paidAt: true, paidByStakeholderId: true },
      })

      await openCreditForInvoice(tx, {
        organizationId,
        purchaseInvoiceId: invoice.id,
        total: invoice.total,
        invoiceDate: invoice.invoiceDate,
        createdById: user.id,
        featureCapital: organization.featureCapital,
        prePayments,
      })
    })
  } catch (err) {
    if (err instanceof ClosedPeriodError) {
      return jsonError(closedPeriodMessage(err.jalaliYear, err.quarter, 'سند'), 409)
    }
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
