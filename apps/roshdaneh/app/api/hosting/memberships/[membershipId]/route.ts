import { z } from 'zod'
import { getServerSession } from 'next-auth'
import { NextRequest, NextResponse } from 'next/server'
import { authOptions } from '@/bonyad/lib/auth'
import { db } from '@/bonyad/lib/db'
import { changeOrganizationMembership } from '@/lib/governance/organization-membership'
import { governanceResponse } from '@/lib/governance/errors'
import { canManageMemberships, fromHostingRole, listAccessibleOrganizations } from '@/bonyad/lib/hosting/access'

const updateSchema = z.object({
  role: z.enum(['tenant-admin', 'operator', 'personnel']).optional(),
  active: z.boolean().optional(),
  reauthPassword: z.unknown().optional(),
}).refine((value) => value.role !== undefined || value.active !== undefined)

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ membershipId: string }> },
) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 })

  const parsed = updateSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'درخواست نامعتبر است' }, { status: 400 })

  const { membershipId } = await context.params
  const membership = await db.organizationMembership.findUnique({
    where: { id: membershipId },
    select: { id: true, organizationId: true, userId: true, role: true, active: true },
  })
  if (!membership) return NextResponse.json({ error: 'عضویت پیدا نشد' }, { status: 404 })

  try {
    const organizations = await listAccessibleOrganizations(session.user)
    if (!organizations.some((organization) => organization.id === membership.organizationId)) {
      return NextResponse.json({ error: 'عضویت پیدا نشد' }, { status: 404 })
    }
    if (!(await canManageMemberships(session.user, membership.organizationId))) {
      return NextResponse.json({ error: 'عضویت پیدا نشد' }, { status: 404 })
    }
  } catch {
    return NextResponse.json({ error: 'ACCOUNT_INACTIVE' }, { status: 401 })
  }

  let updated
  try {
    updated = await changeOrganizationMembership({ actorId: session.user.id, organizationId: membership.organizationId, targetId: membership.userId,
      password: parsed.data.reauthPassword, assignment: { role: parsed.data.role ? fromHostingRole(parsed.data.role) : undefined, active: parsed.data.active },
    })
  } catch (error) {
    return governanceResponse(error) ?? NextResponse.json({ error: 'تغییر عضویت انجام نشد.' }, { status: 500 })
  }
  if (!updated) return NextResponse.json({ error: 'عضویت پیدا نشد.' }, { status: 404 })

  return NextResponse.json({
    membership: {
      id: updated.id,
      tenantId: updated.organizationId,
      userId: updated.userId,
      role: updated.role,
      active: updated.active,
    },
  })
}
