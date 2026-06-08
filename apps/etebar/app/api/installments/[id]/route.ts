import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'
import { getCurrentMonthPayment, canPayInstallmentMonth } from '@/lib/utils/purchase-calc'
import { Prisma, InstallmentStatus } from '@prisma/etebar-client'

const paymentSchema = z.object({
  paidAmount: z.number().min(0).optional(),
})

const statusSchema = z.object({
  status: z.enum(['PAID', 'PARTIAL', 'OVERDUE', 'CANCELLED']),
})

interface PaymentHistoryEntry {
  month: number
  expectedAmount: number
  paidAmount: number
  difference: number
  date: string
}

function serialize(item: any) {
  return {
    ...item,
    totalAmount: toDecimalString(item.totalAmount),
    downPayment: toDecimalString(item.downPayment),
    remainingAmount: toDecimalString(item.remainingAmount),
    installmentValue: toDecimalString(item.installmentValue),
    monthAmount: toDecimalString(item.monthAmount),
    serviceFee: toDecimalString(item.serviceFee),
    carryOverAmount: toDecimalString(item.carryOverAmount),
    paidAmount: toDecimalString(item.paidAmount),
  }
}

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const item = await db.installment.findFirst({
    where: { id, ...(organizationId ? { organizationId } : {}) },
    include: {
      personnel: { select: { id: true, firstName: true, lastName: true, personnelCode: true, pxdCode: true } },
      supplier: { select: { id: true, name: true, code: true } },
    },
  })
  if (!item) return jsonError('قسط یافت نشد', 404)
  return NextResponse.json({ success: true, data: serialize(item) })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireSession()
    if (!user) return jsonError('دسترسی غیرمجاز', 401)
    const organizationId = getOrgFilter(user)
    const { id } = await params

    const body = await req.json()
    
    // بررسی نوع درخواست: پرداخت یا تغییر وضعیت
    const isPayment = 'paidAmount' in body
    const parsed = isPayment 
      ? paymentSchema.safeParse(body)
      : statusSchema.safeParse(body)
    
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

    const item = await db.installment.findFirst({ where: { id, ...(organizationId ? { organizationId } : {}) } })
    if (!item) return jsonError('قسط یافت نشد', 404)

    // اگر درخواست تغییر وضعیت است
    if (!isPayment) {
      const updated = await db.installment.update({
        where: { id },
        data: { status: (parsed.data as z.infer<typeof statusSchema>).status },
      })
      return NextResponse.json({ success: true, data: serialize(updated) })
    }

    // بررسی اینکه آیا ماه پرداخت رسیده است یا نه
    if (!canPayInstallmentMonth(item.invoiceDate, item.currentMonth)) {
      return jsonError('هنوز زمان پرداخت این قسط نرسیده است', 400)
    }

    // بررسی اینکه آیا قسط قبلاً تکمیل شده
    if (item.currentMonth > item.installmentCount) {
      return jsonError('این قسط قبلاً تکمیل شده است', 400)
    }
    
    if (item.status === 'PAID') {
      return jsonError('این قسط قبلاً پرداخت شده است', 400)
    }

    // پردازش پرداخت
    const paidAmount = (parsed.data as z.infer<typeof paymentSchema>).paidAmount!
    
    // تبدیل Decimal به Number
    const installmentValue = Number(item.installmentValue)
    const monthAmount = Number(item.monthAmount)
    const carryOverAmount = Number(item.carryOverAmount)
    
    // محاسبه مبلغ مورد انتظار این ماه
    const expectedAmount = getCurrentMonthPayment(installmentValue, monthAmount, item.currentMonth) + carryOverAmount
    
    const difference = expectedAmount - paidAmount
    
    // تاریخچه پرداخت
    let history: PaymentHistoryEntry[] = []
    
    if (item.paymentHistory && typeof item.paymentHistory === 'object') {
      history = Array.isArray(item.paymentHistory)
        ? (item.paymentHistory as unknown as PaymentHistoryEntry[])
        : []
    }
    
    history.push({
      month: item.currentMonth,
      expectedAmount,
      paidAmount,
      difference,
      date: new Date().toISOString(),
    })
    
    let newCarryOver = 0
    let newStatus: InstallmentStatus = item.status
    const newCurrentMonth = item.currentMonth + 1
    
    if (paidAmount < expectedAmount) {
      // پرداخت کمتر (underpayment)
      newCarryOver = difference // مثبت
      newStatus = 'PARTIAL'
    } else if (paidAmount > expectedAmount) {
      // پرداخت بیشتر (overpayment)
      const overpayment = paidAmount - expectedAmount
      const remainingMonths = item.installmentCount - item.currentMonth
      
      if (remainingMonths > 0) {
        // تقسیم اضافه پرداخت بر ماه‌های باقیمانده (رُند به 1M)
        const perMonthReduction = Math.floor(overpayment / remainingMonths / 1000000) * 1000000
        const totalReduction = perMonthReduction * remainingMonths
        const remainder = overpayment - totalReduction
        
        // carryOver منفی می‌شود (کسر از ماه‌های بعدی)
        newCarryOver = -(perMonthReduction + remainder)
      } else {
        // آخرین قسط بود
        newCarryOver = 0
      }
      
      newStatus = 'ACTIVE'
    } else {
      // پرداخت دقیق
      newCarryOver = 0
      newStatus = 'ACTIVE'
    }
    
    // اگر تمام اقساط پرداخت شد
    if (newCurrentMonth > item.installmentCount) {
      newStatus = 'PAID'
    }
    
    const updated = await db.installment.update({
      where: { id },
      data: {
        currentMonth: newCurrentMonth,
        carryOverAmount: newCarryOver,
        paymentHistory: history as unknown as Prisma.InputJsonValue,
        paidAmount: Number(item.paidAmount) + paidAmount,
        paidDate: newStatus === 'PAID' ? new Date() : undefined,
        status: newStatus,
      },
    })

    // ثبت سود فقط در ماه اول
    if (item.currentMonth === 1) {
      // 1. ثبت serviceFee
      await db.revenue.create({
        data: {
          organizationId: item.organizationId,
          installmentId: item.id,
          source: 'SERVICE_FEE',
          amount: item.serviceFee,
          description: `کارمزد تعاونی - فاکتور ${item.invoiceNumber}`,
        },
      })

      // 2. محاسبه و ثبت کارمزد فروشگاه
      const supplier = await db.supplier.findUnique({
        where: { id: item.supplierId },
        select: { name: true, commissionRate: true },
      })
      
      if (supplier && Number(supplier.commissionRate) > 0) {
        const supplierCommission = Math.floor(
          Number(item.totalAmount) * (Number(supplier.commissionRate) / 100)
        )
        
        await db.revenue.create({
          data: {
            organizationId: item.organizationId,
            installmentId: item.id,
            source: 'SUPPLIER_COMMISSION',
            amount: supplierCommission,
            description: `کارمزد فروشگاه ${supplier.name} - فاکتور ${item.invoiceNumber}`,
          },
        })
      }
    }

    return NextResponse.json({ success: true, data: serialize(updated) })
  } catch (error) {
    console.error('Payment error:', error)
    return jsonError(error instanceof Error ? error.message : 'خطا در ثبت پرداخت', 500)
  }
}
