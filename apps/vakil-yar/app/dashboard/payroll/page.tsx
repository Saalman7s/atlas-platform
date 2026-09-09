import { requireAuth } from '@/lib/current-user'
import {
  ComingSoon,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  PageShell,
} from '@atlas/ui'
import { samplePayroll } from '@/lib/sample-data'

export const metadata = { title: 'حقوق و دستمزد' }

const fa = (n: number) => n.toLocaleString('en-US').replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])

export default async function PayrollPage() {
  await requireAuth()
  return (
    <PageShell title="حقوق و دستمزد" description="محاسبه‌ی حقوق پایه‌ی پرسنل دفتر بر اساس کارکرد" comingSoon expectedSprint="۳">
      <ComingSoon
        variant="overlay"
        title="محاسبه‌ی حقوق پایه"
        expectedSprint="۳"
        icon="wallet"
        description="محاسبه‌ی حقوق پایه بر اساس حضور و غیاب. ماژول کامل حقوق‌ودستمزد (بیمه، مالیات، کارانه) خارج از دامنه‌ی این قرارداد است."
        bullets={[
          'محاسبه‌ی خودکار از داده‌ی حضور و غیاب',
          'کسورات و مزایای دستی',
          'فیش حقوقی قابل چاپ با سربرگ دفتر',
        ]}
      >
        <Card>
          <CardHeader><CardTitle>حقوق شهریور ۱۴۰۵</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>نام</TableHead><TableHead>سمت</TableHead><TableHead>حقوق پایه</TableHead>
                  <TableHead>مزایا</TableHead><TableHead>کسورات</TableHead><TableHead className="text-end">خالص</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {samplePayroll.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="text-sm font-medium">{p.name}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{p.role}</TableCell>
                    <TableCell className="text-xs">{fa(p.base)}</TableCell>
                    <TableCell className="text-xs">{fa(p.bonus)}</TableCell>
                    <TableCell className="text-xs">{fa(p.deduction)}</TableCell>
                    <TableCell className="text-end text-sm font-medium">{fa(p.base + p.bonus - p.deduction)} ریال</TableCell>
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
