'use client'

// تب «خلاصه» در صفحه‌ی بازبینی — کارت ۸الف.
//
// Source: `vendor/metronic/metronic-tailwind-react-concepts/app/crm/company/
//   company-records-overview.tsx` (بخش‌های KPI و کارت متنی).
//
// drift های عمدی:
//  • بخش KPI ی مرجع اعداد نمایشی دارد (فعال، بسته، …)؛ این‌جا فقط اعداد
//    واقعی: مدت جلسه و تعداد حاضران — هیچ عدد نمایشی ساخته نشد.
//  • Avatar ی مرجع فقط اول اسم نشان می‌دهد؛ این‌جا نام کامل + عنوان شغلی
//    چون جلسه‌ها کوچک‌اند (≤ ۲۰ نفر).
//  • برچسب‌های RTL به‌جای انگلیسی؛ تاریخ شمسی با `@atlas/persian-date`.
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardHeading,
  CardTitle,
  Separator,
} from '@atlas/ui'
import {
  ATTENDEES_EMPTY,
  ATTENDEES_LABEL,
  DATE_LABEL,
  DURATION_LABEL,
  DURATION_UNKNOWN,
  LLM_ROUTE_LABEL,
  SUMMARY_EMPTY,
  SUMMARY_LABEL,
  formatAiRoute,
  formatDurationSec,
  formatJalaliDateTime,
  toPersianDigits,
} from '../_review-strings'
import type { ReviewMeetingDetail } from '../_review-types'

interface Props {
  meeting: ReviewMeetingDetail
}

export function ReviewSummary({ meeting }: Props) {
  return (
    <div className="space-y-5">
      {/* KPI row */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <KpiCard
          label={DATE_LABEL}
          value={formatJalaliDateTime(meeting.startsAt)}
        />
        <KpiCard
          label={DURATION_LABEL}
          value={
            meeting.durationSec != null
              ? formatDurationSec(meeting.durationSec)
              : DURATION_UNKNOWN
          }
        />
        <KpiCard
          label={ATTENDEES_LABEL}
          value={toPersianDigits(String(meeting.attendees.length))}
        />
        <KpiCard
          label={LLM_ROUTE_LABEL}
          value={formatAiRoute(meeting.llmRoute)}
        />
      </div>

      {/* Summary text */}
      <Card>
        <CardHeader>
          <CardHeading>
            <CardTitle>{SUMMARY_LABEL}</CardTitle>
          </CardHeading>
        </CardHeader>
        <CardContent>
          {meeting.summary ? (
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-secondary-foreground">
              {meeting.summary}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">{SUMMARY_EMPTY}</p>
          )}
        </CardContent>
      </Card>

      {/* Attendees */}
      <Card>
        <CardHeader>
          <CardHeading>
            <CardTitle>{ATTENDEES_LABEL}</CardTitle>
          </CardHeading>
        </CardHeader>
        <CardContent>
          {meeting.attendees.length === 0 ? (
            <p className="text-sm text-muted-foreground">{ATTENDEES_EMPTY}</p>
          ) : (
            <ul className="divide-y divide-border">
              {meeting.attendees.map((a, i) => (
                <li key={a.attendeeId} className={`flex items-center gap-3 py-2.5 ${i === 0 ? '' : ''}`}>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {a.fullName.slice(0, 1)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{a.fullName}</p>
                    {a.jobTitle && (
                      <p className="truncate text-xs text-muted-foreground">{a.jobTitle}</p>
                    )}
                  </div>
                  {a.external && (
                    <Badge variant="secondary" size="sm">
                      مهمان
                    </Badge>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Agenda/outline if present */}
      {meeting.agenda && (
        <Card>
          <CardHeader>
            <CardHeading>
              <CardTitle>دستور جلسه</CardTitle>
            </CardHeading>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-secondary-foreground">
              {meeting.agenda}
            </p>
          </CardContent>
        </Card>
      )}

      <Separator />
    </div>
  )
}

function KpiCard({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="pt-4 pb-3">
        <p className="mb-0.5 text-xs text-muted-foreground">{label}</p>
        <p className="truncate text-sm font-semibold">{value}</p>
      </CardContent>
    </Card>
  )
}
