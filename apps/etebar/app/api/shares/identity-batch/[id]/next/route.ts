import { NextRequest, NextResponse } from 'next/server'
import type { AtlasRole } from '@atlas/auth'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { IDENTITY_ADMIN_ROLES } from '@/lib/identity/settings'
import { processNextBatchStep } from '@/lib/shares/identity-batch'

/**
 * POST /api/shares/identity-batch/[id]/next — پردازش ۱۰ نفر بعدی (SHAREHOLDER_REGISTER.md §۵.۴).
 * صفحهٔ مدیر تا `DONE` پشت‌سرهم صدا می‌زند؛ بدون worker — بستن صفحه یعنی توقف تا باز کردن دوباره.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!IDENTITY_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('شما دسترسی لازم برای این عملیات را ندارید', 403)

  const orgFilter = getOrgFilter(user)
  const { id } = await params

  const batch = await db.identityBatch.findFirst({ where: { id, ...(orgFilter ? { organizationId: orgFilter } : {}) } })
  if (!batch) return jsonError('استعلام دسته‌ای یافت نشد', 404)
  if (batch.status !== 'RUNNING') {
    return NextResponse.json({ success: true, data: { done: true, batch } })
  }

  const result = await processNextBatchStep(id, user.id)
  if (!result) {
    // یا صفحهٔ قبلی همین دسته هنوز در حال پردازش است (درخواست هم‌زمان)، یا دسته در همین فاصله تمام/لغو شد
    const current = await db.identityBatch.findUnique({ where: { id } })
    return current?.status === 'RUNNING'
      ? jsonError('صفحهٔ قبلی این استعلام هنوز در حال پردازش است — چند ثانیه بعد دوباره تلاش کنید', 409)
      : NextResponse.json({ success: true, data: { done: true, batch: current } })
  }

  return NextResponse.json({ success: true, data: result })
}
