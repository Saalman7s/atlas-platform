// صفحه‌ی فرود عمومی سازمان هوشمند — پالت مخصوص این route group است (کارت ۰۷).
// رنگ‌ها از landingPalette (config/landing.ts) به‌صورت CSS custom property محلی `--so-*` تزریق
// می‌شوند؛ globals.css و داشبورد دست‌نخورده‌اند.
// حالت تاریک: هم class-based (.dark) هم media-based برای پوشش کامل.
// Server Component — صفحه باید سریع و قابل‌ایندکس بماند.
import type { CSSProperties, ReactNode } from 'react'
import { landingPalette, type LandingPaletteKey } from '@/config/landing'

// blueDeep → --so-blue-deep
const toVar = (key: LandingPaletteKey) =>
  `--so-${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`

const paletteVars = Object.fromEntries(
  (Object.keys(landingPalette) as LandingPaletteKey[]).map((k) => [toVar(k), landingPalette[k]]),
) as CSSProperties

// متغیرهای حالت تاریک — بخش‌های روشن تیره‌تر می‌شوند؛ هیرو و ناوبار از پیش تیره‌اند
const darkOverrides = `
  --so-paper: #0F0A1E;
  --so-paper-alt: #1A0D30;
  --so-line: #2D1B5A;
  --so-ink: #E8E0FF;
  --so-ink-muted: #A09BB8;
  --so-purple-tint: #2D1B5A;
  --so-pink-tint: #2A0F2A;
  --so-green-tint: #052015;
  --so-blue-tint: #071428;
  --so-orange-tint: #1F0F02;
  --so-violet-tint: #1E0A3C;
`

export default function LandingLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <style>{`
        [data-so-landing] { }
        @media (prefers-color-scheme: dark) { [data-so-landing] { ${darkOverrides} } }
        html.dark [data-so-landing] { ${darkOverrides} }
      `}</style>
      {/* ⚠️ سه کلاس الزامی:
          `w-full`     — بدون آن flex item به سمت راست می‌چسبد (body از app/layout.tsx flex RTL است)
          `self-start` — بدون آن stretch ارتفاع را قفل می‌کند و محتوا بیرون می‌زند
          `min-h-dvh`  — مستقل از ارتفاع body (همان تله‌ی وکالتخانه، اعتبار) */}
      <div
        data-so-landing
        dir="rtl"
        className="w-full self-start min-h-dvh bg-[var(--so-paper)] text-[var(--so-ink)] antialiased"
        style={paletteVars}
      >
        {children}
      </div>
    </>
  )
}
