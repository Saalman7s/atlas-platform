import { branding } from '@/config/branding'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'

export default function DashboardPage() {
  return (
    <div className="container mx-auto p-6">
      <Card>
        <CardHeader>
          <CardTitle>{branding.name}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            اسکلت سامانه آماده است. ماژول‌ها و صفحه‌های عملیاتی در فازهای بعدی اضافه می‌شوند.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
