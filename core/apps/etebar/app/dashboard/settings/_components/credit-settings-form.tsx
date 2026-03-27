'use client'

import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Form, FormControl, FormField, FormItem } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table'
import { useUpdateSettings } from '@/hooks/use-settings'

interface SettingItem {
  key: string
  value: string
  label: string
}

export function CreditSettingsForm({ items }: { items: SettingItem[] }) {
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
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <Card className="min-w-full">
          <CardHeader>
            <CardTitle>اعتبارات و اقساط</CardTitle>
            <p className="text-sm text-muted-foreground">پارامترهای مالی مربوط به اعتبارها و اقساط را مطابق سیاست سازمان تنظیم کنید.</p>
          </CardHeader>
          <CardContent className="kt-scrollable-x-auto pb-3 p-0">
            <Table className="align-middle text-sm text-muted-foreground">
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.key}>
                    <TableCell className="py-3 min-w-44 text-secondary-foreground font-normal">
                      {item.label}
                    </TableCell>
                    <TableCell className="py-3 min-w-72">
                      <FormField
                        control={form.control}
                        name={item.key}
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input {...field} type="number" className="max-w-md" />
                            </FormControl>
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
