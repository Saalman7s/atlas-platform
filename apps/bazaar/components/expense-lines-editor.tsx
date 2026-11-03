// فاز ۱۷ گام ۳ بخش الف — ویرایشگر «ردیف‌های هزینهٔ پویا روی سند».
//
// سعید (۱۴۰۵/۰۶/۱۴): «فیلد هزینه مشخص بشه برای هر فاکتور، مثلاً در خرید اولیه فیلد یک
// بشه حمل و نقل، و امکان اضافه کردن فیلد هزینه باشه به صورت پویا… که در هر مرحله قیمت
// تمام‌شده مشخص بشه به صورت خودکار.»
//
// ⚠️ این کامپوننت عمداً در `components/` است نه داخل یکی از دو صفحه: هم فرم فاکتور خرید
// و هم فرم سند تولید از آن استفاده می‌کنند و دو کپی یعنی روزی یکی «افزودن ردیف» را
// می‌گیرد و دیگری نه.
//
// ⚠️ خودش هیچ‌چیز ذخیره نمی‌کند — فقط مجموعهٔ ردیف‌ها را بالا می‌دهد و فرم والد آن را
// همراه بدنهٔ سند می‌فرستد. ذخیره‌سازی سمت سرور یکی است: هر ردیف یک `ExpenseDoc` با
// `kind = PRODUCT_COST` که ۱۰۰٪ به همان سند تخصیص می‌خورد (`lib/costing/expense-lines.ts`).
'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  KeenIcon,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@atlas/ui'
import { apiFetch } from '@/lib/api-fetch'
import { useMoney } from '@/hooks/use-money'

/** مرحله‌هایی که وارد بهای تمام‌شده می‌شوند — تنها مرحله‌های مجاز برای ردیف روی سند */
export type ProductCostStage = 'PURCHASE' | 'PRODUCTION' | 'PACKAGING'

export const PRODUCT_COST_STAGE_LABEL: Record<ProductCostStage, string> = {
  PURCHASE: 'خرید',
  PRODUCTION: 'تولید و فرآوری',
  PACKAGING: 'بسته‌بندی',
}

export interface ExpenseLineDraft {
  key: string
  expenseCategoryId: string | null
  /** وقتی کاربر «ردیف دلخواه» می‌سازد و دسته‌ای با این نام هنوز نیست */
  categoryName: string
  categoryStage: ProductCostStage
  amount: number
}

export interface ExpenseCategoryOption {
  id: string
  name: string
  stage: ProductCostStage | 'SALES' | 'OVERHEAD'
  parent?: { id: string; name: string } | null
}

export interface ExpenseLinesEditorProps {
  lines: ExpenseLineDraft[]
  onChange: (lines: ExpenseLineDraft[]) => void
  /**
   * مرحله‌هایی که این سند پیشنهاد می‌دهد. فاکتور خرید فقط `PURCHASE`؛ سند تولید هر دو
   * `PRODUCTION` و `PACKAGING` — چون یک سند بسته‌بندی هم‌زمان اجرت و ظرف و لیبل دارد.
   */
  stages: readonly ProductCostStage[]
  /** فقط برای نمایش «بهای تمام‌شده در این مرحله» — محاسبهٔ معتبر سمت سرور است */
  baseAmount?: number
  outputQty?: number
  disabled?: boolean
}

let keySeq = 0
function nextKey(): string {
  keySeq += 1
  return `line-${Date.now()}-${keySeq}`
}

export function newExpenseLine(stage: ProductCostStage): ExpenseLineDraft {
  return { key: nextKey(), expenseCategoryId: null, categoryName: '', categoryStage: stage, amount: 0 }
}

/**
 * ردیف‌های پیش‌فرض یک سند تازه — از دسته‌های **موجودِ** همان مرحله ساخته می‌شوند.
 *
 * ⚠️ فهرست هاردکد نام نیست (نسخهٔ اول این‌طور بود و با تصمیم ۱۴۰۵/۰۶/۱۵ عوض شد):
 * سازمانی که دستهٔ دلخواه «هزینهٔ سلفون‌کشی» با مرحلهٔ PACKAGING بسازد، خودبه‌خود در
 * فرم بسته‌بندی پیشنهاد می‌شود بدون آنکه کسی کد را به‌روز کند.
 */
export function defaultExpenseLines(
  categories: ExpenseCategoryOption[],
  stages: readonly ProductCostStage[],
): ExpenseLineDraft[] {
  return categories
    .filter((c) => (stages as readonly string[]).includes(c.stage))
    .map((c) => ({
      key: nextKey(),
      expenseCategoryId: c.id,
      categoryName: '',
      categoryStage: c.stage as ProductCostStage,
      amount: 0,
    }))
}

export function useProductCostCategories(stages: readonly ProductCostStage[]) {
  const [categories, setCategories] = useState<ExpenseCategoryOption[]>([])
  const [loaded, setLoaded] = useState(false)
  const stageKey = stages.join(',')

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        // `kind=PRODUCT_COST` سمت سرور فیلتر می‌شود تا دستهٔ هزینهٔ دوره (اجاره، حقوق،
        // حمل فروش) اصلاً به این کشو نرسد — آن‌ها روی سند نوشته نمی‌شوند.
        const res = await apiFetch<{ success: true; data: { items: ExpenseCategoryOption[] } }>(
          '/api/expense-categories?kind=PRODUCT_COST',
        )
        if (!cancelled) setCategories(res.data.items)
      } catch {
        if (!cancelled) setCategories([])
      } finally {
        if (!cancelled) setLoaded(true)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [stageKey])

  return { categories, loaded }
}

export function ExpenseLinesEditor({
  lines,
  onChange,
  stages,
  baseAmount,
  outputQty,
  disabled,
}: ExpenseLinesEditorProps) {
  const { formatMoney: fmt, parseMoneyInput, rialEquivalentHint, unitLabel, display } = useMoney()
  const toInput = (rial: number) => display.unit === 'TOMAN'
    ? Math.round(rial / 10).toLocaleString('en-US')
    : rial.toLocaleString('en-US')
  const { categories } = useProductCostCategories(stages)

  const total = useMemo(() => lines.reduce((sum, l) => sum + (l.amount || 0), 0), [lines])

  function patch(key: string, next: Partial<ExpenseLineDraft>) {
    onChange(lines.map((l) => (l.key === key ? { ...l, ...next } : l)))
  }

  function remove(key: string) {
    onChange(lines.filter((l) => l.key !== key))
  }

  function add() {
    onChange([...lines, newExpenseLine(stages[0] ?? 'PURCHASE')])
  }

  // بهای تمام‌شدهٔ پیش‌نمایش — «به صورت خودکار» که سعید خواست. عدد معتبر سمت سرور است.
  const preview = useMemo(() => {
    if (baseAmount == null) return null
    const totalCost = baseAmount + total
    return {
      totalCost,
      unitCost: outputQty && outputQty > 0 ? Math.round(totalCost / outputQty) : null,
    }
  }, [baseAmount, total, outputQty])

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2">
        <CardTitle>ردیف‌های هزینه</CardTitle>
        <Button type="button" variant="outline" size="sm" onClick={add} disabled={disabled}>
          <KeenIcon icon="plus" className="size-4" />
          افزودن ردیف هزینه
        </Button>
      </CardHeader>
      <CardContent className="space-y-3 pb-5">
        {lines.length === 0 && (
          <p className="text-sm text-muted-foreground">
            هیچ ردیف هزینه‌ای ثبت نشده. هزینه‌هایی که روی خودِ این سند نوشته‌اند — مثل کرایهٔ حمل که
            فروشنده در فاکتورش آورده — این‌جا وارد می‌شوند و مستقیم وارد بهای تمام‌شده می‌گردند.
          </p>
        )}

        {lines.map((line) => (
          <div
            key={line.key}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end border-b border-border pb-3 last:border-0"
          >
            <div className="sm:col-span-5 space-y-1.5">
              <Label className="text-xs">عنوان هزینه</Label>
              <Select
                value={line.expenseCategoryId ?? '__custom__'}
                onValueChange={(v) =>
                  patch(line.key, {
                    expenseCategoryId: v === '__custom__' ? null : v,
                    ...(v === '__custom__' ? {} : { categoryName: '' }),
                  })
                }
                disabled={disabled}
              >
                <SelectTrigger><SelectValue placeholder="انتخاب کنید" /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.parent ? `${c.parent.name} › ${c.name}` : c.name}
                    </SelectItem>
                  ))}
                  <SelectItem value="__custom__">+ ردیف هزینهٔ جدید…</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* «افزودن فیلد» یعنی ساخت یک ExpenseCategory — نه یک ستون جدید در دیتابیس */}
            {line.expenseCategoryId === null && (
              <>
                <div className="sm:col-span-3 space-y-1.5">
                  <Label className="text-xs">نام ردیف جدید</Label>
                  <Input
                    value={line.categoryName}
                    onChange={(e) => patch(line.key, { categoryName: e.target.value })}
                    placeholder="مثلاً هزینهٔ سلفون‌کشی"
                    disabled={disabled}
                  />
                </div>
                {stages.length > 1 && (
                  <div className="sm:col-span-2 space-y-1.5">
                    <Label className="text-xs">مرحله</Label>
                    <Select
                      value={line.categoryStage}
                      onValueChange={(v) => patch(line.key, { categoryStage: v as ProductCostStage })}
                      disabled={disabled}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {stages.map((s) => (
                          <SelectItem key={s} value={s}>{PRODUCT_COST_STAGE_LABEL[s]}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </>
            )}

            <div
              className={
                line.expenseCategoryId === null && stages.length > 1
                  ? 'sm:col-span-1 space-y-1.5'
                  : line.expenseCategoryId === null
                    ? 'sm:col-span-3 space-y-1.5'
                    : 'sm:col-span-6 space-y-1.5'
              }
            >
              <Label className="text-xs">مبلغ ({unitLabel})</Label>
              <Input
                inputMode="numeric"
                value={line.amount ? toInput(line.amount) : ''}
                onChange={(e) => patch(line.key, { amount: parseMoneyInput(e.target.value) ?? 0 })}
                disabled={disabled}
              />
              {rialEquivalentHint(line.amount || null) && (
                <p className="text-[11px] text-muted-foreground">{rialEquivalentHint(line.amount || null)}</p>
              )}
            </div>

            <div className="sm:col-span-1 flex justify-end">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => remove(line.key)}
                disabled={disabled}
                aria-label="حذف ردیف هزینه"
              >
                <KeenIcon icon="trash" className="size-4 text-destructive" />
              </Button>
            </div>
          </div>
        ))}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-sm">
          <span className="text-muted-foreground">جمع ردیف‌های هزینه</span>
          <span className="font-medium">{fmt(total)}</span>
        </div>

        {preview && (
          // ⚠️ فقط پیش‌نمایش. عدد معتبر همان است که سرور حساب می‌کند — این‌جا برای این
          // است که کاربر «در هر مرحله قیمت تمام‌شده» را همان لحظه ببیند.
          <div className="rounded-lg bg-muted/50 p-3 space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">بهای کل (ورودی‌ها + هزینه‌ها)</span>
              <span className="font-medium">{fmt(preview.totalCost)}</span>
            </div>
            {preview.unitCost !== null && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">بهای تمام‌شدهٔ هر واحد خروجی</span>
                <span className="font-medium">{fmt(preview.unitCost)}</span>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
