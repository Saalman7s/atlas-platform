// فراخوان پایانی — بند ۵ ردیف ۸ (نیمه‌ی اول) سند. Server Component ساده، بدون منطق.
// تم روشن (۱۴۰۵/۰۷/۲۲): تنها پنل پررنگ صفحه، مثل پنل پایانی clickup.com — سرمه‌ای با هاله‌ی طلایی.
import Link from 'next/link'
import { Phone } from 'lucide-react'
import { branding } from '@/config/branding'

export function CtaSection() {
  return (
    <section className="px-3 py-16 md:px-5 md:py-24">
      <div className="mx-auto max-w-[88rem]">
        <div
          className="rounded-[2rem] px-6 py-16 text-center md:px-16 md:py-24"
          style={{
            background:
              'radial-gradient(ellipse 70% 90% at 50% 120%, color-mix(in srgb, var(--lk-gold) 55%, transparent), transparent 70%), radial-gradient(ellipse 50% 60% at 85% -10%, color-mix(in srgb, var(--lk-teal) 45%, transparent), transparent 70%), var(--lk-navy)',
          }}
        >
          <h2 className="mb-5 text-3xl font-extrabold leading-[1.3] text-[var(--lk-paper)] md:text-5xl">
            آماده‌اید دفتر وکالتتان را ساده‌تر اداره کنید؟
          </h2>
          <p className="mx-auto mb-10 max-w-xl text-lg leading-relaxed text-[var(--lk-paper)]/75">
            برای مشاوره‌ی رایگان انتخاب اشتراک یا شروع همکاری، با ما تماس بگیرید.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <a
              href={`tel:${branding.supportPhone}`}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--lk-paper)] px-7 py-3.5 font-bold text-[var(--lk-ink)] transition-opacity hover:opacity-90"
            >
              <Phone className="size-4" />
              {branding.supportPhone}
            </a>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--lk-paper)]/30 px-7 py-3.5 font-semibold text-[var(--lk-paper)] transition-colors hover:bg-[var(--lk-paper)]/10"
            >
              ورود به حساب
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
