import { createContext, forwardRef, useContext, type ComponentType, type ReactNode } from 'react'
import { PieChart, Pie, Cell, RadialBarChart, RadialBar, PolarAngleAxis } from 'recharts'
import { Landmark, Building2, Hotel, Home, Tent, CircleHelp, type LucideProps } from 'lucide-react'
import { toJalali } from '@atlas/persian-date'
import { venueTypeLabels } from '@/bonyad/lib/hosting/constants/tenant'
import { socialWidgetLabels, type SocialWidgetId } from '@/bonyad/lib/hosting/constants/report'

const VENUE_TYPE_ICONS: Record<string, ComponentType<LucideProps>> = {
  MOSQUE: Landmark,
  HOSSEINIEH: Building2,
  HOTEL: Hotel,
  GUESTHOUSE: Home,
  MOWKEB: Tent,
  OTHER: CircleHelp,
}

export type ReportData = {
  event: Record<string, unknown>
  sections: Record<string, Record<string, unknown>>
}

type Tone = 'light' | 'dark'

const TONE_STYLES = {
  dark: {
    text: '#ffffff',
    panel: 'bg-white/15',
    track: 'bg-white/20',
    accent: ['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.5)', 'rgba(255,255,255,0.28)'],
  },
  light: {
    text: '#18181b',
    panel: 'bg-black/[0.06] border border-black/10',
    track: 'bg-black/10',
    accent: ['rgba(24,24,27,0.9)', 'rgba(24,24,27,0.5)', 'rgba(24,24,27,0.25)'],
  },
} as const satisfies Record<Tone, { text: string; panel: string; track: string; accent: string[] }>

const ToneContext = createContext<Tone>('dark')
function useTone() {
  return TONE_STYLES[useContext(ToneContext)]
}

function hexToRgbTuple(hex: string): [number, number, number] {
  let h = hex.replace('#', '')
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  const num = parseInt(h, 16) || 0
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255]
}

/** روشن/تیره بودن رنگ پس‌زمینه را با فرمول YIQ تخمین می‌زند تا رنگ متن خودکار انتخاب شود. */
export function getColorTone(hex: string): Tone {
  const [r, g, b] = hexToRgbTuple(hex)
  const yiq = (r * 299 + g * 587 + b * 114) / 1000
  return yiq >= 150 ? 'light' : 'dark'
}

function shadeColor(hex: string, percent: number): string {
  const [r, g, b] = hexToRgbTuple(hex)
  const target = percent < 0 ? 0 : 255
  const p = Math.abs(percent) / 100
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)))
  return `rgb(${clamp(r + (target - r) * p)}, ${clamp(g + (target - g) * p)}, ${clamp(b + (target - b) * p)})`
}

/** آیا داده‌ی لازم برای این ویجت در گزارش موجود است؟ برای فیلتر کردن گزینه‌های قابل‌انتخاب در پنل تنظیمات. */
export function socialWidgetHasData(id: SocialWidgetId, s: ReportData['sections']): boolean {
  switch (id) {
    case 'totals':
    case 'gender':
    case 'ageGroup':
      return !!s.overview
    case 'funnelRate':
      return !!s.funnel
    case 'presenceAvg':
    case 'stayBuckets':
      return !!s.presence
    case 'mealsTotal':
      return !!s.meals
    case 'geoTop':
      return !!s.geo && ((s.geo.topProvinces as unknown[] | undefined)?.length ?? 0) > 0
    case 'surveyScore':
    case 'surveyParticipation':
      return !!s.survey
    case 'logistics':
      return !!(s.deposits || s.vehicles || s.cards)
    case 'repeatGuests':
      return !!s.repeatGuests
    default:
      return false
  }
}

function GlassCell({ title, children }: { title: string; children: ReactNode }) {
  const tone = useTone()
  return (
    <div className={`rounded-2xl ${tone.panel} p-4 flex flex-col items-center justify-center gap-2 text-center min-h-[130px]`}>
      <p className="text-2xs font-semibold uppercase tracking-wide opacity-70">{title}</p>
      {children}
    </div>
  )
}

function GlassStat({ value, label }: { value: number | string; label: string }) {
  return (
    <>
      <p className="text-3xl font-bold leading-none">{value}</p>
      <p className="text-xs opacity-80">{label}</p>
    </>
  )
}

function GlassDonut({ segments, centerValue }: { segments: { label: string; value: number }[]; centerValue: number | string }) {
  const tone = useTone()
  const total = segments.reduce((sum, seg) => sum + seg.value, 0)
  const data = segments.map((seg, i) => ({ name: seg.label, value: seg.value || 0.0001, fill: tone.accent[i % tone.accent.length] }))
  return (
    <>
      <div className="relative" style={{ width: 92, height: 92 }}>
        <PieChart width={92} height={92}>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={28} outerRadius={44} paddingAngle={total ? 3 : 0} strokeWidth={0}>
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.fill} />
            ))}
          </Pie>
        </PieChart>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-sm font-bold">{centerValue}</span>
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
        {segments.map((seg) => (
          <span key={seg.label} className="text-2xs opacity-80">{seg.label}: {seg.value}</span>
        ))}
      </div>
    </>
  )
}

function GlassGauge({ value }: { value: number }) {
  const tone = useTone()
  const clamped = Math.max(0, Math.min(100, value || 0))
  const data = [{ name: 'v', value: clamped, fill: tone.accent[0] }]
  return (
    <div className="relative" style={{ width: 84, height: 84 }}>
      <RadialBarChart width={84} height={84} innerRadius="65%" outerRadius="100%" data={data} startAngle={90} endAngle={-270} barSize={9}>
        <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
        <RadialBar dataKey="value" cornerRadius={5} />
      </RadialBarChart>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-sm font-bold">{clamped}%</span>
      </div>
    </div>
  )
}

function GlassSegmented({ segments }: { segments: { label: string; value: number }[] }) {
  const tone = useTone()
  const total = segments.reduce((sum, seg) => sum + seg.value, 0) || 1
  return (
    <div className="w-full flex flex-col gap-2">
      <div className={`flex items-center gap-0.5 h-2 rounded-full overflow-hidden ${tone.track}`}>
        {segments.map((seg, i) => (
          <div
            key={seg.label}
            className="h-full"
            style={{ width: `${(seg.value / total) * 100}%`, background: tone.accent[i % tone.accent.length] }}
          />
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-x-3 gap-y-0.5">
        {segments.map((seg) => (
          <span key={seg.label} className="text-2xs opacity-80">{seg.label}: {seg.value}</span>
        ))}
      </div>
    </div>
  )
}

function GlassList({ items }: { items: { name: string; count: number }[] }) {
  return (
    <div className="w-full flex flex-col gap-1.5">
      {items.slice(0, 3).map((item) => (
        <div key={item.name} className="flex items-center justify-between text-xs">
          <span className="opacity-90">{item.name}</span>
          <span className="font-semibold">{item.count}</span>
        </div>
      ))}
    </div>
  )
}

function GlassRows({ rows }: { rows: { label: string; value: number }[] }) {
  return (
    <div className="w-full flex flex-col gap-1.5">
      {rows.map((row) => (
        <div key={row.label} className="flex items-center justify-between text-xs">
          <span className="opacity-90">{row.label}</span>
          <span className="font-semibold">{row.value}</span>
        </div>
      ))}
    </div>
  )
}

function renderWidget(id: SocialWidgetId, s: ReportData['sections']): ReactNode {
  switch (id) {
    case 'totals': {
      const o = s.overview as { totalPersons: number; groupCount: number }
      return (
        <div className="grid grid-cols-2 gap-3 w-full">
          <div><p className="text-2xl font-bold leading-none">{o.totalPersons}</p><p className="text-2xs opacity-80 mt-1">میهمان</p></div>
          <div><p className="text-2xl font-bold leading-none">{o.groupCount}</p><p className="text-2xs opacity-80 mt-1">گروه</p></div>
        </div>
      )
    }
    case 'gender': {
      const o = s.overview as { maleCount: number; femaleCount: number }
      return <GlassDonut centerValue={o.maleCount + o.femaleCount} segments={[{ label: 'آقایان', value: o.maleCount }, { label: 'خانم‌ها', value: o.femaleCount }]} />
    }
    case 'ageGroup': {
      const o = s.overview as { over10Count: number; under10Count: number }
      return <GlassSegmented segments={[{ label: 'بالای ۱۰', value: o.over10Count }, { label: 'زیر ۱۰', value: o.under10Count }]} />
    }
    case 'funnelRate': {
      const f = s.funnel as { conversionRate: number }
      return <GlassGauge value={f.conversionRate} />
    }
    case 'presenceAvg': {
      const p = s.presence as { avgPresenceHours: number }
      return <GlassStat value={p.avgPresenceHours} label="ساعت" />
    }
    case 'stayBuckets': {
      const buckets = (s.presence as { stayBuckets: { halfDay: number; oneDay: number; multiDay: number } }).stayBuckets
      return <GlassSegmented segments={[{ label: 'نیم‌روز', value: buckets.halfDay }, { label: 'یک‌روز', value: buckets.oneDay }, { label: 'چندروزه', value: buckets.multiDay }]} />
    }
    case 'mealsTotal': {
      const m = s.meals as { total: number }
      return <GlassStat value={m.total} label="نفر-وعده" />
    }
    case 'geoTop': {
      const provinces = (s.geo as { topProvinces: { name: string; count: number }[] }).topProvinces
      return <GlassList items={provinces} />
    }
    case 'surveyScore': {
      const sv = s.survey as { avgOverallScore: number }
      return <GlassStat value={sv.avgOverallScore || '—'} label="از ۵" />
    }
    case 'surveyParticipation': {
      const sv = s.survey as { participationRate: number }
      return <GlassGauge value={sv.participationRate} />
    }
    case 'logistics': {
      const rows: { label: string; value: number }[] = []
      if (s.deposits) rows.push({ label: 'امانات ثبت‌شده', value: Number((s.deposits as { storedCount: number }).storedCount) })
      if (s.vehicles) rows.push({ label: 'خودرو', value: Number((s.vehicles as { carCount: number }).carCount) })
      if (s.cards) rows.push({ label: 'کارت فعال', value: Number((s.cards as { assignedCount: number }).assignedCount) })
      return <GlassRows rows={rows} />
    }
    case 'repeatGuests': {
      const r = s.repeatGuests as { repeatCount: number }
      return <GlassStat value={r.repeatCount} label="نفر" />
    }
    default:
      return null
  }
}

/** کارت اجتماعی — پس‌زمینه‌ی رنگی قابل‌انتخاب کاربر (با کنتراست خودکار متن)، اعداد درشت، ویجت‌های قابل‌انتخاب (بدون بخش‌های مدیریتی مثل issues). */
export const SocialReportCard = forwardRef<
  HTMLDivElement,
  {
    report: ReportData
    widgetIds: SocialWidgetId[]
    variant: 'story' | 'square'
    bgColor: string
    orgName?: string
    venueType?: string
    pageIndex?: number
    pageCount?: number
  }
>(function SocialReportCard({ report, widgetIds, variant, bgColor, orgName, venueType, pageIndex, pageCount }, ref) {
  const s = report.sections
  const tone = getColorTone(bgColor)
  const VenueIcon = venueType ? VENUE_TYPE_ICONS[venueType] : undefined

  return (
    <div
      ref={ref}
      className={
        variant === 'story'
          ? 'w-[540px] h-[960px] p-10 flex flex-col justify-between'
          : 'w-[720px] h-[720px] p-10 flex flex-col justify-between'
      }
      style={{ background: `linear-gradient(160deg, ${bgColor}, ${shadeColor(bgColor, -14)})`, color: TONE_STYLES[tone].text }}
    >
      <ToneContext.Provider value={tone}>
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm opacity-80">گزارش دوره</p>
            {VenueIcon && venueType && (
              <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${TONE_STYLES[tone].panel}`}>
                <VenueIcon className="size-3.5" />
                {venueTypeLabels[venueType] ?? venueType}
              </span>
            )}
          </div>
          <h1 className="text-3xl font-bold">{String(report.event.name)}</h1>
          {orgName && <p className="text-base font-medium opacity-90">{orgName}</p>}
          <p className="text-sm opacity-80">
            {toJalali(String(report.event.startDate))} تا {toJalali(String(report.event.endDate))}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {widgetIds.map((id) => (
            <GlassCell key={id} title={socialWidgetLabels[id]}>{renderWidget(id, s)}</GlassCell>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 text-xs opacity-70">
          <span>میزبان · نواندیشان توسعه و پردازش داده اطلس</span>
          {pageCount && pageCount > 1 && <span>صفحه {(pageIndex ?? 0) + 1} از {pageCount}</span>}
        </div>
      </ToneContext.Provider>
    </div>
  )
})
