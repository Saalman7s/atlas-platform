'use client'

// منوی موبایل/تبلت هدر — تنها بخش کلاینت لندینگ. با کلیک روی لنگر یا Escape بسته می‌شود.
// دکمه‌های ورود/CTA به‌صورت children از header.tsx (سرور) می‌آیند و فقط زیر md نشان داده می‌شوند.
import { useEffect, useState, type ReactNode } from 'react'
import { Menu, X } from 'lucide-react'
import type { LandingLink } from '@/config/landing'

export function MobileMenu({
  items,
  openLabel,
  closeLabel,
  children,
}: {
  items: LandingLink[]
  openLabel: string
  closeLabel: string
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="landing-mobile-menu"
        aria-label={open ? closeLabel : openLabel}
        className="grid size-10 place-items-center rounded-xl text-white transition-colors hover:bg-white/10"
      >
        {open ? <X className="size-6" /> : <Menu className="size-6" />}
      </button>

      <div
        id="landing-mobile-menu"
        hidden={!open}
        className="absolute inset-x-0 top-full border-b border-white/10 bg-[var(--lk-blue-deep)] shadow-[0_20px_40px_-20px_rgb(0_0_0/0.5)] animate-in fade-in slide-in-from-top-2 duration-200 motion-reduce:animate-none"
      >
        <nav className="container mx-auto flex max-w-6xl flex-col px-4 py-3">
          {items.map((item) => (
            <a key={item.href} href={item.href} onClick={() => setOpen(false)} className="border-b border-white/10 py-3 font-medium text-white/85">
              {item.label}
            </a>
          ))}
          <div className="flex gap-3 py-4 md:hidden">{children}</div>
        </nav>
      </div>
    </div>
  )
}
