// Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/components/product-form-sheet.tsx
'use client'

import { useEffect } from 'react'
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetBody,
  SheetFooter,
} from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Checkbox } from '@atlas/ui'
import { Switch } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { normalizeBarcode } from '@atlas/persian-text'
import { unitsForDimension, type Dimension } from '@/lib/units/catalog'
import { useStoreSettings } from '@/providers/store-settings-provider'
import { useCreateProduct, useUpdateProduct } from '../hooks/use-products'
import { SupplierSelect } from './supplier-select'
import { useCategoryList } from '../../categories/hooks/use-categories'
import {
  defaultProductFormValues,
  productFormSchema,
  toProductPayload,
  type ProductFormValues,
} from '../lib/validation'
import { parseTomanInput } from '../lib/format'
import type { ProductRow } from '../types'

const DIMENSION_LABEL: Record<Dimension, string> = { WEIGHT: 'وزن', VOLUME: 'حجم', COUNT: 'شمارشی' }

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

function productToFormValues(product: ProductRow): ProductFormValues {
  return {
    name: product.name,
    price: product.price,
    categoryId: product.categoryId,
    supplierId: product.supplierId,
    discountPercent: product.discountPercent,
    brandName: product.brandName ?? '',
    unit: product.unit ?? '',
    unitCode: product.unitCode ?? null,
    trackInventory: product.trackInventory,
    stockQty: product.stockQty,
    isAvailable: product.isAvailable,
    // بارکدهای PACK/LOCAL از این فرم مدیریت نمی‌شوند — مال /barcode-assign هستند
    barcodes: product.barcodes.filter((b) => b.kind === 'UNIT').map((b) => ({ value: b.barcode })),
  }
}

export function ProductFormSheet({
  mode,
  open,
  onOpenChange,
  product,
}: {
  mode: 'new' | 'edit'
  open: boolean
  onOpenChange: (open: boolean) => void
  /** الزامی وقتی mode === 'edit' */
  product?: ProductRow | null
}) {
  const isNewMode = mode === 'new'
  // هر دو نمونه (new/edit) همیشه mount هستند (Sheet بسته را unmount نمی‌کند)، پس id باید یکتا باشد
  const formId = `product-form-${mode}`
  const createMutation = useCreateProduct()
  const updateMutation = useUpdateProduct(product?.id ?? '')
  const isSaving = createMutation.isPending || updateMutation.isPending
  const categories = useCategoryList()
  const { settings } = useStoreSettings()

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: defaultProductFormValues,
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'barcodes' })
  const trackInventory = useWatch({ control, name: 'trackInventory' })

  useEffect(() => {
    if (!open) return
    if (isNewMode || !product) {
      // پیش‌فرض دسته‌بندی/تأمین‌کننده از تنظیمات فروشگاه — تا اپراتور مجبور نباشد هر بار
      // انتخاب کند. کاربر همچنان می‌تواند قبل از ثبت عوضش کند.
      reset({
        ...defaultProductFormValues,
        categoryId: settings.defaultCategoryId ?? defaultProductFormValues.categoryId,
        supplierId: settings.defaultSupplierId ?? defaultProductFormValues.supplierId,
      })
    } else {
      reset(productToFormValues(product))
    }
  }, [open, isNewMode, product, settings.defaultCategoryId, settings.defaultSupplierId, reset])

  function handleBarcodeBlur(index: number) {
    const current = getValues(`barcodes.${index}.value`)
    setValue(`barcodes.${index}.value`, normalizeBarcode(current), { shouldValidate: true })
  }

  async function onSubmit(values: ProductFormValues) {
    // نرمال‌سازی نهایی — پوششی برای زمانی که ورودی بدون blur مستقیم submit شود
    const normalized: ProductFormValues = {
      ...values,
      barcodes: values.barcodes.map((b) => ({ value: normalizeBarcode(b.value) })),
    }
    const payload = toProductPayload(normalized)

    if (isNewMode) {
      await createMutation.mutateAsync(payload)
    } else {
      await updateMutation.mutateAsync(payload)
    }
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{isNewMode ? 'محصول جدید' : 'ویرایش محصول'}</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <form id={formId} onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {!isNewMode && product?.sku && (
              <p className="text-xs text-muted-foreground font-mono" dir="ltr">SKU: {product.sku}</p>
            )}
            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-name`}>
                نام محصول <span className="text-destructive">*</span>
              </Label>
              <Input id={`${formId}-name`} {...register('name')} />
              <FieldError message={errors.name?.message} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor={`${formId}-price`}>قیمت (تومان)</Label>
                <Controller
                  control={control}
                  name="price"
                  render={({ field }) => (
                    <Input
                      id={`${formId}-price`}
                      dir="ltr"
                      inputMode="numeric"
                      value={field.value === null ? '' : field.value.toLocaleString('en-US')}
                      onChange={(e) => field.onChange(parseTomanInput(e.target.value))}
                    />
                  )}
                />
                <FieldError message={errors.price?.message} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`${formId}-category`}>
                  دسته‌بندی <span className="text-destructive">*</span>
                </Label>
                <Controller
                  control={control}
                  name="categoryId"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id={`${formId}-category`}>
                        <SelectValue placeholder="انتخاب دسته‌بندی" />
                      </SelectTrigger>
                      <SelectContent>
                        {(categories.data?.data.items ?? []).map((c) => (
                          <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError message={errors.categoryId?.message} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor={`${formId}-supplier`}>
                  تأمین‌کننده <span className="text-destructive">*</span>
                </Label>
                <Controller
                  control={control}
                  name="supplierId"
                  render={({ field }) => (
                    <SupplierSelect
                      id={`${formId}-supplier`}
                      value={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
                <FieldError message={errors.supplierId?.message} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`${formId}-brand`}>برند</Label>
                <Input id={`${formId}-brand`} {...register('brandName')} />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>بارکد(ها)</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => append({ value: '' })}
                >
                  <KeenIcon icon="plus" className="me-1 text-xs" />
                  افزودن بارکد
                </Button>
              </div>
              <FieldError message={errors.barcodes?.message as string | undefined} />
              {fields.length === 0 && (
                <p className="text-muted-foreground text-xs">
                  بدون بارکد — از صفحهٔ «تخصیص بارکد» تخصیص بده
                </p>
              )}

              <div className="space-y-2.5">
                {fields.map((field, index) => (
                  <div key={field.id} className="flex items-start gap-2">
                    <div className="flex-1 space-y-1">
                      <Input
                        dir="ltr"
                        placeholder="بارکد"
                        {...register(`barcodes.${index}.value` as const)}
                        onBlur={() => handleBarcodeBlur(index)}
                      />
                      <FieldError message={errors.barcodes?.[index]?.value?.message} />
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={() => remove(index)}>
                      <KeenIcon icon="trash" className="text-xs" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor={`${formId}-unit`}>واحد (برچسب)</Label>
                <Input id={`${formId}-unit`} placeholder="عدد / بسته / جلد" {...register('unit')} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`${formId}-unitCode`}>واحد اندازه‌گیری واقعی</Label>
                <Controller
                  control={control}
                  name="unitCode"
                  render={({ field }) => (
                    <Select
                      value={field.value ?? '__none__'}
                      onValueChange={(v) => field.onChange(v === '__none__' ? null : v)}
                    >
                      <SelectTrigger id={`${formId}-unitCode`}>
                        <SelectValue placeholder="بدون واحد استاندارد" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">بدون واحد استاندارد (شمارشی)</SelectItem>
                        {(['WEIGHT', 'VOLUME', 'COUNT'] as Dimension[]).map((dim) => (
                          <div key={dim}>
                            {unitsForDimension(dim).map((u) => (
                              <SelectItem key={u.code} value={u.code}>
                                {DIMENSION_LABEL[dim]} — {u.label}
                              </SelectItem>
                            ))}
                          </div>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <p className="text-xs text-muted-foreground">
                  برای ورود مقدار اعشاری در فاکتور خرید و تولید لازم است (کیلوگرم/لیتر/...).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor={`${formId}-discountPercent`}>تخفیف مخصوص این کالا (٪)</Label>
                <Controller
                  control={control}
                  name="discountPercent"
                  render={({ field }) => (
                    <Input
                      id={`${formId}-discountPercent`}
                      type="number"
                      min={0}
                      max={100}
                      dir="ltr"
                      placeholder="از دسته‌بندی"
                      value={field.value ?? ''}
                      onChange={(e) => field.onChange(e.target.value === '' ? null : Number(e.target.value))}
                    />
                  )}
                />
                <p className="text-xs text-muted-foreground">خالی یعنی تنظیم تخفیف از دسته‌بندی</p>
                <FieldError message={errors.discountPercent?.message} />
              </div>
            </div>

            <div className="flex items-center gap-2.5 rounded-md border border-border p-3">
              <Controller
                control={control}
                name="trackInventory"
                render={({ field }) => (
                  <Checkbox
                    id={`${formId}-trackInventory`}
                    checked={field.value}
                    onCheckedChange={(checked) => field.onChange(checked === true)}
                  />
                )}
              />
              <Label htmlFor={`${formId}-trackInventory`} className="cursor-pointer font-normal">
                مدیریت موجودی برای این محصول فعال باشد
              </Label>
            </div>

            {trackInventory ? (
              <div className="space-y-1.5">
                <Label htmlFor={`${formId}-stockQty`}>
                  تعداد موجودی <span className="text-destructive">*</span>
                </Label>
                <Controller
                  control={control}
                  name="stockQty"
                  render={({ field }) => (
                    <Input
                      id={`${formId}-stockQty`}
                      type="number"
                      min={0}
                      dir="ltr"
                      value={field.value ?? ''}
                      onChange={(e) => field.onChange(e.target.value === '' ? null : Number(e.target.value))}
                    />
                  )}
                />
                <FieldError message={errors.stockQty?.message} />
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <Controller
                  control={control}
                  name="isAvailable"
                  render={({ field }) => (
                    <Switch
                      id={`${formId}-isAvailable`}
                      size="sm"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  )}
                />
                <Label htmlFor={`${formId}-isAvailable`} className="cursor-pointer font-normal">
                  موجود است
                </Label>
              </div>
            )}
          </form>
        </SheetBody>
        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
            انصراف
          </Button>
          <Button form={formId} type="submit" variant="primary" disabled={isSaving}>
            {isSaving ? 'در حال ذخیره...' : isNewMode ? 'ثبت محصول' : 'ذخیره'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
