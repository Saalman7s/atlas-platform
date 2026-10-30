import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { getCurrentMonthPayment, canPayInstallmentMonth } from '@/lib/utils/purchase-calc'
import { Prisma, InstallmentStatus } from '@prisma/etebar-client'
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

const paymentSchema = z.object({
  paidAmount: z.number().min(0).optional(),
  paymentDate: z.string().optional(), // تاریخ واقعی پرداخت (ISO) — پیش‌فرض: امروز
  payAll: z.boolean().optional(), // پرداخت یکجای کل مانده‌ی اقساط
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
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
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
    if (await isCreditLocked(user)) return creditModuleDisabledResponse()
    if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
    const organizationId = getOrgFilter(user)
    const { id } = await params

    const body = await req.json()
    
    // بررسی نوع درخواست: پرداخت یا تغییر وضعیت
    const isPayment = 'paidAmount' in body || 'payAll' in body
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

    // بررسی اینکه آیا قسط قبلاً تکمیل شده
    if (item.currentMonth > item.installmentCount) {
      return jsonError('این قسط قبلاً تکمیل شده است', 400)
    }

    if (item.status === 'PAID') {
      return jsonError('این قسط قبلاً پرداخت شده است', 400)
    }

    const { paidAmount: paidAmountInput, paymentDate, payAll } = parsed.data as z.infer<typeof paymentSchema>
    const effectivePaymentDate = paymentDate ? new Date(paymentDate) : new Date()

    // پرداخت یکجا فرآیند «تسویه‌ی زودهنگام» است — برخلاف پرداخت تک‌ماهه، منتظر رسیدن نوبت هر ماه نمی‌ماند
    if (!payAll && !canPayInstallmentMonth(item.invoiceDate, item.currentMonth)) {
      return jsonError('هنوز زمان پرداخت این قسط نرسیده است', 400)
    }

    // تبدیل Decimal به Number
    const installmentValue = Number(item.installmentValue)
    const monthAmount = Number(item.monthAmount)

    // تاریخچه پرداخت
    let history: PaymentHistoryEntry[] = []
    if (item.paymentHistory && typeof item.paymentHistory === 'object') {
      history = Array.isArray(item.paymentHistory)
        ? (item.paymentHistory as unknown as PaymentHistoryEntry[])
        : []
    }

    let newCarryOver = 0
    let newStatus: InstallmentStatus
    let newCurrentMonth: number
    let totalPaidThisRequest = 0

    if (payAll) {
      // پرداخت کامل مانده‌ی اقساط: هر ماه با مبلغ دقیق مورد انتظارش تسویه می‌شود
      let carryOverCursor = Number(item.carryOverAmount)
      let monthCursor = item.currentMonth
      while (monthCursor <= item.installmentCount) {
        const expectedAmount = getCurrentMonthPayment(installmentValue, monthAmount, monthCursor) + carryOverCursor
        history.push({
          month: monthCursor,
          expectedAmount,
          paidAmount: expectedAmount,
          difference: 0,
          date: effectivePaymentDate.toISOString(),
        })
        totalPaidThisRequest += expectedAmount
        carryOverCursor = 0
        monthCursor += 1
      }
      newCarryOver = 0
      newCurrentMonth = monthCursor
      newStatus = 'PAID'
    } else {
      const paidAmount = paidAmountInput!
      const carryOverAmount = Number(item.carryOverAmount)

      // محاسبه مبلغ مورد انتظار این ماه
      const expectedAmount = getCurrentMonthPayment(installmentValue, monthAmount, item.currentMonth) + carryOverAmount
      const difference = expectedAmount - paidAmount

      history.push({
        month: item.currentMonth,
        expectedAmount,
        paidAmount,
        difference,
        date: effectivePaymentDate.toISOString(),
      })
      totalPaidThisRequest = paidAmount
      newCurrentMonth = item.currentMonth + 1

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
    }

    const updated = await db.installment.update({
      where: { id },
      data: {
        currentMonth: newCurrentMonth,
        carryOverAmount: newCarryOver,
        paymentHistory: history as unknown as Prisma.InputJsonValue,
        paidAmount: Number(item.paidAmount) + totalPaidThisRequest,
        paidDate: newStatus === 'PAID' ? effectivePaymentDate : undefined,
        status: newStatus,
      },
    })

    // ثبت سود فقط در ماه اول (چه پرداخت تک‌ماهه چه یکجا، وضعیت شروع را قبل از پرداخت چک می‌کنیم)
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
