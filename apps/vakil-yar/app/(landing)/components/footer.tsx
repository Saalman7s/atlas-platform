// فوتر — بند ۵ ردیف ۸ (نیمه‌ی دوم) سند: تماس، شبکه‌های اجتماعی ایرانی (ایتا/روبیکا/بله —
// نه تلگرام/اینستاگرام)، لینک رزومه‌ها. Server Component با کوئری مستقل (همان الگوی
// resume-showcase.tsx) — اگر پروفایل منتشرشده‌ای نباشد، لینک به‌سادگی نمایش داده نمی‌شود.
import Link from 'next/link'
import { MessageCircle } from 'lucide-react'
import { db } from '@/lib/db'
import { branding } from '@/config/branding'

const QUICK_LINKS = [
  { label: 'امکانات', href: '#features' },
  { label: 'خرید اشتراک', href: '#plans' },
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
    <footer className="border-t border-[var(--lk-line)] bg-[var(--lk-paper)]" dir="rtl">
      <div className="container mx-auto max-w-6xl px-4 py-12">
        <div className="mb-10 grid gap-10 md:grid-cols-3">
          <div>
            <div className="mb-3 text-xl font-extrabold text-[var(--lk-ink)]">{branding.shortName}</div>
            <p className="text-sm leading-relaxed text-[var(--lk-ink-muted)]">{branding.description}</p>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-bold text-[var(--lk-ink)]">لینک‌های سریع</h4>
            <ul className="space-y-2">
              {QUICK_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-sm text-[var(--lk-ink-muted)] transition-colors hover:text-[var(--lk-ink)]">
                    {l.label}
                  </Link>
                </li>
              ))}
              {profile && (
                <li>
                  <Link
                    href={`/vakil/${encodeURIComponent(profile.slug)}`}
                    target="_blank"
                    className="text-sm text-[var(--lk-ink-muted)] transition-colors hover:text-[var(--lk-ink)]"
                  >
                    نمونه‌ی رزومه‌ی عمومی
                  </Link>
                </li>
              )}
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-bold text-[var(--lk-ink)]">ما را دنبال کنید</h4>
            <div className="flex flex-wrap gap-3">
              {SOCIALS.map((s) => (
                <span
                  key={s}
                  className="flex items-center gap-2 rounded-lg border border-[var(--lk-line)] px-3.5 py-2 text-sm text-[var(--lk-ink-muted)]"
                >
                  <MessageCircle className="size-4" />
                  {s}
                </span>
              ))}
            </div>
            <p className="mt-4 text-sm text-[var(--lk-ink-muted)]">{branding.supportPhone}</p>
          </div>
        </div>

        <div className="border-t border-[var(--lk-line)] pt-6 text-center text-xs text-[var(--lk-ink-muted)]">
          © {new Date().getFullYear()} {branding.shortName} — تمامی حقوق محفوظ است.
        </div>
      </div>
    </footer>
  )
}
