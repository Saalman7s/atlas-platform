// Source: apps/etebar/app/dashboard/layout.tsx:1-22,53
//
// تفاوت‌ها با مرجع: گیت غیبت (`getSignInBlock`)، گیت احراز هویت پرسنل، خواندن
// `x-pathname` و prop ی `creditModuleEnabled` حذف شدند — هیچ‌کدام در این اپ وجود ندارد.
// قفل حساب در زمان ورود چک می‌شود (`lib/auth.ts` → `canSignIn`)، نه این‌جا.
import { ReactNode } from 'react'
import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import { DashboardLayout } from '@/components/layouts/dashboard-layout'

export default async function Layout({ children }: { children: ReactNode }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  return <DashboardLayout>{children}</DashboardLayout>
}
