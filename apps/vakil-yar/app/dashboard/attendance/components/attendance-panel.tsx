'use client'

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Button,
  KeenIcon,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  SampleDataNotice,
  comingSoonToast,
  StatTile,
} from '@atlas/ui'
import { sampleAttendance, sampleAttendanceToday } from '@/lib/sample-data'

const toFa = (n: number | string) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])

export function AttendancePanel() {
  return (
    <div className="space-y-5">
      <SampleDataNotice expectedSprint="۳" />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="حاضرین امروز" value="۲ نفر" tone="success" />
        <StatTile label="مرخصی" value="۱ نفر" tone="warning" />
        <StatTile label="تأخیر ماه" value="۹ مورد" tone="warning" />
        <StatTile label="مجموع ساعت کارکرد ماه" value="۷۲۸:۳۰" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>وضعیت امروز — ۱۹ شهریور ۱۴۰۵</CardTitle>
            <Button size="sm" variant="outline" onClick={() => comingSoonToast('ثبت ورود/خروج', 3)}>
              <KeenIcon icon="entrance-right" /> ثبت ورود
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {sampleAttendanceToday.map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                <div>
                  <p className="text-sm font-medium">{a.name}</p>
                  <p className="text-xs text-muted-foreground">ورود {a.checkIn} · خروج {a.checkOut}</p>
                </div>
                <Badge
                  variant={a.status === 'حاضر' ? 'success' : a.status === 'مرخصی' ? 'warning' : 'secondary'}
                  appearance="light" size="sm"
                >
                  {a.status}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>گزارش ماهانه — شهریور ۱۴۰۵</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>نام</TableHead>
                  <TableHead>حضور</TableHead>
                  <TableHead>غیبت</TableHead>
                  <TableHead>مرخصی</TableHead>
                  <TableHead>تأخیر</TableHead>
                  <TableHead>ساعت</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sampleAttendance.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="text-sm font-medium">{a.name}<span className="block text-[11px] text-muted-foreground">{a.role}</span></TableCell>
                    <TableCell className="text-xs">{toFa(a.present)}</TableCell>
                    <TableCell className="text-xs">{toFa(a.absent)}</TableCell>
                    <TableCell className="text-xs">{toFa(a.leave)}</TableCell>
                    <TableCell className="text-xs">{toFa(a.late)}</TableCell>
                    <TableCell className="text-xs whitespace-nowrap">{a.hours}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
