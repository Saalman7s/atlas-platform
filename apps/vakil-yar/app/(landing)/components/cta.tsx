// فراخوان پایانی — بند ۵ ردیف ۸ (نیمه‌ی اول) سند. Server Component ساده، بدون منطق.
import Link from 'next/link'
import { Phone } from 'lucide-react'
import { branding } from '@/config/branding'

export function CtaSection() {
  return (
    <section className="py-16 md:py-24">
      <div className="container mx-auto max-w-4xl px-4">
        <div className="rounded-3xl bg-[var(--lk-gold)] px-6 py-12 text-center md:px-16 md:py-16">
          <h2 className="mb-4 text-2xl font-bold text-[var(--lk-navy)] md:text-3xl">
            آماده‌اید دفتر وکالتتان را ساده‌تر اداره کنید؟
          </h2>
          <p className="mx-auto mb-8 max-w-xl leading-relaxed text-[var(--lk-navy)]/80">
            برای مشاوره‌ی رایگان انتخاب طرح یا شروع همکاری، با ما تماس بگیرید.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <a
              href={`tel:${branding.supportPhone}`}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--lk-navy)] px-8 py-3.5 font-bold text-[var(--lk-cream)] transition-opacity hover:opacity-90"
            >
              <Phone className="size-4" />
              {branding.supportPhone}
            </a>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--lk-navy)]/30 px-8 py-3.5 font-medium text-[var(--lk-navy)] transition-colors hover:bg-[var(--lk-navy)]/10"
            >
              ورود به حساب
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
