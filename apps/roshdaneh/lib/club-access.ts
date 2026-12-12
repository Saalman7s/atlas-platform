import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export type Viewer = { id: string; isSuperuser: boolean; role: string }

export async function getViewer(): Promise<Viewer | null> {
  const session = await getServerSession(authOptions)
  const id = session?.user?.id
  if (!id) return null
  const user = await db.user.findUnique({ where: { id }, select: { isSuperuser: true, role: true } })
  if (!user) return null
  return { id, isSuperuser: user.isSuperuser, role: user.role }
}

export function canManageClub(viewer: Viewer, club: { managerId: string | null }) {
  return viewer.isSuperuser || club.managerId === viewer.id
}
