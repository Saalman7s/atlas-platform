import { NextRequest, NextResponse } from 'next/server'
import { numberToPersianWords } from '@atlas/print'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession, toDecimalString } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { introductionFormSchema } from '@/lib/validations/introduction'
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

function serialize(item: Record<string, unknown> & { monthlyLimit: { toString(): string }; usedAmount: { toString(): string } }) {
  return {
    ...item,
    monthlyLimit: toDecimalString(item.monthlyLimit),
    usedAmount: toDecimalString(item.usedAmount),
  }
}

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const item = await db.introduction.findFirst({
    where: { id, ...(organizationId ? { organizationId } : {}) },
    include: {
      personnel: true,
      supplier: true,
      contract: true,
      installments: { orderBy: { createdAt: 'desc' }, take: 10 },
    },
  })
  if (!item) return jsonError('معرفی‌نامه یافت نشد', 404)

  return NextResponse.json({ success: true, data: serialize(item) })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const parsed = introductionFormSchema.partial().safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const item = await db.introduction.findFirst({ where: { id, ...(organizationId ? { organizationId } : {}) } })
  if (!item) return jsonError('معرفی‌نامه یافت نشد', 404)

  const updated = await db.introduction.update({
    where: { id },
    data: {
      ...(parsed.data.contractId !== undefined ? { contractId: parsed.data.contractId || null } : {}),
      ...(parsed.data.introNumber !== undefined ? { introNumber: parsed.data.introNumber } : {}),
      ...(parsed.data.monthlyLimit !== undefined ? { monthlyLimit: parsed.data.monthlyLimit, monthlyLimitText: numberToPersianWords(parsed.data.monthlyLimit) } : {}),
      ...(parsed.data.expiryDate !== undefined ? { expiryDate: new Date(parsed.data.expiryDate) } : {}),
      ...(parsed.data.note !== undefined ? { note: parsed.data.note || null } : {}),
    },
  })

  return NextResponse.json({ success: true, data: serialize(updated) })
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const item = await db.introduction.findFirst({
    where: { id, ...(organizationId ? { organizationId } : {}) },
    include: { _count: { select: { installments: true } } },
  })
  if (!item) return jsonError('معرفی‌نامه یافت نشد', 404)
  if (item._count.installments > 0) return jsonError('معرفی‌نامه دارای خرید و اقساط است و قابل حذف نیست', 400)

  await db.introduction.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
