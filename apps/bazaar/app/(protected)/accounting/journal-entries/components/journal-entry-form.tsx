// فاز ۲۴ گام ۲ / کارت ۱۷ — فرم ثبت/ویرایش سند حسابداری: هدر + شبکهٔ ردیف‌ها + جمع
// زنده + ثبت.
//
// Source: apps/bazaar/app/(protected)/accounting/chart-of-accounts/components/account-form-sheet.tsx
// (الگوی useForm + zodResolver + Persian-message) برای فیلدهای هدر — ردیف‌ها به
// JournalLineGrid واگذار شده. چیدمان دوستونی (محتوا + نوار جمع/ثبت چسبان) از
// apps/bazaar/app/(protected)/purchases/components/purchase-form.tsx.
//
// 🔴 بند «باید» کارت ۱۷: اعتبارسنجی UI جای API را نمی‌گیرد — فقط تکرارش می‌کند. دکمهٔ
// ثبت با همان validateEntryBalance (کارت ۱۳) غیرفعال می‌شود، و اگر سرور با ۴۲۲ جواب
// داد (مثلاً کنترل ماهیت STRICT_*)، toast پیام سرور را عیناً نشان می‌دهد
// (lib/mutations.ts → apiFetch → Error.message)، نه یک «خطا»ی عمومی.
'use client'

import { useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { JalaliDatePicker } from '@atlas/persian-date'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { computeEntryTotals, validateEntryBalance } from '@/lib/accounting/journal/balance'
import type { JournalLineBalanceInput } from '@/lib/accounting/journal/types'
import { useAccountTree } from '../../chart-of-accounts/hooks/use-accounts'
import type { AccountRow } from '../../chart-of-accounts/types'
import { useFiscalYearList } from '../../fiscal-year/hooks/use-fiscal-years'
import type { JournalEntryDetail } from '../types'
import { useCreateJournalEntry, useUpdateJournalEntry } from '../lib/mutations'
import {
  defaultJournalEntryFormValues,
  journalEntryDetailToFormValues,
  journalEntryFormSchema,
  type JournalEntryFormValues,
} from '../lib/validation'
import { JournalLineGrid } from './journal-line-grid'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

export function JournalEntryForm({
  mode,
  entry,
}: {
  mode: 'new' | 'edit'
  /** الزامی وقتی mode === 'edit' — نمای کامل سند (کارت ۱۶) */
  entry?: JournalEntryDetail
}) {
  const router = useRouter()

  const { data: accountsData } = useAccountTree()
  const accounts: AccountRow[] = accountsData?.data.items ?? []
  const accountsById = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts])

  const { data: fiscalYearsData } = useFiscalYearList()
  // فقط دورهٔ باز قابل انتخاب است — سرور دورهٔ بسته را با ۴۲۲ رد می‌کند (route.ts کارت
  // ۱۵)، نشان‌ندادنش این‌جا فقط UX را زودتر درست می‌کند، نیازی به منطق تازه نیست.
  const openFiscalYears = useMemo(
    () => (fiscalYearsData?.data.items ?? []).filter((fy) => fy.status === 'OPEN'),
    [fiscalYearsData],
  )

  const createMutation = useCreateJournalEntry()
  const updateMutation = useUpdateJournalEntry(entry?.id ?? '')
  const isSaving = createMutation.isPending || updateMutation.isPending

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<JournalEntryFormValues>({
    resolver: zodResolver(journalEntryFormSchema),
    defaultValues: defaultJournalEntryFormValues,
  })

  // ویرایش: وقتی هم دادهٔ سند و هم درخت حساب (برای subsidiaryBindings) آماده شد، فرم
  // را با مقدارهای واقعی پر می‌کند.
  useEffect(() => {
    if (mode === 'edit' && entry && accounts.length > 0) {
      reset(journalEntryDetailToFormValues(entry, accountsById))
    }
  }, [mode, entry, accounts.length, accountsById, reset])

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
  const canSubmit = balanceCheck.ok && !isSaving

  const linesError = (errors.lines as { message?: string } | undefined)?.message

  async function onSubmit(values: JournalEntryFormValues) {
    // دفاع دوم — دکمه هم‌زمان غیرفعال است، ولی یک submit برنامه‌ای (Enter در فیلدی) هم
    // نباید رد شود.
    if (!validateEntryBalance(
      values.lines.map((l) => ({ debit: BigInt(l.debit || '0'), credit: BigInt(l.credit || '0') })),
    ).ok) {
      return
    }

    if (mode === 'new') {
      const res = await createMutation.mutateAsync(values)
      router.push(`/accounting/journal-entries/${res.data.id}`)
    } else if (entry) {
      await updateMutation.mutateAsync(values)
      router.push(`/accounting/journal-entries/${entry.id}`)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <div className="lg:col-span-2 space-y-5">
        <Card>
          <CardHeader>
            <CardTitle>مشخصات سند</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5">
            <div className="space-y-1.5">
              <Label htmlFor="journal-entry-fiscal-year">
                دورهٔ مالی <span className="text-destructive">*</span>
              </Label>
              <Controller
                control={control}
                name="fiscalYearId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="journal-entry-fiscal-year">
                      <SelectValue placeholder="انتخاب دورهٔ مالی" />
                    </SelectTrigger>
                    <SelectContent>
                      {openFiscalYears.map((fy) => (
                        <SelectItem key={fy.id} value={fy.id}>
                          {fy.title} ({toJalali(fy.startDate)} تا {toJalali(fy.endDate)})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError message={errors.fiscalYearId?.message} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="journal-entry-date">
                تاریخ سند <span className="text-destructive">*</span>
              </Label>
              <Controller
                control={control}
                name="entryDate"
                render={({ field }) => (
                  <JalaliDatePicker value={field.value} onChange={field.onChange} error={!!errors.entryDate} />
                )}
              />
              <FieldError message={errors.entryDate?.message} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="journal-entry-reference">شمارهٔ عطف</Label>
              <Input id="journal-entry-reference" dir="ltr" placeholder="اختیاری" {...register('referenceNumber')} />
              <FieldError message={errors.referenceNumber?.message} />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="journal-entry-description">
                شرح سند <span className="text-destructive">*</span>
              </Label>
              <Textarea id="journal-entry-description" rows={2} {...register('description')} />
              <FieldError message={errors.description?.message} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>ردیف‌های سند</CardTitle>
          </CardHeader>
          <CardContent className="pb-5">
            <JournalLineGrid control={control} accounts={accounts} linesError={linesError} />
          </CardContent>
        </Card>
      </div>

      <div className="space-y-5">
        <Card className="lg:sticky lg:top-5">
          <CardHeader>
            <CardTitle>جمع سند</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pb-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">جمع بدهکار</span>
              <span className="font-mono tabular-nums">{totals.totalDebit.toLocaleString('fa-IR')} ریال</span>
            </div>
            <div className="flex items-center justify-between text-sm border-t border-border pt-3">
              <span className="text-muted-foreground">جمع بستانکار</span>
              <span className="font-mono tabular-nums">{totals.totalCredit.toLocaleString('fa-IR')} ریال</span>
            </div>

            {!balanceCheck.ok && <p className="text-xs text-destructive">سند متوازن نیست</p>}

            <Button type="submit" variant="primary" className="w-full" disabled={!canSubmit}>
              {isSaving ? 'در حال ذخیره...' : mode === 'new' ? 'ثبت سند' : 'ذخیرهٔ تغییرات'}
            </Button>
            <p className="text-[11px] text-muted-foreground leading-5">
              تا زمانی که جمع بدهکار و بستانکار برابر نباشد، ثبت سند ممکن نیست.
            </p>
          </CardContent>
        </Card>
      </div>
    </form>
  )
}
