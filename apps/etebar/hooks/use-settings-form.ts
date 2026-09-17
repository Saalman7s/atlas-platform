'use client'

import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useUpdateSystemSettings } from '@/hooks/use-system-settings'

export interface SettingItem {
  key: string
  value: string
  label: string
}

interface SettingsFormValues {
  items: { key: string; value: string }[]
}

/**
 * فرم مشترک تب‌های تنظیمات.
 *
 * فیلدها با ایندکس آرایه نام‌گذاری می‌شوند، نه با کلید تنظیم: react-hook-form نقطهٔ داخل نام را
 * مسیر تودرتو می‌فهمد، پس `name="shares.maxQuantity"` مقدار را در `{ shares: { maxQuantity } }`
 * می‌نویسد در حالی که ارسال آن را تخت (`values['shares.maxQuantity']`) می‌خواند — نتیجه‌اش این بود
 * که هر کلید نقطه‌دار (system.*، credit.*، notification.*، ui.*، shares.*) مقدار قدیمی خود را
 * دوباره ذخیره می‌کرد و کاربر پیام موفقیت می‌دید.
 */
export function useSettingsForm(items: SettingItem[]) {
  const update = useUpdateSystemSettings()
  const defaultValues = useMemo<SettingsFormValues>(
    () => ({ items: items.map(({ key, value }) => ({ key, value })) }),
    [items],
  )
  const form = useForm<SettingsFormValues>({ defaultValues })

  const onSubmit = form.handleSubmit(async (values) => {
    await update.mutateAsync(values.items)
  })

  return { form, onSubmit, isPending: update.isPending }
}

export function settingFieldName(index: number) {
  return `items.${index}.value` as const
}
