import { z } from 'zod'
import { getServerSession } from 'next-auth'
import { NextRequest, NextResponse } from 'next/server'
import { authOptions } from '@/bonyad/lib/auth'
import { db } from '@/bonyad/lib/db'
import { canManageMemberships, fromHostingRole, listAccessibleOrganizations } from '@/bonyad/lib/hosting/access'

const updateSchema = z.object({
  role: z.enum(['tenant-admin', 'operator', 'personnel']).optional(),
  active: z.boolean().optional(),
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
      return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
    }
    if (!(await canManageMemberships(session.user, membership.organizationId))) {
      return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
    }
  } catch {
    return NextResponse.json({ error: 'ACCOUNT_INACTIVE' }, { status: 401 })
  }

  let updated
  try {
    updated = await db.$transaction(async (transaction) => {
      const current = await transaction.organizationMembership.findUnique({
        where: { id: membership.id },
        select: { id: true, organizationId: true, userId: true, role: true, active: true },
      })
      if (!current) throw new Error('MEMBERSHIP_NOT_FOUND')
      const nextRole = parsed.data.role ? fromHostingRole(parsed.data.role) : current.role
      const nextActive = parsed.data.active ?? current.active
      const removesAdmin = current.active && current.role === 'ADMIN' && (!nextActive || nextRole !== 'ADMIN')
      if (removesAdmin) {
        const otherAdmins = await transaction.organizationMembership.count({
          where: {
            organizationId: current.organizationId,
            active: true,
            role: 'ADMIN',
            userId: { not: current.userId },
          },
        })
        if (otherAdmins === 0) throw new Error('LAST_ACTIVE_ADMIN')
      }

      return transaction.organizationMembership.update({
        where: { id: current.id },
        data: { role: nextRole, active: nextActive },
        select: { id: true, organizationId: true, userId: true, role: true, active: true },
      })
    }, { isolationLevel: 'Serializable' })
  } catch (cause) {
    if (cause instanceof Error && cause.message === 'LAST_ACTIVE_ADMIN') {
      return NextResponse.json({ error: 'آخرین مدیر فعال مجموعه را نمی‌توان غیرفعال یا تنزل داد' }, { status: 409 })
    }
    if (typeof cause === 'object' && cause !== null && 'code' in cause && cause.code === 'P2034') {
      return NextResponse.json({ error: 'تغییر هم‌زمان عضویت رخ داد؛ دوباره تلاش کنید' }, { status: 409 })
    }
    throw cause
  }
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
