// Source: apps/bazaar/app/(protected)/expenses/components/expense-form-sheet.tsx (همان الگو)
// فاز ۲۱ — فرم ثبت و ویرایش دارایی ثابت.
//
// 🔴 تلهٔ تاریخ (AGENTS.md): تاریخ اکتساب هرگز از تابع ISO گذر نمی‌کند — JalaliDatePicker
// مستقیماً YYYY-MM-DD می‌دهد و همان به سرور می‌رود. (پیش از ۰۳:۳۰ تهران یک روز اشتباه می‌شود.)
'use client'

import { useMemo, useState } from 'react'
import { JalaliDatePicker, getJalaliMonth, getJalaliYear } from '@atlas/persian-date'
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
} from '@atlas/ui'
import { unpostableMonths } from '@/lib/assets/unpostable-months'
import { useMoney } from '@/hooks/use-money'
import { usePeriodList } from '@/app/(protected)/periods/hooks/use-periods'
import { useSuppliers } from '../../purchases/hooks/use-purchases'
import { useCreateAsset, useUpdateAsset } from '../hooks/use-assets'
import { useAssetGroups } from '../hooks/use-asset-groups'
import { DEPRECIATION_METHOD_LABEL, type AssetRow, type DepreciationMethod } from '../types'

// عیناً همین آرایه در in-service-sheet.tsx — روی purpose صریح است
const JALALI_MONTH_NAMES = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
] as const

const NO_VALUE = '__none__'

/**
 * تاریخ امروز به‌وقت تهران (UTC+3:30).
 * همیشه دقیقاً ۲۱۰ دقیقه به Date.now() اضافه می‌شود — مستقل از منطقهٔ زمانی مرورگر —
 * و سپس UTC getter ها خوانده می‌شوند. وابستگی به getTimezoneOffset() اشتباه بود.
 */
function todayTehranIso(): string {
  const t = new Date(Date.now() + 210 * 60 * 1000)
  const y = t.getUTCFullYear()
  const m = String(t.getUTCMonth() + 1).padStart(2, '0')
  const d = String(t.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

// ── کامپوننت اصلی ──────────────────────────────────────────────────────────

export function AssetFormSheet({
  open,
  onOpenChange,
  asset,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** اگر پر شود فرم در حالت ویرایش باز می‌شود */
  asset?: AssetRow | null
}) {
  const isEdit = Boolean(asset)
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{isEdit ? 'ویرایش دارایی' : 'ثبت دارایی ثابت'}</SheetTitle>
        </SheetHeader>
        {open && (
          <AssetForm
            key={asset?.id ?? 'new'}
            asset={asset ?? null}
            onDone={() => onOpenChange(false)}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}

function AssetForm({
  asset,
  onDone,
}: {
  asset: AssetRow | null
  onDone: () => void
}) {
  const isEdit = Boolean(asset)
  const hasEntries = (asset?._count?.depreciationEntries ?? 0) > 0
  const lockedReason = hasEntries
    ? 'پس از اجرای استهلاک، این مقدار قابل تغییر نیست'
    : undefined

  // ── بارگذاری داده‌های کمکی ────────────────────────────────────────────────
  const groupsQuery = useAssetGroups()
  const groups = groupsQuery.data?.data.items.filter((g) => g.isActive) ?? []
  const suppliersQuery = useSuppliers()
  const suppliers = suppliersQuery.data?.data ?? []

  const createAsset = useCreateAsset()
  const updateAsset = useUpdateAsset()
  const isPending = createAsset.isPending || updateAsset.isPending
  const { formatMoney: fmt, parseMoneyInput, rialEquivalentHint } = useMoney()

  // دوره‌های بستهٔ مالی — برای هشدار OQ-2=ب در بخش prior
  const periodsQuery = usePeriodList()
  const closedQuarters = useMemo(() => {
    const items = periodsQuery.data?.data.items ?? []
    return items
      .filter((p) => p.status === 'CLOSED')
      .map((p) => ({ jalaliYear: p.jalaliYear, quarter: p.quarter }))
  }, [periodsQuery.data])

  // ── وضعیت فرم ─────────────────────────────────────────────────────────────
  const [name, setName] = useState(asset?.name ?? '')
  const [code, setCode] = useState(asset?.code ?? '')
  const [assetGroupId, setAssetGroupId] = useState(asset?.assetGroup?.id ?? NO_VALUE)
  const [supplierId, setSupplierId] = useState(asset?.supplier?.id ?? NO_VALUE)
  const [acquiredAt, setAcquiredAt] = useState(
    asset ? asset.acquiredAt.slice(0, 10) : todayTehranIso(),
  )
  const [cost, setCost] = useState(asset?.cost ?? 0)
  const [salvageValue, setSalvageValue] = useState(asset?.salvageValue ?? 0)
  const [method, setMethod] = useState<DepreciationMethod>(asset?.method ?? 'STRAIGHT_LINE')
  const [usefulLifeYears, setUsefulLifeYears] = useState<string>(
    asset?.usefulLifeYears ? String(asset.usefulLifeYears) : '',
  )
  const [annualRatePercent, setAnnualRatePercent] = useState<string>(
    asset?.annualRatePercent ? String(asset.annualRatePercent) : '',
  )
  const [priorAccumulatedDepreciation, setPriorAccumulatedDepreciation] = useState(
    asset?.priorAccumulatedDepreciation ?? 0,
  )
  const [showLegacySection, setShowLegacySection] = useState(
    Boolean(asset?.priorAccumulatedDepreciation),
  )
  // کارت ۴۱ — OQ-1=ج: تاریخ آمادهٔ بهره‌برداری هنگام ثبت فقط وقتی prior > 0 نمایش داده می‌شود.
  // 🔴 هرگز toISOString() روی این مقدار (AGENTS.md، باگ فاز ۲۴) — مستقیم YYYY-MM-DD.
  const [inServiceDate, setInServiceDate] = useState<string>('')

  // استخراج ماه جلالی از تاریخ انتخاب‌شده — بدون toISOString
  const derivedInService = useMemo(() => {
    if (!inServiceDate) return null
    try {
      // JalaliDatePicker یک رشتهٔ YYYY-MM-DD برمی‌گرداند.
      // با T12:00:00 می‌خوانیم تا UTC offset تاریخ را عوض نکند.
      const d = new Date(`${inServiceDate}T12:00:00`)
      const jalaliYear = getJalaliYear(d)
      const jalaliMonth = getJalaliMonth(d)
      return { jalaliYear, jalaliMonth }
    } catch {
      return null
    }
  }, [inServiceDate])

  // ماه‌های غیرقابل‌اجرا (OQ-2=ب) — فقط وقتی prior > 0 و تاریخ انتخاب شده
  const blockedInServiceMonths = useMemo(() => {
    if (!derivedInService || priorAccumulatedDepreciation <= 0) return []
    return unpostableMonths(derivedInService, closedQuarters)
  }, [derivedInService, closedQuarters, priorAccumulatedDepreciation])

  // ── اعتبارسنجی ────────────────────────────────────────────────────────────
  const isMethodValid =
    method === 'STRAIGHT_LINE'
      ? Boolean(usefulLifeYears) && Number(usefulLifeYears) > 0
      : Boolean(annualRatePercent) && Number(annualRatePercent) > 0 && Number(annualRatePercent) <= 100

  // وقتی prior > 0، تاریخ آمادهٔ بهره‌برداری اجباری است (OQ-1=ج)
  const isInServiceDateValid = priorAccumulatedDepreciation > 0 ? Boolean(derivedInService) : true

  const canSubmit =
    Boolean(name.trim()) &&
    cost > 0 &&
    salvageValue <= cost &&
    Boolean(acquiredAt) &&
    (hasEntries || isMethodValid) &&
    isInServiceDateValid &&
    !isPending

  // ── ثبت ───────────────────────────────────────────────────────────────────
  async function handleSubmit() {
    if (!canSubmit) return

    if (isEdit && asset) {
      await updateAsset.mutateAsync({
        id: asset.id,
        name: name.trim(),
        code: code.trim() || null,
        assetGroupId: assetGroupId === NO_VALUE ? null : assetGroupId,
        supplierId: supplierId === NO_VALUE ? null : supplierId,
        // فیلدهای قفل‌شده فقط وقتی hasEntries=false ارسال می‌شوند
        ...(!hasEntries && {
          cost,
          salvageValue,
          method,
          usefulLifeYears: method === 'STRAIGHT_LINE' ? Number(usefulLifeYears) || null : null,
          annualRatePercent:
            method === 'DECLINING_BALANCE' ? Number(annualRatePercent) || null : null,
          priorAccumulatedDepreciation,
        }),
      })
    } else {
      await createAsset.mutateAsync({
        name: name.trim(),
        code: code.trim() || null,
        assetGroupId: assetGroupId === NO_VALUE ? null : assetGroupId,
        supplierId: supplierId === NO_VALUE ? null : supplierId,
        acquiredAt,
        cost,
        salvageValue,
        method,
        usefulLifeYears: method === 'STRAIGHT_LINE' ? Number(usefulLifeYears) || null : null,
        annualRatePercent:
          method === 'DECLINING_BALANCE' ? Number(annualRatePercent) || null : null,
        priorAccumulatedDepreciation,
        // کارت ۴۱ — OQ-1=ج: وقتی prior > 0، هر دو فیلد با هم ارسال می‌شوند.
        // وقتی prior = 0، هیچ‌کدام ارسال نمی‌شود (NULL = «نه مشمول» تا مدیر تاریخ بدهد).
        ...(priorAccumulatedDepreciation > 0 && derivedInService
          ? {
              depreciationStartJalaliYear: derivedInService.jalaliYear,
              depreciationStartJalaliMonth: derivedInService.jalaliMonth,
            }
          : {}),
      })
    }
    onDone()
  }

  return (
    <>
      <SheetBody className="space-y-4">
        {/* ── هشدارهای ضروری ── */}
        <div className="rounded-md border border-warning/40 bg-warning/5 px-3 py-2 space-y-1">
          <p className="text-xs text-warning-foreground leading-5">
            <span className="font-semibold">توجه:</span> ظرف‌های دبه، گالن و کارتن دارایی ثابت
            نیستند — اینها مواد مصرفی بسته‌بندی هستند.
          </p>
          <p className="text-xs text-warning-foreground leading-5">
            اگر هزینهٔ خرید این دارایی قبلاً به‌عنوان سند هزینه ثبت شده، ابتدا آن سند هزینه را
            حذف کنید — وگرنه بهای دارایی دو بار در گزارش‌ها می‌آید.
          </p>
        </div>

        {/* ── نام و کد ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="asset-name">
              نام دارایی <span className="text-destructive">*</span>
            </Label>
            <Input
              id="asset-name"
              placeholder="مثلاً «یخچال ویترینی ۴ در»"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="asset-code">کد دارایی (اختیاری)</Label>
            <Input
              id="asset-code"
              dir="ltr"
              placeholder="A-001"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>گروه دارایی</Label>
            <Select value={assetGroupId} onValueChange={setAssetGroupId}>
              <SelectTrigger>
                <SelectValue placeholder="بدون گروه" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_VALUE}>— بدون گروه —</SelectItem>
                {groups.map((g) => (
                  <SelectItem key={g.id} value={g.id}>
                    {g.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* ── تأمین‌کننده و تاریخ اکتساب ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>تأمین‌کننده</Label>
            <Select value={supplierId} onValueChange={setSupplierId}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_VALUE}>—</SelectItem>
                {suppliers.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>
              تاریخ اکتساب <span className="text-destructive">*</span>
            </Label>
            {isEdit ? (
              // تاریخ اکتساب در ویرایش قفل است — از نوع دارایی جدا کردنش مشکل حسابداری ایجاد می‌کند
              <div className="flex items-center gap-2">
                <Badge variant="secondary" appearance="light">
                  {acquiredAt}
                </Badge>
                <span className="text-xs text-muted-foreground">قابل تغییر نیست</span>
              </div>
            ) : (
              <JalaliDatePicker value={acquiredAt} onChange={setAcquiredAt} />
            )}
          </div>
        </div>

        {/* ── بها ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="asset-cost">
              بهای تمام‌شده <span className="text-destructive">*</span>
              {lockedReason && (
                <span className="text-xs text-muted-foreground me-1">— {lockedReason}</span>
              )}
            </Label>
            <Input
              id="asset-cost"
              dir="ltr"
              inputMode="numeric"
              disabled={hasEntries}
              value={cost.toLocaleString('en-US')}
              onChange={(e) => setCost(parseMoneyInput(e.target.value) ?? 0)}
            />
            {rialEquivalentHint(cost || null) && (
              <p className="text-xs text-muted-foreground leading-5">{rialEquivalentHint(cost || null)}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="asset-salvage">
              ارزش اسقاط
              {lockedReason && (
                <span className="text-xs text-muted-foreground me-1"> — {lockedReason}</span>
              )}
            </Label>
            <Input
              id="asset-salvage"
              dir="ltr"
              inputMode="numeric"
              disabled={hasEntries}
              value={salvageValue.toLocaleString('en-US')}
              onChange={(e) => setSalvageValue(parseMoneyInput(e.target.value) ?? 0)}
            />
            {rialEquivalentHint(salvageValue || null) && (
              <p className="text-xs text-muted-foreground leading-5">{rialEquivalentHint(salvageValue || null)}</p>
            )}
            <p className="text-xs text-muted-foreground leading-5">
              مبلغی که پس از پایان عمر مفید از فروش دارایی انتظار دارید. پیش‌فرض صفر.
            </p>
          </div>
        </div>

        {/* ── روش استهلاک ── */}
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>
              روش استهلاک{' '}
              {!hasEntries && <span className="text-destructive">*</span>}
              {lockedReason && (
                <span className="text-xs text-muted-foreground me-1"> — {lockedReason}</span>
              )}
            </Label>
            <Select
              value={method}
              disabled={hasEntries}
              onValueChange={(v) => {
                setMethod(v as DepreciationMethod)
                setUsefulLifeYears('')
                setAnnualRatePercent('')
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="STRAIGHT_LINE">
                  {DEPRECIATION_METHOD_LABEL.STRAIGHT_LINE} — عمر مفید ثابت (سال)
                </SelectItem>
                <SelectItem value="DECLINING_BALANCE">
                  {DEPRECIATION_METHOD_LABEL.DECLINING_BALANCE} — نرخ درصدی سالانه
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {method === 'STRAIGHT_LINE' && (
            <div className="space-y-1.5">
              <Label htmlFor="asset-life">
                عمر مفید (سال) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="asset-life"
                dir="ltr"
                inputMode="numeric"
                placeholder="مثلاً ۵"
                disabled={hasEntries}
                value={usefulLifeYears}
                onChange={(e) => setUsefulLifeYears(e.target.value.replace(/[^\d]/g, ''))}
              />
              {cost > 0 && salvageValue >= 0 && Number(usefulLifeYears) > 0 && (
                <p className="text-xs text-muted-foreground leading-5">
                  استهلاک ماهانه ≈{' '}
                  {fmt(
                    Math.round((cost - salvageValue) / (Number(usefulLifeYears) * 12)),
                  )}
                </p>
              )}
            </div>
          )}

          {method === 'DECLINING_BALANCE' && (
            <div className="space-y-1.5">
              <Label htmlFor="asset-rate">
                نرخ استهلاک سالانه (٪) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="asset-rate"
                dir="ltr"
                inputMode="numeric"
                placeholder="مثلاً ۲۵"
                disabled={hasEntries}
                value={annualRatePercent}
                onChange={(e) => setAnnualRatePercent(e.target.value.replace(/[^\d]/g, ''))}
              />
              {cost > 0 && Number(annualRatePercent) > 0 && (
                <p className="text-xs text-muted-foreground leading-5">
                  استهلاک ماهانهٔ اول ≈{' '}
                  {fmt(
                    Math.round(((cost - salvageValue) * Number(annualRatePercent)) / 1200),
                  )}
                  {' '}(نزولی — هر ماه کمتر می‌شود)
                </p>
              )}
            </div>
          )}
        </div>

        {/* ── بخش دارایی قدیمی (تاشو) ── */}
        <div className="rounded-md border border-border">
          <button
            type="button"
            className="flex w-full items-center justify-between gap-2 px-4 py-3 text-sm font-medium text-foreground hover:bg-muted/50 rounded-md"
            onClick={() => setShowLegacySection((v) => !v)}
            aria-expanded={showLegacySection}
          >
            <span>ثبت دارایی قدیمی (اختیاری)</span>
            <span className="text-muted-foreground text-xs">
              {showLegacySection ? '▲ بستن' : '▼ باز کردن'}
            </span>
          </button>
          {showLegacySection && (
            <div className="px-4 pb-4 space-y-3 border-t border-border pt-3">
              <p className="text-xs text-muted-foreground leading-5">
                اگر این دارایی قبل از شروع استفاده از سیستم خریداری شده، استهلاک انباشتهٔ قبلی
                آن را وارد کنید. این مقدار هزینهٔ هیچ دوره‌ای نمی‌شود — فقط ارزش دفتری آغازین
                را تنظیم می‌کند.
              </p>
              <div className="space-y-1.5">
                <Label htmlFor="asset-prior-dep">
                  استهلاک انباشتهٔ پیش از ورود به سیستم
                  {lockedReason && (
                    <span className="text-xs text-muted-foreground me-1"> — {lockedReason}</span>
                  )}
                </Label>
                <Input
                  id="asset-prior-dep"
                  dir="ltr"
                  inputMode="numeric"
                  disabled={hasEntries}
                  value={priorAccumulatedDepreciation.toLocaleString('en-US')}
                  onChange={(e) => {
                    const v = parseMoneyInput(e.target.value) ?? 0
                    setPriorAccumulatedDepreciation(v)
                    // وقتی prior به صفر برمی‌گردد، تاریخ را پاک می‌کنیم
                    if (v === 0) setInServiceDate('')
                  }}
                />
                {rialEquivalentHint(priorAccumulatedDepreciation || null) && (
                  <p className="text-xs text-muted-foreground leading-5">{rialEquivalentHint(priorAccumulatedDepreciation || null)}</p>
                )}
              </div>

              {/* کارت ۴۱ — OQ-1=ج: تاریخ آمادهٔ بهره‌برداری فقط وقتی prior > 0 نمایش داده می‌شود */}
              {!isEdit && priorAccumulatedDepreciation > 0 && (
                <div className="space-y-1.5">
                  <Label htmlFor="asset-in-service-date">
                    تاریخ آمادهٔ بهره‌برداری <span className="text-destructive">*</span>
                  </Label>
                  <JalaliDatePicker value={inServiceDate} onChange={setInServiceDate} />
                  {derivedInService && (
                    <p className="text-xs text-muted-foreground leading-5">
                      استهلاک از{' '}
                      <span className="font-medium">
                        {JALALI_MONTH_NAMES[derivedInService.jalaliMonth - 1]}{' '}
                        {derivedInService.jalaliYear.toLocaleString('fa-IR')}
                      </span>{' '}
                      آغاز می‌شود — این ماه کامل حساب می‌شود.
                    </p>
                  )}
                  {blockedInServiceMonths.length > 0 && (
                    <Alert variant="warning" appearance="light">
                      <AlertIcon>
                        <KeenIcon icon="information-2" />
                      </AlertIcon>
                      <AlertDescription className="space-y-1">
                        <div className="font-medium">ماه‌های غیرقابل‌اجرا</div>
                        <div className="text-xs">
                          این ماه‌ها داخل دورهٔ بستهٔ مالی‌اند و استهلاکشان هرگز ثبت نمی‌شود:{' '}
                          {blockedInServiceMonths
                            .map(
                              (m) =>
                                `${JALALI_MONTH_NAMES[m.jalaliMonth - 1]} ${m.jalaliYear.toLocaleString('fa-IR')}`,
                            )
                            .join('، ')}
                        </div>
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              )}

              {/* دارایی با prior = 0: تاریخ آمادهٔ بهره‌برداری از صفحهٔ دارایی توسط مدیر */}
              {(!isEdit || priorAccumulatedDepreciation === 0) && priorAccumulatedDepreciation === 0 && (
                <p className="text-xs text-muted-foreground leading-5">
                  استهلاک تا زمانی که مدیر تاریخ آمادهٔ بهره‌برداری را ثبت نکند محاسبه نمی‌شود — از صفحهٔ دارایی.
                </p>
              )}
            </div>
          )}
        </div>
      </SheetBody>

      <SheetFooter>
        <Button variant="outline" onClick={onDone} disabled={isPending}>
          انصراف
        </Button>
        <Button variant="primary" disabled={!canSubmit} onClick={handleSubmit}>
          {isPending ? 'در حال ثبت...' : isEdit ? 'ذخیرهٔ تغییرات' : 'ثبت دارایی'}
        </Button>
      </SheetFooter>
    </>
  )
}
