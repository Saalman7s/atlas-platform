'use client'

import { useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { Bar, BarChart, CartesianGrid, XAxis } from 'recharts'
import { toJalali } from '@atlas/persian-date'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@atlas/ui'
import { Badge } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { useFinalReport, useSaveReportSections, downloadReportExport } from '@/hooks/use-reports'
import { useSystemSettings } from '@/hooks/use-system-settings'
import { useCampaigns } from '@/hooks/use-sms-campaigns'
import { REPORT_SECTION_IDS, reportSectionLabels, type ReportSectionId } from '@/lib/constants/report'
import { StatBox } from '@/components/common/stat-box'
import { SectionPicker } from './section-picker'
import { SocialReportCard } from './social-report-card'
import { IssuesPanel } from './issues-panel'
import { CampaignFunnel } from './campaign-funnel'
import { SurveySendDialog } from './survey-send-dialog'

const trafficChartConfig = { in: { label: 'ورود', color: 'var(--color-primary)' }, out: { label: 'خروج', color: 'var(--color-destructive)' } } satisfies ChartConfig
const mealChartConfig = { count: { label: 'نفر', color: 'var(--color-info)' } } satisfies ChartConfig

export function ReportView({ eventId }: { eventId: string }) {
  const { data, isLoading } = useFinalReport(eventId)
  const { data: settingsData } = useSystemSettings()
  const { data: campaignsData } = useCampaigns(eventId)
  const saveMutation = useSaveReportSections(eventId)
  const [template, setTemplate] = useState<'management' | 'social'>('management')
  const [socialVariant, setSocialVariant] = useState<'story' | 'square'>('story')
  const socialRef = useRef<HTMLDivElement>(null)

  const report = data?.data as { event: Record<string, unknown>; sections: Record<string, Record<string, unknown>> } | undefined
  const [sectionsOverride, setSectionsOverride] = useState<ReportSectionId[] | null>(null)

  const publicBaseUrlSet = !!settingsData?.data?.publicBaseUrl
  const latestCampaign = campaignsData?.data?.[0] ?? null

  const activeSections =
    sectionsOverride ?? (report?.event?.reportSections as ReportSectionId[] | null) ?? [...REPORT_SECTION_IDS]

  async function handleDownloadPng() {
    if (!socialRef.current) return
    const dataUrl = await toPng(socialRef.current, { pixelRatio: 2 })
    const a = document.createElement('a')
    a.href = dataUrl
    a.download = `report-${socialVariant}.png`
    a.click()
  }

  if (isLoading || !report) {
    return (
      <Container>
        <Skeleton className="h-96 w-full" />
      </Container>
    )
  }

  const s = report.sections

  return (
    <>
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #report-print-area, #report-print-area * { visibility: visible; }
          #report-print-area { position: absolute; inset: 0; }
          .no-print { display: none !important; }
        }
      `}</style>
      <Container>
        <div className="no-print">
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>{String(report.event.name)}</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              {toJalali(String(report.event.startDate))} تا {toJalali(String(report.event.endDate))}
              {report.event.closedAt ? <Badge variant="success" className="ms-2">نهایی</Badge> : <Badge variant="warning" className="ms-2">میان‌دوره</Badge>}
            </p>
          </ToolbarHeading>
          <ToolbarActions>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant={template === 'management' ? 'primary' : 'outline'} size="sm" onClick={() => setTemplate('management')}>مدیریتی</Button>
              <Button variant={template === 'social' ? 'primary' : 'outline'} size="sm" onClick={() => setTemplate('social')}>اجتماعی</Button>
              {template === 'management' && (
                <>
                  <SectionPicker
                    selected={activeSections}
                    onChange={setSectionsOverride}
                    saving={saveMutation.isPending}
                    onSave={() => saveMutation.mutate(activeSections)}
                  />
                  <Button variant="outline" size="sm" onClick={() => window.print()}>
                    <KeenIcon icon="printer" className="me-1 text-xs" />
                    PDF / چاپ
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => downloadReportExport(eventId, 'groups', 'groups.xlsx')}>
                    اکسل گروه‌ها
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => downloadReportExport(eventId, 'phones', 'phones.xlsx')}>
                    اکسل شماره‌ها
                  </Button>
                  <SurveySendDialog eventId={eventId} publicBaseUrlSet={publicBaseUrlSet} />
                </>
              )}
              {template === 'social' && (
                <>
                  <Button variant={socialVariant === 'story' ? 'primary' : 'outline'} size="sm" onClick={() => setSocialVariant('story')}>استوری ۹:۱۶</Button>
                  <Button variant={socialVariant === 'square' ? 'primary' : 'outline'} size="sm" onClick={() => setSocialVariant('square')}>مربع ۱:۱</Button>
                  <Button variant="outline" size="sm" onClick={handleDownloadPng}>
                    <KeenIcon icon="picture" className="me-1 text-xs" />
                    خروجی PNG
                  </Button>
                </>
              )}
            </div>
          </ToolbarActions>
        </Toolbar>
        </div>
        {!publicBaseUrlSet && (
          <p className="text-xs text-muted-foreground -mt-2 mb-2">
            برای ارسال پیامکی لینک نظرسنجی، ابتدا آدرس عمومی (publicBaseUrl) را در تنظیمات ثبت کنید.
          </p>
        )}
      </Container>

      {template === 'social' ? (
        <Container>
          <div className="flex justify-center py-6 overflow-auto">
            <div className="scale-50 sm:scale-75 origin-top">
              <SocialReportCard ref={socialRef} report={report} sections={activeSections} variant={socialVariant} />
            </div>
          </div>
        </Container>
      ) : (
        <Container>
          <div id="report-print-area" className="space-y-5">
            {activeSections.includes('overview') && s.overview && (
              <Card>
                <CardHeader><CardHeading><CardTitle>{reportSectionLabels.overview}</CardTitle></CardHeading></CardHeader>
                <CardContent className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <StatBox label="کل میهمانان" value={Number(s.overview.totalPersons)} />
                  <StatBox label="گروه‌ها" value={Number(s.overview.groupCount)} />
                  <StatBox label="میانگین اندازه‌ی گروه" value={Number(s.overview.avgGroupSize)} />
                  <StatBox label="آقا / خانم" value={`${s.overview.maleCount} / ${s.overview.femaleCount}`} />
                  <StatBox label="بالای ۱۰ سال" value={Number(s.overview.over10Count)} />
                  <StatBox label="زیر ۱۰ سال" value={Number(s.overview.under10Count)} />
                </CardContent>
              </Card>
            )}

            {activeSections.includes('funnel') && s.funnel && (
              <Card>
                <CardHeader><CardHeading><CardTitle>{reportSectionLabels.funnel}</CardTitle></CardHeading></CardHeader>
                <CardContent className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  <StatBox label="ثبت‌نام آنلاین" value={Number(s.funnel.onlineRegistered)} />
                  <StatBox label="آمدند" value={Number(s.funnel.onlineCame)} />
                  <StatBox label="نیامدند" value={Number(s.funnel.onlineNoShow)} />
                  <StatBox label="نرخ تبدیل" value={`${s.funnel.conversionRate}%`} />
                  <StatBox label="پذیرش حضوری" value={Number(s.funnel.inPersonCount)} />
                  <StatBox label="لغوشده" value={Number(s.funnel.cancelledCount)} />
                </CardContent>
              </Card>
            )}

            {activeSections.includes('presence') && s.presence && (
              <Card>
                <CardHeader><CardHeading><CardTitle>{reportSectionLabels.presence}</CardTitle></CardHeading></CardHeader>
                <CardContent className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <StatBox label="ورود" value={Number(s.presence.inCount)} />
                  <StatBox label="خروج" value={Number(s.presence.outCount)} />
                  <StatBox label="خروج موقت" value={Number(s.presence.tempExitCount)} hint={`میانگین ${s.presence.avgTempExitHours} ساعت`} />
                  <StatBox label="میانگین مدت حضور" value={`${s.presence.avgPresenceHours} ساعت`} />
                  <StatBox label="پیک هم‌زمان" value={Number(s.presence.peakCount)} hint={s.presence.peakAt ? toJalali(String(s.presence.peakAt)) : undefined} />
                  <StatBox
                    label="بازه‌ی اقامت"
                    value={`${(s.presence.stayBuckets as { halfDay: number }).halfDay}/${(s.presence.stayBuckets as { oneDay: number }).oneDay}/${(s.presence.stayBuckets as { multiDay: number }).multiDay}`}
                    hint="نیم‌روز/یک‌روز/چندروزه"
                  />
                </CardContent>
              </Card>
            )}

            {activeSections.includes('traffic') && s.traffic && (
              <Card>
                <CardHeader><CardHeading><CardTitle>{reportSectionLabels.traffic}</CardTitle></CardHeading></CardHeader>
                <CardContent>
                  {(s.traffic.byDay as unknown[]).length === 0 ? (
                    <p className="text-sm text-muted-foreground py-6 text-center">داده‌ای ثبت نشده است.</p>
                  ) : (
                    <ChartContainer config={trafficChartConfig} className="h-[240px] w-full">
                      <BarChart data={s.traffic.byDay as { date: string; in: number; out: number }[]}>
                        <CartesianGrid vertical={false} />
                        <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} tickFormatter={(v) => toJalali(v)} />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Bar dataKey="in" fill="var(--color-in)" radius={4} />
                        <Bar dataKey="out" fill="var(--color-out)" radius={4} />
                      </BarChart>
                    </ChartContainer>
                  )}
                </CardContent>
              </Card>
            )}

            {activeSections.includes('meals') && s.meals && (
              <Card>
                <CardHeader><CardHeading><CardTitle>{reportSectionLabels.meals}</CardTitle></CardHeading></CardHeader>
                <CardContent>
                  <ChartContainer config={mealChartConfig} className="h-[200px] w-full">
                    <BarChart
                      data={[
                        { meal: 'صبحانه', count: (s.meals.byMeal as { BREAKFAST: number }).BREAKFAST },
                        { meal: 'ناهار', count: (s.meals.byMeal as { LUNCH: number }).LUNCH },
                        { meal: 'شام', count: (s.meals.byMeal as { DINNER: number }).DINNER },
                      ]}
                    >
                      <CartesianGrid vertical={false} />
                      <XAxis dataKey="meal" tickLine={false} axisLine={false} tickMargin={8} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="count" fill="var(--color-count)" radius={4} />
                    </BarChart>
                  </ChartContainer>
                  <p className="text-sm text-muted-foreground mt-2">جمع کل: {Number(s.meals.total)} نفر-وعده</p>
                </CardContent>
              </Card>
            )}

            {activeSections.includes('geo') && s.geo && (
              <Card>
                <CardHeader><CardHeading><CardTitle>{reportSectionLabels.geo}</CardTitle></CardHeading></CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">استان‌های پرورودی</p>
                    <div className="space-y-1">
                      {(s.geo.topProvinces as { name: string; count: number }[]).map((p) => (
                        <div key={p.name} className="flex justify-between text-sm"><span>{p.name}</span><span className="text-muted-foreground">{p.count}</span></div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">شهرهای پرورودی</p>
                    <div className="space-y-1">
                      {(s.geo.topCities as { name: string; count: number }[]).map((c) => (
                        <div key={c.name} className="flex justify-between text-sm"><span>{c.name}</span><span className="text-muted-foreground">{c.count}</span></div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {activeSections.includes('deposits') && s.deposits && (
              <Card>
                <CardHeader><CardHeading><CardTitle>{reportSectionLabels.deposits}</CardTitle></CardHeading></CardHeader>
                <CardContent className="grid grid-cols-3 gap-3">
                  <StatBox label="ثبت‌شده" value={Number(s.deposits.storedCount)} />
                  <StatBox label="برگشتی" value={Number(s.deposits.returnedCount)} />
                  <StatBox label="تعداد اقلام" value={Number(s.deposits.itemsCount)} />
                </CardContent>
              </Card>
            )}

            {activeSections.includes('vehicles') && s.vehicles && (
              <Card>
                <CardHeader><CardHeading><CardTitle>{reportSectionLabels.vehicles}</CardTitle></CardHeading></CardHeader>
                <CardContent className="grid grid-cols-2 gap-3">
                  <StatBox label="خودرو" value={Number(s.vehicles.carCount)} />
                  <StatBox label="موتورسیکلت" value={Number(s.vehicles.motorcycleCount)} />
                </CardContent>
              </Card>
            )}

            {activeSections.includes('cards') && s.cards && (
              <Card>
                <CardHeader><CardHeading><CardTitle>{reportSectionLabels.cards}</CardTitle></CardHeading></CardHeader>
                <CardContent className="grid grid-cols-3 gap-3">
                  <StatBox label="فعال" value={Number(s.cards.assignedCount)} />
                  <StatBox label="مفقود" value={Number(s.cards.lostCount)} />
                  <StatBox label="تحویل‌شده" value={Number(s.cards.returnedCount)} />
                </CardContent>
              </Card>
            )}

            {activeSections.includes('survey') && s.survey && (
              <Card>
                <CardHeader><CardHeading><CardTitle>{reportSectionLabels.survey}</CardTitle></CardHeading></CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <StatBox label="نرخ مشارکت" value={`${s.survey.participationRate}%`} hint={`${s.survey.responseCount} از ${s.survey.eligibleCount}`} />
                    <StatBox label="میانگین رضایت" value={Number(s.survey.avgOverallScore)} />
                    <StatBox label="NPS" value={Number(s.survey.avgNpsScore)} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-2">بهترین موضوعات</p>
                      {(s.survey.topTopics as { title: string; average: number }[]).map((t) => (
                        <div key={t.title} className="flex justify-between text-sm"><span>{t.title}</span><span>{t.average}</span></div>
                      ))}
                    </div>
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-2">ضعیف‌ترین موضوعات</p>
                      {(s.survey.bottomTopics as { title: string; average: number }[]).map((t) => (
                        <div key={t.title} className="flex justify-between text-sm"><span>{t.title}</span><span>{t.average}</span></div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {activeSections.includes('repeatGuests') && s.repeatGuests && (
              <Card>
                <CardHeader><CardHeading><CardTitle>{reportSectionLabels.repeatGuests}</CardTitle></CardHeading></CardHeader>
                <CardContent>
                  <StatBox label="میهمانان تکراری" value={Number(s.repeatGuests.repeatCount)} />
                </CardContent>
              </Card>
            )}

            <div className="no-print">
              <CampaignFunnel campaignId={latestCampaign?.id ?? null} />
            </div>

            {activeSections.includes('issues') && (
              <div className="no-print">
                <IssuesPanel eventId={eventId} />
              </div>
            )}
          </div>
        </Container>
      )}
    </>
  )
}
