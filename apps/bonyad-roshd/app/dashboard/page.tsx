import { branding } from '@/config/branding'
import { PageHeader, SectionCard } from '@atlas/ui'

export default function DashboardPage() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <PageHeader
        title={branding.name}
        description="اسکلت سامانه آماده است. ماژول‌ها و صفحه‌های عملیاتی در فازهای بعدی اضافه می‌شوند."
      />
      <SectionCard title="پیشخوان" description="خلاصهٔ وضعیت سامانه">
        <p className="text-muted-foreground">
          ماژول‌های عملیاتی در فازهای بعدی اضافه می‌شوند.
        </p>
      </SectionCard>
    </div>
  )
}