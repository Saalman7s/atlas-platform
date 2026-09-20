import { NextRequest, NextResponse } from 'next/server'
import { can, requireTenant } from '@/lib/current-user'
import { createClient, listClientsForTenant } from '@/lib/case/client-service'
import { createClientSchema } from '@/lib/validations/case'

/**
 * GET /api/clients — فهرست موکلین مؤسسه. tenantId همیشه از سشن (requireTenant())،
 * هرگز از query/body — نه فیلتر پذیرفتنی، نه قابل override (S1-C).
 * گیت client.manage — لایه‌ی دوم و مستقل از گیت صفحه (app/dashboard/clients/page.tsx)؛
 * requireTenant() مرز تنانت را می‌بندد، این گیت مرز قابلیت را. بستن صفحه بدون بستن
 * این مسیر یعنی داده هنوز از راه مستقیم API در دسترس بود (اشکال امنیتی رفع‌شده).
 */
export async function GET(req: NextRequest) {
  const { user, tenantId } = await requireTenant()
  if (!(await can(user, 'client.manage'))) {
    return NextResponse.json({ success: false, error: 'دسترسی مجاز نیست' }, { status: 403 })
  }
  const search = req.nextUrl.searchParams.get('search') ?? undefined
  const clients = await listClientsForTenant(tenantId, { search })
  return NextResponse.json({ success: true, clients })
}

/** POST /api/clients — ثبت موکل جدید. گیت client.manage (رجوع به یادداشت GET بالا). */
export async function POST(req: NextRequest) {
  const { user, tenantId } = await requireTenant()
  if (!(await can(user, 'client.manage'))) {
    return NextResponse.json({ success: false, error: 'دسترسی مجاز نیست' }, { status: 403 })
  }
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
