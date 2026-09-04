// علامت‌زدن/برداشتن علامت «این کالا عمداً بدون بارکد است» — کالا را از صف بارکدزنی خارج می‌کند
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireOrgId, requireSession } from '@/lib/api-helpers'

const bodySchema = z.object({ noBarcode: z.boolean() })

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.product.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('محصول یافت نشد', 404)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }
  const parsed = bodySchema.safeParse(body)
  if (!parsed.success) return jsonError('دادهٔ نامعتبر', 422)

  const product = await db.product.update({
    where: { id },
    data: { noBarcode: parsed.data.noBarcode },
  })

  return NextResponse.json({ success: true, data: product })
}
