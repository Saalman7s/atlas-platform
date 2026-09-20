// رزومه‌ی عمومی — بند ۵ ردیف ۵ سند: «یک نمونه‌ی واقعی /vakil/[slug] نشان بده».
// Server Component با کوئری مستقیم به دیتابیس (همان الگوی app/sitemap.ts) — اگر پروفایل
// PUBLISHED واقعی در دیتابیس دفتر seed‌شده باشد لینکش داده می‌شود؛ در seed فعلی
// (packages/core/database/prisma/vakil-yar/seed.ts) هیچ LawyerProfile ساخته نشده، پس این
// حالت روی محیط‌های تازه به کارت نمایشی بدون لینک برمی‌گردد — به‌جای حدس‌زدن یک
// slug ساختگی که ۴۰۴ می‌دهد (خارج از مالکیت این نشست است که seed لینک اضافه کند).
import Link from 'next/link'
import { ExternalLink } from 'lucide-react'
import { db } from '@/lib/db'

export async function ResumeShowcaseSection() {
  const profile = await db.lawyerProfile
    .findFirst({
      where: { status: 'PUBLISHED' },
      orderBy: { publishedAt: 'desc' },
      select: { slug: true, city: true, user: { select: { fullName: true } } },
    })
    .catch(() => null)

  return (
    <section className="border-t border-[var(--lk-cream)]/10 bg-[var(--lk-navy-elevated)] py-16 md:py-24">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="grid items-center gap-10 md:grid-cols-2">
          <div className="text-right">
            <h2 className="mb-4 text-2xl font-bold text-[var(--lk-cream)] md:text-3xl">
              پروفایل حرفه‌ای‌تان را در گوگل دیده شوید
            </h2>
            <p className="mb-6 leading-relaxed text-[var(--lk-cream)]/70">
              هر وکیل یک صفحه‌ی عمومی رزومه دارد — سوابق، تخصص‌ها و راه ارتباطی، آماده برای
              جست‌وجوی موکلین آینده.
            </p>
            {profile ? (
              <Link
                href={`/vakil/${encodeURIComponent(profile.slug)}`}
                target="_blank"
                className="inline-flex items-center gap-2 rounded-full bg-[var(--lk-gold)] px-6 py-3 font-bold text-[var(--lk-navy)] transition-opacity hover:opacity-90"
              >
                مشاهده‌ی یک نمونه‌ی واقعی
                <ExternalLink className="size-4" />
              </Link>
            ) : (
              <p className="text-sm text-[var(--lk-cream)]/50">نمونه‌ای در حال حاضر منتشر نشده است.</p>
            )}
          </div>

          <div className="rounded-2xl border border-[var(--lk-cream)]/10 bg-[var(--lk-navy)] p-6">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex size-14 items-center justify-center rounded-full bg-[var(--lk-gold)]/15 text-lg font-bold text-[var(--lk-gold)]">
                {(profile?.user.fullName ?? 'و').charAt(0)}
              </div>
              <div>
                <div className="font-bold text-[var(--lk-cream)]">{profile?.user.fullName ?? 'وکیل پایه یک دادگستری'}</div>
                <div className="text-sm text-[var(--lk-cream)]/50">{profile?.city ?? 'ایران'}</div>
              </div>
            </div>
            <div className="space-y-2 text-sm text-[var(--lk-cream)]/70">
              <div className="flex justify-between border-b border-[var(--lk-cream)]/10 pb-2">
                <span>تخصص</span>
                <span className="text-[var(--lk-cream)]/90">حقوق قراردادها</span>
              </div>
              <div className="flex justify-between border-b border-[var(--lk-cream)]/10 pb-2">
                <span>سابقه</span>
                <span className="text-[var(--lk-cream)]/90">+۸ سال</span>
              </div>
              <div className="flex justify-between">
                <span>نحوه‌ی ارتباط</span>
                <span className="text-[var(--lk-cream)]/90">حضوری / تلفنی</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
