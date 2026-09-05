// فاز ۱۷ گام ۳ — فرم ثبت/ویرایش سند تولید (فرآوری و بسته‌بندی).
//
// هر سه حالت آوین با **همین یک فرم**، بدون هیچ شاخهٔ جدا:
//   • بسته‌بندی      ⟹ یک ورودی فله + ردیف‌های هزینهٔ بسته‌بندی/ظرف/لیبل
//   • فرآوری واقعی   ⟹ چند ورودی با خروجی متفاوت
//   • افت وزنی       ⟹ فقط مقدار خروجی کمتر از ورودی؛ هیچ فیلد «افت» وجود ندارد
//
// ⚠️ جمع‌های نمایش‌داده‌شده صرفاً **پیش‌نمایش**‌اند. عدد معتبر همان است که سرور در
// `lib/production/compute-production-cost.ts` حساب می‌کند — به‌خصوص چون بهای ورودی‌ها
// سر تأیید **دوباره** اسنپ‌شات می‌شود (بها در لحظهٔ مصرف، نه لحظهٔ پیش‌نویس).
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
import { formatToman } from '../../products/lib/format'
import { useCreateProduction, useRecipes, useUpdateProduction } from '../hooks/use-production'
import type { ProductionOrderRow } from '../types'

/** سند تولید هم اجرت (PRODUCTION) دارد هم ظرف و لیبل (PACKAGING) — هر دو پیشنهاد می‌شوند */
const PRODUCTION_STAGES: readonly ProductCostStage[] = ['PRODUCTION', 'PACKAGING']

interface DraftInput {
  key: string
  productId: string
  productName: string
  unit: string | null
  qty: number
  /** بهای شناخته‌شدهٔ فعلی — فقط پیش‌نمایش؛ اسنپ‌شات واقعی سر تأیید گرفته می‌شود */
  unitCost: number
  /** موجودی فعلی، برای هشدار زودهنگام کمبود. null = بدون ردیابی موجودی */
  stockQty: number | null
}

interface ProductHit {
  id: string
  name: string
  sku: string
  unit: string | null
  price: number | null
  currentUnitCost?: number | null
  purchasePrice?: number | null
  stockQty?: number | null
  trackInventory?: boolean
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

let keySeq = 0
function nextKey(): string {
  keySeq += 1
  return `in-${Date.now()}-${keySeq}`
}

export function ProductionForm({ order }: { order?: ProductionOrderRow }) {
  const router = useRouter()
  const createMutation = useCreateProduction()
  const updateMutation = useUpdateProduction()
  const recipesQuery = useRecipes()
  const recipes = recipesQuery.data?.data.items ?? []

  const [recipeId, setRecipeId] = useState(order?.recipeId ?? '')
  const [producedAt, setProducedAt] = useState(order?.producedAt.slice(0, 10) ?? todayIso())
  const [note, setNote] = useState(order?.note ?? '')
  const [outputProductId, setOutputProductId] = useState(order?.outputProductId ?? '')
  const [outputProductName, setOutputProductName] = useState(order?.outputProduct?.name ?? '')
  const [outputUnit, setOutputUnit] = useState<string | null>(order?.outputProduct?.unit ?? null)
  const [outputQty, setOutputQty] = useState<number>(order?.outputQty ?? 0)
  const [expectedOutputQty, setExpectedOutputQty] = useState<number | null>(
    order?.expectedOutputQty ?? null,
  )

  const [inputs, setInputs] = useState<DraftInput[]>(
    () =>
      order?.inputs.map((i) => ({
        key: `${i.id}`,
        productId: i.productId,
        productName: i.product?.name ?? '',
        unit: i.product?.unit ?? null,
        qty: i.qty,
        unitCost: i.unitCost,
        stockQty: i.stockQtyAtProduction,
      })) ?? [],
  )

  const [expenseLines, setExpenseLines] = useState<ExpenseLineDraft[]>(
    () =>
      order?.expenseLines?.map((l) => ({
        key: l.id,
        expenseCategoryId: l.expenseCategory?.id ?? null,
        categoryName: '',
        categoryStage: 'PRODUCTION' as ProductCostStage,
        amount: l.amount,
      })) ?? [],
  )

  // ─── جست‌وجوی کالا ─────────────────────────────────────────────────────────
  // ⚠️ عمداً `/api/products/cost-search` و **نه** `/api/pos/product-search`: این فرم به
  // بهای تمام‌شده و موجودی نیاز دارد، و افزودن آن فیلدها به مسیر صندوق یعنی اپراتور
  // قیمت خرید را می‌دید (تلهٔ ۶-۸ سند). مسیر جدید پشت `requireAdmin` است.
  const [productQuery, setProductQuery] = useState('')
  const [hits, setHits] = useState<ProductHit[]>([])
  const [pickTarget, setPickTarget] = useState<'input' | 'output'>('input')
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
          `/api/products/cost-search?q=${encodeURIComponent(q)}`,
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

  function pick(hit: ProductHit) {
    if (pickTarget === 'output') {
      setOutputProductId(hit.id)
      setOutputProductName(hit.name)
      setOutputUnit(hit.unit)
    } else {
      setInputs((prev) => {
        // همان کالا دو بار: مقدارش جمع می‌شود، ردیف تکراری ساخته نمی‌شود — سرور هم
        // با `@@unique` روی فرمول همین را می‌خواهد و فهرست خواندنش ساده‌تر است.
        const existing = prev.findIndex((i) => i.productId === hit.id)
        if (existing >= 0) {
          const next = [...prev]
          next[existing] = { ...next[existing]!, qty: next[existing]!.qty + 1 }
          return next
        }
        return [
          ...prev,
          {
            key: nextKey(),
            productId: hit.id,
            productName: hit.name,
            unit: hit.unit,
            qty: 1,
            unitCost: hit.currentUnitCost ?? hit.purchasePrice ?? 0,
            stockQty: hit.trackInventory === false ? null : (hit.stockQty ?? 0),
          },
        ]
      })
    }
    setProductQuery('')
    setHits([])
    searchRef.current?.focus()
  }

  function patchInput(key: string, patch: Partial<DraftInput>) {
    setInputs((prev) => prev.map((i) => (i.key === key ? { ...i, ...patch } : i)))
  }

  // ─── اعمال فرمول ───────────────────────────────────────────────────────────
  // ⚠️ فرمول فقط **پیش‌فرض** را پر می‌کند و بعدش کاملاً قابل ویرایش است. سند صریح
  // است: مقدار واقعی مصرف و تولید همیشه دست کاربر می‌ماند.
  async function applyRecipe(id: string) {
    setRecipeId(id)
    const recipe = recipes.find((r) => r.id === id)
    if (!recipe) return

    setOutputProductId(recipe.outputProductId)
    setOutputProductName(recipe.outputProduct?.name ?? '')
    setOutputUnit(recipe.outputProduct?.unit ?? null)
    setOutputQty(recipe.outputQty)
    setExpectedOutputQty(recipe.outputQty)
    setInputs(
      recipe.inputs.map((i) => ({
        key: nextKey(),
        productId: i.productId,
        productName: i.product?.name ?? '',
        unit: i.product?.unit ?? null,
        qty: i.qty,
        unitCost: 0, // با تأیید از روی بهای واقعی پر می‌شود
        stockQty: null,
      })),
    )
  }

  const inputsTotal = useMemo(
    () => inputs.reduce((sum, i) => sum + i.qty * i.unitCost, 0),
    [inputs],
  )

  // هشدار زودهنگام کمبود — همان چیزی که سرور هم موقع ثبت می‌گوید، ولی این‌جا کاربر
  // **پیش از** ثبت می‌بیند. جلوی ثبت را نمی‌گیرد (تصمیم سعید: بلاک نکن، ثبت کن).
  const shortages = useMemo(
    () => inputs.filter((i) => i.stockQty !== null && i.qty > i.stockQty),
    [inputs],
  )

  const yieldInfo = useMemo(() => {
    if (!expectedOutputQty || expectedOutputQty <= 0 || !outputQty) return null
    return {
      varianceQty: expectedOutputQty - outputQty,
      yieldPercent: Math.round((outputQty / expectedOutputQty) * 1000) / 10,
    }
  }, [expectedOutputQty, outputQty])

  const pending = createMutation.isPending || updateMutation.isPending
  const canSubmit = Boolean(outputProductId) && outputQty > 0 && Boolean(producedAt) && !pending

  async function handleSubmit() {
    if (!canSubmit) return
    const payload = {
      recipeId: recipeId || null,
      outputProductId,
      outputQty,
      expectedOutputQty: expectedOutputQty && expectedOutputQty > 0 ? expectedOutputQty : null,
      producedAt,
      note: note.trim() || null,
      inputs: inputs.map((i) => ({ productId: i.productId, qty: i.qty })),
      expenseLines: expenseLines
        .filter((l) => l.amount > 0)
        .map((l) => ({
          expenseCategoryId: l.expenseCategoryId,
          categoryName: l.expenseCategoryId ? null : l.categoryName.trim() || null,
          categoryStage: l.expenseCategoryId ? null : l.categoryStage,
          amount: l.amount,
        })),
    }
    if (order) {
      await updateMutation.mutateAsync({ id: order.id, ...payload })
      router.refresh()
    } else {
      const res = await createMutation.mutateAsync(payload)
      router.push(`/production/${res.data.id}`)
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <div className="lg:col-span-2 space-y-5">
        <Card>
          <CardHeader><CardTitle>مشخصات سند تولید</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5">
            <div className="space-y-1.5">
              <Label>فرمول (اختیاری)</Label>
              <Select value={recipeId || '__none__'} onValueChange={(v) => applyRecipe(v === '__none__' ? '' : v)}>
                <SelectTrigger><SelectValue placeholder="بدون فرمول" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">بدون فرمول — تولید موردی</SelectItem>
                  {recipes.map((r) => (
                    <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                فرمول فقط مقادیر را پیش‌فرض پر می‌کند — بعدش همه‌چیز قابل ویرایش است.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label>تاریخ تولید <span className="text-destructive">*</span></Label>
              <JalaliDatePicker value={producedAt} onChange={(v) => setProducedAt(v ?? '')} />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>کالای خروجی <span className="text-destructive">*</span></Label>
              <div className="flex gap-2">
                <Input value={outputProductName} readOnly placeholder="از جست‌وجوی پایین انتخاب کنید" />
                <Button
                  type="button"
                  variant={pickTarget === 'output' ? 'mono' : 'outline'}
                  onClick={() => setPickTarget('output')}
                >
                  انتخاب خروجی
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>
                مقدار واقعی تولیدشده <span className="text-destructive">*</span>
                {outputUnit ? <span className="text-muted-foreground"> ({outputUnit})</span> : null}
              </Label>
              <Input
                inputMode="numeric"
                value={outputQty || ''}
                onChange={(e) => setOutputQty(Number(e.target.value.replace(/\D/g, '')) || 0)}
              />
            </div>

            <div className="space-y-1.5">
              <Label>مقدار مورد انتظار</Label>
              <Input
                inputMode="numeric"
                value={expectedOutputQty ?? ''}
                onChange={(e) => {
                  const v = Number(e.target.value.replace(/\D/g, ''))
                  setExpectedOutputQty(v > 0 ? v : null)
                }}
                placeholder="اختیاری"
              />
              <p className="text-xs text-muted-foreground">
                خالی یعنی «نامعلوم». فقط برای دیدن بازده است و هیچ اثری بر بها ندارد.
              </p>
            </div>

            {yieldInfo && (
              <div className="sm:col-span-2 rounded-lg bg-muted/50 p-3 text-sm flex flex-wrap gap-x-6 gap-y-1">
                <span>
                  بازده: <b>{yieldInfo.yieldPercent.toLocaleString('fa-IR')}٪</b>
                </span>
                <span>
                  {yieldInfo.varianceQty > 0 ? 'کسری' : yieldInfo.varianceQty < 0 ? 'مازاد' : 'انحراف'}:{' '}
                  <b>{Math.abs(yieldInfo.varianceQty).toLocaleString('fa-IR')}</b>
                </span>
              </div>
            )}

            <div className="space-y-1.5 sm:col-span-2">
              <Label>یادداشت</Label>
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
            </div>
          </CardContent>
        </Card>

        {/* ─── ورودی‌ها ─────────────────────────────────────────────────────── */}
        <Card>
          <CardHeader className="flex-row items-center justify-between gap-2">
            <CardTitle>ورودی‌های مصرف‌شده</CardTitle>
            <Button
              type="button"
              variant={pickTarget === 'input' ? 'mono' : 'outline'}
              size="sm"
              onClick={() => setPickTarget('input')}
            >
              افزودن ورودی
            </Button>
          </CardHeader>
          <CardContent className="space-y-3 pb-5">
            <div className="space-y-1.5">
              <Input
                ref={searchRef}
                value={productQuery}
                onChange={(e) => setProductQuery(e.target.value)}
                placeholder={
                  pickTarget === 'output'
                    ? 'جست‌وجوی کالای خروجی — نام، SKU یا بارکد'
                    : 'جست‌وجوی کالای ورودی — نام، SKU یا بارکد'
                }
              />
              {hits.length > 0 && (
                <div className="border border-border rounded-lg divide-y divide-border max-h-64 overflow-auto">
                  {hits.map((hit) => (
                    <button
                      key={hit.id}
                      type="button"
                      className="w-full text-start px-3 py-2 hover:bg-muted text-sm flex justify-between gap-3"
                      onClick={() => pick(hit)}
                    >
                      <span>{hit.name}</span>
                      <span className="text-muted-foreground text-xs">{hit.sku}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {inputs.length === 0 && (
              <p className="text-sm text-muted-foreground">
                هنوز ورودی‌ای اضافه نشده. تولیدی که فقط هزینه دارد (مثلاً بسته‌بندی کالای امانی) هم
                معتبر است.
              </p>
            )}

            {inputs.map((i) => {
              const short = i.stockQty !== null && i.qty > i.stockQty
              return (
                <div
                  key={i.key}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end border-b border-border pb-3 last:border-0"
                >
                  <div className="sm:col-span-5">
                    <div className="text-sm font-medium">{i.productName}</div>
                    <div className="text-xs text-muted-foreground">
                      {i.stockQty === null
                        ? 'بدون ردیابی موجودی'
                        : `موجودی: ${i.stockQty.toLocaleString('fa-IR')}`}
                    </div>
                  </div>
                  <div className="sm:col-span-3 space-y-1.5">
                    <Label className="text-xs">
                      مقدار مصرفی{i.unit ? ` (${i.unit})` : ''}
                    </Label>
                    <Input
                      inputMode="numeric"
                      value={i.qty || ''}
                      onChange={(e) =>
                        patchInput(i.key, { qty: Number(e.target.value.replace(/\D/g, '')) || 0 })
                      }
                    />
                  </div>
                  <div className="sm:col-span-3 text-sm">
                    <div className="text-xs text-muted-foreground">بهای تقریبی</div>
                    <div>{formatToman(i.qty * i.unitCost)} تومان</div>
                  </div>
                  <div className="sm:col-span-1 flex justify-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setInputs((prev) => prev.filter((x) => x.key !== i.key))}
                      aria-label="حذف ورودی"
                    >
                      <KeenIcon icon="trash" className="size-4 text-destructive" />
                    </Button>
                  </div>
                  {short && (
                    <div className="sm:col-span-12 text-xs text-warning">
                      موجودی این کالا کمتر از مقدار مصرفی است — ثبت **بلاک نمی‌شود**، ولی کسری روی
                      سند ذخیره می‌شود تا بعداً بررسی شود.
                    </div>
                  )}
                </div>
              )
            })}
          </CardContent>
        </Card>

        <ExpenseLinesEditor
          lines={expenseLines}
          onChange={setExpenseLines}
          stages={PRODUCTION_STAGES}
          baseAmount={inputsTotal}
          outputQty={outputQty}
        />
      </div>

      {/* ─── ستون کناری ───────────────────────────────────────────────────── */}
      <div className="space-y-5">
        <Card>
          <CardHeader><CardTitle>جمع‌بندی</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm pb-5">
            <div className="flex justify-between">
              <span className="text-muted-foreground">جمع بهای ورودی‌ها</span>
              <span>{formatToman(inputsTotal)} تومان</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">جمع ردیف‌های هزینه</span>
              <span>{formatToman(expenseLines.reduce((s, l) => s + l.amount, 0))} تومان</span>
            </div>
            <div className="flex justify-between border-t border-border pt-2 font-medium">
              <span>بهای کل</span>
              <span>
                {formatToman(inputsTotal + expenseLines.reduce((s, l) => s + l.amount, 0))} تومان
              </span>
            </div>

            {shortages.length > 0 && (
              <div className="rounded-lg bg-warning/10 text-warning p-3 text-xs mt-3">
                {shortages.length.toLocaleString('fa-IR')} ورودی موجودی کافی ندارد. ثبت انجام می‌شود و
                کسری روی سند ذخیره می‌گردد.
              </div>
            )}

            <p className="text-xs text-muted-foreground pt-2">
              این اعداد پیش‌نمایش‌اند. بهای نهایی سر تأیید سند حساب می‌شود، چون بهای ورودی‌ها همان
              لحظه دوباره اسنپ‌شات می‌شود.
            </p>

            <Button className="w-full mt-3" onClick={handleSubmit} disabled={!canSubmit}>
              {order ? 'ذخیرهٔ تغییرات' : 'ثبت سند تولید'}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
