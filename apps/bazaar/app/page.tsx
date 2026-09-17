// فاز ۲۴ — از این پس ADMIN/SUPER_ADMIN به داشبورد مالی می‌رود (تلهٔ ۶-۸ سند فاز ۱۷:
// صندوق‌دار نباید داده‌ی مالی ببیند)، بقیه به همان صفحهٔ فروش قبلی.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'

export default async function Home() {
  const session = await getServerSession(authOptions)
  if (session?.user) {
    const role = (session.user as { role?: string } | undefined)?.role
    redirect(role === 'ADMIN' || role === 'SUPER_ADMIN' ? '/dashboard' : '/pos')
  }
  redirect('/login')
}
