// خرید اشتراک — بند ۵ ردیف ۶ سند: «طرح‌ها از lib/auth/plans.ts، قیمت ننویس».
// طرح طلایی (وکیل حرفه‌ای) نشان داده نمی‌شود: از محصول حذف می‌شود و کیف پول جایش را می‌گیرد،
// یعنی هزینه‌ی هر خدمت از کیف پول کسر می‌شود (تصمیم سعید ۱۴۰۵/۰۷/۲۲). اشتراک‌ها ماهانه‌اند.
// عنوان‌ها از خودِ planModel خوانده می‌شوند (نه رشته‌ی دستی) تا اگر طرحی عوض شد این‌جا
// از قلم نیفتد — دقیقاً همان قاعده‌ای که S1-O برای فهرست قابلیت‌های واگذاری رعایت کرد.
// قیمت طبق spec نوشته نمی‌شود (بند ۱ سند مشترک sprint1-remaining: عدد مالی در این مخزن
// نوشته نمی‌شود) — «تماس بگیرید» با لینک tel: به شماره‌ی پشتیبانی برند.
import { Phone } from 'lucide-react'
import { planModel } from '@/lib/auth/plans'
import { branding } from '@/config/branding'

const PLAN_BLURBS: Record<string, string> = {
  'trainee-basic': 'دسترسی به پرونده‌های ارجاعی، تقویم جلسات و چک‌لیست اقدامات شخصی.',
  'independent-basic': 'مدیریت کامل پرونده و موکل، حساب مالی ساده و رزومه‌ی عمومی.',
  'supervisor-basic': 'تعریف کارآموز، تخصیص پرونده و مشاهده‌ی کل پرونده‌های دفتر.',
}

const SUBSCRIPTION_PLANS = planModel.plans.filter((plan) => plan.key !== 'golden')

export function PlansSection() {
  return (
    <section id="plans" className="scroll-mt-20 py-20 md:py-28">
      <div className="container mx-auto max-w-6xl px-4">
        <h2 className="mb-4 text-center text-3xl font-extrabold leading-[1.3] text-[var(--lk-ink)] md:text-5xl">
          خرید اشتراک <span className="text-[var(--lk-ink-muted)]/80">ماهانه، متناسب با نقش شما</span>
        </h2>
        <p className="mb-14 text-center text-lg text-[var(--lk-ink-muted)]">
          برای قیمت و مشاوره‌ی انتخاب اشتراک تماس بگیرید.
        </p>

        <div className="grid gap-5 md:grid-cols-3">
          {SUBSCRIPTION_PLANS.map((plan) => (
            <div key={plan.key} className="flex flex-col rounded-2xl border border-[var(--lk-line)] bg-[var(--lk-paper)] p-7">
              <h3 className="mb-3 text-lg font-bold text-[var(--lk-ink)]">{plan.label}</h3>
              <p className="mb-8 grow text-sm leading-relaxed text-[var(--lk-ink-muted)]">{PLAN_BLURBS[plan.key] ?? ''}</p>
              <div className="mb-3 text-xs font-semibold text-[var(--lk-accent)]">تماس بگیرید</div>
              <a
                href={`tel:${branding.supportPhone}`}
                className="flex items-center justify-center gap-2 rounded-xl bg-[var(--lk-ink)] py-2.5 text-sm font-bold text-[var(--lk-paper)] transition-opacity hover:opacity-90"
              >
                <Phone className="size-3.5" />
                {branding.supportPhone}
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
