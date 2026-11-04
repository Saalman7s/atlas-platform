import { ReactNode } from 'react'
import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import { DashboardLayout } from '@/components/layouts/dashboard-layout'
import { getSignInBlock } from '@/lib/personnel/attendance'
import { isCreditModuleEnabled } from '@/lib/credit-module'

export default async function Layout({ children }: { children: ReactNode }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  // session سی‌روزهٔ فردی که در لیست غیبت جدید غایب شده، در اولین درخواست داشبورد بسته می‌شود؛
  // signOut سمت کلاینت در صفحهٔ لاگین انجام می‌شود (proxy.ts این مسیر را با session باز رد نمی‌کند)
  const block = await getSignInBlock({ id: session.user.id, role: session.user.actualRole ?? session.user.role })
  if (block) redirect(`/login?reason=absent${block.attendanceListDate ? `&date=${encodeURIComponent(block.attendanceListDate)}` : ''}`)

  return <DashboardLayout creditModuleEnabled={await isCreditModuleEnabled()}>{children}</DashboardLayout>
}
