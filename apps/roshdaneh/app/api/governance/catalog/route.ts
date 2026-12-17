import { NextResponse } from 'next/server'
import { getClubScope } from '@/bonyad/lib/clubs/access'
import { GovernanceError, governanceResponse } from '@/lib/governance/errors'
import { canManageScopedRoles } from '@/lib/governance/scoped-role-management'
import { permissionCatalog } from '@/lib/governance/catalog'

const headers = { 'Cache-Control': 'private, no-store' }

export async function GET() {
  try {
    const scope = await getClubScope()
    if (!scope || !canManageScopedRoles(scope)) throw new GovernanceError('FORBIDDEN')
    return NextResponse.json({ version: 1, entries: permissionCatalog }, { headers })
  } catch (error) {
    return governanceResponse(error) ?? NextResponse.json({ error: 'کاتالوگ مجوزها در دسترس نیست.' }, { status: 500, headers })
  }
}
