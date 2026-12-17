import { notifyAccessChanged } from '@/lib/governance/access-events'
import { NextResponse } from 'next/server'
import { getClubScope } from '@/bonyad/lib/clubs/access'
import { GovernanceError, governanceResponse } from '@/lib/governance/errors'
import { changeScopedGovernance, listScopedGovernance, scopedChange } from '@/lib/governance/scoped-role-management'

const headers = { 'Cache-Control': 'private, no-store' }

export async function GET(request: Request) {
  try {
    const scope = await getClubScope()
    if (!scope) throw new GovernanceError('FORBIDDEN')
    const offset = Number(new URL(request.url).searchParams.get('offset'))
    if (!Number.isSafeInteger(offset) || offset < 0) return NextResponse.json({ error: 'صفحه معتبر نیست.' }, { status: 422, headers })
    return NextResponse.json(await listScopedGovernance(scope, offset), { headers })
  } catch (error) {
    return governanceResponse(error) ?? NextResponse.json({ error: 'دریافت نقش‌ها و جایگاه‌ها انجام نشد.' }, { status: 500, headers })
  }
}

export async function POST(request: Request) {
  try {
    const scope = await getClubScope()
    if (!scope) throw new GovernanceError('FORBIDDEN')
    const input = scopedChange.safeParse(await request.json().catch(() => null))
    if (!input.success) return NextResponse.json({ error: 'درخواست نقش یا جایگاه معتبر نیست.' }, { status: 422, headers })
    const result = await changeScopedGovernance(scope, input.data)
    await notifyAccessChanged(scope.organizationId)
    return NextResponse.json(result, { headers })
  } catch (error) {
    return governanceResponse(error) ?? NextResponse.json({ error: 'تغییر نقش یا جایگاه انجام نشد.' }, { status: 500, headers })
  }
}
