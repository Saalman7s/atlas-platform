'use client'

// بنر «مشکلات احراز هویت/پروفایل» — برای هر سهامدار (Share.quantity>0) یا هر خریدار، حتی بدون
// نیاز فعلی به خرید (SHAREHOLDER_REGISTER.md §۵.۲). در داشبورد شخصی، my-shares و complete-profile.
import { useState } from 'react'
import Link from 'next/link'
import { Alert, AlertDescription, AlertIcon } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { MobileChangeDialog } from '@/app/dashboard/my-shares/complete-profile/_components/mobile-change-dialog'
import { useTranslation } from '@/hooks/useTranslation'

export interface IdentityProblem {
  code: string
  message: string
  action: string
}

/** مشکلاتی که اصلاحشان در صفحهٔ تکمیل اطلاعات انجام می‌شود (my-shares-v2 §۱.۶) */
export const FIX_IN_PROFILE_CODES = ['PROFILE_FIELDS_MISSING', 'NATIONAL_CODE_INVALID', 'IDENTITY_NOT_VERIFIED', 'IDENTITY_NOT_MATCHED']

export function IdentityProblemsBanner({ problems }: { problems: IdentityProblem[] | undefined }) {
  const { t } = useTranslation()
  const [showMobileChange, setShowMobileChange] = useState(false)

  if (!problems || problems.length === 0) return null

  return (
    <div className="flex flex-col gap-2.5" data-testid="identity-problems-banner">
      {problems.map((p) => (
        <Alert key={p.code} variant="warning" data-testid={`identity-problem-${p.code}`}>
          <AlertIcon>
            <KeenIcon icon="information-2" className="text-base" />
          </AlertIcon>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2.5 w-full">
            <span>{p.message}</span>
            {p.code === 'MOBILE_NOT_OWNED' ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowMobileChange(true)}
                data-testid="identity-problem-fix-mobile"
              >
                {t('shares.banner.fixMobileButton')}
              </Button>
            ) : FIX_IN_PROFILE_CODES.includes(p.code) ? (
              <Button variant="outline" size="sm" asChild data-testid={`identity-problem-fix-${p.code}`}>
                <Link href="/dashboard/my-shares/complete-profile">{p.action || t('shares.banner.fixProfileButton')}</Link>
              </Button>
            ) : (
              <span className="text-xs text-muted-foreground shrink-0">{p.action}</span>
            )}
          </AlertDescription>
        </Alert>
      ))}

      {showMobileChange && <MobileChangeDialog onClose={() => setShowMobileChange(false)} />}
    </div>
  )
}
