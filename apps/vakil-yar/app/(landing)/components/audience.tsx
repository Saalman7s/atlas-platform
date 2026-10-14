'use client'

// بخش دوم لندینگ — «همه‌ی ماژول‌ها، برای هر نقش» (۱۴۰۵/۰۷/۲۲، خواسته‌ی سعید). جای دو بخش
// قبلی «انتخاب مخاطب» و «امکانات» را گرفت (هر دو در _archive/). الگو: بخش
// «All apps, AI Agents, and humans» ی clickup.com — شبکه‌ی خانه‌خانه با خط ۱px، چهار کاشی
// بزرگ وسط و لبه‌های محو. این‌جا کاشی‌های وسط چهار مخاطب‌اند؛ با انتخاب هر کدام ماژول‌هایش
// روشن و بقیه کم‌رنگ می‌شوند — همیشه با همه‌ی امکاناتش، چه پایه چه کیف‌پولی
// (طرح «وکیل حرفه‌ای» ۱۴۰۵/۰۷/۲۲ حذف شد و خدماتش از کیف پول کسر می‌شود؛ کلید طرح هم برداشته شد). داده و قاعده‌ی «به‌زودی» در audience-modules.ts است.
// لنگر #features همین‌جاست — هیرو، هدر و فوتر به آن لینک دارند.
import { useState, type CSSProperties } from 'react'
import { branding } from '@/config/branding'
import { AUDIENCES, MODULES, isLit, type AudienceKey } from './audience-modules'
import { AUDIENCE_PREVIEW } from './audience-previews'

const fa = (n: number) => n.toLocaleString('fa-IR')

// جای چهار کاشی مخاطب (هر کدام ۲×۲ خانه، مثل ClickUp): موبایل ۴ ستون (تمام‌عرض، بعد از دو
// ردیف ماژول)، تبلت ۶ ستون، دسکتاپ ۱۰ ستون (وسط). بقیه را grid-flow-dense دورشان پر می‌کند.
// گوشه‌ی داخلی هر کاشی (رو به مرکز چهارتایی) گرد است و لوزی وسط روی همان تقاطع می‌نشیند.
const PLACEMENT: Record<AudienceKey, string> = {
  TRAINEE: 'col-start-1 row-start-3 md:col-start-2 md:row-start-2 lg:col-start-4 lg:row-start-2 rounded-ee-xl',
  INDEPENDENT: 'col-start-3 row-start-3 md:col-start-4 md:row-start-2 lg:col-start-6 lg:row-start-2 rounded-es-xl',
  SUPERVISOR: 'col-start-1 row-start-5 md:col-start-2 md:row-start-4 lg:col-start-4 lg:row-start-4 rounded-se-xl',
  ORG: 'col-start-3 row-start-5 md:col-start-4 md:row-start-4 lg:col-start-6 lg:row-start-4 rounded-ss-xl',
}
// هاله‌ی محو بالای هر کاشی مخاطب — جای لکه‌های رنگی تار ClickUp. کرم نه (سعید: «بی‌روح»).
const GLOW: Record<AudienceKey, string> = {
  TRAINEE: 'var(--lk-gold)',
  INDEPENDENT: 'var(--lk-teal)',
  SUPERVISOR: 'var(--lk-ink)',
  ORG: 'var(--lk-teal)',
}

const COLS = 'grid-cols-4 md:grid-cols-6 lg:grid-cols-10'
// کم‌رنگ کردن فقط روی آیکون و متن است، نه opacity کل کاشی — وگرنه زمینه‌ی line (خط‌ها) از زیرش
// پیدا می‌شود و کاشی خاکستری-کرم می‌شود.
// خانه‌ی i ام یک ردیف: موبایل ۴، تبلت ۶، دسکتاپ ۱۰ خانه
const rowCellVisibility = (i: number) => (i >= 6 ? 'hidden lg:block' : i >= 4 ? 'hidden md:block' : '')

// ردیف خالی بالا و پایین شبکه — مثل ClickUp، خانه‌ها از بالا و پایین ادامه دارند و محو می‌شوند
function FillerRow() {
  return (
    <div className={`grid gap-px ${COLS}`} aria-hidden>
      {Array.from({ length: 10 }, (_, i) => (
        <div key={i} className={`aspect-[1.1] bg-[var(--lk-paper)] ${rowCellVisibility(i)}`} />
      ))}
    </div>
  )
}

export function AudienceSection() {
  const [active, setActive] = useState<AudienceKey | null>(null)

  return (
    <section id="features" className="scroll-mt-20 overflow-hidden bg-[var(--lk-paper)] pt-20 pb-6 md:pt-28 md:pb-10">
      <div className="container mx-auto max-w-6xl px-4">
        <h2 className="mb-4 text-center text-3xl font-extrabold leading-[1.3] text-[var(--lk-ink)] md:text-5xl">
          همه‌ی ابزارهای دفتر وکالت،
          <br />
          <span className="text-[var(--lk-ink-muted)]/80">برای هر نقش در {branding.shortName}</span>
        </h2>
        <p className="mx-auto max-w-2xl text-center text-lg text-[var(--lk-ink-muted)]">
          {fa(MODULES.length)} ماژول به‌جای دفترچه، اکسل و پیام‌رسان‌های پراکنده. نقش خودتان را انتخاب کنید تا
          ببینید کدام‌ها برای شما روشن می‌شوند.
        </p>
      </div>

      {/* شبکه — خط‌ها فاصله‌ی ۱px روی زمینه‌ی line اند (مثل ClickUp). ماسک: لبه‌های بالا/پایین در همه‌ی
          عرض‌ها و راست/چپ در دسکتاپ محو می‌شوند. */}
      <div
        className="mx-auto mt-2 flex max-w-[86rem] flex-col gap-px bg-[var(--lk-line)] [mask-image:linear-gradient(to_bottom,transparent_2%,black_16%,black_84%,transparent_98%)] lg:[mask-composite:intersect] lg:[mask-image:linear-gradient(to_bottom,transparent_2%,black_16%,black_84%,transparent_98%),linear-gradient(to_left,transparent_2%,black_10%,black_90%,transparent_98%)]"
      >
        <FillerRow />
        <div className={`relative grid grid-flow-row-dense gap-px ${COLS}`}>
          {AUDIENCES.map((a) => {
            const selected = a.key === active
            const Preview = AUDIENCE_PREVIEW[a.key]
            return (
              <button
                key={a.key}
                type="button"
                aria-pressed={selected}
                title={a.summary}
                onClick={() => setActive(selected ? null : a.key)}
                className={`${PLACEMENT[a.key]} group relative col-span-2 row-span-2 flex flex-col items-center overflow-hidden bg-[var(--lk-paper)] px-3 pt-6 pb-5 transition-shadow duration-300 md:pb-7 ${
                  selected
                    ? 'z-10 shadow-xl outline outline-1 outline-[var(--lk-ink)]'
                    : 'hover:z-10 hover:shadow-xl'
                }`}
              >
                <span
                  className="pointer-events-none absolute inset-x-6 -top-10 h-28 rounded-full opacity-50 blur-2xl"
                  style={{ background: `color-mix(in srgb, ${GLOW[a.key]} 45%, transparent)` }}
                  aria-hidden
                />
                <span className="relative hidden w-full flex-1 items-center justify-center md:flex" aria-hidden>
                  <Preview />
                </span>
                <span className="relative mt-auto flex flex-col items-center gap-2 md:mt-4 md:flex-row md:gap-2.5">
                  <span
                    className={`flex size-8 items-center justify-center rounded-lg transition-colors md:size-7 ${
                      selected ? 'bg-[var(--lk-ink)] text-[var(--lk-gold)]' : 'bg-[var(--lk-ink)] text-[var(--lk-paper)]'
                    }`}
                  >
                    <a.icon className="size-4" strokeWidth={2} aria-hidden />
                  </span>
                  <span className="text-lg font-extrabold text-[var(--lk-ink)] md:text-2xl">{a.title}</span>
                </span>
              </button>
            )
          })}

          {/* لوزی کوچک روی تقاطع چهار کاشی مخاطب — جای ستاره‌ی وسط ClickUp */}
          <span
            className="pointer-events-none absolute start-1/2 top-[40%] z-20 size-2.5 translate-x-1/2 -translate-y-1/2 rotate-45 bg-[var(--lk-line)] md:top-[37.5%] lg:top-1/2"
            aria-hidden
          />

          {MODULES.map((m, i) => {
            const on = active !== null && isLit(m, active)
            const dim = active !== null && !on
            return (
              <div
                key={m.label}
                className={`relative flex aspect-[1.1] flex-col items-center justify-center gap-2.5 p-2 text-center transition-all duration-500 hover:z-10 hover:shadow-lg hover:outline hover:outline-1 hover:outline-[var(--lk-ink)] ${
                  i >= 32 ? 'hidden lg:flex' : i >= 24 ? 'hidden md:flex' : ''
                } ${on ? 'bg-[var(--lk-ink)]' : 'bg-[var(--lk-paper)]'}`}
                style={{ transitionDelay: `${(i % 10) * 25}ms` } as CSSProperties}
              >
                {m.soon && (
                  <span
                    className={`absolute start-1.5 top-1.5 rounded-full px-1.5 text-[10px] leading-4 ${
                      on ? 'bg-[var(--lk-paper)]/15 text-[var(--lk-paper)]/80' : 'bg-[var(--lk-ink)]/[0.05] text-[var(--lk-ink-muted)]'
                    }`}
                  >
                    به‌زودی
                  </span>
                )}
                <m.icon
                  className={`size-6 transition-colors ${on ? 'text-[var(--lk-gold)]' : dim ? 'text-[var(--lk-ink)]/20' : 'text-[var(--lk-ink)]/85'}`}
                  strokeWidth={1.6}
                  aria-hidden
                />
                <span
                  className={`text-xs font-medium leading-snug md:text-sm ${on ? 'text-[var(--lk-paper)]' : dim ? 'text-[var(--lk-ink)]/25' : 'text-[var(--lk-ink)]/85'}`}
                >
                  {m.label}
                </span>
              </div>
            )
          })}
        </div>
        <FillerRow />
      </div>
    </section>
  )
}
