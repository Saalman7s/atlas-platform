// Source: الگوی Container/Card مستندشده در docs/core/AGENT_TEMPLATE.md («Container + Toolbar (الگوی هر صفحه)»)
import Link from 'next/link'
import { Container, Card, CardHeader, CardTitle, CardContent, Button } from '@atlas/ui'
import { requireAuth } from '@/lib/current-user'
import { getModuleWidgets } from '@/lib/modules/registry'
import { DashboardOverview } from './components/dashboard-overview'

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
          {user.roleKey ? (
            <p className="text-sm text-muted-foreground">
              نقش: {ROLE_LABELS[user.roleKey] ?? user.roleKey} · طرح: {user.planKey}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">مدیریت پلتفرم — مستقل از هر مؤسسه</p>
          )}
          {/* ویجت‌های ماژول‌ها پایین همین صفحه از registry می‌آیند */}
        </CardContent>
      </Card>

      {/* مدیریت پلتفرم بخش هسته‌ای/غیرقابل‌واگذاری است — نه یک ماژول، به همین دلیل اینجا
          مستقیم چک می‌شود نه از registry (رجوع به PROJECT_CONTEXT §۹). */}
      {user.isPlatformAdmin && (
        <Card>
          <CardHeader>
            <CardTitle>مدیریت رزومه‌های وکلا</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">بررسی و تأیید/رد رزومه‌های ارسال‌شده</p>
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/admin/resume-review">صف بررسی</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* انتشار محتوا (بخش ب) — همان قاعده‌ی هسته‌ای/غیرقابل‌واگذاری بالا */}
      {user.isPlatformAdmin && (
        <Card>
          <CardHeader>
            <CardTitle>مدیریت مقالات وکلا</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">بررسی و تأیید/رد مقالات ارسال‌شده</p>
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/admin/content-review">صف بررسی</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* نمای کلی: KPI، برنامه‌ی امروز، پیشرفت اقدامات و رویدادهای پیش‌رو */}
      {user.roleKey && <DashboardOverview />}

      {/* ویجت‌های ماژول همه tenant-scoped هستند و به صفحه‌های تنانتی لینک می‌دهند، پس
          برای کاربر بدون نقش تنانتی (PlatformAdmin) رندر نمی‌شوند — وگرنه او را به
          صفحه‌ای می‌فرستند که `requireTenantPage()` می‌بندد. همان گیتی که خط بالا
          برای DashboardOverview دارد. کارت‌های مدیریت پلتفرم جدا و صریح رندر می‌شوند. */}
      {user.roleKey && widgets.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {widgets.map((widget) => (
            <widget.Component key={widget.id} />
          ))}
        </div>
      )}
    </Container>
  )
}
