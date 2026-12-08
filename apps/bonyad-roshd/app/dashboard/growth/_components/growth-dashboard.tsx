'use client'

import { useMemo } from 'react'
import {
  SAMPLE_GROWTH,
  levelInfoFromXp,
  currentStreak,
  longestStreak,
  nextMilestone,
  weekdayShortFa,
  grouped,
  XP_KIND_LABELS,
  type PersonalGrowth,
  type XpKind,
} from '@/lib/growth/personal-growth'

const SOURCE_COLORS = ['#10b981', '#22d3ee', '#f59e0b', '#f87171'] // emerald, aqua, gold, coral

function fa(n: number): string {
  return n.toLocaleString('fa-IR')
}

function Ring({ progress, level }: { progress: number; level: number }) {
  const size = 124
  const w = 11
  const r = (size - w) / 2
  const c = 2 * Math.PI * r
  const dash = c * Math.min(1, Math.max(0, progress))
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={w} className="text-foreground/10" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="url(#ringGrad)"
        strokeWidth={w}
        strokeLinecap="round"
        strokeDasharray={`${dash} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <defs>
        <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#10b981" />
          <stop offset="50%" stopColor="#22d3ee" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <text x={size / 2} y={size / 2 - 6} textAnchor="middle" className="fill-muted-foreground" style={{ fontSize: 11 }}>
        سطح
      </text>
      <text x={size / 2} y={size / 2 + 26} textAnchor="middle" className="fill-foreground" style={{ fontSize: 34, fontWeight: 900 }}>
        {fa(level)}
      </text>
    </svg>
  )
}

function Donut({ values, total }: { values: number[]; total: number }) {
  const size = 120
  const stroke = 16
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  let offset = -Math.PI / 2
  const arcs = values.map((v, i) => {
    if (v <= 0 || total <= 0) return null
    const sweep = (2 * Math.PI * v) / total
    const dash = (sweep / (2 * Math.PI)) * c
    const gap = c - dash
    const el = (
      <circle
        key={i}
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={SOURCE_COLORS[i]}
        strokeWidth={stroke}
        strokeDasharray={`${dash} ${gap}`}
        transform={`rotate(${(offset * 180) / Math.PI} ${size / 2} ${size / 2})`}
      />
    )
    offset += sweep
    return el
  })
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-foreground/10" />
      {arcs}
      <text x={size / 2} y={size / 2 + 6} textAnchor="middle" className="fill-foreground" style={{ fontSize: 17, fontWeight: 900 }}>
        {fa(total)}
      </text>
    </svg>
  )
}

function Head({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-2.5 px-5 pt-6 pb-2.5">
      <span className="h-[18px] w-1 rounded-full bg-gradient-to-b from-amber-400 to-rose-400" />
      <h2 className="text-base font-extrabold">{title}</h2>
    </div>
  )
}

function GlassCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-border bg-card/60 backdrop-blur p-4 sm:p-5 shadow-sm ${className}`}>{children}</div>
  )
}

export default function GrowthDashboard() {
  const g: PersonalGrowth = SAMPLE_GROWTH
  const lv = levelInfoFromXp(g.totalXp + g.bonus)
  const streak = currentStreak(g.readingDays, g.today)
  const longest = longestStreak(g.readingDays)
  const nm = nextMilestone(streak)

  const maxV = g.last14.reduce((m, d) => (d.points > m ? d.points : m), 0)

  const kinds: XpKind[] = ['dailyReading', 'challengeDay', 'content', 'other']
  const values = kinds.map((k) => (g.bySource[k] ?? 0) + (k === 'other' ? g.bonus : 0))
  const sourcesTotal = values.reduce((a, b) => a + b, 0)

  const tiles1 = [
    { icon: '🔥', value: fa(longest), label: 'طولانی‌ترین پیوستگی' },
    { icon: '⚡', value: fa(g.maxDayPoints), label: 'پرامتیازترین روز' },
    { icon: '📖', value: fa(g.readingDays.size), label: 'روزهای مطالعه' },
  ]
  const tiles2 = [
    { icon: '📝', value: fa(g.notes), label: 'یادداشت' },
    { icon: '💬', value: fa(g.quotes), label: 'نقل‌قول' },
    { icon: '✨', value: fa(g.otherPosts), label: 'سایر' },
  ]

  return (
    <div className="flex flex-col gap-4 pb-10">
      {/* Hero */}
      <GlassCard>
        <div className="flex flex-col sm:flex-row items-center gap-5">
          <Ring progress={lv.progress} level={lv.level} />
          <div className="flex-1 text-center sm:text-start">
            <p className="text-xs text-muted-foreground">کل امتیاز رشدانه</p>
            <p className="text-3xl sm:text-4xl font-black text-amber-500">{grouped(g.totalXp + g.bonus)}</p>
            <p className="text-sm text-muted-foreground mt-1">{fa(lv.remaining)} امتیاز تا سطح {fa(lv.level + 1)}</p>
            <span className="inline-block mt-2 rounded-full bg-foreground/10 px-3 py-1 text-xs">
              {fa(lv.inLevel)} / {fa(lv.needed)}
            </span>
          </div>
        </div>
      </GlassCard>

      {/* Roshdaneh report */}
      <GlassCard>
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <div className="size-[88px] shrink-0 rounded-full border-8 border-emerald-500/30 flex items-center justify-center">
            <span className="text-xl font-black text-emerald-500">{fa(78)}</span>
          </div>
          <div className="flex-1 text-center sm:text-start">
            <p className="text-sm font-extrabold">کارنامهٔ هفتگی</p>
            <p className="text-xs text-muted-foreground mt-1">خوب و پیوسته</p>
            <div className="flex flex-wrap gap-2 mt-2 justify-center sm:justify-start">
              <span className="rounded-full bg-foreground/10 px-2.5 py-0.5 text-xs">{fa(g.recent.length + 4)} فعالیت</span>
              <span className="rounded-full bg-foreground/10 px-2.5 py-0.5 text-xs">{grouped(g.totalXp + g.bonus)} امتیاز کل</span>
              <span className="rounded-full bg-foreground/10 px-2.5 py-0.5 text-xs">{fa(2)} ثبت مربی</span>
            </div>
            <p className="text-xs text-muted-foreground mt-2">سطح {fa(lv.level)} • {fa(lv.remaining)} امتیاز تا سطح بعد</p>
          </div>
        </div>
      </GlassCard>

      {/* Calendar */}
      <Head title="تقویم مطالعاتی" />
      <GlassCard>
        <div className="flex items-center gap-2 mb-4">
          <span className="text-2xl">🔥</span>
          <span className="text-base font-extrabold">{fa(streak)} روز پیوسته</span>
          <span className="ms-auto text-xs text-muted-foreground">
            {nm != null ? `نقطهٔ عطف بعدی: ${fa(nm)} روز` : ''}
          </span>
        </div>
        {[0, 1].map((row) => (
          <div key={row} className="flex gap-1.5 sm:gap-2 mb-3 last:mb-0">
            {g.last14.slice(row * 7, row * 7 + 7).map((d, i) => {
              const key = `${d.date.getFullYear()}-${String(d.date.getMonth() + 1).padStart(2, '0')}-${String(d.date.getDate()).padStart(2, '0')}`
              const logged = g.readingDays.has(key)
              const isToday = key === g.today
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-[10px] text-muted-foreground">{weekdayShortFa(d.date)}</span>
                  <div
                    className={`size-8 sm:size-9 rounded-full flex items-center justify-center text-xs font-bold border ${
                      logged
                        ? 'bg-gradient-to-br from-emerald-500 to-cyan-500 text-white shadow-lg shadow-emerald-500/30 border-transparent'
                        : 'bg-foreground/5 text-muted-foreground border-foreground/20'
                    } ${isToday ? 'ring-2 ring-amber-400' : ''}`}
                  >
                    {fa(d.date.getDate())}
                  </div>
                </div>
              )
            })}
          </div>
        ))}
      </GlassCard>

      {/* Chart */}
      <Head title="امتیاز ۱۴ روز اخیر" />
      <GlassCard>
        <div className="flex items-end gap-1 h-44 mb-4">
          {g.last14.map((d, i) => {
            const h = maxV === 0 ? 0.02 : Math.max(0.02, Math.min(1, d.points / maxV))
            return (
              <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full">
                <span className="text-[9px] text-muted-foreground h-3">{d.points > 0 ? fa(d.points) : ''}</span>
                <div className="flex-1 w-full flex items-end justify-center">
                  <div
                    className={`w-[62%] rounded-md transition-all ${
                      d.points > 0
                        ? i === g.last14.length - 1
                          ? 'bg-gradient-to-t from-rose-500 to-amber-400'
                          : 'bg-gradient-to-t from-emerald-500 to-cyan-400'
                        : 'bg-foreground/10'
                    }`}
                    style={{ height: `${h * 100}%` }}
                  />
                </div>
                <span className="text-[10px] text-muted-foreground">{weekdayShortFa(d.date)}</span>
              </div>
            )
          })}
        </div>
        <div className="flex">
          <div className="flex-1 text-center">
            <p className="text-lg font-black text-amber-500">{fa(g.last14.reduce((a, d) => a + d.points, 0))}</p>
            <p className="text-[11px] text-muted-foreground">مجموع این ۱۴ روز</p>
          </div>
          <div className="flex-1 text-center">
            <p className="text-lg font-black text-amber-500">{fa(g.last14.reduce((m, d) => (d.points > m ? d.points : m), 0))}</p>
            <p className="text-[11px] text-muted-foreground">پرامتیازترین روز</p>
          </div>
        </div>
      </GlassCard>

      {/* Sources */}
      <Head title="این امتیازها از کجا آمد؟" />
      <GlassCard>
        <div className="flex flex-col sm:flex-row items-center gap-5">
          <div className="relative">
            <Donut values={values} total={sourcesTotal} />
          </div>
          <div className="flex-1 w-full space-y-2.5">
            {kinds.map((k, i) => (
              <div key={k} className="flex items-center gap-2.5">
                <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: SOURCE_COLORS[i], boxShadow: `0 0 8px ${SOURCE_COLORS[i]}` }} />
                <span className="flex-1 text-sm">{XP_KIND_LABELS[k]}</span>
                <span className="text-sm text-muted-foreground">{fa(values[i])}</span>
              </div>
            ))}
          </div>
        </div>
      </GlassCard>

      {/* Record tiles */}
      <Head title="رکوردهای شخصی" />
      <div className="grid grid-cols-3 gap-2.5 px-4">
        {tiles1.map((t, i) => (
          <GlassCard key={i} className="!p-3 text-center">
            <div className="text-2xl mb-1 bg-gradient-to-br from-amber-400 to-rose-500 bg-clip-text text-transparent">{t.icon}</div>
            <p className="text-lg font-black">{t.value}</p>
            <p className="text-[10px] text-muted-foreground leading-tight">{t.label}</p>
          </GlassCard>
        ))}
      </div>

      {/* Contribution tiles */}
      <Head title="مشارکت‌های شما" />
      <div className="grid grid-cols-3 gap-2.5 px-4">
        {tiles2.map((t, i) => (
          <GlassCard key={i} className="!p-3 text-center">
            <div className="text-2xl mb-1 bg-gradient-to-br from-amber-400 to-rose-500 bg-clip-text text-transparent">{t.icon}</div>
            <p className="text-lg font-black">{t.value}</p>
            <p className="text-[10px] text-muted-foreground leading-tight">{t.label}</p>
          </GlassCard>
        ))}
      </div>

      {/* History */}
      <Head title="تاریخچه امتیاز" />
      <GlassCard>
        {g.recent.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-6">هنوز امتیازی ثبت نشده است. با «گزارش مطالعه» شروع کنید.</p>
        ) : (
          <div className="divide-y divide-border">
            {g.recent.map((e, i) => (
              <div key={i} className="flex items-center gap-3 py-3">
                <span className="size-2 rounded-full shrink-0" style={{ backgroundColor: SOURCE_COLORS[['dailyReading', 'challengeDay', 'content', 'other'].indexOf(e.kind)] }} />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm">{XP_KIND_LABELS[e.kind]}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {e.at.getHours().toString().padStart(2, '0')}:{e.at.getMinutes().toString().padStart(2, '0')} | {e.at.getFullYear()}/{String(e.at.getMonth() + 1).padStart(2, '0')}/{String(e.at.getDate()).padStart(2, '0')}
                  </p>
                </div>
                <span className="text-sm font-extrabold text-amber-500">+{fa(e.points)} امتیاز</span>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  )
}