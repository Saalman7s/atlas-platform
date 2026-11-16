// Source: apps/bazaar/app/(protected)/inventory/discrepancies/page.tsx
//   (گارد سمت سرور + Container + Toolbar + List)
// فاز ۲۷ کارت ۲۴ (Q31=الف، Q31-ج) — صفحهٔ «پارتی و انقضا».
//
// گیت: عیناً همان صفحهٔ دفتر مغایرت — لایهٔ دوم روی `requireAdmin` مسیرهای
// `/api/batches*`، تا کاربر غیرمجاز صفحهٔ خالی نبیند بلکه به `/pos` برگردد.
//
// 🔴 Q37=الف: خاموش‌بودن `featureTracing` این صفحه را از **منو** برمی‌دارد، نه از
// وجود. اگر مدیری آدرس را مستقیم باز کند، داده‌اش را می‌بیند — «پنهان، نه حذف»
// دقیقاً همین است و این‌جا هیچ redirect ای بر پایهٔ آن پرچم گذاشته نمی‌شود.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { Container } from '@atlas/ui'
import { BatchesToolbar } from './components/batches-toolbar'
import { NearExpiryList } from './components/near-expiry-list'

export const metadata = { title: 'پارتی و انقضا | بازار' }

export default async function BatchesPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <BatchesToolbar />
      <NearExpiryList />
    </Container>
  )
}
