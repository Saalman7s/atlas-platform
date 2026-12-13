import { getServerSession } from 'next-auth'
import { NextRequest, NextResponse } from 'next/server'
import { authOptions } from '@/bonyad/lib/auth'
import { z } from 'zod'
import { db } from '@/bonyad/lib/db'
import { changeOrganizationMembership } from '@/lib/governance/organization-membership'
import { governanceResponse } from '@/lib/governance/errors'
import { requireFoundationPermission } from '@/lib/governance/foundation-admin'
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

  if (canManage) {
    try { await requireFoundationPermission(session.user.id, tenantId) }
    catch (error) { return governanceResponse(error) ?? NextResponse.json({ error: 'دسترسی قابل بررسی نیست.' }, { status: 503 }) }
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
  reauthPassword: z.unknown().optional(),
})

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 })

  const parsed = createMembershipSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'درخواست نامعتبر است' }, { status: 400 })
  const { tenantId, identifier, role, reauthPassword } = parsed.data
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

  let membership
  try {
    membership = await changeOrganizationMembership({ actorId: session.user.id, organizationId: tenantId, targetId: user.id,
      password: reauthPassword, assignment: { create: true, role: fromHostingRole(role), active: true },
    })
  } catch (error) {
    return governanceResponse(error) ?? NextResponse.json({ error: 'ثبت عضویت انجام نشد.' }, { status: 500 })
  }
  if (!membership) return NextResponse.json({ error: 'عضویت پیدا نشد.' }, { status: 404 })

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
