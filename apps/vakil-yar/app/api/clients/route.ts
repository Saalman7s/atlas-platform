import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/current-user'
import { createClient, listClientsForTenant } from '@/lib/case/client-service'
import { createClientSchema } from '@/lib/validations/case'

/**
 * GET /api/clients — فهرست موکلین مؤسسه. tenantId همیشه از سشن (requireTenant())،
 * هرگز از query/body — نه فیلتر پذیرفتنی، نه قابل override (S1-C).
 */
export async function GET(req: NextRequest) {
  const { tenantId } = await requireTenant()
  const search = req.nextUrl.searchParams.get('search') ?? undefined
  const clients = await listClientsForTenant(tenantId, { search })
  return NextResponse.json({ success: true, clients })
}

/** POST /api/clients — ثبت موکل جدید (هر عضو مؤسسه — رجوع به یادداشت client-service.ts) */
export async function POST(req: NextRequest) {
  const { tenantId } = await requireTenant()
  const body = await req.json()
  const parsed = createClientSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'ورودی نامعتبر' }, { status: 400 })
  }

  try {
    const created = await createClient(tenantId, parsed.data)
    return NextResponse.json({ success: true, client: created })
  } catch (error) {
    console.error('Clients POST error:', error)
    return NextResponse.json({ success: false, error: 'خطا در ثبت موکل' }, { status: 500 })
  }
}
