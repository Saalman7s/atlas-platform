// پوستهٔ نمایشی CRM — کارت ۰۲، تب «سابقهٔ خرید»: همهٔ فاکتورهای این مشتری.
//
// Source: apps/bazaar/app/(protected)/reports/components/supplier-breakdown-table.tsx
// (قالب Card + CardHeader/CardHeading + Table با ستون‌های عددی `text-end font-mono`
// و حالت خالیِ وسط‌چین) و سلول‌های وضعیت/مانده از
// apps/bazaar/app/(protected)/customers/components/customer-list.tsx (کارت ۰۱).
//
// جمع ستون‌ها در `TableFooter` محاسبه می‌شود (تایپ نمی‌شود): جمع مبلغ این‌جا باید
// همان «جمع خرید» سرصفحه و جمع ستون مانده همان مانده حساب در بیاید — اگر روزی
// نخواند، روی همین صفحه دیده می‌شود.
'use client'

import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardHeading,
  CardToolbar,
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { formatToman } from '../../../products/lib/format'
import {
  INVOICE_CHANNEL_LABEL,
  INVOICE_STATUS_LABEL,
  INVOICE_STATUS_VARIANT,
} from '../../components/labels'
import type { DemoCustomerWithInvoices } from '../../types'

export function CustomerHistoryTab({ customer }: { customer: DemoCustomerWithInvoices }) {
  // جدید به قدیم — صریح مرتب می‌شود و به ترتیب منبع تکیه نمی‌کند.
  const invoices = [...customer.invoices].sort((a, b) => b.issuedAt.localeCompare(a.issuedAt))

  const totals = invoices.reduce(
    (sum, invoice) => ({
      amount: sum.amount + invoice.amount,
      paid: sum.paid + invoice.paid,
      balance: sum.balance + invoice.balance,
      items: sum.items + invoice.itemCount,
    }),
    { amount: 0, paid: 0, balance: 0, items: 0 },
  )

  return (
    <Card>
      <CardHeader>
        <CardHeading>سابقهٔ خرید</CardHeading>
        <CardToolbar>
          <span className="text-xs text-muted-foreground">
            {customer.invoiceCount.toLocaleString('fa-IR')} فاکتور · از{' '}
            {toJalali(customer.firstPurchaseAt)} تا {toJalali(customer.lastPurchaseAt)}
          </span>
        </CardToolbar>
      </CardHeader>
      <CardContent className="p-0">
        {invoices.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">
            برای این مشتری فاکتوری ثبت نشده است.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>شماره</TableHead>
                <TableHead>تاریخ</TableHead>
                <TableHead className="text-end">اقلام</TableHead>
                <TableHead>کانال</TableHead>
                <TableHead className="text-end">مبلغ</TableHead>
                <TableHead className="text-end">پرداخت‌شده</TableHead>
                <TableHead className="text-end">مانده</TableHead>
                <TableHead>وضعیت</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((invoice) => (
                <TableRow key={invoice.id}>
                  <TableCell className="font-mono text-sm whitespace-nowrap">
                    {invoice.number}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                    {toJalali(invoice.issuedAt)}
                  </TableCell>
                  <TableCell className="text-end font-mono text-sm">
                    {invoice.itemCount.toLocaleString('fa-IR')}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                    {INVOICE_CHANNEL_LABEL[invoice.channel]}
                  </TableCell>
                  <TableCell className="text-end font-mono text-sm whitespace-nowrap">
                    {formatToman(invoice.amount)}
                  </TableCell>
                  <TableCell className="text-end font-mono text-sm whitespace-nowrap">
                    {/* صفر با «—» نشان داده می‌شود، نه «۰ تومان» — همان کاری که
                        ستون مانده می‌کند؛ چشم باید ردیف‌های عددی را از خالی‌ها
                        جدا ببیند */}
                    {invoice.paid === 0 ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      formatToman(invoice.paid)
                    )}
                  </TableCell>
                  <TableCell className="text-end font-mono text-sm whitespace-nowrap">
                    {/* مانده منفی یعنی علی‌الحساب؛ علامتش پاک نمی‌شود، چون
                        «۳٬۰۰۰٬۰۰۰ بدهکار» و «۳٬۰۰۰٬۰۰۰ بستانکار» یکی نیستند */}
                    {invoice.balance === 0 ? (
                      <span className="text-muted-foreground">—</span>
                    ) : invoice.balance < 0 ? (
                      <span className="text-info">{formatToman(invoice.balance)}</span>
                    ) : (
                      formatToman(invoice.balance)
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={INVOICE_STATUS_VARIANT[invoice.status]}
                      appearance="light"
                      size="sm"
                    >
                      {INVOICE_STATUS_LABEL[invoice.status]}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell colSpan={2} className="text-sm">
                  جمع
                </TableCell>
                <TableCell className="text-end font-mono text-sm">
                  {totals.items.toLocaleString('fa-IR')}
                </TableCell>
                <TableCell />
                <TableCell className="text-end font-mono text-sm whitespace-nowrap">
                  {formatToman(totals.amount)}
                </TableCell>
                <TableCell className="text-end font-mono text-sm whitespace-nowrap">
                  {formatToman(totals.paid)}
                </TableCell>
                <TableCell className="text-end font-mono text-sm whitespace-nowrap">
                  {formatToman(totals.balance)}
                </TableCell>
                <TableCell />
              </TableRow>
            </TableFooter>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
