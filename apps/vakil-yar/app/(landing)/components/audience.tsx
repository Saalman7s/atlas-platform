'use client'

// انتخاب مخاطب — بند ۵ ردیف ۳ سند: «کارآموزید، وکیل مستقل، یا سرپرست دفتر؟».
// طبق spec «بهترین ایده‌ای که از parsivakil گرفته می‌شود» ولی محتوا مال خودمان (سه
// roleKey واقعی lib/db: TRAINEE/INDEPENDENT/SUPERVISOR). 'use client' برای انتخاب
// تعاملی کارت (بند ۷ — این بخش صریحاً باید کلاینت باشد).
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
    <section className="border-t border-[var(--lk-cream)]/10 bg-[var(--lk-navy-elevated)] py-16 md:py-24">
      <div className="container mx-auto max-w-6xl px-4">
        <h2 className="mb-3 text-center text-2xl font-bold text-[var(--lk-cream)] md:text-3xl">
          کارآموزید، وکیل مستقل، یا سرپرست دفتر؟
        </h2>
        <p className="mb-10 text-center text-[var(--lk-cream)]/60">
          نقش خودتان را انتخاب کنید تا ببینید محصول دقیقاً چه چیزی برایتان دارد.
        </p>

        <div className="grid gap-4 md:grid-cols-3">
          {ROLES.map((role) => {
            const isActive = role.key === active
            return (
              <button
                key={role.key}
                type="button"
                onClick={() => setActive(role.key)}
                className={`rounded-2xl border p-6 text-right transition-colors ${
                  isActive
                    ? 'border-[var(--lk-gold)] bg-[var(--lk-gold)]/10'
                    : 'border-[var(--lk-cream)]/10 bg-[var(--lk-navy)] hover:border-[var(--lk-cream)]/25'
                }`}
              >
                <div
                  className={`mb-3 text-lg font-bold ${isActive ? 'text-[var(--lk-gold)]' : 'text-[var(--lk-cream)]'}`}
                >
                  {role.title}
                </div>
                <p className="text-sm leading-relaxed text-[var(--lk-cream)]/70">{role.summary}</p>
              </button>
            )
          })}
        </div>

        <div className="mx-auto mt-8 max-w-2xl rounded-2xl border border-[var(--lk-cream)]/10 bg-[var(--lk-navy)] p-6 text-center">
          <p className="leading-relaxed text-[var(--lk-cream)]/85">{activeRole.detail}</p>
        </div>
      </div>
    </section>
  )
}
