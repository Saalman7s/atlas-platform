// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/
// (detail-tab Card) + apps/etebar/app/dashboard/logs/page.tsx (read-only chronological list)
//
// ت۱۰: nothing is actually sent anywhere — `@atlas/sms` runs with `devMode` and the app's wrapper
// writes every message into `SmsMessage`, so this tab is the visible proof of that fake outbox.
// The full inbox page is card ۱۲; this is only this waybill's slice of it.
import { Badge, Card, CardContent, CardHeader, CardTitle, EmptyState } from '@atlas/ui'
import type { SmsStatus } from '@prisma/barname-client'
import { smsStatusLabels, smsStatusVariants } from '../../_lib/waybill-labels'

export interface SmsView {
  id: string
  to: string
  template: string
  body: string
  status: SmsStatus
  /** Already Jalali (`toJalaliDateTime`) */
  createdAt: string
  sentAt: string | null
}

export function SmsPanel({ items }: { items: SmsView[] }) {
  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="py-10">
          <EmptyState
            title="پیامکی برای این بارنامه ثبت نشده است"
            description="پیامک‌های این سامانه در دمو واقعاً ارسال نمی‌شوند؛ هر پیام در صندوق ساختگی ثبت می‌شود و این‌جا دیده می‌شود."
            illustration="2"
          />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          پیامک‌های این بارنامه
          <span className="ms-2 text-sm font-normal text-muted-foreground">
            (در دمو ارسال واقعی انجام نمی‌شود — صندوق ساختگی)
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-border">
          {items.map((item) => (
            <li key={item.id} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <Badge variant={smsStatusVariants[item.status]}>
                  {smsStatusLabels[item.status]}
                </Badge>
                <span className="font-mono text-xs">{item.to}</span>
                <Badge variant="outline">{item.template}</Badge>
                <span className="text-xs text-muted-foreground">
                  ثبت: {item.createdAt}
                  {item.sentAt ? ` · ارسال: ${item.sentAt}` : ''}
                </span>
              </div>
              <p className="text-sm whitespace-pre-line">{item.body}</p>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
