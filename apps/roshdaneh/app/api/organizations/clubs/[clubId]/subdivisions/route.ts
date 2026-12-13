import { NextResponse } from 'next/server'
import { z } from 'zod'
import { recordAttendanceAudit } from '@/lib/attendance-audit'
import { canAccessClub, getClubScope, loadClubScope, subdivisionManage, subdivisionView, type ClubScope } from '@/bonyad/lib/clubs/access'
import { authorize } from '@/lib/governance/policy'
import { resolveScopeTargets, subdivisionScopes } from '@/lib/governance/scoped-roles'
import { db, GrowthClubSubdivisionKind, type Prisma } from '@/bonyad/lib/db'

const idSchema = z.string().min(1).max(100)
const fields = z.strictObject({
  name: z.string().trim().min(2).max(100),
  kind: z.enum(GrowthClubSubdivisionKind),
  parentId: idSchema.nullable().optional(),
})
const update = fields.partial().extend({ id: idSchema }).refine(({ name, kind, parentId }) => (
  name !== undefined || kind !== undefined || parentId !== undefined
))
const select = { id: true, name: true, kind: true, parentId: true } as const
const headers = { 'Cache-Control': 'private, no-store' }
type Context = { params: Promise<{ clubId: string }> }

export async function GET(_request: Request, { params }: Context) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعه لازم است.' }, { status: 403, headers })
  const { clubId } = await params
  const club = await db.growthClub.findFirst({
    where: { organizationId: scope.organizationId, id: clubId, organization: { active: true } },
    select: { subdivisions: { select, orderBy: [{ name: 'asc' }, { id: 'asc' }] } },
  })
  if (!club) return NextResponse.json({ error: 'باشگاه در دسترس نیست.' }, { status: 404, headers })
  const paths = subdivisionScopes(scope.organizationId, clubId, club.subdivisions)
  const visible = club.subdivisions.filter(({ id }) => {
    const path = paths.get(id)
    return path && authorize(scope.actor, subdivisionView, path).allowed
  })
  if (!visible.length && !canAccessClub(scope, clubId, subdivisionView)) {
    return NextResponse.json({ error: 'باشگاه در دسترس نیست.' }, { status: 404, headers })
  }
  const visibleIds = new Set(visible.map(({ id }) => id))
  return NextResponse.json({ subdivisions: visible.map((node) => ({
    ...node, parentId: node.parentId && visibleIds.has(node.parentId) ? node.parentId : null,
  })) }, { headers })
}

async function lockManagedClub(tx: Prisma.TransactionClient, scope: ClubScope, clubId: string) {
  const [club] = await tx.$queryRaw<{ id: string }[]>`
    SELECT c.id FROM "GrowthClub" c JOIN "Organization" o ON c."organizationId" = o.id
    WHERE c.id = ${clubId} AND o.id = ${scope.organizationId} AND o.active FOR UPDATE OF c
  `
  if (!club) return null
  const current = await loadClubScope(scope.userId, scope.organizationId, tx, clubId)
  return current && canAccessClub(current, clubId, subdivisionManage) ? current : null
}

export async function POST(request: Request, { params }: Context) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعه لازم است.' }, { status: 403, headers })
  const parsed = fields.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'نام، نوع یا والد بخش معتبر نیست.' }, { status: 422, headers })
  const { clubId } = await params
  const { parentId, ...data } = parsed.data
  return db.$transaction(async (tx) => {
    const current = await lockManagedClub(tx, scope, clubId)
    if (!current) return NextResponse.json({ error: 'اختیار مدیریت این باشگاه لازم است.' }, { status: 403, headers })
    if (parentId) {
      const target = { clubId, subdivisionId: parentId }
      const resolve = await resolveScopeTargets(scope.organizationId, [target], tx)
      const path = resolve(target)
      if (!path) return NextResponse.json({ error: 'بخش والد در این باشگاه پیدا نشد.' }, { status: 422, headers })
      if (!authorize(current.actor, subdivisionManage, path).allowed) return NextResponse.json({ error: 'اختیار مدیریت بخش والد لازم است.' }, { status: 403, headers })
    }
    const subdivision = await tx.growthClubSubdivision.create({ data: { ...data, parentId, clubId }, select })
    await recordAttendanceAudit(tx, { organizationId: scope.organizationId, clubId, actorId: scope.userId,
      action: 'SUBDIVISION_CREATE', details: { subdivisionId: subdivision.id, parentId: subdivision.parentId, kind: subdivision.kind },
    })
    return NextResponse.json({ subdivision }, { status: 201, headers })
  })
}

export async function PATCH(request: Request, { params }: Context) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعه لازم است.' }, { status: 403, headers })
  const parsed = update.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'تغییر بخش معتبر نیست.' }, { status: 422, headers })
  const { clubId } = await params
  const { id, parentId, ...data } = parsed.data
  return db.$transaction(async (tx) => {
    const current = await lockManagedClub(tx, scope, clubId)
    if (!current) return NextResponse.json({ error: 'اختیار مدیریت این باشگاه لازم است.' }, { status: 403, headers })
    const previous = await tx.growthClubSubdivision.findUnique({ where: { clubId_id: { clubId, id } }, select })
    if (!previous) {
      return NextResponse.json({ error: 'این بخش در باشگاه پیدا نشد.' }, { status: 404, headers })
    }
    const rows = await tx.growthClubSubdivision.findMany({ where: { clubId }, select: { id: true, parentId: true } })
    const paths = subdivisionScopes(scope.organizationId, clubId, rows)
    const path = paths.get(id)
    const destination = parentId ? paths.get(parentId) : undefined
    if (!path || (parentId && !destination)) return NextResponse.json({ error: 'بخش در این باشگاه پیدا نشد.' }, { status: 422, headers })
    if (destination?.some((part) => part.kind === 'subdivision' && part.id === id)) {
      return NextResponse.json({ error: 'این جابه‌جایی در ساختار باشگاه چرخه ایجاد می‌کند.' }, { status: 409, headers })
    }
    const movedNodes = parentId !== undefined ? [...paths.values()].filter((parts) => parts.some((part) => part.kind === 'subdivision' && part.id === id)) : [path]
    if ([...movedNodes, ...(destination ? [destination] : [])].some((parts) => !authorize(current.actor, subdivisionManage, parts).allowed)) {
      return NextResponse.json({ error: 'اختیار مدیریت همهٔ بخش‌های درگیر لازم است.' }, { status: 403, headers })
    }
    const subdivision = await tx.growthClubSubdivision.update({ where: { clubId_id: { clubId, id } }, data: { ...data, parentId }, select })
    if (previous.name !== subdivision.name || previous.kind !== subdivision.kind || previous.parentId !== subdivision.parentId) {
      await recordAttendanceAudit(tx, { organizationId: scope.organizationId, clubId, actorId: scope.userId,
        action: 'SUBDIVISION_EDIT', details: { subdivisionId: id, previous, current: subdivision },
      })
    }
    return NextResponse.json({ subdivision }, { headers })
  })
}
