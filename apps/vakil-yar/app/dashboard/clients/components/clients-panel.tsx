'use client'

import { useState } from 'react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Button,
  Input,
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

const CLIENTS = [
  { id: 'cl1', name: 'شرکت پترو صنعت خراسان', kind: 'حقوقی', national: '۱۰۳۸۰۱۲۳۴۵۶', mobile: '۰۹۱۵۱۱۱۲۲۳۳', city: 'مشهد', cases: 3, balance: '۱۸۰٬۰۰۰٬۰۰۰' },
  { id: 'cl2', name: 'آقای رضا محمودی', kind: 'حقیقی', national: '۰۹۲۳۴۵۶۷۸۹', mobile: '۰۹۱۵۱۲۳۴۵۶۷', city: 'مشهد', cases: 2, balance: '−۱۲٬۴۰۰٬۰۰۰' },
  { id: 'cl3', name: 'خانم سمیه اکبری', kind: 'حقیقی', national: '۰۹۴۴۴۴۵۵۶۶', mobile: '۰۹۳۵۹۸۷۶۵۴۳', city: 'مشهد', cases: 1, balance: '۴۵٬۰۰۰٬۰۰۰' },
  { id: 'cl4', name: 'مؤسسه‌ی عمران توس', kind: 'حقوقی', national: '۱۰۳۸۹۸۷۶۵۴۳', mobile: '۰۵۱۳۷۶۵۴۳۲۱', city: 'تهران', cases: 4, balance: '۲۲۰٬۰۰۰٬۰۰۰' },
  { id: 'cl5', name: 'آقای مهدی زمانی', kind: 'حقیقی', national: '۰۰۱۲۳۴۵۶۷۸', mobile: '۰۹۱۲۳۳۳۴۴۵۵', city: 'تهران', cases: 1, balance: '۰' },
]

export function ClientsPanel() {
  const [q, setQ] = useState('')
  const rows = CLIENTS.filter((c) => !q || c.name.includes(q) || c.mobile.includes(q))

  return (
    <div className="space-y-5">
      <SampleDataNotice />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="کل موکلین" value="۵" />
        <StatTile label="اشخاص حقوقی" value="۲" />
        <StatTile label="پرونده‌های فعال" value="۱۱" />
        <StatTile label="مطالبات باز" value="۴۴۵٬۰۰۰٬۰۰۰ ریال" tone="warning" />
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-3">
          <CardTitle>فهرست موکلین</CardTitle>
          <div className="flex items-center gap-2">
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جست‌وجو…" className="h-8 w-44" />
            <Button size="sm" variant="outline" onClick={() => comingSoonToast('ثبت موکل جدید')}>
              <KeenIcon icon="plus" /> موکل جدید
            </Button>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>نام</TableHead>
                <TableHead>نوع</TableHead>
                <TableHead>کد ملی / شناسه</TableHead>
                <TableHead>موبایل</TableHead>
                <TableHead>شهر</TableHead>
                <TableHead>پرونده</TableHead>
                <TableHead className="text-end">مانده حساب</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="text-sm font-medium">{c.name}</TableCell>
                  <TableCell><Badge variant={c.kind === 'حقوقی' ? 'primary' : 'secondary'} appearance="light" size="sm">{c.kind}</Badge></TableCell>
                  <TableCell className="text-xs text-muted-foreground">{c.national}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{c.mobile}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{c.city}</TableCell>
                  <TableCell className="text-xs">{String(c.cases).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])}</TableCell>
                  <TableCell className="text-end text-sm">{c.balance} ریال</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
