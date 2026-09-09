import { requireAuth } from '@/lib/current-user'
import {
  ComingSoon,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  PageShell,
} from '@atlas/ui'
import { sampleAppointments } from '@/lib/sample-data'

export const metadata = { title: 'نوبت‌دهی آنلاین' }

export default async function AppointmentsPage() {
  await requireAuth()
  return (
    <PageShell
      title="نوبت‌دهی آنلاین"
      description="لینک اختصاصی نوبت‌دهی برای موکلین، با تأیید وکیل و یادآوری پیامکی"
      comingSoon
      expectedSprint="۲"
    >
      <ComingSoon
        variant="overlay"
        title="نوبت‌دهی آنلاین"
        expectedSprint="۲"
        icon="calendar-add"
        description="موکل از طریق لینک اختصاصی شما زمان آزاد را می‌بیند و نوبت می‌گیرد؛ شما تأیید می‌کنید و یادآوری پیامکی خودکار ارسال می‌شود."
        bullets={[
          'لینک عمومی نوبت‌دهی، متصل به صفحه‌ی رزومه‌ی شما',
          'تعریف بازه‌های آزاد هفتگی و تعطیلات',
          'سه حالت مشاوره: حضوری، تلفنی، تصویری',
          'یادآوری پیامکی به موکل و ثبت خودکار در تقویم وکیل',
        ]}
      >
        <Card>
          <CardHeader><CardTitle>نوبت‌های ثبت‌شده</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>موکل</TableHead><TableHead>موبایل</TableHead><TableHead>تاریخ</TableHead>
                  <TableHead>ساعت</TableHead><TableHead>نوع</TableHead><TableHead>وضعیت</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sampleAppointments.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="text-sm font-medium">{a.client}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{a.mobile}</TableCell>
                    <TableCell className="text-xs">{a.date}</TableCell>
                    <TableCell className="text-xs">{a.time}</TableCell>
                    <TableCell><Badge variant="secondary" appearance="light" size="sm">{a.mode}</Badge></TableCell>
                    <TableCell><Badge variant={a.status === 'تأییدشده' ? 'success' : 'warning'} appearance="light" size="sm">{a.status}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </ComingSoon>
    </PageShell>
  )
}
