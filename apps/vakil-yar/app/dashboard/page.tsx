// Source: الگوی Container/Card مستندشده در docs/core/AGENT_TEMPLATE.md («Container + Toolbar (الگوی هر صفحه)»)
import { Container, Card, CardHeader, CardTitle, CardContent } from '@atlas/ui'
import { requireAuth } from '@/lib/current-user'
import { getModuleWidgets } from '@/lib/modules/registry'

const ROLE_LABELS: Record<string, string> = {
  TRAINEE: 'وکیل کارآموز',
  INDEPENDENT: 'وکیل مستقل',
  SUPERVISOR: 'وکیل سرپرست',
  STAFF: 'کارمند',
}

export default async function DashboardPage() {
  const user = await requireAuth()
  // ویجت‌های داشبورد از registry ماژول‌ها می‌آیند — نه لیست ثابت این صفحه.
  const widgets = getModuleWidgets()

  return (
    <Container className="space-y-5 py-5">
      <Card>
        <CardHeader>
          <CardTitle>خوش آمدید، {user.name}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            نقش: {ROLE_LABELS[user.roleKey] ?? user.roleKey} · طرح: {user.tier}
          </p>
          {/* TODO: ماژول‌های پرونده/تقویم/مالی در S1-E..S1-F اضافه می‌شوند */}
        </CardContent>
      </Card>

      {widgets.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {widgets.map((widget) => (
            <widget.Component key={widget.id} />
          ))}
        </div>
      )}
    </Container>
  )
}
