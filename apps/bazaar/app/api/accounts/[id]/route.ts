// Source: apps/bazaar/app/api/categories/[id]/route.ts (الگوی PATCH/DELETE با محدودهٔ organizationId)
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { resolveAccountCode } from '../../../(protected)/accounting/chart-of-accounts/lib/account-guards'
import { levelWidthsForVariant } from '../../../(protected)/accounting/chart-of-accounts/lib/level-widths'
import { accountApiSchema } from '../../../(protected)/accounting/chart-of-accounts/lib/validation'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'

const ACCOUNT_INCLUDE = {
  subsidiaryBindings: { include: { subsidiaryType: true } },
} as const

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.account.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('حساب یافت نشد', 404)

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

  const conflicting = await db.account.findFirst({ where: { organizationId, code, id: { not: id } } })
  if (conflicting) return jsonError(`حساب با کد «${code}» قبلاً برای این سازمان ثبت شده است`, 409)

  let parentId: string | null = null
  if (expectedParentCode === null) {
    if (data.parentId) return jsonError('حساب سطح گروه نمی‌تواند والد داشته باشد', 422)
  } else {
    if (!data.parentId) return jsonError(`این کد باید زیرمجموعهٔ حسابی با کد «${expectedParentCode}» باشد`, 422)
    if (data.parentId === id) return jsonError('یک حساب نمی‌تواند والد خودش باشد', 422)
    const parent = await db.account.findFirst({ where: { id: data.parentId, organizationId } })
    if (!parent) return jsonError('حساب والد یافت نشد', 422)
    if (parent.code !== expectedParentCode) {
      return jsonError(`کد «${code}» باید زیرمجموعهٔ حساب با کد «${expectedParentCode}» باشد، نه «${parent.code}»`, 422)
    }

    // جلوگیری از حلقه در درخت: والد جدید نباید یکی از فرزندان (در هر عمقی) خود این حساب باشد
    let cursor: string | null = parent.id
    while (cursor) {
      const node: { id: string; parentId: string | null } | null = await db.account.findFirst({
        where: { id: cursor, organizationId },
        select: { id: true, parentId: true },
      })
      if (!node) break
      if (node.id === id) {
        return jsonError('انتخاب این والد باعث ایجاد حلقه در درخت حساب‌ها می‌شود', 422)
      }
      cursor = node.parentId
    }
    parentId = parent.id
  }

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
      const updated = await tx.account.update({
        where: { id },
        data: {
          code,
          name: data.name,
          level,
          nature: data.nature,
          parentId,
          description: data.description ?? null,
          // ت۸: systemKey از بدنهٔ درخواست هرگز خوانده نمی‌شود — حسابدار نمی‌تواند از
          // این مسیر آن را عوض یا پاک کند، حتی اگر کلاینت آگاهانه بفرستد.
        },
      })
      // بندهای تفصیلی این حساب کامل جایگزین می‌شوند — ساده‌تر و کم‌خطاتر از diff جزئی،
      // و تعدادشان همیشه کم است (چند بُعد در هر معین)
      await tx.accountSubsidiaryBinding.deleteMany({ where: { accountId: id } })
      if (bindings.length > 0) {
        await tx.accountSubsidiaryBinding.createMany({
          data: bindings.map((b) => ({
            accountId: id,
            subsidiaryTypeId: b.subsidiaryTypeId,
            isRequired: b.isRequired,
          })),
        })
      }
      return tx.account.findUniqueOrThrow({ where: { id }, include: ACCOUNT_INCLUDE })
    })
    return NextResponse.json({ success: true, data: account })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError(`حساب با کد «${code}» قبلاً برای این سازمان ثبت شده است`, 409)
    }
    throw error
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.account.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('حساب یافت نشد', 404)

  // «غیرفعال‌سازی، نه حذف» برای حسابی که فرزند دارد (بند «مهم» ۵ کارت — بعداً سند
  // خورده هم به همین قاعده می‌پیوندد، ولی JournalLine در گام ۱ هنوز وجود ندارد).
  const childCount = await db.account.count({ where: { organizationId, parentId: id } })

  if (childCount > 0) {
    await db.account.update({ where: { id }, data: { isActive: false } })
    return NextResponse.json({
      success: true,
      data: { deactivated: true },
      message: `این حساب ${childCount} زیرحساب دارد و قابل حذف نیست — به‌جای حذف، غیرفعال شد.`,
    })
  }

  // افزودهٔ این کارگر (فراتر از متن کارت): حساب‌های systemKey (کارت ۲، ت۸) را حتی به‌عنوان
  // برگ حذف سخت نمی‌کنیم — PostingRule گام ۴ با systemKey حساب را پیدا می‌کند، نه با id؛
  // حذف واقعی یعنی آن جست‌وجو خاموش برمی‌گردد. غیرفعال‌سازی همان اثر عملی را بدون این
  // خطر می‌دهد.
  if (existing.systemKey) {
    await db.account.update({ where: { id }, data: { isActive: false } })
    return NextResponse.json({
      success: true,
      data: { deactivated: true },
      message: 'این حساب برای منطق سیستم (systemKey) رزرو است و حذف سخت نمی‌شود — غیرفعال شد.',
    })
  }

  // AccountSubsidiaryBinding با RESTRICT به Account وصل است (schema کارت ۱) — بدون پاک‌کردن
  // بندهای خودِ این حساب اول، حذف با نقض FK ۵۰۰ می‌گیرد. بندها فقط در حضور همین حساب معنا
  // دارند، پس حذفشان همراه حذف حساب برگ ایمن است (کشف‌شده با تست واقعی، نه فقط از روی schema).
  await db.$transaction([
    db.accountSubsidiaryBinding.deleteMany({ where: { accountId: id } }),
    db.account.delete({ where: { id } }),
  ])
  return NextResponse.json({ success: true, data: { deactivated: false } })
}
