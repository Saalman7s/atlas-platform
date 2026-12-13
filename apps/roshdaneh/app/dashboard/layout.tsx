import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { RoshdanehAppShell } from '@/components/roshdaneh/app-shell'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) redirect('/login')

  return <RoshdanehAppShell key={session.user.id} userId={session.user.id} name={session.user.name || undefined}>{children}</RoshdanehAppShell>
}
