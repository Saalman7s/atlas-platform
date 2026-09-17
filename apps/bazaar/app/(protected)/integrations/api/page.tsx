// فاز ۲۴ (docs/bazaar/features/accounting-suite.md بخش ۶) — کلید API و وب‌هوک.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { PageShell, ComingSoon, SampleDataNotice, Card, CardHeader, CardHeading, CardContent, Badge } from '@atlas/ui'

export const metadata = { title: 'کلید API و وب‌هوک | بازار' }

const WEBHOOK_EVENTS = ['invoice.created', 'payment.received', 'stock.changed', 'journal.posted']

export default async function ApiIntegrationsPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <PageShell title="کلید API و وب‌هوک" description="REST نسخه‌دار به‌ازای سازمان، با صف و idempotency" comingSoon expectedSprint="۲۴">
      <ComingSoon
        variant="overlay"
        title="API عمومی و وب‌هوک"
        expectedSprint="۲۴"
        icon="key-square"
        description="REST با کلید به‌ازای سازمان، نسخه‌دار (/api/v1/...)، محدود به دامنهٔ دسترسی، به‌همراه وب‌هوک روی رویدادهای اصلی — صف، تلاش مجدد و idempotency key از روز اول."
        bullets={[
          'کلید API مستقل به‌ازای هر سازمان با دامنهٔ دسترسی (scope)',
          'وب‌هوک روی رویدادهای invoice.created، payment.received، stock.changed، journal.posted',
          'صف ارسال با تلاش مجدد و idempotency key',
        ]}
      >
        <div className="space-y-3">
          <SampleDataNotice expectedSprint="۲۴" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader><CardHeading>کلید API (نمونه)</CardHeading></CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">کلید فعال</span>
                  <span className="font-mono text-xs">bzr_live_••••••••3f9a</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">نسخه</span>
                  <span className="font-mono text-xs">v1</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">دامنهٔ دسترسی</span>
                  <Badge variant="secondary" appearance="light" size="sm">فقط‌خواندنی</Badge>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardHeading>رویدادهای وب‌هوک</CardHeading></CardHeader>
              <CardContent>
                <ul className="flex flex-wrap gap-2">
                  {WEBHOOK_EVENTS.map((event) => (
                    <li key={event}>
                      <Badge variant="outline" size="sm" className="font-mono">{event}</Badge>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </ComingSoon>
    </PageShell>
  )
}
