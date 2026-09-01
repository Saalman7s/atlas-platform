// گزارش تسویه با شرکت پشتیبان — بند ب-۶ فاز ۳
// Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/order-list-products/page.tsx (الگوی هدر container-fluid)
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { toJalali } from '@atlas/persian-date'
import {
  Card,
  Container,
  EmptyState,
  Input,
  KeenIcon,
  Label,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@atlas/ui'
import { Button } from '@atlas/ui'
import { formatToman } from '../products/lib/format'
import { useExhibitionList, useSponsorList } from '../sponsors/hooks/use-sponsors'
import { useSettlement } from './hooks/use-settlement'
import type { SettlementPersonRow } from './types'

function exportCsv(people: SettlementPersonRow[]) {
  const rows = [['کد ملی/پرسنلی', 'نام', 'شرکت پشتیبان', 'شمارهٔ فاکتور', 'نمایشگاه', 'تاریخ', 'مبلغ فاکتور', 'سهم شرکت']]
  for (const person of people) {
    for (const invoice of person.invoices) {
      rows.push([
        person.nationalId,
        person.fullName ?? '',
        person.sponsorCompanyName,
        invoice.number,
        invoice.exhibitionTitle ?? '',
        invoice.confirmedAt ? toJalali(invoice.confirmedAt) : '',
        String(invoice.total),
        String(invoice.sponsorAmount),
      ])
    }
  }
  const csv = rows.map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `تسویه-شرکت-پشتیبان-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export default function SettlementPage() {
  const [sponsorCompanyId, setSponsorCompanyId] = useState<string | null>(null)
  const [exhibitionId, setExhibitionId] = useState<string | null>(null)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const sponsors = useSponsorList()
  const exhibitions = useExhibitionList()
  const { data, isLoading } = useSettlement({
    sponsorCompanyId,
    exhibitionId,
    from: from || null,
    to: to || null,
  })

  const people = data?.data.people ?? []

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold text-foreground">تسویه با شرکت پشتیبان</h1>
        <span className="text-sm text-muted-foreground">
          مجموع بدهی شرکت، تفکیک‌شده به کد ملی/پرسنلی و فاکتور — فقط فاکتورهای ثبت‌شده ·{' '}
          <Link href="/settlement/suppliers" className="text-primary hover:underline">
            تسویه با تأمین‌کننده →
          </Link>
        </span>
      </div>

      <div className="space-y-4">
          <Card className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">شرکت پشتیبان</Label>
              <select
                className="border-input bg-background flex h-9 w-full rounded-md border px-3 text-sm"
                value={sponsorCompanyId ?? ''}
                onChange={(e) => setSponsorCompanyId(e.target.value || null)}
              >
                <option value="">همهٔ شرکت‌ها</option>
                {(sponsors.data?.data.items ?? []).map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">نمایشگاه</Label>
              <select
                className="border-input bg-background flex h-9 w-full rounded-md border px-3 text-sm"
                value={exhibitionId ?? ''}
                onChange={(e) => setExhibitionId(e.target.value || null)}
              >
                <option value="">همهٔ نمایشگاه‌ها</option>
                {(exhibitions.data?.data.items ?? []).map((ex) => (
                  <option key={ex.id} value={ex.id}>{ex.title}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">از تاریخ</Label>
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">تا تاریخ</Label>
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
          </Card>

          <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm text-muted-foreground">مجموع بدهی شرکت</p>
              <p className="text-2xl font-mono font-semibold">{formatToman(data?.data.totalSponsorAmount ?? 0)}</p>
            </div>
            <Button variant="outline" size="sm" disabled={people.length === 0} onClick={() => exportCsv(people)}>
              <KeenIcon icon="exit" className="me-2 size-4" />
              خروجی CSV
            </Button>
          </Card>

          {isLoading ? (
            <Skeleton className="h-40 w-full rounded-md" />
          ) : people.length === 0 ? (
            <EmptyState title="فاکتوری یافت نشد" description="با این فیلتر هیچ فاکتور سهم‌دار شرکتی ثبت نشده" illustration="1" />
          ) : (
            <>
              {/* دسکتاپ — جدول */}
              <div className="hidden lg:block">
                <Card>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>کد ملی/پرسنلی</TableHead>
                        <TableHead>نام</TableHead>
                        <TableHead>شرکت</TableHead>
                        <TableHead>تعداد فاکتور</TableHead>
                        <TableHead>مجموع سهم شرکت</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {people.map((person) => (
                        <TableRow key={person.nationalId + person.sponsorCompanyName}>
                          <TableCell className="font-mono text-sm" dir="ltr">{person.nationalId}</TableCell>
                          <TableCell className="text-sm">{person.fullName ?? '—'}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">{person.sponsorCompanyName}</TableCell>
                          <TableCell className="font-mono text-sm">{person.invoiceCount.toLocaleString('en-US')}</TableCell>
                          <TableCell className="font-mono text-sm font-medium">{formatToman(person.totalSponsorAmount)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Card>
              </div>

              {/* موبایل — کارت */}
              <div className="lg:hidden grid grid-cols-1 gap-3">
                {people.map((person) => (
                  <Card key={person.nationalId + person.sponsorCompanyName} className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm" dir="ltr">{person.nationalId}</span>
                      <span className="font-mono text-sm font-medium">{formatToman(person.totalSponsorAmount)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">{person.fullName ?? '—'} · {person.sponsorCompanyName}</p>
                    <p className="text-xs text-muted-foreground">{person.invoiceCount} فاکتور</p>
                  </Card>
                ))}
              </div>
            </>
          )}
      </div>
    </Container>
  )
}
