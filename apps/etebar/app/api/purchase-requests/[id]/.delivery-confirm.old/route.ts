import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '@/lib/api-helpers'

const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const { id } = await params
  const item = await db.purchaseRequest.findUnique({
    where: { id },
    include: { creditRequest: true },
  })
  if (!item) return jsonError('درخواست یافت نشد', 404)
  if (item.status !== 'DELIVERED') return jsonError('ابتدا باید فروشگاه تحویل کالا را ثبت کند', 400)

  // بررسی دسترسی: پرسنل صاحب درخواست یا ادمین
  const isFullAccess = FULL_ACCESS_ROLES.includes(user.role)
  if (!isFullAccess) {
    const personnel = await db.personnel.findFirst({
      where: {
        OR: [
          ...(user.phone ? [{ mobile: user.phone }] : []),
          ...(user.email ? [{ email: user.email }] : []),
        ],
        deletedAt: null,
      },
      select: { id: true },
    })
    if (!personnel || personnel.id !== item.personnelId) {
      return jsonError('شما مجاز به تایید این درخواست نیستید', 403)
    }
  }

  // پس از تایید تحویل: اقساط ماهانه از اعتبار کسر می‌شود
  const installmentValue = item.installmentValue ? Number(item.installmentValue.toString()) : 0
  const installmentCount = item.installmentCount ?? 0
  const totalAmountNum = item.totalAmount ? Number(item.totalAmount.toString()) : 0
  const downPaymentNum = item.downPayment ? Number(item.downPayment.toString()) : 0
  const remainingDebt = totalAmountNum - downPaymentNum

  await db.$transaction(async (tx) => {
    // تغییر وضعیت به DELIVERY_CONFIRMED
    await tx.purchaseRequest.update({
      where: { id },
      data: {
        status: 'DELIVERY_CONFIRMED',
        deliveryConfirmedAt: new Date(),
      },
    })

    // به‌روزرسانی بدهی جاری در CreditRequest
    if (remainingDebt > 0 && item.creditRequestId) {
      await tx.creditRequest.update({
        where: { id: item.creditRequestId },
        data: {
          currentDebt: { increment: remainingDebt },
          remainingInst: { increment: installmentCount },
        },
      })
    }

    // ثبت قسط اول در جدول Installment
    if (installmentValue > 0 && item.totalAmount && item.installmentCount) {
      const remainingAmountNum = remainingDebt
      await tx.installment.create({
        data: {
          organizationId: item.organizationId,
          personnelId: item.personnelId,
          supplierId: item.supplierId,
          invoiceNumber: `PR-${item.id.slice(0, 8).toUpperCase()}`,
          invoiceDate: new Date(),
          totalAmount: item.totalAmount,
          downPayment: item.downPayment ?? 0,
          remainingAmount: remainingAmountNum,
          installmentCount: item.installmentCount!,
          installmentValue: item.installmentValue!,
          currentMonth: 1,
          pxdCode: '',
          description: `درخواست خرید اعتباری #${item.id.slice(0, 8)}`,
          status: 'PENDING',
          createdById: user.id,
        },
      })
    }

    // تغییر وضعیت به COMPLETED
    await tx.purchaseRequest.update({
      where: { id },
      data: { status: 'COMPLETED' },
    })
  })

  return NextResponse.json({ success: true, message: 'تحویل کالا تایید شد و اقساط ثبت گردید' })
}
