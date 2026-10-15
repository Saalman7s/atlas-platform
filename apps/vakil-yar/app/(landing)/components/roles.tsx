// خرید اشتراک — بند ۵ ردیف ۶ سند: «طرح‌ها از lib/auth/plans.ts، قیمت ننویس».
// طرح طلایی (وکیل حرفه‌ای) نشان داده نمی‌شود: از محصول حذف می‌شود و کیف پول جایش را می‌گیرد،
// یعنی هزینه‌ی هر خدمت از کیف پول کسر می‌شود (تصمیم سعید ۱۴۰۵/۰۷/۲۲). اشتراک‌ها ماهانه‌اند.
// عنوان‌ها و فهرست امکانات از خودِ planModel خوانده می‌شوند (نه رشته‌ی دستی) تا اگر طرحی
// عوض شد این‌جا از قلم نیفتد. قیمت نوشته نمی‌شود — «تماس بگیرید» با لینک tel:.
//
// چیدمان از فیگمای «Subscription plans» (۱۵۱۲۲۰۱۴۶۱۶۲۱۳۷۱۴۰۶): پنل مشکی، سه کارت، کارت وسط برجسته با نوار بالا.
// رنگ هر طرح (سعید ۱۴۰۵/۰۷/۲۳): کارآموز سبز، پایه‌یک (مستقل) سرمه‌ای، سرپرست طلایی. قاعده‌ی پالت:
// روی سبز و طلایی متن سرمه‌ای، روی سرمه‌ای فقط سفید یا طلایی.
import type { CSSProperties } from 'react'
import { ArrowUpLeft, Check, Phone } from 'lucide-react'
import { planModel } from '@/lib/auth/plans'
import { branding } from '@/config/branding'
import { NIGHT_TOKENS } from './night-tokens'

const c = branding.colors

const PLAN_BLURBS: Record<string, string> = {
  'trainee-basic': 'دسترسی به پرونده‌های ارجاعی، تقویم جلسات و چک‌لیست اقدامات شخصی.',
  'independent-basic': 'مدیریت کامل پرونده و موکل، حساب مالی ساده و رزومه‌ی عمومی.',
  'supervisor-basic': 'تعریف کارآموز، تخصیص پرونده و مشاهده‌ی کل پرونده‌های دفتر.',
}

type Tone = { role: string; badge: string; card: string; text: string; muted: string; tick: string; btn: string; btnText: string; featured?: boolean }

const TONES: Record<string, Tone> = {
  'trainee-basic': {
    role: 'TRAINEE', badge: 'کارآموز',
    card: `linear-gradient(160deg, ${c.cream}, color-mix(in srgb, ${c.cream} 70%, ${c.paper}))`,
    text: c.navy, muted: `color-mix(in srgb, ${c.navy} 72%, transparent)`, tick: c.navy, btn: c.navy, btnText: c.paper,
  },
  'independent-basic': {
    role: 'INDEPENDENT', badge: 'پایه‌یک', featured: true,
    card: `linear-gradient(160deg, ${c.navyElevated}, ${c.navy})`,
    text: c.paper, muted: `color-mix(in srgb, ${c.paper} 68%, transparent)`, tick: c.gold, btn: c.gold, btnText: c.navy,
  },
  'supervisor-basic': {
    role: 'SUPERVISOR', badge: 'سرپرست',
    card: `linear-gradient(160deg, ${c.gold}, color-mix(in srgb, ${c.gold} 70%, ${c.paper}))`,
    text: c.navy, muted: `color-mix(in srgb, ${c.navy} 72%, transparent)`, tick: c.navy, btn: c.navy, btnText: c.paper,
  },
}

const capabilityLabel = new Map(planModel.capabilities.map((cap) => [cap.key, cap.label]))
const grants = planModel.grants as Record<string, readonly string[] | undefined>

const SUBSCRIPTION_PLANS = planModel.plans.filter((plan) => plan.key !== 'golden' && TONES[plan.key])

export function PlansSection() {
  return (
    <section id="plans" className="scroll-mt-20 px-4 py-20 md:py-28">
      <div
        className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-[var(--lk-paper)] px-5 py-16 md:px-12 md:py-20"
        style={NIGHT_TOKENS}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-96"
          style={{ background: `radial-gradient(60% 100% at 50% 0%, color-mix(in srgb, ${c.navyElevated} 90%, transparent), transparent)` }}
        />
        <div className="relative">
          <div className="mb-4 text-center text-sm font-bold text-[var(--lk-accent)]">خرید اشتراک</div>
          <h2 className="mb-4 text-center text-3xl font-extrabold leading-[1.3] text-[var(--lk-ink)] md:text-5xl">
            ماهانه، متناسب با نقش شما
          </h2>
          <p className="mb-14 text-center text-lg text-[var(--lk-ink-muted)]">برای قیمت و مشاوره‌ی انتخاب اشتراک تماس بگیرید.</p>

          <div className="grid items-center gap-6 md:grid-cols-3">
            {SUBSCRIPTION_PLANS.map((plan) => (
              <PlanCard key={plan.key} planKey={plan.key} title={plan.label.replace(/^طرح پایه\s*—\s*/, '')} tone={TONES[plan.key]} />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function PlanCard({ planKey, title, tone }: { planKey: string; title: string; tone: Tone }) {
  const features = (grants[`${tone.role}:${planKey}`] ?? []).map((key) => capabilityLabel.get(key as never) ?? key)
  const card = (
    <div className="flex h-full flex-col rounded-3xl p-7" style={{ background: tone.card, color: tone.text } as CSSProperties}>
      <span
        className="mb-5 self-start rounded-full px-3 py-1 text-xs font-bold"
        style={{ background: tone.text, color: tone.featured ? c.navy : c.paper }}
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
    <div className="rounded-[1.75rem] p-1 md:-my-6" style={{ background: c.gold }}>
      <div className="flex items-center justify-center gap-2 py-2.5 text-sm font-bold" style={{ color: c.navy }}>
        <ArrowUpLeft className="size-4" />
        پیشنهاد ما
      </div>
      {card}
    </div>
  )
}
