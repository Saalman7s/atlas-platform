import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession } from '@/lib/api-helpers'
import * as XLSX from 'xlsx'
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

/**
 * API تسویه فروشگاه‌ها - محاسبه مبلغ پرداختی به هر فروشگاه در ماه مشخص
 * منطق: مبلغی که از پرسنل دریافت می‌کنیم (از طریق کسر حقوق) را به فروشگاه پرداخت می‌کنیم
 * کارمزد فروشگاه فقط در ماه اول از مبلغ پرداختی کسر می‌شود
 */

interface InstallmentItem {
  id: string
  invoiceDate: Date
  totalAmount: any
  downPayment: any
  serviceFee: any
  installmentValue: any
  monthAmount: any
  installmentCount: number
  supplierId: string
  supplier: {
    id: string
    name: string
    code: string | null
    commissionRate: any
  }
}

function aggregateBySupplier(items: InstallmentItem[], targetYear?: number, targetMonth?: number) {
  const persianToEnglish = (str: string) => {
    const persianDigits = '۰۱۲۳۴۵۶۷۸۹'
    return str.replace(/[۰-۹]/g, d => persianDigits.indexOf(d).toString())
  }

  const map = new Map<string, {
    supplierId: string
    supplierName: string
    supplierCode: string
    commissionRate: number
    totalAmount: number
    totalCommission: number
    itemCount: number
    descriptions: string[]
  }>()

  for (const item of items) {
    const key = item.supplierId
    if (!map.has(key)) {
      const rate = Number(item.supplier.commissionRate || 0)
      map.set(key, {
        supplierId: item.supplierId,
        supplierName: item.supplier.name,
        supplierCode: item.supplier.code || '',
        commissionRate: rate,
        totalAmount: 0,
        totalCommission: 0,
        itemCount: 0,
        descriptions: [],
      })
    }
    const row = map.get(key)!
    row.itemCount += 1
    
    // تشخیص اینکه این قسط در چه ماهی از دوره خودش است
    let monthNumber = 1
    
    if (targetYear && targetMonth) {
      const invoiceParts = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
        year: 'numeric',
        month: 'numeric',
      }).formatToParts(item.invoiceDate)
      
      const invoiceYear = parseInt(persianToEnglish(invoiceParts.find(p => p.type === 'year')?.value || '0'))
      const invoiceMonth = parseInt(persianToEnglish(invoiceParts.find(p => p.type === 'month')?.value || '0'))
      
      const invoiceMonthNumber = (invoiceYear - 1400) * 12 + invoiceMonth
      const targetMonthNumber = (targetYear - 1400) * 12 + targetMonth
      monthNumber = targetMonthNumber - invoiceMonthNumber + 1
    }
    
    // محاسبه مبلغ این ماه (مشابه منطق کسر از حقوق)
    // ماه اول: installmentValue + monthAmount - serviceFee - کارمزد فروشگاه
    // ماه‌های بعد: فقط installmentValue
    const installmentValue = Number(item.installmentValue)
    const monthAmount = Number(item.monthAmount)
    const serviceFee = Number(item.serviceFee)
    
    if (monthNumber === 1) {
      // محاسبه کارمزد فروشگاه بر اساس totalAmount
      const commissionRate = row.commissionRate / 100 // تبدیل درصد به اعشار
      const supplierCommission = Math.floor(Number(item.totalAmount) * commissionRate)
      
      // مبلغ ماه اول بعد از کسر serviceFee (کارمزد ما) و کارمزد فروشگاه
      // از پرسنل می‌گیریم: installmentValue + monthAmount (شامل serviceFee)
      // به فروشگاه می‌دهیم: installmentValue + monthAmount - serviceFee - supplierCommission
      const firstMonthPayment = installmentValue + monthAmount - serviceFee - supplierCommission
      row.totalAmount += firstMonthPayment
      row.totalCommission += supplierCommission
      
      const monthLabel = ` (ماه اول - کارمزد فروشگاه: ${supplierCommission.toLocaleString('fa-IR')} - کارمزد تعاونی: ${serviceFee.toLocaleString('fa-IR')})`
      row.descriptions.push(`فاکتور ${item.id.substring(0, 8)}${monthLabel}`)
    } else {
      // ماه‌های بعد: serviceFee در ماه اول کسر شده، پس باید installmentValue کامل پرداخت شود
      row.totalAmount += installmentValue
      row.descriptions.push(`فاکتور ${item.id.substring(0, 8)} (قسط ماه ${monthNumber})`)
    }
  }

  return Array.from(map.values())
}

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)

  const period = req.nextUrl.searchParams.get('period')
  const download = req.nextUrl.searchParams.get('download') === 'true'

  // همه اقساط فعال
  const items = await db.installment.findMany({
    where: {
      ...(organizationId ? { organizationId } : {}),
      status: { notIn: ['CANCELLED'] },
      remainingAmount: { gt: 0 }
    },
    include: {
      supplier: { select: { id: true, name: true, code: true, commissionRate: true } },
    },
    orderBy: { supplier: { code: 'asc' } },
  })

  // فیلتر بر اساس ماه شمسی (مشابه personnel settlement)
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
        const invoiceParts = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
          year: 'numeric',
          month: 'numeric',
        }).formatToParts(item.invoiceDate)
        
        const invoiceYear = parseInt(persianToEnglish(invoiceParts.find(p => p.type === 'year')?.value || '0'))
        const invoiceMonth = parseInt(persianToEnglish(invoiceParts.find(p => p.type === 'month')?.value || '0'))
        
        const startMonthNumber = (invoiceYear - 1400) * 12 + invoiceMonth
        const endMonthNumber = startMonthNumber + item.installmentCount - 1
        const targetMonthNumber = (targetYear - 1400) * 12 + targetMonth
        
        return targetMonthNumber >= startMonthNumber && targetMonthNumber <= endMonthNumber
      })
    }
  }

  const [yearStr, monthStr] = (period || '').split('-')
  const targetYear = period ? parseInt(yearStr, 10) : undefined
  const targetMonth = period ? parseInt(monthStr, 10) : undefined
  
  const aggregated = aggregateBySupplier(filteredItems, targetYear, targetMonth)

  console.log('[Supplier Settlement API] Total items:', items.length)
  console.log('[Supplier Settlement API] Period:', period)
  console.log('[Supplier Settlement API] Filtered items:', filteredItems.length)
  console.log('[Supplier Settlement API] Aggregated suppliers:', aggregated.length)

  if (download) {
    const rows = aggregated.map((item, index) => ({
      'ردیف': index + 1,
      'نام فروشگاه': item.supplierName,
      'کد فروشگاه': item.supplierCode,
      'درصد کارمزد': `${item.commissionRate}%`,
      'تعداد اقساط': item.itemCount,
      'کارمزد فروشگاه': item.totalCommission.toLocaleString('fa-IR'),
      'مبلغ خالص قابل پرداخت': item.totalAmount.toLocaleString('fa-IR'),
      'توضیحات': item.descriptions.join('؛ '),
    }))

    const worksheet = XLSX.utils.json_to_sheet(rows)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'تسویه فروشگاه‌ها')

    worksheet['!cols'] = [
      { wch: 8 },   // ردیف
      { wch: 30 },  // نام فروشگاه
      { wch: 15 },  // کد فروشگاه
      { wch: 15 },  // درصد کارمزد
      { wch: 15 },  // تعداد اقساط
      { wch: 20 },  // کارمزد فروشگاه
      { wch: 20 },  // مبلغ خالص قابل پرداخت
      { wch: 50 },  // توضیحات
    ]

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })
    const filename = `supplier-settlement-${period || 'all'}.xlsx`

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    })
  }

  return NextResponse.json({ success: true, data: aggregated })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

  const body = await req.json()
  const { period } = body

  if (!period) {
    return jsonError('period الزامی است', 400)
  }

  // دریافت داده‌های تجمیع شده برای این ماه
  const [yearStr, monthStr] = period.split('-')
  const targetYear = parseInt(yearStr, 10)
  const targetMonth = parseInt(monthStr, 10)
  
  const items = await db.installment.findMany({
    where: {
      organizationId,
      status: { notIn: ['CANCELLED'] },
      remainingAmount: { gt: 0 },
    },
    include: {
      supplier: { select: { id: true, name: true, code: true, commissionRate: true } },
    },
  })
  
  // فیلتر بر اساس ماه
  const persianToEnglish = (str: string) => {
    const persianDigits = '۰۱۲۳۴۵۶۷۸۹'
    return str.replace(/[۰-۹]/g, d => persianDigits.indexOf(d).toString())
  }
  
  const filteredItems = items.filter(item => {
    const invoiceParts = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      year: 'numeric',
      month: 'numeric',
    }).formatToParts(item.invoiceDate)
    
    const invoiceYear = parseInt(persianToEnglish(invoiceParts.find(p => p.type === 'year')?.value || '0'))
    const invoiceMonth = parseInt(persianToEnglish(invoiceParts.find(p => p.type === 'month')?.value || '0'))
    
    const startMonthNumber = (invoiceYear - 1400) * 12 + invoiceMonth
    const endMonthNumber = startMonthNumber + item.installmentCount - 1
    const targetMonthNumber = (targetYear - 1400) * 12 + targetMonth
    
    return targetMonthNumber >= startMonthNumber && targetMonthNumber <= endMonthNumber
  })
  
  const aggregated = aggregateBySupplier(filteredItems, targetYear, targetMonth)
  
  // ذخیره یک رکورد برای هر فروشگاه
  const records = await Promise.all(
    aggregated.map(item =>
      db.supplierSettlement.upsert({
        where: {
          organizationId_supplierId_period: {
            organizationId,
            supplierId: item.supplierId,
            period,
          },
        },
        update: {
          totalAmount: item.totalAmount,
          itemCount: item.itemCount,
        },
        create: {
          organizationId,
          supplierId: item.supplierId,
          period,
          totalAmount: item.totalAmount,
          itemCount: item.itemCount,
        },
      })
    )
  )

  return NextResponse.json({ 
    success: true, 
    data: records,
    summary: {
      period,
      supplierCount: records.length,
      totalAmount: aggregated.reduce((sum, item) => sum + item.totalAmount, 0),
      totalCommission: aggregated.reduce((sum, item) => sum + item.totalCommission, 0),
    }
  }, { status: 201 })
}
