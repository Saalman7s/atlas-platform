import { redirect } from 'next/navigation'
import { getBonyadSession } from '@/lib/session'
import { HostingShell } from '@/components/hosting/hosting-shell'
import { AuthSessionProvider } from '@/components/providers/session-provider'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getBonyadSession()
  if (!session) redirect('/login')

  return (
    <AuthSessionProvider session={session}>
      <HostingShell>
        <main className="min-h-full" role="main">
          {children}
        </main>
      </HostingShell>
    </AuthSessionProvider>
  )
}
