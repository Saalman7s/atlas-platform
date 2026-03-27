import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireSession, toDecimalString } from '@/lib/api-helpers'

const schema = z.object({
  status: z.enum(['APPROVED', 'REJECTED', 'PAID']),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const { id } = await params
  const parsed = schema.safeParse(await req.json())
  if (!parsed.success) return jsonError('داده نامعتبر', 422)

  const updated = await db.expense.update({
    where: { id },
    data: {
      status: parsed.data.status,
      approvedById: parsed.data.status !== 'REJECTED' ? user.id : null,
      approvedAt: parsed.data.status !== 'REJECTED' ? new Date() : null,
    },
  })

  return NextResponse.json({ success: true, data: { ...updated, amount: toDecimalString(updated.amount) } })
}
