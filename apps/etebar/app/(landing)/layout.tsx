// صفحه‌ی فرود عمومی اعتبار — پالت مخصوص همین route group است (docs/etebar/features/landing.md §۲ تصمیم ۵).
// رنگ‌ها از لوگوی تعاونی اندازه‌گیری شده‌اند (config/landing.ts، `landingPalette`) و به‌صورت CSS custom
// property محلی `--lk-*` فقط به همین درخت تزریق می‌شوند؛ globals.css و داشبورد (app/dashboard/**) دست
// نخورده‌اند و از این‌جا چیزی نمی‌خوانند. Server Component — صفحه باید سریع و قابل‌ایندکس بماند.
import type { CSSProperties, ReactNode } from 'react'
import { landingPalette, type LandingPaletteKey } from '@/config/landing'
// اسکریپت بوت نشانگر نشست (کارت ۰۴ از ۰۰) — باید پیش از paint بنشیند تا CSS اسلات درست را قبل از
// hydration انتخاب کند (همان الگوی next-themes، PACK.md §۳). Server-renderable، بی 'use client'.
import { SessionIndicatorScript } from '@atlas/auth/session'

// blueDeep → --lk-blue-deep
const toVar = (key: LandingPaletteKey) => `--lk-${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`

const paletteVars = Object.fromEntries(
  (Object.keys(landingPalette) as LandingPaletteKey[]).map((k) => [toVar(k), landingPalette[k]]),
) as CSSProperties

export default function LandingLayout({ children }: { children: ReactNode }) {
  return (
    // ⚠️ این سه کلاس چیدمانی الزامی‌اند، نه سلیقه — `app/layout.tsx:14` روی `<body>` کلاس‌های پوسته‌ی
    // داشبورد مترونیک را دارد (`flex h-full`)، پس این wrapper یک flex item در یک ردیف RTL است
    // (همان تله‌ی وکالتخانه، docs/vakil-yar/features/landing-and-mobile-nav.md §۷-۱):
    //   `w-full`     — بدون آن عرض از max-content می‌آید (همان max-w-6xl داخلی) و چون margin خودکار
    //                  ندارد به ابتدای ردیف، یعنی **سمت راست**، می‌چسبد.
    //   `self-start` — بدون آن `align-items: stretch` ارتفاع را روی ارتفاع viewport قطعی می‌کند، محتوا
    //                  بیرون می‌زند و زیر بخش‌های بی‌پس‌زمینه `bg-background` سفید body دیده می‌شود.
    //   `min-h-dvh`  — `min-h-full` به ارتفاع body (= viewport) گره می‌خورد؛ این مستقل است.
    // `auth-layout` و `dashboard-layout` همین را با `grow` حل کرده‌اند. مرتبشان نکن.
    //
    // `dir="rtl"` و `bg`/`text` صریح: لندینگ به تم تاریک/روشن داشبورد (ThemeProvider) وابسته نیست.
    <div
      dir="rtl"
      className="w-full self-start min-h-dvh bg-[var(--lk-paper)] text-[var(--lk-ink)] antialiased"
      style={paletteVars}
    >
      <SessionIndicatorScript />
      {children}
    </div>
  )
}
