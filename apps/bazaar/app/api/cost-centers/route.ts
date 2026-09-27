// Source: apps/bazaar/app/api/fiscal-years/route.ts (همان الگوی requireSession → requireOrgId
// → requireAdmin → zod → P2002) — مراکز هزینه دادهٔ پایه است و bookSetId نمی‌گیرد (ت۲۴).
// ت۱۴ + ت۲۴: CostCenter فقط organizationId دارد، نه bookSetId.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { costCenterApiSchema } from '../../(protected)/accounting/cost-centers/lib/validation'
import { normalizeAccountCode } from '@/lib/accounting/account-code'
import { buildAccountTree } from '@/lib/accounting/tree'
import {
  jsonError,
  requireAdmin,
  requireOrgId,
  requireSession,
} from '@/lib/api-helpers'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  // مرز تنانت: فقط مراکز هزینهٔ همین سازمان
  const items = await db.costCenter.findMany({
    where: { organizationId },
    orderBy: [{ code: 'asc' }],
    select: {
      id: true,
      organizationId: true,
      code: true,
      name: true,
      parentId: true,
      isActive: true,
      description: true,
      createdAt: true,
      updatedAt: true,
    },
  })

  // درخت با depth — از buildAccountTree که generic روی {id, parentId, code} است
  const treeItems = buildAccountTree(items).map((item) => ({
    ...item,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  }))

  return NextResponse.json({ success: true, data: { items: treeItems } })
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

  const parsed = costCenterApiSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  // ت۴ گام ۱: کد همیشه با ارقام لاتین ذخیره می‌شود
  const normalizedCode = normalizeAccountCode(data.code)

  // اگر parentId داده شده، باید مربوط به همین سازمان باشد
  if (data.parentId) {
    const parent = await db.costCenter.findFirst({
      where: { id: data.parentId, organizationId },
      select: { id: true },
    })
    if (!parent) return jsonError('مرکز هزینهٔ والد پیدا نشد', 422)
  }

  try {
    const costCenter = await db.costCenter.create({
      data: {
        organizationId,
        code: normalizedCode,
        name: data.name,
        parentId: data.parentId ?? null,
        description: data.description ?? null,
        isActive: data.isActive ?? true,
      },
    })
    return NextResponse.json(
      {
        success: true,
        data: {
          ...costCenter,
          createdAt: costCenter.createdAt.toISOString(),
          updatedAt: costCenter.updatedAt.toISOString(),
        },
      },
      { status: 201 },
    )
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError(`کد «${normalizedCode}» قبلاً برای این سازمان ثبت شده است`, 409)
    }
    throw error
  }
}
