'use client'

// کارت «احراز هویت» self-service پروفایل پرسنل (IDENTITY_VERIFICATION.md §۷.۵)
import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Checkbox } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { toJalaliDateTime } from '@atlas/persian-date'
import { toJalaliBirthDate } from '@atlas/kyc/utils'
import { useTranslation } from '@/hooks/useTranslation'
import { useTenantName } from '@/hooks/use-tenant-name'
import { IdentityBadge } from '@/app/dashboard/personnel/_components/identity-badge'
import type { IdentityStatus } from '@/lib/identity/status'

interface Props {
  identityStatus: IdentityStatus
  identityVerifiedAt: string | null
  nationalCode: string | null
  /** تاریخ تولد ISO — از فرم پروفایل (ممکن است هنوز ذخیره نشده باشد) */
  birthDate: string
  mobile: string | null
  onVerified: () => void
}

export function IdentityVerificationCard({ identityStatus, identityVerifiedAt, nationalCode, birthDate, mobile, onVerified }: Props) {
  const { t } = useTranslation()
  const org = useTenantName()
  const [consent, setConsent] = useState(false)

  const verify = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/personnel/me/identity/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nationalCode,
          birthDate: toJalaliBirthDate(new Date(birthDate)),
          mobile,
          consent,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) throw new Error(data.message || data.error || t('identity.outcomes.GENERIC'))
      return data.data
    },
    onSuccess: () => {
      toast.success(t('identity.card.verifySuccess'))
      onVerified()
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const canVerify = !!nationalCode && !!birthDate && !!mobile && consent

  return (
    <Card data-testid="identity-verification-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>{t('identity.card.title')}</CardTitle>
          <IdentityBadge status={identityStatus} size="md" />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {identityStatus === 'NEEDS_REVIEW' && (
          <p className="text-sm text-warning" data-testid="identity-needs-review-note">
            {t('identity.card.needsReviewNote', { org })}
          </p>
        )}
        {identityStatus === 'VERIFIED' && (
          <p className="text-sm text-muted-foreground">
            {t('identity.card.verifiedAt')}: {identityVerifiedAt ? toJalaliDateTime(identityVerifiedAt) : t('identity.card.notVerified')}
          </p>
        )}
        {identityStatus === 'UNVERIFIED' && (
          <>
            <label className="flex items-start gap-2 text-sm cursor-pointer">
              <Checkbox checked={consent} onCheckedChange={(v) => setConsent(v === true)} className="mt-0.5" data-testid="identity-verify-consent" />
              <span>{t('identity.consent.label')}</span>
            </label>
            <Button
              variant="primary"
              size="sm"
              disabled={!canVerify || verify.isPending}
              onClick={() => verify.mutate()}
              data-testid="identity-verify-button"
            >
              {verify.isPending ? (
                <>
                  <KeenIcon icon="loading" className="me-1.5 animate-spin" />
                  {t('identity.card.verifying')}
                </>
              ) : (
                t('identity.card.verifyButton')
              )}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  )
}
