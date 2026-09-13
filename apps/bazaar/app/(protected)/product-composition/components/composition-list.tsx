// بازطراحی ۱۴۰۵/۰۶/۱۹ — فهرست محصولات + ویرایش ترکیب در-جا (سبک `/barcode-assign`).
'use client'

import { useState } from 'react'
import {
  Badge,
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
import { ProductSearchCombobox, type ProductSearchHit } from '@/components/product-search-combobox'
import { fromBaseQty, getUnit, validateQtyPrecision } from '@/lib/units/catalog'
import {
  useCreateRecipe,
  useDeleteRecipe,
  useProductComposition,
  useUpdateRecipe,
} from '../../production/hooks/use-production'
import type { ProductCompositionRow } from '../../production/types'

interface CostSearchHit extends ProductSearchHit {
  currentUnitCost?: number | null
  purchasePrice?: number | null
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
const nextKey = () => `ci-${Date.now()}-${(keySeq += 1)}`

export function CompositionList() {
  const [q, setQ] = useState('')
  const { data, isLoading } = useProductComposition(q)
  const items = data?.data.items ?? []
  const [editing, setEditing] = useState<ProductCompositionRow | null>(null)

  return (
    <div className="space-y-4">
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="جست‌وجوی محصول — نام یا SKU"
        className="max-w-sm"
      />

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="text-start p-3 font-medium">محصول</th>
                  <th className="text-start p-3 font-medium">SKU</th>
                  <th className="text-start p-3 font-medium">وضعیت</th>
                  <th className="text-start p-3 font-medium">ورودی‌ها</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading && (
                  <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">در حال بارگذاری…</td></tr>
                )}
                {!isLoading && items.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-muted-foreground">
                      {q.trim() ? 'محصولی با این نام یافت نشد' : 'هیچ محصول قابل‌تولیدی ثبت نشده'}
                    </td>
                  </tr>
                )}
                {items.map((p) => (
                  <tr key={p.id} className="hover:bg-muted/30">
                    <td className="p-3 font-medium">{p.name}</td>
                    <td className="p-3 font-mono text-xs text-muted-foreground" dir="ltr">{p.sku}</td>
                    <td className="p-3">
                      {p.hasComposition ? (
                        <Badge variant="success" appearance="light" size="sm">ترکیب تعریف شده</Badge>
                      ) : (
                        <Badge variant="warning" appearance="light" size="sm">تعریف نشده</Badge>
                      )}
                    </td>
                    <td className="p-3 text-muted-foreground">
                      {p.recipe?.inputs.map((i) => i.product?.name).filter(Boolean).join('، ') || '—'}
                    </td>
                    <td className="p-3 text-end whitespace-nowrap">
                      <Button variant="outline" size="sm" onClick={() => setEditing(p)}>
                        {p.hasComposition ? 'ویرایش ترکیب' : 'تعریف ترکیب'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {editing && <CompositionSheet product={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

function CompositionSheet({
  product,
  onClose,
}: {
  product: ProductCompositionRow
  onClose: () => void
}) {
  const recipe = product.recipe
  const createMutation = useCreateRecipe()
  const updateMutation = useUpdateRecipe()
  const deleteMutation = useDeleteRecipe()

  const [note, setNote] = useState(recipe?.note ?? '')
  // ⚠️ recipe.outputQty ذخیره‌شده مقدار **پایه** است — فرم نمایشی می‌گیرد
  const [outputQty, setOutputQty] = useState(
    recipe ? fromBaseQty(recipe.outputQty, product.unitCode) : 1,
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

  function addInput(hit: CostSearchHit) {
    setInputs((prev) =>
      prev.some((i) => i.productId === hit.id)
        ? prev
        : [
            ...prev,
            {
              key: nextKey(),
              productId: hit.id,
              productName: hit.name,
              unit: hit.unit ?? null,
              unitCode: hit.unitCode ?? null,
              qty: 1,
            },
          ],
    )
  }

  const outputQtyError = (): string | null => {
    if (!(outputQty > 0)) return 'مقدار باید بزرگ‌تر از صفر باشد'
    return validateQtyPrecision(outputQty, product.unitCode)
  }
  const inputQtyError = (i: DraftInput): string | null => {
    if (!(i.qty > 0)) return 'مقدار باید بزرگ‌تر از صفر باشد'
    return validateQtyPrecision(i.qty, i.unitCode)
  }
  const hasInvalidQty = outputQtyError() !== null || inputs.some((i) => inputQtyError(i) !== null)

  const pending = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending
  const canSubmit = outputQty > 0 && inputs.length > 0 && !hasInvalidQty && !pending
  const canDelete = recipe && (recipe._count?.productionOrders ?? 0) === 0

  async function handleSubmit() {
    if (!canSubmit) return
    const payload = {
      outputProductId: product.id,
      outputQty,
      note: note.trim() || null,
      inputs: inputs.map((i) => ({ productId: i.productId, qty: i.qty })),
    }
    if (recipe) await updateMutation.mutateAsync({ id: recipe.id, ...payload })
    else await createMutation.mutateAsync(payload)
    onClose()
  }

  async function handleDelete() {
    if (!recipe) return
    await deleteMutation.mutateAsync(recipe.id)
    onClose()
  }

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>ترکیب «{product.name}»</SheetTitle>
        </SheetHeader>

        <div className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>
              مقدار خروجی استاندارد <span className="text-destructive">*</span>
              {product.unitCode ? (
                <span className="text-muted-foreground"> ({getUnit(product.unitCode).label})</span>
              ) : null}
            </Label>
            <Input
              type="number"
              dir="ltr"
              step={getUnit(product.unitCode).dimension === 'COUNT' ? 1 : 0.001}
              value={outputQty || ''}
              onChange={(e) => setOutputQty(Number(e.target.value) || 0)}
            />
            {outputQtyError() && <p className="text-destructive text-xs">{outputQtyError()}</p>}
            <p className="text-xs text-muted-foreground">
              مثلاً «از این مقدار ورودی‌ها، ۱ عدد/کیلو «{product.name}» به دست می‌آید» — سند تولید
              بعداً این نسبت را به تعداد واقعی مقیاس می‌کند.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label>افزودن ماده/کالای ورودی</Label>
            <ProductSearchCombobox<CostSearchHit>
              endpoint="/api/products/cost-search"
              onSelect={addInput}
              placeholder="جست‌وجوی کالای ورودی — نام، SKU یا بارکد"
            />
          </div>

          {inputs.length === 0 && (
            <p className="text-sm text-muted-foreground">هنوز ورودی‌ای اضافه نشده.</p>
          )}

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

          <Button className="w-full" onClick={handleSubmit} disabled={!canSubmit}>
            {recipe ? 'ذخیرهٔ تغییرات' : 'ثبت ترکیب'}
          </Button>

          {recipe && (
            <Button
              className="w-full"
              variant="outline"
              onClick={handleDelete}
              disabled={!canDelete || pending}
              title={!canDelete ? 'این ترکیب در سند تولید استفاده شده و حذف نمی‌شود' : undefined}
            >
              حذف ترکیب
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
