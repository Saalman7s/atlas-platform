// صفحه‌ی فرود عمومی — پالت سرمه‌ای/طلایی/کرم مخصوص همین route group است (بند ۳ سند
// docs/vakil-yar/features/landing-and-mobile-nav.md). داشبورد (app/dashboard/**) روی
// توکن‌های Metronic در globals.css سوار است و از این‌جا هیچ‌چیز نمی‌خواند.
//
// رنگ‌ها به‌صورت CSS custom property محلی (فقط داخل همین درخت) از config/branding.ts
// تزریق می‌شوند — نه با دست‌کاری globals.css سراسری و نه هاردکد هگز در .tsx (قاعده‌ی S1-R).
// Server Component عمداً — صفحه‌ی فرود باید سریع/قابل‌ایندکس بماند؛ فقط بخش‌های
// تعاملی زیرش 'use client' می‌شوند (بند ۷).
import type { ReactNode } from 'react'
import { branding } from '@/config/branding'

export default function LandingLayout({ children }: { children: ReactNode }) {
  return (
    <div
      className="min-h-full bg-[var(--lk-navy)] text-[var(--lk-cream)]"
      style={
        {
          '--lk-navy': branding.colors.navy,
          '--lk-navy-elevated': branding.colors.navyElevated,
          '--lk-gold': branding.colors.gold,
          '--lk-cream': branding.colors.cream,
          '--lk-teal': branding.colors.teal,
        } as React.CSSProperties
      }
    >
      {children}
    </div>
  )
}
