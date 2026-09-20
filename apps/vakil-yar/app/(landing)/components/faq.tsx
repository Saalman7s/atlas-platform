'use client'

// سوالات متداول — بند ۵ ردیف ۷ سند: «۵ تا ۷ سوال واقعی». 'use client' چون از
// `Accordion` (@atlas/ui، radix-ui، state باز/بسته) استفاده می‌کند — دقیقاً بخش تعاملی‌ای
// که بند ۷ اجازه‌ی 'use client' بودن را داده.
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@atlas/ui'
import { branding } from '@/config/branding'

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
    q: 'برای پشتیبانی یا مشاوره‌ی انتخاب طرح با کی تماس بگیرم؟',
    a: `با شماره‌ی پشتیبانی ${branding.supportPhone} تماس بگیرید.`,
  },
]

export function FaqSection() {
  return (
    <section id="faq" className="scroll-mt-20 border-t border-[var(--lk-cream)]/10 bg-[var(--lk-navy-elevated)] py-16 md:py-24">
      <div className="container mx-auto max-w-3xl px-4">
        <h2 className="mb-10 text-center text-2xl font-bold text-[var(--lk-cream)] md:text-3xl">سوالات متداول</h2>

        <Accordion type="single" collapsible className="space-y-2">
          {FAQS.map((item, i) => (
            <AccordionItem
              key={i}
              value={`faq-${i}`}
              className="rounded-xl border border-[var(--lk-cream)]/10 bg-[var(--lk-navy)] px-4 [&:not(:last-child)]:border-b-0"
            >
              <AccordionTrigger className="text-right text-[var(--lk-cream)] hover:no-underline [&>svg]:text-[var(--lk-gold)]">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="text-[var(--lk-cream)]/70">{item.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}
