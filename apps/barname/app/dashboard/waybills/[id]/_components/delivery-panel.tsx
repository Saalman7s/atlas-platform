/* eslint-disable @next/next/no-img-element */
// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/
// components/user-profile.tsx (Card + `<dl>`) + .../user-hero.tsx (the avatar frame, reused here
// as the signature frame)
//
// `next/image` is deliberately not used for the two stored objects: both are served by this
// page's own route handlers, which **redirect** to a short-lived MinIO presigned URL
// (`[id]/signature/route.ts`). Optimising that would need the MinIO host in
// `next.config.ts.images.remotePatterns` — card ۱'s file, not this card's — and would also cache a
// URL that expires. A plain `<img>` pointed at our own path is both correct and inside my paths.
import { Badge, Card, CardContent, CardHeader, CardTitle, EmptyState, KeenIcon } from '@atlas/ui'
import type { WaybillStatus } from '@prisma/barname-client'
import { formatCurrency } from '@/lib/utils'
import { waybillStatusLabels } from '../../_lib/waybill-labels'
import { DetailList, DetailRow } from './detail-list'

export interface DeliveryView {
  receiverName: string
  receiverNationalCode: string | null
  receiverPhone: string
  collectedAmount: number
  /** Already Jalali (`toJalaliDateTime`, ت۱۰ بند ۱۲) */
  deliveredAt: string
  hasSignature: boolean
  hasCargoPhoto: boolean
  deliveredByName: string
  /** شهرِ شعبه‌ی تحویل‌دهنده — «محل» اختیاری امضا (ت۱۰، بند ۱۲ پیشنهاد فنی) */
  deliveredByPlace: string
}

interface DeliveryPanelProps {
  waybillId: string
  status: WaybillStatus
  delivery: DeliveryView | null
}

/**
 * The legal caption of the image signature, verbatim from `DECISIONS.md` §ت۱۰ (بند ۱۲ پیشنهاد
 * فنی). It is rendered next to the image on every delivered waybill and must not be softened:
 * this is a witness of delivery, not a «امضای الکترونیکی مطمئن» in the sense of the e-commerce act.
 */
const SIGNATURE_CAPTION = 'امضای تصویری — شاهد تحویل است، نه امضای الکترونیکی مطمئن'

export function DeliveryPanel({ waybillId, status, delivery }: DeliveryPanelProps) {
  if (!delivery) {
    return (
      <Card>
        <CardContent className="py-10">
          <EmptyState
            title="تحویل ثبت نشده است"
            description={`وضعیت فعلی این بارنامه «${waybillStatusLabels[status]}» است. ثبت تحویل (نام و شماره‌ی تحویل‌گیرنده، امضا و عکس بار) کار نماینده‌ی شهر مقصد در صفحه‌ی «توزیع امروز» است.`}
            illustration="2"
          />
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <Card>
        <CardHeader>
          <CardTitle>تحویل‌گیرنده</CardTitle>
        </CardHeader>
        <CardContent>
          <DetailList>
            <DetailRow label="نام تحویل‌گیرنده">{delivery.receiverName}</DetailRow>
            <DetailRow label="کد ملی">
              {delivery.receiverNationalCode ? (
                <span className="font-mono">{delivery.receiverNationalCode}</span>
              ) : (
                <span className="text-muted-foreground">ثبت نشده</span>
              )}
            </DetailRow>
            <DetailRow label="شماره تماس">
              <span className="font-mono">{delivery.receiverPhone}</span>
            </DetailRow>
            <DetailRow label="تاریخ و ساعت تحویل">{delivery.deliveredAt}</DetailRow>
            <DetailRow label="محل تحویل">{delivery.deliveredByPlace}</DetailRow>
            <DetailRow label="تحویل‌دهنده">{delivery.deliveredByName}</DetailRow>
            <DetailRow label="مبلغ دریافتی">
              <span className="font-mono">{formatCurrency(delivery.collectedAmount)}</span>
            </DetailRow>
          </DetailList>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>امضا و عکس بار</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2.5">
            {delivery.hasSignature ? (
              <div className="rounded-xl border border-border bg-card p-3">
                {/* `Delivery.signatureKey` یک object key است، نه URL (schema خط ۱۸۵) ⇒ هرگز
                    مستقیم در src نمی‌نشیند؛ مسیر زیر به presigned URL ریدایرکت می‌کند. */}
                <img
                  src={`/dashboard/waybills/${waybillId}/signature`}
                  alt={`امضای ${delivery.receiverName}`}
                  className="w-full max-h-56 object-contain bg-background"
                />
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                امضایی برای این تحویل ثبت نشده است.
              </div>
            )}
            <div className="flex items-start gap-2">
              <KeenIcon icon="information-2" className="text-base text-muted-foreground mt-0.5" />
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">{SIGNATURE_CAPTION}</p>
                <p className="text-xs text-muted-foreground">
                  امضاکننده: {delivery.receiverName} · تاریخ: {delivery.deliveredAt} · محل:{' '}
                  {delivery.deliveredByPlace}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">عکس بار</span>
              {delivery.hasCargoPhoto && (
                <Badge variant="secondary" appearance="light">
                  ثبت‌شده
                </Badge>
              )}
            </div>
            {delivery.hasCargoPhoto ? (
              <img
                src={`/dashboard/waybills/${waybillId}/photo?kind=cargo`}
                alt="عکس بار هنگام تحویل"
                className="w-full max-h-72 object-contain rounded-xl border border-border bg-background"
              />
            ) : (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                عکسی از بار ثبت نشده است.
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
