'use client'

// گروه تنظیمات «احراز هویت» + شمارندهٔ استعلام‌های امروز/این ماه (IDENTITY_VERIFICATION.md §۷.۷)
import { useEffect, useState } from 'react'
import { Button } from '@atlas/ui'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@atlas/ui'
import { Form, FormControl, FormField, FormItem } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { Switch } from '@atlas/ui'
import { Table, TableBody, TableCell, TableRow } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { SETTINGS_SELECT_OPTIONS } from '@/lib/constants/settings'
import { settingFieldName, useSettingsForm, type SettingItem } from '@/hooks/use-settings-form'
import { useTranslation } from '@/hooks/useTranslation'

const BOOLEAN_KEYS = new Set(['roster_enforce_share_purchase'])
// تنظیم احراز ثبت‌نام از ۱۴۰۵/۰۸/۰۹ بی‌اثر است — تصمیم ۵ (PACK.md)
const DEPRECATED_KEYS = new Set(['identity_mode_registration'])

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-dashed border-input px-4 py-3 min-w-40">
      <span className="text-2xl font-semibold text-mono" dir="ltr">{value.toLocaleString('fa-IR')}</span>
      <span className="text-sm text-muted-foreground">{label}</span>
    </div>
  )
}

export function IdentitySettingsForm({ items }: { items: SettingItem[] }) {
  const { t } = useTranslation()
  const { form, onSubmit, isPending } = useSettingsForm(items)
  const [stats, setStats] = useState<{ today: number; thisMonth: number } | null>(null)

  useEffect(() => {
    fetch('/api/settings/identity-stats')
      .then((r) => r.json())
      .then((res) => { if (res.success) setStats(res.data) })
      .catch(() => {})
  }, [])


  return (
    <Form {...form}>
      <form onSubmit={onSubmit}>
        <Card className="min-w-full" data-testid="identity-settings-form">
          <CardHeader>
            <CardTitle>{t('identity.settings.title')}</CardTitle>
            <p className="text-sm text-muted-foreground">{t('identity.settings.description')}</p>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex flex-wrap gap-3" data-testid="identity-stats">
              <StatCard label={t('identity.settings.todayCount')} value={stats?.today ?? 0} />
              <StatCard label={t('identity.settings.monthCount')} value={stats?.thisMonth ?? 0} />
            </div>

            <Table className="align-middle text-sm text-muted-foreground">
              <TableBody>
                {items.map((item, index) => {
                  const isDeprecated = DEPRECATED_KEYS.has(item.key)
                  return (
                    <TableRow key={item.key}>
                      <TableCell className="py-3 min-w-72 font-normal">
                        <span className={isDeprecated ? 'text-muted-foreground' : 'text-secondary-foreground'}>
                          {item.label}
                        </span>
                        {isDeprecated && (
                          <p className="text-xs text-muted-foreground mt-1">
                            احراز هویت ثبت‌نام از ۱۴۰۵/۰۸/۰۹ همیشه الزامی است؛ این تنظیم دیگر اثری ندارد.
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="py-3 min-w-56">
                        <FormField
                          control={form.control}
                          name={settingFieldName(index)}
                          render={({ field }) =>
                            BOOLEAN_KEYS.has(item.key) ? (
                              <FormItem>
                                <FormControl>
                                  <Switch checked={field.value === 'true'} onCheckedChange={(v) => field.onChange(v ? 'true' : 'false')} />
                                </FormControl>
                              </FormItem>
                            ) : (
                              <FormItem>
                                <Select value={field.value} onValueChange={field.onChange} disabled={isDeprecated}>
                                  <FormControl>
                                    <SelectTrigger className="max-w-xs">
                                      <SelectValue />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {(SETTINGS_SELECT_OPTIONS[item.key] ?? []).map((option) => (
                                      <SelectItem key={option} value={option}>{option}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </FormItem>
                            )
                          }
                        />
                      </TableCell>
                      <TableCell className="py-3 text-end text-xs">{item.key}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardContent>
          <CardFooter className="justify-end">
            <Button type="submit" disabled={isPending}>
              {isPending ? <KeenIcon icon="loading" className="me-1.5 animate-spin" /> : null}
              ذخیره تغییرات
            </Button>
          </CardFooter>
        </Card>
      </form>
    </Form>
  )
}
