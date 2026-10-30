import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession, toDecimalString } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { INTRODUCTION_STATUS_TRANSITIONS } from '@/lib/constants/introduction'
import { introductionStatusChangeSchema } from '@/lib/validations/introduction'
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const parsed = introductionStatusChangeSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const item = await db.introduction.findFirst({ where: { id, ...(organizationId ? { organizationId } : {}) } })
  if (!item) return jsonError('معرفی‌نامه یافت نشد', 404)

  const allowed = INTRODUCTION_STATUS_TRANSITIONS[item.status] ?? []
  if (!allowed.includes(parsed.data.status)) return jsonError('تغییر وضعیت مجاز نیست', 400)

  const updated = await db.introduction.update({
    where: { id },
    data: {
      status: parsed.data.status,
      note: parsed.data.reason ? [item.note, parsed.data.reason].filter(Boolean).join('\n') : item.note,
    },
  })

  return NextResponse.json({
    success: true,
    data: {
      ...updated,
      monthlyLimit: toDecimalString(updated.monthlyLimit),
      usedAmount: toDecimalString(updated.usedAmount),
    },
  })
}
