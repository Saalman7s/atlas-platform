// صفحه‌ی فرود عمومی — تم روشن (۱۴۰۵/۰۷/۲۲) و پالت سرمه‌ای/طلایی/کرم مخصوص همین route group است (بند ۳ سند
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
    // ⚠️ این سه کلاس چیدمانی الزامی‌اند، نه سلیقه — `app/layout.tsx` روی `<body>` کلاس‌های
    // پوسته‌ی داشبورد مترونیک را دارد (`flex h-full`)، پس این wrapper یک flex item در یک
    // ردیف RTL است:
    //   `w-full`     — بدون آن، عرض از max-content می‌آید (۱۱۵۲px = همان max-w-6xl داخلی) و
    //                  چون margin خودکار ندارد به ابتدای ردیف یعنی **سمت راست** می‌چسبد.
    //   `self-start` — بدون آن، align-items: stretch ارتفاع را روی ارتفاع خط (۹۰۰px) قطعی
    //                  می‌کند و محتوای ۴۵۰۰ پیکسلی بیرون می‌زند؛ آن‌وقت پس‌زمینه‌ی لندینگ فقط
    //                  یک صفحه را می‌پوشاند و زیر سکشن‌هایی که پس‌زمینه‌ی خودشان را ندارند،
    //                  `bg-background` سفیدِ body دیده می‌شود.
    //   `min-h-dvh`  — `min-h-full` به ارتفاع body گره می‌خورد که ۹۰۰px است؛ این مستقل است.
    // `auth-layout` و `dashboard-layout` همین مسئله را با `grow` حل کرده‌اند.
    <div
      className="w-full self-start min-h-dvh bg-[var(--lk-paper)] text-[var(--lk-ink)]"
      style={
        {
          '--lk-navy': branding.colors.navy,
          '--lk-navy-elevated': branding.colors.navyElevated,
          '--lk-gold': branding.colors.gold,
          '--lk-cream': branding.colors.cream,
          '--lk-teal': branding.colors.teal,
          '--lk-paper': branding.colors.paper,
          '--lk-paper-alt': branding.colors.paperAlt,
          '--lk-ink': branding.colors.ink,
          '--lk-ink-muted': branding.colors.inkMuted,
          '--lk-line': branding.colors.line,
          '--lk-accent': branding.colors.accent,
        } as React.CSSProperties
      }
    >
      {children}
    </div>
  )
}
