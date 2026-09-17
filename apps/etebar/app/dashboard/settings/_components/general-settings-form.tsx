'use client'

import { Button } from '@atlas/ui'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@atlas/ui'
import { Form, FormControl, FormField, FormItem } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Table, TableBody, TableCell, TableRow } from '@atlas/ui'
import { settingFieldName, useSettingsForm, type SettingItem } from '@/hooks/use-settings-form'

export function GeneralSettingsForm({ items }: { items: SettingItem[] }) {
  const { form, onSubmit, isPending } = useSettingsForm(items)

  return (
    <Form {...form}>
      <form onSubmit={onSubmit}>
        <Card className="min-w-full">
          <CardHeader>
            <CardTitle>تنظیمات عمومی</CardTitle>
            <p className="text-sm text-muted-foreground">مشخصات اصلی سامانه و اطلاعات پشتیبانی را مدیریت کنید.</p>
          </CardHeader>
          <CardContent className="kt-scrollable-x-auto pb-3 p-0">
            <Table className="align-middle text-sm text-muted-foreground">
              <TableBody>
                {items.map((item, index) => (
                  <TableRow key={item.key}>
                    <TableCell className="py-3 min-w-40 text-secondary-foreground font-normal">
                      {item.label}
                    </TableCell>
                    <TableCell className="py-3 min-w-72">
                      <FormField
                        control={form.control}
                        name={settingFieldName(index)}
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input {...field} className="max-w-md" />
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
            <Button type="submit" disabled={isPending}>ذخیره تغییرات</Button>
          </CardFooter>
        </Card>
      </form>
    </Form>
  )
}
