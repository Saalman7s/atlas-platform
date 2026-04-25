import { ReactNode } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { DashboardLayout } from '@/components/layouts/dashboard-layout'

export default async function Layout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies()
  const token = cookieStore.get('personnel_token')
  
  if (!token) redirect('/login')

  return <DashboardLayout>{children}</DashboardLayout>
}
