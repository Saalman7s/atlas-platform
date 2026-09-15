'use client'

// گروه تنظیمات «احراز هویت» + شمارندهٔ استعلام‌های امروز/این ماه (IDENTITY_VERIFICATION.md §۷.۷)
import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Button } from '@atlas/ui'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@atlas/ui'
import { Form, FormControl, FormField, FormItem } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { Switch } from '@atlas/ui'
import { Table, TableBody, TableCell, TableRow } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { SETTINGS_SELECT_OPTIONS } from '@/lib/constants/settings'
import { useUpdateSystemSettings } from '@/hooks/use-system-settings'
import { useTranslation } from '@/hooks/useTranslation'

interface SettingItem {
  key: string
  value: string
  label: string
}

const BOOLEAN_KEYS = new Set(['roster_enforce_share_purchase'])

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
  const update = useUpdateSystemSettings()
  const [stats, setStats] = useState<{ today: number; thisMonth: number } | null>(null)

  useEffect(() => {
    fetch('/api/settings/identity-stats')
      .then((r) => r.json())
      .then((res) => { if (res.success) setStats(res.data) })
      .catch(() => {})
  }, [])

  const defaultValues = useMemo(
    () => items.reduce<Record<string, string>>((acc, item) => ({ ...acc, [item.key]: item.value }), {}),
    [items],
  )
  const form = useForm<Record<string, string>>({ defaultValues })

  const onSubmit = async (values: Record<string, string>) => {
    await update.mutateAsync(items.map((item) => ({ key: item.key, value: values[item.key] ?? '' })))
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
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
                {items.map((item) => (
                  <TableRow key={item.key}>
                    <TableCell className="py-3 min-w-72 text-secondary-foreground font-normal">
                      {item.label}
                    </TableCell>
                    <TableCell className="py-3 min-w-56">
                      <FormField
                        control={form.control}
                        name={item.key}
                        render={({ field }) =>
                          BOOLEAN_KEYS.has(item.key) ? (
                            <FormItem>
                              <FormControl>
                                <Switch checked={field.value === 'true'} onCheckedChange={(v) => field.onChange(v ? 'true' : 'false')} />
                              </FormControl>
                            </FormItem>
                          ) : (
                            <FormItem>
                              <Select value={field.value} onValueChange={field.onChange}>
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
                ))}
              </TableBody>
            </Table>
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
