'use client'

import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { useTranslation } from '@/hooks/useTranslation'

function PersonnelSignupSuccessContent() {
  const searchParams = useSearchParams()
  const { t } = useTranslation()
  const absent = searchParams.get('absent') === '1'

  return (
    <div className="block w-full space-y-5" data-testid="signup-success">
      <div className="space-y-1.5 pb-3">
        <div className={`mx-auto mb-2 flex size-12 items-center justify-center rounded-full ${absent ? 'bg-warning/10 text-warning' : 'bg-success/10 text-success'}`}>
          <KeenIcon icon={absent ? 'information-2' : 'check-circle'} className="text-2xl" />
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-center">
          {absent ? t('identity.successAbsent.title') : 'ثبت‌نام با موفقیت انجام شد'}
        </h1>
        <p className="text-muted-foreground text-sm text-center">
          {absent ? t('identity.successAbsent.description') : 'اکنون می‌توانید با شماره موبایل خود (با رمز عبور یا کد پیامکی) وارد شوید'}
        </p>
      </div>
      <Link href="/login">
        <Button variant="primary" className="w-full">ورود به سامانه</Button>
      </Link>
    </div>
  )
}

export default function PersonnelSignupSuccess() {
  return (
    <Suspense fallback={null}>
      <PersonnelSignupSuccessContent />
    </Suspense>
  )
}
