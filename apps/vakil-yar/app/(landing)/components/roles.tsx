// خرید اشتراک — بند ۵ ردیف ۶ سند: «طرح‌ها از lib/auth/plans.ts، قیمت ننویس».
// طرح طلایی (وکیل حرفه‌ای) نشان داده نمی‌شود: از محصول حذف می‌شود و کیف پول جایش را می‌گیرد،
// یعنی هزینه‌ی هر خدمت از کیف پول کسر می‌شود (تصمیم سعید ۱۴۰۵/۰۷/۲۲). اشتراک‌ها ماهانه‌اند.
// عنوان‌ها و فهرست امکانات از خودِ planModel خوانده می‌شوند (نه رشته‌ی دستی) تا اگر طرحی
// عوض شد این‌جا از قلم نیفتد. قیمت نوشته نمی‌شود — «تماس بگیرید» با لینک tel:.
//
// چیدمان از فیگمای «Subscription plans» (۱۵۱۲۲۰۱۴۶۱۶۲۱۳۷۱۴۰۶): سه کارت شیشه‌ای روی زمینه‌ی تمام‌عرض صورتی‌هلویی با ردای وکالت (به‌جای پنل مشکی فضایی)، سه کارت، کارت وسط برجسته با نوار بالا.
// رنگ هر طرح (سعید ۱۴۰۵/۰۷/۲۳): کارآموز سبز، پایه‌یک (مستقل) سرمه‌ای، سرپرست طلایی. قاعده‌ی پالت:
// روی سبز و طلایی متن سرمه‌ای، روی سرمه‌ای فقط سفید یا طلایی.
import type { CSSProperties } from 'react'
import { ArrowUpLeft, Check, Phone } from 'lucide-react'
import { planModel } from '@/lib/auth/plans'
import { branding } from '@/config/branding'
import { RobeArt } from './robe-art'

const c = branding.colors

const PLAN_BLURBS: Record<string, string> = {
  'trainee-basic': 'دسترسی به پرونده‌های ارجاعی، تقویم جلسات و چک‌لیست اقدامات شخصی.',
  'independent-basic': 'مدیریت کامل پرونده و موکل، حساب مالی ساده و رزومه‌ی عمومی.',
  'supervisor-basic': 'تعریف کارآموز، تخصیص پرونده و مشاهده‌ی کل پرونده‌های دفتر.',
}

type Tone = {
  role: string; badge: string; glass: string; edge: string; glow: string; text: string; muted: string
  tick: string; chip: string; chipText: string; btn: string; btnText: string; featured?: boolean
}

// شیشه به سبک دو تصویر مرجع: زمینه‌ی نیمه‌شفافِ رنگ طرح، لبه‌ی همان رنگ، هاله‌ی نرم و blur پشت.
const mix = (color: string, pct: number) => `color-mix(in srgb, ${color} ${pct}%, transparent)`

const TONES: Record<string, Tone> = {
  'trainee-basic': {
    role: 'TRAINEE', badge: 'کارآموز',
    glass: `linear-gradient(160deg, ${mix(c.cream, 45)}, ${mix(c.cream, 18)})`, edge: mix(c.cream, 80), glow: mix(c.cream, 45),
    text: c.navy, muted: mix(c.navy, 72), tick: c.navy, chip: c.cream, chipText: c.navy, btn: c.cream, btnText: c.navy,
  },
  'independent-basic': {
    role: 'INDEPENDENT', badge: 'پایه‌یک', featured: true,
    glass: `linear-gradient(160deg, ${mix(c.navyElevated, 82)}, ${mix(c.navy, 92)})`, edge: mix(c.paper, 30), glow: mix(c.navy, 45),
    text: c.paper, muted: mix(c.paper, 70), tick: c.gold, chip: c.gold, chipText: c.navy, btn: c.gold, btnText: c.navy,
  },
  'supervisor-basic': {
    role: 'SUPERVISOR', badge: 'سرپرست',
    glass: `linear-gradient(160deg, ${mix(c.gold, 50)}, ${mix(c.gold, 20)})`, edge: mix(c.gold, 85), glow: mix(c.gold, 50),
    text: c.navy, muted: mix(c.navy, 72), tick: c.navy, chip: c.gold, chipText: c.navy, btn: c.gold, btnText: c.navy,
  },
}

const capabilityLabel = new Map(planModel.capabilities.map((cap) => [cap.key, cap.label]))
const grants = planModel.grants as Record<string, readonly string[] | undefined>

const SUBSCRIPTION_PLANS = planModel.plans.filter((plan) => plan.key !== 'golden' && TONES[plan.key])

export function PlansSection() {
  return (
    <section
      id="plans"
      className="relative scroll-mt-20 overflow-hidden py-20 md:py-28"
      style={{ background: `linear-gradient(180deg, ${c.blush}, ${c.blushDeep})` }}
    >
      <div className="container relative mx-auto max-w-6xl px-4">
        <div className="mb-4 text-center text-sm font-bold text-[var(--lk-accent)]">خرید اشتراک</div>
        <h2 className="mb-4 text-center text-3xl font-extrabold leading-[1.3] text-[var(--lk-ink)] md:text-5xl">
          ماهانه، متناسب با نقش شما
        </h2>
        <p className="mb-44 text-center text-lg md:mb-64 text-[var(--lk-ink-muted)]">برای قیمت و مشاوره‌ی انتخاب اشتراک تماس بگیرید.</p>

        {/* ردا پشت کارت‌ها؛ چوب‌لباسی و یقه بین تیتر و کارت‌ها دیده می‌شوند */}
        <div className="relative grid items-center gap-6 md:grid-cols-3">
          <RobeArt className="pointer-events-none absolute -top-[10rem] left-1/2 w-[26rem] max-w-none -translate-x-1/2 md:-top-[17rem] md:w-[44rem]" />
          {SUBSCRIPTION_PLANS.map((plan) => (
            <PlanCard key={plan.key} planKey={plan.key} title={plan.label.replace(/^طرح پایه\s*—\s*/, '')} tone={TONES[plan.key]} />
          ))}
        </div>
      </div>
    </section>
  )
}

function PlanCard({ planKey, title, tone }: { planKey: string; title: string; tone: Tone }) {
  const features = (grants[`${tone.role}:${planKey}`] ?? []).map((key) => capabilityLabel.get(key as never) ?? key)
  const card = (
    <div
      className="relative flex h-full flex-col rounded-3xl border p-7 backdrop-blur-xl"
      style={{ background: tone.glass, borderColor: tone.edge, color: tone.text, boxShadow: `0 30px 70px -24px ${tone.glow}` } as CSSProperties}
    >
      <span
        className="mb-5 self-start rounded-full px-3 py-1 text-xs font-bold"
        style={{ background: tone.chip, color: tone.chipText }}
      >
        {tone.badge}
      </span>
      <h3 className="mb-3 text-2xl font-extrabold">{title}</h3>
      <p className="mb-6 text-sm leading-relaxed" style={{ color: tone.muted }}>{PLAN_BLURBS[planKey] ?? ''}</p>
      <ul className="mb-8 grow space-y-3">
        {features.map((label) => (
          <li key={label} className="flex items-center gap-3 text-sm">
            <span className="grid size-5 shrink-0 place-items-center rounded-full border" style={{ borderColor: tone.tick, color: tone.tick }}>
              <Check className="size-3" strokeWidth={3} />
            </span>
            {label}
          </li>
        ))}
      </ul>
      <a
        href={`tel:${branding.supportPhone}`}
        className="flex items-center justify-center gap-2 rounded-full py-3 text-sm font-bold transition-opacity hover:opacity-90"
        style={{ background: tone.btn, color: tone.btnText }}
      >
        <Phone className="size-3.5" />
        تماس بگیرید · {branding.supportPhone}
      </a>
    </div>
  )

  if (!tone.featured) return card

  // کارت برجسته‌ی فیگما: نوار بالا + قاب، این‌جا طلایی با متن سرمه‌ای
  return (
    <div className="relative rounded-[1.75rem] p-1 shadow-xl md:-my-6" style={{ background: mix(c.gold, 85) }}>
      <div className="flex items-center justify-center gap-2 py-2.5 text-sm font-bold" style={{ color: c.navy }}>
        <ArrowUpLeft className="size-4" />
        پیشنهاد ما
      </div>
      {card}
    </div>
  )
}
