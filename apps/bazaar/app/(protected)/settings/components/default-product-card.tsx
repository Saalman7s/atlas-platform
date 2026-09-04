// دسته‌بندی/تأمین‌کنندهٔ پیش‌فرض برای فرم «محصول جدید».
//
// محرک: دسته‌بندی و تأمین‌کننده در فرم محصول اجباری‌اند و اپراتور هر بار باید از کشو
// انتخاب کند — برای فروشگاهی که بیشتر کالاهایش از یک دسته/تأمین‌کننده‌اند (مثلاً یک
// فروشگاه لوازم‌التحریر که تقریباً همه‌چیز از یک عمده‌فروش می‌آید) این یک انتخاب تکراری
// بی‌فایده است. اگر این‌جا تنظیم شود، فرم «محصول جدید» با همین دو مقدار باز می‌شود؛
// اپراتور همچنان می‌تواند برای هر محصول عوضش کند.
'use client'

import { Card, CardHeader, CardTitle, Label } from '@atlas/ui'
import { useCategoryList } from '../../categories/hooks/use-categories'
import { useSupplierOptions } from '../../products/hooks/use-products'

interface DefaultProductCardProps {
  categoryId: string | null
  onCategoryChange: (id: string | null) => void
  supplierId: string | null
  onSupplierChange: (id: string | null) => void
}

export function DefaultProductCard({
  categoryId,
  onCategoryChange,
  supplierId,
  onSupplierChange,
}: DefaultProductCardProps) {
  const categories = useCategoryList()
  const categoryItems = categories.data?.data.items ?? []
  const suppliers = useSupplierOptions()
  const supplierItems = suppliers.data?.data ?? []

  return (
    <Card className="p-5 space-y-4">
      <CardHeader className="px-0 pt-0">
        <CardTitle>پیش‌فرض ثبت محصول</CardTitle>
      </CardHeader>

      <p className="text-xs text-muted-foreground">
        اگر تنظیم شود، فرم «محصول جدید» با همین دسته‌بندی و تأمین‌کننده باز می‌شود — ثبت
        سریع‌تر برای فروشگاهی که بیشتر کالاهایش از یک دسته/تأمین‌کننده‌اند. برای هر محصول
        همچنان قابل تغییر است.
      </p>

      <div className="space-y-1.5">
        <Label htmlFor="defaultCategoryId">دسته‌بندی پیش‌فرض</Label>
        <select
          id="defaultCategoryId"
          className="border-input bg-background flex h-9 w-full rounded-md border px-3 text-sm"
          value={categoryId ?? ''}
          onChange={(e) => onCategoryChange(e.target.value || null)}
        >
          <option value="">بدون پیش‌فرض</option>
          {categoryItems.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="defaultSupplierId">تأمین‌کنندهٔ پیش‌فرض</Label>
        <select
          id="defaultSupplierId"
          className="border-input bg-background flex h-9 w-full rounded-md border px-3 text-sm"
          value={supplierId ?? ''}
          onChange={(e) => onSupplierChange(e.target.value || null)}
        >
          <option value="">بدون پیش‌فرض</option>
          {supplierItems.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
    </Card>
  )
}
