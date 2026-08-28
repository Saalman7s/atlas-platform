// Source: apps/etebar/app/page.tsx — مقصد به /pos عوض شد چون بازار برخلاف mizban/etebar
// صفحات را زیر /dashboard نساخته؛ صفحات فعلی (products/pos/...) مستقیم زیر ریشه‌اند.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'

export default async function Home() {
  const session = await getServerSession(authOptions)
  if (session?.user) {
    redirect('/pos')
  }
  redirect('/login')
}
