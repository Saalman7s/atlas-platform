// Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory (الگوی هدر container-fluid)
//       + vendor/metronic/.../store-client/checkout/order-summary/content.tsx (چیدمان ۲ ستونه:
//         اقلام col-span-2 + جمع فاکتور col-span-1؛ upstream روی xl می‌شکند، این‌جا عمداً
//         روی lg — دلیلش پایین کنار خود grid آمده)
//       + vendor/metronic/.../store-client/components/sheets/cart-sheet.tsx (کارت هر قلم سبد)
'use client'

import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { toast } from 'sonner'
import { Alert, AlertIcon, AlertTitle, Button, Card, CardContent, CardHeader, Container, KeenIcon } from '@atlas/ui'
import { computeCartTotals } from '@/lib/pricing/compute-cart-totals'
import { useStoreSettings } from '@/providers/store-settings-provider'
import { BarcodeScannerInput } from './components/barcode-scanner-input'
import { CartItems } from './components/cart-items'
import { PosTotals } from './components/pos-totals'
import { SponsorPanel } from './components/sponsor-panel'
import { PaymentDialog } from './components/payment-dialog'
import { ProductFormSheet } from '../products/components/product-form-sheet'
import { useMoney } from '@/hooks/use-money'
import { cartSubmitBlockReason, cartTotalsLines, needsServerPrice, useCart } from './hooks/use-cart'
import {
  useAutosaveDraft,
  useClearAutosaveDraft,
  useCreateInvoice,
  useDiscardDraft,
  useInvoiceForResume,
  useProductLookup,
  useProductPrice,
} from './hooks/use-pos'
import { useSponsorSplit } from './hooks/use-sponsor-split'
import type { CartItem, InvoiceRow, InvoiceStatus } from './types'

/**
 * شناسهٔ این تب مرورگر — پایهٔ ذخیرهٔ خودکار.
 *
 * ⚠️ در `sessionStorage` می‌ماند نه `localStorage`: هر تب باید پیش‌نویس خودش را داشته
 * باشد (دو صندوق روی یک ویندوز، یا یک اپراتور با دو تب باز)، ولی رفرشِ همان تب باید
 * همان پیش‌نویس را ادامه دهد، نه یکی تازه بسازد.
 */
const TAB_ID_KEY = 'bazaar-pos-tab-id'

function getTabId(): string {
  if (typeof window === 'undefined') return ''
  let id = window.sessionStorage.getItem(TAB_ID_KEY)
  if (!id) {
    id = Math.random().toString(36).slice(2, 12)
    window.sessionStorage.setItem(TAB_ID_KEY, id)
  }
  return id
}

/** هر یک دقیقه — بازهٔ خواسته‌شده برای بیمهٔ قطعی برق */
const AUTOSAVE_INTERVAL_MS = 60_000

function PosPageContent() {
  const { items, addItem, addNoBarcodeItem, setQty, removeItem, toggleFreebie, setItemPrice, clear, loadItems } =
    useCart()
  const [scanError, setScanError] = useState<string | null>(null)
  const [sponsorCompanyId, setSponsorCompanyId] = useState<string | null>(null)
  const [nationalId, setNationalId] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [manualDiscount, setManualDiscount] = useState('')
  const [paymentInvoice, setPaymentInvoice] = useState<InvoiceRow | null>(null)
  const [isCreateProductOpen, setIsCreateProductOpen] = useState(false)
  // هر بار زیاد شود فوکوس به فیلد بارکد برمی‌گردد — بعد از هر اسکن و بعد از بستن دیالوگ پرداخت
  const [refocusKey, setRefocusKey] = useState(0)
  const refocusBarcode = () => setRefocusKey((k) => k + 1)

  const { data: session } = useSession()
  const role = (session?.user as { role?: string } | undefined)?.role ?? ''
  // فاز ۶ (users-and-permissions): «اپراتور نتواند قیمت را تغییر دهد» — تخفیف دستی روی
  // کل فاکتور عملاً تغییر قیمت است، پس فقط مدیر می‌بیندش. قلم اشانتیون (فاز ۱۹ پ۳) هم
  // تغییر قیمت است و همین نقش را می‌خواهد؛ یک متغیر برای هر دو، تا با گیتِ سمت سرور
  // (`canSubmitFreebieLines` و گیت تخفیف دستی در `app/api/invoices/route.ts`) یکی بماند.
  const isManager = role === 'ADMIN' || role === 'SUPER_ADMIN'
  const canApplyManualDiscount = isManager

  const { settings } = useStoreSettings()
  const { formatMoney: fmt, parseMoneyInput, moneyInputValue } = useMoney()

  // ⚠️ دورهٔ جاری فروش **فقط** از تنظیمات فروشگاه می‌آید (۱۴۰۵/۰۶/۱۲، به درخواست سعید):
  // «بدون کد ملی عادی می‌شود، با کد ملی نمایشگاهی» — پس انتخابگر نمایشگاه سر صندوق
  // بی‌معنی بود و حذف شد. مدیریت خودِ نمایشگاه‌ها در `/exhibitions` است.
  const exhibitionId = settings.activeExhibitionId

  const lookup = useProductLookup()
  const createInvoice = useCreateInvoice()
  const autosave = useAutosaveDraft()
  const clearAutosave = useClearAutosaveDraft()
  const discardDraft = useDiscardDraft()
  const productPrice = useProductPrice()

  /**
   * علامت اشانتیونِ یک قلم را برمی‌گرداند؛ اگر برداشتنِ آن قیمت کاتالوگ را نامعلوم
   * می‌کرد (کارت ۱۸c بند ۲: قلمِ «ادامه‌دادهٔ» یک پیش‌فاکتورِ اشانتیونی)، قیمت را از
   * `/api/pos/product-price` می‌گیرد. شکست شبکه این‌جا سبد را با یک قلمِ همیشه‌درحال‌بارگذاری
   * گیر نمی‌دهد — علامت را برمی‌گرداند (دوباره اشانتیون) و خطا را به اپراتور می‌گوید.
   */
  const handleToggleFreebie = (productId: string) => {
    const before = items.find((i) => i.productId === productId)
    toggleFreebie(productId)
    if (!before || !before.isFreebie) return
    if (!needsServerPrice({ unitPrice: before.unitPrice, isFreebie: false })) return
    productPrice.mutate(productId, {
      onSuccess: (res) => setItemPrice(productId, res.data),
      onError: (err: Error) => {
        toggleFreebie(productId) // بازگشت به اشانتیون — قیمت کاتالوگ هنوز نامعلوم است
        toast.error(`قیمت کالا از سرور نیامد: ${err.message}`)
      },
    })
  }

  // شناسهٔ تب فقط سمت کلاینت معنی دارد؛ روی سرور رشتهٔ خالی است و افکت‌ها رد می‌شوند.
  // مقداردهی تنبل (نه داخل افکت) تا رندر آبشاری نسازد — هیچ‌کدام از این دو مقدار مستقیم
  // رندر نمی‌شوند، پس تفاوت سرور/کلاینت hydration را نمی‌شکند.
  const [tabId] = useState(getTabId)

  // «اصلاح/ادامه خرید» از فهرست فاکتورها: /pos?resume=<invoiceId>
  //
  // ⚠️ حتماً `useSearchParams` و نه `window.location.search`. یک بار با window نوشته شد و
  // باگ داد: با لود مستقیم صفحه کار می‌کرد ولی با کلیک روی لینکِ فهرست فاکتورها (که
  // ناوبری سمت‌کلاینت است) سبد خالی می‌ماند، چون در اولین رندرِ صفحهٔ جدید هنوز URL
  // مرورگر عوض نشده بود. این هوک با state روتر همگام است. بهایش یک Suspense boundary
  // است که پایین همین فایل گذاشته شده.
  const resumeId = useSearchParams().get('resume')
  const resumeQuery = useInvoiceForResume(resumeId)
  // پیش‌فاکتوری که اقلامش داخل سبد است — بعد از ثبت مجدد باید حذف شود تا دو تا نشود
  const [resumedInvoiceId, setResumedInvoiceId] = useState<string | null>(null)

  // ⚠️ شیفت از ۱۴۰۵/۰۶/۱۲ خودکار است (به درخواست سعید): اولین فاکتور/پیش‌فاکتور هر
  // کاربر شیفت را باز می‌کند و شیفتِ جامانده از روز قبل در پایان روزِ خودش بسته
  // می‌شود — منطقش سمت سرور در `lib/shift/ensure-open-shift.ts` است. پس صفحهٔ فروش
  // دیگر نه شیفت فعال را می‌خواند، نه هشدار «شیفت باز کنید»/«شیفت کهنه» نشان می‌دهد،
  // و فروش هرگز به‌خاطر نبودِ شیفت بلاک نمی‌شود.

  // ⚠️ ورودیِ تخفیف دستی در واحدِ **نمایش** تایپ می‌شود و خروجیِ parseMoneyInput همیشه
  // ریال است — زیر «نمایش تومان» این یک ×۱۰ نیست، تبدیلِ مرزِ ورودی است (PACK §«۴»).
  // قبلاً این خط parseInt خام بود، یعنی زیر تومان رقمِ تایپ‌شده ریال خوانده می‌شد.
  const manualDiscountValue = canApplyManualDiscount ? (parseMoneyInput(manualDiscount) ?? 0) : 0
  // ⚠️ سبد با `cartTotalsLines` به جمع‌ها می‌رود، نه مستقیم: قلم اشانتیون با قیمت صفر و
  // تخفیف صفر وارد می‌شود، پس سهمش در subtotal و itemDiscount و total و planEligibleBase
  // صفر است و از مسیر تخفیف (و از آن‌جا پایهٔ سهم شرکت پشتیبان) هم رد نمی‌شود.
  const totals = useMemo(
    () => computeCartTotals(cartTotalsLines(items), manualDiscountValue),
    [items, manualDiscountValue],
  )
  // ۰۴ ۱۴۰۵/۰۸/۰۳ (کارت ۱۸c بند ۳-الف): فقط شمارش — هیچ عددِ مبلغی از این نمی‌آید
  const freebieCount = useMemo(() => items.filter((i) => i.isFreebie).length, [items])

  const split = useSponsorSplit({
    enabled: settings.featureSponsor,
    exhibitionId,
    sponsorCompanyId,
    nationalId,
    totals,
  })

  // عدد نهاییِ دریافتی از مشتری — یک بار این‌جا، چون هم کارت جمع فاکتور و هم نوار
  // چسبان پایین (موبایل/تبلت) همین عدد را نشان می‌دهند و نباید از هم جدا بیفتند
  const customerAmount = Math.max(0, totals.payable - split.sponsorAmount)

  // بارگذاری پیش‌فاکتورِ «ادامه» — یک بار، وقتی پاسخ رسید.
  // ⚠️ تنظیم حین رندر (الگوی رسمی React برای هم‌ترازکردن state با داده‌ای که تازه رسیده)،
  // نه useEffect — با افکت یک رندر اضافه می‌شد و eslint هم setState داخل افکت را رد می‌کند.
  const [resumeLoadedId, setResumeLoadedId] = useState<string | null>(null)
  const resumeInvoice = resumeQuery.data?.data ?? null
  if (resumeInvoice && resumeLoadedId !== resumeInvoice.id) {
    const invoice = resumeInvoice
    setResumeLoadedId(invoice.id)
    loadItems(
      invoice.items.map<CartItem>((item) => ({
        productId: item.productId,
        productName: item.productName,
        // ⚠️ فاکتور SKU و واحد را نگه نمی‌دارد (اسنپ‌شات فقط نام و قیمت دارد) — خالی
        // برمی‌گردند و کارت کالا آن‌ها را نشان نمی‌دهد.
        sku: '',
        unitPrice: item.unitPrice,
        unit: null,
        qty: item.qty,
        barcodeScanned: item.barcodeScanned,
        // درصد تخفیف از مبلغ تخفیفِ اسنپ‌شات‌شده برمی‌گردد. بدون این، سبدِ ادامه‌داده‌شده
        // تخفیف نداشت و «قابل پرداخت» روی صفحه از عددی که سرور هنگام ثبت حساب می‌کند
        // بیشتر می‌شد — یعنی اپراتور عدد اشتباه را به مشتری می‌گفت.
        discountPercent:
          item.lineTotal > 0 ? Math.round((item.discountAmount / item.lineTotal) * 100) : 0,
        // ⚠️ علامت اشانتیون هم برمی‌گردد. بدون این، قلمِ اشانتیونِ یک پیش‌فاکتور با
        // مبلغ صفر و **بی‌برچسب** در سبد می‌نشست و ثبت مجددش قیمت کامل محصول را
        // می‌گرفت (قیمت از کلاینت نمی‌آید، سرور از محصول می‌خواندش) — یعنی عددی که
        // اپراتور دید با عددی که فاکتور شد یکی نبود.
        isFreebie: item.isFreebie,
      })),
    )
    // ⚠️ همهٔ فیلدهای فرم برمی‌گردند، نه فقط اقلام (گزارش سعید ۱۴۰۵/۰۶/۱۲: کد ملی
    // برنمی‌گشت). کد ملی و شرکت پشتیبان ستون مستقل ندارند و از رابطهٔ beneficiary
    // می‌آیند؛ تخفیف دستی از خودِ فاکتور.
    setCustomerName(invoice.customerName ?? '')
    setCustomerPhone(invoice.customerPhone ?? '')
    setNationalId(invoice.beneficiary?.nationalId ?? '')
    if (invoice.beneficiary?.sponsorCompanyId) {
      setSponsorCompanyId(invoice.beneficiary.sponsorCompanyId)
    }
    // مقدارِ ذخیره‌شده ریال است؛ برگرداندنش به فیلد باید در واحدِ نمایش باشد وگرنه
    // زیر تومان با اولین ری‌رندر ده برابر خوانده می‌شود (کارت ۰۳b، `moneyInputValue`)
    setManualDiscount(invoice.discount > 0 ? moneyInputValue(invoice.discount) : '')
    setResumedInvoiceId(invoice.id)
    refocusBarcode()
  }

  // ⚠️ بیمهٔ قطعی برق: هر یک دقیقه سبد جاری روی سرور ذخیره می‌شود (بدون خوردن شمارهٔ
  // فاکتور). عمداً با interval و نه با هر تغییرِ سبد — سر صندوق شلوغ، هر اسکن یک
  // درخواست یعنی ده‌ها درخواست در دقیقه.
  const autosaveRef = useRef(autosave)
  const autosaveInputRef = useRef({
    items,
    manualDiscountValue,
    exhibitionId,
    sponsorCompanyId,
    nationalId,
    customerName,
    customerPhone,
  })
  // بدون آرایهٔ وابستگی: بعد از هر رندر آخرین مقادیر داخل ref می‌نشیند تا تایمرِ زیر —
  // که فقط یک بار ساخته می‌شود — همیشه سبدِ الان را بفرستد، نه سبدِ لحظهٔ ساخته‌شدنش.
  // (نوشتن روی ref حین رندر خطای react-hooks/refs می‌دهد، پس این‌جا داخل افکت است.)
  useEffect(() => {
    autosaveRef.current = autosave
    autosaveInputRef.current = {
      items,
      manualDiscountValue,
      exhibitionId,
      sponsorCompanyId,
      nationalId,
      customerName,
      customerPhone,
    }
  })

  useEffect(() => {
    if (!tabId) return
    const id = setInterval(() => {
      const snapshot = autosaveInputRef.current
      if (snapshot.items.length === 0) return
      autosaveRef.current.mutate({
        tabId,
        items: snapshot.items.map((i) => ({
          productId: i.productId,
          qty: i.qty,
          barcodeScanned: i.barcodeScanned,
          // ⚠️ مسیر `/api/invoices/autosave` امروز این فیلد را می‌پذیرد ولی اعمال
          // نمی‌کند (قلم را با قیمت کامل ذخیره می‌کند) — مسیر مالِ هیچ کارتی در این پک
          // نیست و دست‌نخورده می‌ماند؛ در گزارش کارت ۱۸ آمده. فرستادنش از همین حالا
          // درست است تا با وصل‌شدن `resolveFreebieLine` آن‌جا، پیش‌نویسِ ذخیرهٔ خودکار
          // بی‌هیچ تغییری در این صفحه درست شود.
          isFreebie: i.isFreebie,
        })),
        discount: snapshot.manualDiscountValue,
        exhibitionId: snapshot.exhibitionId,
        sponsorCompanyId: snapshot.sponsorCompanyId,
        nationalId: snapshot.nationalId.trim() || null,
        customerName: snapshot.customerName.trim() || null,
        customerPhone: snapshot.customerPhone.trim() || null,
      })
    }, AUTOSAVE_INTERVAL_MS)
    return () => clearInterval(id)
  }, [tabId])

  const handleScan = async (barcode: string) => {
    try {
      const res = await lookup.mutateAsync(barcode)
      addItem(res.data)
      setScanError(null)
    } catch (err) {
      setScanError(err instanceof Error ? err.message : `کالایی با بارکد «${barcode}» یافت نشد`)
    } finally {
      // چه پیدا شد چه نشد، اپراتور باید بدون کلیک اضافه بتواند کالای بعدی را بزند
      refocusBarcode()
    }
  }

  const resetSale = () => {
    clear()
    setNationalId('')
    setCustomerName('')
    setCustomerPhone('')
    setManualDiscount('')
    refocusBarcode()
  }

  const submit = async (status: Extract<InvoiceStatus, 'DRAFT' | 'CONFIRMED'>) => {
    if (items.length === 0) return
    const res = await createInvoice.mutateAsync({
      status,
      // فاز ۱۹ پ۳: `isFreebie` تنها فیلد قیمتی‌ای است که از این صفحه می‌رود — خودِ قیمت
      // هرگز؛ صفر را سرور می‌سازد (کارت ۱۷، `app/api/invoices/validation.ts`).
      items: items.map((i) => ({
        productId: i.productId,
        qty: i.qty,
        barcodeScanned: i.barcodeScanned,
        isFreebie: i.isFreebie,
      })),
      discount: manualDiscountValue,
      exhibitionId: settings.featureExhibition ? exhibitionId : null,
      sponsorCompanyId: settings.featureSponsor ? sponsorCompanyId : null,
      nationalId: settings.featureSponsor ? nationalId.trim() || null : null,
      customerName: customerName.trim() || null,
      customerPhone: customerPhone.trim() || null,
    })
    // فاکتور واقعی ثبت شد، پس نه پیش‌نویسِ ذخیرهٔ خودکار این تب لازم است و نه
    // پیش‌فاکتوری که اقلامش را «ادامه» داده بودیم — هر دو باید بروند تا در فهرست تکراری نشوند
    if (tabId) clearAutosave.mutate(tabId)
    if (resumedInvoiceId) {
      discardDraft.mutate(resumedInvoiceId)
      setResumedInvoiceId(null)
    }
    resetSale()
    // پس از ثبت فاکتور تأییدشده، دیالوگ پرداخت باز می‌شود
    if (status === 'CONFIRMED') {
      setPaymentInvoice(res.data)
    }
  }

  const busy = createInvoice.isPending
  // ۰۴ ۱۴۰۵/۰۸/۰۳ (کارت ۱۸c بند ۱): اپراتوری که یک پیش‌فاکتورِ اشانتیونیِ مدیر را «ادامه»
  // می‌دهد نباید با ۴۰۳ غافلگیر شود — دکمه از پیش غیرفعال است و پیامش واضح می‌گوید چرا.
  // قیمتِ در راه (بند ۲) هم بی‌پیام غیرفعال می‌کند: چند ثانیه‌ای و گذراست.
  const blockReason = cartSubmitBlockReason(items, isManager)
  const canSubmit = blockReason === null && !busy
  // کارت «مشتری» همیشه هست — دست‌کم شمارهٔ موبایل مشتری را می‌گیرد. بخش کد ملی/طرح
  // پشتیبانِ داخلش خودش به `featureSponsor` و وجود قرارداد فعال گیت شده است.

  // همان دو دکمه در دو جا رندر می‌شوند (هدر صفحه در دسکتاپ، نوار چسبان در موبایل/تبلت)
  const submitButtons = (
    <>
      <Button variant="outline" disabled={!canSubmit} onClick={() => submit('DRAFT')}>
        ثبت پیش‌فاکتور
      </Button>
      <Button variant="primary" disabled={!canSubmit} onClick={() => submit('CONFIRMED')}>
        <KeenIcon icon="check" className="me-2 size-4" />
        {busy ? 'در حال ثبت...' : 'ثبت فاکتور'}
      </Button>
    </>
  )

  return (
    <>
      {/* pb برای این است که نوار چسبانِ پایین (زیر lg) محتوا را نپوشاند */}
      <Container width="fluid" className="space-y-5 lg:space-y-9 pb-32 lg:pb-0">
        <div className="flex items-center flex-wrap gap-2.5 justify-between">
          <h1 className="text-xl font-bold text-foreground">فروش</h1>
          {/* در موبایل/تبلت این دو دکمه در نوار چسبان پایین‌اند، نه این‌جا */}
          <div className="hidden lg:flex items-center gap-3">{submitButtons}</div>
        </div>

        {/* ۰۴ ۱۴۰۵/۰۸/۰۳ (کارت ۱۸c بند ۱): فقط وقتی اپراتور (نه مدیر) می‌بیندش — خودِ مدیر
            راه حل دارد (برداشتن علامت اشانتیون)، اپراتور ندارد، پس باید بداند چرا دکمه
            غیرفعال است، نه فقط حدس بزند. بالای فهرست اقلام، هم در دسکتاپ هم موبایل دیده
            می‌شود (برخلاف دکمه‌های ثبت که دو جا رندر می‌شوند). */}
        {blockReason === 'FREEBIE_OPERATOR' && (
          <Alert variant="warning" appearance="light" data-testid="pos-freebie-operator-block">
            <AlertIcon><KeenIcon icon="information-2" /></AlertIcon>
            <AlertTitle>این فاکتور قلم اشانتیون دارد؛ ثبت آن فقط با مدیر است</AlertTitle>
          </Alert>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 lg:gap-9">
          {/* اقلام — ستون بزرگ‌تر، مثل Metronic order-summary
              (به درخواست سعید: از lg نه xl — تبلت هم مثل دسکتاپ دو ستونه باشد) */}
          <div className="lg:col-span-2">
            {/* یک کارت واحد مثل Metronic: فیلد بارکد/جست‌وجو عنوانِ کارت است و
                کارت‌های اقلام داخل همان کارت می‌نشینند */}
            <Card>
              <CardHeader className="px-5 py-3">
                <div className="flex items-start gap-2 w-full">
                  <div className="grow">
                    <BarcodeScannerInput
                      onScan={handleScan}
                      onSelectProduct={addNoBarcodeItem}
                      pending={lookup.isPending}
                      errorMessage={scanError}
                      refocusKey={refocusKey}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    mode="icon"
                    size="lg"
                    className="h-12 w-12"
                    aria-label="کالای جدید"
                    title="کالای جدید"
                    onClick={() => setIsCreateProductOpen(true)}
                  >
                    <KeenIcon icon="plus" className="size-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-2.5 sm:p-4">
                <CartItems
                  items={items}
                  onQtyChange={setQty}
                  onRemove={removeItem}
                  canMarkFreebie={isManager}
                  onToggleFreebie={handleToggleFreebie}
                />
              </CardContent>
            </Card>
          </div>

          {/* جمع فاکتور — نوار کناری، مثل Order.tsx در Metronic */}
          <div className="lg:col-span-1">
            <div className="space-y-5 lg:sticky lg:top-5">
              {/* در تبلت (md تا lg) این دو کارت کنار هم می‌نشینند — به درخواست سعید؛
                  در موبایل و دسکتاپ همان تک‌ستونی قبلی */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-5">
              <PosTotals
                totals={totals}
                sponsorAmount={split.sponsorAmount}
                sponsorLabel={split.selected?.sponsorCompanyName ?? null}
                customerAmount={customerAmount}
                canApplyManualDiscount={canApplyManualDiscount}
                manualDiscountInput={manualDiscount}
                onManualDiscountChange={setManualDiscount}
                freebieCount={freebieCount}
              />

              <SponsorPanel
                totals={totals}
                split={split}
                exhibitionId={exhibitionId}
                sponsorCompanyId={sponsorCompanyId}
                onSponsorCompanyChange={setSponsorCompanyId}
                nationalId={nationalId}
                onNationalIdChange={setNationalId}
                customerName={customerName}
                onCustomerNameChange={setCustomerName}
                customerPhone={customerPhone}
                onCustomerPhoneChange={setCustomerPhone}
              />
              </div>

              {/* خالی کردن سبد — زیر کارت مشتری، دور از دکمه‌های ثبت (به درخواست سعید).
                  سر صندوق نباید کنارِ «ثبت فاکتور» باشد که اشتباهی زده شود. */}
              {items.length > 0 && (
                <Button variant="outline" className="w-full" onClick={resetSale} disabled={busy}>
                  <KeenIcon icon="trash" className="me-1.5 size-3.5" />
                  خالی کردن سبد
                </Button>
              )}
            </div>
          </div>
        </div>
      </Container>

      {/* نوار چسبان پایین — فقط موبایل و تبلت (زیر lg). به درخواست سعید جای هدرِ چسبانِ
          قبلی را می‌گیرد: در تبلت (از sm) یک ردیف، در موبایل دو ردیف (دکمه‌ها می‌شکنند). */}
      <div className="lg:hidden fixed bottom-0 start-0 end-0 z-30 border-t border-border bg-background/95 backdrop-blur-sm supports-backdrop-filter:bg-background/80 px-4 py-3">
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
          <div className="flex items-center gap-5 min-w-0">
            <div className="flex flex-col">
              <span className="text-xs font-normal text-secondary-foreground">جمع فاکتور</span>
              <span className="text-sm font-medium text-mono font-mono">{fmt(totals.subtotal)}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-normal text-secondary-foreground">قابل پرداخت</span>
              <span className="text-lg font-bold text-mono font-mono tabular-nums">
                {fmt(customerAmount)}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto [&>button]:grow sm:[&>button]:grow-0">
            {submitButtons}
          </div>
        </div>
      </div>

      <PaymentDialog
        invoice={paymentInvoice}
        open={Boolean(paymentInvoice)}
        onClose={() => {
          setPaymentInvoice(null)
          refocusBarcode()
        }}
      />

      <ProductFormSheet
        mode="new"
        open={isCreateProductOpen}
        onOpenChange={(open) => {
          setIsCreateProductOpen(open)
          if (!open) refocusBarcode()
        }}
      />
    </>
  )
}

/**
 * `useSearchParams` در App Router به Suspense boundary نیاز دارد وگرنه بیلد ارور می‌دهد.
 * fallback عمداً null است: صفحهٔ فروش خودش زیر ScreenLoaderِ layout بالا می‌آید و یک
 * اسکلت دوم فقط پرش بصری اضافه می‌کرد.
 */
export default function PosPage() {
  return (
    <Suspense fallback={null}>
      <PosPageContent />
    </Suspense>
  )
}
