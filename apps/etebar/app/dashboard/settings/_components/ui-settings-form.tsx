'use client'

import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { Button } from '@atlas/ui'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@atlas/ui'
import { Form, FormControl, FormField, FormItem } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { Table, TableBody, TableCell, TableRow } from '@atlas/ui'
import { SETTINGS_SELECT_OPTIONS } from '@/lib/constants/settings'
import { useUpdateSystemSettings } from '@/hooks/use-system-settings'

interface SettingItem {
  key: string
  value: string
  label: string
}

export function UiSettingsForm({ items }: { items: SettingItem[] }) {
  const update = useUpdateSystemSettings()
  const defaultValues = useMemo(
    () => items.reduce<Record<string, string>>((acc, item) => ({ ...acc, [item.key]: item.value }), {}),
    [items]
  )
  const form = useForm<Record<string, string>>({ defaultValues })

  const onSubmit = async (values: Record<string, string>) => {
    await update.mutateAsync(items.map((item) => ({ key: item.key, value: values[item.key] ?? '' })))
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <Card className="min-w-full">
          <CardHeader>
            <CardTitle>تنظیمات ظاهر</CardTitle>
            <p className="text-sm text-muted-foreground">ترجیحات نمایشی و رفتار عمومی رابط کاربری را مانند تنظیمات متریک مدیریت کنید.</p>
          </CardHeader>
          <CardContent className="kt-scrollable-x-auto pb-3 p-0">
            <Table className="align-middle text-sm text-muted-foreground">
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.key}>
                    <TableCell className="py-3 min-w-40 text-secondary-foreground font-normal">
                      {item.label}
                    </TableCell>
                    <TableCell className="py-3 min-w-72">
                      <FormField
                        control={form.control}
                        name={item.key}
                        render={({ field }) => (
                          <FormItem>
                            <Select value={field.value} onValueChange={field.onChange}>
                              <FormControl>
                                <SelectTrigger className="max-w-md">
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
                        )}
                      />
                    </TableCell>
                    <TableCell className="py-3 text-end text-xs">{item.key}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
          <CardFooter className="justify-end">
            <Button type="submit" disabled={update.isPending}>ذخیره تغییرات</Button>
          </CardFooter>
        </Card>
      </form>
    </Form>
  )
}
