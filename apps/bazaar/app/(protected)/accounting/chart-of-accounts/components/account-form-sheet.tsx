// Source: apps/bazaar/app/(protected)/categories/components/category-form-sheet.tsx (ساختار Sheet + react-hook-form)
'use client'

import { useEffect, useMemo } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Button,
  Input,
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
import { getDescendantIds } from '@/lib/accounting/tree'
import { inferLevelFromCode, normalizeAccountCode, parentCodeOf } from '@/lib/accounting/account-code'
import { toPersianDigits } from '../lib/display'
import { levelWidthsForVariant } from '../lib/level-widths'
import {
  accountFormSchema,
  defaultAccountFormValues,
  toAccountPayload,
  type AccountFormValues,
} from '../lib/validation'
import { ACCOUNT_NATURE_LABELS } from '@/lib/accounting/nature'
import { useCreateAccount, useUpdateAccount } from '../hooks/use-accounts'
import type { AccountRow } from '../types'
import { SubsidiaryBindingsField } from './subsidiary-bindings-field'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

const LEVEL_LABEL: Record<string, string> = { GROUP: 'گروه', KOL: 'کل', MOIN: 'معین' }
const NO_PARENT_VALUE = '__none__'

export function AccountFormSheet({
  mode,
  open,
  onOpenChange,
  account,
  allAccounts,
  chartVariant,
}: {
  mode: 'new' | 'edit'
  open: boolean
  onOpenChange: (open: boolean) => void
  /** الزامی وقتی mode === 'edit' */
  account?: AccountRow | null
  /** برای پرکردن گزینه‌های «حساب والد» */
  allAccounts: AccountRow[]
  chartVariant: string | null
}) {
  const isNewMode = mode === 'new'
  const formId = `account-form-${mode}`
  const levelWidths = levelWidthsForVariant(chartVariant)
  const createMutation = useCreateAccount()
  const updateMutation = useUpdateAccount(account?.id ?? '')
  const isSaving = createMutation.isPending || updateMutation.isPending

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<AccountFormValues>({
    resolver: zodResolver(accountFormSchema),
    defaultValues: defaultAccountFormValues,
  })

  useEffect(() => {
    if (!open) return
    reset(
      isNewMode || !account
        ? defaultAccountFormValues
        : {
            code: account.code,
            name: account.name,
            nature: account.nature,
            parentId: account.parentId,
            description: account.description ?? '',
            bindings: account.subsidiaryBindings.map((b) => ({
              subsidiaryTypeId: b.subsidiaryTypeId,
              isRequired: b.isRequired,
            })),
          },
    )
  }, [open, isNewMode, account, reset])

  // در حالت ویرایش، خود حساب و همهٔ فرزندانش نباید در گزینه‌های والد باشند (جلوگیری از حلقه)
  const parentOptions = useMemo(() => {
    if (isNewMode || !account) return allAccounts.filter((a) => a.level !== 'MOIN')
    const excluded = getDescendantIds(allAccounts, account.id)
    // انتخاب والد فقط از سطح گروه/کل معنا دارد — معین والد ندارد (سطح چهارم Account این کارت نیست)
    return allAccounts.filter((a) => !excluded.has(a.id) && a.level !== 'MOIN')
  }, [isNewMode, account, allAccounts])

  const codeValue = watch('code')
  const bindingsValue = watch('bindings') ?? []

  // استنتاج زندهٔ سطح — فقط برای راهنمایی کاربر؛ اعتبارسنجی قطعی سمت سرور است (ت۱۲)
  const normalizedCode = codeValue ? normalizeAccountCode(codeValue) : ''
  const inferredLevel = normalizedCode ? inferLevelFromCode(normalizedCode, levelWidths) : null
  const expectedParentCode =
    inferredLevel && inferredLevel !== 'TAFSILI' ? parentCodeOf(normalizedCode, inferredLevel, levelWidths) : null

  async function onSubmit(values: AccountFormValues) {
    const payload = toAccountPayload(values)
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
          <SheetTitle>{isNewMode ? 'حساب جدید' : 'ویرایش حساب'}</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <form id={formId} onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor={`${formId}-code`}>
                  کد حساب <span className="text-destructive">*</span>
                </Label>
                <Input id={`${formId}-code`} dir="ltr" className="font-mono" {...register('code')} />
                <FieldError message={errors.code?.message} />
                {!errors.code && inferredLevel && inferredLevel !== 'TAFSILI' && (
                  <p className="text-xs text-muted-foreground">
                    سطح: {LEVEL_LABEL[inferredLevel] ?? inferredLevel}
                    {expectedParentCode ? ` — زیرمجموعهٔ کد ${toPersianDigits(expectedParentCode)}` : ' (بالاترین سطح)'}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`${formId}-nature`}>
                  ماهیت <span className="text-destructive">*</span>
                </Label>
                <Controller
                  control={control}
                  name="nature"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id={`${formId}-nature`}>
                        <SelectValue placeholder="انتخاب ماهیت" />
                      </SelectTrigger>
                      <SelectContent>
                        {(
                          ['NONE', 'DEBIT', 'CREDIT', 'STRICT_DEBIT', 'STRICT_CREDIT'] as const
                        ).map((n) => (
                          <SelectItem key={n} value={n}>
                            {ACCOUNT_NATURE_LABELS[n]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError message={errors.nature?.message} />
                {/* ت۱۶ — «اکیداً» یعنی مانده خلاف ماهیت ثبت سند را متوقف می‌کند */}
                <p className="text-xs text-muted-foreground">
                  ماهیت «اکیداً…» ثبت سند خلاف ماهیت را متوقف می‌کند.
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-name`}>
                نام حساب <span className="text-destructive">*</span>
              </Label>
              <Input id={`${formId}-name`} {...register('name')} />
              <FieldError message={errors.name?.message} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-parent`}>حساب والد</Label>
              <Controller
                control={control}
                name="parentId"
                render={({ field }) => (
                  <Select
                    value={field.value ?? NO_PARENT_VALUE}
                    onValueChange={(v) => field.onChange(v === NO_PARENT_VALUE ? null : v)}
                  >
                    <SelectTrigger id={`${formId}-parent`}>
                      <SelectValue placeholder="بدون والد (سطح گروه)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_PARENT_VALUE}>بدون والد (سطح گروه)</SelectItem>
                      {parentOptions.map((a) => (
                        <SelectItem key={a.id} value={a.id}>
                          {toPersianDigits(a.code)} — {a.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError message={errors.parentId?.message} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-description`}>توضیحات</Label>
              <Input id={`${formId}-description`} {...register('description')} />
              <FieldError message={errors.description?.message} />
            </div>

            {inferredLevel === 'MOIN' && (
              <Controller
                control={control}
                name="bindings"
                render={({ field }) => (
                  <SubsidiaryBindingsField value={field.value ?? []} onChange={field.onChange} />
                )}
              />
            )}
            {inferredLevel !== 'MOIN' && bindingsValue.length > 0 && (
              // اگر کاربر کد را از معین به سطح دیگری عوض کرد، بندهای انتخاب‌شده دیگر معنا
              // ندارند — سرور هم برای سطح غیرمعین آن‌ها را نادیده می‌گیرد، ولی این هشدار
              // زودتر (قبل از ارسال) نشانش می‌دهد.
              <p className="text-xs text-warning">
                ابعاد تفصیلی انتخاب‌شده فقط برای سطح معین ذخیره می‌شوند و با این کد نادیده گرفته خواهند شد.
              </p>
            )}
          </form>
        </SheetBody>
        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
            انصراف
          </Button>
          <Button form={formId} type="submit" variant="primary" disabled={isSaving}>
            {isSaving ? 'در حال ذخیره...' : isNewMode ? 'ثبت حساب' : 'ذخیره'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
