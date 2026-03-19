import { Container } from '@/components/common/container'
import { StatsCard } from '@/components/dashboard/stats-card'
import { WelcomeCard } from '@/components/dashboard/welcome-card'
import { QuickActions } from '@/components/dashboard/quick-actions'

const stats = [
  { title: 'کل پرسنل', value: '۱٬۲۴۰', icon: 'people', variant: 'primary' as const, trend: '+۱۲ این ماه', trendUp: true },
  { title: 'اعتبار تخصیصی', value: '۵.۲ میلیارد', icon: 'wallet', variant: 'success' as const, trend: '+۸٪ رشد', trendUp: true },
  { title: 'اقساط جاری', value: '۳۴۸', icon: 'calendar', variant: 'warning' as const, trend: '۲۳ معوق', trendUp: false },
  { title: 'فروشگاه‌های فعال', value: '۵۶', icon: 'shop', variant: 'info' as const },
]

export default function DashboardPage() {
  return (
    <Container>
      {/* Welcome */}
      <div className="mb-6">
        <WelcomeCard />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-6">
        {stats.map((stat) => (
          <StatsCard key={stat.title} {...stat} />
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-1">
          <QuickActions />
        </div>
      </div>
    </Container>
  )
}
