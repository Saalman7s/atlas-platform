'use client'

import { useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, Badge, Button, Checkbox, Input, Label, KeenIcon,
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetBody, SheetFooter, SheetTrigger,
  SampleDataNotice, comingSoonToast,
} from '@atlas/ui'

// فهرست قابلیت‌های قابل‌واگذاری — در تکمیل S1-G از موتور @atlas/entitlements خوانده می‌شود
const GRANTABLE = [
  { group: 'تقویم و نوبت', items: [
    { key: 'calendar.view', label: 'مشاهده‌ی تقویم دفتر' },
    { key: 'appointment.create', label: 'ثبت نوبت مشاوره' },
  ]},
  { group: 'پرونده', items: [
    { key: 'case.view.office', label: 'مشاهده‌ی پرونده‌های دفتر' },
    { key: 'case.manage.own', label: 'ثبت و ویرایش پرونده' },
    { key: 'document.archive.manage', label: 'مدیریت آرشیو مدارک' },
  ]},
  { group: 'موکل و مالی', items: [
    { key: 'client.manage', label: 'مدیریت موکلین' },
    { key: 'finance.simple.manage', label: 'ثبت درآمد و هزینه' },
    { key: 'client.notify', label: 'اطلاع‌رسانی به موکلین' },
  ]},
]

const STAFF = [
  { id: 'st1', name: 'زهرا کاظمی', mobile: '۰۹۱۵۴۴۴۵۵۶۶', title: 'منشی دفتر', grants: ['مشاهده‌ی تقویم دفتر', 'ثبت نوبت مشاوره'], active: true },
  { id: 'st2', name: 'محمد رستمی', mobile: '۰۹۱۵۷۷۷۸۸۹۹', title: 'کارمند اداری', grants: ['مشاهده‌ی پرونده‌های دفتر', 'مدیریت آرشیو مدارک'], active: true },
]

export function StaffPanel() {
  const [selected, setSelected] = useState<string[]>(['calendar.view', 'appointment.create'])

  const toggle = (key: string) =>
    setSelected((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))

  return (
    <div className="space-y-5">
      <SampleDataNotice />

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-3">
          <CardTitle>کارکنان دفتر</CardTitle>
          <Sheet>
            <SheetTrigger asChild>
              <Button size="sm" variant="outline"><KeenIcon icon="plus" /> کارمند جدید</Button>
            </SheetTrigger>
            <SheetContent className="w-full sm:max-w-lg">
              <SheetHeader><SheetTitle>تعریف کارمند و دسترسی‌ها</SheetTitle></SheetHeader>
              <SheetBody className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5"><Label>نام و نام خانوادگی</Label><Input placeholder="مثلاً زهرا کاظمی" /></div>
                  <div className="space-y-1.5"><Label>موبایل</Label><Input placeholder="۰۹۱۵…" dir="ltr" /></div>
                  <div className="space-y-1.5 sm:col-span-2"><Label>سمت</Label><Input placeholder="منشی دفتر" /></div>
                </div>
                <div className="space-y-3">
                  <p className="text-sm font-medium">دسترسی‌های سفارشی</p>
                  {GRANTABLE.map((g) => (
                    <div key={g.group} className="rounded-lg border border-border p-3">
                      <p className="mb-2 text-xs font-medium text-muted-foreground">{g.group}</p>
                      <div className="space-y-2">
                        {g.items.map((i) => (
                          <label key={i.key} className="flex items-center gap-2 text-sm">
                            <Checkbox checked={selected.includes(i.key)} onCheckedChange={() => toggle(i.key)} />
                            {i.label}
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </SheetBody>
              <SheetFooter>
                <Button onClick={() => comingSoonToast('ثبت کارمند')}>ثبت کارمند</Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>نام</TableHead>
                <TableHead>سمت</TableHead>
                <TableHead>موبایل</TableHead>
                <TableHead>دسترسی‌ها</TableHead>
                <TableHead>وضعیت</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {STAFF.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="text-sm font-medium">{s.name}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{s.title}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{s.mobile}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {s.grants.map((g) => <Badge key={g} variant="secondary" appearance="light" size="sm">{g}</Badge>)}
                    </div>
                  </TableCell>
                  <TableCell><Badge variant="success" appearance="light" size="sm">فعال</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
