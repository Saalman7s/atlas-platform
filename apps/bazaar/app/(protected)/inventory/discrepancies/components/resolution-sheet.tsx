// Source: apps/bazaar/app/(protected)/assets/[id]/components/disposal-sheet.tsx
//   (چیدمان Sheet + «نتیجه پیش از فعال‌شدن دکمه» + انضباط تاریخ جلالی)
// Source فرم چندشاخه: apps/bazaar/app/(protected)/assets/components/asset-form-sheet.tsx
// فاز ۱۹ کارت ۱۵ — Sheet جزئیات و ثبت نتیجهٔ یک ردیف دفتر مغایرت (پ۲ — پنج نوع).
//
// 🔴 قرارداد این فایل مسیر `POST /api/inventory/discrepancies/[id]/resolve` است و
// zod همان فایل (کارت ۰۷ + ۱۱w + ۱۲ + ۱۳). هر اعتبارسنجی این‌جا **آینهٔ** آن zod است،
// نه قاعدهٔ تازه: هدف این است که کاربر «توضیح اجباری است» را به‌عنوان یک ۴۲۲ کشف
// نکند (متن کارت ۱۵ must)، نه این‌که سمت کلاینت قاعدهٔ خودش را داشته باشد. هر خطای
// دامنه‌ای که فقط سرور می‌تواند بداند (بهای نامعلوم ضایعات، فاکتور تأییدنشده، تخفیف
// بیشتر از مبلغ) همان‌جا می‌ماند و پیامش بی‌بازنویسی نشان داده می‌شود.
//
// 🔴 واحد: `correctedQty` و `inputs[].qty` هر دو مقدار **پایه**‌اند (همان ستون
// دیتابیس). فرم عدد نمایشی می‌گیرد و با `toBaseQty` تبدیل می‌کند — همان کاری که
// مسیرهای فاکتور خرید/فرمول با `convertDisplayQty` سمت سرور می‌کنند. اگر عدد دقت
// بیشتری از واحد داشته باشد `validateQtyPrecision` پیش از ثبت جلویش را می‌گیرد.
//
// 🔴 دوره (کارت ۱۳ / OQ-4 = ج): چهار پاسخ ممکن، و تفکیکشان با `periodChoice.action`
// در بدنهٔ JSON است، نه با کد HTTP (دو تا از چهار تا ۴۰۹ می‌دهند). `periodChoice`
// هیچ‌وقت بی‌کلیک صریح کاربر فرستاده نمی‌شود.
'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { JalaliDatePicker, toJalali, toJalaliDateTime } from '@atlas/persian-date'
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Button,
  Input,
  KeenIcon,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  Skeleton,
  Textarea,
} from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import { fromBaseQty, getUnit, toBaseQty, validateQtyPrecision } from '@/lib/units/catalog'
import { formatItemQty } from '@/lib/units/format-item-qty'
import {
  allowedResolutionKinds,
  discrepancyDirection,
} from '@/lib/inventory/allowed-resolution-kinds'
import {
  ResolveDiscrepancyError,
  useDiscrepancyDetail,
  useResolveDiscrepancy,
} from '../hooks/use-discrepancies'
import {
  useConfirmedPurchaseInvoices,
  useProductionOrder,
  usePurchaseInvoiceDetail,
  useRecipeDetail,
  useSupplierOptions,
} from '../hooks/use-resolution-refs'
import {
  DISCREPANCY_SOURCE_LABEL,
  DISCREPANCY_STATUS_LABEL,
  RESOLUTION_KINDS,
  RESOLUTION_KIND_HINT,
  RESOLUTION_KIND_LABEL,
  formatPeriodLabel,
  type DiscrepancyDetail,
  type DiscrepancyResolutionKind,
  type ResolutionPeriodSignal,
  type ResolveBody,
} from '../types'
import { PeriodChoiceDialog } from './period-choice-dialog'

interface Props {
  discrepancyId: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ResolutionSheet({ discrepancyId, open, onOpenChange }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>بررسی مغایرت انبار</SheetTitle>
        </SheetHeader>
        {/* بدنه فقط وقتی Sheet باز است mount می‌شود — همان الگوی disposal-sheet.tsx:
            حالت فرم با هر بار باز شدن از صفر شروع می‌شود، بی‌هیچ reset دستی. */}
        {open && discrepancyId && (
          <ResolutionSheetBody discrepancyId={discrepancyId} onDone={() => onOpenChange(false)} />
        )}
      </SheetContent>
    </Sheet>
  )
}

// ─────────────────────────────────────────────────────────────────────────────

interface RecipeInputDraft {
  productId: string
  name: string
  unit: string | null
  unitCode: string | null
  qtyDisplay: string
}

function ResolutionSheetBody({
  discrepancyId,
  onDone,
}: {
  discrepancyId: string
  onDone: () => void
}) {
  const detailQuery = useDiscrepancyDetail(discrepancyId)
  const row = detailQuery.data?.data ?? null

  if (detailQuery.isLoading) {
    return (
      <SheetBody className="space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </SheetBody>
    )
  }

  if (!row) {
    return (
      <SheetBody>
        <Alert variant="destructive" appearance="light">
          <AlertIcon>
            <KeenIcon icon="warning" />
          </AlertIcon>
          <AlertDescription>
            {detailQuery.error instanceof Error ? detailQuery.error.message : 'مغایرت یافت نشد'}
          </AlertDescription>
        </Alert>
      </SheetBody>
    )
  }

  return <ResolutionForm row={row} onDone={onDone} />
}

// ─────────────────────────────────────────────────────────────────────────────

function ResolutionForm({ row, onDone }: { row: DiscrepancyDetail; onDone: () => void }) {
  const { formatMoney: fmt, parseMoneyInput, unitLabel, rialEquivalentHint } = useMoney()
  const unitCode = row.product.unitCode ?? null
  /** مقدار مغایرت بی‌علامت — همان عددی که هر پنج نوع نتیجه با آن کار می‌کند
   *  (resolve-unrecorded-purchase.ts: «Math.abs(qty) برای هر منبع»). */
  const absQty = Math.abs(row.qty)

  const resolve = useResolveDiscrepancy()

  // ── دروازهٔ نوع/جهت (کارت 22c) ────────────────────────────────────────────
  const allowed = useMemo(
    () => allowedResolutionKinds({ source: row.source, qty: row.qty }),
    [row.source, row.qty],
  )
  /** دلیل غیرفعال‌بودن برای کشوی «نوع نتیجه» — فقط برای STOCK_COUNT؛ PRODUCTION_SHORTAGE
   *  همهٔ پنج نوع را می‌پذیرد و هیچ گزینه‌ای را غیرفعال نمی‌کند. */
  const disabledKindReason = useMemo((): string => {
    const dir = discrepancyDirection({ source: row.source, qty: row.qty })
    if (dir === 'STOCK_COUNT_SHORTAGE') return 'برای کسری شمارش کاربرد ندارد'
    if (dir === 'STOCK_COUNT_SURPLUS') return 'برای مازاد شمارش کاربرد ندارد'
    return ''
  }, [row.source, row.qty])

  const [kind, setKind] = useState<DiscrepancyResolutionKind | null>(null)
  const [note, setNote] = useState('')
  /** پیام ۴۲۲ RESOLUTION_KIND_NOT_ALLOWED از سرور — در همان جای هشدارهای دوره نمایش
   *  داده می‌شود تا کاربر بتواند نوع دیگری انتخاب کند. */
  const [kindNotAllowedError, setKindNotAllowedError] = useState<string | null>(null)

  // ── حالت فرم به‌ازای هر نوع ────────────────────────────────────────────────
  const [invoiceId, setInvoiceId] = useState('')
  const [invoiceItemId, setInvoiceItemId] = useState('')
  const [freebieSupplierId, setFreebieSupplierId] = useState('')
  const [freebieInvoiceId, setFreebieInvoiceId] = useState('')
  const [purchaseSupplierId, setPurchaseSupplierId] = useState('')
  const [amountStr, setAmountStr] = useState('')
  const [invoiceDate, setInvoiceDate] = useState('')
  /** بازنویسی‌های کلیددار — توضیح کامل پایین‌تر، بخش «پیش‌پر کردن، بدون useEffect». */
  const [qtyOverride, setQtyOverride] = useState<{ itemId: string; value: string } | null>(null)
  const [unitPriceOverride, setUnitPriceOverride] = useState<{
    itemId: string
    value: string
  } | null>(null)
  const [recipeOverride, setRecipeOverride] = useState<{
    recipeId: string
    inputs: RecipeInputDraft[]
  } | null>(null)

  // ── پاسخ‌های «دوره» (کارت ۱۳) ──────────────────────────────────────────────
  const [periodSignal, setPeriodSignal] = useState<{
    signal: ResolutionPeriodSignal
    message: string
  } | null>(null)

  // ── دادهٔ مرجع — هر کدام فقط وقتی همان نوع انتخاب شده باشد ─────────────────
  const needsSupplier = kind === 'UNRECORDED_PURCHASE' || kind === 'SUPPLIER_FREEBIE'
  const suppliersQuery = useSupplierOptions(needsSupplier)
  const suppliers = suppliersQuery.data?.data ?? []

  const freebieInvoicesQuery = useConfirmedPurchaseInvoices(
    kind === 'SUPPLIER_FREEBIE',
    freebieSupplierId || null,
  )
  const errorInvoicesQuery = useConfirmedPurchaseInvoices(kind === 'PURCHASE_INVOICE_ERROR')
  const invoiceDetailQuery = usePurchaseInvoiceDetail(
    kind === 'PURCHASE_INVOICE_ERROR' && invoiceId ? invoiceId : null,
  )
  const invoiceItems = useMemo(
    () => invoiceDetailQuery.data?.data.items ?? [],
    [invoiceDetailQuery.data],
  )
  const selectedItem = invoiceItems.find((i) => i.id === invoiceItemId) ?? null

  const orderQuery = useProductionOrder(
    kind === 'RECIPE_INACCURATE' ? row.productionOrderId : null,
  )
  const recipeId = orderQuery.data?.data.recipe?.id ?? null
  const recipeQuery = useRecipeDetail(kind === 'RECIPE_INACCURATE' ? recipeId : null)
  const recipe = recipeQuery.data?.data ?? null

  /** فهرست اقلام فاکتور، با اولویت نمایشیِ قلم‌های همین کالا — فاکتور یک هایپرمارکت
   *  می‌تواند ۴۰ قلم داشته باشد و قلمِ درست همان کالای مغایرت است. */
  const sortedInvoiceItems = useMemo(
    () =>
      [...invoiceItems].sort((a, b) => {
        const aMine = a.productId === row.product.id ? 0 : 1
        const bMine = b.productId === row.product.id ? 0 : 1
        return aMine - bMine
      }),
    [invoiceItems, row.product.id],
  )

  // ── پیش‌پر کردن، بدون useEffect ────────────────────────────────────────────
  // 🔴 فرم‌های «اصلاح» باید از وضع موجود شروع شوند (قلم فاکتور: مقدار و قیمت امروز؛
  // فرمول: ورودی‌های امروز)، وگرنه کاربر یک کادر خالی را ثبت می‌کند و بی‌صدا بقیهٔ
  // ورودی‌های فرمول را حذف می‌کند. راه بدیهی یک `useEffect` با `setState` بود، که
  // قاعدهٔ `react-hooks/set-state-in-effect` (eslint این اپ، خطا نه اخطار) ردش
  // می‌کند — و درست هم می‌کند: پیش‌پر یک *مشتق* است، نه یک همگام‌سازی.
  // پس الگوی «مقدار مشتق + بازنویسیِ کلیددار»: تا کاربر دست نزده، عدد از خودِ دادهٔ
  // سرور مشتق می‌شود؛ به محض تایپ، بازنویسی با کلیدِ همان قلم/فرمول ذخیره می‌شود و
  // عوض شدن قلم یا فرمول خودش بازنویسی را بی‌اعتبار می‌کند (بی‌هیچ reset دستی).
  const selectedItemUnitCode = selectedItem?.product?.unitCode ?? null
  const correctedQtyDisplay =
    qtyOverride && qtyOverride.itemId === invoiceItemId
      ? qtyOverride.value
      : selectedItem
        ? String(fromBaseQty(selectedItem.qty, selectedItemUnitCode))
        : ''
  const correctedUnitPriceStr =
    unitPriceOverride && unitPriceOverride.itemId === invoiceItemId
      ? unitPriceOverride.value
      : selectedItem
        ? String(selectedItem.unitPrice)
        : ''

  const derivedRecipeInputs = useMemo<RecipeInputDraft[] | null>(
    () =>
      recipe
        ? recipe.inputs.map((input) => ({
            productId: input.productId,
            name: input.product?.name ?? input.productId,
            unit: input.product?.unit ?? null,
            unitCode: input.product?.unitCode ?? null,
            qtyDisplay: String(fromBaseQty(input.qty, input.product?.unitCode ?? null)),
          }))
        : null,
    [recipe],
  )
  const recipeInputs =
    recipeOverride && recipe && recipeOverride.recipeId === recipe.id
      ? recipeOverride.inputs
      : derivedRecipeInputs

  const isResolved = row.status === 'RESOLVED'

  // ── ساخت بدنهٔ درخواست + اعتبارسنجیِ آینه‌ای ────────────────────────────────
  const built = buildResolveBody({
    kind,
    productId: row.product.id,
    invoiceId,
    invoiceItemId,
    selectedItemUnitCode,
    correctedQtyDisplay,
    correctedUnitPriceStr,
    freebieSupplierId,
    freebieInvoiceId,
    purchaseSupplierId,
    amountStr,
    invoiceDate,
    recipeId,
    recipeInputs,
  }, parseMoneyInput)

  const noteError = note.trim().length === 0 ? 'توضیح اصلاح اجباری است' : null
  const canSubmit = !isResolved && !noteError && built.ok && !resolve.isPending

  async function submit(periodChoice?: 'CURRENT_PERIOD' | 'REOPEN') {
    if (!built.ok || noteError) return
    try {
      await resolve.mutateAsync({
        id: row.id,
        note: note.trim(),
        periodChoice,
        body: built.body,
      })
      setPeriodSignal(null)
      onDone()
    } catch (err) {
      if (err instanceof ResolveDiscrepancyError && err.periodChoice) {
        setPeriodSignal({ signal: err.periodChoice, message: err.message })
        return
      }
      // 🔴 ۴۲۲ RESOLUTION_KIND_NOT_ALLOWED: علاوه بر toast هوک، در همان جای هشدارهای
      // دوره نمایش می‌دهیم تا کاربر بتواند نوع دیگری انتخاب کند (پیام سرور، بی‌بازنویسی).
      if (err instanceof ResolveDiscrepancyError && err.status === 422) {
        setKindNotAllowedError(err.message)
        return
      }
      // بقیهٔ خطاها را خودِ هوک toast کرده (پیام سرور، بی‌بازنویسی).
    }
  }

  const amountValue = parseMoneyInput(amountStr) ?? 0
  /** پیش‌نمایش عددی که resolve-unrecorded-purchase.ts خودش می‌سازد: round(amount/|qty|). */
  const previewUnitPrice = absQty > 0 ? Math.round(amountValue / absQty) : 0

  return (
    <>
      <PeriodChoiceDialog
        open={periodSignal?.signal.action === 'CHOICE_REQUIRED'}
        onOpenChange={(o) => !o && setPeriodSignal(null)}
        naturalPeriod={periodSignal?.signal.naturalPeriod ?? null}
        message={periodSignal?.message ?? ''}
        isPending={resolve.isPending}
        onChoose={(choice) => {
          setPeriodSignal(null)
          void submit(choice)
        }}
      />

      <SheetBody className="space-y-5">
        {/* ── خودِ ردیف ──────────────────────────────────────────────────── */}
        <div className="rounded-md border border-border bg-muted/30 p-3 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <Link
              href={`/inventory/${row.product.id}`}
              className="text-sm font-medium text-primary hover:underline"
            >
              {row.product.name}
            </Link>
            <Badge
              variant={row.status === 'OPEN' ? 'warning' : 'success'}
              appearance="light"
              size="sm"
            >
              {DISCREPANCY_STATUS_LABEL[row.status]}
            </Badge>
          </div>
          <DetailRow label="منبع" value={DISCREPANCY_SOURCE_LABEL[row.source]} />
          <DetailRow
            label={row.qty > 0 ? 'کسری' : 'اضافهٔ کشف‌شده'}
            value={formatItemQty(absQty, unitCode, row.product.unit)}
            mono
          />
          <DetailRow
            label="موجودی سیستمی لحظهٔ کشف"
            value={
              row.systemQtyAtDiscovery === null
                ? 'بدون کنترل موجودی'
                : formatItemQty(row.systemQtyAtDiscovery, unitCode, row.product.unit)
            }
            mono={row.systemQtyAtDiscovery !== null}
          />
          <DetailRow label="تاریخ کشف" value={toJalaliDateTime(row.createdAt)} />
          {/* متن کارت ۱۵ must: بازگشت به سند تولید، وقتی منبع همان است */}
          {row.productionOrderId && (
            <div className="pt-1">
              <Button variant="outline" size="sm" asChild>
                <Link href={`/production/${row.productionOrderId}`}>
                  <KeenIcon icon="some-files" className="size-3.5" />
                  سند تولید منبع
                </Link>
              </Button>
            </div>
          )}
        </div>

        {/* ── ردیف بسته: فقط نمایش نتیجه، بی‌فرم ───────────────────────────── */}
        {isResolved ? (
          <div className="rounded-md border border-border p-3 space-y-2.5 bg-card">
            <span className="text-xs text-muted-foreground font-medium block">نتیجهٔ بررسی</span>
            <DetailRow
              label="نوع"
              value={row.resolutionKind ? RESOLUTION_KIND_LABEL[row.resolutionKind] : '—'}
            />
            <DetailRow label="بررسی‌کننده" value={row.resolverName ?? '—'} />
            <DetailRow label="تاریخ" value={row.resolvedAt ? toJalali(row.resolvedAt) : '—'} />
            <div className="pt-2 border-t border-border">
              <span className="text-xs text-muted-foreground block mb-1">توضیح</span>
              <p className="text-sm whitespace-pre-wrap">{row.resolutionNote ?? '—'}</p>
            </div>
            {/* سه لینک ممیزی — هر کدام فقط اگر همان نوع نتیجه ساخته باشدش */}
            {(row.purchaseInvoiceId || row.expenseDocId || row.stockMoveId) && (
              <div className="pt-2 border-t border-border flex flex-wrap gap-2">
                {row.purchaseInvoiceId && (
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/purchases/${row.purchaseInvoiceId}`}>فاکتور خرید</Link>
                  </Button>
                )}
                {row.expenseDocId && (
                  <Button variant="outline" size="sm" asChild>
                    <Link href="/expenses">سند هزینه</Link>
                  </Button>
                )}
                {row.stockMoveId && (
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/inventory/${row.product.id}`}>کاردکس کالا</Link>
                  </Button>
                )}
              </div>
            )}
          </div>
        ) : (
          <>
            {/* ── انتخاب نوع نتیجه ─────────────────────────────────────────── */}
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">
                نوع نتیجه <span className="text-destructive">*</span>
              </Label>
              <Select
                value={kind ?? ''}
                onValueChange={(v) => {
                  setKind(v as DiscrepancyResolutionKind)
                  setPeriodSignal(null)
                  setKindNotAllowedError(null)
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="انتخاب کنید" />
                </SelectTrigger>
                <SelectContent>
                  {RESOLUTION_KINDS.map((k) => {
                    const isAllowed = (allowed as readonly string[]).includes(k)
                    return (
                      <SelectItem key={k} value={k} disabled={!isAllowed}>
                        {isAllowed ? (
                          RESOLUTION_KIND_LABEL[k]
                        ) : (
                          <span className="flex flex-col gap-0.5">
                            <span>{RESOLUTION_KIND_LABEL[k]}</span>
                            <span className="text-xs text-muted-foreground">
                              {disabledKindReason}
                            </span>
                          </span>
                        )}
                      </SelectItem>
                    )
                  })}
                </SelectContent>
              </Select>
              {kind && (
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {RESOLUTION_KIND_HINT[kind]}
                </p>
              )}
            </div>

            {/* ── فیلدهای نوع: ضایعات ──────────────────────────────────────── */}
            {kind === 'WASTAGE' && (
              <Alert variant="info" appearance="light">
                <AlertIcon>
                  <KeenIcon icon="information-2" />
                </AlertIcon>
                <AlertDescription>
                  مقدار و کالا از خودِ همین ردیف برداشته می‌شود و بهای واحد از میانگین
                  موزون گردش همان کالا — این نوع نتیجه فیلد دیگری نمی‌خواهد. اگر کالا
                  هیچ ورودی باقیمتی در دفتر نداشته باشد، سرور ثبت را با پیام «بهای
                  ضایعات نامعلوم» رد می‌کند.
                </AlertDescription>
              </Alert>
            )}

            {/* ── فیلدهای نوع: اشتباه فاکتور خرید (کارت ۱۲) ────────────────── */}
            {kind === 'PURCHASE_INVOICE_ERROR' && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    فاکتور خرید تأییدشده <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={invoiceId}
                    onValueChange={(v) => {
                      setInvoiceId(v)
                      setInvoiceItemId('')
                    }}
                    disabled={errorInvoicesQuery.isLoading}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="انتخاب فاکتور" />
                    </SelectTrigger>
                    <SelectContent>
                      {(errorInvoicesQuery.data?.data.items ?? []).map((inv) => (
                        <SelectItem key={inv.id} value={inv.id}>
                          {`#${inv.number} — ${inv.supplier?.name ?? '—'} — ${toJalali(inv.invoiceDate)}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {invoiceId && (
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">
                      قلم فاکتور <span className="text-destructive">*</span>
                    </Label>
                    <Select
                      value={invoiceItemId}
                      onValueChange={setInvoiceItemId}
                      disabled={invoiceDetailQuery.isLoading}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="انتخاب قلم" />
                      </SelectTrigger>
                      <SelectContent>
                        {sortedInvoiceItems.map((item) => (
                          <SelectItem key={item.id} value={item.id}>
                            {`${item.product?.name ?? item.productId} — ${formatItemQty(
                              item.qty,
                              item.product?.unitCode ?? null,
                              item.product?.unit ?? null,
                            )}${item.productId === row.product.id ? ' ★' : ''}`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      ★ قلم‌های همین کالای مغایرت. اصلاح یک قلم دیگر هم ممکن است، ولی
                      معمولاً همان کالاست که اشتباه ثبت شده.
                    </p>
                  </div>
                )}

                {selectedItem && (
                  <>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">
                        مقدار اصلاح‌شده ({getUnit(selectedItem.product?.unitCode ?? null).label}){' '}
                        <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        type="text"
                        inputMode="decimal"
                        value={correctedQtyDisplay}
                        onChange={(e) =>
                          setQtyOverride({
                            itemId: invoiceItemId,
                            value: e.target.value.replace(/[^0-9.]/g, ''),
                          })
                        }
                      />
                      <p className="text-xs text-muted-foreground">
                        مقدار فعلی این قلم:{' '}
                        {formatItemQty(
                          selectedItem.qty,
                          selectedItem.product?.unitCode ?? null,
                          selectedItem.product?.unit ?? null,
                        )}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">
                        قیمت واحد اصلاح‌شده ({unitLabel}، اختیاری)
                      </Label>
                      <Input
                        type="text"
                        inputMode="numeric"
                        value={correctedUnitPriceStr}
                        onChange={(e) =>
                          setUnitPriceOverride({
                            itemId: invoiceItemId,
                            value: e.target.value.replace(/[^0-9]/g, ''),
                          })
                        }
                      />
                      <p className="text-xs text-muted-foreground">
                        قیمت فعلی: {fmt(selectedItem.unitPrice)} — خالی بگذارید تا
                        دست‌نخورده بماند.
                      </p>
                      {/* OQ-9 = ب: معادل ریالی زیر فیلد — فقط در حالت تومان */}
                      {rialEquivalentHint(parseMoneyInput(correctedUnitPriceStr)) && (
                        <p className="text-xs text-muted-foreground">
                          {rialEquivalentHint(parseMoneyInput(correctedUnitPriceStr))}
                        </p>
                      )}
                    </div>

                    <Alert variant="warning" appearance="light">
                      <AlertIcon>
                        <KeenIcon icon="warning" />
                      </AlertIcon>
                      <AlertDescription>
                        این اصلاح مبلغ فاکتور، بهای تمام‌شدهٔ اقلامش و حرکت انبار همان قلم
                        را با هم عوض می‌کند — یعنی ماندهٔ تأمین‌کننده هم تغییر می‌کند.
                        اسنپ‌شات‌های پایین‌دست (بهای خریدِ روی فاکتورهای فروش گذشته)
                        عمداً دست‌نخورده می‌مانند.
                      </AlertDescription>
                    </Alert>
                  </>
                )}
              </div>
            )}

            {/* ── فیلدهای نوع: اشانتیون تأمین‌کننده ────────────────────────── */}
            {kind === 'SUPPLIER_FREEBIE' && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label className="text-xs text-muted-foreground">
                      تأمین‌کننده (اختیاری — فقط برای محدود کردن فهرست فاکتورها)
                    </Label>
                    {/* Radix Select مقدار «» را به‌عنوان یک آیتم نمی‌پذیرد، پس برگشت به
                        «همه تأمین‌کنندگان» یک دکمهٔ صریح لازم دارد — وگرنه انتخاب اشتباه
                        یک تأمین‌کننده، فهرست فاکتورها را بی‌راه‌برگشت خالی می‌کند. */}
                    {freebieSupplierId && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setFreebieSupplierId('')
                          setFreebieInvoiceId('')
                        }}
                      >
                        حذف فیلتر
                      </Button>
                    )}
                  </div>
                  <Select
                    value={freebieSupplierId}
                    onValueChange={(v) => {
                      setFreebieSupplierId(v)
                      setFreebieInvoiceId('')
                    }}
                    disabled={suppliersQuery.isLoading}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="همه تأمین‌کنندگان" />
                    </SelectTrigger>
                    <SelectContent>
                      {suppliers.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    فاکتور خرید تأییدشده <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={freebieInvoiceId}
                    onValueChange={setFreebieInvoiceId}
                    disabled={freebieInvoicesQuery.isLoading}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="انتخاب فاکتور" />
                    </SelectTrigger>
                    <SelectContent>
                      {(freebieInvoicesQuery.data?.data.items ?? []).map((inv) => (
                        <SelectItem key={inv.id} value={inv.id}>
                          {`#${inv.number} — ${inv.supplier?.name ?? '—'} — ${toJalali(inv.invoiceDate)}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    قلم اشانتیون با قیمت ۰ روی همین فاکتور ثبت می‌شود؛ اگر فاکتور هزینهٔ
                    حمل/گمرک داشته باشد، سهمِ این قلم از آن هزینه به نسبت مقدار (نه مبلغ)
                    سرشکن می‌شود (OQ-7 ج).
                  </p>
                </div>
              </div>
            )}

            {/* ── فیلدهای نوع: خرید ثبت‌نشده ───────────────────────────────── */}
            {kind === 'UNRECORDED_PURCHASE' && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    تأمین‌کننده <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={purchaseSupplierId}
                    onValueChange={setPurchaseSupplierId}
                    disabled={suppliersQuery.isLoading}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="انتخاب تأمین‌کننده" />
                    </SelectTrigger>
                    <SelectContent>
                      {suppliers.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    مبلغ کل فاکتور ({unitLabel}) <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    type="text"
                    inputMode="numeric"
                    value={amountStr}
                    onChange={(e) => setAmountStr(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="مبلغ واقعی پرداختی"
                  />
                  {amountValue > 0 && (
                    <p className="text-xs text-muted-foreground">
                      مقدار از همین ردیف می‌آید ({formatItemQty(absQty, unitCode, row.product.unit)})
                      ⟹ قیمت واحد محاسبه‌شده: {fmt(previewUnitPrice)}
                    </p>
                  )}
                  {/* OQ-9 = ب: معادل ریالی زیر فیلد — فقط در حالت تومان */}
                  {rialEquivalentHint(parseMoneyInput(amountStr)) && (
                    <p className="text-xs text-muted-foreground">
                      {rialEquivalentHint(parseMoneyInput(amountStr))}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    تاریخ فاکتور (اختیاری — خالی یعنی امروز)
                  </Label>
                  <JalaliDatePicker value={invoiceDate} onChange={setInvoiceDate} />
                  <p className="text-xs text-muted-foreground">
                    تاریخی داخل یک دورهٔ بسته با پیام همان دوره رد می‌شود — فاکتور
                    عقب‌افتاده را باید در دورهٔ باز ثبت کرد.
                  </p>
                </div>
              </div>
            )}

            {/* ── فیلدهای نوع: فرمول نادقیق ───────────────────────────────── */}
            {kind === 'RECIPE_INACCURATE' && (
              <RecipeFixFields
                productionOrderId={row.productionOrderId}
                isLoading={orderQuery.isLoading || recipeQuery.isLoading}
                recipeId={recipeId}
                targetProductId={row.product.id}
                inputs={recipeInputs}
                onChangeQty={(productId, value) =>
                  recipeId &&
                  setRecipeOverride({
                    recipeId,
                    inputs: (recipeInputs ?? []).map((i) =>
                      i.productId === productId ? { ...i, qtyDisplay: value } : i,
                    ),
                  })
                }
                onRemove={(productId) =>
                  recipeId &&
                  setRecipeOverride({
                    recipeId,
                    inputs: (recipeInputs ?? []).filter((i) => i.productId !== productId),
                  })
                }
              />
            )}

            {/* ── توضیح — اجباری برای هر پنج نوع ──────────────────────────── */}
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">
                توضیح اصلاح <span className="text-destructive">*</span>
              </Label>
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder="چه اتفاقی افتاده بود و چرا این نتیجه؟ — این متن روی حرکت انبار/سند مالی نتیجه هم می‌نشیند."
              />
              <p className="text-xs text-muted-foreground">
                توضیح برای هر پنج نوع نتیجه اجباری است و در دفتر ممیزی می‌ماند.
              </p>
            </div>

            {/* ── پاسخ‌های «دوره» که دیالوگ نیستند ────────────────────────── */}
            {periodSignal && periodSignal.signal.action !== 'CHOICE_REQUIRED' && (
              <Alert variant="destructive" appearance="light">
                <AlertIcon>
                  <KeenIcon icon="warning" />
                </AlertIcon>
                <AlertDescription className="space-y-2">
                  {/* پیام سرور، بی‌بازنویسی — متن کارت ۱۵: «show error as-is» */}
                  <div>{periodSignal.message}</div>
                  {periodSignal.signal.action === 'REOPEN_REQUIRED' && (
                    <div>
                      <Button variant="outline" size="sm" asChild>
                        <Link href="/periods">
                          رفتن به صفحهٔ دوره‌ها —{' '}
                          {formatPeriodLabel(periodSignal.signal.naturalPeriod)}
                        </Link>
                      </Button>
                    </div>
                  )}
                </AlertDescription>
              </Alert>
            )}

            {/* ── ۴۲۲ RESOLUTION_KIND_NOT_ALLOWED — کارت 22d ─────────────── */}
            {kindNotAllowedError && (
              <Alert variant="destructive" appearance="light">
                <AlertIcon>
                  <KeenIcon icon="warning" />
                </AlertIcon>
                {/* پیام سرور، بی‌بازنویسی — همان resolutionKindNotAllowedMessage
                    (allowed-resolution-kinds.ts). کاربر باید نوع دیگری انتخاب کند. */}
                <AlertDescription>{kindNotAllowedError}</AlertDescription>
              </Alert>
            )}

            {/* ── چرا دکمه خاموش است ──────────────────────────────────────── */}
            {kind && !built.ok && built.error && (
              <p className="text-xs text-destructive">{built.error}</p>
            )}
            {kind && built.ok && noteError && (
              <p className="text-xs text-destructive">{noteError}</p>
            )}
          </>
        )}
      </SheetBody>

      <SheetFooter>
        <Button variant="outline" onClick={onDone} disabled={resolve.isPending}>
          {isResolved ? 'بستن' : 'انصراف'}
        </Button>
        {!isResolved && (
          <Button variant="mono" disabled={!canSubmit} onClick={() => void submit()}>
            {resolve.isPending ? 'در حال ثبت...' : 'ثبت نتیجه'}
          </Button>
        )}
      </SheetFooter>
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────────

function DetailRow({
  label,
  value,
  mono = false,
}: {
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={mono ? 'font-mono font-medium' : 'font-medium'}>{value}</span>
    </div>
  )
}

/**
 * فیلدهای «فرمول نادقیق».
 *
 * 🔴 سه حالتی که کاربر نباید با ۴۲۲ کشفشان کند (هر سه را `resolveRecipeFix` هم
 * می‌گیرد، این‌جا فقط زودتر و با دلیل گفته می‌شود):
 *   ۱) ردیف از شمارش انبار آمده (بی‌سند تولید) ⟹ این نوع نتیجه معنا ندارد.
 *   ۲) سند تولید فرمولی ندارد (`ProductionOrder.recipeId` قابل null است — «تولید
 *      موردی») ⟹ همان.
 *   ۳) کالای مغایرت در ورودی‌های فرمول نیست ⟹ `RecipeFixTargetProductMissingError`.
 *      افزودن یک کالای تازه به فرمول از همین Sheet عمداً ساخته نشده: جای آن صفحهٔ
 *      «ترکیب محصولات» است و این‌جا فقط به آن لینک می‌دهیم.
 */
function RecipeFixFields({
  productionOrderId,
  isLoading,
  recipeId,
  targetProductId,
  inputs,
  onChangeQty,
  onRemove,
}: {
  productionOrderId: string | null
  isLoading: boolean
  recipeId: string | null
  targetProductId: string
  inputs: RecipeInputDraft[] | null
  onChangeQty: (productId: string, value: string) => void
  onRemove: (productId: string) => void
}) {
  if (!productionOrderId) {
    return (
      <Alert variant="warning" appearance="light">
        <AlertIcon>
          <KeenIcon icon="warning" />
        </AlertIcon>
        <AlertDescription>
          این ردیف از شمارش انبار آمده و سند تولیدی ندارد — «فرمول نادقیق» برای آن معنا
          ندارد. نوع دیگری انتخاب کنید.
        </AlertDescription>
      </Alert>
    )
  }

  if (isLoading) return <Skeleton className="h-24 w-full" />

  if (!recipeId) {
    return (
      <Alert variant="warning" appearance="light">
        <AlertIcon>
          <KeenIcon icon="warning" />
        </AlertIcon>
        <AlertDescription>
          سند تولید این کسری فرمولی ندارد («تولید موردی») — چیزی برای اصلاح وجود ندارد.
          نوع دیگری انتخاب کنید.
        </AlertDescription>
      </Alert>
    )
  }

  const hasTarget = (inputs ?? []).some((i) => i.productId === targetProductId)

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Label className="text-xs text-muted-foreground">ورودی‌های فرمول — جایگزینی کامل</Label>
        <Button variant="outline" size="sm" asChild>
          <Link href="/product-composition">صفحهٔ ترکیب کالاها</Link>
        </Button>
      </div>

      {!hasTarget && (
        <Alert variant="destructive" appearance="light">
          <AlertIcon>
            <KeenIcon icon="warning" />
          </AlertIcon>
          <AlertDescription>
            کالای این مغایرت در ورودی‌های فرمول نیست. سرور ثبتی را که این کالا را در
            فرمول نگذارد رد می‌کند — اول از صفحهٔ «ترکیب کالاها» این کالا را به فرمول
            اضافه کنید.
          </AlertDescription>
        </Alert>
      )}

      {(inputs ?? []).map((input) => (
        <div key={input.productId} className="flex items-end gap-2">
          <div className="flex-1 space-y-1">
            <span className="text-xs block truncate">
              {input.name}
              {input.productId === targetProductId && (
                <Badge variant="info" appearance="light" size="sm" className="ms-2">
                  کالای مغایرت
                </Badge>
              )}
            </span>
            <Input
              type="text"
              inputMode="decimal"
              value={input.qtyDisplay}
              onChange={(e) => onChangeQty(input.productId, e.target.value.replace(/[^0-9.]/g, ''))}
            />
          </div>
          <span className="text-xs text-muted-foreground pb-2.5 w-16 truncate">
            {getUnit(input.unitCode).label}
          </span>
          {input.productId !== targetProductId && (
            <Button
              variant="outline"
              mode="icon"
              size="sm"
              aria-label="حذف ورودی"
              title="حذف ورودی"
              onClick={() => onRemove(input.productId)}
            >
              <KeenIcon icon="trash" className="size-3.5" />
            </Button>
          )}
        </div>
      ))}

      <Alert variant="info" appearance="light">
        <AlertIcon>
          <KeenIcon icon="information-2" />
        </AlertIcon>
        <AlertDescription>
          این فهرست جایگزین کامل ورودی‌های فرمول می‌شود. اصلاح فرمول اسناد تولید
          گذشته را عوض نمی‌کند (ورودی هر سند اسنپ‌شات خودش را دارد). اگر موجودی کالا
          همین الان منفی باشد، یک اصلاح انبار آن را صفر می‌کند.
        </AlertDescription>
      </Alert>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// ساخت بدنهٔ درخواست — آینهٔ zod مسیر resolve، یک جا، تا هم «دکمه خاموش» و هم خودِ
// ثبت از یک منبع تصمیم بگیرند (وگرنه دکمه روشن می‌شود و ۴۲۲ می‌آید).
// ─────────────────────────────────────────────────────────────────────────────

type BuildResult = { ok: true; body: ResolveBody } | { ok: false; error: string | null }

function buildResolveBody(args: {
  kind: DiscrepancyResolutionKind | null
  productId: string
  invoiceId: string
  invoiceItemId: string
  selectedItemUnitCode: string | null
  correctedQtyDisplay: string
  correctedUnitPriceStr: string
  freebieSupplierId: string
  freebieInvoiceId: string
  purchaseSupplierId: string
  amountStr: string
  invoiceDate: string
  recipeId: string | null
  recipeInputs: RecipeInputDraft[] | null
},
parseMoneyInput: (raw: string) => number | null,
): BuildResult {
  const { kind } = args
  // هنوز نوعی انتخاب نشده — خطا نیست، فقط دکمه خاموش است.
  if (!kind) return { ok: false, error: null }

  switch (kind) {
    case 'WASTAGE':
      return { ok: true, body: { kind: 'WASTAGE', payload: {} } }

    case 'SUPPLIER_FREEBIE': {
      if (!args.freebieInvoiceId) return { ok: false, error: 'فاکتور خرید باید انتخاب شود' }
      return {
        ok: true,
        body: {
          kind: 'SUPPLIER_FREEBIE',
          payload: {
            purchaseInvoiceId: args.freebieInvoiceId,
            // supplierId فقط یادداشت ممیزی حرکت است، لینک رسمی نیست — نبودش خطا نیست.
            ...(args.freebieSupplierId ? { supplierId: args.freebieSupplierId } : {}),
          },
        },
      }
    }

    case 'UNRECORDED_PURCHASE': {
      if (!args.purchaseSupplierId) return { ok: false, error: 'تأمین‌کننده باید انتخاب شود' }
      const amount = parseMoneyInput(args.amountStr)
      if (!amount || amount < 1) return { ok: false, error: 'مبلغ فاکتور باید بزرگ‌تر از صفر باشد' }
      return {
        ok: true,
        body: {
          kind: 'UNRECORDED_PURCHASE',
          payload: {
            supplierId: args.purchaseSupplierId,
            amount,
            ...(args.invoiceDate ? { invoiceDate: args.invoiceDate } : {}),
          },
        },
      }
    }

    case 'PURCHASE_INVOICE_ERROR': {
      if (!args.invoiceId) return { ok: false, error: 'فاکتور خرید باید انتخاب شود' }
      if (!args.invoiceItemId) return { ok: false, error: 'قلم فاکتور باید انتخاب شود' }
      const display = Number(args.correctedQtyDisplay)
      if (!args.correctedQtyDisplay || !Number.isFinite(display) || display < 0) {
        return { ok: false, error: 'مقدار اصلاح‌شده نمی‌تواند منفی باشد' }
      }
      const precision = validateQtyPrecision(display, args.selectedItemUnitCode)
      if (precision) return { ok: false, error: precision }
      const unitPrice = parseMoneyInput(args.correctedUnitPriceStr)
      return {
        ok: true,
        body: {
          kind: 'PURCHASE_INVOICE_ERROR',
          payload: {
            purchaseInvoiceId: args.invoiceId,
            purchaseInvoiceItemId: args.invoiceItemId,
            correctedQty: toBaseQty(display, args.selectedItemUnitCode),
            // 🔴 اختیاری: فقط وقتی فرستاده می‌شود که کاربر عددی گذاشته باشد — نبودش
            // یعنی «قیمت واحد همان بماند» (resolve-invoice-error.ts:
            // `correctedUnitPrice ?? item.unitPrice`).
            ...(unitPrice !== null ? { correctedUnitPrice: unitPrice } : {}),
          },
        },
      }
    }

    case 'RECIPE_INACCURATE': {
      if (!args.recipeId) return { ok: false, error: null }
      const inputs = args.recipeInputs ?? []
      if (inputs.length === 0) return { ok: false, error: 'فرمول باید حداقل یک ورودی داشته باشد' }
      if (!inputs.some((i) => i.productId === args.productId)) {
        return { ok: false, error: 'کالای این مغایرت باید در ورودی‌های فرمول باشد' }
      }
      const built: { productId: string; qty: number }[] = []
      for (const input of inputs) {
        const display = Number(input.qtyDisplay)
        if (!input.qtyDisplay || !Number.isFinite(display) || display <= 0) {
          return { ok: false, error: `مقدار ورودی «${input.name}» باید بزرگ‌تر از صفر باشد` }
        }
        const precision = validateQtyPrecision(display, input.unitCode)
        if (precision) return { ok: false, error: `${input.name}: ${precision}` }
        const qty = toBaseQty(display, input.unitCode)
        if (qty < 1) return { ok: false, error: `مقدار ورودی «${input.name}» باید بزرگ‌تر از صفر باشد` }
        built.push({ productId: input.productId, qty })
      }
      return {
        ok: true,
        body: { kind: 'RECIPE_INACCURATE', payload: { recipeId: args.recipeId, inputs: built } },
      }
    }
  }
}
