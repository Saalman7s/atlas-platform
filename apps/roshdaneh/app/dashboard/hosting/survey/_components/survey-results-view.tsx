'use client'

import { useState } from 'react'
import { toJalali } from '@atlas/persian-date'
import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { useEventList } from '@/bonyad/hooks/use-events'
import { useSystemSettings } from '@/bonyad/hooks/use-system-settings'
import { useSurveyResults, downloadSurveyExport } from '@/bonyad/hooks/use-survey-results'
import { StatBox } from '@/bonyad/components/common/stat-box'
import { QrLinkBlock } from '@/bonyad/components/common/qr-link-block'

interface EventRow { id: string; name: string; status: string; slug: string | null }

export function SurveyResultsView() {
  const { data: eventsData, isLoading: eventsLoading } = useEventList()
  const { data: settingsData } = useSystemSettings()
  const [eventIdOverride, setEventIdOverride] = useState<string | null>(null)

  const events: EventRow[] = eventsData?.data ?? []
  const defaultEvent = events.find((e) => e.status === 'ACTIVE') ?? events[0]
  const eventId = eventIdOverride ?? defaultEvent?.id ?? ''

  const { data: resultsData, isLoading: resultsLoading } = useSurveyResults(eventId)
  const results = resultsData?.data

  const selectedEvent = events.find((e) => e.id === eventId)
  const eventSlug = selectedEvent ? (selectedEvent.slug ?? selectedEvent.name.trim().replace(/\s+/g, '-')) : ''

  const tenantSlug = settingsData?.data?.tenant?.slug as string | undefined
  const publicBaseUrl = settingsData?.data?.publicBaseUrl as string | undefined
  const surveyUrl = tenantSlug && eventSlug
    ? `${(publicBaseUrl || (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/$/, '')}/hosting/survey/${tenantSlug}?event=${encodeURIComponent(eventSlug)}`
    : ''

  if (eventsLoading) return <Skeleton className="h-96 w-full" />

  return (
    <div className="space-y-5">
      <Card>
        <CardContent className="py-5">
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">دوره:</span>
            <Select value={eventId} onValueChange={setEventIdOverride}>
              <SelectTrigger className="w-64"><SelectValue /></SelectTrigger>
              <SelectContent>
                {events.map((e) => (
                  <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {resultsLoading || !results ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardHeading><CardTitle>خلاصه</CardTitle></CardHeading>
              <Button variant="outline" size="sm" onClick={() => downloadSurveyExport(eventId)}>خروجی اکسل پاسخ‌ها</Button>
            </CardHeader>
            <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatBox label="مشارکت" value={`${results.participationRate}%`} hint={`${results.responseCount} از ${results.eligibleCount}`} />
              <StatBox label="میانگین رضایت کلی" value={results.avgOverallScore} />
              <StatBox label="NPS" value={results.avgNpsScore} />
              <StatBox label="تعداد پاسخ" value={results.responseCount} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardHeading><CardTitle>میانگین per-موضوع</CardTitle></CardHeading></CardHeader>
            <CardContent>
              {results.topicAverages.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4">هنوز پاسخی ثبت نشده است.</p>
              ) : (
                <div className="space-y-1">
                  {results.topicAverages.map((t: { topicId: string; title: string; average: number; count: number }) => (
                    <div key={t.topicId} className="flex items-center justify-between text-sm border-b border-border py-1.5 last:border-0">
                      <span>{t.title}</span>
                      <span className="text-muted-foreground">{t.average} ({t.count} پاسخ)</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardHeading><CardTitle>نظرات آزاد</CardTitle></CardHeading></CardHeader>
            <CardContent className="space-y-3">
              {results.comments.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4">نظری ثبت نشده است.</p>
              ) : (
                results.comments.map((c: { id: string; comment: string; personName: string; groupCode: number; submittedAt: string }) => (
                  <div key={c.id} className="rounded-md border border-border p-3">
                    <p className="text-sm">{c.comment}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {c.personName} (گروه {c.groupCode}) — {toJalali(c.submittedAt)}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </>
      )}

      {surveyUrl && <QrLinkBlock title="لینک عمومی نظرسنجی" url={surveyUrl} />}
    </div>
  )
}
