import { NextResponse } from 'next/server'
import { canAccessOrganization, getClubScope, guardianLinksManage } from '@/bonyad/lib/clubs/access'
import { GovernanceError, governanceResponse } from '@/lib/governance/errors'
import { change, changeGuardianLink, directoryQuery, guardianDirectory, proposal, proposeGuardianLink } from '@/lib/guardians/management'

const response = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })

async function manage(action: (scope: NonNullable<Awaited<ReturnType<typeof getClubScope>>>) => Promise<NextResponse>) {
  try {
    const scope = await getClubScope()
    if (!scope) throw new GovernanceError('FORBIDDEN')
    if (!scope.levelTwoVerified) throw new GovernanceError('L2_REQUIRED')
    if (!canAccessOrganization(scope, guardianLinksManage)) throw new GovernanceError('FORBIDDEN')
    return await action(scope)
  } catch (error) {
    const handled = governanceResponse(error)
    if (handled) return handled
    console.error('[guardian-links] request failed', error instanceof Error ? error.name : 'unknown')
    return response({ error: 'مدیریت پیوندها موقتاً در دسترس نیست.' }, 503)
  }
}

export function GET(request: Request) {
  return manage(async (scope) => {
    const query = directoryQuery.safeParse(Object.fromEntries(new URL(request.url).searchParams))
    return query.success ? response(await guardianDirectory(scope, query.data)) : response({ error: 'درخواست معتبر نیست.' }, 422)
  })
}

export function POST(request: Request) {
  return manage(async (scope) => {
    const input = proposal.safeParse(await request.json().catch(() => null))
    return input.success ? response({ link: await proposeGuardianLink(scope, input.data) }, 201) : response({ error: 'اطلاعات پیوند معتبر نیست.' }, 422)
  })
}

export function PATCH(request: Request) {
  return manage(async (scope) => {
    const input = change.safeParse(await request.json().catch(() => null))
    return input.success ? response({ link: await changeGuardianLink(scope, input.data) }) : response({ error: 'تغییر درخواستی معتبر نیست.' }, 422)
  })
}
