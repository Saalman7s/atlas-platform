import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '@/lib/api-helpers'

const schema = z.object({
  name: z.string().min(2),
  code: z.string().min(2),
  type: z.enum(['GOVERNMENT', 'PRIVATE', 'SEMI_GOVERNMENT']),
  registrationNo: z.string().optional(),
  nationalId: z.string().optional(),
  address: z.string().optional(),
  phone: z.string().optional(),
  ceoName: z.string().optional(),
})

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const items = await db.organization.findMany({ orderBy: { createdAt: 'desc' } })
  return NextResponse.json({ success: true, data: items })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const parsed = schema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const created = await db.organization.create({ data: { ...parsed.data, createdById: user.id } })
  return NextResponse.json({ success: true, data: created }, { status: 201 })
}
