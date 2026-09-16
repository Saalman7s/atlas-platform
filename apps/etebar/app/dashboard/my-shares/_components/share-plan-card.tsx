// Source: pattern from ~/projects/shaback/frontend/app/(protected)/workspace/billing/basic/components/plan.tsx
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Badge } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Card, CardContent } from '@atlas/ui'
import { Progress } from '@atlas/ui'
import { Alert, AlertDescription, AlertIcon } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { formatNumber } from '@/lib/utils/format'
import { useTranslation } from '@/hooks/useTranslation'
import { BuySharesDialog } from './buy-shares-dialog'
import type { ShareEligibilityReason } from '@/lib/personnel/share-eligibility'

interface ShareData {
  quantity: number
  unitPrice: number
  issuanceFee: number
  totalValue: string
  /** مقدار اجباری خرید بعدی؛ null = خرید جدید مجاز نیست (خرید باز یا سقف ۲۰ سهم) — SHAREHOLDER_REGISTER.md §۴ */
  requiredPurchaseQuantity: number | null
  profileComplete: boolean
  missingProfileFields: string[]
  shareEligibility?: { ok: true } | { ok: false; reason: ShareEligibilityReason; message: string }
  latestOpenPurchase?: { status: 'AWAITING_APPROVAL' | 'REJECTED' | 'REFUNDED'; rejectReason: string | null; refundReference: string | null } | null
}

/** فقط دلایلی که لینک تکمیل پروفایل معنا دارد (جدول §۷.۵) */
const LINKABLE_REASONS: ShareEligibilityReason[] = ['PROFILE_INCOMPLETE', 'IDENTITY_UNVERIFIED']

interface SharePlanCardProps {
  share: ShareData | undefined
  /** حالت مشاهده‌ی مدیر روی پروفایل یک پرسنل دیگر — دکمه‌ی خرید و لینک تکمیل پروفایل مخفی می‌شود */
  readOnly?: boolean
}

export function SharePlanCard({ share, readOnly }: SharePlanCardProps) {
  const { t } = useTranslation()
  const [showBuy, setShowBuy] = useState(false)

  const eligibility = share?.shareEligibility
  const blockedReason = eligibility && !eligibility.ok ? eligibility : null
  const openPurchase = share?.latestOpenPurchase ?? null

  const quantity = share?.quantity ?? 0
  const requiredPurchaseQuantity = share?.requiredPurchaseQuantity ?? 0
  const maxAllowedTotal = quantity + requiredPurchaseQuantity
  const usagePercent = maxAllowedTotal > 0 ? Math.round((quantity / maxAllowedTotal) * 100) : 0
  const isShareholder = quantity > 0
  // خرید وجه‌برگشته (REFUNDED) دیگر «در جریان» نیست و باید بتواند دوباره خرید کند
  // (SHAREHOLDER_REGISTER.md §۶)؛ فقط AWAITING_APPROVAL و REJECTED خرید را می‌بندند
  const pendingPurchase = openPurchase && openPurchase.status !== 'REFUNDED' ? openPurchase : null
  const canBuy = !!share?.requiredPurchaseQuantity && !blockedReason && !pendingPurchase

  const pills = [
    { total: `${quantity.toLocaleString('fa-IR')} سهم`, description: 'تعداد سهام فعلی' },
    { total: `${formatNumber(Number(share?.totalValue ?? 0))} ریال`, description: 'ارزش تقریبی سهام' },
    { total: `${requiredPurchaseQuantity.toLocaleString('fa-IR')} سهم`, description: 'حداکثر مجاز خرید الان' },
  ]

  return (
    <>
      <Card>
        <CardContent className="lg:py-7.5">
          <div className="flex flex-col items-stretch gap-5 lg:gap-7.5">
            <div className="flex flex-wrap items-center gap-5 justify-between">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-2xl font-semibold text-mono">سهامدار تعاونی</h2>
                  <Badge size="md" variant={isShareholder ? 'success' : 'secondary'} appearance="light">
                    {isShareholder ? 'عضو فعال' : 'بدون عضویت'}
                  </Badge>
                </div>
                <p className="text-sm text-secondary-foreground">
                  {isShareholder
                    ? 'شما عضو تعاونی هستید و می‌توانید بر اساس سقف مجاز، سهم بیشتری خریداری کنید.'
                    : 'برای عضویت در تعاونی، تخصیص سهام اولیه توسط مدیریت لازم است.'}
                </p>
              </div>
              {!readOnly && (
                <div className="flex gap-2.5">
                  <Button
                    variant="primary"
                    disabled={!canBuy}
                    onClick={() => setShowBuy(true)}
                    data-testid="buy-shares-button"
                  >
                    خرید سهم
                  </Button>
                </div>
              )}
            </div>

            {!readOnly && openPurchase && (
              <Alert
                variant={openPurchase.status === 'REFUNDED' ? 'info' : openPurchase.status === 'REJECTED' ? 'destructive' : 'warning'}
                data-testid="purchase-status-card"
                data-status={openPurchase.status}
              >
                <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
                <AlertDescription>
                  {openPurchase.status === 'AWAITING_APPROVAL' && t('shares.purchaseStatus.awaitingApproval')}
                  {openPurchase.status === 'REJECTED' && t('shares.purchaseStatus.rejected', { reason: openPurchase.rejectReason ?? '—' })}
                  {openPurchase.status === 'REFUNDED' && t('shares.purchaseStatus.refunded', { ref: openPurchase.refundReference ?? '—' })}
                </AlertDescription>
              </Alert>
            )}

            {!readOnly && share && !share.profileComplete && !blockedReason && !pendingPurchase && (
              <Alert variant="warning">
                <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
                <AlertDescription>
                  برای فعال‌شدن امکان خرید سهم، ابتدا باید اطلاعات عضویت خود را تکمیل کنید
                  (فیلدهای باقی‌مانده: {share.missingProfileFields.join('، ')}).{' '}
                  <Link href="/dashboard/my-shares/complete-profile" className="font-medium underline">
                    تکمیل اطلاعات
                  </Link>
                </AlertDescription>
              </Alert>
            )}

            {!readOnly && blockedReason && !pendingPurchase && (
              <Alert variant="warning" data-testid="share-eligibility-alert" data-reason={blockedReason.reason}>
                <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
                <AlertDescription>
                  {blockedReason.message}{' '}
                  {LINKABLE_REASONS.includes(blockedReason.reason) && (
                    <Link href="/dashboard/my-shares/complete-profile" className="font-medium underline">
                      {t('identity.shareGate.completeProfileLink')}
                    </Link>
                  )}
                </AlertDescription>
              </Alert>
            )}

            <div className="flex items-center flex-wrap gap-2 lg:gap-5">
              {pills.map((pill, index) => (
                <div
                  key={index}
                  className="grid grid-cols-1 content-between gap-1.5 border border-dashed border-input shrink-0 rounded-md px-3.5 py-2 min-w-24 max-w-auto"
                >
                  <span className="text-mono text-base leading-none font-medium">
                    {pill.total}
                  </span>
                  <span className="text-secondary-foreground text-sm">{pill.description}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-3.5">
              <span className="text-sm text-secondary-foreground">
                {`سهام شما نسبت به سقف مجاز فعلی (${quantity.toLocaleString('fa-IR')} از ${maxAllowedTotal.toLocaleString('fa-IR')} سهم)`}
              </span>
              <Progress value={usagePercent} />
            </div>

            <div className="rounded-lg bg-accent/50 border border-dashed border-input px-4 py-3 text-sm text-secondary-foreground">
              طبق تصمیم هیئت‌مدیره، هر یک از پرسنل می‌تواند سهام خود را تا سقف ۲۰ سهم افزایش دهد.
              برای صدور سهام مبلغ ۵۰ هزار تومان کارمزد در نظر گرفته می‌شود.
            </div>
          </div>
        </CardContent>
      </Card>

      {showBuy && (
        <BuySharesDialog
          maxPurchasable={requiredPurchaseQuantity}
          unitPrice={share?.unitPrice ?? 1_000_000}
          issuanceFee={share?.issuanceFee ?? 500_000}
          onClose={() => setShowBuy(false)}
        />
      )}
    </>
  )
}
