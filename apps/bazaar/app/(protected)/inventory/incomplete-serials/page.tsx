// Source: apps/bazaar/app/(protected)/inventory/discrepancies/page.tsx
// فاز ۲۷ کارت ۲۴ (Q36=الف) — «سریال‌های ناتمام».
//
// گیت: همان گیت دفتر مغایرت — Q36=الف «تکمیل فقط توسط مدیر»، و خودِ فهرست هم کنار
// «دفتر مغایرت» زیر منوی انبار می‌نشیند. مسیرهای API هم `requireAdmin` دارند؛
// این‌جا لایهٔ دوم است تا کاربر غیرمجاز صفحهٔ خالی نبیند.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { Container } from '@atlas/ui'
import { IncompleteSerialsToolbar } from './components/incomplete-serials-toolbar'
import { IncompleteSerialsList } from './components/incomplete-serials-list'

export const metadata = { title: 'سریال‌های ناتمام | بازار' }

export default async function IncompleteSerialsPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <IncompleteSerialsToolbar />
      <IncompleteSerialsList />
    </Container>
  )
}
