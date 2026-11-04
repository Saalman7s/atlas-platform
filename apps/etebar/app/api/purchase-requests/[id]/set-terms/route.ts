import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { purchaseRequestSetTermsSchema } from '@/lib/validations/introduction-request'
import { jsonError, requireSession } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { calculatePurchaseTerms } from '@/lib/utils/purchase-calc'
import { checkPurchaseInstallmentCredit } from '@/lib/utils/credit-calc'
import { getServiceFeeRate } from '@/lib/settings/get-settings'

const SUPPLIER_ROLES = ['SUPPLIER']
const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()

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

  // دریافت نرخ کارمزد از تنظیمات سامانه
  const serviceFeeRate = await getServiceFeeRate()
  const terms = calculatePurchaseTerms({
    totalAmount: Number(totalAmount),
    downPayment: Number(downPayment),
    installmentCount,
    serviceFeeRate
  })

  // بررسی اولیه اعتبار (کنترل نهایی در مرحله بارگزاری فاکتور / complete)
  const creditCheck = await checkPurchaseInstallmentCredit(
    item.personnelId,
    terms.installmentValue,
    terms.monthAmount,
  )
  if (!creditCheck.ok) {
    return jsonError(creditCheck.message, 400)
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
