// فاز ۱۷ گام ۳ — فهرست و ویرایش فرمول‌های تولید.
'use client'

import { useEffect, useRef, useState } from 'react'
import {
  Button,
  Card,
  CardContent,
  Input,
  KeenIcon,
  Label,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  Textarea,
} from '@atlas/ui'
import { apiFetch } from '@/lib/api-fetch'
import { fromBaseQty, getUnit, validateQtyPrecision } from '@/lib/units/catalog'
import { formatItemQty } from '@/lib/units/format-item-qty'
import {
  useCreateRecipe,
  useDeleteRecipe,
  useRecipes,
  useUpdateRecipe,
} from '../../production/hooks/use-production'
import type { RecipeRow } from '../../production/types'

interface ProductHit {
  id: string
  name: string
  sku: string
  unit: string | null
  unitCode: string | null
}

interface DraftInput {
  key: string
  productId: string
  productName: string
  unit: string | null
  unitCode: string | null
  /** مقدار **نمایشی** (اعشاری، به واحد خودِ محصول) */
  qty: number
}

let keySeq = 0
const nextKey = () => `r-${Date.now()}-${(keySeq += 1)}`

export function RecipeList() {
  const { data, isLoading } = useRecipes(true)
  const recipes = data?.data.items ?? []
  const [editing, setEditing] = useState<RecipeRow | 'new' | null>(null)
  const deleteMutation = useDeleteRecipe()

  return (
    <div className="space-y-4">
      <Button variant="mono" onClick={() => setEditing('new')}>
        <KeenIcon icon="plus" className="size-4" />
        فرمول جدید
      </Button>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="text-start p-3 font-medium">نام فرمول</th>
                  <th className="text-start p-3 font-medium">کالای خروجی</th>
                  <th className="text-start p-3 font-medium">مقدار استاندارد</th>
                  <th className="text-start p-3 font-medium">ورودی‌ها</th>
                  <th className="text-start p-3 font-medium">وضعیت</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading && (
                  <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">در حال بارگذاری…</td></tr>
                )}
                {!isLoading && recipes.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-muted-foreground">
                      هیچ فرمولی ثبت نشده — تولید بدون فرمول هم کاملاً ممکن است
                    </td>
                  </tr>
                )}
                {recipes.map((r) => (
                  <tr key={r.id} className="hover:bg-muted/30">
                    <td className="p-3 font-medium">{r.name}</td>
                    <td className="p-3">{r.outputProduct?.name}</td>
                    <td className="p-3">
                      {formatItemQty(r.outputQty, r.outputProduct?.unitCode, r.outputProduct?.unit)}
                    </td>
                    <td className="p-3 text-muted-foreground">
                      {r.inputs.map((i) => i.product?.name).filter(Boolean).join('، ')}
                    </td>
                    <td className="p-3">
                      {r.isActive ? 'فعال' : <span className="text-muted-foreground">غیرفعال</span>}
                    </td>
                    <td className="p-3 text-end whitespace-nowrap">
                      <Button variant="ghost" size="sm" onClick={() => setEditing(r)}>
                        <KeenIcon icon="pencil" className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteMutation.mutate(r.id)}
                        // فرمولی که سند تولید دارد حذف نمی‌شود — سرور هم ۴۰۹ می‌دهد و
                        // پیشنهاد غیرفعال‌کردن می‌کند. این‌جا هم از اول غیرفعال است.
                        disabled={(r._count?.productionOrders ?? 0) > 0}
                        title={
                          (r._count?.productionOrders ?? 0) > 0
                            ? 'این فرمول در سند تولید استفاده شده — به‌جایش غیرفعالش کنید'
                            : undefined
                        }
                      >
                        <KeenIcon icon="trash" className="size-4 text-destructive" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {editing && (
        <RecipeSheet
          recipe={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}

function RecipeSheet({ recipe, onClose }: { recipe?: RecipeRow; onClose: () => void }) {
  const createMutation = useCreateRecipe()
  const updateMutation = useUpdateRecipe()

  const [name, setName] = useState(recipe?.name ?? '')
  const [note, setNote] = useState(recipe?.note ?? '')
  const [isActive, setIsActive] = useState(recipe?.isActive ?? true)
  const [outputProductId, setOutputProductId] = useState(recipe?.outputProductId ?? '')
  const [outputProductName, setOutputProductName] = useState(recipe?.outputProduct?.name ?? '')
  const [outputUnitCode, setOutputUnitCode] = useState<string | null>(recipe?.outputProduct?.unitCode ?? null)
  // ⚠️ recipe.outputQty ذخیره‌شده مقدار **پایه** است — فرم نمایشی می‌گیرد
  const [outputQty, setOutputQty] = useState(
    recipe ? fromBaseQty(recipe.outputQty, recipe.outputProduct?.unitCode) : 0,
  )
  const [inputs, setInputs] = useState<DraftInput[]>(
    () =>
      recipe?.inputs.map((i) => ({
        key: i.id,
        productId: i.productId,
        productName: i.product?.name ?? '',
        unit: i.product?.unit ?? null,
        unitCode: i.product?.unitCode ?? null,
        qty: fromBaseQty(i.qty, i.product?.unitCode),
      })) ?? [],
  )

  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<ProductHit[]>([])
  const [target, setTarget] = useState<'input' | 'output'>('input')
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const q = query.trim()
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
  }, [query])

  function pick(hit: ProductHit) {
    if (target === 'output') {
      setOutputProductId(hit.id)
      setOutputProductName(hit.name)
      setOutputUnitCode(hit.unitCode)
    } else {
      setInputs((prev) =>
        prev.some((i) => i.productId === hit.id)
          ? prev
          : [
              ...prev,
              {
                key: nextKey(),
                productId: hit.id,
                productName: hit.name,
                unit: hit.unit,
                unitCode: hit.unitCode,
                qty: 1,
              },
            ],
      )
    }
    setQuery('')
    setHits([])
    searchRef.current?.focus()
  }

  const outputQtyError = (): string | null => {
    if (!(outputQty > 0)) return 'مقدار باید بزرگ‌تر از صفر باشد'
    return validateQtyPrecision(outputQty, outputUnitCode)
  }
  const inputQtyError = (i: DraftInput): string | null => {
    if (!(i.qty > 0)) return 'مقدار باید بزرگ‌تر از صفر باشد'
    return validateQtyPrecision(i.qty, i.unitCode)
  }
  const hasInvalidQty = outputQtyError() !== null || inputs.some((i) => inputQtyError(i) !== null)

  const pending = createMutation.isPending || updateMutation.isPending
  const canSubmit =
    name.trim().length > 0 &&
    Boolean(outputProductId) &&
    outputQty > 0 &&
    inputs.length > 0 &&
    !hasInvalidQty &&
    !pending

  async function handleSubmit() {
    if (!canSubmit) return
    const payload = {
      name: name.trim(),
      outputProductId,
      outputQty,
      isActive,
      note: note.trim() || null,
      inputs: inputs.map((i) => ({ productId: i.productId, qty: i.qty })),
    }
    if (recipe) await updateMutation.mutateAsync({ id: recipe.id, ...payload })
    else await createMutation.mutateAsync(payload)
    onClose()
  }

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader><SheetTitle>{recipe ? 'ویرایش فرمول' : 'فرمول جدید'}</SheetTitle></SheetHeader>

        <div className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>نام فرمول <span className="text-destructive">*</span></Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلاً روغن زرد از کره" />
          </div>

          <div className="space-y-1.5">
            <Label>کالای خروجی <span className="text-destructive">*</span></Label>
            <div className="flex gap-2">
              <Input value={outputProductName} readOnly placeholder="از جست‌وجو انتخاب کنید" />
              <Button
                type="button"
                variant={target === 'output' ? 'mono' : 'outline'}
                onClick={() => setTarget('output')}
              >
                انتخاب
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>
              مقدار خروجی استاندارد <span className="text-destructive">*</span>
              {outputUnitCode ? (
                <span className="text-muted-foreground"> ({getUnit(outputUnitCode).label})</span>
              ) : null}
            </Label>
            <Input
              type="number"
              dir="ltr"
              step={getUnit(outputUnitCode).dimension === 'COUNT' ? 1 : 0.001}
              value={outputQty || ''}
              onChange={(e) => setOutputQty(Number(e.target.value) || 0)}
            />
            {outputQtyError() && <p className="text-destructive text-xs">{outputQtyError()}</p>}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label>ورودی‌ها <span className="text-destructive">*</span></Label>
              <Button
                type="button"
                variant={target === 'input' ? 'mono' : 'outline'}
                size="sm"
                onClick={() => setTarget('input')}
              >
                افزودن ورودی
              </Button>
            </div>
            <Input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={target === 'output' ? 'جست‌وجوی کالای خروجی' : 'جست‌وجوی کالای ورودی'}
            />
            {hits.length > 0 && (
              <div className="border border-border rounded-lg divide-y divide-border max-h-48 overflow-auto">
                {hits.map((hit) => (
                  <button
                    key={hit.id}
                    type="button"
                    className="w-full text-start px-3 py-2 hover:bg-muted text-sm"
                    onClick={() => pick(hit)}
                  >
                    {hit.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {inputs.map((i) => {
            const unitLabel = i.unitCode ? getUnit(i.unitCode).label : i.unit
            const qtyError = inputQtyError(i)
            return (
              <div key={i.key} className="flex items-end gap-2 border-b border-border pb-2">
                <div className="flex-1 text-sm">{i.productName}</div>
                <div className="w-28 space-y-1.5">
                  <Label className="text-xs">مقدار{unitLabel ? ` (${unitLabel})` : ''}</Label>
                  <Input
                    type="number"
                    dir="ltr"
                    step={getUnit(i.unitCode).dimension === 'COUNT' ? 1 : 0.001}
                    value={i.qty || ''}
                    onChange={(e) =>
                      setInputs((prev) =>
                        prev.map((x) => (x.key === i.key ? { ...x, qty: Number(e.target.value) || 0 } : x)),
                      )
                    }
                  />
                  {qtyError && <p className="text-destructive text-[11px]">{qtyError}</p>}
                </div>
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
            )
          })}

          <div className="space-y-1.5">
            <Label>یادداشت</Label>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            فعال
          </label>

          <Button className="w-full" onClick={handleSubmit} disabled={!canSubmit}>
            {recipe ? 'ذخیرهٔ تغییرات' : 'ثبت فرمول'}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
