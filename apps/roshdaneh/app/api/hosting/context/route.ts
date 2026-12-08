import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/bonyad/lib/auth'
import { listAccessibleOrganizations } from '@/bonyad/lib/hosting/access'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 })
  }

  let organizations
  try {
    organizations = await listAccessibleOrganizations(session.user)
  } catch {
    return NextResponse.json({ error: 'ACCOUNT_INACTIVE' }, { status: 401 })
  }
  const currentTenantId = organizations.some((item) => item.id === session.user.organizationId)
    ? session.user.organizationId
    : null

  return NextResponse.json({
    tenants: organizations.map((organization) => ({
      id: organization.id,
      name: organization.name,
      slug: organization.slug,
      active: organization.active,
    })),
    currentTenantId,
  })
}
