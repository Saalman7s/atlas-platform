// طرح‌ها — بند ۵ ردیف ۶ سند: «چهار طرح از lib/auth/plans.ts، قیمت ننویس».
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
  golden: 'همه‌ی امکانات ویژه‌ی هر سه نقش، یکجا — از آنالیز نموداری تا حساب مالی یکپارچه‌ی دفتر.',
}

export function PlansSection() {
  return (
    <section id="plans" className="scroll-mt-20 py-16 md:py-24">
      <div className="container mx-auto max-w-6xl px-4">
        <h2 className="mb-3 text-center text-2xl font-bold text-[var(--lk-cream)] md:text-3xl">طرح‌ها</h2>
        <p className="mb-12 text-center text-[var(--lk-cream)]/60">
          متناسب با نقش شما در دفتر — برای قیمت و مشاوره‌ی انتخاب طرح تماس بگیرید.
        </p>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {planModel.plans.map((plan) => {
            const isGolden = plan.key === 'golden'
            return (
              <div
                key={plan.key}
                className={`flex flex-col rounded-2xl border p-6 ${
                  isGolden
                    ? 'border-[var(--lk-gold)] bg-[var(--lk-gold)]/[0.08]'
                    : 'border-[var(--lk-cream)]/10 bg-[var(--lk-navy-elevated)]'
                }`}
              >
                <h3 className={`mb-2 font-bold ${isGolden ? 'text-[var(--lk-gold)]' : 'text-[var(--lk-cream)]'}`}>
                  {plan.label}
                </h3>
                <p className="mb-6 grow text-sm leading-relaxed text-[var(--lk-cream)]/65">
                  {PLAN_BLURBS[plan.key] ?? ''}
                </p>
                <div className="mb-4 text-sm font-medium text-[var(--lk-cream)]/50">تماس بگیرید</div>
                <a
                  href={`tel:${branding.supportPhone}`}
                  className={`flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-bold transition-opacity hover:opacity-90 ${
                    isGolden ? 'bg-[var(--lk-gold)] text-[var(--lk-navy)]' : 'border border-[var(--lk-cream)]/25 text-[var(--lk-cream)]'
                  }`}
                >
                  <Phone className="size-3.5" />
                  {branding.supportPhone}
                </a>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
