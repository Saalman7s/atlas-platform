// Source: apps/bazaar/app/api/invoices/route.ts (صفحه‌بندی + جست‌وجوی سرور)
//       + apps/bazaar/app/api/categories/route.ts (الگوی مرز تنانت و پیام خطای فارسی)
//
// دو حالت روی یک مسیر (ت۱۲ بند «مهم» ۵ کارت ۵):
//  - `view=table` → صفحه‌بندی/جست‌وجوی سرور (نمای جدولی — دادهٔ کامل هزاران ردیف نمی‌فرستد)
//  - پیش‌فرض («tree») → کل درخت سازمان بدون صفحه‌بندی، چون نمای درختی برای باز نگه‌داشتن
//    مسیر والدهای نتیجهٔ جست‌وجو به کل درخت نیاز دارد؛ حجم آن (حداکثر چند صد ردیف، ت۱۲)
//    برخلاف نمای جدولی مشکلی نیست.
import { NextRequest, NextResponse } from 'next/server'
import { toLatinDigits } from '@atlas/persian-text'
import { db } from '@/lib/db'
import { resolveAccountCode } from '../../(protected)/accounting/chart-of-accounts/lib/account-guards'
import { levelWidthsForVariant } from '../../(protected)/accounting/chart-of-accounts/lib/level-widths'
import { accountApiSchema } from '../../(protected)/accounting/chart-of-accounts/lib/validation'
import { getOrgFilter, jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'

const ACCOUNT_INCLUDE = {
  subsidiaryBindings: { include: { subsidiaryType: true } },
} as const

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  // دادهٔ مالی — عیناً همان گیت apps/bazaar/app/(protected)/purchases، اپراتور صندوق نبیند
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await getOrgFilter(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const sp = req.nextUrl.searchParams
  const view = sp.get('view') === 'table' ? 'table' : 'tree'

  if (view === 'tree') {
    const [items, org] = await Promise.all([
      db.account.findMany({
        where: { organizationId },
        orderBy: { code: 'asc' },
        include: ACCOUNT_INCLUDE,
      }),
      db.organization.findUnique({ where: { id: organizationId }, select: { chartVariant: true } }),
    ])
    // chartVariant این‌جا هم برمی‌گردد چون فرم (سهم مشترک نمای درختی/جدولی) برای استنتاج
    // سطح از کد به عرض همین سازمان نیاز دارد (ت۱۲) — یک مسیر جدا فقط برای این یک مقدار
    // اضافه نمی‌شود، چون این کوئری همین‌طوری برای هر دو نما اجرا می‌شود.
    return NextResponse.json({ success: true, data: { items, chartVariant: org?.chartVariant ?? null } })
  }

  const page = Math.max(1, parseInt(sp.get('page') ?? '1'))
  const limit = Math.min(100, Math.max(1, parseInt(sp.get('limit') ?? '20')))
  const rawQ = (sp.get('q') ?? '').trim()

  const where = rawQ
    ? {
        organizationId,
        OR: [
          { name: { contains: rawQ, mode: 'insensitive' as const } },
          // کد همیشه لاتین در دیتابیس است (ت۴) — جست‌وجو با ارقام فارسی هم باید کار کند
          { code: { contains: toLatinDigits(rawQ) } },
        ],
      }
    : { organizationId }

  const [items, total] = await Promise.all([
    db.account.findMany({
      where,
      orderBy: { code: 'asc' },
      skip: (page - 1) * limit,
      take: limit,
      include: ACCOUNT_INCLUDE,
    }),
    db.account.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      items,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    },
  })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = accountApiSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  const org = await db.organization.findUnique({ where: { id: organizationId }, select: { chartVariant: true } })
  const levelWidths = levelWidthsForVariant(org?.chartVariant)

  const resolved = resolveAccountCode(data.code, levelWidths)
  if (!resolved.ok) return jsonError(resolved.error, 422)
  const { code, level, expectedParentCode } = resolved

  const existingCode = await db.account.findFirst({ where: { organizationId, code } })
  if (existingCode) return jsonError(`حساب با کد «${code}» قبلاً برای این سازمان ثبت شده است`, 409)

  let parentId: string | null = null
  if (expectedParentCode === null) {
    if (data.parentId) return jsonError('حساب سطح گروه نمی‌تواند والد داشته باشد', 422)
  } else {
    if (!data.parentId) return jsonError(`این کد باید زیرمجموعهٔ حسابی با کد «${expectedParentCode}» باشد`, 422)
    const parent = await db.account.findFirst({ where: { id: data.parentId, organizationId } })
    if (!parent) return jsonError('حساب والد یافت نشد', 422)
    if (parent.code !== expectedParentCode) {
      return jsonError(`کد «${code}» باید زیرمجموعهٔ حساب با کد «${expectedParentCode}» باشد، نه «${parent.code}»`, 422)
    }
    parentId = parent.id
  }

  // ابعاد تفصیلی فقط برای معین معنا دارد (ت۶) — برای سطح‌های دیگر بی‌صدا نادیده گرفته می‌شود
  const bindings = level === 'MOIN' ? (data.bindings ?? []) : []
  if (bindings.length > 0) {
    const validTypeIds = await db.subsidiaryType.findMany({
      where: { organizationId, id: { in: bindings.map((b) => b.subsidiaryTypeId) } },
      select: { id: true },
    })
    if (validTypeIds.length !== new Set(bindings.map((b) => b.subsidiaryTypeId)).size) {
      return jsonError('یکی از ابعاد تفصیلی انتخاب‌شده یافت نشد', 422)
    }
  }

  try {
    const account = await db.$transaction(async (tx) => {
      const created = await tx.account.create({
        data: {
          organizationId,
          code,
          name: data.name,
          level,
          nature: data.nature,
          parentId,
          description: data.description ?? null,
          // systemKey فقط مولد کدینگ پیش‌فرض پر می‌کند (ت۸) — ساخت دستی هرگز آن را ست نمی‌کند
          systemKey: null,
        },
      })
      if (bindings.length > 0) {
        await tx.accountSubsidiaryBinding.createMany({
          data: bindings.map((b) => ({
            accountId: created.id,
            subsidiaryTypeId: b.subsidiaryTypeId,
            isRequired: b.isRequired,
          })),
        })
      }
      return tx.account.findUniqueOrThrow({ where: { id: created.id }, include: ACCOUNT_INCLUDE })
    })
    return NextResponse.json({ success: true, data: account }, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError(`حساب با کد «${code}» قبلاً برای این سازمان ثبت شده است`, 409)
    }
    throw error
  }
}
