import { tabs } from '@/lib/governance/tabs'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db, type Prisma } from '@/lib/db'
import { GovernanceError, governanceResponse } from '@/lib/governance/errors'
import { hasLevelTwo } from '@/lib/governance/level-two'
import { verifyCurrentPassword } from '@/lib/governance/reauth'
import { assertSocialAdministrator, getSocialAdministrator, isPrivilegedSocialRole, requireAlternateSocialAdmin } from '@/lib/governance/social-admin'

const headers = { 'Cache-Control': 'private, no-store' }
const userSelect = {
  id: true, username: true, email: true, displayName: true, phone: true, role: true, requestedRole: true,
  deniedTabs: true, approvalStatus: true, accountStatus: true, isSuperuser: true, profileData: true, createdAt: true,
} as const

const update = z.strictObject({
  id: z.string().min(1).max(100), approvalStatus: z.enum(['pending', 'approved', 'rejected']).optional(),
  accountStatus: z.enum(['active', 'blocked', 'suspended']).optional(), role: z.enum(['personal', 'guide', 'admin', 'coach']).optional(),
  adminNote: z.string().max(1000).optional(), attendanceRecipients: z.array(z.string().min(1).max(100)).max(200).optional(),
  deniedTabs: z.array(z.string().refine(key => tabs.some(([id]) => id === key))).max(tabs.length).optional(),
  reauthPassword: z.unknown().optional(),
}).refine(({ approvalStatus, accountStatus, role, adminNote, attendanceRecipients, deniedTabs }) =>
  approvalStatus !== undefined || accountStatus !== undefined || role !== undefined || adminNote !== undefined || attendanceRecipients !== undefined || deniedTabs !== undefined)

function unauthorized() {
  return NextResponse.json({ error: 'برای ادامه وارد حساب کاربری شوید.' }, { status: 401, headers })
}

export async function GET(req: NextRequest) {
  try {
    const actor = await getSocialAdministrator()
    if (!actor) return unauthorized()
    const { searchParams } = req.nextUrl
    const status = searchParams.get('status') ?? undefined
    const search = searchParams.get('search')?.trim().slice(0, 100)
    const size = searchParams.has('page') ? 50 : 200
    const page = Number(searchParams.get('page') ?? 0)
    if (!Number.isSafeInteger(page) || page < 0 || page > 100000) return NextResponse.json({ error: 'صفحه نامعتبر است.' }, { status: 422, headers })
    const where: Prisma.UserWhereInput = {
      ...(status ? { approvalStatus: status } : {}),
      ...(search ? { OR: [
        { username: { contains: search, mode: 'insensitive' } },
        { displayName: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search.replace(/[۰-۹٠-٩]/g, c => String(c.charCodeAt(0) % 16)) } },
        { email: { contains: search, mode: 'insensitive' } },
      ] } : {}),
    }
    const users = await db.user.findMany({ where, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], skip: page * size, take: size + 1, select: userSelect })
    return NextResponse.json({ users: users.slice(0, size).map(({ profileData, ...user }) => ({
      ...user, profileData: profileData && typeof profileData === 'object' && !Array.isArray(profileData)
        ? { attendanceRecipients: profileData.attendanceRecipients } : {},
    })), hasMore: users.length > size, viewerId: actor.id, viewerCanAssignAdmin: actor.canAssignAdmin }, { headers })
  } catch (error) {
    return governanceResponse(error) ?? NextResponse.json({ users: [], error: 'دریافت کاربران انجام نشد.' }, { status: 503, headers })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const actor = await getSocialAdministrator()
    if (!actor) return unauthorized()
    const result = update.safeParse(await req.json().catch(() => null))
    if (!result.success) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 422, headers })
    const { id, approvalStatus, accountStatus, role, adminNote, attendanceRecipients, deniedTabs, reauthPassword } = result.data
    if (id === actor.id) throw new GovernanceError('SELF_ACTION')
    const proof = await verifyCurrentPassword(actor.id, 'social', reauthPassword)
    const user = await db.$transaction(async (tx) => {
      const currentActor = await assertSocialAdministrator(actor.id, tx)
      await proof.assertCurrent({ social: tx })
      const target = await tx.user.findUnique({
        where: { id }, select: { role: true, isSuperuser: true, isActive: true, accountStatus: true, approvalStatus: true, profileData: true, deniedTabs: true },
      })
      if (!target) return null
      if (target.isSuperuser || (!currentActor.canAssignAdmin && (target.role === 'admin' || role === 'admin'))) throw new GovernanceError('FORBIDDEN')
      const nextRole = role ?? target.role
      if (isPrivilegedSocialRole(nextRole) && (role !== undefined || accountStatus === 'active' || attendanceRecipients !== undefined)
        && !await hasLevelTwo(id)) throw new GovernanceError('TARGET_L2_REQUIRED')
      if (target.role === 'admin' && target.isActive && target.accountStatus === 'active'
        && (nextRole !== 'admin' || (accountStatus !== undefined && accountStatus !== 'active'))) await requireAlternateSocialAdmin(tx, id)

      const profile = target.profileData
      const previous = profile && typeof profile === 'object' && !Array.isArray(profile) ? profile as Prisma.InputJsonObject : {}
      const changed = await tx.user.update({
        where: { id }, data: {
          approvalStatus, accountStatus, role, adminNote,
          deniedTabs: deniedTabs && [...new Set(deniedTabs)],
          ...(approvalStatus === 'approved' ? { reviewedAt: new Date() } : {}),
          ...(attendanceRecipients !== undefined ? { profileData: { ...previous, attendanceRecipients: [...new Set(attendanceRecipients)] } } : {}),
        }, select: { id: true, role: true, approvalStatus: true, accountStatus: true },
      })
      await tx.governanceAudit.create({ data: {
        actorId: actor.id, targetId: id, action: 'SOCIAL_USER_UPDATE', details: {
          before: { role: target.role, approvalStatus: target.approvalStatus, accountStatus: target.accountStatus },
          after: { role: changed.role, approvalStatus: changed.approvalStatus, accountStatus: changed.accountStatus },
          ...(deniedTabs ? { previousDeniedTabs: target.deniedTabs, deniedTabs: [...new Set(deniedTabs)] } : {}),
          recipientsChanged: attendanceRecipients !== undefined, noteChanged: adminNote !== undefined,
        },
      } })
      return changed
    }, { isolationLevel: 'Serializable' })
    return user ? NextResponse.json({ user }, { headers }) : NextResponse.json({ error: 'کاربر پیدا نشد.' }, { status: 404, headers })
  } catch (error) {
    return governanceResponse(error) ?? NextResponse.json({ error: 'ثبت تغییرات انجام نشد.' }, { status: 500, headers })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const actor = await getSocialAdministrator()
    if (!actor) return unauthorized()
    const id = req.nextUrl.searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'شناسهٔ کاربر لازم است.' }, { status: 422, headers })
    if (id === actor.id) throw new GovernanceError('SELF_ACTION')
    const body = await req.json().catch(() => null)
    const proof = await verifyCurrentPassword(actor.id, 'social', body?.reauthPassword)
    const deleted = await db.$transaction(async (tx) => {
      const currentActor = await assertSocialAdministrator(actor.id, tx)
      await proof.assertCurrent({ social: tx })
      const target = await tx.user.findUnique({ where: { id }, select: { isSuperuser: true, role: true, isActive: true, accountStatus: true } })
      if (!target) return false
      if (target.isSuperuser || (target.role === 'admin' && !currentActor.canAssignAdmin)) throw new GovernanceError('FORBIDDEN')
      if (target.role === 'admin' && target.isActive && target.accountStatus === 'active') await requireAlternateSocialAdmin(tx, id)
      await tx.user.delete({ where: { id } })
      await tx.governanceAudit.create({ data: { actorId: actor.id, targetId: id, action: 'SOCIAL_USER_DELETE', details: { role: target.role } } })
      return true
    }, { isolationLevel: 'Serializable' })
    return deleted ? NextResponse.json({ ok: true }, { headers }) : NextResponse.json({ error: 'کاربر پیدا نشد.' }, { status: 404, headers })
  } catch (error) {
    return governanceResponse(error) ?? NextResponse.json({ error: 'حذف کاربر انجام نشد.' }, { status: 500, headers })
  }
}
