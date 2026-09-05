// فاز ۱۵ — تنظیمات فروشگاه.
//
// هدف عملی: نصب دوم (یک فروشگاه لوازم‌التحریر بدون طرح شرکت پشتیبان) بدون یک خط تغییر
// کد راه بیفتد — نام و اطلاعات تماس روی فیش، خاموش‌کردن ماژول‌های بی‌ربط، و گرد کردن
// مبلغ نقدی.
'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  Container,
  Input,
  Label,
  Switch,
  Toolbar,
  ToolbarHeading,
  ToolbarTitle,
} from '@atlas/ui'
import { SalesPeriodCard } from './components/sales-period-card'
import { DefaultProductCard } from './components/default-product-card'
import { useStoreSettings } from '@/providers/store-settings-provider'
import { DEFAULT_RECEIPT_FOOTER, roundCash } from '@/lib/store-settings'
import { formatToman } from '../products/lib/format'
import { CardReaderTerminals } from './components/card-reader-terminals'
import { useUpdateStoreSettings, type StoreSettingsPayload } from './hooks/use-store-settings-form'

interface FormValues {
  storeDisplayName: string
  storePhone: string
  storeAddress: string
  receiptFooter: string
  receiptLogoUrl: string
  featureSponsor: boolean
  featureExhibition: boolean
  featureCapital: boolean
  cashRoundingStep: string
  activeExhibitionId: string | null
  defaultCategoryId: string | null
  defaultSupplierId: string | null
}

const ROUNDING_OPTIONS = [0, 500, 1000, 5000]

export default function SettingsPage() {
  const { settings, isLoading } = useStoreSettings()
  const update = useUpdateStoreSettings()

  const { register, handleSubmit, reset, watch, setValue } = useForm<FormValues>({
    defaultValues: {
      storeDisplayName: '',
      storePhone: '',
      storeAddress: '',
      receiptFooter: '',
      receiptLogoUrl: '',
      featureSponsor: true,
      featureExhibition: true,
      featureCapital: false,
      cashRoundingStep: '0',
      activeExhibitionId: null,
      defaultCategoryId: null,
      defaultSupplierId: null,
    },
  })

  // تنظیمات از سرور می‌آید، پس فرم بعد از رسیدنش پر می‌شود
  useEffect(() => {
    if (isLoading) return
    reset({
      storeDisplayName: settings.storeDisplayName ?? '',
      storePhone: settings.storePhone ?? '',
      storeAddress: settings.storeAddress ?? '',
      receiptFooter: settings.receiptFooter ?? '',
      receiptLogoUrl: settings.receiptLogoUrl ?? '',
      featureSponsor: settings.featureSponsor,
      featureExhibition: settings.featureExhibition,
      featureCapital: settings.featureCapital,
      cashRoundingStep: String(settings.cashRoundingStep),
      activeExhibitionId: settings.activeExhibitionId,
      defaultCategoryId: settings.defaultCategoryId,
      defaultSupplierId: settings.defaultSupplierId,
    })
  }, [isLoading, settings, reset])

  const featureSponsor = watch('featureSponsor')
  const featureExhibition = watch('featureExhibition')
  const featureCapital = watch('featureCapital')
  const activeExhibitionId = watch('activeExhibitionId')
  const defaultCategoryId = watch('defaultCategoryId')
  const defaultSupplierId = watch('defaultSupplierId')
  const roundingStep = parseInt(watch('cashRoundingStep') || '0', 10) || 0

  const onSubmit = (values: FormValues) => {
    const payload: StoreSettingsPayload = {
      storeDisplayName: values.storeDisplayName.trim() || null,
      storePhone: values.storePhone.trim() || null,
      storeAddress: values.storeAddress.trim() || null,
      receiptFooter: values.receiptFooter.trim() || null,
      receiptLogoUrl: values.receiptLogoUrl.trim() || null,
      featureSponsor: values.featureSponsor,
      featureExhibition: values.featureExhibition,
      featureCapital: values.featureCapital,
      cashRoundingStep: parseInt(values.cashRoundingStep || '0', 10) || 0,
      activeExhibitionId: values.activeExhibitionId,
      defaultCategoryId: values.defaultCategoryId,
      defaultSupplierId: values.defaultSupplierId,
    }
    update.mutate(payload)
  }

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>تنظیمات فروشگاه</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              نام و اطلاعات تماس روی فیش، ماژول‌های فعال، و گرد کردن مبلغ نقدی
            </p>
          </ToolbarHeading>
        </Toolbar>
      </Container>

      <Container>
        <div className="grid gap-4 lg:grid-cols-2 items-start">
          {/* `contents`: این <form> فقط برای group‌کردن register/handleSubmit است، در چیدمان
              گرید خودش جعبه‌ای نمی‌سازد — بچه‌هایش مستقیم آیتم‌های همین گرید بیرونی‌اند. با
              این کار «کارتخوان‌ها» (که عمداً بیرون از این فرم است، پایین‌تر توضیح داده شده)
              می‌تواند به‌عنوان سومین آیتم گرید زیر ستون هویت فروشگاه بنشیند، بدون این‌که در
              DOM داخل <form> باشد. */}
          <form onSubmit={handleSubmit(onSubmit)} className="contents">
          {/* ─── هویت فروشگاه ─── */}
          <Card className="p-5 space-y-4">
            <CardHeader className="px-0 pt-0">
              <CardTitle>هویت فروشگاه</CardTitle>
            </CardHeader>

            <div className="space-y-1.5">
              <Label htmlFor="storeDisplayName">نام نمایشی</Label>
              <Input
                id="storeDisplayName"
                placeholder={settings.organizationName || 'نام فروشگاه'}
                {...register('storeDisplayName')}
              />
              <p className="text-xs text-muted-foreground">
                بالای صفحه و سربرگ فیش. خالی بگذارید تا نام سازمان («{settings.organizationName}»)
                استفاده شود.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="storePhone">تلفن</Label>
              <Input id="storePhone" dir="ltr" placeholder="۰۳۱-۱۲۳۴۵۶۷۸" {...register('storePhone')} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="storeAddress">آدرس</Label>
              <Input id="storeAddress" placeholder="آدرس فروشگاه — روی فیش چاپ می‌شود" {...register('storeAddress')} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="receiptFooter">متن پایین فیش</Label>
              <Input
                id="receiptFooter"
                placeholder={DEFAULT_RECEIPT_FOOTER}
                {...register('receiptFooter')}
              />
              <p className="text-xs text-muted-foreground">خالی یعنی متن پیش‌فرض.</p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="receiptLogoUrl">آدرس لوگو (اختیاری)</Label>
              <Input id="receiptLogoUrl" dir="ltr" placeholder="/logo.png" {...register('receiptLogoUrl')} />
              <p className="text-xs text-muted-foreground">
                بالای فیش چاپ می‌شود. روی چاپگر حرارتی سیاه‌وسفید، تصویر پرکنتراست بگذارید.
              </p>
            </div>
          </Card>

          {/* ─── ماژول‌ها و صندوق ─── */}
          <div className="space-y-4">
            <Card className="p-5 space-y-4">
              <CardHeader className="px-0 pt-0">
                <CardTitle>ماژول‌های فعال</CardTitle>
              </CardHeader>

              <div className="flex items-start justify-between gap-4">
                <div>
                  <Label htmlFor="featureSponsor" className="cursor-pointer">
                    طرح شرکت پشتیبان
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    تقسیم پرداخت با شرکت پشتیبان، سقف هر کد ملی، و تسویه با شرکت. فروشگاهی که
                    فقط با تخفیف کالا می‌فروشد این را خاموش می‌گذارد.
                  </p>
                </div>
                <Switch
                  id="featureSponsor"
                  checked={featureSponsor}
                  onCheckedChange={(v) => setValue('featureSponsor', v, { shouldDirty: true })}
                />
              </div>

              <div className="flex items-start justify-between gap-4 border-t border-border pt-4">
                <div>
                  <Label htmlFor="featureExhibition" className="cursor-pointer">
                    نمایشگاه
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    وصل‌کردن فاکتورها به یک رویداد/نمایشگاه. فروشگاه ثابت به این نیاز ندارد.
                  </p>
                </div>
                <Switch
                  id="featureExhibition"
                  checked={featureExhibition}
                  onCheckedChange={(v) => setValue('featureExhibition', v, { shouldDirty: true })}
                />
              </div>

              {!featureSponsor && featureExhibition && (
                <p className="text-xs text-warning">
                  طرح شرکت پشتیبان بدون نمایشگاه معنا دارد، ولی برعکسش معمولاً نه — اگر
                  فروشگاه ثابت است هر دو را خاموش کنید.
                </p>
              )}

              <div className="flex items-start justify-between gap-4 border-t border-border pt-4">
                <div>
                  <Label htmlFor="featureCapital" className="cursor-pointer">
                    سرمایه و ذی‌نفعان
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    شرکا/سرمایه‌گذاران و آوردهٔ اعتباری آن‌ها در خرید. فقط فروشگاهی که واقعاً
                    شریک دارد این را روشن می‌کند — بدون شریک فعال، تأیید فاکتور خرید خطا می‌دهد.
                  </p>
                </div>
                <Switch
                  id="featureCapital"
                  checked={featureCapital}
                  onCheckedChange={(v) => setValue('featureCapital', v, { shouldDirty: true })}
                />
              </div>
            </Card>

            <DefaultProductCard
              categoryId={defaultCategoryId}
              onCategoryChange={(id) => setValue('defaultCategoryId', id, { shouldDirty: true })}
              supplierId={defaultSupplierId}
              onSupplierChange={(id) => setValue('defaultSupplierId', id, { shouldDirty: true })}
            />

            {/* دورهٔ جاری فقط وقتی معنا دارد که ماژول نمایشگاه روشن باشد */}
            {featureExhibition && (
              <SalesPeriodCard
                value={activeExhibitionId}
                onChange={(id) => setValue('activeExhibitionId', id, { shouldDirty: true })}
                sponsorEnabled={featureSponsor}
              />
            )}

            <Card className="p-5 space-y-4">
              <CardHeader className="px-0 pt-0">
                <CardTitle>گرد کردن مبلغ نقدی</CardTitle>
              </CardHeader>

              <div className="space-y-1.5">
                <Label htmlFor="cashRoundingStep">مضرب گرد کردن (تومان)</Label>
                <div className="flex flex-wrap gap-2">
                  {ROUNDING_OPTIONS.map((opt) => (
                    <Button
                      key={opt}
                      type="button"
                      size="sm"
                      variant={roundingStep === opt ? 'primary' : 'outline'}
                      onClick={() => setValue('cashRoundingStep', String(opt), { shouldDirty: true })}
                    >
                      {opt === 0 ? 'خاموش' : formatToman(opt)}
                    </Button>
                  ))}
                </div>
                <Input id="cashRoundingStep" type="number" min="0" className="mt-2" {...register('cashRoundingStep')} />
                <p className="text-xs text-muted-foreground">
                  فقط روی <span className="font-medium">پرداخت نقدی</span> اثر دارد و به نزدیک‌ترین
                  مضرب گرد می‌کند، نه همیشه رو به بالا. مبلغ خود فاکتور دست‌نخورده می‌ماند.
                </p>
                {roundingStep > 1 && (
                  <p className="text-xs text-muted-foreground">
                    نمونه: {formatToman(1_247_300)} → {formatToman(roundCash(1_247_300, roundingStep))}
                  </p>
                )}
              </div>
            </Card>

            <div className="flex justify-end">
              <Button type="submit" variant="primary" disabled={update.isPending || isLoading}>
                {update.isPending ? 'در حال ذخیره...' : 'ذخیرهٔ تنظیمات'}
              </Button>
            </div>
          </div>
          </form>

          {/* فاز ۱۱ — عمداً بیرون از <form> بالا (فهرست است، ذخیرهٔ خودش را دارد؛ نبود این
              مرز یعنی مثلاً Enter توی فیلد «نام ترمینال» کل فرم تنظیمات را هم ثبت می‌کند).
              با این حال، چون آن form با `contents` جعبه‌ای نمی‌سازد، این کارت همچنان سومین
              آیتم همین گرید است و زیر ستون «هویت فروشگاه» می‌نشیند، نه زیر کل صفحه. */}
          <CardReaderTerminals />
        </div>
      </Container>
    </>
  )
}
