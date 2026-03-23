import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { changeStatusSchema } from '@/lib/validations/contract'
import { jsonError, requireOrganizationId, requireSession } from '@/lib/api-helpers'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = requireOrganizationId(user)
  const { id } = await params

  const parsed = changeStatusSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const item = await db.contract.findFirst({ where: { id, organizationId: organizationId ?? undefined } })
  if (!item) return jsonError('قرارداد یافت نشد', 404)

  const updated = await db.contract.update({ where: { id }, data: { status: parsed.data.status } })
  return NextResponse.json({ success: true, data: updated })
}
