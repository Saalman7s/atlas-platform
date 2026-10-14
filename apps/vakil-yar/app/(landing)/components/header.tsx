'use client'

// هدر صفحه‌ی فرود — الگو از shaback (frontend/app/(landing)/components/header.tsx)
// اقتباس شده (تم روشن ۱۴۰۵/۰۷/۲۲: خط ۱px به‌جای سایه، دکمه‌ی اصلی سرمه‌ای تیره): نوار روی اسکرول + منوی موبایل حفظ شد، ولی رنگ‌ها به‌جای هاردکد از
// توکن‌های محلی `--lk-*` (layout.tsx) می‌آیند و لینک‌ها با محصول خودمان جایگزین شدند.
// 'use client' فقط برای state منوی موبایل و افکت اسکرول — بقیه‌ی صفحه سرور می‌ماند.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Menu, X } from 'lucide-react'
import { branding } from '@/config/branding'
import { HERO_NIGHT, NIGHT_TOKENS } from './night-tokens'

const NAV_ITEMS = [
  { label: 'امکانات', href: '#features' },
  { label: 'طرح‌ها', href: '#plans' },
  { label: 'سوالات', href: '#faq' },
]

export function LandingHeader() {
  const [isScrolled, setIsScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 20)
    onScroll()
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${
        isScrolled ? 'border-[var(--lk-line)] bg-[var(--lk-paper)]/90 backdrop-blur-md' : 'border-transparent bg-[var(--lk-paper)]'
      }`}
      // هیروی مشکی: تا اسکرول نشده هدر هم‌رنگ هیروست
      style={HERO_NIGHT && !isScrolled && !mobileOpen ? NIGHT_TOKENS : undefined}
      dir="rtl"
    >
      <div className="container mx-auto max-w-6xl px-4">
        <div className="flex h-16 items-center justify-between md:h-[72px]">
          {/* لوگو — راست (start در RTL) */}
          <Link href="/" className="shrink-0 text-xl font-extrabold text-[var(--lk-ink)]">
            {branding.shortName}
          </Link>

          {/* منوی لنگری — دسکتاپ */}
          <nav className="hidden items-center gap-8 md:flex">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-[15px] font-medium text-[var(--lk-ink-muted)] transition-colors hover:text-[var(--lk-ink)]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* ورود + شروع کنید — چپ (end در RTL) */}
          <div className="hidden items-center gap-3 md:flex">
            <Link
              href="/login"
              className="rounded-lg bg-[var(--lk-ink)]/[0.06] px-4 py-2 text-sm font-semibold text-[var(--lk-ink)] transition-colors hover:bg-[var(--lk-ink)]/10"
            >
              ورود
            </Link>
            <a
              href="#plans"
              className="rounded-lg bg-[var(--lk-ink)] px-4 py-2 text-sm font-semibold text-[var(--lk-paper)] transition-opacity hover:opacity-85"
            >
              شروع کنید
            </a>
          </div>

          {/* دکمه‌ی منوی موبایل */}
          <button
            type="button"
            className="p-2 text-[var(--lk-ink)] md:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'بستن منو' : 'باز کردن منو'}
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* منوی موبایل */}
      {mobileOpen && (
        <div className="border-t border-[var(--lk-line)] bg-[var(--lk-paper)] md:hidden">
          <div className="container mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="border-b border-[var(--lk-line)] py-2 font-medium text-[var(--lk-ink)]"
              >
                {item.label}
              </a>
            ))}
            <div className="flex gap-3 pt-2">
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="flex-1 rounded-lg bg-[var(--lk-ink)]/[0.06] py-2.5 text-center text-sm font-semibold text-[var(--lk-ink)]"
              >
                ورود
              </Link>
              <a
                href="#plans"
                onClick={() => setMobileOpen(false)}
                className="flex-1 rounded-lg bg-[var(--lk-ink)] py-2.5 text-center text-sm font-semibold text-[var(--lk-paper)]"
              >
                شروع کنید
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
