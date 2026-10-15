'use client'

// سوالات متداول — بند ۵ ردیف ۷ سند: «۵ تا ۷ سوال واقعی». 'use client' چون از
// `Accordion` (@atlas/ui، radix-ui، state باز/بسته) استفاده می‌کند — دقیقاً بخش تعاملی‌ای
// که بند ۷ اجازه‌ی 'use client' بودن را داده.
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@atlas/ui'
import { branding } from '@/config/branding'
import { SectionCurve } from './section-curve'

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
    <section id="faq" className="relative scroll-mt-20 bg-[var(--lk-paper-alt)] py-24 md:py-32">
      <SectionCurve edge="top" />
      <SectionCurve edge="bottom" />
      <div className="container mx-auto max-w-3xl px-4">
        <h2 className="mb-12 text-center text-3xl font-extrabold leading-[1.3] text-[var(--lk-ink)] md:text-5xl">
          سوالات <span className="text-[var(--lk-ink-muted)]/80">متداول</span>
        </h2>

        <Accordion type="single" collapsible className="border-t border-[var(--lk-line)]">
          {FAQS.map((item, i) => (
            <AccordionItem
              key={i}
              value={`faq-${i}`}
              className="border-b border-[var(--lk-line)] px-1"
            >
              <AccordionTrigger className="py-5 text-right text-base font-semibold text-[var(--lk-ink)] hover:no-underline [&>svg]:text-[var(--lk-ink-muted)]">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="text-[15px] leading-relaxed text-[var(--lk-ink-muted)]">{item.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}
