import { NextResponse } from 'next/server'
import { z } from 'zod'
import { recordAttendanceAudit } from '@/lib/attendance-audit'
import { canAccessClub, clubAccessWhere, getClubScope, loadClubScope, subdivisionManage, type ClubScope } from '@/bonyad/lib/clubs/access'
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
    where: { ...clubAccessWhere(scope), id: clubId },
    select: { subdivisions: { select, orderBy: [{ name: 'asc' }, { id: 'asc' }] } },
  })
  if (!club) return NextResponse.json({ error: 'باشگاه در دسترس نیست.' }, { status: 404, headers })
  return NextResponse.json(club, { headers })
}

async function lockManagedClub(tx: Prisma.TransactionClient, scope: ClubScope, clubId: string) {
  const [club] = await tx.$queryRaw<{ id: string }[]>`
    SELECT c.id FROM "GrowthClub" c JOIN "Organization" o ON c."organizationId" = o.id
    WHERE c.id = ${clubId} AND o.id = ${scope.organizationId} AND o.active FOR UPDATE OF c
  `
  if (!club) return false
  const current = await loadClubScope(scope.userId, scope.organizationId, tx, clubId)
  return current !== null && canAccessClub(current, clubId, subdivisionManage)
}

export async function POST(request: Request, { params }: Context) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعه لازم است.' }, { status: 403, headers })
  const parsed = fields.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'نام، نوع یا والد بخش معتبر نیست.' }, { status: 422, headers })
  const { clubId } = await params
  const { parentId, ...data } = parsed.data
  return db.$transaction(async (tx) => {
    if (!await lockManagedClub(tx, scope, clubId)) return NextResponse.json({ error: 'اختیار مدیریت این باشگاه لازم است.' }, { status: 403, headers })
    if (parentId && !await tx.growthClubSubdivision.findUnique({ where: { clubId_id: { clubId, id: parentId } }, select: { id: true } })) {
      return NextResponse.json({ error: 'بخش والد در این باشگاه پیدا نشد.' }, { status: 422, headers })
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
    if (!await lockManagedClub(tx, scope, clubId)) return NextResponse.json({ error: 'اختیار مدیریت این باشگاه لازم است.' }, { status: 403, headers })
    const previous = await tx.growthClubSubdivision.findUnique({ where: { clubId_id: { clubId, id } }, select })
    if (!previous) {
      return NextResponse.json({ error: 'این بخش در باشگاه پیدا نشد.' }, { status: 404, headers })
    }
    if (parentId) {
      const rows = await tx.growthClubSubdivision.findMany({ where: { clubId }, select: { id: true, parentId: true } })
      const parents = new Map(rows.map((node) => [node.id, node.parentId]))
      if (!parents.has(parentId)) return NextResponse.json({ error: 'بخش والد در این باشگاه پیدا نشد.' }, { status: 422, headers })
      const visited = new Set([id])
      for (let ancestor: string | null = parentId; ancestor; ancestor = parents.get(ancestor) ?? null) {
        if (visited.has(ancestor)) return NextResponse.json({ error: 'این جابه‌جایی در ساختار باشگاه چرخه ایجاد می‌کند.' }, { status: 409, headers })
        visited.add(ancestor)
      }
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
