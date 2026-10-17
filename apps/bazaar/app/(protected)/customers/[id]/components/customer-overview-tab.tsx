// تب «نمای کلی» پروندهٔ مشتری — چهار KPI، تفکیک کانال فروش، و پنج فاکتور آخر.
//
// Source: apps/bazaar/app/(protected)/customers/components/customers-kpi.tsx (کارت ۰۱ —
// همان شبکهٔ ۴ ستونی Card/CardContent با آیکن رنگی، که خودش از
// reports/components/kpi-cards.tsx و بلوک آمار داشبورد مترونیک آمده) و
// apps/bazaar/app/(protected)/reports/components/supplier-breakdown-table.tsx
// (قالب جدول سادهٔ داخل کارت).
'use client'

import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardHeading,
  CardToolbar,
  KeenIcon,
  Table,
  TableBody,
  TableCell,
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
import { channelBreakdown } from '../lib/statement'

/** چند فاکتور آخر در «نمای کلی» دیده می‌شود — بقیه در تب «سابقهٔ خرید». */
const RECENT_COUNT = 5

export function CustomerOverviewTab({ customer }: { customer: DemoCustomerWithInvoices }) {
  // فاکتورها در دادهٔ دمو از جدید به قدیم مرتب‌اند؛ باز هم اتکا نمی‌کنیم و
  // صریح مرتب می‌کنیم، تا تغییر ترتیب در منبع این تب را بی‌صدا خراب نکند.
  const recent = [...customer.invoices]
    .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt))
    .slice(0, RECENT_COUNT)

  const channels = channelBreakdown(customer.invoices)
  const isDebt = customer.balance > 0
  const isCredit = customer.balance < 0

  const kpis = [
    {
      label: 'جمع خرید',
      value: formatToman(customer.totalPurchases),
      hint: `از ${toJalali(customer.firstPurchaseAt)} تا امروز`,
      icon: 'handcart',
      bg: 'bg-primary/10',
      fg: 'text-primary',
    },
    {
      label: 'تعداد فاکتور',
      value: customer.invoiceCount.toLocaleString('fa-IR'),
      hint: `آخرین فاکتور ${toJalali(customer.lastPurchaseAt)}`,
      icon: 'bill',
      bg: 'bg-info/10',
      fg: 'text-info',
    },
    {
      label: 'میانگین فاکتور',
      value: formatToman(customer.averageInvoice),
      hint: 'جمع خرید ÷ تعداد فاکتور',
      icon: 'chart-line-up-2',
      bg: 'bg-success/10',
      fg: 'text-success',
    },
    {
      label: 'مانده حساب',
      value: formatToman(Math.abs(customer.balance)),
      hint: isDebt
        ? 'بدهکار — مطالبهٔ ما از این مشتری'
        : isCredit
          ? 'بستانکار — علی‌الحساب او نزد ما'
          : 'تسویه — فاکتور بازی ندارد',
      icon: 'wallet',
      bg: isDebt ? 'bg-destructive/10' : isCredit ? 'bg-info/10' : 'bg-success/10',
      fg: isDebt ? 'text-destructive' : isCredit ? 'text-info' : 'text-success',
    },
  ]

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="p-5">
              <div
                className={`mb-3 flex size-10 items-center justify-center rounded-lg ${kpi.bg}`}
              >
                <KeenIcon icon={kpi.icon} className={`size-5 ${kpi.fg}`} />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium text-muted-foreground">{kpi.label}</span>
                <span className="font-mono text-lg font-semibold text-foreground">
                  {kpi.value}
                </span>
                <span className="text-[11px] text-muted-foreground">{kpi.hint}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* ─── پنج فاکتور آخر ─────────────────────────────────────────────── */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardHeading>آخرین فاکتورها</CardHeading>
            <CardToolbar>
              <span className="text-xs text-muted-foreground">
                {customer.invoiceCount > RECENT_COUNT
                  ? `${RECENT_COUNT.toLocaleString('fa-IR')} فاکتور از ${customer.invoiceCount.toLocaleString('fa-IR')}`
                  : 'همهٔ فاکتورها'}
              </span>
            </CardToolbar>
          </CardHeader>
          <CardContent className="p-0">
            {recent.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted-foreground">
                برای این مشتری فاکتوری ثبت نشده است.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>شماره</TableHead>
                    <TableHead>تاریخ</TableHead>
                    <TableHead className="text-end">مبلغ</TableHead>
                    <TableHead className="text-end">مانده</TableHead>
                    <TableHead>وضعیت</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recent.map((invoice) => (
                    <TableRow key={invoice.id}>
                      <TableCell className="font-mono text-sm">{invoice.number}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {toJalali(invoice.issuedAt)}
                      </TableCell>
                      <TableCell className="text-end font-mono text-sm">
                        {formatToman(invoice.amount)}
                      </TableCell>
                      <TableCell className="text-end font-mono text-sm">
                        {invoice.balance === 0 ? '—' : formatToman(invoice.balance)}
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
              </Table>
            )}
          </CardContent>
        </Card>

        {/* ─── تفکیک کانال فروش ───────────────────────────────────────────── */}
        <Card>
          <CardHeader>
            <CardHeading>خرید به تفکیک کانال</CardHeading>
          </CardHeader>
          <CardContent className="space-y-4 pb-5">
            {channels.length === 0 ? (
              <p className="text-sm text-muted-foreground">داده‌ای برای تفکیک نیست.</p>
            ) : (
              channels.map((row) => {
                const share = customer.totalPurchases
                  ? Math.round((row.amount / customer.totalPurchases) * 100)
                  : 0
                return (
                  <div key={row.channel} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-foreground">
                        {INVOICE_CHANNEL_LABEL[row.channel]}
                        <span className="text-muted-foreground">
                          {' '}
                          · {row.count.toLocaleString('fa-IR')} فاکتور
                        </span>
                      </span>
                      <span className="font-mono text-muted-foreground">
                        {share.toLocaleString('fa-IR')}٪
                      </span>
                    </div>
                    {/* نوار سهم — عرض درون‌خطی است چون مقدارش محاسبه‌شده و پویاست
                        (تنها استثنای مجاز قاعدهٔ «بی style»: درصد واقعی داده) */}
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${share}%` }} />
                    </div>
                    <div className="font-mono text-[11px] text-muted-foreground">
                      {formatToman(row.amount)}
                    </div>
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
