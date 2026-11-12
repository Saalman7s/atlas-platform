// Source: apps/etebar/app/api/supplier-import/route.ts:1-35 — importAndValidateExcelData +
// ColumnMapping from @atlas/excel-import; dates via jalaliToIso/toGregorian from @atlas/persian-date
// (barname does not have the etebar-local date helper); one transaction per row; no @/lib/api-helpers.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { currentUser } from '@atlas/auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { getCarrierId, scoped } from '@/lib/server/tenant'
import { logActivity } from '@/lib/server/activity-log'
import { claimClientUuid, nextWaybillNumber } from '@/lib/server/numbering'
import { getJalaliYear, getJalaliMonth, jalaliToIso, toGregorian } from '@atlas/persian-date'
import { importAndValidateExcelData, type ColumnMapping, normalizePersianText } from '@atlas/excel-import'
import { FEATURES } from '@/config/features'
import type { Role, FreightMode } from '@prisma/barname-client'
import { randomUUID } from 'crypto'

function roleOf(user: { role: unknown }): Role {
  return user.role as unknown as Role
}

/** flag off → 404 (بند ۲-۱): a disabled feature must not confirm it exists */
function featureGuard() {
  if (!FEATURES.excelImport) {
    return NextResponse.json({ error: 'یافت نشد' }, { status: 404 })
  }
  return null
}

function monthKeyOf(date: Date): string {
  const year = getJalaliYear(date)
  const month = getJalaliMonth(date)
  return `${year}-${String(month).padStart(2, '0')}`
}

/** نرمال‌سازی اعداد فارسی/عربی و جداکننده‌های هزارگانی پیش از Number() */
const numberFromCell = (val: unknown): number | typeof val => {
  if (val == null || val === '') return undefined
  const str = normalizePersianText(String(val)).replace(/,/g, '').replace(/\s/g, '')
  const n = Number(str)
  return Number.isNaN(n) ? val : n
}

const FREIGHT_MODE_MAP: Record<string, FreightMode> = {
  'پیش‌پرداخت': 'PREPAID',
  'پیش پرداخت': 'PREPAID',
  'prepaid': 'PREPAID',
  'PREPAID': 'PREPAID',
  'پس‌کرایه': 'COLLECT',
  'پس کرایه': 'COLLECT',
  'collect': 'COLLECT',
  'COLLECT': 'COLLECT',
  'نقدی': 'COLLECT',
}

function parseFreightMode(val: unknown): FreightMode | undefined {
  if (val == null) return undefined
  const normalized = normalizePersianText(String(val).trim())
  return FREIGHT_MODE_MAP[normalized] ?? FREIGHT_MODE_MAP[String(val).trim()]
}

/** تبدیل تاریخ شمسی به Date میلادی (jalaliToIso نرمال‌سازی فرمت، toGregorian تبدیل واقعی) */
function parseJalaliDate(raw: unknown): Date | undefined {
  if (raw == null || raw === '') return undefined
  try {
    const str = normalizePersianText(String(raw).trim())
    // پشتیبانی از فرمت‌های: 1403/06/15 ، 1403-06-15 ، ۱۴۰۳/۰۶/۱۵
    const normalized = str.replace(/\//g, '-')
    const iso = jalaliToIso(normalized)
    const parts = iso.split('-').map(Number)
    if (parts.length < 3 || parts.some((p) => isNaN(p))) return undefined
    const [jYear, jMonth, jDay] = parts
    const { year, month, day } = toGregorian(jYear, jMonth, jDay)
    return new Date(Date.UTC(year, month - 1, day))
  } catch {
    return undefined
  }
}

const rowSchema = z.object({
  referenceNumber: z.preprocess(
    (val) => (val != null ? normalizePersianText(String(val).trim()) : ''),
    z.string().min(1, 'شماره‌ی مرجع الزامی است'),
  ),
  destCity: z.preprocess(
    (val) => (val != null ? normalizePersianText(String(val).trim()) : ''),
    z.string().min(1, 'شهر مقصد الزامی است'),
  ),
  senderName: z.preprocess(
    (val) => (val != null ? normalizePersianText(String(val).trim()) : ''),
    z.string().min(1, 'نام فرستنده الزامی است'),
  ),
  senderPhone: z.preprocess(
    (val) => (val != null ? String(val).trim() : ''),
    z.string().default(''),
  ),
  receiverName: z.preprocess(
    (val) => (val != null ? normalizePersianText(String(val).trim()) : ''),
    z.string().min(1, 'نام گیرنده الزامی است'),
  ),
  receiverPhone: z.preprocess(
    (val) => (val != null ? normalizePersianText(String(val).trim()) : ''),
    z.string().min(1, 'تلفن گیرنده الزامی است'),
  ),
  cargoDescription: z.preprocess(
    (val) => (val != null ? normalizePersianText(String(val).trim()) : ''),
    z.string().min(1, 'شرح بار الزامی است'),
  ),
  pieces: z.preprocess(numberFromCell, z.number().int('تعداد باید عدد صحیح باشد').min(1, 'تعداد حداقل ۱ است')),
  amount: z.preprocess(numberFromCell, z.number().int('مبلغ باید عدد صحیح باشد').min(0, 'مبلغ نمی‌تواند منفی باشد')),
  freightMode: z.preprocess(
    parseFreightMode,
    z.enum(['PREPAID', 'COLLECT'], { error: 'نوع کرایه نامعتبر است (PREPAID یا COLLECT)' }),
  ),
  issuedAt: z.preprocess(
    parseJalaliDate,
    z.date({ error: 'تاریخ نامعتبر است' }),
  ),
})

type ValidRow = z.infer<typeof rowSchema>

/** HEAD برای بررسی فعال بودن امکان از کلاینت */
export async function HEAD(_req: NextRequest) {
  if (!FEATURES.excelImport) {
    return NextResponse.json({ error: 'یافت نشد' }, { status: 404 })
  }
  return new NextResponse(null, { status: 200 })
}

export async function POST(req: NextRequest) {
  const guard = featureGuard()
  if (guard) return guard

  const user = await currentUser(authOptions)
  if (!user) return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 401 })
  if (roleOf(user) !== 'SYSTEM_ADMIN') return NextResponse.json({ error: 'دسترسی محدود است' }, { status: 403 })

  const carrierId = getCarrierId({ carrierId: user.organizationId })

  const formData = await req.formData().catch(() => null)
  if (!formData) return NextResponse.json({ error: 'بدنه‌ی درخواست نامعتبر است' }, { status: 400 })

  const file = formData.get('file') as File | null
  const mappingsStr = formData.get('mappings') as string | null
  const startRowStr = formData.get('startRow') as string | null
  const originBranchId = formData.get('originBranchId') as string | null
  const sheetName = formData.get('sheetName') as string | null
  const sheetIndexStr = formData.get('sheetIndex') as string | null

  if (!file) return NextResponse.json({ error: 'فایل یافت نشد' }, { status: 400 })
  if (!mappingsStr || !startRowStr) return NextResponse.json({ error: 'پارامترهای ورود ناقص است' }, { status: 400 })
  if (!originBranchId) return NextResponse.json({ error: 'شعبه‌ی مبدأ مشخص نشده' }, { status: 400 })

  const originBranch = await db.branch.findFirst({
    where: scoped(carrierId, { id: originBranchId }),
    select: { id: true, numberPrefix: true },
  })
  if (!originBranch) return NextResponse.json({ error: 'شعبه‌ی مبدأ یافت نشد' }, { status: 404 })

  let rawMappings: Record<number, string>
  try {
    rawMappings = JSON.parse(mappingsStr)
  } catch {
    return NextResponse.json({ error: 'نگاشت ستون‌ها نامعتبر است' }, { status: 400 })
  }

  const startRow = parseInt(startRowStr, 10) || 1
  const sheetIndex = sheetIndexStr != null ? parseInt(sheetIndexStr, 10) : undefined

  // تبدیل نگاشت UI ({columnIndex: dbField}) به فرمت ImportConfig
  const mappings: ColumnMapping[] = Object.entries(rawMappings)
    .filter(([, dbField]) => dbField && dbField !== '__SKIP__')
    .map(([colIdx, dbField]) => ({ excelColumnIndex: parseInt(colIdx, 10), dbField }))

  let importResult: Awaited<ReturnType<typeof importAndValidateExcelData>>
  try {
    importResult = await importAndValidateExcelData(file, { mappings, startRow, sheetName: sheetName ?? undefined, sheetIndex }, rowSchema)
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'خطا در خواندن فایل' }, { status: 400 })
  }

  // کش شهرها برای این درخواست — جلوگیری از N+1 query
  const cityCache = new Map<string, { id: string; branches: { id: string; numberPrefix: string }[] }>()

  async function getDestBranchByCity(cityName: string) {
    const cached = cityCache.get(cityName)
    if (cached) return cached.branches[0] ?? null

    const city = await db.city.findFirst({
      where: scoped(carrierId, { name: cityName }),
      select: {
        id: true,
        branches: { select: { id: true, numberPrefix: true }, take: 1 },
      },
    })
    if (city) cityCache.set(cityName, city)
    return city?.branches[0] ?? null
  }

  // هر ردیف در تراکنش مستقل — یک ردیف بد ۴۹۹ ردیف خوب را رول‌بک نمی‌کند
  const perRowErrors: Array<{ row: number; message: string }> = [...importResult.errors]
  let successCount = 0

  for (let i = 0; i < importResult.data.length; i++) {
    const row = importResult.data[i] as ValidRow
    const rowNumber = importResult.rows[i]

    try {
      const destBranch = await getDestBranchByCity(row.destCity)
      if (!destBranch) {
        perRowErrors.push({ row: rowNumber, message: `شهر مقصد «${row.destCity}» در سامانه یافت نشد` })
        continue
      }

      await db.$transaction(async (tx) => {
        const clientUuid = randomUUID()
        // claimClientUuid برای ایمنی صف آفلاین — برای UUID تازه همیشه null برمی‌گردد
        const existing = await claimClientUuid(tx, clientUuid)
        if (existing) return // نباید اتفاق بیفتد، اما محکم‌کاری

        const number = await nextWaybillNumber(tx, originBranch)
        const issuedAt = row.issuedAt as Date

        await tx.waybill.create({
          data: {
            carrierId,
            number,
            clientUuid,
            originBranchId: originBranch.id,
            destBranchId: destBranch.id,
            senderName: row.senderName,
            senderPhone: row.senderPhone || '',
            receiverName: row.receiverName,
            receiverPhone: row.receiverPhone,
            cargoDescription: row.cargoDescription,
            pieces: row.pieces,
            amount: row.amount,
            freightMode: row.freightMode as FreightMode,
            issuedByUserId: user.id,
            issuedAt,
            monthKey: monthKeyOf(issuedAt),
          },
        })
      })
      successCount++
    } catch (err: any) {
      perRowErrors.push({
        row: rowNumber,
        message: err.message || 'خطا در ثبت بارنامه',
      })
    }
  }

  // One summary activity-log row for the whole import — written outside per-row transactions
  // so a single bad row cannot suppress the audit trail for the N that succeeded.
  if (successCount > 0) {
    const userEmail = user.phone ?? user.email ?? ''
    await db.$transaction((tx) =>
      logActivity(tx, {
        userId: user.id,
        userEmail,
        action: 'WAYBILL_IMPORTED',
        entity: 'Waybill',
        description: `ورود ${successCount} بارنامه از فایل ${file.name}`,
        carrierId,
      }),
    )
  }

  return NextResponse.json({
    data: {
      rowCount: importResult.data.length + importResult.failureCount,
      successCount,
      failureCount: importResult.failureCount + (importResult.data.length - successCount),
      errors: perRowErrors,
    },
  })
}
