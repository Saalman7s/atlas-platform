// فاز ۱۷ گام ۱ و ۲ — صفحهٔ یک فاکتور خرید.
//
// دو حالت کاملاً متفاوت:
//   DRAFT     ⟹ فرم ویرایش + پرداخت (افزودهٔ ۱۴۰۵/۰۶/۱۵) + دکمهٔ «تأیید»
//   CONFIRMED ⟹ فقط خواندنی + پرداخت‌ها + اثر روی دفتر سرمایه + بهای تمام‌شدهٔ هر قلم
//
// ⚠️ افزودهٔ ۱۴۰۵/۰۶/۱۵ — چرا DRAFT هم «پرداخت‌ها» دارد: تصمیم سعید بود که پرداخت روی
// پیش‌نویس مجاز شود تا خرید نقدیِ همان‌روزه دیگر جفت CREDIT_OPEN/CREDIT_CLOSE هم‌تاریخ
// نسازد. هیچ CapitalMove‌ای این‌جا ساخته نمی‌شود — فقط سر «تأیید» دفتر سرمایه یک‌جا با
// پرداخت‌های ثبت‌شده تطبیق داده می‌شود (docs/bazaar/features/purchasing-costing-and-investors.md).
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { toJalali } from '@atlas/persian-date'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  KeenIcon,
  ScrollArea,
  ScrollBar,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@atlas/ui'
import { formatToman } from '../../products/lib/format'
import { CAPITAL_MOVE_LABEL, type CapitalMoveKind } from '../../stakeholders/types'
import {
  useConfirmPurchase,
  useDeletePaymentOut,
  useDeletePurchase,
  usePurchaseInvoice,
} from '../hooks/use-purchases'
import { PaymentOutDialog } from './payment-out-dialog'
import { PurchaseForm } from './purchase-form'
import { PAYMENT_METHOD_LABEL, paidOutAmount, type PaymentOutRow, type PurchaseInvoiceRow } from '../types'
import { formatItemQty } from '@/lib/units/format-item-qty'

export function PurchaseDetail({ id }: { id: string }) {
  const query = usePurchaseInvoice(id)
  const confirmPurchase = useConfirmPurchase()
  const deletePurchase = useDeletePurchase()
  const deletePayment = useDeletePaymentOut()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [payOpen, setPayOpen] = useState(false)
  const [editingPayment, setEditingPayment] = useState<PaymentOutRow | null>(null)
  const [deletingPayment, setDeletingPayment] = useState<PaymentOutRow | null>(null)

  if (query.isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 w-full rounded-md" />)}
      </div>
    )
  }

  const invoice = query.data?.data
  if (!invoice) {
    return <p className="text-sm text-muted-foreground">فاکتور خرید یافت نشد.</p>
  }

  const paid = paidOutAmount(invoice)
  const remaining = invoice.total - paid

  const paymentCount = (invoice.paymentsOut ?? []).length

  // مشترک بین دو حالت DRAFT/CONFIRMED — ویرایش و حذف پرداخت هر دو مجازند (فاز ۱۷
  // گام ۵). مانده‌ای که به دیالوگ ویرایش می‌دهیم باید مبلغ خودِ همین پرداخت را هم
  // حساب کند، وگرنه کاربر نمی‌تواند مبلغش را بدون تغییر نگه دارد.
  const editDeleteDialogs = (
    <>
      <PaymentOutDialog
        open={Boolean(editingPayment)}
        onOpenChange={(o) => { if (!o) setEditingPayment(null) }}
        remaining={editingPayment ? remaining + editingPayment.amount : remaining}
        title="ویرایش پرداخت"
        payment={editingPayment ?? undefined}
      />

      <AlertDialog open={Boolean(deletingPayment)} onOpenChange={(o) => { if (!o) setDeletingPayment(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف پرداخت</AlertDialogTitle>
            <AlertDialogDescription>
              پرداخت {deletingPayment ? formatToman(deletingPayment.amount) : ''} حذف می‌شود و قابل بازگشت
              نیست.
              {invoice.status === 'CONFIRMED' &&
                ' اگر این پرداخت آوردهٔ سرمایه ساخته باشد، آن حرکت‌ها هم پاک می‌شوند و مانده به فاکتور برمی‌گردد.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!deletingPayment) return
                await deletePayment.mutateAsync(deletingPayment.id)
                setDeletingPayment(null)
              }}
            >
              حذف پرداخت
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )

  if (invoice.status === 'DRAFT') {
    return (
      <>
        {editDeleteDialogs}

        <PaymentOutDialog
          open={payOpen}
          onOpenChange={setPayOpen}
          purchaseInvoiceId={invoice.id}
          remaining={remaining}
          title={`پرداخت بابت فاکتور خرید #${invoice.number}`}
        />

        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>تأیید فاکتور خرید #{invoice.number}</AlertDialogTitle>
              <AlertDialogDescription>
                {paid > 0 ? (
                  <>
                    با تأیید، موجودی {invoice.items.length} قلم کالا افزایش می‌یابد. از مبلغ
                    فاکتور {formatToman(paid)} قبلاً پرداخت شده — همان‌ها به‌عنوان «آوردهٔ
                    نقدی» ثبت می‌شوند (اگر پرداخت‌کننده مشخص باشد) و فقط مانده
                    ({formatToman(remaining)}) به‌عنوان «آوردهٔ اعتباری» نصف‌نصف به دفتر
                    سرمایهٔ شرکای فعال می‌رود.
                    {remaining <= 0 && ' چون مانده‌ای نمانده، هیچ آوردهٔ اعتباری‌ای ساخته نمی‌شود.'}
                  </>
                ) : (
                  <>
                    با تأیید، موجودی {invoice.items.length} قلم کالا افزایش می‌یابد و کل مبلغ
                    فاکتور به‌عنوان «آوردهٔ اعتباری» نصف‌نصف به دفتر سرمایهٔ شرکای فعال می‌رود —
                    هر پرداختی که بعداً ثبت کنید به همان اندازه از آن کم می‌کند.
                  </>
                )}{' '}
                بعد از تأیید، فاکتور دیگر قابل ویرایش نیست.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>انصراف</AlertDialogCancel>
              <AlertDialogAction
                onClick={async () => {
                  await confirmPurchase.mutateAsync(invoice.id)
                  setConfirmOpen(false)
                }}
              >
                تأیید فاکتور
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>حذف پیش‌نویس فاکتور</AlertDialogTitle>
              <AlertDialogDescription>
                فاکتور #{invoice.number} کامل حذف می‌شود و قابل بازگشت نیست. چون هنوز تأیید
                نشده، هیچ اثری روی موجودی یا دفتر سرمایه نگذاشته است.
                {paymentCount > 0 &&
                  ` ${paymentCount} پرداخت ثبت‌شده به مبلغ ${formatToman(paid)} روی این فاکتور هم همراهش حذف می‌شود.`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>انصراف</AlertDialogCancel>
              <AlertDialogAction
                onClick={async () => {
                  await deletePurchase.mutateAsync({ id: invoice.id, force: paymentCount > 0 })
                  window.location.href = '/purchases'
                }}
              >
                حذف پیش‌نویس
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <div className="space-y-5">
          <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Badge variant="warning" appearance="light" size="sm">پیش‌نویس</Badge>
              <span className="text-sm text-muted-foreground">
                موجودی کالاها هنوز تغییر نکرده — با «تأیید» ثبت می‌شود.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => setDeleteOpen(true)}>
                <KeenIcon icon="trash" className="size-4" />
                حذف
              </Button>
              <Button
                variant="primary"
                disabled={confirmPurchase.isPending || invoice.items.length === 0}
                onClick={() => setConfirmOpen(true)}
              >
                <KeenIcon icon="check-circle" className="size-4" />
                تأیید فاکتور
              </Button>
            </div>
          </Card>

          <PurchaseForm invoice={invoice} />

          <PaymentsCard
            invoice={invoice}
            remaining={remaining}
            onPay={() => setPayOpen(true)}
            onEditPayment={setEditingPayment}
            onDeletePayment={setDeletingPayment}
          />
        </div>
      </>
    )
  }

  return (
    <>
      {editDeleteDialogs}

      <PaymentOutDialog
        open={payOpen}
        onOpenChange={setPayOpen}
        purchaseInvoiceId={invoice.id}
        remaining={remaining}
        title={`پرداخت بابت فاکتور خرید #${invoice.number}`}
      />

      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <SummaryCard label="مبلغ فاکتور" value={formatToman(invoice.total)} />
          <SummaryCard label="پرداخت‌شده" value={formatToman(paid)} />
          <SummaryCard
            label="مانده بدهی"
            value={formatToman(remaining)}
            tone={remaining > 0 ? 'danger' : 'success'}
          />
          <SummaryCard
            label="مهلت تسویه"
            value={invoice.dueDate ? toJalali(invoice.dueDate) : '—'}
            hint={`تاریخ فاکتور ${toJalali(invoice.invoiceDate)}`}
          />
        </div>

        <Card>
          <CardHeader className="flex-nowrap">
            <CardTitle>اقلام و بهای تمام‌شده</CardTitle>
          </CardHeader>
          <CardContent className="pb-5">
            <ScrollArea>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>کالا</TableHead>
                    <TableHead>تعداد</TableHead>
                    <TableHead>قیمت واحد</TableHead>
                    <TableHead>مبلغ خالص</TableHead>
                    <TableHead>هزینهٔ سرشکن‌شده</TableHead>
                    <TableHead>بهای تمام‌شدهٔ واحد</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoice.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="truncate">{item.product?.name ?? '—'}</span>
                          <span className="text-xs text-muted-foreground font-mono" dir="ltr">
                            {item.product?.sku}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono">
                        {formatItemQty(item.qty, item.product?.unitCode, item.product?.unit)}
                      </TableCell>
                      <TableCell className="font-mono">{formatToman(item.unitPrice)}</TableCell>
                      <TableCell className="font-mono">{formatToman(item.netAmount)}</TableCell>
                      <TableCell className="font-mono">
                        {item.allocatedExpense > 0 ? (
                          <span className="text-primary">+{formatToman(item.allocatedExpense)}</span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="font-mono font-semibold">
                        {formatToman(item.landedUnitCost)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
            {/* توضیح صریح که این عدد با «آخرین قیمت خرید» یکی نیست — سند بند ۴-۳ روی این
                تمایز تأکید دارد و اگر نوشته نشود، دو عدد متفاوت روی صفحه گیج‌کننده‌اند */}
            <p className="text-xs text-muted-foreground mt-3 leading-6">
              «بهای تمام‌شدهٔ واحد» = (مبلغ خالص + هزینهٔ سرشکن‌شده) ÷ تعداد. با ثبت هر
              هزینهٔ «محصول» روی این فاکتور، این عدد بالا می‌رود.
            </p>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <PaymentsCard
            invoice={invoice}
            remaining={remaining}
            onPay={() => setPayOpen(true)}
            onEditPayment={setEditingPayment}
            onDeletePayment={setDeletingPayment}
          />

          <Card>
            <CardHeader className="flex-nowrap"><CardTitle>اثر روی دفتر سرمایه</CardTitle></CardHeader>
            <CardContent className="pb-5">
              {(invoice.capitalMoves ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center leading-6">
                  این فاکتور هیچ حرکتی در دفتر سرمایه نساخته — سازمان شریک فعالی ندارد.
                </p>
              ) : (
                <div className="space-y-2">
                  {(invoice.capitalMoves ?? []).map((move) => (
                    <div
                      key={move.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Badge
                          variant={move.amount < 0 ? 'warning' : 'info'}
                          appearance="light"
                          size="sm"
                        >
                          {CAPITAL_MOVE_LABEL[move.kind as CapitalMoveKind] ?? move.kind}
                        </Badge>
                        <Link
                          href="/stakeholders"
                          className="text-sm hover:text-primary truncate"
                        >
                          {move.stakeholder?.name ?? '—'}
                        </Link>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">
                          {toJalali(move.occurredAt)}
                        </span>
                        <span
                          className={`font-mono text-sm ${move.amount < 0 ? 'text-destructive' : ''}`}
                        >
                          {move.amount < 0 ? '−' : '+'}
                          {formatToman(Math.abs(move.amount))}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  )
}

function PaymentsCard({
  invoice,
  remaining,
  onPay,
  onEditPayment,
  onDeletePayment,
}: {
  invoice: PurchaseInvoiceRow
  remaining: number
  onPay: () => void
  onEditPayment: (payment: PaymentOutRow) => void
  onDeletePayment: (payment: PaymentOutRow) => void
}) {
  return (
    <Card>
      <CardHeader className="flex-nowrap items-center justify-between">
        <CardTitle>پرداخت‌ها</CardTitle>
        {remaining > 0 && (
          <Button variant="primary" size="sm" onClick={onPay}>
            <KeenIcon icon="dollar" className="size-3.5" />
            ثبت پرداخت
          </Button>
        )}
      </CardHeader>
      <CardContent className="pb-5">
        {(invoice.paymentsOut ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground py-4 text-center">
            هنوز پرداختی ثبت نشده.
          </p>
        ) : (
          <div className="space-y-2">
            {(invoice.paymentsOut ?? []).map((payment) => (
              <div key={payment.id} className="rounded-md border border-border p-3 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-mono">{formatToman(payment.amount)}</span>
                  <div className="flex items-center gap-1.5">
                    <Badge variant="secondary" appearance="light" size="sm">
                      {PAYMENT_METHOD_LABEL[payment.method]}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {toJalali(payment.paidAt)}
                    </span>
                    {/* ویرایش/حذف روی هر دو حالت پیش‌نویس و تأییدشده مجاز است (فاز ۱۷
                        گام ۵) — سرور خودش حرکت‌های سرمایهٔ همین پرداخت را حذف/بازساخته
                        می‌کند، این‌جا فقط دو دکمه لازم است */}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="size-7 p-0"
                      onClick={() => onEditPayment(payment)}
                    >
                      <KeenIcon icon="pencil" className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="size-7 p-0 text-destructive hover:text-destructive"
                      onClick={() => onDeletePayment(payment)}
                    >
                      <KeenIcon icon="trash" className="size-3.5" />
                    </Button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span>
                    {payment.paidByStakeholder
                      ? `پرداخت‌کننده: ${payment.paidByStakeholder.name}`
                      : 'از صندوق شرکت'}
                  </span>
                  {payment.cardMask && (
                    <span className="font-mono" dir="ltr">**** {payment.cardMask}</span>
                  )}
                  {payment.ref && <span className="font-mono" dir="ltr">{payment.ref}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function SummaryCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string
  value: string
  hint?: string
  tone?: 'danger' | 'success'
}) {
  return (
    <Card className="p-4 flex flex-col gap-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span
        className={`text-base font-semibold font-mono ${
          tone === 'danger' ? 'text-destructive' : tone === 'success' ? 'text-success' : ''
        }`}
      >
        {value}
      </span>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </Card>
  )
}
