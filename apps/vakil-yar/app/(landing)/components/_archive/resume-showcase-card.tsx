// کارت ثابت رزومه‌ی نمونه — برداشته شد ۱۴۰۵/۰۷/۲۲ (سعید: بخش رزومه به سبک هیروی ClickUp با
// پنجره‌ی پنل، فید پیام‌ها و اسلایدر رزومه‌ها؛ resume-showcase.tsx). docs/vakil-yar/features/landing-redesign.md،
// جدول «بخش‌های کنارگذاشته».
//
// رزومه‌ی عمومی — بند ۵ ردیف ۵ سند: «یک نمونه‌ی واقعی /vakil/[slug] نشان بده».
// Server Component با کوئری مستقیم به دیتابیس (همان الگوی app/sitemap.ts) — اگر پروفایل
// PUBLISHED واقعی در دیتابیس دفتر seed‌شده باشد لینکش داده می‌شود؛ در seed فعلی
// (packages/core/database/prisma/vakil-yar/seed.ts) هیچ LawyerProfile ساخته نشده، پس این
// حالت روی محیط‌های تازه به کارت نمایشی بدون لینک برمی‌گردد — به‌جای حدس‌زدن یک
// slug ساختگی که ۴۰۴ می‌دهد (خارج از مالکیت این نشست است که seed لینک اضافه کند).
import Link from 'next/link'
import { ExternalLink } from 'lucide-react'
import { db } from '@/lib/db'

export async function ResumeShowcaseCardSection() {
  const profile = await db.lawyerProfile
    .findFirst({
      where: { status: 'PUBLISHED' },
      orderBy: { publishedAt: 'desc' },
      select: { slug: true, city: true, user: { select: { fullName: true } } },
    })
    .catch(() => null)

  return (
    <section className="bg-[var(--lk-paper-alt)] py-20 md:py-28">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="grid items-center gap-10 md:grid-cols-2">
          <div className="text-right">
            <h2 className="mb-5 text-3xl font-extrabold leading-[1.3] text-[var(--lk-ink)] md:text-5xl">
              پروفایل حرفه‌ای‌تان را <span className="text-[var(--lk-ink-muted)]/80">در گوگل دیده شوید</span>
            </h2>
            <p className="mb-7 text-lg leading-relaxed text-[var(--lk-ink-muted)]">
              هر وکیل یک صفحه‌ی عمومی رزومه دارد — سوابق، تخصص‌ها و راه ارتباطی، آماده برای
              جست‌وجوی موکلین آینده.
            </p>
            {profile ? (
              <Link
                href={`/vakil/${encodeURIComponent(profile.slug)}`}
                target="_blank"
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--lk-ink)] px-6 py-3 font-bold text-[var(--lk-paper)] transition-opacity hover:opacity-85"
              >
                مشاهده‌ی یک نمونه‌ی واقعی
                <ExternalLink className="size-4" />
              </Link>
            ) : (
              <p className="text-sm text-[var(--lk-ink-muted)]">نمونه‌ای در حال حاضر منتشر نشده است.</p>
            )}
          </div>

          <div className="rounded-2xl border border-[var(--lk-line)] bg-[var(--lk-paper)] p-7 shadow-[0_24px_48px_-24px_rgb(10_22_40/0.18)]">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex size-14 items-center justify-center rounded-full bg-[var(--lk-gold)]/15 text-lg font-bold text-[var(--lk-accent)]">
                {(profile?.user.fullName ?? 'و').charAt(0)}
              </div>
              <div>
                <div className="font-bold text-[var(--lk-ink)]">{profile?.user.fullName ?? 'وکیل پایه یک دادگستری'}</div>
                <div className="text-sm text-[var(--lk-ink-muted)]">{profile?.city ?? 'ایران'}</div>
              </div>
            </div>
            <div className="space-y-3 text-sm text-[var(--lk-ink-muted)]">
              <div className="flex justify-between border-b border-[var(--lk-line)] pb-3">
                <span>تخصص</span>
                <span className="font-medium text-[var(--lk-ink)]">حقوق قراردادها</span>
              </div>
              <div className="flex justify-between border-b border-[var(--lk-line)] pb-3">
                <span>سابقه</span>
                <span className="font-medium text-[var(--lk-ink)]">+۸ سال</span>
              </div>
              <div className="flex justify-between">
                <span>نحوه‌ی ارتباط</span>
                <span className="font-medium text-[var(--lk-ink)]">حضوری / تلفنی</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
