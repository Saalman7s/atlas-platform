import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { hasLevelTwo } from '@/lib/governance/level-two'

export async function GET() {
  const id = (await getServerSession(authOptions))?.user?.id
  if (!id) return Response.json({}, { status: 401 })
  const user = await db.user.findFirst({ where: { id, isActive: true, accountStatus: 'active' },
    select: { deniedTabs: true, role: true, isSuperuser: true } })
  if (!user) return Response.json({}, { status: 403 })
  return Response.json({ denied: user.deniedTabs, admin: (user.isSuperuser || user.role === 'admin') && await hasLevelTwo(id) },
    { headers: { 'Cache-Control': 'private, no-store' } })
}
