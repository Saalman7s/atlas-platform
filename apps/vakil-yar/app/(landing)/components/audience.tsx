'use client'

// بخش دوم لندینگ — «همه‌ی ماژول‌ها، برای هر نقش» (۱۴۰۵/۰۷/۲۲، خواسته‌ی سعید). جای دو بخش
// قبلی «انتخاب مخاطب» و «امکانات» را گرفت (هر دو در _archive/). الگو: بخش
// «All apps, AI Agents, and humans» ی clickup.com — شبکه‌ی خانه‌خانه با خط ۱px، چهار کاشی
// بزرگ وسط و لبه‌های محو. این‌جا کاشی‌های وسط چهار مخاطب‌اند؛ با انتخاب هر کدام ماژول‌هایش
// روشن و بقیه کم‌رنگ می‌شوند. داده و قاعده‌ی «به‌زودی» در audience-modules.ts است.
// لنگر #features همین‌جاست — هیرو، هدر و فوتر به آن لینک دارند.
import { useState, type CSSProperties } from 'react'
import { branding } from '@/config/branding'
import { AUDIENCES, MODULES, isLit, type AudienceKey } from './audience-modules'

const fa = (n: number) => n.toLocaleString('fa-IR')

// جای چهار کاشی مخاطب در شبکه: موبایل ۴ ستون (هر کاشی ۲×۱)، تبلت ۶ ستون و دسکتاپ ۱۰ ستون
// (هر کاشی ۲×۲، وسط شبکه). بقیه‌ی خانه‌ها را grid-flow-dense دورشان پر می‌کند.
const PLACEMENT: Record<AudienceKey, string> = {
  TRAINEE: 'col-start-1 row-start-3 md:col-start-2 md:row-start-2 lg:col-start-4 lg:row-start-2',
  INDEPENDENT: 'col-start-3 row-start-3 md:col-start-4 md:row-start-2 lg:col-start-6 lg:row-start-2',
  SUPERVISOR: 'col-start-1 row-start-4 md:col-start-2 md:row-start-4 lg:col-start-4 lg:row-start-4',
  ORG: 'col-start-3 row-start-4 md:col-start-4 md:row-start-4 lg:col-start-6 lg:row-start-4',
}
// هاله‌ی کم‌رنگ هر کاشی مخاطب — یکی‌درمیان سرمه‌ای و فیروزه‌ای، مثل گرادیان‌های پاستلی ClickUp.
// طلایی/کرم عمداً نه: سعید ۱۴۰۵/۰۷/۲۲ کرم را «بی‌روح» دانست.
const GLOW: Record<AudienceKey, string> = {
  TRAINEE: 'var(--lk-ink)',
  INDEPENDENT: 'var(--lk-teal)',
  SUPERVISOR: 'var(--lk-teal)',
  ORG: 'var(--lk-ink)',
}

export function AudienceSection() {
  const [active, setActive] = useState<AudienceKey | null>(null)
  const [pro, setPro] = useState(false)
  const activeAudience = AUDIENCES.find((a) => a.key === active)
  const proOn = pro && (activeAudience?.hasPro ?? true)

  const lit = active ? MODULES.filter((m) => isLit(m, active, proOn)) : []
  const litSoon = lit.filter((m) => m.soon).length

  return (
    <section id="features" className="scroll-mt-20 border-t border-[var(--lk-line)] bg-[var(--lk-paper)] py-20 md:py-28">
      <div className="container mx-auto max-w-6xl px-4">
        <h2 className="mb-4 text-center text-3xl font-extrabold leading-[1.3] text-[var(--lk-ink)] md:text-5xl">
          همه‌ی ابزارهای دفتر وکالت،
          <br />
          <span className="text-[var(--lk-ink-muted)]/80">برای هر نقش در {branding.shortName}</span>
        </h2>
        <p className="mx-auto mb-8 max-w-2xl text-center text-lg text-[var(--lk-ink-muted)]">
          {fa(MODULES.length)} ماژول به‌جای دفترچه، اکسل و پیام‌رسان‌های پراکنده. نقش خودتان را انتخاب کنید تا
          ببینید کدام‌ها برای شما روشن می‌شوند.
        </p>

        {/* طرح: پایه یا وکیل حرفه‌ای — «وکیل حرفه‌ای» نقش نیست، طرحی است که هر سه نقش وکیل می‌خرند */}
        <div className="mb-10 flex justify-center">
          <div
            role="radiogroup"
            aria-label="طرح"
            className="inline-flex rounded-full border border-[var(--lk-line)] bg-[var(--lk-paper)] p-1 text-sm"
          >
            {[
              { on: false, label: 'طرح پایه' },
              { on: true, label: 'طرح وکیل حرفه‌ای' },
            ].map((opt) => {
              const selected = pro === opt.on
              const disabled = opt.on && activeAudience !== undefined && !activeAudience.hasPro
              return (
                <button
                  key={opt.label}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={disabled}
                  onClick={() => setPro(opt.on)}
                  className={`flex items-center gap-2 rounded-full px-5 py-2 font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                    selected && !disabled
                      ? 'bg-[var(--lk-ink)] text-[var(--lk-paper)]'
                      : 'text-[var(--lk-ink-muted)] hover:text-[var(--lk-ink)]'
                  }`}
                >
                  {opt.on && <span className="size-1.5 rounded-full bg-[var(--lk-gold)]" aria-hidden />}
                  {opt.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* شبکه — پهن‌تر از کانتینر متن، لبه‌های راست و چپ در دسکتاپ محو می‌شوند (مثل ClickUp) */}
      <div className="mx-auto max-w-[88rem] px-4 lg:px-0 lg:[mask-image:linear-gradient(to_left,transparent,black_9%,black_91%,transparent)]">
        <div className="grid grid-flow-row-dense grid-cols-4 border-s border-t border-[var(--lk-line)] md:grid-cols-6 lg:grid-cols-10">
          {AUDIENCES.map((a) => {
            const selected = a.key === active
            return (
              <button
                key={a.key}
                type="button"
                aria-pressed={selected}
                onClick={() => setActive(selected ? null : a.key)}
                className={`${PLACEMENT[a.key]} relative col-span-2 flex min-h-36 flex-col items-center justify-center gap-3 border-b border-e border-[var(--lk-line)] p-5 text-center transition-all duration-300 md:row-span-2 ${
                  selected
                    ? 'z-10 bg-[var(--lk-paper)] shadow-xl ring-1 ring-[var(--lk-ink)]'
                    : active
                      ? 'opacity-60 hover:opacity-100'
                      : 'hover:bg-[var(--lk-paper-alt)]'
                }`}
                style={
                  selected
                    ? undefined
                    : {
                        backgroundImage: `radial-gradient(ellipse 80% 70% at 50% 0%, color-mix(in srgb, ${GLOW[a.key]} 12%, transparent), transparent)`,
                      }
                }
              >
                <span
                  className={`flex size-11 items-center justify-center rounded-xl transition-colors md:size-14 ${
                    selected ? 'bg-[var(--lk-ink)] text-[var(--lk-gold)]' : 'bg-[var(--lk-ink)]/90 text-[var(--lk-paper)]'
                  }`}
                >
                  <a.icon className="size-5 md:size-7" strokeWidth={1.7} aria-hidden />
                </span>
                <span className="text-lg font-extrabold text-[var(--lk-ink)] md:text-2xl">{a.title}</span>
                <span className="hidden text-sm text-[var(--lk-ink-muted)] md:block">{a.summary}</span>
                {selected && (
                  <span className="rounded-full bg-[var(--lk-ink)] px-3 py-1 text-xs font-medium text-[var(--lk-gold)]">
                    {fa(lit.length)} ماژول
                  </span>
                )}
              </button>
            )
          })}

          {MODULES.map((m, i) => {
            const on = active !== null && isLit(m, active, proOn)
            const dim = active !== null && !on
            return (
              <div
                key={m.label}
                className={`relative flex aspect-[1.1] flex-col items-center justify-center gap-2 border-b border-e border-[var(--lk-line)] p-2 text-center transition-all duration-500 ${
                  i >= 32 ? 'hidden lg:flex' : i >= 24 ? 'hidden md:flex' : ''
                } ${on ? 'bg-[var(--lk-ink)]' : ''} ${dim ? 'opacity-25' : ''}`}
                style={{ transitionDelay: `${(i % 10) * 25}ms` } as CSSProperties}
              >
                {m.soon && (
                  <span
                    className={`absolute start-1.5 top-1.5 rounded-full px-1.5 text-[10px] leading-4 ${
                      on ? 'bg-[var(--lk-paper)]/15 text-[var(--lk-paper)]/80' : 'bg-[var(--lk-paper-alt)] text-[var(--lk-ink-muted)]'
                    }`}
                  >
                    به‌زودی
                  </span>
                )}
                <m.icon
                  className={`size-6 transition-colors ${on ? 'text-[var(--lk-gold)]' : 'text-[var(--lk-ink)]/75'}`}
                  strokeWidth={1.6}
                  aria-hidden
                />
                <span
                  className={`text-xs leading-snug md:text-sm ${on ? 'font-medium text-[var(--lk-paper)]' : 'text-[var(--lk-ink-muted)]'}`}
                >
                  {m.label}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* جمع‌بندی زنده — صادقانه می‌گوید چندتا همین حالا کار می‌کند */}
      <p aria-live="polite" className="container mx-auto mt-8 max-w-6xl px-4 text-center text-sm text-[var(--lk-ink-muted)]">
        {activeAudience
          ? `${activeAudience.title}${proOn ? ' با طرح وکیل حرفه‌ای' : ''}: ${fa(lit.length)} ماژول — ${fa(lit.length - litSoon)} همین حالا فعال، ${fa(litSoon)} به‌زودی.`
          : 'روی یکی از چهار نقش وسط بزنید.'}
      </p>
    </section>
  )
}
