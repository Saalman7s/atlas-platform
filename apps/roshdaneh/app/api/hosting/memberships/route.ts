import { getServerSession } from 'next-auth'
import { NextRequest, NextResponse } from 'next/server'
import { authOptions } from '@/bonyad/lib/auth'
import { z } from 'zod'
import { db } from '@/bonyad/lib/db'
import { normalizeMobile } from '@/bonyad/lib/registration'
import {
  canManageMemberships,
  fromHostingRole,
  listAccessibleOrganizations,
  toHostingRole,
} from '@/bonyad/lib/hosting/access'

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 })
  }

  const tenantId = request.nextUrl.searchParams.get('tenantId')
  if (!tenantId) return NextResponse.json({ error: 'tenantId الزامی است' }, { status: 400 })

  let organizations
  let canManage: boolean
  try {
    organizations = await listAccessibleOrganizations(session.user)
    canManage = await canManageMemberships(session.user, tenantId)
  } catch {
    return NextResponse.json({ error: 'ACCOUNT_INACTIVE' }, { status: 401 })
  }
  if (!organizations.some((organization) => organization.id === tenantId)) {
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
  }

  const memberships = await db.organizationMembership.findMany({
    where: {
      organizationId: tenantId,
      ...(canManage ? {} : { userId: session.user.id }),
    },
    select: {
      id: true,
      organizationId: true,
      userId: true,
      role: true,
      active: true,
      hostingModules: true,
      user: { select: { name: true, email: true, phone: true } },
    },
    orderBy: { createdAt: 'asc' },
  })

  return NextResponse.json({
    memberships: memberships.map((membership) => ({
      id: membership.id,
      tenantId: membership.organizationId,
      userId: membership.userId,
      role: toHostingRole(membership.role),
      active: membership.active,
      displayName: membership.user.name,
      email: membership.user.email,
      phone: membership.user.phone,
      modules: membership.hostingModules,
    })),
    canManage,
  })
}

const createMembershipSchema = z.object({
  tenantId: z.string().min(1),
  identifier: z.string().trim().min(1).max(254),
  role: z.enum(['tenant-admin', 'operator', 'personnel']),
})

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 })

  const parsed = createMembershipSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'درخواست نامعتبر است' }, { status: 400 })
  const { tenantId, identifier, role } = parsed.data
  const isEmail = identifier.includes('@')
  const mobile = isEmail ? null : normalizeMobile(identifier)
  if (isEmail ? !z.string().email().safeParse(identifier).success : !mobile) {
    return NextResponse.json({ error: 'شمارهٔ موبایل یا ایمیل معتبر وارد کنید' }, { status: 422 })
  }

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

  const user = await db.user.findUnique({
    where: isEmail ? { email: identifier } : { phone: mobile! },
    select: { id: true, isActive: true },
  })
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
      identifier,
    },
  })
}
