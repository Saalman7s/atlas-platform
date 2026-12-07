import Link from 'next/link'
import { Container, Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'

const sections = [
  ['دوره‌ها', 'events'], ['میهمانان', 'guests'], ['وسایل نقلیه', 'vehicles'],
  ['پذیرش', 'reception'], ['تردد', 'gate'], ['امانات', 'deposits'],
  ['خادمان', 'khadems'], ['گزارش‌ها', 'reports'], ['نظرسنجی', 'survey'],
]

export default function HostingOverviewPage() {
  return (
    <Container className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">داشبورد میزبان</h1>
        <p className="mt-2 text-sm text-muted-foreground">مدیریت میزبانی، دوره‌ها و عملیات مجموعه از یک ماژول مستقل.</p>
      </div>
      <Card>
        <CardHeader><CardTitle>بخش‌های میزبان</CardTitle></CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {sections.map(([label, slug]) => <Link key={slug} href={`/dashboard/hosting/${slug}`} className="rounded-lg border p-4 text-sm font-medium transition-colors hover:border-primary hover:bg-primary/5">{label}<span className="mt-1 block text-xs font-normal text-muted-foreground">ورود به بخش {label}</span></Link>)}
        </CardContent>
      </Card>
    </Container>
  )
}
