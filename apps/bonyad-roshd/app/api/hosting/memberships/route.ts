import { getServerSession } from 'next-auth'
import { NextRequest, NextResponse } from 'next/server'
import { authOptions } from '@/lib/auth'
import { z } from 'zod'
import { db, Role } from '@/lib/db'
import { canManageMemberships, fromHostingRole, listAccessibleOrganizations, toHostingRole } from '@/lib/hosting/access'

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 })
  }

  const tenantId = request.nextUrl.searchParams.get('tenantId')
  if (!tenantId) return NextResponse.json({ error: 'tenantId الزامی است' }, { status: 400 })

  let canManage: boolean
  let memberships
  if (session.user.actualRole === Role.SUPER_ADMIN) {
    const organization = await db.organization.findFirst({ where: { id: tenantId, active: true }, select: { id: true } })
    if (!organization) return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
    canManage = true
    memberships = await db.organizationMembership.findMany({
      where: { organizationId: tenantId },
      select: { id: true, organizationId: true, userId: true, role: true, active: true, user: { select: { name: true, email: true } } },
      orderBy: { createdAt: 'asc' },
    })
  } else {
    const ownMembership = await db.organizationMembership.findUnique({
      where: { userId_organizationId: { userId: session.user.id, organizationId: tenantId } },
      select: { id: true, organizationId: true, userId: true, role: true, active: true, user: { select: { name: true, email: true, isActive: true } }, organization: { select: { active: true } } },
    })
    if (!ownMembership?.active || !ownMembership.user.isActive || !ownMembership.organization.active) {
      return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
    }
    canManage = ownMembership.role === Role.ADMIN
    memberships = canManage
      ? await db.organizationMembership.findMany({
          where: { organizationId: tenantId },
          select: { id: true, organizationId: true, userId: true, role: true, active: true, user: { select: { name: true, email: true } } },
          orderBy: { createdAt: 'asc' },
        })
      : [ownMembership]
  }

  return NextResponse.json({
    memberships: memberships.map((membership) => ({
      id: membership.id,
      tenantId: membership.organizationId,
      userId: membership.userId,
      role: toHostingRole(membership.role),
      active: membership.active,
      displayName: membership.user.name,
      email: membership.user.email,
    })),
    canManage,
  })
}

const createMembershipSchema = z.object({
  tenantId: z.string().min(1),
  email: z.string().trim().email(),
  role: z.enum(['tenant-admin', 'operator', 'personnel']),
})

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 })

  const parsed = createMembershipSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'درخواست نامعتبر است' }, { status: 400 })
  const { tenantId, email, role } = parsed.data

  try {
    const organizations = await listAccessibleOrganizations(session.user)
    if (!organizations.some((organization) => organization.id === tenantId)) {
      return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
    }
    if (!(await canManageMemberships(session.user, tenantId))) {
      return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
    }
  } catch {
    return NextResponse.json({ error: 'ACCOUNT_INACTIVE' }, { status: 401 })
  }

  const user = await db.user.findUnique({ where: { email }, select: { id: true, isActive: true } })
  if (!user?.isActive) return NextResponse.json({ error: 'کاربر فعال پیدا نشد' }, { status: 404 })

  const nextRole = fromHostingRole(role)
  let membership
  try {
    membership = await db.$transaction(async (transaction) => {
      const existing = await transaction.organizationMembership.findUnique({
        where: { userId_organizationId: { userId: user.id, organizationId: tenantId } },
        select: { role: true, active: true },
      })
      if (existing?.active && existing.role === 'ADMIN' && nextRole !== 'ADMIN') {
        const otherAdmins = await transaction.organizationMembership.count({
          where: {
            organizationId: tenantId,
            active: true,
            role: 'ADMIN',
            userId: { not: user.id },
          },
        })
        if (otherAdmins === 0) throw new Error('LAST_ACTIVE_ADMIN')
      }

      return transaction.organizationMembership.upsert({
        where: { userId_organizationId: { userId: user.id, organizationId: tenantId } },
        update: { role: nextRole, active: true },
        create: { userId: user.id, organizationId: tenantId, role: nextRole, active: true },
        select: { id: true, organizationId: true, userId: true, role: true, active: true },
      })
    }, { isolationLevel: 'Serializable' })
  } catch (cause) {
    if (cause instanceof Error && cause.message === 'LAST_ACTIVE_ADMIN') {
      return NextResponse.json({ error: 'آخرین مدیر فعال مجموعه را نمی‌توان تنزل داد' }, { status: 409 })
    }
    if (typeof cause === 'object' && cause !== null && 'code' in cause && cause.code === 'P2034') {
      return NextResponse.json({ error: 'تغییر هم‌زمان عضویت رخ داد؛ دوباره تلاش کنید' }, { status: 409 })
    }
    throw cause
  }

  return NextResponse.json({
    membership: {
      id: membership.id,
      tenantId: membership.organizationId,
      userId: membership.userId,
      role: toHostingRole(membership.role),
      active: membership.active,
      email,
    },
  })
}
