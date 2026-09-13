// فاز ۱۷ گام ۳ — نمای یک سند تولید.
//
// این صفحه باید سه چیز را **صریح** نشان دهد، چون هر سه جایی هستند که عدد می‌تواند
// گمراه‌کننده شود:
//   ۱. تفکیک `totalCost` (دقیق) از `outputUnitCost × outputQty` (گردشده)
//   ۲. کمبود ورودی — دادهٔ خامی که بعداً در دفتر مغایرت (فاز ۱۹) بررسی می‌شود
//   ۳. بازده خروجی — با تفکیک «انتظار نامعلوم» از «انحراف صفر»
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toJalali } from '@atlas/persian-date'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  KeenIcon,
} from '@atlas/ui'
import { formatToman } from '../../products/lib/format'
import { formatItemQty } from '@/lib/units/format-item-qty'
import { formatMassBalanceMessage } from '@/lib/production/mass-balance'
import {
  useConfirmProduction,
  useDeleteProduction,
  useProductionOrder,
} from '../hooks/use-production'
import { ProductionForm } from './production-form'
import {
  PRODUCTION_STATUS_LABEL,
  expenseLinesTotal,
  inputsTotal,
  massBalance,
  outputYield,
  type ProductionOrderRow,
} from '../types'

export function ProductionDetail({ id }: { id: string }) {
  const router = useRouter()
  const { data, isLoading } = useProductionOrder(id)
  const confirmMutation = useConfirmProduction()
  const deleteMutation = useDeleteProduction()
  const [editing, setEditing] = useState(false)

  const order = data?.data
  if (isLoading) return <p className="text-muted-foreground">در حال بارگذاری…</p>
  if (!order) return <p className="text-muted-foreground">سند تولید یافت نشد</p>

  const isDraft = order.status === 'DRAFT'
  if (editing && isDraft) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" onClick={() => setEditing(false)}>
          انصراف از ویرایش
        </Button>
        <ProductionForm order={order} />
      </div>
    )
  }

  const inTotal = inputsTotal(order)
  const expTotal = expenseLinesTotal(order)
  const y = outputYield(order)
  const balance = massBalance(order)
  // ⚠️ همان اختلافی که انحراف ۶ سند برای landedUnitCost پذیرفت: ضربِ عدد گردشده لزوماً
  // به بهای دقیق نمی‌رسد. پنهانش نمی‌کنیم — صریح نشانش می‌دهیم.
  const roundingDelta = order.outputUnitCost * order.outputQty - order.totalCost

  // ⚠️ داخل closure گرفته می‌شود نه `order.id`: TypeScript narrowing حاصل از
  // `if (!order) return` را داخل تابع تودرتو حفظ نمی‌کند.
  const orderId = order.id

  async function handleConfirm() {
    await confirmMutation.mutateAsync(orderId)
    router.refresh()
  }

  async function handleDelete() {
    await deleteMutation.mutateAsync(orderId)
    router.push('/production')
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <div className="lg:col-span-2 space-y-5">
        <Card>
          <CardHeader className="flex-row items-center justify-between gap-2">
            <CardTitle>سند تولید</CardTitle>
            <Badge variant={order.status === 'CONFIRMED' ? 'success' : 'secondary'}>
              {PRODUCTION_STATUS_LABEL[order.status]}
            </Badge>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 text-sm">
            <Field label="تاریخ تولید" value={toJalali(order.producedAt)} />
            <Field label="کالای خروجی" value={order.outputProduct?.name ?? '—'} />
            <Field
              label="مقدار واقعی تولیدشده"
              value={formatItemQty(order.outputQty, order.outputProduct?.unitCode, order.outputProduct?.unit)}
            />
            <Field label="ترکیب" value={order.recipe ? 'بر اساس ترکیب تعریف‌شده' : 'بدون ترکیب — تولید موردی'} />
            {order.note && <Field label="یادداشت" value={order.note} className="sm:col-span-2" />}
          </CardContent>
        </Card>

        {/* ─── بازده خروجی ──────────────────────────────────────────────────── */}
        <Card>
          <CardHeader><CardTitle>بازده خروجی</CardTitle></CardHeader>
          <CardContent className="pb-5 text-sm">
            {y.yieldPercent === null ? (
              <p className="text-muted-foreground">
                مقدار مورد انتظار برای این سند ثبت نشده، پس بازده **نامعلوم** است — این با «بازده
                ۱۰۰٪» یکی نیست.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <Field label="مورد انتظار" value={order.expectedOutputQty!.toLocaleString('fa-IR')} />
                <Field label="واقعی" value={order.outputQty.toLocaleString('fa-IR')} />
                <Field
                  label={y.varianceQty! > 0 ? 'کسری' : y.varianceQty! < 0 ? 'مازاد' : 'انحراف'}
                  value={Math.abs(y.varianceQty!).toLocaleString('fa-IR')}
                />
                <Field
                  label="درصد بازده"
                  value={`${y.yieldPercent.toLocaleString('fa-IR')}٪`}
                  className={y.yieldPercent < 90 ? 'text-warning' : undefined}
                />
              </div>
            )}
          </CardContent>
        </Card>

        {/* ─── بررسی تراز تولید (فیچر واحد واقعی) ──────────────────────────────
            فقط وقتی ورودی‌ها و خروجی هم‌بُعدند (مثلاً همه وزن) نمایش داده می‌شود؛
            بُعدهای ناهمگون (وزن ← حجم) اصلاً کارتی ندارند — نه هشدار خالی. */}
        {balance && (
          <Card>
            <CardHeader><CardTitle>تراز تولید</CardTitle></CardHeader>
            <CardContent className="pb-5 text-sm">
              <p className={balance.diff === 0 ? 'text-muted-foreground' : undefined}>
                {formatMassBalanceMessage(balance)}
              </p>
            </CardContent>
          </Card>
        )}

        {/* ─── ورودی‌ها ─────────────────────────────────────────────────────── */}
        <Card>
          <CardHeader><CardTitle>ورودی‌های مصرف‌شده</CardTitle></CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th className="text-start p-3 font-medium">کالا</th>
                    <th className="text-start p-3 font-medium">مقدار مصرفی</th>
                    <th className="text-start p-3 font-medium">بهای واحد</th>
                    <th className="text-start p-3 font-medium">مبلغ</th>
                    <th className="text-start p-3 font-medium">کمبود</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {order.inputs.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-muted-foreground">
                        این سند ورودی انباری ندارد — فقط از ردیف‌های هزینه ساخته شده
                      </td>
                    </tr>
                  )}
                  {order.inputs.map((i) => (
                    <tr key={i.id}>
                      <td className="p-3">{i.product?.name}</td>
                      <td className="p-3">{formatItemQty(i.qty, i.product?.unitCode, i.product?.unit)}</td>
                      <td className="p-3">{formatToman(i.unitCost)}</td>
                      <td className="p-3">{formatToman(i.amount)}</td>
                      <td className="p-3">
                        {i.shortageQty > 0 ? (
                          <span className="text-warning">
                            {i.shortageQty.toLocaleString('fa-IR')}
                            <span className="text-xs text-muted-foreground">
                              {' '}
                              (موجودی سیستمی: {i.stockQtyAtProduction?.toLocaleString('fa-IR') ?? '—'})
                            </span>
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* ─── ردیف‌های هزینه ───────────────────────────────────────────────── */}
        <Card>
          <CardHeader><CardTitle>ردیف‌های هزینهٔ این سند</CardTitle></CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th className="text-start p-3 font-medium">عنوان</th>
                    <th className="text-start p-3 font-medium">دسته</th>
                    <th className="text-start p-3 font-medium">مبلغ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(order.expenseLines ?? []).length === 0 && (
                    <tr>
                      <td colSpan={3} className="p-6 text-center text-muted-foreground">
                        ردیف هزینه‌ای ثبت نشده
                      </td>
                    </tr>
                  )}
                  {(order.expenseLines ?? []).map((l) => (
                    <tr key={l.id}>
                      <td className="p-3">{l.title}</td>
                      <td className="p-3 text-muted-foreground">{l.expenseCategory?.name}</td>
                      <td className="p-3">{formatToman(l.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="px-3 pb-4 pt-3 text-xs text-muted-foreground">
              هر ردیف یک سند هزینهٔ مستقل با دستهٔ «هزینهٔ محصول» است که ۱۰۰٪ به همین سند تخصیص
              خورده — پس در گزارش هزینه‌ها **دقیقاً یک بار** دیده می‌شود، نه دو بار.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* ─── ستون کناری ───────────────────────────────────────────────────── */}
      <div className="space-y-5">
        <Card>
          <CardHeader><CardTitle>بهای تمام‌شده</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm pb-5">
            <Row label="جمع بهای ورودی‌ها" value={`${formatToman(inTotal)} تومان`} />
            <Row label="جمع ردیف‌های هزینه" value={`${formatToman(expTotal)} تومان`} />
            <div className="border-t border-border pt-2">
              <Row label="بهای کل (دقیق)" value={`${formatToman(order.totalCost)} تومان`} bold />
            </div>
            <Row
              label="بهای هر واحد خروجی"
              value={`${formatToman(order.outputUnitCost)} تومان`}
              bold
            />

            {roundingDelta !== 0 && (
              // صریح، نه پنهان: کاربر نباید فکر کند «۱ تومان گم شد».
              <p className="text-xs text-muted-foreground pt-2 border-t border-border">
                بهای هر واحد گرد شده است، پس ضربش در مقدار خروجی{' '}
                {formatToman(Math.abs(roundingDelta))} تومان با بهای کل فرق دارد. عدد ممیزی‌پذیر
                همان «بهای کل (دقیق)» است.
              </p>
            )}

            {order.status === 'CONFIRMED' && (
              <p className="text-xs text-muted-foreground pt-2">
                این عدد روی «بهای تمام‌شدهٔ جاری» کالای خروجی نشست و مبنای پیشنهاد قیمت فروش است —
                عددی **تقریبی** و در-دسترس، نه میانگین موزون دوره‌ای که سر بستن دوره حساب می‌شود.
              </p>
            )}
          </CardContent>
        </Card>

        {isDraft && (
          <Card>
            <CardContent className="space-y-2 pt-5 pb-5">
              <Button className="w-full" onClick={handleConfirm} disabled={confirmMutation.isPending}>
                <KeenIcon icon="check" className="size-4" />
                تأیید سند تولید
              </Button>
              <p className="text-xs text-muted-foreground">
                با تأیید، ورودی‌ها از انبار کم و کالای خروجی وارد می‌شود. بهای ورودی‌ها همان لحظه
                دوباره اسنپ‌شات می‌گیرد.
              </p>
              <Button variant="outline" className="w-full" onClick={() => setEditing(true)}>
                ویرایش پیش‌نویس
              </Button>
              <Button
                variant="ghost"
                className="w-full text-destructive"
                onClick={handleDelete}
                disabled={deleteMutation.isPending}
              >
                حذف پیش‌نویس
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

function Field({
  label,
  value,
  className,
}: {
  label: string
  value: string
  className?: string
}) {
  return (
    <div className={className}>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-medium">{value}</div>
    </div>
  )
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between ${bold ? 'font-medium' : ''}`}>
      <span className={bold ? '' : 'text-muted-foreground'}>{label}</span>
      <span>{value}</span>
    </div>
  )
}
