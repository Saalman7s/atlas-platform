// فاز ۲۱ کارت ۳۷ — تنظیم / ویرایش / پاک‌کردن تاریخ آمادهٔ بهره‌برداری دارایی ثابت.
//
// کپی از: apps/bazaar/app/api/assets/[id]/dispose/route.ts (کارت ۰۷) —
//   شکل sibling-route، requireSession/requireAdmin/requireOrgId از @/lib/api-helpers،
//   findFirst org-scoped → ۴۰۴، $transaction با advisory lock، پیام‌های فارسی ۴۰۹.
//
// ق۱۳ بند ۲: ماه شروع = ماهِ جلالیِ تاریخی که مدیر وارد می‌کند.
// ق۱۳ بند ۳: فقط ADMIN+؛ قابل ویرایش/برگشت تا وقتی هیچ DepreciationEntry نیست؛ بعد قفل (۴۰۹).
// OQ-3 = ب: تاریخ آمادهٔ بهره‌برداری قبل از acquiredAt ⟹ ۴۲۲ (دقت ماه‌شمار).
// OQ-2 = ب: تاریخ داخل دورهٔ بسته مجاز است؛ نگهبان بسته شدن دوره این‌جا نیست.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getJalaliMonth, getJalaliYear } from '@atlas/persian-date'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { periodCloseLockKey } from '@/lib/periods/period-lock'

const inServiceSchema = z.object({
  jalaliYear: z.number().int().min(1300).max(1500),
  jalaliMonth: z.number().int().min(1).max(12),
})

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id: assetId } = await params

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = inServiceSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const { jalaliYear, jalaliMonth } = parsed.data

  const asset = await db.fixedAsset.findFirst({
    where: { id: assetId, organizationId },
    select: { id: true, acquiredAt: true },
  })
  if (!asset) return jsonError('دارایی یافت نشد', 404)

  // OQ-3 = ب: پیش از تاریخ اکتساب ممنوع — دقت ماه‌شمار (OQ-8 = الف تأیید‌شده)
  const acqJYear = getJalaliYear(asset.acquiredAt)
  const acqJMonth = getJalaliMonth(asset.acquiredAt)
  if (jalaliYear < acqJYear || (jalaliYear === acqJYear && jalaliMonth < acqJMonth)) {
    return jsonError('تاریخ آمادهٔ بهره‌برداری نمی‌تواند پیش از تاریخ اکتساب باشد', 422)
  }

  let updated: Awaited<ReturnType<typeof db.fixedAsset.update>>
  try {
    updated = await db.$transaction(async (tx) => {
      // همان کلیدی که assertPeriodOpen می‌گیرد — نوشتن را با اجرای استهلاک سریال می‌کند.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${periodCloseLockKey(organizationId)}))`

      // ق۱۳ بند ۳: پس از ثبت اولین DepreciationEntry قفل می‌شود — ۴۰۹
      const entryCount = await tx.depreciationEntry.count({ where: { assetId } })
      if (entryCount > 0) {
        throw new Error('LOCKED_BY_ENTRIES')
      }

      return tx.fixedAsset.update({
        where: { id: assetId },
        data: { depreciationStartJalaliYear: jalaliYear, depreciationStartJalaliMonth: jalaliMonth },
      })
    })
  } catch (error: any) {
    if (error.message === 'LOCKED_BY_ENTRIES') {
      return jsonError(
        'این دارایی استهلاک ثبت‌شده دارد؛ تاریخ آمادهٔ بهره‌برداری دیگر قابل تغییر نیست',
        409,
      )
    }
    throw error
  }

  return NextResponse.json({ success: true, data: updated })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id: assetId } = await params

  const asset = await db.fixedAsset.findFirst({
    where: { id: assetId, organizationId },
    select: { id: true },
  })
  if (!asset) return jsonError('دارایی یافت نشد', 404)

  let updated: Awaited<ReturnType<typeof db.fixedAsset.update>>
  try {
    updated = await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${periodCloseLockKey(organizationId)}))`

      const entryCount = await tx.depreciationEntry.count({ where: { assetId } })
      if (entryCount > 0) {
        throw new Error('LOCKED_BY_ENTRIES')
      }

      return tx.fixedAsset.update({
        where: { id: assetId },
        data: { depreciationStartJalaliYear: null, depreciationStartJalaliMonth: null },
      })
    })
  } catch (error: any) {
    if (error.message === 'LOCKED_BY_ENTRIES') {
      return jsonError(
        'این دارایی استهلاک ثبت‌شده دارد؛ تاریخ آمادهٔ بهره‌برداری دیگر قابل تغییر نیست',
        409,
      )
    }
    throw error
  }

  return NextResponse.json({ success: true, data: updated })
}
