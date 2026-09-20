// فوتر — بند ۵ ردیف ۸ (نیمه‌ی دوم) سند: تماس، شبکه‌های اجتماعی ایرانی (ایتا/روبیکا/بله —
// نه تلگرام/اینستاگرام)، لینک رزومه‌ها. Server Component با کوئری مستقل (همان الگوی
// resume-showcase.tsx) — اگر پروفایل منتشرشده‌ای نباشد، لینک به‌سادگی نمایش داده نمی‌شود.
import Link from 'next/link'
import { MessageCircle } from 'lucide-react'
import { db } from '@/lib/db'
import { branding } from '@/config/branding'

const QUICK_LINKS = [
  { label: 'امکانات', href: '#features' },
  { label: 'طرح‌ها', href: '#plans' },
  { label: 'سوالات', href: '#faq' },
  { label: 'ورود', href: '/login' },
]

// نه تلگرام/اینستاگرام/واتساپ — طبق قاعده‌ی spec فقط شبکه‌های اجتماعی ایرانی.
// آیکون اختصاصی هر پیام‌رسان در دسترس این نشست نبود؛ به‌جای آیکون جعلی، آیکون عمومی
// پیام‌رسان (lucide) + نام واقعی نشان داده می‌شود.
const SOCIALS = ['ایتا', 'روبیکا', 'بله']

export async function LandingFooter() {
  const profile = await db.lawyerProfile
    .findFirst({ where: { status: 'PUBLISHED' }, orderBy: { publishedAt: 'desc' }, select: { slug: true } })
    .catch(() => null)

  return (
    <footer className="border-t border-[var(--lk-cream)]/10 bg-[var(--lk-navy-elevated)]" dir="rtl">
      <div className="container mx-auto max-w-6xl px-4 py-12">
        <div className="mb-10 grid gap-10 md:grid-cols-3">
          <div>
            <div className="mb-3 text-lg font-bold text-[var(--lk-cream)]">{branding.shortName}</div>
            <p className="text-sm leading-relaxed text-[var(--lk-cream)]/60">{branding.description}</p>
          </div>

          <div>
            <h4 className="mb-4 font-bold text-[var(--lk-cream)]">لینک‌های سریع</h4>
            <ul className="space-y-2">
              {QUICK_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-sm text-[var(--lk-cream)]/60 transition-colors hover:text-[var(--lk-cream)]">
                    {l.label}
                  </Link>
                </li>
              ))}
              {profile && (
                <li>
                  <Link
                    href={`/vakil/${encodeURIComponent(profile.slug)}`}
                    target="_blank"
                    className="text-sm text-[var(--lk-cream)]/60 transition-colors hover:text-[var(--lk-cream)]"
                  >
                    نمونه‌ی رزومه‌ی عمومی
                  </Link>
                </li>
              )}
            </ul>
          </div>

          <div>
            <h4 className="mb-4 font-bold text-[var(--lk-cream)]">ما را دنبال کنید</h4>
            <div className="flex flex-wrap gap-3">
              {SOCIALS.map((s) => (
                <span
                  key={s}
                  className="flex items-center gap-2 rounded-xl bg-[var(--lk-cream)]/5 px-3.5 py-2 text-sm text-[var(--lk-cream)]/70"
                >
                  <MessageCircle className="size-4" />
                  {s}
                </span>
              ))}
            </div>
            <p className="mt-4 text-sm text-[var(--lk-cream)]/50">{branding.supportPhone}</p>
          </div>
        </div>

        <div className="border-t border-[var(--lk-cream)]/10 pt-6 text-center text-xs text-[var(--lk-cream)]/40">
          © {new Date().getFullYear()} {branding.shortName} — تمامی حقوق محفوظ است.
        </div>
      </div>
    </footer>
  )
}
