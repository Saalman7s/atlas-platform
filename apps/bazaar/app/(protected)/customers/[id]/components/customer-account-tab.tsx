// پوستهٔ نمایشی CRM — کارت ۰۲، تب «حساب»: گردش حساب مشتری با ستون مانده.
//
// 🔴 هیچ عددی در این تب تایپ‌شده نیست. ردیف‌ها و مانده‌ها را
// `../lib/statement.ts` از همان فاکتورهای دمو می‌سازد، پس مانده ردیف آخر همیشه
// همان عددی است که سرصفحهٔ همین صفحه و صفحهٔ فهرست نشان می‌دهند. اگر روزی نخواند،
// نشان «ناسازگار» پایین کارت، خودش آن را لو می‌دهد (پنهان نمی‌شود).
//
// Source: apps/bazaar/app/(protected)/reports/components/supplier-breakdown-table.tsx
// (قالب Card + Table با ستون‌های عددی) و ردیف خلاصهٔ بالای کارت از
// apps/bazaar/app/(protected)/customers/components/customers-kpi.tsx (کارت ۰۱).
'use client'

import {
  Badge,
  Card,
  CardContent,
  CardFooter,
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
import { BalanceBadge } from '../../components/balance-badge'
import type { DemoCustomerWithInvoices } from '../../types'
import { buildCustomerStatement } from '../lib/statement'

/** رنگ ستون مانده — بدهکار (مثبت) قرمز، بستانکار (منفی) آبی، تسویه خاکستری. */
function balanceClass(value: number): string {
  if (value > 0) return 'text-destructive'
  if (value < 0) return 'text-info'
  return 'text-muted-foreground'
}

export function CustomerAccountTab({ customer }: { customer: DemoCustomerWithInvoices }) {
  const statement = buildCustomerStatement(customer)

  return (
    <div className="space-y-5">
      {/* ─── خلاصهٔ حساب ───────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex flex-col gap-1 p-5">
            <span className="text-xs font-medium text-muted-foreground">جمع بدهکار (فاکتور)</span>
            <span className="font-mono text-lg font-semibold text-foreground">
              {formatToman(statement.totalDebit)}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {customer.invoiceCount.toLocaleString('fa-IR')} فاکتور فروش
            </span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col gap-1 p-5">
            <span className="text-xs font-medium text-muted-foreground">جمع بستانکار (دریافت)</span>
            <span className="font-mono text-lg font-semibold text-foreground">
              {formatToman(statement.totalCredit)}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {statement.entries
                .filter((entry) => entry.kind === 'PAYMENT')
                .length.toLocaleString('fa-IR')}{' '}
              ردیف وصول
            </span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col gap-1 p-5">
            <span className="text-xs font-medium text-muted-foreground">مانده پایانی</span>
            <BalanceBadge balance={statement.endingBalance} size="md" />
            <span className="text-[11px] text-muted-foreground">
              جمع بدهکار − جمع بستانکار
            </span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col gap-1 p-5">
            <span className="text-xs font-medium text-muted-foreground">فاکتور باز</span>
            <span className="font-mono text-lg font-semibold text-foreground">
              {statement.openInvoiceCount.toLocaleString('fa-IR')}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {statement.oldestOpenDays === null
                ? 'بدهی بازی ندارد'
                : `قدیمی‌ترین بدهی ${statement.oldestOpenDays.toLocaleString('fa-IR')} روز`}
            </span>
          </CardContent>
        </Card>
      </div>

      {/* ─── دفتر گردش حساب ────────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardHeading>گردش حساب</CardHeading>
          <CardToolbar>
            <span className="text-xs text-muted-foreground">
              {statement.entries.length.toLocaleString('fa-IR')} ردیف · از قدیم به جدید
            </span>
          </CardToolbar>
        </CardHeader>
        <CardContent className="p-0">
          {statement.entries.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              گردشی برای این حساب ثبت نشده است.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>تاریخ</TableHead>
                  <TableHead>شرح</TableHead>
                  <TableHead>مستند</TableHead>
                  <TableHead className="text-end">بدهکار</TableHead>
                  <TableHead className="text-end">بستانکار</TableHead>
                  <TableHead className="text-end">مانده</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {statement.entries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {toJalali(entry.at)}
                    </TableCell>
                    <TableCell className="text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={entry.kind === 'INVOICE' ? 'primary' : 'success'}
                          appearance="light"
                          size="sm"
                        >
                          {entry.kind === 'INVOICE' ? 'فاکتور' : 'دریافت'}
                        </Badge>
                        <span className="text-muted-foreground">{entry.detail}</span>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs whitespace-nowrap">
                      {entry.invoiceNumber}
                    </TableCell>
                    <TableCell className="text-end font-mono text-sm whitespace-nowrap">
                      {entry.debit === 0 ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        formatToman(entry.debit)
                      )}
                    </TableCell>
                    <TableCell className="text-end font-mono text-sm whitespace-nowrap">
                      {entry.credit === 0 ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        formatToman(entry.credit)
                      )}
                    </TableCell>
                    <TableCell
                      className={`text-end font-mono text-sm whitespace-nowrap ${balanceClass(
                        entry.runningBalance,
                      )}`}
                    >
                      {entry.runningBalance === 0 ? '۰' : formatToman(entry.runningBalance)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={3} className="text-sm">
                    جمع گردش
                  </TableCell>
                  <TableCell className="text-end font-mono text-sm whitespace-nowrap">
                    {formatToman(statement.totalDebit)}
                  </TableCell>
                  <TableCell className="text-end font-mono text-sm whitespace-nowrap">
                    {formatToman(statement.totalCredit)}
                  </TableCell>
                  <TableCell
                    className={`text-end font-mono text-sm whitespace-nowrap ${balanceClass(
                      statement.endingBalance,
                    )}`}
                  >
                    {statement.endingBalance === 0 ? '۰' : formatToman(statement.endingBalance)}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          )}
        </CardContent>
        <CardFooter className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            مانده مثبت یعنی مشتری بدهکار است و مانده منفی یعنی علی‌الحساب او نزد ما مانده.
          </span>
          {/* صداقت حساب‌داری: تطبیق مانده پایانی با عدد سرصفحه، روی صفحه گفته می‌شود */}
          {statement.reconciles ? (
            <Badge variant="success" appearance="light" size="sm">
              مانده پایانی با مانده حساب مشتری می‌خواند
            </Badge>
          ) : (
            <Badge variant="destructive" appearance="light" size="sm">
              ناسازگاری در گردش حساب — مانده سرصفحه {formatToman(customer.balance)} است
            </Badge>
          )}
        </CardFooter>
      </Card>
    </div>
  )
}
