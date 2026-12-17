import { NextResponse } from 'next/server'
import { getClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { GovernanceError, governanceResponse } from '@/lib/governance/errors'
import { canManageScopedRoles } from '@/lib/governance/scoped-role-management'

const headers = { 'Cache-Control': 'private, no-store' }

export async function GET(request: Request) {
  try {
    const scope = await getClubScope()
    if (!scope || !canManageScopedRoles(scope)) throw new GovernanceError('FORBIDDEN')
    const params = new URL(request.url).searchParams
    const search = params.get('search')?.trim().slice(0, 100) ?? ''
    const users = await db.user.findMany({
      where: {
        isActive: true,
        memberships: { some: { organizationId: scope.organizationId, active: true } },
        ...(search ? { OR: [{ name: { contains: search, mode: 'insensitive' } }, { phone: { contains: search } }, { email: { contains: search, mode: 'insensitive' } }] } : {}),
      },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      take: 50,
      select: {
        id: true, name: true, phone: true, email: true, role: true,
        memberships: { where: { organizationId: scope.organizationId, active: true }, select: { role: true } },
        _count: { select: { governanceAssignments: true } },
      },
    })
    return NextResponse.json({ users: users.map(({ memberships, _count, phone, email, ...user }) => ({
      ...user, organizationRole: memberships[0]?.role ?? null, assignmentCount: _count.governanceAssignments,
      phone: phone ? `${phone.slice(0, 3)}***${phone.slice(-2)}` : null,
      email: email ? `${email.slice(0, 2)}***${email.includes('@') ? email.slice(email.indexOf('@')) : ''}` : null,
    })) }, { headers })
  } catch (error) {
    return governanceResponse(error) ?? NextResponse.json({ error: 'فهرست کاربران در دسترس نیست.' }, { status: 500, headers })
  }
}
