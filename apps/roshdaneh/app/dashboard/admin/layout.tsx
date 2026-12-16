import { redirect } from 'next/navigation'
import { getSocialAdministrator } from '@/lib/governance/social-admin'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getSocialAdministrator().catch(() => null)
  if (!admin) redirect('/dashboard/access-denied')
  return children
}
