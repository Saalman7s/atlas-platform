'use client'

import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@atlas/ui'

export function PersonnelTools() {
  const [confirmOpen, setConfirmOpen] = useState(false)

  const normalize = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/personnel/normalize', { method: 'POST' })
      const data = await res.json()
      if (!res.ok || !data.success) throw new Error(data.error || 'خطا در اصلاح حروف')
      return data.data as { totalChecked: number; changedCount: number }
    },
    onSuccess: (data) => {
      toast.success(`${data.changedCount.toLocaleString('fa-IR')} رکورد از ${data.totalChecked.toLocaleString('fa-IR')} پرسنل اصلاح شد`)
      setConfirmOpen(false)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>اصلاح حروف عربی پرسنل</CardTitle>
          <p className="text-sm text-muted-foreground">
            حروف و ارقام عربی (مثل «ي» و «ك») در نام، نام پدر، سمت، شهر محل کار و سایر فیلدهای متنی
            همه‌ی پرسنل سازمان را به معادل فارسی («ی»، «ک») تبدیل می‌کند — این مشکل باعث می‌شود
            جستجوی فارسی این افراد را پیدا نکند. فیلدهای عددی (موبایل، کد ملی و ...) دست‌نخورده می‌مانند.
          </p>
        </CardHeader>
        <CardContent />
        <CardFooter className="justify-end">
          <Button variant="outline" onClick={() => setConfirmOpen(true)} disabled={normalize.isPending}>
            {normalize.isPending ? <KeenIcon icon="loading" className="animate-spin" /> : null}
            اصلاح حروف عربی همه‌ی پرسنل
          </Button>
        </CardFooter>
      </Card>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>اصلاح حروف عربی همه‌ی پرسنل</AlertDialogTitle>
            <AlertDialogDescription>
              این عملیات فیلدهای متنی همه‌ی پرسنل این سازمان را بررسی و در صورت وجود حروف عربی،
              اصلاح می‌کند. این تغییر روی دیتابیس اعمال می‌شود. ادامه می‌دهید؟
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction onClick={() => normalize.mutate()} disabled={normalize.isPending}>
              اصلاح کن
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
