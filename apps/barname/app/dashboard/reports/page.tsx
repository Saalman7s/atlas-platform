// Source: `apps/etebar/app/dashboard/reports/financial/page.tsx:1-45` (`Container`/`Toolbar`
// shell) — this card's own addition: a hub that links to the two reports below instead of a
// third data view of its own. `app/dashboard/admin/**` (card 11) has no equivalent hub, each
// admin page stands alone; this card's copy table explicitly asks for one here because there are
// two sibling reports under the same `/dashboard/reports` menu heading (`config/menu.ts`).
//
// Role gate: `requireReportViewer` (`_lib/report-access.ts`) — `SYSTEM_ADMIN`/`HQ_EXPERT` only
// (§ت۹); `ISSUER`/`CITY_AGENT` never reach this page at all.
import Link from 'next/link'
import { Card, CardContent, Container, KeenIcon, Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { requireReportViewer } from './_lib/report-access'

const REPORT_TILES = [
  {
    href: '/dashboard/reports/monthly',
    icon: 'chart-line-up-2',
    title: 'تفکیک ماهانه‌ی شهرها',
    description: 'تعداد، تعداد قلم، جمع ریالی، تحویل‌شده و کسری/مفقودی — به تفکیک شهر مقصد و ماه شمسی',
  },
  {
    href: '/dashboard/reports/settlement',
    icon: 'calculator',
    title: 'تسویه‌ی نمایندگی',
    badge: 'نمونه',
    description: 'جمع ناخالص، کارمزد و خالص هر نمایندگی‌شهر — فرمول واقعی هنوز قرارداد نشده (ا۲)',
  },
] as const

export default async function ReportsHubPage() {
  // Only the role gate matters on this page — it has no query of its own to scope by carrierId.
  await requireReportViewer()

  return (
    <Container>
      <Toolbar>
        <ToolbarHeading>
          <ToolbarTitle>گزارش‌ها</ToolbarTitle>
          <p className="text-sm text-muted-foreground">گزارش‌های تجمیعی بارنامه‌ها — ویژه‌ی مدیر سامانه و کارشناس دفتر مرکزی</p>
        </ToolbarHeading>
      </Toolbar>

      <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
        {REPORT_TILES.map((tile) => (
          <Link key={tile.href} href={tile.href} className="block">
            <Card className="h-full transition-colors hover:border-primary/50">
              <CardContent className="p-5 flex flex-col gap-3.5">
                <div className="flex items-center justify-between">
                  <div className="size-10 rounded-xl flex items-center justify-center text-primary bg-primary/10">
                    <KeenIcon icon={tile.icon} className="text-xl" />
                  </div>
                  {'badge' in tile && (
                    <span className="text-xs font-medium text-warning bg-warning/10 rounded-md px-2 py-1">{tile.badge}</span>
                  )}
                </div>
                <div>
                  <p className="text-base font-semibold text-mono mb-1">{tile.title}</p>
                  <p className="text-sm text-muted-foreground">{tile.description}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </Container>
  )
}
