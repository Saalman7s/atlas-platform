import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { HostingShell } from '@/components/hosting/hosting-shell'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  return (
    <HostingShell>
      <main className="min-h-full" role="main">
        {children}
      </main>
    </HostingShell>
  )
}
