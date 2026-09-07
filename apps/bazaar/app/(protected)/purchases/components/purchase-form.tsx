// فاز ۱۷ گام ۱ — فرم ثبت/ویرایش فاکتور خرید.
//
// ⚠️ برخلاف فاکتور فروش، `unitPrice` این‌جا **ورودی کاربر** است و باید باشد: قیمت خرید
// همان عددی است که روی کاغذ فاکتور فروشنده نوشته و سیستم نمی‌تواند حدسش بزند.
//
// جمع‌های نمایش‌داده‌شده صرفاً پیش‌نمایش‌اند؛ عدد معتبر همان است که سرور در
// lib/purchasing/compute-items.ts حساب می‌کند (تخفیف کل به نسبت روی اقلام سرشکن می‌شود
// تا ناوردای `total === Σ netAmount` نشکند).
'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { JalaliDatePicker } from '@atlas/persian-date'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  KeenIcon,
  Label,
  ScrollArea,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@atlas/ui'
import { apiFetch } from '@/lib/api-fetch'
import {
  ExpenseLinesEditor,
  type ExpenseLineDraft,
  type ProductCostStage,
} from '@/components/expense-lines-editor'
import { formatToman, parseTomanInput } from '../../products/lib/format'
import { fromBaseQty, getUnit, validateQtyPrecision } from '@/lib/units/catalog'
import { useCreatePurchase, useSuppliers, useUpdatePurchase } from '../hooks/use-purchases'
import type { PurchaseInvoiceRow } from '../types'

/** فاکتور خرید فقط ردیف‌های مرحلهٔ «خرید» می‌گیرد — حمل ورودی، گمرک، تخلیه */
const PURCHASE_STAGES: readonly ProductCostStage[] = ['PURCHASE']

interface DraftItem {
  key: string
  productId: string
  productName: string
  productSku: string
  unit: string | null
  unitCode: string | null
  /** مقدار **نمایشی** (اعشاری، به واحد خودِ محصول) — سرور آن را به واحد پایه تبدیل می‌کند */
  qty: number
  unitPrice: number
  discountAmount: number
}

interface ProductHit {
  id: string
  name: string
  sku: string
  unit: string | null
  unitCode: string | null
  price: number | null
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

export function PurchaseForm({ invoice }: { invoice?: PurchaseInvoiceRow }) {
  const router = useRouter()
  const createMutation = useCreatePurchase()
  const updateMutation = useUpdatePurchase()
  const suppliersQuery = useSuppliers()
  const suppliers = suppliersQuery.data?.data ?? []

  const [supplierId, setSupplierId] = useState(invoice?.supplierId ?? '')
  const [supplierNumber, setSupplierNumber] = useState(invoice?.supplierNumber ?? '')
  const [invoiceDate, setInvoiceDate] = useState(invoice?.invoiceDate.slice(0, 10) ?? todayIso())
  const [dueDate, setDueDate] = useState(invoice?.dueDate?.slice(0, 10) ?? '')
  const [discount, setDiscount] = useState(invoice?.discount ?? 0)
  const [note, setNote] = useState(invoice?.note ?? '')
  const [items, setItems] = useState<DraftItem[]>(
    () =>
      invoice?.items.map((item, i) => ({
        key: `${item.id}-${i}`,
        productId: item.productId,
        productName: item.product?.name ?? '',
        productSku: item.product?.sku ?? '',
        unit: item.product?.unit ?? null,
        unitCode: item.product?.unitCode ?? null,
        // ⚠️ item.qty ذخیره‌شده مقدار **پایه** است (گرم/میلی‌لیتر/عدد)؛ فرم مقدار
        // **نمایشی** می‌گیرد و می‌سازد — برای ویرایش باید برگردد به واحد نمایش محصول.
        qty: fromBaseQty(item.qty, item.product?.unitCode ?? null),
        unitPrice: item.unitPrice,
        discountAmount: item.discountAmount,
      })) ?? [],
  )

  const [expenseLines, setExpenseLines] = useState<ExpenseLineDraft[]>(
    () =>
      invoice?.expenseLines?.map((l) => ({
        key: l.id,
        expenseCategoryId: l.expenseCategory?.id ?? null,
        categoryName: '',
        categoryStage: 'PURCHASE' as ProductCostStage,
        amount: l.amount,
      })) ?? [],
  )

  // ─── جست‌وجوی کالا ─────────────────────────────────────────────────────────
  // از همان `/api/pos/product-search` صندوق استفاده می‌شود، نه یک مسیر دوم — همان
  // نرمال‌سازی نام/SKU/بارکد فارسی، بدون کپی دوباره.
  const [productQuery, setProductQuery] = useState('')
  const [hits, setHits] = useState<ProductHit[]>([])
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const q = productQuery.trim()
    if (q.length < 2) {
      setHits([])
      return
    }
    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const res = await apiFetch<{ success: true; data: ProductHit[] }>(
          `/api/pos/product-search?q=${encodeURIComponent(q)}`,
        )
        if (!cancelled) setHits(res.data.slice(0, 20))
      } catch {
        if (!cancelled) setHits([])
      }
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [productQuery])

  function addProduct(hit: ProductHit) {
    setItems((prev) => {
      // همان کالا دو بار: تعدادش زیاد می‌شود، ردیف تکراری ساخته نمی‌شود — وگرنه سرشکن
      // هزینه روی دو ردیف نصفه انجام می‌شود و فهرست خواندنش سخت است
      const existing = prev.findIndex((i) => i.productId === hit.id)
      if (existing >= 0) {
        const next = [...prev]
        next[existing] = { ...next[existing]!, qty: next[existing]!.qty + 1 }
        return next
      }
      return [
        ...prev,
        {
          key: `${hit.id}-${Date.now()}`,
          productId: hit.id,
          productName: hit.name,
          productSku: hit.sku,
          unit: hit.unit,
          unitCode: hit.unitCode,
          qty: 1,
          unitPrice: hit.price ?? 0,
          discountAmount: 0,
        },
      ]
    })
    setProductQuery('')
    setHits([])
    searchRef.current?.focus()
  }

  function patchItem(key: string, patch: Partial<DraftItem>) {
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, ...patch } : i)))
  }

  const totals = useMemo(() => {
    // ⚠️ round دقیقاً مثل سرور: unitPrice به‌ازای واحد نمایش است، پس مبلغ خام همین
    // ضرب است — سرور هم آن را از qtyBase÷factor بازمی‌سازد که همین عدد را می‌دهد.
    const subtotal = items.reduce((sum, i) => sum + Math.round(i.qty * i.unitPrice), 0)
    const itemDiscounts = items.reduce((sum, i) => sum + i.discountAmount, 0)
    return { subtotal, itemDiscounts, total: subtotal - itemDiscounts - discount }
  }, [items, discount])

  const itemQtyError = (item: DraftItem): string | null => {
    if (!(item.qty > 0)) return 'مقدار باید بزرگ‌تر از صفر باشد'
    return validateQtyPrecision(item.qty, item.unitCode)
  }
  const hasInvalidQty = items.some((i) => itemQtyError(i) !== null)

  const pending = createMutation.isPending || updateMutation.isPending
  const canSubmit =
    Boolean(supplierId) &&
    Boolean(invoiceDate) &&
    items.length > 0 &&
    totals.total >= 0 &&
    !hasInvalidQty &&
    !pending

  async function handleSubmit() {
    if (!canSubmit) return
    const payload = {
      supplierId,
      supplierNumber: supplierNumber.trim() || null,
      invoiceDate,
      dueDate: dueDate || null,
      discount,
      note: note.trim() || null,
      items: items.map((i) => ({
        productId: i.productId,
        qty: i.qty,
        unitPrice: i.unitPrice,
        discountAmount: i.discountAmount,
      })),
      // ⚠️ همیشه فرستاده می‌شود (حتی آرایهٔ خالی): سرور `undefined` را «دست نزن» و
      // آرایهٔ خالی را «همه را پاک کن» تفسیر می‌کند. چون این فرم کل مجموعه را در دست
      // دارد، حذف آخرین ردیف باید واقعاً حذفش کند.
      expenseLines: expenseLines
        .filter((l) => l.amount > 0)
        .map((l) => ({
          expenseCategoryId: l.expenseCategoryId,
          categoryName: l.expenseCategoryId ? null : l.categoryName.trim() || null,
          categoryStage: l.expenseCategoryId ? null : l.categoryStage,
          amount: l.amount,
        })),
    }
    if (invoice) {
      await updateMutation.mutateAsync({ id: invoice.id, ...payload })
      router.refresh()
    } else {
      const res = await createMutation.mutateAsync(payload)
      router.push(`/purchases/${res.data.id}`)
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <div className="lg:col-span-2 space-y-5">
        <Card>
          <CardHeader><CardTitle>مشخصات فاکتور</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5">
            <div className="space-y-1.5">
              <Label>تأمین‌کننده <span className="text-destructive">*</span></Label>
              <Select value={supplierId} onValueChange={setSupplierId}>
                <SelectTrigger><SelectValue placeholder="انتخاب کنید" /></SelectTrigger>
                <SelectContent>
                  {suppliers.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="supplier-number">شمارهٔ فاکتور فروشنده</Label>
              <Input
                id="supplier-number"
                dir="ltr"
                placeholder="اختیاری — همان شماره‌ای که روی کاغذ است"
                value={supplierNumber}
                onChange={(e) => setSupplierNumber(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label>تاریخ فاکتور <span className="text-destructive">*</span></Label>
              <JalaliDatePicker value={invoiceDate} onChange={setInvoiceDate} />
            </div>

            <div className="space-y-1.5">
              <Label>مهلت تسویهٔ مانده</Label>
              <JalaliDatePicker value={dueDate} onChange={setDueDate} minDate={invoiceDate || undefined} />
            </div>

            {/* توضیح صریح اثر مالی. «نقدی/اعتباری» عمداً یک فیلد انتخابی نیست: یک فاکتور
                می‌تواند هم‌زمان بخشی نقد و بخشی اعتباری باشد، و آن‌چه تعیینش می‌کند
                پرداخت‌هایی است که روی همین فاکتور ثبت می‌شوند — نه یک تیک سر ثبت.
                افزودهٔ ۱۴۰۵/۰۶/۱۵: پرداخت روی همین پیش‌نویس هم مجاز است (کارت «پرداخت‌ها»
                زیر همین فرم) — متن باید این را بگوید، وگرنه با رفتار واقعی سر تأیید
                (مانده، نه کل مبلغ) نمی‌خواند. */}
            <div className="sm:col-span-2 text-xs text-muted-foreground bg-muted/50 rounded-md p-3 leading-6">
              «نقدی» یا «اعتباری» این‌جا انتخاب نمی‌شود — از روی پرداخت‌ها مشخص می‌شود.
              پرداخت را می‌توانید همین حالا، پیش از تأیید، هم ثبت کنید (کارت «پرداخت‌ها»
              پایین همین صفحه). با تأیید فاکتور، فقط مانده — یعنی مبلغی که تا آن لحظه
              پرداخت نشده — به‌عنوان «آوردهٔ اعتباری» به دفتر سرمایهٔ شرکای فعال می‌رود.
              اگر پیش از تأیید کامل پرداخت شود، هیچ آوردهٔ اعتباری‌ای ساخته نمی‌شود.
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="purchase-note">توضیح</Label>
              <Textarea
                id="purchase-note"
                rows={2}
                placeholder="اختیاری"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>اقلام</CardTitle></CardHeader>
          <CardContent className="space-y-4 pb-5">
            <div className="relative">
              <Input
                ref={searchRef}
                placeholder="جست‌وجوی کالا: نام، SKU یا بارکد"
                value={productQuery}
                onChange={(e) => setProductQuery(e.target.value)}
              />
              {hits.length > 0 && (
                <div className="absolute z-20 mt-1 w-full rounded-md border border-border bg-popover shadow-md">
                  <ScrollArea className="max-h-72">
                    {hits.map((hit) => (
                      <button
                        key={hit.id}
                        type="button"
                        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-start text-sm hover:bg-muted"
                        onClick={() => addProduct(hit)}
                      >
                        <span className="truncate">{hit.name}</span>
                        <span className="shrink-0 font-mono text-xs text-muted-foreground" dir="ltr">
                          {hit.sku}
                        </span>
                      </button>
                    ))}
                  </ScrollArea>
                </div>
              )}
            </div>

            {items.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                هنوز قلمی اضافه نشده — کالا را از کادر بالا جست‌وجو کنید.
              </p>
            ) : (
              <div className="space-y-3">
                {items.map((item) => {
                  const amount = Math.round(item.qty * item.unitPrice)
                  const unit = getUnit(item.unitCode)
                  const unitLabel = item.unitCode ? unit.label : item.unit
                  const qtyStep = unit.dimension === 'COUNT' ? 1 : 0.001
                  const qtyError = itemQtyError(item)
                  return (
                    <div key={item.key} className="rounded-md border border-border p-3 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-medium truncate">{item.productName}</span>
                          <span className="text-xs text-muted-foreground font-mono" dir="ltr">
                            {item.productSku}
                          </span>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          mode="icon"
                          size="sm"
                          aria-label="حذف قلم"
                          onClick={() => setItems((prev) => prev.filter((i) => i.key !== item.key))}
                        >
                          <KeenIcon icon="trash" className="size-3.5" />
                        </Button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <div className="space-y-1">
                          <Label className="text-xs">مقدار{unitLabel ? ` (${unitLabel})` : ''}</Label>
                          <Input
                            type="number"
                            step={qtyStep}
                            min={qtyStep}
                            dir="ltr"
                            value={item.qty}
                            onChange={(e) => patchItem(item.key, { qty: Number(e.target.value) || 0 })}
                          />
                          {qtyError && <p className="text-destructive text-[11px]">{qtyError}</p>}
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">قیمت واحد</Label>
                          <Input
                            dir="ltr"
                            inputMode="numeric"
                            value={item.unitPrice.toLocaleString('en-US')}
                            onChange={(e) =>
                              patchItem(item.key, { unitPrice: parseTomanInput(e.target.value) ?? 0 })
                            }
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">تخفیف قلم</Label>
                          <Input
                            dir="ltr"
                            inputMode="numeric"
                            value={item.discountAmount.toLocaleString('en-US')}
                            onChange={(e) =>
                              patchItem(item.key, { discountAmount: parseTomanInput(e.target.value) ?? 0 })
                            }
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">مبلغ خالص</Label>
                          <div className="h-9 flex items-center font-mono text-sm">
                            {formatToman(amount - item.discountAmount)}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* فاز ۱۷ گام ۳ بخش الف — هزینه‌ای که روی خودِ فاکتور نوشته (کرایهٔ حملی که
            فروشنده در فاکتورش آورده). فرستادن کاربر به فرم «هزینهٔ جدید» برای عددی که
            جلوی چشمش روی کاغذ است، UX بدی بود. */}
        <ExpenseLinesEditor
          lines={expenseLines}
          onChange={setExpenseLines}
          stages={PURCHASE_STAGES}
          baseAmount={totals.total}
        />
      </div>

      <div className="space-y-5">
        <Card className="lg:sticky lg:top-5">
          <CardHeader><CardTitle>جمع فاکتور</CardTitle></CardHeader>
          <CardContent className="space-y-3 pb-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">جمع اقلام</span>
              <span className="font-mono">{formatToman(totals.subtotal)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">تخفیف اقلام</span>
              <span className="font-mono">{formatToman(totals.itemDiscounts)}</span>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="header-discount" className="text-xs">تخفیف کل فاکتور</Label>
              <Input
                id="header-discount"
                dir="ltr"
                inputMode="numeric"
                value={discount.toLocaleString('en-US')}
                onChange={(e) => setDiscount(parseTomanInput(e.target.value) ?? 0)}
              />
              <p className="text-[11px] text-muted-foreground leading-5">
                به نسبت مبلغ، بین اقلام سرشکن می‌شود تا بهای تمام‌شدهٔ هر کالا درست بماند.
              </p>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-3">
              <span className="font-medium">مبلغ نهایی</span>
              <span className="font-mono font-semibold">{formatToman(totals.total)}</span>
            </div>
            {totals.total < 0 && (
              <p className="text-xs text-destructive">تخفیف از مبلغ اقلام بیشتر است.</p>
            )}

            <Button variant="primary" className="w-full" disabled={!canSubmit} onClick={handleSubmit}>
              {pending ? 'در حال ذخیره...' : invoice ? 'ذخیرهٔ تغییرات' : 'ثبت پیش‌نویس فاکتور'}
            </Button>
            {!invoice && (
              <p className="text-[11px] text-muted-foreground leading-5">
                فاکتور به‌صورت **پیش‌نویس** ثبت می‌شود. موجودی کالاها فقط با «تأیید» زیاد
                می‌شود — تا آن لحظه قابل ویرایش و حذف است.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
