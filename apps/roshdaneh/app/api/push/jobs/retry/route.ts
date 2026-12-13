import { NextResponse } from 'next/server'
import { db } from '@/bonyad/lib/db'
import { verifyCurrentPassword } from '@/lib/governance/reauth'
import { assertSocialAdministrator, getSocialAdministrator } from '@/lib/governance/social-admin'
import { governanceResponse } from '@/lib/governance/errors'

export async function POST(request: Request) {
  try {
    const actor = await getSocialAdministrator()
    if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await request.json().catch(() => null)
    const proof = await verifyCurrentPassword(actor.id, 'social', body?.reauthPassword)
    const { count } = await db.$transaction(async (tx) => {
      await assertSocialAdministrator(actor.id)
      await proof.assertCurrent()
      const retried = await tx.pushJob.updateMany({
        where: { status: 'failed' },
        data: { status: 'pending', attempts: 0, lastError: null, lockedAt: null, lockToken: null },
      })
      await tx.governanceAudit.create({ data: { actorId: actor.id, targetId: actor.id, action: 'PUSH_JOBS_RETRY', details: { count: retried.count } } })
      return retried
    })
    return NextResponse.json({ ok: true, retried: count })
  } catch (error) {
    return governanceResponse(error) ?? NextResponse.json({ error: 'تلاش دوبارهٔ ارسال انجام نشد.' }, { status: 503 })
  }
}
