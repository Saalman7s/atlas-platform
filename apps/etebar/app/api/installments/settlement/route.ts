import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { getCurrentMonthPayment } from '@/lib/utils/purchase-calc'
import { employmentTypeLabels } from '@/lib/constants/personnel'
import * as XLSX from 'xlsx'
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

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
  invoiceDate: Date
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
    employmentType: string | null
  }
  supplier: {
    id: string
    name: string
    code: string | null
  } | null
}

function aggregateByPersonnel(items: InstallmentItem[], targetYear?: number, targetMonth?: number) {
  const map = new Map<string, {
    personnelCode: string
    nationalCode: string
    fullName: string
    pxdCode: string
    employmentType: string | null
    installmentCount: number
    currentMonthPayment: number
    installmentValue: number
    remainingAmount: number
    descriptions: string[]
  }>()

  const persianToEnglish = (str: string) => {
    const persianDigits = '۰۱۲۳۴۵۶۷۸۹'
    return str.replace(/[۰-۹]/g, d => persianDigits.indexOf(d).toString())
  }

  for (const item of items) {
    const key = item.personnel.personnelCode ?? item.personnel.id
    if (!map.has(key)) {
      map.set(key, {
        personnelCode: item.personnel.personnelCode ?? '',
        nationalCode: item.personnel.nationalCode ?? '',
        fullName: `${item.personnel.firstName} ${item.personnel.lastName}`,
        pxdCode: item.personnel.pxdCode ?? '',
        employmentType: item.personnel.employmentType,
        installmentCount: 0,
        currentMonthPayment: 0,
        installmentValue: 0,
        remainingAmount: 0,
        descriptions: [],
      })
    }
    const row = map.get(key)!
    row.installmentCount += 1
    
    // تشخیص اینکه این قسط در چه ماهی از دوره خودش است
    let monthNumber = 1
    
    if (targetYear && targetMonth) {
      // استخراج سال و ماه شمسی فاکتور
      const invoiceParts = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
        year: 'numeric',
        month: 'numeric',
      }).formatToParts(item.invoiceDate)
      
      const invoiceYear = parseInt(persianToEnglish(invoiceParts.find(p => p.type === 'year')?.value || '0'))
      const invoiceMonth = parseInt(persianToEnglish(invoiceParts.find(p => p.type === 'month')?.value || '0'))
      
      // محاسبه ماه این قسط نسبت به ماه هدف
      const invoiceMonthNumber = (invoiceYear - 1400) * 12 + invoiceMonth
      const targetMonthNumber = (targetYear - 1400) * 12 + targetMonth
      monthNumber = targetMonthNumber - invoiceMonthNumber + 1
    }
    
    // ماه اول: مبلغ این ماه شامل monthAmount می‌شود
    // ماه‌های بعد: فقط installmentValue
    if (monthNumber === 1) {
      row.currentMonthPayment += Number(item.monthAmount)
    }
    
    row.installmentValue += Number(item.installmentValue)
    row.remainingAmount += Number(item.remainingAmount)
    
    // اضافه کردن توضیحات به ازای هر خرید
    const monthLabel = monthNumber === 1 ? '' : ` (قسط ماه ${monthNumber})`
    if (item.supplier?.name) {
      row.descriptions.push(`خرید از "${item.supplier.name}"${monthLabel}`)
    }
  }

  return Array.from(map.values())
}

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)

  const period = req.nextUrl.searchParams.get('period')
  const download = req.nextUrl.searchParams.get('download') === 'true'
  const raw = req.nextUrl.searchParams.get('raw') === 'true' // هر installment جداگانه

  // همه اقساط فعال
  const items = await db.installment.findMany({
    where: {
      ...(organizationId ? { organizationId } : {}),
      status: { notIn: ['CANCELLED'] },
      remainingAmount: { gt: 0 },
    },
    include: {
      personnel: { select: { id: true, firstName: true, lastName: true, personnelCode: true, nationalCode: true, pxdCode: true, employmentType: true } },
      supplier: { select: { id: true, name: true, code: true } },
    },
    orderBy: { personnel: { personnelCode: 'asc' } },
  })

  // فیلتر و محاسبه بر اساس ماه شمسی
  // منطق: هر قسط در تمام ماه‌هایی که هنوز فعال است نمایش داده می‌شود
  // ماه اول: مبلغ این ماه + مبلغ جاری
  // ماه‌های بعد: فقط مبلغ جاری
  let filteredItems = items
  
  if (period) {
    const [yearStr, monthStr] = period.split('-')
    const targetYear = parseInt(yearStr, 10)
    const targetMonth = parseInt(monthStr, 10)
    
    if (!isNaN(targetYear) && !isNaN(targetMonth)) {
      const persianToEnglish = (str: string) => {
        const persianDigits = '۰۱۲۳۴۵۶۷۸۹'
        return str.replace(/[۰-۹]/g, d => persianDigits.indexOf(d).toString())
      }
      
      filteredItems = items.filter(item => {
        // استخراج سال و ماه شمسی فاکتور
        const invoiceParts = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
          year: 'numeric',
          month: 'numeric',
        }).formatToParts(item.invoiceDate)
        
        const invoiceYear = parseInt(persianToEnglish(invoiceParts.find(p => p.type === 'year')?.value || '0'))
        const invoiceMonth = parseInt(persianToEnglish(invoiceParts.find(p => p.type === 'month')?.value || '0'))
        
        // محاسبه ماه شروع و پایان قسط
        const startMonthNumber = (invoiceYear - 1400) * 12 + invoiceMonth
        const endMonthNumber = startMonthNumber + item.installmentCount - 1
        
        // ماه هدف
        const targetMonthNumber = (targetYear - 1400) * 12 + targetMonth
        
        // قسط در این ماه فعال است اگر بین ماه شروع و پایان باشد
        return targetMonthNumber >= startMonthNumber && targetMonthNumber <= endMonthNumber
      })
    }
  }

  // لاگ برای دیباگ
  console.log('[Settlement API] Total items:', items.length)
  console.log('[Settlement API] Period:', period)
  console.log('[Settlement API] Filtered items:', filteredItems.length)

  if (raw) {
    const rows = filteredItems.map((item) => {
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
  const [yearStr, monthStr] = (period || '').split('-')
  const targetYear = period ? parseInt(yearStr, 10) : undefined
  const targetMonth = period ? parseInt(monthStr, 10) : undefined
  
  const aggregated = aggregateByPersonnel(filteredItems, targetYear, targetMonth)

  // مالی فقط یک عدد نیاز دارد: کل مبلغ قابل پرداخت این ماه (شامل هم مبلغ اضافی ماه اول و هم قسط جاری) —
  // مالی نباید خودش این دو رقم را جمع بزند، پس در همان اکسل جمع می‌شوند.
  const rows = aggregated.map((agg, i) => ({
    'ردیف': i + 1,
    'نام و نام خانوادگی': agg.fullName,
    'شماره پرسنلی': agg.personnelCode ? String(agg.personnelCode) : '—',
    'PXD': agg.pxdCode ? String(agg.pxdCode) : '',
    'نوع استخدام': agg.employmentType ? (employmentTypeLabels[agg.employmentType] ?? agg.employmentType) : '',
    'تعداد اقساط': agg.installmentCount,
    'مبلغ قابل‌پرداخت این ماه': agg.currentMonthPayment + agg.installmentValue,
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
      { wch: 14 },  // نوع استخدام
      { wch: 12 },  // تعداد اقساط
      { wch: 20 },  // مبلغ قابل‌پرداخت این ماه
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
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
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
