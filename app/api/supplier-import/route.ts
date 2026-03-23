import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireOrganizationId, requireSession } from '@/lib/api-helpers'

const schema = z.object({
  supplierId: z.string().min(1),
  period: z.string().min(1),
  sourceFileName: z.string().min(1),
  rows: z.array(z.any()).default([]),
})

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

  const parsed = schema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const record = await db.supplierImport.create({
    data: {
      organizationId,
      supplierId: parsed.data.supplierId,
      period: parsed.data.period,
      sourceFileName: parsed.data.sourceFileName,
      rowCount: parsed.data.rows.length,
      successCount: parsed.data.rows.length,
      failureCount: 0,
    },
  })

  return NextResponse.json({ success: true, data: record }, { status: 201 })
}
