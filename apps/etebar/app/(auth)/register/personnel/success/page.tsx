'use client'

import Link from 'next/link'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'

export default function PersonnelSignupSuccess() {
  return (
    <div className="block w-full space-y-5">
      <div className="space-y-1.5 pb-3">
        <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-success/10 text-success">
          <KeenIcon icon="check-circle" className="text-2xl" />
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-center">ثبت‌نام با موفقیت انجام شد</h1>
        <p className="text-muted-foreground text-sm text-center">اکنون می‌توانید با شماره موبایل خود (با رمز عبور یا کد پیامکی) وارد شوید</p>
      </div>
      <Link href="/login">
        <Button variant="primary" className="w-full">ورود به سامانه</Button>
      </Link>
    </div>
  )
}
