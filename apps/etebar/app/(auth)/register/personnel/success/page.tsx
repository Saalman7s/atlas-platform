'use client'

import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'

export default function PersonnelSignupSuccess() {
  return (
    <Card className="w-full">
      <CardHeader className="text-center pb-2">
        <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-success/10 text-success">
          <KeenIcon icon="check-circle" className="text-2xl" />
        </div>
        <CardTitle className="text-xl">ثبت‌نام با موفقیت انجام شد</CardTitle>
        <p className="text-muted-foreground text-sm">اکنون می‌توانید با شماره موبایل و رمز عبور خود وارد شوید</p>
      </CardHeader>
      <CardContent>
        <Link href="/login">
          <Button variant="primary" className="w-full">ورود به سامانه</Button>
        </Link>
      </CardContent>
    </Card>
  )
}
