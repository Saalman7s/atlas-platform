import { NextResponse } from 'next/server'
import { z } from 'zod'
import { recordAttendanceAudit } from '@/lib/attendance-audit'
import { canAccessClub, getClubScope, loadClubScope, membershipManage, subdivisionManage, subdivisionRosterView } from '@/bonyad/lib/clubs/access'
import { isClubMembershipWriteConflict } from '@/bonyad/lib/clubs/attendance-membership'
import { db } from '@/bonyad/lib/db'
import { authorize, policyFor } from '@/lib/governance/policy'
import { resolveScopeTargets } from '@/lib/governance/scoped-roles'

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
      const current = await loadClubScope(scope.userId, scope.organizationId, tx, clubId)
      const hasManagementGrant = current && policyFor(current.actor, subdivisionManage).grants.some(({ effect, scope: path }) => (
        effect === 'allow' && (path.length < 2 || path[1].kind === 'club' && path[1].id === clubId)
      ))
      if (!current || !hasManagementGrant) return NextResponse.json({ error: 'اختیار مدیریت بخش لازم است.' }, { status: 403, headers })
      const targets = [subdivisionId, ...(from ? [from] : [])].map((id) => ({ clubId, subdivisionId: id }))
      const resolve = await resolveScopeTargets(scope.organizationId, targets, tx)
      const paths = targets.map(resolve)
      if (paths.some((path) => !path)) return NextResponse.json({ error: 'بخش در این باشگاه پیدا نشد.' }, { status: 404, headers })
      if (paths.some((path) => !path || !authorize(current.actor, subdivisionManage, path).allowed)) {
        return NextResponse.json({ error: 'بخش در دسترس نیست یا در این باشگاه پیدا نشد.' }, { status: 404, headers })
      }
      if (!remove && !from && !canAccessClub(current, clubId, membershipManage)) {
        return NextResponse.json({ error: 'برای انتقال، بخش مبدأ را مشخص کنید.' }, { status: 403, headers })
      }
      const member = await tx.growthClubMember.findFirst({
        where: {
          id: membershipId, clubId, status: 'ACTIVE',
          user: { isActive: true, memberships: { some: { organizationId: scope.organizationId, active: true } } },
        },
        select: { id: true },
      })
      if (!member) return NextResponse.json({ error: 'عضو فعال در این باشگاه پیدا نشد.' }, { status: 404, headers })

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

export async function GET(request: Request, { params }: Context) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعه لازم است.' }, { status: 403, headers })
  const query = new URL(request.url).searchParams
  const subdivisionId = id.safeParse(query.get('subdivisionId'))
  const after = id.optional().safeParse(query.get('after') ?? undefined)
  if (!subdivisionId.success || !after.success) return NextResponse.json({ error: 'بخش یا صفحه معتبر نیست.' }, { status: 422, headers })
  const { clubId } = await params
  const target = { clubId, subdivisionId: subdivisionId.data }
  const resolve = await resolveScopeTargets(scope.organizationId, [target], db)
  const path = resolve(target)
  if (!path || !authorize(scope.actor, subdivisionRosterView, path).allowed) {
    return NextResponse.json({ error: 'فهرست بخش در دسترس نیست.' }, { status: 404, headers })
  }
  const placements = await db.growthClubSubdivisionMember.findMany({
    where: { ...target, ...(after.data && { membershipId: { gt: after.data } }),
      membership: { status: 'ACTIVE', user: { isActive: true, memberships: { some: { organizationId: scope.organizationId, active: true } } } },
    }, orderBy: { membershipId: 'asc' }, take: 101,
    select: { membershipId: true, membership: { select: { user: { select: { name: true } } } } },
  })
  const members = placements.slice(0, 100).map(({ membershipId, membership }) => ({ membershipId, name: membership.user.name }))
  return NextResponse.json({ members, next: placements.length > 100 ? members.at(-1)?.membershipId : null }, { headers })
}

export function POST(request: Request, context: Context) {
  return changePlacement(request, context, false)
}

export function DELETE(request: Request, context: Context) {
  return changePlacement(request, context, true)
}
