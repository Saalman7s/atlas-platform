'use client'

import { useMemo } from 'react'
import { AppWindowMac, Bell, LoaderCircleIcon, MailWarning, Users } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { useUpdateSettings } from '@/hooks/use-settings'

interface SettingItem {
  key: string
  value: string
  label: string
}

export function NotificationSettingsForm({ items }: { items: SettingItem[] }) {
  const update = useUpdateSettings()
  const defaultValues = useMemo(
    () => items.reduce<Record<string, string>>((acc, item) => ({ ...acc, [item.key]: item.value }), {}),
    [items]
  )

  const form = useForm<Record<string, string>>({ defaultValues })

  const onSubmit = async (values: Record<string, string>) => {
    await update.mutateAsync(items.map((item) => ({ key: item.key, value: values[item.key] ?? '' })))
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <Card>
        <CardHeader>
          <CardTitle>تنظیمات اعلان‌ها</CardTitle>
          <p className="text-sm text-muted-foreground">قوانین تولید اعلان و بازه هشدارهای سامانه را مطابق ساختار متریک مدیریت کنید.</p>
        </CardHeader>
        <CardContent className="px-0 py-2.5">
          <Table>
            <TableHeader>
              <TableRow className="text-2sm">
                <TableHead className="w-[400px] text-muted-foreground ps-6">
                  <div className="inline-flex items-center gap-1.5">
                    <Bell className="text-muted-foreground size-3.5" />
                    اعلان
                  </div>
                </TableHead>
                <TableHead className="text-muted-foreground">
                  <div className="inline-flex items-center gap-1.5">
                    <Users className="text-muted-foreground size-3.5" />
                    تنظیم
                  </div>
                </TableHead>
                <TableHead className="w-36 text-center text-muted-foreground">
                  <div className="inline-flex items-center gap-1.5">
                    <MailWarning className="text-muted-foreground size-3.5" />
                    اعلان
                  </div>
                </TableHead>
                <TableHead className="w-36 text-center text-muted-foreground pe-6">
                  <div className="inline-flex items-center gap-1.5">
                    <AppWindowMac className="text-muted-foreground size-3.5" />
                    وضعیت
                  </div>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.key}>
                  <TableCell className="ps-6">
                    <div className="space-y-1">
                      <div className="text-md font-semibold">{item.label}</div>
                      <div className="text-muted-foreground font-2sm font-regular">{item.key}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm text-muted-foreground">{item.key}</div>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="text-xs text-muted-foreground">
                      {item.key.endsWith('autoGenerate') ? 'خودکار' : 'بازه زمانی'}
                    </span>
                  </TableCell>
                  <TableCell className="text-center pe-6">
                    {item.key.endsWith('autoGenerate') ? (
                      <Switch
                        checked={form.watch(item.key) === 'true'}
                        onCheckedChange={(checked) => form.setValue(item.key, checked ? 'true' : 'false')}
                        size="sm"
                      />
                    ) : (
                      <Input
                        type="number"
                        value={form.watch(item.key) ?? ''}
                        onChange={(event) => form.setValue(item.key, event.target.value)}
                        className="w-24 mx-auto text-center"
                      />
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
        <CardFooter className="justify-end">
          <Button type="submit" disabled={update.isPending}>
            {update.isPending ? <LoaderCircleIcon className="animate-spin" /> : null}
            ذخیره تغییرات
          </Button>
        </CardFooter>
      </Card>
    </form>
  )
}
