import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { purchaseRequestSetTermsSchema } from '@/lib/validations/introduction-request'
import { jsonError, requireSession } from '@/lib/api-helpers'
import { calculatePurchaseTerms } from '@/lib/utils/purchase-calc'
import { getAvailableCredit } from '@/lib/utils/credit-calc'
import { getServiceFeeRate } from '@/lib/settings/get-settings'

const SUPPLIER_ROLES = ['SUPPLIER']
const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const canSetTerms = SUPPLIER_ROLES.includes(user.role) || FULL_ACCESS_ROLES.includes(user.role)
  if (!canSetTerms) return jsonError('دسترسی غیرمجاز', 403)

  const { id } = await params
  let body: unknown
  try { body = await req.json() } catch { return jsonError('بدنه درخواست نامعتبر است', 400) }

  const parsed = purchaseRequestSetTermsSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const item = await db.purchaseRequest.findUnique({ where: { id } })
  if (!item) return jsonError('درخواست یافت نشد', 404)
  if (item.status !== 'PENDING') return jsonError('فقط درخواست‌های در انتظار قابل ویرایش هستند', 400)

  const { totalAmount, downPayment, installmentCount } = parsed.data

  // دریافت نرخ کارمزد از تنظیمات سیستم
  const serviceFeeRate = await getServiceFeeRate()
  const terms = calculatePurchaseTerms({
    totalAmount: Number(totalAmount),
    downPayment: Number(downPayment),
    installmentCount,
    serviceFeeRate
  })

  // بررسی اعتبار باقیمانده پرسنل
  const availableCredit = await getAvailableCredit(item.personnelId)
  if (terms.installmentValue > availableCredit) {
    return jsonError(
      `اعتبار باقیمانده پرسنل (${availableCredit.toLocaleString()} تومان) کافی نیست. قسط ماهیانه: ${terms.installmentValue.toLocaleString()} تومان`,
      400
    )
  }

  const updated = await db.purchaseRequest.update({
    where: { id },
    data: {
      totalAmount,
      downPayment,
      installmentCount,
      installmentValue: terms.installmentValue,
      monthAmount: terms.monthAmount,
      serviceFee: terms.serviceFee,
      status: 'TERMS_SET',
      termsSetAt: new Date(),
      termsSetById: user.id,
    },
  })

  return NextResponse.json({ success: true, data: updated })
}
