import { requireAuth } from '@/lib/current-user'
import { getDashboardData } from '@/lib/dashboard/get-dashboard-data'

export default async function DashboardPage() {
  const user = await requireAuth()
  const data = await getDashboardData(user)

  return (
    <div className="p-6 space-y-3">
      <h1 className="text-2xl font-bold">داشبورد MVP</h1>
      <div>کاربر: {data.user.name}</div>
      <div>پرسنل فعال: {data.kpis.personnel}</div>
      <div>تأمین‌کنندگان: {data.kpis.suppliers}</div>
      <div>قراردادها: {data.kpis.contracts}</div>
      <div>درخواست‌های اعتبار: {data.kpis.requests}</div>
      <div>مانده اقساط: {data.kpis.installments.remainingAmount}</div>
    </div>
  )
}
