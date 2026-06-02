import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession } from '@/lib/api-helpers'
import { getCurrentMonthPayment } from '@/lib/utils/purchase-calc'
import * as XLSX from 'xlsx'

/**
 * API تسویه اقساط - تجمیع به ازای هر پرسنل برای ارسال به امور مالی
 *   مبلغ این ماه  = Σ (getCurrentMonthPayment - installmentValue) (مبلغ اضافی که باید کسر شود)
 *   مبلغ جاری    = Σ installmentValue  (اقساط چندماهه)
 *   مانده قابل کسر = Σ remainingAmount
 *   تعداد اقساط  = تعداد سطرهای فعال (هر installment یک قرارداد جداست)
 *   توضیحات = لیست خریدها به صورت جداگانه (خرید از "فروشگاه الف"، خرید از "فروشگاه ب")
 *   نکته: مالی مبلغ این ماه + مبلغ جاری را از حقوق کسر می‌کند
 */

interface InstallmentItem {
  id: string
  installmentValue: any
  monthAmount: any
  currentMonth: number
  remainingAmount: any
  personnel: {
    id: string
    firstName: string
    lastName: string
    personnelCode: string | null
    nationalCode: string | null
    pxdCode: string | null
  }
  supplier: {
    id: string
    name: string
    code: string | null
  } | null
}

function aggregateByPersonnel(items: InstallmentItem[]) {
  const map = new Map<string, {
    personnelCode: string
    nationalCode: string
    fullName: string
    pxdCode: string
    installmentCount: number
    currentMonthPayment: number
    installmentValue: number
    remainingAmount: number
    descriptions: string[]
  }>()

  for (const item of items) {
    const key = item.personnel.personnelCode ?? item.personnel.id
    if (!map.has(key)) {
      map.set(key, {
        personnelCode: item.personnel.personnelCode ?? '',
        nationalCode: item.personnel.nationalCode ?? '',
        fullName: `${item.personnel.firstName} ${item.personnel.lastName}`,
        pxdCode: item.personnel.pxdCode ?? '',
        installmentCount: 0,
        currentMonthPayment: 0,
        installmentValue: 0,
        remainingAmount: 0,
        descriptions: [],
      })
    }
    const row = map.get(key)!
    row.installmentCount += 1
    
    // محاسبه مبلغ این ماه: اختلاف بین پرداخت این ماه و قسط عادی
    const payment = getCurrentMonthPayment(
      Number(item.installmentValue),
      Number(item.monthAmount),
      item.currentMonth
    )
    row.currentMonthPayment += (payment - Number(item.installmentValue))
    row.installmentValue += Number(item.installmentValue)
    row.remainingAmount += Number(item.remainingAmount)
    
    // اضافه کردن توضیحات به ازای هر خرید
    if (item.supplier?.name) {
      row.descriptions.push(`خرید از "${item.supplier.name}"`)
    }
  }

  return Array.from(map.values())
}

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = getOrgFilter(user)

  const period = req.nextUrl.searchParams.get('period')
  const download = req.nextUrl.searchParams.get('download') === 'true'
  const raw = req.nextUrl.searchParams.get('raw') === 'true' // هر installment جداگانه

  // همه اقساط فعال (که هنوز کامل پرداخت نشده‌اند)
  const items = await db.installment.findMany({
    where: {
      ...(organizationId ? { organizationId } : {}),
      status: { notIn: ['CANCELLED'] },
      // فقط اقساطی که هنوز تمام نشده‌اند
      remainingAmount: { gt: 0 }
    },
    include: {
      personnel: { select: { id: true, firstName: true, lastName: true, personnelCode: true, nationalCode: true, pxdCode: true } },
      supplier: { select: { id: true, name: true, code: true } },
    },
    orderBy: { personnel: { personnelCode: 'asc' } },
  })

  if (raw) {
    // حالت raw: هر installment یک سطر (برای دیباگ)
    const rows = items.map((item) => {
      const currentMonthPayment = getCurrentMonthPayment(
        Number(item.installmentValue),
        Number(item.monthAmount),
        item.currentMonth
      )
      
      return {
        'کد پرسنلی': item.personnel.personnelCode,
        'نام و نام خانوادگی': `${item.personnel.firstName} ${item.personnel.lastName}`,
        'تأمین‌کننده': item.supplier.name,
        'شماره فاکتور': item.invoiceNumber,
        'مانده': Number(item.remainingAmount),
        'تعداد اقساط': item.installmentCount,
        'مبلغ این ماه': currentMonthPayment,
        'مبلغ جاری (قسط)': Number(item.installmentValue),
        'کد PXD': item.personnel.pxdCode ?? '',
      }
    })
    return NextResponse.json({ success: true, data: rows, total: rows.length })
  }

  // حالت پیش‌فرض: تجمیع به ازای هر پرسنل (فرمت ارسال به امور مالی)
  const aggregated = aggregateByPersonnel(items)

  const rows = aggregated.map((agg, i) => ({
    'ردیف': i + 1,
    'نام و نام خانوادگی': agg.fullName,
    'شماره پرسنلی': agg.personnelCode ? String(agg.personnelCode) : '—',
    'PXD': agg.pxdCode ? String(agg.pxdCode) : '',
    'تعداد اقساط': agg.installmentCount,
    'مبلغ این ماه': agg.currentMonthPayment,
    'مبلغ جاری': agg.installmentValue,
    'مانده قابل کسر': agg.remainingAmount,
    'توضیحات': agg.descriptions.join('، '),
  }))

  if (download) {
    const filename = `installments-settlement-${period ?? 'all'}.xlsx`
    
    const ws = XLSX.utils.json_to_sheet(rows)
    
    // تنظیمات ستون‌ها برای جلوگیری از مشکل apostrophe
    ws['!cols'] = [
      { wch: 8 },   // ردیف
      { wch: 25 },  // نام
      { wch: 15 },  // شماره پرسنلی
      { wch: 10 },  // PXD
      { wch: 12 },  // تعداد اقساط
      { wch: 15 },  // مبلغ این ماه
      { wch: 15 },  // مبلغ جاری
      { wch: 15 },  // مانده قابل کسر
      { wch: 50 },  // توضیحات
    ]
    
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'کسر از حقوق')
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
    
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    })
  }

  return NextResponse.json({ success: true, data: rows, total: rows.length })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)
  const body = await req.json()
  const period = body?.period
  if (!period) return jsonError('period الزامی است', 422)

  const start = new Date(`${period}-01`)
  const end = new Date(start.getFullYear(), start.getMonth() + 1, 1)

  const aggregate = await db.installment.aggregate({
    where: {
      ...(organizationId ? { organizationId } : {}),
      invoiceDate: { gte: start, lt: end },
      status: { notIn: ['CANCELLED'] },
    },
    _sum: { installmentValue: true, monthAmount: true, remainingAmount: true },
    _count: true,
  })

  const totalAmount = Number(aggregate._sum.installmentValue ?? 0) +
                     Number(aggregate._sum.monthAmount ?? 0)

  const fileName = `installments-settlement-${period}.xlsx`
  const record = await db.payrollExport.upsert({
    where: { organizationId_period: { organizationId, period } },
    update: {
      fileName,
      itemCount: aggregate._count,
      totalAmount,
      exportedAt: new Date(),
    },
    create: {
      organizationId,
      period,
      fileName,
      filePath: `/exports/${fileName}`,
      itemCount: aggregate._count,
      totalAmount,
    },
  })

  return NextResponse.json({ success: true, data: record }, { status: 201 })
}
