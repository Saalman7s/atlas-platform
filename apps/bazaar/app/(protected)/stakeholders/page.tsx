// فاز ۱۷ گام ۴ — ذی‌نفعان و دفتر سرمایه.
//
// ⚠️ تلهٔ ۶-۸ سند: «سرمایه، آورده و سود فقط ADMIN/SUPER_ADMIN. اپراتور صندوق نباید ببیند
// چه کسی چقدر آورده و چقدر سود گرفته.» گیت سمت سرور، نه فقط مخفی‌کردن آیتم منو.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { Container } from '@atlas/ui'
import { StakeholderList } from './components/stakeholder-list'
import { StakeholdersToolbar } from './components/stakeholders-toolbar'

export const metadata = { title: 'ذی‌نفعان و سرمایه | بازار' }

export default async function StakeholdersPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <StakeholdersToolbar />
      <StakeholderList />
    </Container>
  )
}
