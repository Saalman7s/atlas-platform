import { NextResponse } from 'next/server'
import { z } from 'zod'
import { recordAttendanceAudit } from '@/lib/attendance-audit'
import { getClubScope } from '@/bonyad/lib/clubs/access'
import { isClubMembershipWriteConflict, resolveAttendanceClubManager } from '@/bonyad/lib/clubs/attendance-membership'
import { db } from '@/bonyad/lib/db'

const id = z.string().min(1).max(100)
const assignment = z.strictObject({ membershipId: id, subdivisionId: id })
const placement = assignment.extend({ fromSubdivisionId: id.optional() }).refine(({ fromSubdivisionId, subdivisionId }) => fromSubdivisionId !== subdivisionId)
const headers = { 'Cache-Control': 'private, no-store' }
type Context = { params: Promise<{ clubId: string }> }

async function changePlacement(request: Request, { params }: Context, remove: boolean) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعه لازم است.' }, { status: 403, headers })
  const input = await request.json().catch(() => null)
  const parsed = remove ? assignment.safeParse(input) : placement.safeParse(input)
  if (!parsed.success) return NextResponse.json({ error: 'عضو یا بخش معتبر نیست.' }, { status: 422, headers })
  const { membershipId, subdivisionId } = parsed.data
  const from = 'fromSubdivisionId' in parsed.data && typeof parsed.data.fromSubdivisionId === 'string'
    ? parsed.data.fromSubdivisionId
    : undefined
  const { clubId } = await params
  try {
    return await db.$transaction(async (tx) => {
      const access = await resolveAttendanceClubManager(tx, scope, clubId)
      if ('error' in access) return NextResponse.json({ error: access.error }, { status: access.status, headers })
      const member = await tx.growthClubMember.findFirst({
        where: {
          id: membershipId, clubId, status: 'ACTIVE',
          user: { isActive: true, memberships: { some: { organizationId: scope.organizationId, active: true } } },
        },
        select: { id: true },
      })
      const subdivisionIds = from ? [subdivisionId, from] : [subdivisionId]
      const validSubdivisions = await tx.growthClubSubdivision.count({ where: { clubId, id: { in: subdivisionIds } } })
      if (!member || validSubdivisions !== subdivisionIds.length) return NextResponse.json({ error: 'عضو یا بخش فعال در این باشگاه پیدا نشد.' }, { status: 404, headers })

      const destination = { clubId, membershipId, subdivisionId }
      let changed = false
      if (remove) {
        changed = (await tx.growthClubSubdivisionMember.deleteMany({ where: destination })).count > 0
      } else {
        if (from) {
          const moved = await tx.growthClubSubdivisionMember.deleteMany({ where: { clubId, membershipId, subdivisionId: from } })
          if (!moved.count) {
            const alreadyMoved = await tx.growthClubSubdivisionMember.findUnique({ where: { clubId_subdivisionId_membershipId: destination } })
            if (alreadyMoved) return NextResponse.json({ ok: true }, { headers })
            return NextResponse.json({ error: 'تخصیص مبدأ تغییر کرده است. فهرست را تازه‌سازی کنید.' }, { status: 409, headers })
          }
          changed = true
        }
        const assigned = await tx.growthClubSubdivisionMember.createMany({ data: [destination], skipDuplicates: true })
        changed = changed || assigned.count > 0
      }
      if (changed) await recordAttendanceAudit(tx, { organizationId: scope.organizationId, clubId, actorId: scope.userId,
        action: remove ? 'SUBDIVISION_UNASSIGN' : 'SUBDIVISION_ASSIGN',
        details: { membershipId, subdivisionId, fromSubdivisionId: from ?? null },
      })
      return NextResponse.json({ ok: true }, { headers })
    }, { isolationLevel: 'Serializable' })
  } catch (error) {
    if (isClubMembershipWriteConflict(error)) {
      return NextResponse.json({ error: 'تخصیص هم‌زمان تغییر کرد. دوباره تلاش کنید.' }, { status: 409, headers })
    }
    throw error
  }
}

export function POST(request: Request, context: Context) {
  return changePlacement(request, context, false)
}

export function DELETE(request: Request, context: Context) {
  return changePlacement(request, context, true)
}
