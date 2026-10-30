'use client'

// Source: apps/etebar/app/dashboard/settings/_components/enrollment-deadline-form.tsx (الگو)
// فرم کلید «سامانه اعتبار» — گروه تنظیمات «creditModule» (credit-module-toggle کارت ۰۰)
import { useForm } from 'react-hook-form'
import { Button } from '@atlas/ui'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@atlas/ui'
import { Form, FormControl, FormField, FormItem, FormLabel } from '@atlas/ui'
import { Switch } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { useUpdateSystemSettings } from '@/hooks/use-system-settings'
import type { SettingItem } from '@/hooks/use-settings-form'

interface CreditModuleFormValues {
  enabled: boolean
}

function getVal(items: SettingItem[], key: string, fallback: string): string {
  return items.find((i) => i.key === key)?.value ?? fallback
}

export function CreditModuleForm({ items }: { items: SettingItem[] }) {
  const update = useUpdateSystemSettings()

  const form = useForm<CreditModuleFormValues>({
    defaultValues: {
      enabled: getVal(items, 'creditModule.enabled', 'false') === 'true',
    },
  })

  const onSubmit = form.handleSubmit(async (values) => {
    await update.mutateAsync([{ key: 'creditModule.enabled', value: values.enabled ? 'true' : 'false' }])
  })

  return (
    <Form {...form}>
      <form onSubmit={onSubmit}>
        <Card className="min-w-full" data-testid="credit-module-form">
          <CardHeader>
            <CardTitle>سامانه اعتبار</CardTitle>
            <p className="text-sm text-muted-foreground">
              خاموش ⇒ صفحه‌های اعتبار (اعتبارات، خریدهای اعتباری، معرفی‌نامه‌ها، اقساط، تسویه)
              برای همه جز مدیر ارشد حالت «به‌زودی» می‌گیرند و APIهای مربوط بسته می‌شوند.
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            <FormField
              control={form.control}
              name="enabled"
              render={({ field }) => (
                <FormItem className="flex items-center gap-3">
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      data-testid="toggle-credit-module-enabled"
                    />
                  </FormControl>
                  <FormLabel className="font-medium cursor-pointer">سامانه اعتبار فعال باشد</FormLabel>
                </FormItem>
              )}
            />
          </CardContent>
          <CardFooter className="justify-end">
            <Button type="submit" disabled={update.isPending}>
              {update.isPending ? <KeenIcon icon="loading" className="me-1.5 animate-spin" /> : null}
              ذخیره تغییرات
            </Button>
          </CardFooter>
        </Card>
      </form>
    </Form>
  )
}
