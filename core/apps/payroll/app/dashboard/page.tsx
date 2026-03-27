import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const metadata = { title: 'داشبورد' }

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">داشبورد فیش حقوقی</h1>
      <p className="text-muted-foreground mb-8">خوش آمدید، {session?.user?.name}</p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-xl p-5">
          <div className="text-3xl mb-2">📄</div>
          <h3 className="font-semibold text-lg">فیش‌های حقوقی</h3>
          <p className="text-sm text-muted-foreground mt-1">مدیریت و مشاهده فیش‌ها</p>
          <a href="/dashboard/slips" className="inline-block mt-3 text-sm text-primary hover:underline">
            مشاهده →
          </a>
        </div>

        <div className="bg-card border border-border rounded-xl p-5">
          <div className="text-3xl mb-2">👥</div>
          <h3 className="font-semibold text-lg">پرسنل</h3>
          <p className="text-sm text-muted-foreground mt-1">مدیریت اطلاعات پرسنل</p>
          <a href="/dashboard/personnel" className="inline-block mt-3 text-sm text-primary hover:underline">
            مشاهده →
          </a>
        </div>

        <div className="bg-card border border-border rounded-xl p-5">
          <div className="text-3xl mb-2">📋</div>
          <h3 className="font-semibold text-lg">پیمان‌ها</h3>
          <p className="text-sm text-muted-foreground mt-1">مدیریت پیمان‌های سازمانی</p>
          <a href="/dashboard/contracts" className="inline-block mt-3 text-sm text-primary hover:underline">
            مشاهده →
          </a>
        </div>
      </div>
    </div>
  )
}
