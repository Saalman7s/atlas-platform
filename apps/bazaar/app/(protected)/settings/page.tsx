// فاز ۱۵ — تنظیمات فروشگاه.
//
// هدف عملی: نصب دوم (یک فروشگاه لوازم‌التحریر بدون طرح شرکت پشتیبان) بدون یک خط تغییر
// کد راه بیفتد — نام و اطلاعات تماس روی فیش، خاموش‌کردن ماژول‌های بی‌ربط، و گرد کردن
// مبلغ نقدی.
'use client'

import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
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
import { QuickAddCategoryCard } from './components/quick-add-category-card'
import { useStoreSettings } from '@/providers/store-settings-provider'
import { DEFAULT_RECEIPT_FOOTER, roundCash } from '@/lib/store-settings'
import { formatToman } from '../products/lib/format'
import { useMoney } from '@/hooks/use-money'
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
  featureAccounting: boolean
  featureFixedAssets: boolean
  showCostCenterAsSubsidiary: boolean
  displayTomanInsteadOfRial: boolean
  tomanDisplayScope: 'INVOICE_AND_PRINT' | 'WHOLE_APP'
  cashRoundingStep: string
  pricingMarkupPercent: string
  // کارت ۲۰ — این سه مبلغ (برخلاف `pricingMarkupPercent` که درصد است، نه پول) با
  // الگوی مشترک ریال/تومانِ کارت ۰۳b نگه داشته می‌شوند: state همیشه ریال، `number | null`
  // (نه `string`) تا «خالی» و «صفر» مثل بقیهٔ فرم‌های پولی از هم تفکیک بمانند.
  pricingThreshold: number | null
  pricingStepBelow: number | null
  pricingStepAtOrAbove: number | null
  activeExhibitionId: string | null
  defaultCategoryId: string | null
  defaultSupplierId: string | null
  // کارت ۱۷ — ردیابی، سریال اجباری، هشدار انقضا، گروه افزودن سریع
  featureTracing: boolean
  serialMandatoryAtSale: boolean
  expiryWarnDays: string
  quickAddCategoryId: string | null
}

const ROUNDING_OPTIONS = [0, 500, 1000, 5000]

export default function SettingsPage() {
  const { settings, isLoading } = useStoreSettings()
  const update = useUpdateStoreSettings()
  const { unitLabel, moneyInputValue, parseMoneyInput, rialEquivalentHint } = useMoney()

  const { register, control, handleSubmit, reset, watch, setValue } = useForm<FormValues>({
    defaultValues: {
      storeDisplayName: '',
      storePhone: '',
      storeAddress: '',
      receiptFooter: '',
      receiptLogoUrl: '',
      featureSponsor: true,
      featureExhibition: true,
      featureCapital: false,
      featureAccounting: false,
      featureFixedAssets: false,
      showCostCenterAsSubsidiary: false,
      displayTomanInsteadOfRial: false,
      tomanDisplayScope: 'INVOICE_AND_PRINT' as const,
      cashRoundingStep: '0',
      // همان اعداد تأییدشدهٔ ۱۴۰۵/۰۶/۰۶، به ریال (کارت ۲۰ — ده‌برابر اعداد تومانیِ
      // پیشین، هم‌تراز با DEFAULT_SELL_PRICING_SETTINGS) — تا پیش از رسیدن تنظیمات
      // سرور، فرم عدد متفاوتی نشان ندهد و کاربر به‌اشتباه ذخیره‌اش نکند.
      pricingMarkupPercent: '160',
      pricingThreshold: 1_000_000,
      pricingStepBelow: 50_000,
      pricingStepAtOrAbove: 100_000,
      activeExhibitionId: null,
      defaultCategoryId: null,
      defaultSupplierId: null,
      // کارت ۱۷ — پیش‌فرض‌ها هم‌تراز با DEFAULT_STORE_SETTINGS و ستون‌های DB
      featureTracing: false,
      serialMandatoryAtSale: true,
      expiryWarnDays: '30',
      quickAddCategoryId: null,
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
      featureAccounting: settings.featureAccounting,
      featureFixedAssets: settings.featureFixedAssets,
      showCostCenterAsSubsidiary: settings.showCostCenterAsSubsidiary,
      displayTomanInsteadOfRial: settings.displayTomanInsteadOfRial,
      tomanDisplayScope: settings.tomanDisplayScope,
      cashRoundingStep: String(settings.cashRoundingStep),
      pricingMarkupPercent: String(settings.pricingMarkupPercent),
      pricingThreshold: settings.pricingThreshold,
      pricingStepBelow: settings.pricingStepBelow,
      pricingStepAtOrAbove: settings.pricingStepAtOrAbove,
      activeExhibitionId: settings.activeExhibitionId,
      defaultCategoryId: settings.defaultCategoryId,
      defaultSupplierId: settings.defaultSupplierId,
      featureTracing: settings.featureTracing,
      serialMandatoryAtSale: settings.serialMandatoryAtSale,
      expiryWarnDays: String(settings.expiryWarnDays),
      quickAddCategoryId: settings.quickAddCategoryId,
    })
  }, [isLoading, settings, reset])

  const featureSponsor = watch('featureSponsor')
  const featureExhibition = watch('featureExhibition')
  const featureCapital = watch('featureCapital')
  const featureAccounting = watch('featureAccounting')
  const featureFixedAssets = watch('featureFixedAssets')
  const showCostCenterAsSubsidiary = watch('showCostCenterAsSubsidiary')
  const displayTomanInsteadOfRial = watch('displayTomanInsteadOfRial')
  const tomanDisplayScope = watch('tomanDisplayScope')
  const activeExhibitionId = watch('activeExhibitionId')
  const defaultCategoryId = watch('defaultCategoryId')
  const defaultSupplierId = watch('defaultSupplierId')
  const roundingStep = parseInt(watch('cashRoundingStep') || '0', 10) || 0
  const featureTracing = watch('featureTracing')
  const quickAddCategoryId = watch('quickAddCategoryId')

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
      featureAccounting: values.featureAccounting,
      featureFixedAssets: values.featureFixedAssets,
      showCostCenterAsSubsidiary: values.showCostCenterAsSubsidiary,
      displayTomanInsteadOfRial: values.displayTomanInsteadOfRial,
      tomanDisplayScope: values.tomanDisplayScope,
      cashRoundingStep: parseInt(values.cashRoundingStep || '0', 10) || 0,
      // ⚠️ fallback عمداً روی **رشتهٔ خالی**/`null` است نه روی عدد صفر: فیلد خالی یعنی
      // «همان پیش‌فرض»، ولی ۰ی که کاربر صریحاً تایپ کرده یک تصمیم معتبر است و باید
      // بماند (ضریب صفر = فروش رایگان، پلهٔ صفر = گرد نکن). سه فیلد پولی زیر با `??`
      // سنجیده می‌شوند نه `||` — چون `number | null`اند و `||` عدد ۰ معتبر را هم با
      // پیش‌فرض عوض می‌کرد.
      pricingMarkupPercent: parseInt(values.pricingMarkupPercent || '160', 10),
      pricingThreshold: values.pricingThreshold ?? 1_000_000,
      pricingStepBelow: values.pricingStepBelow ?? 50_000,
      pricingStepAtOrAbove: values.pricingStepAtOrAbove ?? 100_000,
      activeExhibitionId: values.activeExhibitionId,
      defaultCategoryId: values.defaultCategoryId,
      defaultSupplierId: values.defaultSupplierId,
      featureTracing: values.featureTracing,
      serialMandatoryAtSale: values.serialMandatoryAtSale,
      // ⚠️ fallback ۱ نه ۰: expiryWarnDays دارای min(1) است و ۰ شمّه‌ای نامعتبر است
      expiryWarnDays: Math.max(1, parseInt(values.expiryWarnDays || '30', 10) || 30),
      quickAddCategoryId: values.quickAddCategoryId,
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

              <div className="flex items-start justify-between gap-4 border-t border-border pt-4">
                <div>
                  <Label htmlFor="featureAccounting" className="cursor-pointer">
                    ماژول حسابداری
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    دفاتر، سرفصل حساب‌ها، دورهٔ مالی، خزانه‌داری و مالیات. فقط سازمانی که این
                    ماژول را خریده روشنش می‌کند — بقیه گروه‌های منو خالی نمی‌بینند.
                  </p>
                </div>
                <Switch
                  id="featureAccounting"
                  checked={featureAccounting}
                  onCheckedChange={(v) => setValue('featureAccounting', v, { shouldDirty: true })}
                />
              </div>

              <div className="flex items-start justify-between gap-4 border-t border-border pt-4">
                <div>
                  <Label htmlFor="featureFixedAssets" className="cursor-pointer">
                    دارایی ثابت و استهلاک
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    ثبت دارایی‌های ثابت، محاسبهٔ استهلاک دوره‌ای، و عملیات واگذاری. فقط
                    سازمانی که این ماژول را خریده روشنش می‌کند.
                  </p>
                </div>
                <Switch
                  id="featureFixedAssets"
                  checked={featureFixedAssets}
                  onCheckedChange={(v) => setValue('featureFixedAssets', v, { shouldDirty: true })}
                />
              </div>

              {/* فاز ۲۴ / ت۱۴-ب — نمایش مرکز هزینه در بخش تفصیلی‌ها */}
              <div className="flex items-start justify-between gap-4 border-t border-border pt-4">
                <div>
                  <Label htmlFor="showCostCenterAsSubsidiary" className="cursor-pointer">
                    نمایش مرکز هزینه در بخش تفصیلی‌ها
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    فقط شیوهٔ <strong>نمایش</strong> را عوض می‌کند؛ نحوهٔ ذخیرهٔ اطلاعات
                    تغییری نمی‌کند. روشن = مرکز هزینهٔ هر ردیف سند در کنار سایر تفصیلی‌ها
                    دیده می‌شود؛ خاموش = مرکز هزینه در ستون مستقل خودش نمایش داده می‌شود.
                  </p>
                </div>
                <Switch
                  id="showCostCenterAsSubsidiary"
                  checked={showCostCenterAsSubsidiary}
                  onCheckedChange={(v) =>
                    setValue('showCostCenterAsSubsidiary', v, { shouldDirty: true })
                  }
                />
              </div>
            </Card>

            {/* ─── کارت ۱۷: ردیابی کالا (پارتی/سریال) ─── */}
            <Card className="p-5 space-y-4">
              <CardHeader className="px-0 pt-0">
                <CardTitle>ردیابی کالا (پارتی/سریال)</CardTitle>
              </CardHeader>

              <div className="flex items-start justify-between gap-4">
                <div>
                  <Label htmlFor="featureTracing" className="cursor-pointer">
                    ردیابی پارتی و سریال
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    کالاهایی که پارتی یا سریال دارند در صندوق و فهرست ردیابی می‌شوند.
                    خاموش‌کردن <strong>فقط نمایش را</strong> متوقف می‌کند —
                    پارتی‌ها و سابقه می‌مانند؛ با روشن‌کردن دوباره همه برمی‌گردند.
                  </p>
                </div>
                <Switch
                  id="featureTracing"
                  checked={featureTracing}
                  onCheckedChange={(v) => setValue('featureTracing', v, { shouldDirty: true })}
                />
              </div>

              {featureTracing && (
                <>
                  <div className="flex items-start justify-between gap-4 border-t border-border pt-4">
                    <div>
                      <Label htmlFor="serialMandatoryAtSale" className="cursor-pointer">
                        سریال در فروش اجباری باشد؟
                      </Label>
                      <p className="text-xs text-muted-foreground mt-1">
                        روشن = صندوق بدون سریال فروش را تأیید نمی‌کند؛ خاموش = فروش انجام
                        می‌شود و سریال بعداً قابل تکمیل است.
                      </p>
                    </div>
                    <Switch
                      id="serialMandatoryAtSale"
                      checked={watch('serialMandatoryAtSale')}
                      onCheckedChange={(v) =>
                        setValue('serialMandatoryAtSale', v, { shouldDirty: true })
                      }
                    />
                  </div>

                  <div className="space-y-1.5 border-t border-border pt-4">
                    <Label htmlFor="expiryWarnDays">هشدار نزدیک انقضا (روز)</Label>
                    <Input
                      id="expiryWarnDays"
                      type="number"
                      min="1"
                      max="365"
                      dir="ltr"
                      {...register('expiryWarnDays')}
                    />
                    <p className="text-xs text-muted-foreground">
                      پارتی‌هایی که تا این تعداد روز دیگر منقضی می‌شوند در صندوق و فهرست
                      هشدار می‌دهند. بازهٔ معتبر: ۱ تا ۳۶۵ روز.
                    </p>
                  </div>
                </>
              )}
            </Card>

            <DefaultProductCard
              categoryId={defaultCategoryId}
              onCategoryChange={(id) => setValue('defaultCategoryId', id, { shouldDirty: true })}
              supplierId={defaultSupplierId}
              onSupplierChange={(id) => setValue('defaultSupplierId', id, { shouldDirty: true })}
            />

            {/* ─── کارت ۱۷: گروه افزودن سریع هایپرمارکت (Q18=الف) ─── */}
            <QuickAddCategoryCard
              categoryId={quickAddCategoryId}
              onCategoryChange={(id) => setValue('quickAddCategoryId', id, { shouldDirty: true })}
            />

            {/* دورهٔ جاری فقط وقتی معنا دارد که ماژول نمایشگاه روشن باشد */}
            {featureExhibition && (
              <SalesPeriodCard
                value={activeExhibitionId}
                onChange={(id) => setValue('activeExhibitionId', id, { shouldDirty: true })}
                sponsorEnabled={featureSponsor}
              />
            )}

            {/* ─── کارت ۰۴ ریال: نمایش تومان به‌جای ریال ─── */}
            <Card className="p-5 space-y-4">
              <CardHeader className="px-0 pt-0">
                <CardTitle>واحد نمایش مبلغ</CardTitle>
              </CardHeader>

              <div className="flex items-start justify-between gap-4">
                <div>
                  <Label htmlFor="displayTomanInsteadOfRial" className="cursor-pointer">
                    نمایش تومان به‌جای ریال
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    ثبت و محاسبه همیشه <strong>ریال</strong> است و این تنظیم فقط نمایش را
                    عوض می‌کند.
                  </p>
                </div>
                <Switch
                  id="displayTomanInsteadOfRial"
                  checked={displayTomanInsteadOfRial}
                  onCheckedChange={(v) =>
                    setValue('displayTomanInsteadOfRial', v, { shouldDirty: true })
                  }
                />
              </div>

              {displayTomanInsteadOfRial && (
                <div className="border-t border-border pt-4 space-y-3">
                  <Label>دامنهٔ نمایش تومان</Label>
                  <div className="space-y-2">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="radio"
                        className="mt-0.5"
                        checked={tomanDisplayScope === 'INVOICE_AND_PRINT'}
                        onChange={() =>
                          setValue('tomanDisplayScope', 'INVOICE_AND_PRINT', {
                            shouldDirty: true,
                          })
                        }
                      />
                      <div>
                        <span className="text-sm font-medium">فقط در فاکتور و پرینت</span>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          فقط <strong>فیش فروش</strong> و <strong>برگهٔ چاپ لیبل</strong>؛
                          همهٔ صفحه‌های دیگر ریال می‌مانند.
                        </p>
                      </div>
                    </label>
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="radio"
                        className="mt-0.5"
                        checked={tomanDisplayScope === 'WHOLE_APP'}
                        onChange={() =>
                          setValue('tomanDisplayScope', 'WHOLE_APP', { shouldDirty: true })
                        }
                      />
                      <div>
                        <span className="text-sm font-medium">کل نرم‌افزار</span>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          همهٔ صفحه‌ها — فهرست کالا، فاکتور، گزارش‌ها، و فیش فروش — به تومان
                          نشان داده می‌شوند.
                        </p>
                      </div>
                    </label>
                  </div>
                </div>
              )}
            </Card>

            <Card className="p-5 space-y-4">
              <CardHeader className="px-0 pt-0">
                <CardTitle>گرد کردن مبلغ نقدی</CardTitle>
              </CardHeader>

              <div className="space-y-1.5">
                <Label htmlFor="cashRoundingStep">مضرب گرد کردن (ریال)</Label>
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

            {/* ─── فاز ۱۷ بخش ج: قاعدهٔ قیمت فروش ───────────────────────────── */}
            <Card className="p-5 space-y-4">
              <CardHeader className="px-0 pt-0">
                <CardTitle>قاعدهٔ قیمت فروش</CardTitle>
              </CardHeader>

              <p className="text-xs text-muted-foreground">
                قیمت پیشنهادی = گرد کردن به پایینِ (بهای تمام‌شده × ضریب). واحد گرد کردن به این
                بستگی دارد که بهای تمام‌شده زیر آستانه باشد یا روی آن. این اعداد فقط{' '}
                <span className="font-medium">پیشنهاد</span> می‌سازند — قیمتی که دستی ثبت شده هرگز
                بازنویسی نمی‌شود.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="pricingMarkupPercent">ضریب (درصد)</Label>
                  <Input
                    id="pricingMarkupPercent"
                    type="number"
                    min="0"
                    max="1000"
                    {...register('pricingMarkupPercent')}
                  />
                  <p className="text-xs text-muted-foreground">
                    ۱۶۰ یعنی ۱.۶ برابر بهای تمام‌شده.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pricingThreshold">آستانه ({unitLabel})</Label>
                  <Controller
                    control={control}
                    name="pricingThreshold"
                    render={({ field }) => (
                      <>
                        <Input
                          id="pricingThreshold"
                          dir="ltr"
                          inputMode="numeric"
                          value={moneyInputValue(field.value)}
                          onChange={(e) => field.onChange(parseMoneyInput(e.target.value))}
                        />
                        {rialEquivalentHint(field.value) && (
                          <p className="text-xs text-muted-foreground">{rialEquivalentHint(field.value)}</p>
                        )}
                      </>
                    )}
                  />
                  <p className="text-xs text-muted-foreground">
                    روی <span className="font-medium">بهای تمام‌شده</span> سنجیده می‌شود، نه قیمت فروش.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pricingStepBelow">پلهٔ گرد کردن زیر آستانه ({unitLabel})</Label>
                  <Controller
                    control={control}
                    name="pricingStepBelow"
                    render={({ field }) => (
                      <>
                        <Input
                          id="pricingStepBelow"
                          dir="ltr"
                          inputMode="numeric"
                          value={moneyInputValue(field.value)}
                          onChange={(e) => field.onChange(parseMoneyInput(e.target.value))}
                        />
                        {rialEquivalentHint(field.value) && (
                          <p className="text-xs text-muted-foreground">{rialEquivalentHint(field.value)}</p>
                        )}
                      </>
                    )}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pricingStepAtOrAbove">پلهٔ گرد کردن روی آستانه ({unitLabel})</Label>
                  <Controller
                    control={control}
                    name="pricingStepAtOrAbove"
                    render={({ field }) => (
                      <>
                        <Input
                          id="pricingStepAtOrAbove"
                          dir="ltr"
                          inputMode="numeric"
                          value={moneyInputValue(field.value)}
                          onChange={(e) => field.onChange(parseMoneyInput(e.target.value))}
                        />
                        {rialEquivalentHint(field.value) && (
                          <p className="text-xs text-muted-foreground">{rialEquivalentHint(field.value)}</p>
                        )}
                      </>
                    )}
                  />
                </div>
              </div>

              <p className="text-xs text-muted-foreground">
                هر دسته‌بندی می‌تواند این اعداد را برای خودش بازنویسی کند (صفحهٔ «دسته‌بندی‌ها»).
                دسته‌ای که چیزی تنظیم نکند از همین‌جا ارث می‌برد.
              </p>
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
