import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getClubScope } from '@/bonyad/lib/clubs/access'
import { GovernanceError, governanceResponse } from '@/lib/governance/errors'
import { id } from './management'

export const headers = { 'Cache-Control': 'private, no-store' }
export const offset = z.coerce.number().int().nonnegative().max(2_147_483_647)
export const identifiers = z.strictObject({ listId: id, sessionId: id.optional() })
export const json = (body: object, status = 200) => NextResponse.json(body, { status, headers })
export async function listIdentity() {
  const scope = await getClubScope()
  if (!scope) throw new GovernanceError('FORBIDDEN')
  return scope
}

export async function attendanceListResponse(handler: () => Promise<Response>) {
  try {
    return await handler()
  } catch (error) {
    if (error instanceof z.ZodError) return json({ error: 'دادهٔ درخواست معتبر نیست.' }, 422)
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') return governanceResponse(new GovernanceError('ATTENDANCE_LIST_CONFLICT'))!
    return governanceResponse(error) ?? json({ error: 'انجام درخواست حضور و غیاب ممکن نشد.' }, 500)
  }
}
