'use client'

// Source: apps/etebar/app/dashboard/settings/_components/enrollment-deadline-form.tsx (الگو)
// فرم تنظیمات ثبت‌نام — گروه «registration»
// Switch برای allowOffRoster + Select برای offRosterApproval (disabled وقتی allowOffRoster خاموش است)
import { useForm } from 'react-hook-form'
import { Button } from '@atlas/ui'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@atlas/ui'
import { Form, FormControl, FormField, FormItem, FormLabel } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { Switch } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { useUpdateSystemSettings } from '@/hooks/use-system-settings'
import type { SettingItem } from '@/hooks/use-settings-form'

interface RegistrationFormValues {
  allowOffRoster: boolean
  offRosterApproval: string
}

function getVal(items: SettingItem[], key: string, fallback: string): string {
  return items.find((i) => i.key === key)?.value ?? fallback
}

export function RegistrationSettingsForm({ items }: { items: SettingItem[] }) {
  const update = useUpdateSystemSettings()

  const form = useForm<RegistrationFormValues>({
    defaultValues: {
      allowOffRoster: getVal(items, 'registration.allowOffRoster', 'false') === 'true',
      offRosterApproval: getVal(items, 'registration.offRosterApproval', 'ADMIN'),
    },
  })

  const allowOffRoster = form.watch('allowOffRoster')

  const onSubmit = form.handleSubmit(async (values) => {
    await update.mutateAsync([
      { key: 'registration.allowOffRoster', value: values.allowOffRoster ? 'true' : 'false' },
      { key: 'registration.offRosterApproval', value: values.offRosterApproval },
    ])
  })

  return (
    <Form {...form}>
      <form onSubmit={onSubmit}>
        <Card className="min-w-full" data-testid="registration-settings-form">
          <CardHeader>
            <CardTitle>تنظیمات ثبت‌نام</CardTitle>
            <p className="text-sm text-muted-foreground">
              رفتار سامانه هنگام ثبت‌نام افرادی که در فهرست پرسنل نیستند را تنظیم کنید.
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* ثبت‌نام خارج از فهرست */}
            <FormField
              control={form.control}
              name="allowOffRoster"
              render={({ field }) => (
                <FormItem className="flex items-center gap-3">
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      data-testid="toggle-allow-off-roster"
                    />
                  </FormControl>
                  <div>
                    <FormLabel className="font-medium cursor-pointer">
                      ثبت‌نام افراد خارج از فهرست پرسنل
                    </FormLabel>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      وقتی خاموش است، افرادی که کد ملیشان در فهرست پرسنل نیست نمی‌توانند ثبت‌نام کنند.
                    </p>
                  </div>
                </FormItem>
              )}
            />

            {/* نحوهٔ تأیید */}
            <FormField
              control={form.control}
              name="offRosterApproval"
              render={({ field }) => (
                <FormItem className="flex flex-col gap-1.5">
                  <FormLabel className={allowOffRoster ? '' : 'text-muted-foreground'}>
                    نحوهٔ تأیید ثبت‌نام خارج از فهرست
                  </FormLabel>
                  <FormControl>
                    <div className="max-w-xs">
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={!allowOffRoster}
                      >
                        <SelectTrigger data-testid="select-off-roster-approval">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="NONE">NONE</SelectItem>
                          <SelectItem value="ADMIN">ADMIN</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </FormControl>
                  <div className="space-y-1 text-xs text-muted-foreground">
                    <p>
                      <span className="font-medium text-secondary-foreground">NONE</span>
                      {' — '}
                      رکورد ساخته و ثبت‌نام کامل می‌شود
                    </p>
                    <p>
                      <span className="font-medium text-secondary-foreground">ADMIN</span>
                      {' — '}
                      ثبت‌نام ثبت می‌شود ولی تا تأیید مدیر امکان ورود نیست
                    </p>
                  </div>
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
