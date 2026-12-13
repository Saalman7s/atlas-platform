import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { db } from '@/bonyad/lib/db'
import { auditFoundation, beginFoundationChange } from '@/lib/governance/foundation-admin'
import { governanceResponse } from '@/lib/governance/errors'
import { canAccessOrganization, clubCreate, getClubScope } from '@/bonyad/lib/clubs/access'

export async function POST(request: Request) {
  const scope = await getClubScope()
  if (!scope || !canAccessOrganization(scope, clubCreate)) {
    return NextResponse.json({ error: 'فقط مدیر مجموعه می‌تواند باشگاه ایجاد کند.' }, { status: 403 })
  }

  const body = await request.json().catch(() => null)
  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  if (name.length < 2 || name.length > 120) {
    return NextResponse.json({ error: 'نام باشگاه باید بین ۲ تا ۱۲۰ نویسه باشد.' }, { status: 422 })
  }

  try {
    const verify = await beginFoundationChange(scope.userId, scope.organizationId, body?.reauthPassword, clubCreate)
    const club = await db.$transaction(async (tx) => {
      const actor = await verify(tx)
      const created = await tx.growthClub.create({
        data: {
          organizationId: actor.organizationId, slug: `club-${randomUUID()}`, name, summary: name,
          members: { create: { userId: actor.userId, role: 'OWNER', status: 'ACTIVE' } },
        }, select: { id: true, name: true, slug: true },
      })
      await auditFoundation(tx, actor, actor.userId, 'CLUB_CREATE_WITH_OWNER', { clubId: created.id })
      return created
    }, { isolationLevel: 'Serializable' })
    return NextResponse.json({ club }, { status: 201 })
  } catch (error) {
    return governanceResponse(error) ?? NextResponse.json({ error: 'ایجاد باشگاه انجام نشد؛ دوباره تلاش کنید.' }, { status: 500 })
  }
}
