'use client'

// بایگانی‌شده ۱۴۰۵/۰۷/۲۲ (VKL-M2): بخش دوم قبلی (سه کارت نقش + جعبه‌ی توضیح). جایش را
// شبکه‌ی ماژول‌های audience.tsx گرفت — docs/vakil-yar/features/landing-redesign.md.

// انتخاب مخاطب — بند ۵ ردیف ۳ سند: «کارآموزید، وکیل مستقل، یا سرپرست دفتر؟».
// طبق spec «بهترین ایده‌ای که از parsivakil گرفته می‌شود» ولی محتوا مال خودمان (سه
// roleKey واقعی lib/db: TRAINEE/INDEPENDENT/SUPERVISOR). 'use client' برای انتخاب
// تعاملی کارت (بند ۷ — این بخش صریحاً باید کلاینت باشد).
// تم روشن (۱۴۰۵/۰۷/۲۲، قواعد docs/vakil-yar/features/landing-redesign.md): زمینه‌ی paper-alt
// بین هیروی سفید و امکاناتِ سفید، خط ۱px، کارت فعال با جوهر سرمه‌ای — نه طلایی پررنگ.
import { useState } from 'react'

type RoleKey = 'TRAINEE' | 'INDEPENDENT' | 'SUPERVISOR'

const ROLES: { key: RoleKey; title: string; summary: string; detail: string }[] = [
  {
    key: 'TRAINEE',
    title: 'کارآموز',
    summary: 'پرونده‌های ارجاعی، جلسات و چک‌لیست اقدامات را در یک نما ببینید.',
    detail:
      'سرپرست شما پرونده و اقدام تعریف می‌کند؛ شما در تقویم جلالی جلسات را می‌بینید و در چک‌لیست تیک می‌زنید — بدون نیاز به دفترچه‌ی جدا.',
  },
  {
    key: 'INDEPENDENT',
    title: 'وکیل مستقل',
    summary: 'پرونده، موکل، حساب مالی ساده و رزومه‌ی عمومی — همه زیر یک سقف.',
    detail:
      'پرونده و موکلینتان را مدیریت می‌کنید، هزینه/درآمد هر پرونده را ثبت می‌کنید و با یک پروفایل عمومی در گوگل دیده می‌شوید.',
  },
  {
    key: 'SUPERVISOR',
    title: 'سرپرست دفتر',
    summary: 'همه‌ی پرونده‌های دفتر، تخصیص به کارآموز و دسترسی منشی زیر نظر شما.',
    detail:
      'کل پرونده‌های مؤسسه را می‌بینید، به کارآموزها پرونده تخصیص می‌دهید، برای منشی دفتر دسترسی سفارشی تعریف می‌کنید و آنالیز نموداری پرونده‌ها را دارید.',
  },
]

export function AudienceSection() {
  const [active, setActive] = useState<RoleKey>('INDEPENDENT')
  const activeRole = ROLES.find((r) => r.key === active)!

  return (
    <section className="border-y border-[var(--lk-line)] bg-[var(--lk-paper-alt)] py-20 md:py-28">
      <div className="container mx-auto max-w-6xl px-4">
        <h2 className="mb-4 text-center text-3xl font-extrabold leading-[1.3] text-[var(--lk-ink)] md:text-5xl">
          کارآموزید، وکیل مستقل،{' '}
          <span className="text-[var(--lk-ink-muted)]/80">یا سرپرست دفتر؟</span>
        </h2>
        <p className="mb-14 text-center text-lg text-[var(--lk-ink-muted)]">
          نقش خودتان را انتخاب کنید تا ببینید محصول دقیقاً چه چیزی برایتان دارد.
        </p>

        <div className="grid gap-4 md:grid-cols-3">
          {ROLES.map((role) => {
            const isActive = role.key === active
            return (
              <button
                key={role.key}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActive(role.key)}
                className={`rounded-2xl border bg-[var(--lk-paper)] p-7 text-right transition-colors ${
                  isActive
                    ? 'border-[var(--lk-ink)] ring-1 ring-[var(--lk-ink)]'
                    : 'border-[var(--lk-line)] hover:border-[var(--lk-ink-muted)]/50'
                }`}
              >
                <div className="mb-3 flex items-center gap-2 text-lg font-bold text-[var(--lk-ink)]">
                  {isActive && <span className="size-2 rounded-full bg-[var(--lk-gold)]" aria-hidden />}
                  {role.title}
                </div>
                <p className="text-sm leading-relaxed text-[var(--lk-ink-muted)]">{role.summary}</p>
              </button>
            )
          })}
        </div>

        <div className="mx-auto mt-8 max-w-2xl rounded-2xl border border-[var(--lk-line)] bg-[var(--lk-paper)] p-7 text-center">
          <p className="leading-relaxed text-[var(--lk-ink)]">{activeRole.detail}</p>
        </div>
      </div>
    </section>
  )
}
