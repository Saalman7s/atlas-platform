// Source: apps/bazaar/app/api/book-sets/[id]/route.ts (همان الگوی PATCH/DELETE + گارد)
// ت۲۴: مرکز هزینه دادهٔ پایه است — bookSetId ندارد، فقط organizationId.
// «مهم ۲» کارت ۱۴: گارد حذف — مرکز هزینه با ردیف سند یا فرزند → 409.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { costCenterPatchSchema } from '../../../(protected)/accounting/cost-centers/lib/validation'
import { normalizeAccountCode } from '@/lib/accounting/account-code'
import {
  jsonError,
  requireAdmin,
  requireOrgId,
  requireSession,
} from '@/lib/api-helpers'

async function findCostCenter(id: string, organizationId: string) {
  return db.costCenter.findFirst({ where: { id, organizationId } })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await findCostCenter(id, organizationId)
  if (!existing) return jsonError('مرکز هزینه پیدا نشد', 404)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = costCenterPatchSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  // اگر parentId داده شده و تغییر کرده، باید مربوط به همین سازمان باشد
  if (data.parentId !== undefined && data.parentId !== null) {
    if (data.parentId === id) return jsonError('مرکز هزینه نمی‌تواند والد خودش باشد', 422)
    const parent = await db.costCenter.findFirst({
      where: { id: data.parentId, organizationId },
      select: { id: true },
    })
    if (!parent) return jsonError('مرکز هزینهٔ والد پیدا نشد', 422)
  }

  const updateData: Record<string, unknown> = {}
  if (data.name !== undefined) updateData.name = data.name
  if (data.description !== undefined) updateData.description = data.description ?? null
  if (data.isActive !== undefined) updateData.isActive = data.isActive
  if (data.parentId !== undefined) updateData.parentId = data.parentId ?? null
  if (data.code !== undefined) updateData.code = normalizeAccountCode(data.code)

  try {
    const updated = await db.costCenter.update({
      where: { id },
      data: updateData,
    })
    return NextResponse.json({
      success: true,
      data: {
        ...updated,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError('کد وارد‌شده قبلاً برای این سازمان ثبت شده است', 409)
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
  const existing = await findCostCenter(id, organizationId)
  if (!existing) return jsonError('مرکز هزینه پیدا نشد', 404)

  // گارد ۱: فرزند دارد → حذف ممنوع
  const childCount = await db.costCenter.count({ where: { parentId: id } })
  if (childCount > 0) {
    return jsonError(
      `مرکز هزینهٔ «${existing.name}» دارای ${childCount} زیرمجموعه است — ابتدا زیرمجموعه‌ها را حذف کنید`,
      409,
    )
  }

  // گارد ۲ (ت۱۴): ردیف سند دارد → حذف ممنوع
  const lineCount = await db.journalLine.count({ where: { costCenterId: id } })
  if (lineCount > 0) {
    return jsonError(
      `مرکز هزینهٔ «${existing.name}» در ${lineCount} ردیف سند استفاده شده — امکان حذف وجود ندارد`,
      409,
    )
  }

  await db.costCenter.delete({ where: { id } })
  return new NextResponse(null, { status: 204 })
}
