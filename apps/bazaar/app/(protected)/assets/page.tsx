// Source: apps/bazaar/app/(protected)/periods/page.tsx (shell) — گارد سمت سرور
// فاز ۲۱ — دفتر دارایی ثابت.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { Container } from '@atlas/ui'
import { AssetsToolbar } from './components/assets-toolbar'
import { AssetList } from './components/asset-list'

export const metadata = { title: 'دفتر دارایی ثابت | بازار' }

export default async function AssetsPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <AssetsToolbar />
      <AssetList />
    </Container>
  )
}
