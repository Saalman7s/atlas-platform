'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { toPng } from 'html-to-image'
import { Bar, BarChart, CartesianGrid, XAxis, PieChart, Pie, Cell, RadialBarChart, RadialBar, PolarAngleAxis } from 'recharts'
import {
  Users,
  UsersRound,
  Filter,
  Clock,
  Activity,
  Utensils,
  MapPin,
  Package,
  Car,
  CreditCard,
  Star,
  Repeat,
  ClipboardList,
  FileSpreadsheet,
  SlidersHorizontal,
  Printer,
  ImageDown,
  Download,
  type LucideIcon,
} from 'lucide-react'
import { toJalali } from '@atlas/persian-date'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@atlas/ui'
import { Badge } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { Checkbox } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@atlas/ui'
import { useFinalReport, useSaveReportSections, downloadReportExport } from '@/bonyad/hooks/use-reports'
import { useSystemSettings } from '@/bonyad/hooks/use-system-settings'
import { useCampaigns } from '@/bonyad/hooks/use-sms-campaigns'
import {
  REPORT_SECTION_IDS,
  reportSectionLabels,
  SOCIAL_WIDGET_IDS,
  socialWidgetLabels,
  SOCIAL_WIDGET_DEFAULT_ORDER,
  SOCIAL_WIDGETS_PER_PAGE,
  type ReportSectionId,
  type SocialWidgetId,
} from '@/bonyad/lib/hosting/constants/report'
import { StatBox, statColorClasses, statTextClasses, statSolidClasses, statCssVar, type StatColor } from '@/bonyad/components/common/stat-box'
import { QrLinkBlock } from '@/bonyad/components/common/qr-link-block'
import { CopyTextBlock } from '@/bonyad/components/common/copy-text-block'
import { renderTemplate } from '@/bonyad/lib/hosting/utils'
import { SectionPicker } from './section-picker'
import { SocialReportCard, socialWidgetHasData } from './social-report-card'
import { IssuesPanel } from './issues-panel'
import { CampaignFunnel } from './campaign-funnel'
import { SurveySendDialog } from './survey-send-dialog'

const SOCIAL_CARD_DIMENSIONS = { story: { w: 540, h: 960 }, square: { w: 720, h: 720 } } as const
const SOCIAL_PREVIEW_SCALE = 0.32
const SOCIAL_BG_PRESETS = ['#1e3a8a', '#0f766e', '#7c3aed', '#b91c1c', '#c2410c', '#0369a1', '#111827', '#f4f4f5', '#fde047', '#ffffff']

function chunk<T>(items: T[], size: number): T[][] {
  const result: T[][] = []
  for (let i = 0; i < items.length; i += size) result.push(items.slice(i, i + size))
  return result
}

const trafficChartConfig = { in: { label: 'ورود', color: 'var(--color-primary)' }, out: { label: 'خروج', color: 'var(--color-destructive)' } } satisfies ChartConfig
const mealChartConfig = { count: { label: 'نفر', color: 'var(--color-info)' } } satisfies ChartConfig

function SectionTitle({ icon: Icon, color, title }: { icon: LucideIcon; color: StatColor; title: string }) {
  return (
    <CardHeading>
      <div className="flex items-center gap-2.5">
        <div className={`flex items-center justify-center size-8 rounded-lg shrink-0 ${statColorClasses[color]}`}>
          <Icon className="size-4" />
        </div>
        <CardTitle>{title}</CardTitle>
      </div>
    </CardHeading>
  )
}

function RankedList({ items, positiveIcon: PositiveIcon, negativeIcon: NegativeIcon, color }: { items: { title: string; value: number | string }[]; positiveIcon: LucideIcon; negativeIcon: LucideIcon; color: StatColor }) {
  return (
    <div className="space-y-1">
      {items.map((item, idx) => {
        const Icon = idx === 0 ? PositiveIcon : NegativeIcon
        return (
          <div key={item.title} className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 hover:bg-muted/50">
            <div className="flex items-center gap-2 min-w-0">
              <Icon className={`size-3.5 shrink-0 ${statTextClasses[color]}`} />
              <span className="text-sm text-foreground truncate">{item.title}</span>
            </div>
            <span className="text-sm font-medium text-muted-foreground shrink-0">{item.value}</span>
          </div>
        )
      })}
    </div>
  )
}

// دونات + لجند — برای نسبت‌های دوبخشی/چندبخشی (مثل ترکیب جنسیتی)
function DonutStat({ segments, centerLabel, centerValue }: { segments: { label: string; value: number; color: StatColor }[]; centerLabel: string; centerValue: number | string }) {
  const total = segments.reduce((sum, seg) => sum + seg.value, 0)
  const data = segments.map((seg) => ({ name: seg.label, value: seg.value || 0.0001, fill: statCssVar[seg.color] }))
  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <div className="relative shrink-0" style={{ width: 140, height: 140 }}>
        <PieChart width={140} height={140}>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={45} outerRadius={65} paddingAngle={total ? 3 : 0} strokeWidth={0}>
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.fill} />
            ))}
          </Pie>
        </PieChart>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-xl font-semibold text-foreground">{centerValue}</span>
          <span className="text-2xs text-muted-foreground">{centerLabel}</span>
        </div>
      </div>
      <div className="flex flex-col gap-2 w-full min-w-0">
        {segments.map((seg) => (
          <div key={seg.label} className="flex items-center justify-between gap-2 text-sm">
            <div className="flex items-center gap-2 min-w-0">
              <span className={`size-2.5 rounded-xs shrink-0 ${statSolidClasses[seg.color]}`} />
              <span className="text-foreground truncate">{seg.label}</span>
            </div>
            <span className="text-muted-foreground shrink-0">
              {seg.value}{total > 0 ? ` (${Math.round((seg.value / total) * 100)}%)` : ''}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// گیج شعاعی — برای نرخ‌های درصدی کانونی (تبدیل، مشارکت)
function RadialGauge({ value, label, color = 'primary' }: { value: number; label: string; color?: StatColor }) {
  const clamped = Math.max(0, Math.min(100, value || 0))
  const data = [{ name: 'rate', value: clamped, fill: statCssVar[color] }]
  return (
    <div className="relative shrink-0" style={{ width: 140, height: 140 }}>
      <RadialBarChart width={140} height={140} innerRadius="70%" outerRadius="100%" data={data} startAngle={90} endAngle={-270} barSize={12}>
        <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
        <RadialBar background dataKey="value" cornerRadius={8} />
      </RadialBarChart>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span className="text-xl font-semibold text-foreground">{clamped}%</span>
        <span className="text-2xs text-muted-foreground">{label}</span>
      </div>
    </div>
  )
}

// نوار بخش‌بندی‌شده‌ی متناسب — برای توزیع بین چند دسته (بازه‌ی اقامت، رده‌ی سنی)
function SegmentedBar({ segments }: { segments: { label: string; value: number; color: StatColor }[] }) {
  const total = segments.reduce((sum, seg) => sum + seg.value, 0) || 1
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-1 h-2.5 rounded-full overflow-hidden bg-muted">
        {segments.map((seg) => (
          <div key={seg.label} className={`h-full ${statSolidClasses[seg.color]}`} style={{ width: `${(seg.value / total) * 100}%` }} />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        {segments.map((seg) => (
          <div key={seg.label} className="flex items-center gap-1.5 text-sm">
            <span className={`size-2 rounded-xs shrink-0 ${statSolidClasses[seg.color]}`} />
            <span className="text-foreground">{seg.label}</span>
            <span className="text-muted-foreground">{seg.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// نوار امتیاز — برای فهرست موضوعات نظرسنجی به‌جای عدد خام
function ScoreBar({ title, value, max = 5, color }: { title: string; value: number; max?: number; color: StatColor }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="text-foreground truncate">{title}</span>
        <span className="text-muted-foreground shrink-0">{value}</span>
      </div>
      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
        <div className={`h-full rounded-full ${statSolidClasses[color]}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

// فهرست ردیفی آیکون‌دار — برای بلوک‌های آماری کوچک (امانات/خودرو/کارت)
function IconRowList({ rows }: { rows: { icon: LucideIcon; label: string; value: number | string; color: StatColor }[] }) {
  return (
    <div className="flex flex-col divide-y divide-border rounded-lg border border-border overflow-hidden">
      {rows.map((row) => (
        <div key={row.label} className="flex items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2 text-sm text-foreground">
            <row.icon className={`size-4 ${statTextClasses[row.color]}`} />
            {row.label}
          </div>
          <span className="text-sm font-semibold text-foreground">{row.value}</span>
        </div>
      ))}
    </div>
  )
}

export function ReportView({ eventId }: { eventId: string }) {
  const { data, isLoading } = useFinalReport(eventId)
  const { data: settingsData } = useSystemSettings()
  const { data: campaignsData } = useCampaigns(eventId)
  const saveMutation = useSaveReportSections(eventId)
  const [template, setTemplate] = useState<'management' | 'social'>('management')
  const [socialVariant, setSocialVariant] = useState<'story' | 'square'>('story')
  const [socialBgColor, setSocialBgColor] = useState(SOCIAL_BG_PRESETS[0])
  const [socialWidgets, setSocialWidgets] = useState<SocialWidgetId[]>(SOCIAL_WIDGET_DEFAULT_ORDER)
  const socialRefs = useRef<(HTMLDivElement | null)[]>([])

  const report = data?.data as { event: Record<string, unknown>; sections: Record<string, Record<string, unknown>> } | undefined
  const [sectionsOverride, setSectionsOverride] = useState<ReportSectionId[] | null>(null)

  const publicBaseUrlSet = !!settingsData?.data?.publicBaseUrl
  const latestCampaign = campaignsData?.data?.[0] ?? null

  const tenantSlug = settingsData?.data?.tenant?.slug as string | undefined
  const publicBaseUrl = settingsData?.data?.publicBaseUrl as string | undefined

  const activeSections =
    sectionsOverride ?? (report?.event?.reportSections as ReportSectionId[] | null) ?? [...REPORT_SECTION_IDS]

  function toggleSocialWidget(id: SocialWidgetId) {
    setSocialWidgets((prev) => (prev.includes(id) ? prev.filter((w) => w !== id) : [...prev, id]))
  }

  async function handleDownloadSocialPage(pageIndex: number, totalPages: number) {
    const node = socialRefs.current[pageIndex]
    if (!node) return
    const dataUrl = await toPng(node, { pixelRatio: 2 })
    const a = document.createElement('a')
    a.href = dataUrl
    a.download = totalPages > 1 ? `report-${socialVariant}-${pageIndex + 1}.png` : `report-${socialVariant}.png`
    a.click()
  }

  if (isLoading || !report) {
    return (
      <Container>
        <Skeleton className="h-96 w-full" />
      </Container>
    )
  }

  const eventSlug = (report.event.slug as string | null) ?? String(report.event.name ?? '').trim().replace(/\s+/g, '-')
  const surveyUrl = tenantSlug
    ? `${(publicBaseUrl || (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/$/, '')}/hosting/survey/${tenantSlug}?event=${encodeURIComponent(eventSlug)}`
    : ''

  const shareMessage = surveyUrl
    ? renderTemplate(settingsData?.data?.surveyShareTemplate ?? '', {
        tenantName: settingsData?.data?.venueName ?? '',
        eventName: String(report.event.name ?? ''),
        startDate: toJalali(String(report.event.startDate)),
        endDate: toJalali(String(report.event.endDate)),
        surveyUrl,
      })
    : ''

  const s = report.sections
  const availableSocialWidgets = SOCIAL_WIDGET_IDS.filter((id) => socialWidgetHasData(id, s))
  const selectedSocialWidgets = socialWidgets.filter((id) => availableSocialWidgets.includes(id))
  const socialPages = chunk(selectedSocialWidgets, SOCIAL_WIDGETS_PER_PAGE)
  const socialDim = SOCIAL_CARD_DIMENSIONS[socialVariant]

  async function handleDownloadAllSocial() {
    for (let i = 0; i < socialPages.length; i++) {
      await handleDownloadSocialPage(i, socialPages.length)
    }
  }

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
                <SurveySendDialog eventId={eventId} publicBaseUrlSet={publicBaseUrlSet} />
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

      {template === 'management' && (
        <Container>
          <div className="no-print grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-7.5 mb-5">
            <Card className="h-full">
              <CardHeader><SectionTitle icon={FileSpreadsheet} color="success" title="خروجی‌های اکسل" /></CardHeader>
              <CardContent className="flex flex-wrap gap-3">
                <Button
                  variant="outline"
                  className="flex-1 min-w-40 justify-start"
                  onClick={() => downloadReportExport(eventId, 'groups', 'groups.xlsx')}
                >
                  <FileSpreadsheet className="me-1.5 size-4 text-success" />
                  اکسل گروه‌ها
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 min-w-40 justify-start"
                  onClick={() => downloadReportExport(eventId, 'phones', 'phones.xlsx')}
                >
                  <FileSpreadsheet className="me-1.5 size-4 text-success" />
                  اکسل شماره‌ها
                </Button>
              </CardContent>
            </Card>
            <Card className="h-full">
              <CardHeader><SectionTitle icon={SlidersHorizontal} color="info" title="خروجی گزارش" /></CardHeader>
              <CardContent className="flex flex-wrap items-center gap-3">
                <SectionPicker
                  selected={activeSections}
                  onChange={setSectionsOverride}
                  saving={saveMutation.isPending}
                  onSave={() => saveMutation.mutate(activeSections)}
                />
                <Button variant="outline" className="flex-1 min-w-40 justify-start" onClick={() => window.print()}>
                  <Printer className="me-1.5 size-4 text-info" />
                  PDF / چاپ
                </Button>
              </CardContent>
            </Card>
            {surveyUrl && <QrLinkBlock title="لینک عمومی نظرسنجی" url={surveyUrl} />}
            {shareMessage && <CopyTextBlock title="متن اشتراک‌گذاری در شبکه‌های اجتماعی" text={shareMessage} />}
          </div>
        </Container>
      )}

      {template === 'social' ? (
        <Container>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 lg:gap-7.5 items-start">
            <Card className="lg:col-span-1 h-full">
              <CardHeader><SectionTitle icon={ImageDown} color="primary" title="تنظیمات خروجی اجتماعی" /></CardHeader>
              <CardContent className="space-y-5">
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-2">قالب</p>
                  <div className="flex gap-2">
                    <Button
                      variant={socialVariant === 'story' ? 'primary' : 'outline'}
                      size="sm"
                      className="flex-1"
                      onClick={() => setSocialVariant('story')}
                    >
                      استوری ۹:۱۶
                    </Button>
                    <Button
                      variant={socialVariant === 'square' ? 'primary' : 'outline'}
                      size="sm"
                      className="flex-1"
                      onClick={() => setSocialVariant('square')}
                    >
                      مربع ۱:۱
                    </Button>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-2">رنگ پس‌زمینه</p>
                  <div className="flex flex-wrap items-center gap-2">
                    {SOCIAL_BG_PRESETS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setSocialBgColor(color)}
                        aria-label={color}
                        className={`size-7 rounded-full border-2 shadow-xs ${socialBgColor === color ? 'border-foreground' : 'border-transparent'}`}
                        style={{ background: color }}
                      />
                    ))}
                    <label className="relative size-7 rounded-full overflow-hidden border border-border cursor-pointer shrink-0" title="رنگ دلخواه">
                      <input
                        type="color"
                        value={socialBgColor}
                        onChange={(e) => setSocialBgColor(e.target.value)}
                        className="absolute inset-0 size-full cursor-pointer opacity-0"
                      />
                      <span className="absolute inset-0" style={{ background: socialBgColor }} />
                    </label>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-2">
                    المان‌های نمایشی ({selectedSocialWidgets.length} مورد · {socialPages.length || 0} صفحه)
                  </p>
                  <div className="space-y-2 max-h-72 overflow-y-auto pe-1">
                    {availableSocialWidgets.map((id) => (
                      <div key={id} className="flex items-center gap-2">
                        <Checkbox
                          id={`social-widget-${id}`}
                          checked={socialWidgets.includes(id)}
                          onCheckedChange={() => toggleSocialWidget(id)}
                        />
                        <Label htmlFor={`social-widget-${id}`} className="text-sm font-normal cursor-pointer">
                          {socialWidgetLabels[id]}
                        </Label>
                      </div>
                    ))}
                    {availableSocialWidgets.length === 0 && (
                      <p className="text-sm text-muted-foreground py-2">داده‌ای برای نمایش موجود نیست.</p>
                    )}
                  </div>
                </div>

                <Button
                  variant="outline"
                  className="w-full"
                  disabled={socialPages.length === 0}
                  onClick={handleDownloadAllSocial}
                >
                  <Download className="me-1.5 size-4" />
                  دانلود همه ({socialPages.length} فایل)
                </Button>
              </CardContent>
            </Card>

            <div className="lg:col-span-2 flex flex-wrap items-start gap-6">
              {socialPages.length === 0 ? (
                <p className="text-sm text-muted-foreground py-10">حداقل یک المان را از پنل تنظیمات انتخاب کنید.</p>
              ) : (
                socialPages.map((widgetIds, pageIndex) => (
                  <div key={pageIndex} className="flex flex-col items-center gap-3 shrink-0">
                    <div
                      className="overflow-hidden rounded-lg shadow-sm ring-1 ring-border"
                      style={{ width: socialDim.w * SOCIAL_PREVIEW_SCALE, height: socialDim.h * SOCIAL_PREVIEW_SCALE }}
                    >
                      <div style={{ transform: `scale(${SOCIAL_PREVIEW_SCALE})`, transformOrigin: 'top right', width: socialDim.w, height: socialDim.h }}>
                        <SocialReportCard
                          ref={(el) => { socialRefs.current[pageIndex] = el }}
                          report={report}
                          widgetIds={widgetIds}
                          variant={socialVariant}
                          bgColor={socialBgColor}
                          orgName={settingsData?.data?.venueName}
                          venueType={settingsData?.data?.tenant?.venueType}
                          pageIndex={pageIndex}
                          pageCount={socialPages.length}
                        />
                      </div>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => handleDownloadSocialPage(pageIndex, socialPages.length)}>
                      <Download className="me-1.5 size-3.5" />
                      دانلود {socialPages.length > 1 ? `صفحه ${pageIndex + 1}` : 'PNG'}
                    </Button>
                  </div>
                ))
              )}
            </div>
          </div>
        </Container>
      ) : (
        <Container>
          {/* کارت‌های تک‌ستونه اول جمع می‌شوند تا در ۲ ستون جفت شوند؛ کارت‌های عریض (نمودار/نظرسنجی) در انتها می‌آیند تا جفت‌بندی را نشکنند و جای خالی نماند. */}
          <div id="report-print-area" className="grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-7.5">
            {activeSections.includes('overview') && s.overview && (
              <Card className="h-full">
                <CardHeader>
                  <SectionTitle icon={Users} color="primary" title={reportSectionLabels.overview} />
                  <Button variant="outline" size="sm" className="no-print" asChild>
                    <Link href={`/dashboard/hosting/guests?eventId=${eventId}`}>
                      <Users className="me-1.5 size-3.5" />
                      فهرست شرکت‌کنندگان
                    </Link>
                  </Button>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="grid grid-cols-3 gap-3">
                    <StatBox label="کل میهمانان" value={Number(s.overview.totalPersons)} icon={Users} color="primary" />
                    <StatBox label="گروه‌ها" value={Number(s.overview.groupCount)} icon={UsersRound} color="info" />
                    <StatBox label="میانگین اندازه‌ی گروه" value={Number(s.overview.avgGroupSize)} icon={UsersRound} color="secondary" />
                  </div>
                  <DonutStat
                    centerLabel="نفر"
                    centerValue={Number(s.overview.maleCount) + Number(s.overview.femaleCount)}
                    segments={[
                      { label: 'آقایان', value: Number(s.overview.maleCount), color: 'primary' },
                      { label: 'خانم‌ها', value: Number(s.overview.femaleCount), color: 'warning' },
                    ]}
                  />
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">رده‌ی سنی</p>
                    <SegmentedBar
                      segments={[
                        { label: 'بالای ۱۰ سال', value: Number(s.overview.over10Count), color: 'success' },
                        { label: 'زیر ۱۰ سال', value: Number(s.overview.under10Count), color: 'info' },
                      ]}
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            {activeSections.includes('funnel') && s.funnel && (
              <Card className="h-full">
                <CardHeader><SectionTitle icon={Filter} color="info" title={reportSectionLabels.funnel} /></CardHeader>
                <CardContent className="flex flex-col sm:flex-row items-center gap-6">
                  <RadialGauge value={Number(s.funnel.conversionRate)} label="نرخ تبدیل" color="info" />
                  <div className="flex-1 w-full min-w-0 grid grid-cols-2 gap-3">
                    <StatBox label="ثبت‌نام آنلاین" value={Number(s.funnel.onlineRegistered)} icon={ClipboardList} color="secondary" />
                    <StatBox label="آمدند" value={Number(s.funnel.onlineCame)} icon={Users} color="success" />
                    <StatBox label="نیامدند" value={Number(s.funnel.onlineNoShow)} icon={Users} color="destructive" />
                    <StatBox label="پذیرش حضوری" value={Number(s.funnel.inPersonCount)} icon={Users} color="primary" />
                  </div>
                </CardContent>
                {Number(s.funnel.cancelledCount) > 0 && (
                  <div className="px-5 pb-5 text-xs text-muted-foreground">لغوشده: {Number(s.funnel.cancelledCount)} نفر</div>
                )}
              </Card>
            )}

            {activeSections.includes('presence') && s.presence && (
              <Card className="h-full">
                <CardHeader><SectionTitle icon={Clock} color="success" title={reportSectionLabels.presence} /></CardHeader>
                <CardContent className="space-y-5">
                  <div className="grid grid-cols-3 gap-3">
                    <StatBox label="ورود" value={Number(s.presence.inCount)} icon={Activity} color="success" />
                    <StatBox label="خروج" value={Number(s.presence.outCount)} icon={Activity} color="destructive" />
                    <StatBox label="پیک هم‌زمان" value={Number(s.presence.peakCount)} hint={s.presence.peakAt ? toJalali(String(s.presence.peakAt)) : undefined} icon={Users} color="primary" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">بازه‌ی اقامت</p>
                    <SegmentedBar
                      segments={[
                        { label: 'نیم‌روز', value: (s.presence.stayBuckets as { halfDay: number }).halfDay, color: 'info' },
                        { label: 'یک‌روز', value: (s.presence.stayBuckets as { oneDay: number }).oneDay, color: 'primary' },
                        { label: 'چندروزه', value: (s.presence.stayBuckets as { multiDay: number }).multiDay, color: 'warning' },
                      ]}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    میانگین مدت حضور: {String(s.presence.avgPresenceHours)} ساعت · خروج موقت: {Number(s.presence.tempExitCount)} نفر (میانگین {String(s.presence.avgTempExitHours)} ساعت)
                  </p>
                </CardContent>
              </Card>
            )}

            {activeSections.includes('meals') && s.meals && (
              <Card className="h-full">
                <CardHeader><SectionTitle icon={Utensils} color="warning" title={reportSectionLabels.meals} /></CardHeader>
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
              <Card className="h-full">
                <CardHeader><SectionTitle icon={MapPin} color="secondary" title={reportSectionLabels.geo} /></CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">استان‌های پرورودی</p>
                    <RankedList
                      items={(s.geo.topProvinces as { name: string; count: number }[]).map((p) => ({ title: p.name, value: p.count }))}
                      positiveIcon={MapPin}
                      negativeIcon={MapPin}
                      color="secondary"
                    />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">شهرهای پرورودی</p>
                    <RankedList
                      items={(s.geo.topCities as { name: string; count: number }[]).map((c) => ({ title: c.name, value: c.count }))}
                      positiveIcon={MapPin}
                      negativeIcon={MapPin}
                      color="secondary"
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            {(activeSections.includes('deposits') || activeSections.includes('vehicles') || activeSections.includes('cards')) && (
              <Card className="h-full">
                <CardHeader><SectionTitle icon={Package} color="info" title="امانات، خودرو و کارت‌ها" /></CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {activeSections.includes('deposits') && s.deposits && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-2">{reportSectionLabels.deposits}</p>
                      <IconRowList
                        rows={[
                          { icon: Package, label: 'ثبت‌شده', value: Number(s.deposits.storedCount), color: 'info' },
                          { icon: Package, label: 'برگشتی', value: Number(s.deposits.returnedCount), color: 'success' },
                          { icon: Package, label: 'تعداد اقلام', value: Number(s.deposits.itemsCount), color: 'secondary' },
                        ]}
                      />
                    </div>
                  )}
                  {activeSections.includes('vehicles') && s.vehicles && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-2">{reportSectionLabels.vehicles}</p>
                      <IconRowList
                        rows={[
                          { icon: Car, label: 'خودرو', value: Number(s.vehicles.carCount), color: 'primary' },
                          { icon: Car, label: 'موتورسیکلت', value: Number(s.vehicles.motorcycleCount), color: 'secondary' },
                        ]}
                      />
                    </div>
                  )}
                  {activeSections.includes('cards') && s.cards && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-2">{reportSectionLabels.cards}</p>
                      <IconRowList
                        rows={[
                          { icon: CreditCard, label: 'فعال', value: Number(s.cards.assignedCount), color: 'success' },
                          { icon: CreditCard, label: 'مفقود', value: Number(s.cards.lostCount), color: 'destructive' },
                          { icon: CreditCard, label: 'تحویل‌شده', value: Number(s.cards.returnedCount), color: 'secondary' },
                        ]}
                      />
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {activeSections.includes('repeatGuests') && s.repeatGuests && (
              <Card className="h-full">
                <CardHeader><SectionTitle icon={Repeat} color="secondary" title={reportSectionLabels.repeatGuests} /></CardHeader>
                <CardContent>
                  <StatBox label="میهمانان تکراری" value={Number(s.repeatGuests.repeatCount)} icon={Repeat} color="secondary" />
                </CardContent>
              </Card>
            )}

            {activeSections.includes('traffic') && s.traffic && (
              <Card className="lg:col-span-2">
                <CardHeader><SectionTitle icon={Activity} color="info" title={reportSectionLabels.traffic} /></CardHeader>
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

            {activeSections.includes('survey') && s.survey && (
              <Card className="lg:col-span-2">
                <CardHeader><SectionTitle icon={Star} color="warning" title={reportSectionLabels.survey} /></CardHeader>
                <CardContent className="space-y-5">
                  <div className="flex flex-col sm:flex-row items-center gap-6">
                    <RadialGauge value={Number(s.survey.participationRate)} label="نرخ مشارکت" color="warning" />
                    <div className="flex-1 w-full min-w-0 grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <StatBox label="پاسخ‌ها" value={Number(s.survey.responseCount)} hint={`از ${s.survey.eligibleCount} نفر واجد`} icon={Users} color="info" />
                      <StatBox label="میانگین رضایت" value={Number(s.survey.avgOverallScore)} icon={Star} color="warning" />
                      <StatBox label="NPS" value={Number(s.survey.avgNpsScore)} icon={Activity} color="primary" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
                    <div className="space-y-3">
                      <p className="text-xs font-medium text-muted-foreground">بهترین موضوعات</p>
                      {(s.survey.topTopics as { title: string; average: number }[]).map((t) => (
                        <ScoreBar key={t.title} title={t.title} value={t.average} color="success" />
                      ))}
                    </div>
                    <div className="space-y-3">
                      <p className="text-xs font-medium text-muted-foreground">ضعیف‌ترین موضوعات</p>
                      {(s.survey.bottomTopics as { title: string; average: number }[]).map((t) => (
                        <ScoreBar key={t.title} title={t.title} value={t.average} color="destructive" />
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="no-print lg:col-span-2">
              <CampaignFunnel campaignId={latestCampaign?.id ?? null} />
            </div>

            {activeSections.includes('issues') && (
              <div className="no-print lg:col-span-2">
                <IssuesPanel eventId={eventId} />
              </div>
            )}
          </div>
        </Container>
      )}
    </>
  )
}
