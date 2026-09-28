// فاز ۲۴ گام ۲ / کارت ۱۷ — شبکهٔ ردیف‌های سند: انتخاب حساب، مرکز هزینه، تفصیلی شناور
// وابسته به حساب، بدهکار/بستانکار، و جمع زندهٔ فوتر.
//
// Source (الگوها، نه کپی مستقیم — «معادل دقیقی در اپ نیست»، طبق متن کارت):
//  - جست‌وجوی حساب: chart-of-accounts/components/account-tree.tsx + lib/search.ts
//    (visibleIdsForSearch/toLatinDigits) — اینجا چون یک ردیف را انتخاب می‌کنیم نه
//    نمایش می‌دهیم، با Popover+Command پیاده شده، ولی فیلتر متن همان الگوست.
//  - تفصیلی وابسته به حساب: chart-of-accounts/components/subsidiary-bindings-field.tsx
//    (نصف مسئله را حل کرده — تعریف بُعدها روی حساب)؛ اینجا نیمهٔ دیگر: برای هر بایند
//    حساب انتخاب‌شده، یک مقدار واقعی (SubsidiaryAccount) گرفته می‌شود.
//
// 🔴 ت۱۴/ت۲۷: مرکز هزینه فیلد مستقل ردیف است (costCenterId)، هرگز عضو آرایهٔ
// subsidiaries — این دو ستون جدا در دیتابیسند و اینجا هم جدا می‌مانند.
// 🔴 ت۱۸/ت۳۲: جمع فوتر با computeEntryTotals/validateEntryBalance (کارت ۱۳، bigint)
// محاسبه می‌شود — نه Number()، نه یک `0n` جایی در این فایل.
'use client'

import { useMemo, useState } from 'react'
import { useFieldArray, useWatch, type Control } from 'react-hook-form'
import { toLatinDigits } from '@atlas/persian-text'
import {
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
  ScrollArea,
  ScrollBar,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@atlas/ui'
import { computeEntryTotals, validateEntryBalance } from '@/lib/accounting/journal/balance'
import type { JournalLineBalanceInput } from '@/lib/accounting/journal/types'
import { ACCOUNT_NATURE_LABELS } from '@/lib/accounting/nature'
import { toPersianDigits } from '../../chart-of-accounts/lib/display'
import type { AccountBindingRow, AccountRow } from '../../chart-of-accounts/types'
import { useCostCenterList } from '../../cost-centers/hooks/use-cost-centers'
import { useSubsidiaryAccountsByType } from '../lib/subsidiary-accounts'
import {
  createEmptyLine,
  type JournalEntryFormValues,
  type JournalLineAccountRef,
  type JournalLineSubsidiaryValue,
} from '../lib/validation'

const NO_COST_CENTER = '__none__'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-[11px] mt-0.5">{message}</p>
}

/** رشتهٔ رقمی ورودی کاربر را نرمال می‌کند: ارقام فارسی→لاتین، غیررقم حذف، صفرهای پیشرو حذف. */
function sanitizeAmountInput(raw: string): string {
  const digitsOnly = toLatinDigits(raw).replace(/[^\d]/g, '')
  const trimmedLeadingZeros = digitsOnly.replace(/^0+(?=\d)/, '')
  return trimmedLeadingZeros
}

// ─── انتخاب‌گر حساب (Popover + Command) ───────────────────────────────────────
function AccountPickerCell({
  value,
  onSelect,
  accounts,
  disabled,
}: {
  value: JournalLineAccountRef | null
  onSelect: (account: JournalLineAccountRef) => void
  accounts: AccountRow[]
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')

  // «مهم» شریک API (shared.ts کارت ۱۵): فقط سطح معین/تفصیلی قابل ثبت سند است — ثبت
  // روی گروه/کل همان‌جا ۴۲۲ می‌گیرد. فیلتر اینجا فقط UX را زودتر درست نشان می‌دهد.
  const postable = useMemo(
    () => accounts.filter((a) => (a.level === 'MOIN' || a.level === 'TAFSILI') && a.isActive),
    [accounts],
  )

  const filtered = useMemo(() => {
    const q = search.trim()
    if (!q) return postable
    const qLower = q.toLowerCase()
    const qLatin = toLatinDigits(q)
    return postable.filter(
      (a) => a.name.toLowerCase().includes(qLower) || a.code.toLowerCase().includes(qLatin.toLowerCase()),
    )
  }, [postable, search])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          className="w-full min-w-[11rem] justify-start font-normal"
        >
          {value ? (
            <span className="flex items-center gap-1.5 truncate">
              <span className="font-mono text-xs shrink-0" dir="ltr">
                {toPersianDigits(value.code)}
              </span>
              <span className="truncate">{value.name}</span>
            </span>
          ) : (
            <span className="text-muted-foreground">انتخاب حساب…</span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput placeholder="جست‌وجو در کد یا نام حساب" value={search} onValueChange={setSearch} />
          <CommandList className="max-h-72">
            <CommandEmpty>حسابی یافت نشد</CommandEmpty>
            <CommandGroup>
              {filtered.map((a) => (
                <CommandItem
                  key={a.id}
                  value={a.id}
                  onSelect={() => {
                    onSelect({
                      id: a.id,
                      code: a.code,
                      name: a.name,
                      nature: a.nature,
                      level: a.level,
                      subsidiaryBindings: a.subsidiaryBindings,
                    })
                    setOpen(false)
                    setSearch('')
                  }}
                >
                  <span className="font-mono text-xs me-2 shrink-0" dir="ltr">
                    {toPersianDigits(a.code)}
                  </span>
                  <span className="truncate">{a.name}</span>
                  {a.nature !== 'NONE' && (
                    <Badge variant="outline" appearance="light" size="sm" className="ms-auto shrink-0">
                      {ACCOUNT_NATURE_LABELS[a.nature]}
                    </Badge>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

// ─── مرکز هزینه (فیلد مستقل ردیف — ت۱۴، هرگز تفصیلی) ─────────────────────────
function CostCenterCell({
  value,
  onChange,
  disabled,
}: {
  value: string | null
  onChange: (value: string | null) => void
  disabled?: boolean
}) {
  const { data } = useCostCenterList()
  const items = data?.data.items ?? []

  return (
    <Select value={value ?? NO_COST_CENTER} onValueChange={(v) => onChange(v === NO_COST_CENTER ? null : v)} disabled={disabled}>
      <SelectTrigger className="h-8 text-xs w-full min-w-[8rem]">
        <SelectValue placeholder="بدون مرکز هزینه" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NO_COST_CENTER}>بدون مرکز هزینه</SelectItem>
        {items.map((c) => (
          <SelectItem key={c.id} value={c.id}>
            {'—'.repeat(c.depth)} {toPersianDigits(c.code)} {c.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

// ─── یک بُعد تفصیلی: مقدار واقعی (SubsidiaryAccount) برای یک نوع مشخص ────────
function SubsidiaryValueSelect({
  binding,
  value,
  onChange,
  disabled,
}: {
  binding: AccountBindingRow
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}) {
  const { data, isLoading } = useSubsidiaryAccountsByType(binding.subsidiaryTypeId)
  const options = data?.data.items ?? []
  const noOptions = !isLoading && options.length === 0

  return (
    <div className="space-y-0.5">
      <Label className="text-[11px] text-muted-foreground flex items-center gap-0.5">
        {binding.subsidiaryType.name}
        {binding.isRequired && <span className="text-destructive">*</span>}
      </Label>
      <Select value={value || undefined} onValueChange={onChange} disabled={disabled || isLoading || noOptions}>
        <SelectTrigger className="h-8 text-xs w-full min-w-[8rem]">
          <SelectValue placeholder={noOptions ? 'مقداری ثبت نشده' : 'انتخاب'} />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.id} value={o.id}>
              {toPersianDigits(o.code)} — {o.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function SubsidiaryFieldsCell({
  bindings,
  value,
  onChange,
  disabled,
}: {
  bindings: AccountBindingRow[]
  value: JournalLineSubsidiaryValue[]
  onChange: (next: JournalLineSubsidiaryValue[]) => void
  disabled?: boolean
}) {
  if (bindings.length === 0) {
    return <span className="text-xs text-muted-foreground">—</span>
  }

  return (
    <div className="space-y-1.5 min-w-[9rem]">
      {bindings.map((binding) => (
        <SubsidiaryValueSelect
          key={binding.subsidiaryTypeId}
          binding={binding}
          disabled={disabled}
          value={value.find((s) => s.subsidiaryTypeId === binding.subsidiaryTypeId)?.subsidiaryAccountId ?? ''}
          onChange={(subsidiaryAccountId) => {
            const rest = value.filter((s) => s.subsidiaryTypeId !== binding.subsidiaryTypeId)
            onChange(
              subsidiaryAccountId ? [...rest, { subsidiaryTypeId: binding.subsidiaryTypeId, subsidiaryAccountId }] : rest,
            )
          }}
        />
      ))}
    </div>
  )
}

function AmountInput({
  value,
  onChange,
  disabled,
}: {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}) {
  return (
    <Input
      dir="ltr"
      inputMode="numeric"
      className="h-8 text-xs font-mono text-end min-w-[7rem]"
      placeholder="۰"
      disabled={disabled}
      value={value ? toPersianDigits(value) : ''}
      onChange={(e) => onChange(sanitizeAmountInput(e.target.value))}
    />
  )
}

// ─── شبکهٔ ردیف‌ها ─────────────────────────────────────────────────────────────
export interface JournalLineGridProps {
  control: Control<JournalEntryFormValues>
  accounts: AccountRow[]
  disabled?: boolean
  linesError?: string
}

export function JournalLineGrid({ control, accounts, disabled, linesError }: JournalLineGridProps) {
  const { fields, append, remove, update } = useFieldArray({ control, name: 'lines' })
  const lines = useWatch({ control, name: 'lines' }) ?? []

  const balanceInputs: JournalLineBalanceInput[] = useMemo(
    () =>
      lines.map((line) => ({
        debit: BigInt(line.debit || '0'),
        credit: BigInt(line.credit || '0'),
      })),
    [lines],
  )
  const totals = computeEntryTotals(balanceInputs)
  const balanceCheck = validateEntryBalance(balanceInputs)

  function patchLine(index: number, patch: Partial<JournalEntryFormValues['lines'][number]>) {
    const current = lines[index]
    if (!current) return
    update(index, { ...current, ...patch })
  }

  return (
    <div className="space-y-2">
      <div className="rounded-md border border-border overflow-hidden">
        <ScrollArea>
          <Table className="min-w-[64rem]">
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">#</TableHead>
                <TableHead className="min-w-[12rem]">حساب</TableHead>
                <TableHead className="min-w-[9rem]">مرکز هزینه</TableHead>
                <TableHead className="min-w-[10rem]">تفصیلی</TableHead>
                <TableHead className="min-w-[10rem]">شرح ردیف</TableHead>
                <TableHead className="min-w-[8rem] text-end">بدهکار (ریال)</TableHead>
                <TableHead className="min-w-[8rem] text-end">بستانکار (ریال)</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {fields.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-sm text-muted-foreground py-8">
                    هنوز ردیفی اضافه نشده — از «افزودن ردیف» شروع کنید.
                  </TableCell>
                </TableRow>
              )}
              {fields.map((field, index) => {
                const line = lines[index] ?? createEmptyLine()
                return (
                  <TableRow key={field.id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">{index + 1}</TableCell>
                    <TableCell>
                      <AccountPickerCell
                        value={line.account}
                        disabled={disabled}
                        accounts={accounts}
                        onSelect={(account) => patchLine(index, { account, subsidiaries: [] })}
                      />
                    </TableCell>
                    <TableCell>
                      <CostCenterCell
                        value={line.costCenterId}
                        disabled={disabled}
                        onChange={(costCenterId) => patchLine(index, { costCenterId })}
                      />
                    </TableCell>
                    <TableCell>
                      <SubsidiaryFieldsCell
                        bindings={line.account?.subsidiaryBindings ?? []}
                        value={line.subsidiaries}
                        disabled={disabled}
                        onChange={(subsidiaries) => patchLine(index, { subsidiaries })}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        className="h-8 text-xs min-w-[9rem]"
                        placeholder="اختیاری"
                        disabled={disabled}
                        value={line.description}
                        onChange={(e) => patchLine(index, { description: e.target.value })}
                      />
                    </TableCell>
                    <TableCell>
                      <AmountInput
                        value={line.debit}
                        disabled={disabled}
                        onChange={(debit) => patchLine(index, { debit, credit: debit && debit !== '0' ? '' : line.credit })}
                      />
                    </TableCell>
                    <TableCell>
                      <AmountInput
                        value={line.credit}
                        disabled={disabled}
                        onChange={(credit) => patchLine(index, { credit, debit: credit && credit !== '0' ? '' : line.debit })}
                      />
                    </TableCell>
                    <TableCell>
                      <Button
                        type="button"
                        variant="outline"
                        mode="icon"
                        size="icon"
                        aria-label="حذف ردیف"
                        disabled={disabled}
                        onClick={() => remove(index)}
                      >
                        <KeenIcon icon="trash" className="size-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
            {fields.length > 0 && (
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={5} className="text-xs font-semibold text-foreground">
                    جمع
                  </TableCell>
                  <TableCell className="font-mono text-sm tabular-nums text-end font-semibold">
                    {totals.totalDebit.toLocaleString('fa-IR')}
                  </TableCell>
                  <TableCell className="font-mono text-sm tabular-nums text-end font-semibold">
                    {totals.totalCredit.toLocaleString('fa-IR')}
                  </TableCell>
                  <TableCell />
                </TableRow>
                {!balanceCheck.ok && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-xs text-destructive py-2">
                      سند متوازن نیست
                    </TableCell>
                  </TableRow>
                )}
              </TableFooter>
            )}
          </Table>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>

      <FieldError message={linesError} />

      <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={() => append(createEmptyLine())}>
        <KeenIcon icon="plus" className="size-3.5" />
        افزودن ردیف
      </Button>
    </div>
  )
}
