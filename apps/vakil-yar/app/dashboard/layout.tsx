// Source: apps/etebar/app/(dashboard)/layout.tsx
import { DashboardLayout as Layout } from '@/components/layouts/dashboard-layout'

export default function RootDashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <Layout>{children}</Layout>
}
