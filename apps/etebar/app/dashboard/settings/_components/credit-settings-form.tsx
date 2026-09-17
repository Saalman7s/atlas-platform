'use client'

import { Button } from '@atlas/ui'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@atlas/ui'
import { Form, FormControl, FormField, FormItem } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Table, TableBody, TableCell, TableRow } from '@atlas/ui'
import { settingFieldName, useSettingsForm, type SettingItem } from '@/hooks/use-settings-form'

interface CreditSettingsFormProps {
  items: SettingItem[]
  title?: string
  description?: string
}

export function CreditSettingsForm({
  items,
  title = 'اعتبارات و اقساط',
  description = 'پارامترهای مالی مربوط به اعتبارها و اقساط را مطابق سیاست سازمان تنظیم کنید.',
}: CreditSettingsFormProps) {
  const { form, onSubmit, isPending } = useSettingsForm(items)

  return (
    <Form {...form}>
      <form onSubmit={onSubmit}>
        <Card className="min-w-full">
          <CardHeader>
            <CardTitle>{title}</CardTitle>
            <p className="text-sm text-muted-foreground">{description}</p>
          </CardHeader>
          <CardContent className="kt-scrollable-x-auto pb-3 p-0">
            <Table className="align-middle text-sm text-muted-foreground">
              <TableBody>
                {items.map((item, index) => (
                  <TableRow key={item.key}>
                    <TableCell className="py-3 min-w-44 text-secondary-foreground font-normal">
                      {item.label}
                    </TableCell>
                    <TableCell className="py-3 min-w-72">
                      <FormField
                        control={form.control}
                        name={settingFieldName(index)}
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
            <Button type="submit" disabled={isPending}>ذخیره تغییرات</Button>
          </CardFooter>
        </Card>
      </form>
    </Form>
  )
}
