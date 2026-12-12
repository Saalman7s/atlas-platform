import { redirect } from 'next/navigation'

export default function RootDashboardLayout() {
  redirect('/dashboard/hosting/overview')
}
