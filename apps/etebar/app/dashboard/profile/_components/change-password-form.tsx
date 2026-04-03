'use client'

import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { changePasswordSchema, ChangePasswordValues } from '@/lib/validations/profile'
import { PasswordStrength } from './password-strength'

export function ChangePasswordForm() {
  const [loading, setLoading] = useState(false)
  const form = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  })

  const onSubmit = async (values: ChangePasswordValues) => {
    setLoading(true)
    try {
      const res = await fetch('/api/profile/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در تغییر رمز عبور')
      toast.success('رمز عبور با موفقیت تغییر کرد')
      form.reset()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'خطا در تغییر رمز عبور')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="min-w-full">
      <CardHeader>
        <CardTitle>تغییر رمز عبور</CardTitle>
        <p className="text-sm text-muted-foreground">الگوی امنیتی متریک را با اعتبارسنجی کامل روی رمز عبور جدید اعمال کنید.</p>
      </CardHeader>
      <CardContent className="pt-5">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            <FormField
              control={form.control}
              name="currentPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>رمز عبور فعلی</FormLabel>
                  <FormControl><Input type="password" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="newPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>رمز عبور جدید</FormLabel>
                  <FormControl><Input type="password" {...field} /></FormControl>
                  <PasswordStrength password={field.value} />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>تکرار رمز عبور جدید</FormLabel>
                  <FormControl><Input type="password" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <CardFooter className="px-0 pb-0 pt-2 justify-end border-0 min-h-0">
              <Button type="submit" disabled={loading}>ذخیره رمز عبور</Button>
            </CardFooter>
          </form>
        </Form>
      </CardContent>
    </Card>
  )
}
