// Source: apps/bazaar/app/(protected)/expenses/components/expense-category-sheet.tsx (همان الگو)
// انتخاب‌گر جدول مادهٔ ۱۴۹: Popover+Command از
//   apps/bazaar/app/(protected)/accounting/journal-entries/components/journal-line-grid.tsx
// فاز ۲۱ — مدیریت گروه‌های دارایی ثابت.
'use client'

import { useMemo, useState } from 'react'
import {
  Alert,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  Badge,
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Input,
  KeenIcon,
  Label,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
  Skeleton,
  Switch,
} from '@atlas/ui'
import {
  useAssetGroups,
  useCreateAssetGroup,
  useUpdateAssetGroup,
} from '../hooks/use-asset-groups'
import { useTaxDepreciationRates } from '../hooks/use-tax-depreciation-rates'
import { DEPRECIATION_METHOD_LABEL, type DepreciationMethod, type TaxRateRow } from '../types'

// ── نوشتن «گروه N ردیف R جدول استهلاکات مادهٔ ۱۴۹ (مصوب ۱۳۹۴/۰۴/۳۱)» ────────
function buildTaxTableRef(row: TaxRateRow): string {
  return `گروه ${row.groupNo} ردیف ${row.rowNo} جدول استهلاکات مادهٔ ۱۴۹ (مصوب ۱۳۹۴/۰۴/۳۱)`
}

// ── انتخاب‌گر ردیف جدول مادهٔ ۱۴۹ ─────────────────────────────────────────────
function TaxRatePicker({
  value,
  onSelect,
  onClear,
  rates,
}: {
  value: TaxRateRow | null
  onSelect: (row: TaxRateRow) => void
  onClear: () => void
  rates: TaxRateRow[]
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')

  // گروه‌بندی بر اساس groupTitle
  const groupedFiltered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = q
      ? rates.filter(
          (r) =>
            r.assetTitle.toLowerCase().includes(q) ||
            r.groupTitle.toLowerCase().includes(q) ||
            r.rowNo.toLowerCase().includes(q),
        )
      : rates

    // گروه‌بندی
    const map = new Map<string, TaxRateRow[]>()
    for (const r of filtered) {
      const group = `${r.groupNo} — ${r.groupTitle}`
      const arr = map.get(group) ?? []
      arr.push(r)
      map.set(group, arr)
    }
    return map
  }, [rates, search])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full justify-start font-normal truncate"
        >
          {value ? (
            <span className="truncate">
              گروه {value.groupNo} ردیف {value.rowNo} — {value.assetTitle}
            </span>
          ) : (
            <span className="text-muted-foreground">انتخاب ردیف…</span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[26rem] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="جست‌وجو در عنوان دارایی یا نام گروه"
            value={search}
            onValueChange={setSearch}
          />
          <CommandList className="max-h-72">
            <CommandEmpty>ردیفی یافت نشد</CommandEmpty>
            {Array.from(groupedFiltered.entries()).map(([groupLabel, rows]) => (
              <CommandGroup key={groupLabel} heading={groupLabel}>
                {rows.map((row) => (
                  <CommandItem
                    key={row.id}
                    value={row.id}
                    onSelect={() => {
                      onSelect(row)
                      setOpen(false)
                      setSearch('')
                    }}
                  >
                    <span className="me-2 text-xs text-muted-foreground shrink-0 tabular-nums">
                      {row.rowNo}
                    </span>
                    <span className="truncate flex-1">{row.assetTitle}</span>
                    {row.method && (
                      <Badge
                        variant="secondary"
                        appearance="light"
                        size="sm"
                        className="ms-auto shrink-0"
                      >
                        {DEPRECIATION_METHOD_LABEL[row.method]}
                      </Badge>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

export function AssetGroupSheet({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>گروه‌های دارایی</SheetTitle>
        </SheetHeader>
        {open && <AssetGroupBody />}
      </SheetContent>
    </Sheet>
  )
}

function AssetGroupBody() {
  const { data, isLoading } = useAssetGroups(true)
  const groups = data?.data.items ?? []
  const createGroup = useCreateAssetGroup()
  const updateGroup = useUpdateAssetGroup()

  const { data: ratesData } = useTaxDepreciationRates()
  const rates = ratesData?.data.items ?? []

  const [name, setName] = useState('')
  const [method, setMethod] = useState<DepreciationMethod>('STRAIGHT_LINE')
  const [usefulLifeYears, setUsefulLifeYears] = useState<string>('')
  const [annualRatePercent, setAnnualRatePercent] = useState<string>('')
  const [taxTableRef, setTaxTableRef] = useState('')
  const [selectedTaxRate, setSelectedTaxRate] = useState<TaxRateRow | null>(null)

  // ردیف انتخاب‌شده از جدول — فیلدهای فرم را پر می‌کند (ق۱۱ ۳)
  function handleTaxRateSelect(row: TaxRateRow) {
    setSelectedTaxRate(row)
    setTaxTableRef(buildTaxTableRef(row))
    if (row.method) {
      setMethod(row.method)
      if (row.method === 'DECLINING_BALANCE') {
        setAnnualRatePercent(row.ratePercent !== null ? String(row.ratePercent) : '')
        setUsefulLifeYears('')
      } else {
        setUsefulLifeYears(row.usefulLifeYears !== null ? String(row.usefulLifeYears) : '')
        setAnnualRatePercent('')
      }
    } else {
      // ردیف placeholder (method=null): فقط taxTableRef پر می‌شود، سال‌ها و نرخ پاک می‌شود — کارت ۴۰
      setUsefulLifeYears('')
      setAnnualRatePercent('')
    }
  }

  function handleTaxRateClear() {
    setSelectedTaxRate(null)
    setTaxTableRef('')
  }

  const canSubmit =
    Boolean(name.trim()) &&
    !createGroup.isPending &&
    (method === 'STRAIGHT_LINE'
      ? Boolean(usefulLifeYears) && Number(usefulLifeYears) > 0
      : Boolean(annualRatePercent) && Number(annualRatePercent) > 0 && Number(annualRatePercent) <= 100)

  return (
    <SheetBody className="space-y-5">
      {/* ── فرم ساخت گروه جدید ── */}
      <div className="space-y-3 rounded-md border border-border p-4">
        <div className="space-y-1.5">
          <Label htmlFor="group-name">نام گروه جدید</Label>
          <Input
            id="group-name"
            placeholder="مثلاً «ماشین‌آلات» یا «تجهیزات اداری»"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        {/* ── انتخاب‌گر جدول مادهٔ ۱۴۹ ── */}
        <div className="space-y-1.5">
          <Label>ردیف جدول استهلاکات (مادهٔ ۱۴۹) — اختیاری</Label>
          <TaxRatePicker
            value={selectedTaxRate}
            onSelect={handleTaxRateSelect}
            onClear={handleTaxRateClear}
            rates={rates}
          />
          {selectedTaxRate && selectedTaxRate.method === null && (
            <Alert variant="warning" appearance="light">
              <AlertIcon>
                <KeenIcon icon="alert-circle" />
              </AlertIcon>
              <AlertTitle>این ردیف در جدول مادهٔ ۱۴۹ نرخ یا عمر مفید ندارد</AlertTitle>
              <AlertDescription>
                روش استهلاک و عمر مفید/نرخ را خودتان انتخاب و پر کنید؛ ارجاع ردیف ثبت شده است
              </AlertDescription>
            </Alert>
          )}
          {selectedTaxRate && selectedTaxRate.method === null && selectedTaxRate.note && (
            <p className="text-xs text-muted-foreground leading-5">{selectedTaxRate.note}</p>
          )}
          {selectedTaxRate && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-auto py-0 px-1 text-xs text-muted-foreground"
              onClick={handleTaxRateClear}
            >
              پاک‌کردن انتخاب
            </Button>
          )}
          <p className="text-xs text-muted-foreground leading-5">
            نرخ جدول سقف مجاز مالیاتی است؛ قابل تغییر است
          </p>
        </div>

        <div className="space-y-1.5">
          <Label>روش استهلاک پیش‌فرض</Label>
          <Select
            value={method}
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
                {DEPRECIATION_METHOD_LABEL.STRAIGHT_LINE} — عمر مفید ثابت
              </SelectItem>
              <SelectItem value="DECLINING_BALANCE">
                {DEPRECIATION_METHOD_LABEL.DECLINING_BALANCE} — نرخ درصدی سالانه
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {method === 'STRAIGHT_LINE' && (
          <div className="space-y-1.5">
            <Label htmlFor="group-life">عمر مفید (سال) <span className="text-destructive">*</span></Label>
            <Input
              id="group-life"
              dir="ltr"
              inputMode="numeric"
              placeholder="مثلاً ۵"
              value={usefulLifeYears}
              onChange={(e) => setUsefulLifeYears(e.target.value.replace(/[^\d]/g, ''))}
            />
            <p className="text-xs text-muted-foreground leading-5">
              استهلاک ماهانه = (بهای تمام‌شده − ارزش اسقاط) ÷ (عمر مفید × ۱۲)
            </p>
          </div>
        )}

        {method === 'DECLINING_BALANCE' && (
          <div className="space-y-1.5">
            <Label htmlFor="group-rate">نرخ استهلاک سالانه (٪) <span className="text-destructive">*</span></Label>
            <Input
              id="group-rate"
              dir="ltr"
              inputMode="numeric"
              placeholder="مثلاً ۲۵"
              value={annualRatePercent}
              onChange={(e) => setAnnualRatePercent(e.target.value.replace(/[^\d]/g, ''))}
            />
            <p className="text-xs text-muted-foreground leading-5">
              استهلاک ماهانه = ارزش دفتری × نرخ ÷ ۱۲۰۰
            </p>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="group-tax-ref">ارجاع جدول ماده ۱۴۹ (اختیاری)</Label>
          <Input
            id="group-tax-ref"
            placeholder="مثلاً «گروه ۱۲ بند ۲ جدول استهلاکات»"
            value={taxTableRef}
            onChange={(e) => setTaxTableRef(e.target.value)}
          />
        </div>

        <Button
          variant="primary"
          size="sm"
          disabled={!canSubmit}
          onClick={async () => {
            await createGroup.mutateAsync({
              name: name.trim(),
              defaultMethod: method,
              defaultUsefulLifeYears: method === 'STRAIGHT_LINE' && usefulLifeYears ? Number(usefulLifeYears) : null,
              defaultAnnualRatePercent: method === 'DECLINING_BALANCE' && annualRatePercent ? Number(annualRatePercent) : null,
              taxTableRef: taxTableRef.trim() || null,
              taxRateId: selectedTaxRate?.id ?? null,
            })
            setName('')
            setUsefulLifeYears('')
            setAnnualRatePercent('')
            setTaxTableRef('')
            setSelectedTaxRate(null)
          }}
        >
          {createGroup.isPending ? 'در حال ثبت...' : 'افزودن گروه'}
        </Button>
      </div>

      {/* ── فهرست گروه‌های موجود ── */}
      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">هنوز گروهی ساخته نشده.</p>
      ) : (
        <div className="space-y-2">
          {groups.map((group) => (
            <div
              key={group.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3"
            >
              <div className="flex flex-col gap-0.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm truncate">{group.name}</span>
                  <Badge variant="secondary" appearance="light" size="sm">
                    {DEPRECIATION_METHOD_LABEL[group.defaultMethod]}
                  </Badge>
                  {group._count.assets > 0 && (
                    <Badge variant="info" appearance="light" size="sm">
                      {group._count.assets.toLocaleString('fa-IR')} دارایی
                    </Badge>
                  )}
                </div>
                {group.taxRate && (
                  <span className="text-xs text-muted-foreground truncate">
                    گروه {group.taxRate.groupNo} ردیف {group.taxRate.rowNo} — {group.taxRate.assetTitle}
                  </span>
                )}
                {!group.taxRate && group.taxTableRef && (
                  <span className="text-xs text-muted-foreground truncate">{group.taxTableRef}</span>
                )}
              </div>
              <Switch
                checked={group.isActive}
                aria-label={`فعال بودن ${group.name}`}
                onCheckedChange={(checked) =>
                  updateGroup.mutate({ id: group.id, isActive: checked })
                }
              />
            </div>
          ))}
        </div>
      )}
    </SheetBody>
  )
}
