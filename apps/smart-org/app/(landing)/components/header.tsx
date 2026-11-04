// هدر لندینگ — Server Component؛ ناوبار چسبان تیره‌ی سبک ClickUp.
// دکمه‌ی «ورود» در هدر به /login می‌رود.
'use client'

import { useState } from 'react'
import Link from 'next/link'

import type { LandingContent } from '@/config/landing'
import { Menu, X as XIcon } from 'lucide-react'

export function LandingHeader({
  nav,
}: {
  nav: LandingContent['nav']
}) {
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[var(--so-deep)]/90 text-white backdrop-blur-md">
      <div className="container mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:h-[72px]">
        {/* لوگو */}
        <Link href="/" className="flex min-w-0 items-center gap-3">
          <span className="relative size-8 shrink-0 overflow-hidden rounded-lg bg-[var(--so-purple)]/20 p-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={nav.logo} alt={nav.logoAlt} width={32} height={32} className="object-contain" />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-extrabold sm:text-base">{nav.name}</span>
            <span className="block truncate text-xs text-[var(--so-violet)]">{nav.tagline}</span>
          </span>
        </Link>

        {/* ناوبار desktop */}
        <nav aria-label={nav.name} className="hidden items-center gap-6 lg:flex xl:gap-8">
          {nav.items.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-[15px] font-medium text-white/70 transition-colors hover:text-white"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* دکمه‌ی ورود — desktop */}
        <div className="hidden items-center gap-2.5 md:flex">
          <Link
            href={nav.login.href}
            className="rounded-xl bg-[var(--so-purple)] px-4 py-2 text-sm font-bold text-white transition-all hover:bg-[var(--so-purple-text)] hover:shadow-[0_8px_24px_-6px_color-mix(in_srgb,var(--so-purple)_70%,transparent)]"
          >
            {nav.login.label}
          </Link>
        </div>

        {/* همبرگر موبایل */}
        <button
          aria-label={open ? nav.menuClose : nav.menuOpen}
          aria-expanded={open}
          className="flex size-10 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10 md:hidden"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <XIcon size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* منوی موبایل */}
      {open && (
        <div className="border-t border-white/[0.08] bg-[var(--so-deep)] px-4 pb-4 pt-2 md:hidden">
          <nav className="flex flex-col gap-1" aria-label={nav.name}>
            {nav.items.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-xl px-4 py-2.5 text-sm font-medium text-white/80 transition-colors hover:bg-white/10"
                onClick={() => setOpen(false)}
              >
                {item.label}
              </a>
            ))}
            <Link
              href={nav.login.href}
              className="mt-2 rounded-xl bg-[var(--so-purple)] py-2.5 text-center text-sm font-bold text-white transition-colors hover:bg-[var(--so-purple-text)]"
              onClick={() => setOpen(false)}
            >
              {nav.login.label}
            </Link>
          </nav>
        </div>
      )}
    </header>
  )
}
