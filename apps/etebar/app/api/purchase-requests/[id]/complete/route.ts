import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { ensureInstallmentSchemaCompat } from '@/lib/db-installment-compat'
import { checkPurchaseInstallmentCredit } from '@/lib/utils/credit-calc'
import { checkBillingPeriodForInvoice, markPeriodNeedsResync } from '@/lib/utils/billing-period-server'
import { getCurrentBillingPeriod } from '@/lib/utils/billing-period'
import { z } from 'zod'

const SUPPLIER_ROLES = ['SUPPLIER']
const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

const completeSchema = z.object({
  invoiceNumber: z.string().min(1, 'شماره فاکتور الزامی است'),
  invoiceDate: z.string().min(1, 'تاریخ فاکتور الزامی است'),
  invoiceFileUrl: z.string().min(1, 'آدرس فایل فاکتور الزامی است').refine((val) => val.startsWith('/api/files/') || val.startsWith('http'), { message: 'آدرس فایل فاکتور نامعتبر است' }),
})

/**
 * POST /api/purchase-requests/:id/complete
 * بارگزاری فاکتور و تکمیل خرید اعتباری
 * ایجاد قسط و کسر از اعتبار ماهیانه
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()

  const canComplete = SUPPLIER_ROLES.includes(user.role) || FULL_ACCESS_ROLES.includes(user.role)
  if (!canComplete) return jsonError('دسترسی غیرمجاز', 403)

  const { id } = await params

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنه درخواست نامعتبر است', 400)
  }

  const parsed = completeSchema.safeParse(body)
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)
  }

  const item = await db.purchaseRequest.findUnique({
    where: { id },
    include: {
      personnel: true,
      supplier: true,
      organization: true,
    },
  })

  if (!item) return jsonError('درخواست یافت نشد', 404)
  if (item.status !== 'CONFIRMED') {
    return jsonError('فقط درخواست‌های تأییدشده قابل تکمیل هستند', 400)
  }

  const { invoiceNumber, invoiceDate, invoiceFileUrl } = parsed.data

  // بررسی وجود فیلدهای ضروری
  if (!item.totalAmount || !item.installmentCount || item.installmentValue == null) {
    return jsonError('اطلاعات شرایط خرید ناقص است', 400)
  }

  // ── بررسی دوره‌ی مالی (۱۰م تا ۱۰م) ──────────────────────────
  const isFullAccess = FULL_ACCESS_ROLES.includes(user.role)
  const invoiceDateObj = new Date(invoiceDate)
  const { period, closure } = await checkBillingPeriodForInvoice(item.organizationId, invoiceDateObj)
  const currentPeriod = getCurrentBillingPeriod()
  let lateEntry = false

  if (closure) {
    if (!isFullAccess) {
      return jsonError(
        `این دوره‌ی مالی (${period.label}) قبلاً به مالی ارسال شده و برای فروشگاه‌ها بسته است — برای ثبت با تاریخ‌های این بازه با مدیریت تماس بگیرید`,
        400,
      )
    }
    // مدیر می‌تواند ثبت کند، ولی این دوره باید دوباره به مالی اعلام بشه
    lateEntry = true
    await markPeriodNeedsResync(item.organizationId, period.key)
  } else if (!isFullAccess && invoiceDateObj < currentPeriod.start) {
    // برای غیرمدیران: امکان ثبت فاکتور با تاریخ قبل از دوره‌ی جاری وجود ندارد (حتی اگر رسماً بسته نشده باشد)
    return jsonError(`تاریخ فاکتور باید در بازه‌ی دوره‌ی جاری (${currentPeriod.label}) باشد`, 400)
  }

  // کنترل اصلی اعتبار: قبل از ثبت قسط در حساب پرسنل
  const creditCheck = await checkPurchaseInstallmentCredit(
    item.personnelId,
    Number(item.installmentValue),
    Number(item.monthAmount ?? 0),
  )
  if (!creditCheck.ok) {
    return jsonError(creditCheck.message, 400)
  }

  // ایجاد قسط
  const remainingAmount = Number(item.totalAmount) - Number(item.downPayment || 0) + Number(item.serviceFee || 0)

  await ensureInstallmentSchemaCompat()

  const installment = await db.installment.create({
    data: {
      organizationId: item.organizationId,
      personnelId: item.personnelId,
      supplierId: item.supplierId,
      purchaseRequestId: item.id,
      invoiceNumber,
      invoiceDate: new Date(invoiceDate),
      totalAmount: item.totalAmount,
      downPayment: item.downPayment || 0,
      remainingAmount,
      installmentCount: item.installmentCount,
      installmentValue: item.installmentValue,
      monthAmount: item.monthAmount || 0,
      serviceFee: item.serviceFee || 0,
      currentMonth: 1,
      description: item.requestNote || 'خرید اعتباری',
      status: 'ACTIVE',
      createdById: user.id,
      lateEntry,
    },
  })

  // به‌روزرسانی درخواست خرید
  const updated = await db.purchaseRequest.update({
    where: { id },
    data: {
      status: 'COMPLETED',
      invoiceNumber,
      invoiceDate: new Date(invoiceDate),
      invoiceFileUrl,
      completedAt: new Date(),
      completedById: user.id,
    },
  })

  return NextResponse.json({
    success: true,
    data: {
      purchaseRequest: updated,
      installment,
    },
  })
}
