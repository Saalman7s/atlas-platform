// بخش رزومه‌ها — به سبک هیروی clickup.com («One Workspace built to think and work»): تیتر بزرگ و
// زیرش یک پنجره‌ی پنل. خواسته‌ی سعید ۱۴۰۵/۰۷/۲۲: راستِ پنجره فید پیام‌های «آخرین ساخت و
// به‌روزرسانی رزومه‌ها» که بالا می‌روند، چپش اسلایدر رزومه‌ها به سبک پنل. کارت ثابت قبلی در
// _archive/resume-showcase-card.tsx است. داده (و قاعده‌ی «نمونه‌ی نمایشی») در resume-showcase-data.ts.
// ۱۴۰۵/۰۷/۲۳: زمینه‌ی خاکستری جایش را به یک پنل گرادیانی گرد داد، به سبک پنل «All your work, all your
// people» ی ClickUp (resume-showcase.module.css). روی پنل تیره متن فقط سفید یا طلایی است.
import Link from 'next/link'
import { CalendarDays, FolderOpen, Home, IdCard, MessageSquare, Scale, Search } from 'lucide-react'
import { branding } from '@/config/branding'
import { loadResumeShowcase } from './resume-showcase-data'
import { ResumeFeed } from './resume-feed'
import { ResumeSlider } from './resume-slider'
import styles from './resume-showcase.module.css'

// نوار کناری تیره‌ی پنجره — مثل ستون آیکون‌های ClickUp؛ «رزومه» فعال است
const RAIL = [
  { icon: Home, label: 'خانه' },
  { icon: FolderOpen, label: 'پرونده‌ها' },
  { icon: CalendarDays, label: 'تقویم' },
  { icon: IdCard, label: 'رزومه', active: true },
  { icon: MessageSquare, label: 'پیام‌ها' },
]

export async function ResumeShowcaseSection() {
  const { cards, events, sample } = await loadResumeShowcase()
  const realSlug = sample ? null : cards[0]?.slug

  return (
    <section className="px-3 py-10 md:px-5 md:py-14">
      <div className={`${styles.panel} rounded-[28px] py-20 md:rounded-[40px] md:py-28`}>
      <div className="container mx-auto max-w-6xl px-4">
        <div className="max-w-3xl text-right">
          <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-[var(--lk-paper)]/25 bg-[var(--lk-paper)]/10 px-3 py-1 text-sm font-medium text-[var(--lk-paper)]">
            <IdCard className="size-4 text-[var(--lk-gold)]" />
            رزومه‌ی عمومی وکلا
          </span>
          <h2 className="text-4xl font-extrabold leading-[1.25] text-[var(--lk-paper)] md:text-6xl">
            پروفایل حرفه‌ای‌تان را
            <br />
            <span className="text-[var(--lk-paper)]/70">در گوگل دیده شوید</span>
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-[var(--lk-paper)]/85 md:text-xl">
            هر وکیل یک صفحه‌ی عمومی رزومه دارد — سوابق، تخصص‌ها، مقاله‌ها و راه ارتباطی، آماده برای
            جست‌وجوی موکلین آینده.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/login"
              className="rounded-xl bg-[var(--lk-paper)] px-6 py-3.5 text-lg font-bold text-[var(--lk-navy)] transition-opacity hover:opacity-90"
            >
              رزومه‌ات را بساز
            </Link>
            {realSlug ? (
              <Link
                href={`/vakil/${encodeURIComponent(realSlug)}`}
                target="_blank"
                className="text-sm font-bold text-[var(--lk-paper)] underline-offset-4 hover:underline"
              >
                مشاهده‌ی یک نمونه‌ی واقعی
              </Link>
            ) : (
              <span className="text-xs leading-5 text-[var(--lk-paper)]/75">
                بعد از تأیید مدیر سامانه
                <br />
                منتشر و ایندکس می‌شود.
              </span>
            )}
          </div>
        </div>

        {/* پنجره‌ی پنل */}
        <div className="mt-14 rounded-2xl border border-[var(--lk-paper)]/30 bg-[var(--lk-paper)] p-2 shadow-[0_32px_64px_-24px_rgb(0_0_0/0.45)]">
          {/* نوار بالا */}
          <div aria-hidden className="flex items-center justify-between gap-3 px-1 pb-2">
            <span className="flex items-center gap-2 rounded-lg bg-[var(--lk-ink)]/[0.05] px-2.5 py-1.5 text-sm font-bold text-[var(--lk-ink)]">
              <span className="flex size-5 items-center justify-center rounded-md bg-[var(--lk-ink)] text-[var(--lk-gold)]">
                <Scale className="size-3" />
              </span>
              {branding.shortName}
            </span>
            <span className="hidden w-full max-w-sm items-center gap-2 rounded-lg border border-[var(--lk-line)] px-3 py-1.5 text-sm text-[var(--lk-ink-muted)] sm:flex">
              <Search className="size-4" />
              جست‌وجو در رزومه‌ها…
            </span>
            {sample ? (
              <span className="rounded-full bg-[var(--lk-gold)]/20 px-2.5 py-1 text-[11px] font-bold text-[var(--lk-accent)]">نمونه‌ی نمایشی</span>
            ) : (
              <span className="w-24" />
            )}
          </div>

          <div className="flex flex-col gap-2 lg:h-[440px] lg:flex-row">
            {/* ستون آیکون‌ها */}
            <nav aria-hidden className="hidden w-16 shrink-0 flex-col items-center gap-4 rounded-xl bg-[var(--lk-ink)] py-4 lg:flex">
              {RAIL.map(({ icon: Icon, label, active }) => (
                <span key={label} className="flex flex-col items-center gap-1 text-[10px] font-medium text-[var(--lk-paper)]/80">
                  <span
                    className={`flex size-8 items-center justify-center rounded-lg ${
                      active ? 'bg-[var(--lk-gold)] text-[var(--lk-ink)]' : 'text-[var(--lk-paper)]/80'
                    }`}
                  >
                    <Icon className="size-4" />
                  </span>
                  {label}
                </span>
              ))}
            </nav>

            {/* فید پیام‌ها — راست */}
            <div className="h-[400px] rounded-xl border border-[var(--lk-line)] lg:order-none lg:h-auto lg:w-[360px] lg:shrink-0">
              <ResumeFeed events={events} />
            </div>

            {/* اسلایدر رزومه‌ها — چپ */}
            <div className="order-first min-w-0 flex-1 rounded-xl border border-[var(--lk-line)] bg-[var(--lk-paper-alt)]/60 lg:order-none">
              <ResumeSlider cards={cards} />
            </div>
          </div>
        </div>
      </div>
      </div>
    </section>
  )
}
