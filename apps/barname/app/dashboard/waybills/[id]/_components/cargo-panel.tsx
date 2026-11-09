// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/
// components/user-profile.tsx (Card + CardContent + `<dl>` detail list)
//
// Server component: every value arrives already formatted from `[id]/page.tsx`.
import { Badge, Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import type { FreightMode, Role } from '@prisma/barname-client'
import { formatCurrency } from '@/lib/utils'
import { freightModeLabels, roleLabels } from '../../_lib/waybill-labels'
import { DetailList, DetailRow } from './detail-list'

interface CargoPanelProps {
  number: string
  numberPrefix: string
  monthKey: string
  senderName: string
  senderPhone: string
  receiverName: string
  receiverPhone: string
  cargoDescription: string
  pieces: number
  amount: number
  freightMode: FreightMode
  issuedAt: string
  issuedByName: string
  issuedByPhone: string
  issuedByRole: Role
}

export function CargoPanel({
  number,
  numberPrefix,
  monthKey,
  senderName,
  senderPhone,
  receiverName,
  receiverPhone,
  cargoDescription,
  pieces,
  amount,
  freightMode,
  issuedAt,
  issuedByName,
  issuedByPhone,
  issuedByRole,
}: CargoPanelProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <Card>
        <CardHeader>
          <CardTitle>بار و کرایه</CardTitle>
        </CardHeader>
        <CardContent>
          <DetailList>
            <DetailRow label="شرح بار">{cargoDescription}</DetailRow>
            <DetailRow label="تعداد بسته">{pieces.toLocaleString('fa-IR')}</DetailRow>
            <DetailRow label="مبلغ کرایه">
              <span className="font-mono">{formatCurrency(amount)}</span>
            </DetailRow>
            <DetailRow label="نوع کرایه">
              <Badge variant="secondary" appearance="light">
                {freightModeLabels[freightMode]}
              </Badge>
            </DetailRow>
            <DetailRow label="شماره بارنامه">
              <span className="font-mono">{number}</span>
            </DetailRow>
            <DetailRow label="پیشوند شعبه‌ی مبدأ">
              <span className="font-mono">{numberPrefix}</span>
            </DetailRow>
            <DetailRow label="دوره‌ی ماهانه">
              <span className="font-mono">{monthKey}</span>
            </DetailRow>
          </DetailList>
          {/* TODO: مرجع مترونیک این‌جا دکمه‌ی «Edit user details» دارد. عامدانه ساخته نشده —
              مشخصات بارنامه از این صفحه ویرایش نمی‌شود (پیوست۱ بند۲، §ت۹). */}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>فرستنده، گیرنده و صدور</CardTitle>
        </CardHeader>
        <CardContent>
          <DetailList>
            <DetailRow label="فرستنده">{senderName}</DetailRow>
            <DetailRow label="تماس فرستنده">
              <span className="font-mono">{senderPhone}</span>
            </DetailRow>
            <DetailRow label="گیرنده (روی بارنامه)">{receiverName}</DetailRow>
            <DetailRow label="تماس گیرنده">
              <span className="font-mono">{receiverPhone}</span>
            </DetailRow>
            <DetailRow label="تاریخ صدور">{issuedAt}</DetailRow>
            <DetailRow label="صادرکننده">
              <span className="inline-flex items-center gap-1.5">
                {issuedByName}
                <Badge variant="outline">{roleLabels[issuedByRole]}</Badge>
              </span>
            </DetailRow>
            <DetailRow label="تماس صادرکننده">
              <span className="font-mono">{issuedByPhone}</span>
            </DetailRow>
          </DetailList>
        </CardContent>
      </Card>
    </div>
  )
}
