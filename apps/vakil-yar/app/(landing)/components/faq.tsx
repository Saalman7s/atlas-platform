'use client'

// سوالات متداول — بند ۵ ردیف ۷ سند: «۵ تا ۷ سوال واقعی». 'use client' چون از
// `Accordion` (@atlas/ui، radix-ui، state باز/بسته) استفاده می‌کند — دقیقاً بخش تعاملی‌ای
// که بند ۷ اجازه‌ی 'use client' بودن را داده.
//
// ظاهر (سعید ۱۴۰۵/۰۷/۲۳): زمینه از فیگمای «FAQ Sections — Web to Figma» (مشکی، شبکه‌ی خطوط محو، چند نقطه‌ی
// درخشان، هاله‌ی پایین) و چیدمان از «FAQ Section Design — Dark Mode» (دوستونه، کارت «پاسخت را پیدا نکردی؟»،
// سوال‌ها در جعبه‌های شیشه‌ای تیره، باریکه‌ی نور بالای فهرست). رنگ‌ها برند: طلایی برای تأکید، فیروزه‌ای فقط نور.
import { Phone } from 'lucide-react'
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@atlas/ui'
import { branding } from '@/config/branding'
import { NIGHT_TOKENS } from './night-tokens'

const c = branding.colors
const mix = (color: string, pct: number) => `color-mix(in srgb, ${color} ${pct}%, transparent)`

// نقطه‌های درخشان — درصد از گوشه‌ی بالا-راست، ساده و کم
const SPARKS = [
  { top: '12%', right: '8%', size: 6 }, { top: '20%', right: '14%', size: 4 }, { top: '9%', right: '19%', size: 3 },
  { top: '72%', right: '44%', size: 3 }, { top: '30%', right: '52%', size: 2 }, { top: '84%', right: '92%', size: 4 },
]

const FAQS = [
  {
    q: 'آیا تاریخ‌ها در سامانه شمسی است؟',
    a: 'بله، همه‌ی تاریخ‌ها — جلسات، مهلت‌ها، سال ورود و مختومه‌ی پرونده — جلالی هستند.',
  },
  {
    q: 'داده‌ی مؤسسه‌ی من با مؤسسه‌های دیگر قاطی نمی‌شود؟',
    a: 'خیر. هر مؤسسه یک مستأجر (Tenant) کاملاً جداست و مرز داده روی هر درخواست از سمت سرور اعمال می‌شود، نه از ورودی کاربر.',
  },
  {
    q: 'کارآموزها چه پرونده‌هایی را می‌بینند؟',
    a: 'فقط پرونده‌های ارجاعی خودشان — نه کل پرونده‌های دفتر. این دید فقط برای سرپرست باز است.',
  },
  {
    q: 'می‌توانم به منشی دفتر دسترسی محدود بدهم؟',
    a: 'بله، سرپرست از فهرست واقعی قابلیت‌های سامانه دقیقاً همان‌هایی را که لازم است به منشی می‌دهد، نه بیشتر.',
  },
  {
    q: 'موکل از جلسه یا مهلت پرونده باخبر می‌شود؟',
    a: 'بله، یادآوری پیامکی برای جلسه و مهلت پرونده ارسال می‌شود.',
  },
  {
    q: 'سرور کجاست؟',
    a: 'سرور در داخل ایران است.',
  },
  {
    q: 'برای پشتیبانی یا مشاوره‌ی انتخاب اشتراک با کی تماس بگیرم؟',
    a: `با شماره‌ی پشتیبانی ${branding.supportPhone} تماس بگیرید.`,
  },
]

export function FaqSection() {
  return (
    <section id="faq" className="relative scroll-mt-20 overflow-hidden bg-[var(--lk-paper)] py-24 md:py-32" style={NIGHT_TOKENS}>
      {/* شبکه‌ی خطوط محو با ماسک شعاعی */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `linear-gradient(${mix(c.paper, 8)} 1px, transparent 1px), linear-gradient(90deg, ${mix(c.paper, 8)} 1px, transparent 1px)`,
          backgroundSize: '72px 72px',
          maskImage: 'radial-gradient(70% 70% at 50% 40%, black, transparent)',
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3"
        style={{ background: `radial-gradient(60% 80% at 80% 100%, ${mix(c.navyElevated, 95)}, transparent)` }}
      />
      {SPARKS.map((p, i) => (
        <span
          key={i}
          aria-hidden
          className="pointer-events-none absolute rounded-full"
          style={{ top: p.top, right: p.right, width: p.size, height: p.size, background: c.gold, boxShadow: `0 0 ${p.size * 3}px ${mix(c.gold, 80)}` }}
        />
      ))}

      <div className="container relative mx-auto grid max-w-6xl gap-12 px-4 md:grid-cols-[2fr_3fr] md:gap-16">
        <div>
          <span className="mb-6 inline-block rounded-full border border-[var(--lk-line)] px-4 py-1.5 text-sm text-[var(--lk-ink-muted)]" style={{ background: mix(c.paper, 4) }}>
            سوالات متداول
          </span>
          <h2 className="mb-5 text-3xl font-extrabold leading-[1.35] text-[var(--lk-ink)] md:text-5xl">
            هر چه درباره‌ی {branding.name} می‌خواهید بدانید
          </h2>
          <p className="mb-10 text-lg leading-relaxed text-[var(--lk-ink-muted)]">پاسخ کوتاه پرسش‌هایی که وکلا و دفاتر پیش از شروع می‌پرسند.</p>

          <div className="rounded-3xl border border-[var(--lk-line)] p-6" style={{ background: mix(c.paper, 3) }}>
            <div className="mb-1 font-bold text-[var(--lk-ink)]">پاسخت را پیدا نکردی؟</div>
            <div className="mb-5 text-sm text-[var(--lk-ink-muted)]">تماس بگیرید تا با هم صحبت کنیم.</div>
            <a
              href={`tel:${branding.supportPhone}`}
              className="flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-bold text-[var(--lk-ink)] transition-opacity hover:opacity-90"
              style={{ borderColor: mix(c.gold, 45), background: `linear-gradient(180deg, transparent, ${mix(c.gold, 22)})` }}
            >
              <Phone className="size-3.5 text-[var(--lk-accent)]" />
              {branding.supportPhone}
            </a>
          </div>
        </div>

        <div className="relative pt-2">
          {/* باریکه‌ی نور بالای فهرست */}
          <div
            aria-hidden
            className="pointer-events-none absolute -top-48 left-1/2 h-48 w-40 -translate-x-1/2 blur-lg"
            style={{ background: `radial-gradient(18% 100% at 50% 100%, ${mix(c.teal, 90)}, transparent)` }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-0 h-px w-3/4 -translate-x-1/2"
            style={{ background: `linear-gradient(90deg, transparent, ${c.teal}, transparent)`, boxShadow: `0 0 18px 2px ${mix(c.teal, 70)}` }}
          />
          <Accordion type="single" collapsible indicator="plus" defaultValue="faq-0" className="space-y-3">
            {FAQS.map((item, i) => (
              <AccordionItem
                key={i}
                value={`faq-${i}`}
                className="rounded-2xl border border-[var(--lk-line)] px-5 backdrop-blur-sm"
                style={{ background: mix(c.paper, 3) }}
              >
                <AccordionTrigger className="py-5 text-right text-base font-semibold text-[var(--lk-ink)] hover:no-underline [&>svg]:size-5 [&>svg]:text-[var(--lk-accent)]">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="text-[15px] leading-relaxed text-[var(--lk-ink-muted)]">{item.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  )
}
