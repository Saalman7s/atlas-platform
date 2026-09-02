// Source: apps/bazaar/app/(protected)/returns/components/return-form.tsx (الگوی جدول/کارت + ورودی تعداد)
'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardHeading,
  CardTitle,
  CardToolbar,
  Input,
  ListToolbar,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { useDebouncedSearch } from '../../products/hooks/use-debounced-search'
import { useSupplierOptions } from '../../products/hooks/use-products'
import { useCategoryList } from '../../categories/hooks/use-categories'
import { useStockCountList, useSubmitAdjustment, type StockCountRow } from '../hooks/use-inventory'

const ALL = '__all__'

function DiffBadge({ diff }: { diff: number }) {
  if (diff === 0) return <span className="text-muted-foreground text-sm">—</span>
  return (
    <Badge variant={diff > 0 ? 'success' : 'destructive'} appearance="light" size="sm">
      {diff > 0 ? `+${diff}` : diff}
    </Badge>
  )
}

export function StockCountList() {
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const [categoryId, setCategoryId] = useState<string>(ALL)
  const [supplierId, setSupplierId] = useState<string>(ALL)
  const [page, setPage] = useState(1)
  const [counts, setCounts] = useState<Record<string, string>>({})
  const [note, setNote] = useState('')

  const categories = useCategoryList()
  const suppliers = useSupplierOptions()
  const { data, isLoading } = useStockCountList({
    page,
    limit: 50,
    search: debouncedSearch,
    categoryId: categoryId === ALL ? undefined : categoryId,
    supplierId: supplierId === ALL ? undefined : supplierId,
  })
  const submitAdjustment = useSubmitAdjustment()

  const items: StockCountRow[] = data?.data?.items ?? []
  const totalPages = data?.data?.pagination?.totalPages ?? 1

  const pendingItems = useMemo(() => {
    return items
      .map((item) => {
        const raw = counts[item.id]
        if (raw === undefined || raw === '') return null
        const countedQty = Number(raw)
        if (!Number.isInteger(countedQty) || countedQty < 0) return null
        const systemQty = item.stockQty ?? 0
        return { productId: item.id, countedQty, diff: countedQty - systemQty }
      })
      .filter((x): x is { productId: string; countedQty: number; diff: number } => x !== null && x.diff !== 0)
  }, [items, counts])

  const handleSubmit = async () => {
    if (pendingItems.length === 0 || !note.trim()) return
    await submitAdjustment.mutateAsync({
      note: note.trim(),
      items: pendingItems.map(({ productId, countedQty }) => ({ productId, countedQty })),
    })
    setCounts({})
    setNote('')
  }

  return (
    <div className="space-y-4">
      {/* Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/tables/current-stock.tsx
          یک کارت واحد: CardHeader (فیلترها) + CardContent (جدول/کارت‌ها) + CardFooter (صفحه‌بندی).
          پیش از این فیلترها یک کارت جدا بالای کارت جدول بودند که الگوی Metronic نیست. */}
      <Card>
        <CardHeader className="flex-wrap gap-3 py-3.5">
          <ListToolbar
            search={search}
            onSearch={(value) => { setSearch(value); setPage(1) }}
            searchPlaceholder="جستجو: نام کالا"
            searchClassName="ps-9 w-full sm:w-64"
          />
          <CardToolbar className="flex flex-col sm:flex-row gap-3">
          <Select value={categoryId} onValueChange={(v) => { setCategoryId(v); setPage(1) }}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="همهٔ دسته‌بندی‌ها" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>همهٔ دسته‌بندی‌ها</SelectItem>
              {(categories.data?.data?.items ?? []).map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={supplierId} onValueChange={(v) => { setSupplierId(v); setPage(1) }}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="همهٔ تأمین‌کنندگان" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>همهٔ تأمین‌کنندگان</SelectItem>
              {(suppliers.data?.data ?? []).map((s) => (
                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          </CardToolbar>
        </CardHeader>

        <CardContent className="space-y-3">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">در حال بارگذاری...</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground">کالایی یافت نشد.</p>
        ) : (
          <>
            {/* دسکتاپ — جدول */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="pb-2 text-start font-medium">کالا</th>
                    <th className="pb-2 text-center font-medium">واحد</th>
                    <th className="pb-2 text-center font-medium">موجودی سیستمی</th>
                    <th className="pb-2 text-center font-medium">شمارش‌شده</th>
                    <th className="pb-2 text-center font-medium">اختلاف</th>
                    <th className="pb-2 text-center font-medium">کاردکس</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {items.map((item) => {
                    const raw = counts[item.id] ?? ''
                    const countedQty = raw === '' ? null : Number(raw)
                    const diff = countedQty !== null && Number.isInteger(countedQty) ? countedQty - (item.stockQty ?? 0) : 0
                    return (
                      <tr key={item.id}>
                        <td className="py-2">
                          <div className="flex flex-col">
                            <span className="font-medium">{item.name}</span>
                            <span className="text-xs text-muted-foreground font-mono" dir="ltr">{item.sku}</span>
                          </div>
                        </td>
                        <td className="py-2 text-center text-muted-foreground">{item.unit ?? '—'}</td>
                        <td className="py-2 text-center font-mono">{item.stockQty ?? 0}</td>
                        <td className="py-2 text-center">
                          <Input
                            type="number"
                            min={0}
                            value={raw}
                            onChange={(e) => setCounts((p) => ({ ...p, [item.id]: e.target.value }))}
                            placeholder={String(item.stockQty ?? 0)}
                            className="w-24 mx-auto text-center"
                          />
                        </td>
                        <td className="py-2 text-center"><DiffBadge diff={diff} /></td>
                        <td className="py-2 text-center">
                          <Button variant="outline" mode="icon" size="icon" asChild aria-label="کاردکس">
                            <Link href={`/inventory/${item.id}`}>
                              <KeenIcon icon="chart-line-up-2" className="size-3.5" />
                            </Link>
                          </Button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* موبایل — کارت */}
            <div className="md:hidden space-y-2">
              {items.map((item) => {
                const raw = counts[item.id] ?? ''
                const countedQty = raw === '' ? null : Number(raw)
                const diff = countedQty !== null && Number.isInteger(countedQty) ? countedQty - (item.stockQty ?? 0) : 0
                return (
                  <div key={item.id} className="border rounded-md p-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-sm">{item.name}</p>
                        <p className="text-xs text-muted-foreground font-mono" dir="ltr">{item.sku}</p>
                      </div>
                      <Button variant="outline" mode="icon" size="icon" asChild aria-label="کاردکس">
                        <Link href={`/inventory/${item.id}`}>
                          <KeenIcon icon="chart-line-up-2" className="size-3.5" />
                        </Link>
                      </Button>
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>موجودی سیستمی: {item.stockQty ?? 0} {item.unit ?? ''}</span>
                      <DiffBadge diff={diff} />
                    </div>
                    <Input
                      type="number"
                      min={0}
                      value={raw}
                      onChange={(e) => setCounts((p) => ({ ...p, [item.id]: e.target.value }))}
                      placeholder={`شمارش‌شده — ${item.stockQty ?? 0}`}
                    />
                  </div>
                )
              })}
            </div>

          </>
        )}
        </CardContent>

        {totalPages > 1 && (
          <CardFooter className="justify-center gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>قبلی</Button>
            <span className="text-xs text-muted-foreground">صفحهٔ {page} از {totalPages}</span>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>بعدی</Button>
          </CardFooter>
        )}
      </Card>

      {pendingItems.length > 0 && (
        <Card>
          <CardHeader>
            <CardHeading>
              <CardTitle>{pendingItems.length} کالا اختلاف موجودی دارد</CardTitle>
            </CardHeading>
          </CardHeader>
          <CardContent className="space-y-3">
          <div>
            <label className="text-sm text-muted-foreground block mb-1">توضیح اصلاح (اجباری)</label>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="مثلاً: شمارش دورهٔ انبار — پنجشنبه"
              rows={2}
            />
          </div>
          <Button
            variant="primary"
            disabled={submitAdjustment.isPending || !note.trim()}
            onClick={handleSubmit}
          >
            {submitAdjustment.isPending ? 'در حال ثبت...' : `ثبت اصلاح (${pendingItems.length} کالا)`}
          </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
