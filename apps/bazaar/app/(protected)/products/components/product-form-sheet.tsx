// Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/components/product-form-sheet.tsx
// فاز ۲۷ کارت ۱۳ — همین فرم با فیلدهای اطلاعات پایه، گروه‌بندی‌شده در بخش‌های برچسب‌دار.
//
// ساختار بخش‌ها از app/(protected)/assets/components/asset-form-sheet.tsx گرفته شده
// (تنها فرم بخش‌بندی‌شدهٔ موجود در این اپ، فاز ۲۱): تیتر کوچک + خط جداکننده، و فیلدهای
// وابسته در grid دوستونه. دلیل این گروه‌بندی (و نه «یک ستون بلند از ۲۰ ورودی»):
// فروشنده هر بخش را در زمان دیگری پر می‌کند — شناسه/کد سر ثبت، قیمت و مالیات سر
// قیمت‌گذاری، موجودی سر انبارگردانی، ردیابی فقط اگر سازمانش ردیابی خریده باشد.
//
// 🔴 قاعدهٔ همهٔ فیلدهای ارثی (پک §۱-الف): مقدار گروه فقط به‌شکل **متن راهنما** دیده
// می‌شود؛ ورودی خالی `null` می‌فرستد، نه `0`. هیچ `?? 0` و `|| 0` در این فایل نیست.
'use client'

import { useEffect, useMemo } from 'react'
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
import { Textarea } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Checkbox } from '@atlas/ui'
import { Switch } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { ToggleGroup, ToggleGroupItem } from '@atlas/ui'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@atlas/ui'
import { normalizeBarcode } from '@atlas/persian-text'
import { useStoreSettings } from '@/providers/store-settings-provider'
import { useCreateProduct, useUpdateProduct } from '../hooks/use-products'
import { useCategoryList } from '../../categories/hooks/use-categories'
import { useUnitList } from '../../units/hooks/use-units'
import { DIMENSION_LABELS, UNIT_DIMENSIONS } from '../../units/lib/validation'
import {
  defaultProductFormValues,
  parseNullableInt,
  productFormSchema,
  productRowToFormValues,
  toProductPayload,
  type ProductFormValues,
} from '../lib/validation'
import {
  ITEM_TYPE_LABEL,
  TRACING_MODE_LABEL,
  showInventorySection,
  showTracingSection,
} from '../lib/badges'
import {
  inheritedPercentHint,
  inheritedQtyHint,
  inheritedTaxExemptHint,
  legacyUnitHint,
} from '../lib/format'
import { ProductImageField } from './product-image-field'
import { useMoney } from '@/hooks/use-money'
import type { ItemType, ProductRow } from '../types'

/** مقدار «بدون انتخاب» در Select — رادیکس رشتهٔ خالی را به‌عنوان value نمی‌پذیرد */
const NO_VALUE = '__none__'
/** سه‌حالتی بودن «معاف از مالیات»: ارثی / مشمول / معاف */
const TAX_EXEMPT_INHERIT = '__inherit__'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

function Hint({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-muted-foreground leading-5">{children}</p>
}

/** بخش برچسب‌دار فرم — تیتر + خط، همان الگوی asset-form-sheet */
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-medium text-foreground border-b border-border pb-1.5">{title}</h3>
      {children}
    </section>
  )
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
  const unitsQuery = useUnitList()
  const { settings } = useStoreSettings()
  // Q35=الف — کلید سازمان. خاموش ⟹ بخش «ردیابی» اصلاً رندر نمی‌شود
  // کارت ۳۲: featureTracing مستقیم از StoreSettings خوانده می‌شود (org-flags.ts حذف شد)
  const featureTracing = settings.featureTracing
  const { parseMoneyInput, unitLabel, rialEquivalentHint, moneyInputValue } = useMoney()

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
  const type = useWatch({ control, name: 'type' }) ?? 'GOOD'
  const unitId = useWatch({ control, name: 'unitId' })

  const isService = type === 'SERVICE'
  const showInventory = showInventorySection(type)
  const showTracing = showTracingSection({ featureTracing, type })

  // تنظیمات ارثیِ گروهِ همین کالا، همان‌طور که GET /api/products داد (کارت ۱۲).
  // برای کالای تازه چیزی نداریم: راهنما فقط «ارثی از گروه» می‌شود، بی عدد.
  const inherited = product?.inherited ?? null

  const allUnits = useMemo(() => unitsQuery.data?.data.items ?? [], [unitsQuery.data])
  /**
   * Q38=الف — فهرست انتخاب فقط واحدهای **فعال** را نشان می‌دهد؛ ولی واحدِ خودِ این کالا
   * حتی اگر غیرفعال شده باشد می‌ماند، وگرنه Select مقداری را نشان می‌دهد که در فهرستش
   * نیست و اولین ذخیره واحد کالا را بی‌صدا پاک می‌کرد (کارت ۱۲ هم همین را اجازه می‌دهد:
   * واحد قدیمیِ غیرفعال فقط تا وقتی عوض نشود مجاز است).
   */
  const pickableUnits = useMemo(() => {
    const current = getValues('unitId')
    const secondary = getValues('secondaryUnitId')
    return allUnits.filter((u) => u.isActive || u.id === current || u.id === secondary)
  }, [allUnits, getValues])

  /**
   * 🔴 Q1=الف — کالا فقط روی گروه برگ می‌نشیند و کارت ۱۲ هر گروه غیربرگ را با پیام
   * فارسی رد می‌کند. فهرست انتخاب از همان اول فقط برگ‌ها را نشان می‌دهد تا اپراتور به
   * آن خطا نخورد: «برگ» یعنی هیچ ردیف دیگری `parentId` ش این گروه نباشد (فهرست گروه‌ها
   * صفحه‌بندی ندارد، پس این محاسبه کامل است).
   *
   * گروه غیرفعال هم کنار گذاشته می‌شود (Q40: گروه غیرفعال برای ثبت تازه استفاده
   * نمی‌شود) — مگر همان گروهی که این کالا همین حالا رویش است، وگرنه Select مقداری را
   * نشان می‌داد که در فهرستش نیست و اولین ذخیره گروه کالا را بی‌صدا عوض می‌کرد.
   *
   * برچسب هر گزینه مسیر کامل است («نوشیدنی › لبنیات › شیر»)، چون درخت بی‌محدودیت سطح
   * است و مهاجرت Q22 ده‌ها گروه هم‌نام «— عمومی» می‌سازد که با نام تنها قابل تفکیک
   * نیستند.
   */
  const categoryOptions = useMemo(() => {
    const all = categories.data?.data.items ?? []
    const parentIds = new Set(all.map((c) => c.parentId).filter(Boolean) as string[])
    const byId = new Map(all.map((c) => [c.id, c]))
    const currentId = product?.categoryId ?? null

    function fullPath(id: string): string {
      const names: string[] = []
      let cursor = byId.get(id)
      // سقف ۲۰ سطح فقط محافظ حلقه است؛ درخت واقعی چند سطح بیشتر ندارد
      for (let i = 0; cursor && i < 20; i += 1) {
        names.unshift(cursor.name)
        cursor = cursor.parentId ? byId.get(cursor.parentId) : undefined
      }
      return names.join(' › ')
    }

    return all
      .filter((c) => !parentIds.has(c.id))
      .filter((c) => c.isActive || c.id === currentId)
      .map((c) => ({ id: c.id, label: fullPath(c.id), isActive: c.isActive }))
      .sort((a, b) => a.label.localeCompare(b.label, 'fa'))
  }, [categories.data, product?.categoryId])

  const unitsByDimension = useMemo(
    () =>
      UNIT_DIMENSIONS.map((dimension) => ({
        dimension,
        units: pickableUnits.filter((u) => u.dimension === dimension),
      })).filter((group) => group.units.length > 0),
    [pickableUnits],
  )

  useEffect(() => {
    if (!open) return
    if (isNewMode || !product) {
      // پیش‌فرض دسته‌بندی از تنظیمات فروشگاه — تا اپراتور مجبور نباشد هر بار انتخاب کند.
      // کاربر همچنان می‌تواند قبل از ثبت عوضش کند. تأمین‌کننده کارت ۲۴ از این فرم حذف شد.
      reset({
        ...defaultProductFormValues,
        categoryId: settings.defaultCategoryId ?? defaultProductFormValues.categoryId,
      })
    } else {
      reset(productRowToFormValues(product))
    }
  }, [open, isNewMode, product, settings.defaultCategoryId, reset])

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
          {/* ۰۴ ۱۴۰۵/۰۸/۱۰ (کارت ۲۴): عنوان ایجاد — تغییر «کالا»→«کالا» سراسری کار کارت ۲۵ است */}
          <SheetTitle>{isNewMode ? 'ایجاد کالای جدید' : 'ویرایش کالا'}</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <form id={formId} onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* ── نوع (Q11=ب) — بالای فرم، چون انتخاب «خدمت» سه بخش را پنهان می‌کند ── */}
            <div className="space-y-1.5">
              <Label>نوع</Label>
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <ToggleGroup
                    type="single"
                    variant="outline"
                    value={field.value}
                    // رادیکس با کلیک دوباره روی گزینهٔ فعال رشتهٔ خالی می‌دهد؛ «هیچ نوع»
                    // حالت معتبری نیست، پس نادیده گرفته می‌شود
                    onValueChange={(v) => { if (v) field.onChange(v as ItemType) }}
                    className="w-full"
                  >
                    <ToggleGroupItem value="GOOD" className="flex-1">
                      {ITEM_TYPE_LABEL.GOOD}
                    </ToggleGroupItem>
                    <ToggleGroupItem value="SERVICE" className="flex-1">
                      {ITEM_TYPE_LABEL.SERVICE}
                    </ToggleGroupItem>
                  </ToggleGroup>
                )}
              />
              {isService && (
                <Hint>خدمت موجودی، بارکد و ردیابی ندارد — این بخش‌ها پنهان شده‌اند.</Hint>
              )}
            </div>

            {/* ── شناسه و کد ── */}
            <Section title="شناسه و کد">
              <div className="space-y-1.5">
                <Label htmlFor={`${formId}-name`}>
                  نام کالا <span className="text-destructive">*</span>
                </Label>
                <Input id={`${formId}-name`} {...register('name')} />
                <FieldError message={errors.name?.message} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor={`${formId}-itemCode`}>کد کالا</Label>
                  <Input id={`${formId}-itemCode`} dir="ltr" {...register('itemCode')} />
                  <Hint>اختیاری — کد حسابداری یا کد سامانهٔ قبلی. خالی بگذار تا فقط SKU بماند.</Hint>
                  <FieldError message={errors.itemCode?.message} />
                </div>
                <div className="space-y-1.5">
                  <Label>SKU</Label>
                  {/* SKU را سامانه می‌سازد (Q6=الف/Q20=الف) — هیچ‌وقت ورودی کاربر نیست */}
                  <p className="text-sm text-muted-foreground font-mono h-9 flex items-center" dir="ltr">
                    {isNewMode ? '— پس از ثبت ساخته می‌شود' : (product?.sku ?? '—')}
                  </p>
                </div>
              </div>

              {/* Q11=ب — خدمت بارکد ندارد */}
              {!isService && (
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
                    <Hint>بدون بارکد — از صفحهٔ «تخصیص بارکد» تخصیص بده</Hint>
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
              )}
            </Section>

            {/* ── گروه و برند ── */}
            <Section title="گروه و برند">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor={`${formId}-category`}>
                    گروه کالا <span className="text-destructive">*</span>
                  </Label>
                  <Controller
                    control={control}
                    name="categoryId"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger id={`${formId}-category`}>
                          <SelectValue placeholder="انتخاب گروه" />
                        </SelectTrigger>
                        <SelectContent>
                          {categoryOptions.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.label}
                              {!c.isActive && ' (غیرفعال)'}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  {/* Q1=الف — قاعدهٔ برگ سمت سرور هم چک می‌شود (کارت ۱۲) */}
                  <Hint>فهرست فقط گروه‌های آخر (برگ) را نشان می‌دهد — کالا جای دیگری ثبت نمی‌شود.</Hint>
                  <FieldError message={errors.categoryId?.message} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`${formId}-brand`}>برند</Label>
                  <Input id={`${formId}-brand`} {...register('brandName')} />
                </div>
              </div>
            </Section>

            {/* ── واحد ── */}
            <Section title="واحد">
              <div className="space-y-1.5">
                <Label htmlFor={`${formId}-unitId`}>واحد اصلی</Label>
                <Controller
                  control={control}
                  name="unitId"
                  render={({ field }) => (
                    <Select
                      value={field.value ?? NO_VALUE}
                      onValueChange={(v) => field.onChange(v === NO_VALUE ? null : v)}
                    >
                      <SelectTrigger id={`${formId}-unitId`}>
                        <SelectValue placeholder="انتخاب واحد" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NO_VALUE}>بدون واحد</SelectItem>
                        {unitsByDimension.map((group) => (
                          <SelectGroup key={group.dimension}>
                            <SelectLabel>{DIMENSION_LABELS[group.dimension]}</SelectLabel>
                            {group.units.map((u) => (
                              <SelectItem key={u.id} value={u.id}>
                                {u.name}
                                {!u.isActive && ' (غیرفعال)'}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {/* Q39=الف — ردیفی که مهاجرت عمداً دست‌نخورده گذاشت */}
                {!unitId && legacyUnitHint(product?.unit) && (
                  <Hint>{legacyUnitHint(product?.unit)}</Hint>
                )}
                <FieldError message={errors.unitId?.message} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor={`${formId}-secondaryUnitId`}>واحد دوم</Label>
                  <Controller
                    control={control}
                    name="secondaryUnitId"
                    render={({ field }) => (
                      <Select
                        value={field.value ?? NO_VALUE}
                        onValueChange={(v) => field.onChange(v === NO_VALUE ? null : v)}
                      >
                        <SelectTrigger id={`${formId}-secondaryUnitId`}>
                          <SelectValue placeholder="بدون واحد دوم" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NO_VALUE}>بدون واحد دوم</SelectItem>
                          {unitsByDimension.map((group) => (
                            <SelectGroup key={group.dimension}>
                              <SelectLabel>{DIMENSION_LABELS[group.dimension]}</SelectLabel>
                              {group.units.map((u) => (
                                <SelectItem key={u.id} value={u.id}>
                                  {u.name}
                                  {!u.isActive && ' (غیرفعال)'}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  <FieldError message={errors.secondaryUnitId?.message} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`${formId}-secondaryUnitFactor`}>ضریب واحد دوم</Label>
                  <Controller
                    control={control}
                    name="secondaryUnitFactor"
                    render={({ field }) => (
                      <Input
                        id={`${formId}-secondaryUnitFactor`}
                        dir="ltr"
                        inputMode="numeric"
                        placeholder="مثلاً ۱۲"
                        value={field.value === null ? '' : String(field.value)}
                        onChange={(e) => field.onChange(parseNullableInt(e.target.value))}
                      />
                    )}
                  />
                  {/* Q27=الف — ضریب روی کالا همیشه بر ضریب جدول واحد مقدم است */}
                  <Hint>یک واحد دوم چند واحد اصلی است (۱ کارتن = ۱۲ عدد).</Hint>
                  <FieldError message={errors.secondaryUnitFactor?.message} />
                </div>
              </div>
            </Section>

            {/* ── قیمت و مالیات ── */}
            <Section title="قیمت و مالیات">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor={`${formId}-price`}>قیمت فروش ({unitLabel})</Label>
                  <Controller
                    control={control}
                    name="price"
                    render={({ field }) => (
                      <>
                        <Input
                          id={`${formId}-price`}
                          dir="ltr"
                          inputMode="numeric"
                          value={moneyInputValue(field.value)}
                          onChange={(e) => field.onChange(parseMoneyInput(e.target.value))}
                        />
                        {/* OQ-9 = ب: معادل ریالی زیر فیلد — فقط در حالت تومان نمایش داده می‌شود */}
                        {rialEquivalentHint(field.value) && (
                          <Hint>{rialEquivalentHint(field.value)}</Hint>
                        )}
                      </>
                    )}
                  />
                  <FieldError message={errors.price?.message} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`${formId}-discountPercent`}>تخفیف این کالا (٪)</Label>
                  <Controller
                    control={control}
                    name="discountPercent"
                    render={({ field }) => (
                      <Input
                        id={`${formId}-discountPercent`}
                        dir="ltr"
                        inputMode="numeric"
                        placeholder={inheritedPercentHint(inherited?.discountPercent)}
                        value={field.value === null ? '' : String(field.value)}
                        onChange={(e) => field.onChange(parseNullableInt(e.target.value))}
                      />
                    )}
                  />
                  <Hint>خالی یعنی تخفیف از گروه ارث می‌برد.</Hint>
                  <FieldError message={errors.discountPercent?.message} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor={`${formId}-taxRatePercent`}>نرخ مالیات (٪)</Label>
                  <Controller
                    control={control}
                    name="taxRatePercent"
                    render={({ field }) => (
                      <Input
                        id={`${formId}-taxRatePercent`}
                        dir="ltr"
                        inputMode="numeric"
                        placeholder={inheritedPercentHint(inherited?.taxRatePercent)}
                        value={field.value === null ? '' : String(field.value)}
                        onChange={(e) => field.onChange(parseNullableInt(e.target.value))}
                      />
                    )}
                  />
                  <Hint>خالی یعنی نرخ از گروه ارث می‌برد؛ ۰ یعنی صریحاً صفر.</Hint>
                  <FieldError message={errors.taxRatePercent?.message} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`${formId}-isTaxExempt`}>معافیت مالیاتی</Label>
                  <Controller
                    control={control}
                    name="isTaxExempt"
                    render={({ field }) => (
                      <Select
                        value={
                          field.value === null ? TAX_EXEMPT_INHERIT : field.value ? 'true' : 'false'
                        }
                        onValueChange={(v) =>
                          field.onChange(v === TAX_EXEMPT_INHERIT ? null : v === 'true')
                        }
                      >
                        <SelectTrigger id={`${formId}-isTaxExempt`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={TAX_EXEMPT_INHERIT}>
                            {inheritedTaxExemptHint(inherited?.isTaxExempt)}
                          </SelectItem>
                          <SelectItem value="false">مشمول مالیات</SelectItem>
                          <SelectItem value="true">معاف از مالیات</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                  <FieldError message={errors.isTaxExempt?.message} />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`${formId}-moadianItemId`}>شناسهٔ کالای مؤدیان</Label>
                <Input id={`${formId}-moadianItemId`} dir="ltr" {...register('moadianItemId')} />
                {/* Q10-ب=الف — فقط ذخیره می‌شود، در این فاز به سامانهٔ مؤدیان ارسالی نیست */}
                <Hint>فقط ذخیره می‌شود؛ ارسال به سامانهٔ مؤدیان در این نسخه انجام نمی‌شود.</Hint>
                <FieldError message={errors.moadianItemId?.message} />
              </div>
            </Section>

            {/* ── موجودی (Q11=ب: خدمت ندارد) ── */}
            {showInventory && (
              <Section title="موجودی">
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
                    مدیریت موجودی برای این کالا فعال باشد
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
                          dir="ltr"
                          inputMode="numeric"
                          value={field.value === null ? '' : String(field.value)}
                          onChange={(e) => field.onChange(parseNullableInt(e.target.value))}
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

                <div className="space-y-1.5">
                  <Label htmlFor={`${formId}-minStockQty`}>حداقل موجودی</Label>
                  <Controller
                    control={control}
                    name="minStockQty"
                    render={({ field }) => (
                      <Input
                        id={`${formId}-minStockQty`}
                        dir="ltr"
                        inputMode="numeric"
                        placeholder={inheritedQtyHint(inherited?.minStockQty)}
                        value={field.value === null ? '' : String(field.value)}
                        onChange={(e) => field.onChange(parseNullableInt(e.target.value))}
                      />
                    )}
                  />
                  {/* Q15=الف — کمتر از این عدد، فهرست کالا نشان «کمبود موجودی» می‌دهد */}
                  <Hint>خالی یعنی از گروه ارث می‌برد؛ ۰ یعنی هشدار کمبود نمی‌خواهم.</Hint>
                  <FieldError message={errors.minStockQty?.message} />
                </div>
              </Section>
            )}

            {/* ── ردیابی (Q35=الف: کل بخش با کلید سازمان ظاهر می‌شود) ── */}
            {showTracing && (
              <Section title="ردیابی">
                <div className="space-y-1.5">
                  <Label htmlFor={`${formId}-tracingMode`}>حالت ردیابی</Label>
                  {/* 🔴 عمداً فقط-خواندنی: کارت ۱۲ هر تغییر حالت ردیابی را از این مسیر رد
                      می‌کند («ردیابی این کالا از صفحهٔ پارتی‌ها روشن می‌شود»)، چون
                      روشن‌کردن ردیابی یک عملیات داده‌ای است (Q34: کل موجودی به پارتی
                      «نامعلوم (اولیه)» می‌رود)، نه یک فیلد فرم. */}
                  <Controller
                    control={control}
                    name="tracingMode"
                    render={({ field }) => (
                      <Select value={field.value} disabled>
                        <SelectTrigger id={`${formId}-tracingMode`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="NONE">{TRACING_MODE_LABEL.NONE}</SelectItem>
                          <SelectItem value="BATCH">{TRACING_MODE_LABEL.BATCH}</SelectItem>
                          <SelectItem value="SERIAL">{TRACING_MODE_LABEL.SERIAL}</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                  <Hint>روشن‌کردن ردیابی این کالا از صفحهٔ پارتی‌ها انجام می‌شود.</Hint>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`${formId}-shelfLifeDays`}>مدت ماندگاری (روز)</Label>
                  <Controller
                    control={control}
                    name="shelfLifeDays"
                    render={({ field }) => (
                      <Input
                        id={`${formId}-shelfLifeDays`}
                        dir="ltr"
                        inputMode="numeric"
                        placeholder="نامعلوم"
                        value={field.value === null ? '' : String(field.value)}
                        onChange={(e) => field.onChange(parseNullableInt(e.target.value))}
                      />
                    )}
                  />
                  {/* Q32=الف — انقضای پارتیِ خروجی تولید از همین عدد ساخته می‌شود */}
                  <Hint>خالی یعنی نامعلوم. انقضای پارتی تازه از این عدد حساب می‌شود.</Hint>
                  <FieldError message={errors.shelfLifeDays?.message} />
                </div>
              </Section>
            )}

            {/* ── تصویر و یادداشت ── */}
            <Section title="تصویر و یادداشت">
              {isNewMode || !product ? (
                // کارت ۱۴: هر دو route آپلود زیر /api/products/[id]/image‌اند، پس تصویر
                // پیش از ساخته‌شدن کالا جایی برای نشستن ندارد
                <div className="space-y-1.5">
                  <Label>تصویر کالا</Label>
                  <Hint>پس از ثبت کالا، از دکمهٔ ویرایش همین کالا تصویر را اضافه کن.</Hint>
                </div>
              ) : (
                <Controller
                  control={control}
                  name="imageKey"
                  render={({ field }) => (
                    <ProductImageField
                      productId={product.id}
                      imageKey={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
              )}

              <div className="space-y-1.5">
                <Label htmlFor={`${formId}-note`}>یادداشت</Label>
                {/* Q13=ج — یک یادداشت آزاد در این فاز؛ مشخصهٔ تعریف‌پذیر فاز بعد است */}
                <Textarea id={`${formId}-note`} rows={3} {...register('note')} />
                <FieldError message={errors.note?.message} />
              </div>
            </Section>
          </form>
        </SheetBody>
        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
            انصراف
          </Button>
          <Button form={formId} type="submit" variant="primary" disabled={isSaving}>
            {isSaving ? 'در حال ذخیره...' : isNewMode ? 'ثبت کالا' : 'ذخیره'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
