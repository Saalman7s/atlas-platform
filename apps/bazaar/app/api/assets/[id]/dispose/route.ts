// فاز ۲۱ کارت ۰۷ (سند fixed-assets.md §۳-۴ · §۶، ق۳ · ق۵ پک): واگذاری/کنارگذاری دارایی ثابت.
//
// الگو: «محاسبه در تابع خالص، نوشتن در تراکنش، ۴۰۹ روی دورهٔ بسته» از
// `app/api/assets/depreciation/route.ts` (کارت ۰۵) — با یک فرق عمدی که خودِ کارت
// خواسته: محاسبهٔ خالص این‌جا در `computeDisposal` (`lib/assets/dispose-asset.ts`)
// است، ولی جمع‌زدنِ `Σ DepreciationEntry.amount` و کل orchestration مستقیم همین
// فایل است — نه یک تابعِ جدا با امضای `(tx, input) => result` مثل `runDepreciation`،
// چون این‌جا فقط یک دارایی است، نه یک دسته‌ی batch که ارزش یک فایل جدا را داشته باشد.
//
// 🔴 نامتقارنیِ بند ۶ — تصمیم صریح سعید (س۲ بخش ۸): `result < 0` یک سند هزینهٔ سیستمی
// می‌سازد (استهلاکِ باقی‌ماندهٔ تسریع‌شده)، `result > 0` هیچ سندی نمی‌سازد و هرگز به
// گزارش فروش یا سود دورهٔ محاسبه‌شده اضافه نمی‌شود — کارت‌های ۱۱/۱۳ آن را جدا نمایش
// می‌دهند. این فایل این نامتقارنی را «درست» نمی‌کند.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getJalaliMonth, getJalaliYear } from '@atlas/persian-date'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { startOfTehranDay } from '@/lib/reports/date-range'
import { assertPeriodOpen, ClosedPeriodError, closedPeriodMessage } from '@/lib/periods/closed-period-guard'
import { computeDisposal } from '@/lib/assets/dispose-asset'
import { ensureDepreciationExpenseCategory } from '@/lib/assets/system-expense-category'

/** فقط برای پیامِ «استهلاک فلان ماه را اول اجرا کنید» — عیناً ترتیب تقویم جلالی. */
const JALALI_MONTH_NAMES = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
] as const

const disposeSchema = z.object({
  disposedAt: z.string().min(1, 'تاریخ واگذاری الزامی است'),
  kind: z.enum(['SALE', 'SCRAP', 'LOSS']),
  proceeds: z.number().int('عایدی باید عدد صحیح باشد').min(0, 'عایدی نمی‌تواند منفی باشد').default(0),
  note: z.string().trim().nullable().optional(),
})

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id: assetId } = await params

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = disposeSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  // کارت: «SCRAP/LOSS باید proceeds === 0 باشد» — پیش از هر کار دیتابیسی، پیام روشن
  // به‌جای پرتاب از عمق `computeDisposal`.
  if ((data.kind === 'SCRAP' || data.kind === 'LOSS') && data.proceeds !== 0) {
    return jsonError('عایدیِ کنارگذاری/ضایعات باید صفر باشد — برای عایدیِ غیرصفر نوع «فروش» را انتخاب کنید', 422)
  }

  // ق۳ پک: همان ساعتِ تقویمی که بقیهٔ اسنادِ تاریخ‌دار استفاده می‌کنند — هرگز
  // toISOString خام (AGENTS.md: تلهٔ افست +۰۳:۳۰ تهران).
  const disposedAt = startOfTehranDay(new Date(data.disposedAt))
  if (Number.isNaN(disposedAt.getTime())) return jsonError('تاریخ واگذاری نامعتبر است', 422)

  const asset = await db.fixedAsset.findFirst({
    where: { id: assetId, organizationId },
    select: { id: true, name: true, cost: true, priorAccumulatedDepreciation: true },
  })
  if (!asset) return jsonError('دارایی یافت نشد', 404)

  const disposalJalaliYear = getJalaliYear(disposedAt)
  const disposalJalaliMonth = getJalaliMonth(disposedAt)

  try {
    const disposal = await db.$transaction(async (tx) => {
      // پیش از هر نوشتن.
      await assertPeriodOpen(tx, organizationId, disposedAt)

      // بند ۳-۴ + بند ۵-۱ قاعدهٔ قطع ۲: ماه واگذاری باید استهلاک کامل گرفته باشد،
      // وگرنه `bookValueAtDisposal` زیر بالاتر از واقعیتِ دفتر دارایی می‌نشیند — کارت
      // این فایل صریحاً رد را می‌خواهد، نه تخمین با فرمول (کارت ۰۲ را دوباره صدا نمی‌زنیم).
      const disposalMonthEntry = await tx.depreciationEntry.findFirst({
        where: {
          assetId: asset.id,
          run: { organizationId, jalaliYear: disposalJalaliYear, jalaliMonth: disposalJalaliMonth },
        },
        select: { id: true },
      })
      if (!disposalMonthEntry) throw new Error('DISPOSAL_MONTH_NOT_RUN')

      const { _sum } = await tx.depreciationEntry.aggregate({
        where: { assetId: asset.id },
        _sum: { amount: true },
      })

      const computed = computeDisposal({
        cost: asset.cost,
        priorAccumulatedDepreciation: asset.priorAccumulatedDepreciation,
        postedDepreciationTotal: _sum.amount ?? 0,
        proceeds: data.proceeds,
        kind: data.kind,
      })

      // بند ۶: فقط `result < 0`. ترتیبِ نوشتن عیناً `runDepreciation` (کارت ۰۵) — سند
      // هزینه پیش از واگذاری ساخته می‌شود (چون `assetDisposalId` هنوز وجود ندارد)،
      // بعد واگذاری با `expenseDocId` همان سند، بعد نشانِ دوطرفه روی خودِ سند.
      let expenseDocId: string | null = null
      if (computed.lossExpenseAmount !== null) {
        const category = await ensureDepreciationExpenseCategory(tx, organizationId)
        const expenseDoc = await tx.expenseDoc.create({
          data: {
            organizationId,
            expenseCategoryId: category.id,
            title: `زیان واگذاری دارایی «${asset.name}»`,
            amount: computed.lossExpenseAmount,
            occurredAt: disposedAt,
            createdById: user.id,
          },
          select: { id: true },
        })
        expenseDocId = expenseDoc.id
      }

      const created = await tx.assetDisposal.create({
        data: {
          organizationId,
          assetId: asset.id,
          disposedAt,
          kind: data.kind,
          proceeds: data.proceeds,
          bookValueAtDisposal: computed.bookValueAtDisposal,
          result: computed.result,
          expenseDocId,
          note: data.note?.trim() || null,
          createdById: user.id,
        },
      })

      if (expenseDocId) {
        await tx.expenseDoc.update({ where: { id: expenseDocId }, data: { assetDisposalId: created.id } })
      }

      // کارت: «FixedAsset.status = 'DISPOSED' در همان تراکنش». این تنها مسیری است که
      // این ستون را می‌نویسد (کامنت app/api/assets/[id]/route.ts، کارت ۰۶).
      await tx.fixedAsset.update({ where: { id: asset.id }, data: { status: 'DISPOSED' } })

      return created
    })

    const full = await db.assetDisposal.findUnique({
      where: { id: disposal.id },
      include: {
        asset: { select: { id: true, name: true, status: true } },
        expenseDoc: { select: { id: true, title: true, amount: true, occurredAt: true } },
      },
    })

    return NextResponse.json({ success: true, data: full }, { status: 201 })
  } catch (error: any) {
    if (error instanceof ClosedPeriodError) {
      return jsonError(closedPeriodMessage(error.jalaliYear, error.quarter, 'واگذاری دارایی'), 409)
    }
    if (error.message === 'DISPOSAL_MONTH_NOT_RUN') {
      const monthName = JALALI_MONTH_NAMES[disposalJalaliMonth - 1]
      return jsonError(
        `استهلاکِ ${monthName} ${disposalJalaliYear.toLocaleString('fa-IR')} برای این دارایی هنوز اجرا نشده — پیش از واگذاری، استهلاک همان ماه را اجرا کنید`,
        422,
      )
    }
    // دادهٔ ناسازگار که `computeDisposal` به‌جای یک «سود» بی‌معنا رد کرده — نه خطای
    // کاربر، ولی باید از جسون خام Next عبور نکند تا در لاگ/پاسخ قابل‌فهم بماند.
    if (error instanceof Error && error.message.startsWith('dispose-asset:')) {
      return jsonError(error.message, 500)
    }
    // @@unique([assetId]) — یک دارایی یک بار واگذار می‌شود. کارت این فایل: «do not
    // pre-check» — findFirst-سپس-insert خودش race است؛ فقط P2002 را به ۴۰۹ نگاشت می‌کنیم.
    if (error.code === 'P2002') {
      return jsonError('این دارایی قبلاً واگذار شده است', 409)
    }
    throw error
  }
}
