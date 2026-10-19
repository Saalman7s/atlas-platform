// فاز ۲۱ — جدول استهلاک ماهانهٔ یک دارایی ثابت (کارت ۱۱).
//
// Source: apps/bazaar/app/(protected)/periods/[id]/components/profit-distribution-table.tsx
// — الگوی جدول با ردیف جمع، ScrollArea، formatToman.
//
// 🔴 فقط DepreciationEntry‌های پوشانده‌شده نشان داده می‌شوند. ردیف پیش‌بینی کنار
// ردیف پوشانده‌شده گمراه‌کننده است (کارت ۱۱ must) — اگر پیش‌بینی لازم شد، یک
// بلوک تاشوی مجزا با برچسب «پیش‌بینی» باید داشته باشد.
'use client'

import {
  Card,
  CardContent,
  CardHeader,
  CardHeading,
  ScrollArea,
  ScrollBar,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@atlas/ui'
import { formatToman } from '@/app/(protected)/products/lib/format'
import type { AssetDetailEntry } from '../hooks/use-asset-detail'

// نام ماه‌های جلالی — عیناً ترتیب تقویم (کارت ۰۷ این آرایه را هم دارد)
const JALALI_MONTH_NAMES = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
] as const

function jalaliMonthLabel(year: number, month: number): string {
  const name = JALALI_MONTH_NAMES[month - 1] ?? '—'
  return `${name} ${year.toLocaleString('fa-IR')}`
}

interface Props {
  entries: AssetDetailEntry[]
}

export function DepreciationScheduleTable({ entries }: Props) {
  if (entries.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardHeading>جدول استهلاک ماهانه</CardHeading>
        </CardHeader>
        <CardContent className="pb-5">
          <p className="text-sm text-muted-foreground py-4 text-center">
            هنوز هیچ ماهی اجرای استهلاک ندارد.
          </p>
        </CardContent>
      </Card>
    )
  }

  const totalAmount = entries.reduce((sum, e) => sum + e.amount, 0)
  // ردیف جمع: openingBookValue اولین ردیف و closingBookValue آخرین ردیف
  const openingFirst = entries[0]?.openingBookValue ?? 0
  const closingLast = entries[entries.length - 1]?.closingBookValue ?? 0

  return (
    <Card>
      <CardHeader className="flex-wrap gap-2.5">
        <CardHeading className="flex flex-col gap-1">
          <span>جدول استهلاک ماهانه</span>
          <span className="text-xs font-normal text-muted-foreground">
            {entries.length.toLocaleString('fa-IR')} ماه پوشانده‌شده — جمع استهلاک:{' '}
            {formatToman(totalAmount)}
          </span>
        </CardHeading>
      </CardHeader>
      <CardContent className="pb-5">
        <ScrollArea>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ماه</TableHead>
                <TableHead>ارزش دفتری ابتدا</TableHead>
                <TableHead>مبلغ استهلاک</TableHead>
                <TableHead>ارزش دفتری انتها</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="text-sm">
                    {entry.run
                      ? jalaliMonthLabel(entry.run.jalaliYear, entry.run.jalaliMonth)
                      : '—'}
                  </TableCell>
                  <TableCell className="font-mono text-sm">{formatToman(entry.openingBookValue)}</TableCell>
                  <TableCell className="font-mono text-sm">{formatToman(entry.amount)}</TableCell>
                  <TableCell className="font-mono text-sm">{formatToman(entry.closingBookValue)}</TableCell>
                </TableRow>
              ))}
              {/* ردیف جمع ─ تفکیک با رنگ پس‌زمینه */}
              <TableRow className="bg-muted/40 font-semibold">
                <TableCell className="text-sm">جمع کل</TableCell>
                <TableCell className="font-mono text-sm">{formatToman(openingFirst)}</TableCell>
                <TableCell className="font-mono text-sm text-destructive">
                  {formatToman(totalAmount)}
                </TableCell>
                <TableCell className="font-mono text-sm">{formatToman(closingLast)}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </CardContent>
    </Card>
  )
}
