import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import ExploreFeed from './explore-feed'

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) redirect('/login')
  const organization = session.user.organizationId
    ? await db.organization.findUnique({ where: { id: session.user.organizationId }, select: { name: true } })
    : null
  const isAdmin = session.user.role === 'ADMIN' || session.user.role === 'SUPER_ADMIN'
  return <ExploreFeed viewerId={session.user.id} organizationName={organization?.name || 'رشدانه'} isAdmin={isAdmin} />
}
