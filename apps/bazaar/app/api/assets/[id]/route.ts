// فاز ۲۱ — خواندن، ویرایش و حذف کارت دارایی ثابت.
// کپی از: apps/bazaar/app/api/expenses/[id]/route.ts (شکل [id] route)
//
// PATCH:
//   • فیلدهای قابل ویرایش همیشه: name / code / note / assetGroupId / supplierId
//   • فیلدهای قفل‌شده اگر DepreciationEntry وجود داشته باشد:
//     cost · salvageValue · method · usefulLifeYears · annualRatePercent ·
//     depreciationStartJalaliYear · depreciationStartJalaliMonth
//     (اینها ورودی سندهای هزینهٔ بسته‌اند — تغییرشان netProfit دوره‌های بسته را تناقض می‌دهد)
//
// DELETE:
//   • اگر هر DepreciationEntry یا AssetDisposal موجود باشد رد می‌شود.
//
// 🔴 status = 'DISPOSED' هرگز این‌جا ست نمی‌شود — فقط route واگذاری (کارت ۰۷).
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'

const updateSchema = z.object({
  // فیلدهای همیشه قابل ویرایش
  name: z.string().trim().min(1, 'نام دارایی الزامی است').optional(),
  code: z.string().trim().nullable().optional(),
  note: z.string().trim().nullable().optional(),
  assetGroupId: z.string().trim().nullable().optional(),
  supplierId: z.string().trim().nullable().optional(),
  // فیلدهای قفل‌شده پس از اولین DepreciationEntry
  cost: z.number().int('بهای تمام‌شده باید عدد صحیح باشد').min(1, 'بهای تمام‌شده باید بزرگ‌تر از صفر باشد').optional(),
  salvageValue: z.number().int('ارزش اسقاط باید عدد صحیح باشد').min(0).optional(),
  method: z.enum(['STRAIGHT_LINE', 'DECLINING_BALANCE'] as const).optional(),
  usefulLifeYears: z.number().int('عمر مفید باید عدد صحیح باشد').min(1).nullable().optional(),
  annualRatePercent: z.number().int('نرخ سالانه باید عدد صحیح باشد').min(1).max(100).nullable().optional(),
  depreciationStartJalaliYear: z.number().int().min(1300).max(1500).optional(),
  depreciationStartJalaliMonth: z.number().int().min(1).max(12).optional(),
  /** استهلاک انباشتهٔ قبلی نیز قابل ویرایش قبل از اولین Entry */
  priorAccumulatedDepreciation: z.number().int().min(0).optional(),
})

/** فیلدهایی که پس از ثبت اولین DepreciationEntry قفل می‌شوند */
const LOCKED_AFTER_ENTRIES: ReadonlyArray<keyof z.infer<typeof updateSchema>> = [
  'cost',
  'salvageValue',
  'method',
  'usefulLifeYears',
  'annualRatePercent',
  'depreciationStartJalaliYear',
  'depreciationStartJalaliMonth',
  'priorAccumulatedDepreciation',
]

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const rawAsset = await db.fixedAsset.findFirst({
    where: { id, organizationId },
    include: {
      assetGroup: { select: { id: true, name: true, defaultMethod: true } },
      supplier: { select: { id: true, name: true } },
      depreciationEntries: {
        select: {
          id: true,
          runId: true,
          amount: true,
          openingBookValue: true,
          closingBookValue: true,
          run: { select: { jalaliYear: true, jalaliMonth: true } },
        },
        orderBy: [{ run: { jalaliYear: 'asc' } }, { run: { jalaliMonth: 'asc' } }],
      },
      disposal: {
        select: { id: true, kind: true, disposedAt: true, proceeds: true, bookValueAtDisposal: true, result: true, note: true },
      },
      paymentsOut: {
        include: { paidByStakeholder: { select: { id: true, name: true } } },
        orderBy: { paidAt: 'asc' },
      },
      createdBy: { select: { name: true } },
    },
  })
  if (!rawAsset) return jsonError('دارایی یافت نشد', 404)

  const { depreciationEntries, ...rest } = rawAsset
  const sumRunDepreciation = depreciationEntries.reduce((s, e) => s + e.amount, 0)
  const totalDepreciation = sumRunDepreciation + rest.priorAccumulatedDepreciation
  const bookValue = Math.max(0, rest.cost - totalDepreciation)

  return NextResponse.json({
    success: true,
    data: { ...rest, depreciationEntries, totalDepreciation, bookValue },
  })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.fixedAsset.findFirst({
    where: { id, organizationId },
    select: {
      id: true,
      cost: true,
      salvageValue: true,
      method: true,
      code: true,
      _count: { select: { depreciationEntries: true } },
    },
  })
  if (!existing) return jsonError('دارایی یافت نشد', 404)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = updateSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)

  // ── بررسی فیلدهای قفل‌شده ──────────────────────────────────────────────────
  const hasEntries = existing._count.depreciationEntries > 0
  if (hasEntries) {
    const attemptedLocked = LOCKED_AFTER_ENTRIES.filter((f) => parsed.data[f] !== undefined)
    if (attemptedLocked.length > 0) {
      return jsonError(
        'پس از اجرای اولین ماه استهلاک، تغییر بهای تمام‌شده، روش استهلاک، نرخ/عمر مفید و تاریخ شروع مجاز نیست — این مقادیر ورودی اسناد هزینهٔ بسته‌اند',
        409,
      )
    }
  }

  // ── اعتبارسنجی ترکیبی ────────────────────────────────────────────────────
  const newCost = parsed.data.cost ?? existing.cost
  const newSalvageValue = parsed.data.salvageValue ?? existing.salvageValue
  if (newSalvageValue > newCost) {
    return jsonError('ارزش اسقاط نمی‌تواند بیشتر از بهای تمام‌شده باشد', 422)
  }

  // ── چک یکتایی کد ────────────────────────────────────────────────────────
  if (parsed.data.code !== undefined) {
    const newCode = parsed.data.code?.trim() || null
    if (newCode && newCode !== existing.code) {
      const dup = await db.fixedAsset.findFirst({
        where: { organizationId, code: newCode, NOT: { id } },
        select: { id: true },
      })
      if (dup) return jsonError('دارایی‌ای با این کد از قبل هست', 409)
    }
  }

  // ── چک گروه ──────────────────────────────────────────────────────────────
  const assetGroupId = parsed.data.assetGroupId !== undefined
    ? (parsed.data.assetGroupId?.trim() || null)
    : undefined
  if (assetGroupId) {
    const grp = await db.assetGroup.findFirst({
      where: { id: assetGroupId, organizationId },
      select: { id: true },
    })
    if (!grp) return jsonError('گروه دارایی یافت نشد', 404)
  }

  // ── چک تأمین‌کننده ────────────────────────────────────────────────────────
  const supplierId = parsed.data.supplierId !== undefined
    ? (parsed.data.supplierId?.trim() || null)
    : undefined
  if (supplierId) {
    const sup = await db.supplier.findFirst({
      where: { id: supplierId, organizationId },
      select: { id: true },
    })
    if (!sup) return jsonError('تأمین‌کننده یافت نشد', 404)
  }

  const asset = await db.fixedAsset.update({
    where: { id },
    data: {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.code !== undefined ? { code: parsed.data.code?.trim() || null } : {}),
      ...(parsed.data.note !== undefined ? { note: parsed.data.note?.trim() || null } : {}),
      ...(assetGroupId !== undefined ? { assetGroupId } : {}),
      ...(supplierId !== undefined ? { supplierId } : {}),
      // فیلدهای قابل‌ویرایش (فقط وقتی هنوز Entry نداریم — چک بالا تضمین می‌کند)
      ...(parsed.data.cost !== undefined ? { cost: parsed.data.cost } : {}),
      ...(parsed.data.salvageValue !== undefined ? { salvageValue: parsed.data.salvageValue } : {}),
      ...(parsed.data.method !== undefined ? { method: parsed.data.method } : {}),
      ...(parsed.data.usefulLifeYears !== undefined ? { usefulLifeYears: parsed.data.usefulLifeYears } : {}),
      ...(parsed.data.annualRatePercent !== undefined ? { annualRatePercent: parsed.data.annualRatePercent } : {}),
      ...(parsed.data.depreciationStartJalaliYear !== undefined
        ? { depreciationStartJalaliYear: parsed.data.depreciationStartJalaliYear }
        : {}),
      ...(parsed.data.depreciationStartJalaliMonth !== undefined
        ? { depreciationStartJalaliMonth: parsed.data.depreciationStartJalaliMonth }
        : {}),
      ...(parsed.data.priorAccumulatedDepreciation !== undefined
        ? { priorAccumulatedDepreciation: parsed.data.priorAccumulatedDepreciation }
        : {}),
    },
  })

  return NextResponse.json({ success: true, data: asset })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.fixedAsset.findFirst({
    where: { id, organizationId },
    select: {
      id: true,
      _count: { select: { depreciationEntries: true } },
      disposal: { select: { id: true } },
    },
  })
  if (!existing) return jsonError('دارایی یافت نشد', 404)

  // 🔴 اگر DepreciationEntry دارد، حذف ممنوع
  if (existing._count.depreciationEntries > 0) {
    return jsonError(
      'این دارایی سابقهٔ استهلاک ثبت‌شده دارد — حذف مجاز نیست',
      409,
    )
  }

  // 🔴 اگر واگذار شده، حذف ممنوع
  if (existing.disposal) {
    return jsonError(
      'این دارایی واگذار شده است — حذف مجاز نیست',
      409,
    )
  }

  await db.fixedAsset.delete({ where: { id } })

  return NextResponse.json({ success: true })
}
