import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { toLatinDigits } from '@atlas/kyc/utils'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '@/lib/api-helpers'
import { SUPER_ADMIN_ONLY_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

const schema = z.object({
  name: z.string().min(2),
  code: z.string().min(2),
  type: z.enum(['GOVERNMENT', 'PRIVATE', 'SEMI_GOVERNMENT']),
  registrationNo: z.preprocess(
    (val) => typeof val === 'string' && val ? toLatinDigits(val) : val,
    z.string().optional(),
  ),
  nationalId: z.preprocess(
    (val) => typeof val === 'string' && val ? toLatinDigits(val) : val,
    z.string().optional(),
  ),
  address: z.string().optional(),
  phone: z.preprocess(
    (val) => typeof val === 'string' && val ? toLatinDigits(val) : val,
    z.string().optional(),
  ),
  ceoName: z.string().optional(),
})

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!SUPER_ADMIN_ONLY_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const items = await db.organization.findMany({ orderBy: { createdAt: 'desc' } })
  return NextResponse.json({ success: true, data: items })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!SUPER_ADMIN_ONLY_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const parsed = schema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const created = await db.organization.create({ data: { ...parsed.data, createdById: user.id } })
  return NextResponse.json({ success: true, data: created }, { status: 201 })
}
