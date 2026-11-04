'use client'

// Source: apps/etebar/app/dashboard/settings/_components/identity-settings-form.tsx (الگو)
// فرم مهلت ثبت‌نام/خرید سهام — گروه تنظیمات «enrollment»
import { useForm } from 'react-hook-form'
import { Button } from '@atlas/ui'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@atlas/ui'
import { Form, FormControl, FormField, FormItem, FormLabel } from '@atlas/ui'
import { Switch } from '@atlas/ui'
import { Textarea } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { JalaliDatePicker } from '@atlas/ui'
import { useUpdateSystemSettings } from '@/hooks/use-system-settings'
import type { SettingItem } from '@/hooks/use-settings-form'

interface EnrollmentFormValues {
  deadlineDate: string
  closeRegistration: boolean
  closePurchase: boolean
  closedMessage: string
}

function getVal(items: SettingItem[], key: string, fallback: string): string {
  return items.find((i) => i.key === key)?.value ?? fallback
}

export function EnrollmentDeadlineForm({ items }: { items: SettingItem[] }) {
  const update = useUpdateSystemSettings()

  const form = useForm<EnrollmentFormValues>({
    defaultValues: {
      deadlineDate: getVal(items, 'enrollment.deadlineDate', ''),
      closeRegistration: getVal(items, 'enrollment.closeRegistration', 'false') === 'true',
      closePurchase: getVal(items, 'enrollment.closePurchase', 'false') === 'true',
      closedMessage: getVal(items, 'enrollment.closedMessage', 'مهلت ثبت‌نام/خرید سهام به پایان رسیده است.'),
    },
  })

  const onSubmit = form.handleSubmit(async (values) => {
    await update.mutateAsync([
      { key: 'enrollment.deadlineDate', value: values.deadlineDate },
      { key: 'enrollment.closeRegistration', value: values.closeRegistration ? 'true' : 'false' },
      { key: 'enrollment.closePurchase', value: values.closePurchase ? 'true' : 'false' },
      { key: 'enrollment.closedMessage', value: values.closedMessage },
    ])
  })

  return (
    <Form {...form}>
      <form onSubmit={onSubmit}>
        <Card className="min-w-full" data-testid="enrollment-deadline-form">
          <CardHeader>
            <CardTitle>مهلت ثبت‌نام / خرید سهام</CardTitle>
            <p className="text-sm text-muted-foreground">
              پس از تاریخ انتخاب‌شده (تا ۲۳:۵۹:۵۹ به وقت تهران) می‌توانید ثبت‌نام و/یا خرید سهم جدید را ببندید.
              تاریخ خالی یعنی بی مهلت.
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* تاریخ پایان مهلت */}
            <FormField
              control={form.control}
              name="deadlineDate"
              render={({ field }) => (
                <FormItem className="flex flex-col gap-1.5">
                  <FormLabel>تاریخ پایان مهلت (شمسی)</FormLabel>
                  <FormControl>
                    <div className="max-w-xs">
                      <JalaliDatePicker
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="انتخاب تاریخ (اختیاری)"
                      />
                    </div>
                  </FormControl>
                  <p className="text-xs text-muted-foreground">
                    تا پایان همان روز به وقت تهران (۲۳:۵۹:۵۹) باز است.
                  </p>
                </FormItem>
              )}
            />

            {/* تیک‌های مستقل */}
            <div className="flex flex-col gap-4">
              <FormField
                control={form.control}
                name="closeRegistration"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-3">
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="toggle-close-registration"
                      />
                    </FormControl>
                    <div>
                      <FormLabel className="font-medium cursor-pointer">بستن ثبت‌نام پس از مهلت</FormLabel>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        هر دو مسیر ثبت‌نام (پرسنل شاغل و بازنشسته) بسته می‌شود.
                      </p>
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="closePurchase"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-3">
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="toggle-close-purchase"
                      />
                    </FormControl>
                    <div>
                      <FormLabel className="font-medium cursor-pointer">بستن خرید سهم پس از مهلت</FormLabel>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        فقط خرید جدید توسط عضو بسته می‌شود. پرداخت‌های در جریان و تأیید مدیر ادامه دارند.
                      </p>
                    </div>
                  </FormItem>
                )}
              />
            </div>

            {/* پیام پس از مهلت */}
            <FormField
              control={form.control}
              name="closedMessage"
              render={({ field }) => (
                <FormItem className="flex flex-col gap-1.5">
                  <FormLabel>پیام نمایش‌داده‌شده پس از مهلت</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      rows={3}
                      className="max-w-lg resize-none"
                      placeholder="مهلت ثبت‌نام/خرید سهام به پایان رسیده است."
                      dir="rtl"
                    />
                  </FormControl>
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
