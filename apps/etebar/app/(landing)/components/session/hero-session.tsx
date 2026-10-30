'use client'

// جزیره‌ی نشست هیرو — یک نمونه در hero.tsx. render-prop از Server Component قابل انتقال نیست ⇒
// همین wrapper دلیل وجودش است؛ رشته‌ها prop می‌آیند، `@/config/landing` این‌جا ایمپورت نمی‌شود
// (نه حتی type-only — PACK.md §۴). ارقام فارسی با toLocaleString('fa-IR') همین‌جا، نه `faDigits`
// ی primitives.tsx (آن فایل هم config را می‌آورد).
import type { ReactNode } from 'react'
import { SessionArea } from '@atlas/auth/session/client'
import type { LandingShareState } from '@/app/api/session/landing/route'
import { SessionCtaLink } from './button'
import { HeroSkeleton } from './skeleton'
import styles from './slots.module.css'

/** زیرمجموعه‌ی `LandingContent['session']` که هیرو لازم دارد — همه‌ی شش کلید (هدر فقط سه‌تای
 * اول را می‌خواهد، `header-session.tsx`). */
export interface HeroSessionLabels {
  greeting: string
  panelCta: { label: string; href: string }
  purchaseCta: { label: string; href: string }
  reportCta: { label: string; href: string }
  balance: string
  zeroSharesInvite: string
  awaitingApproval: string
  /** دکمهٔ سوم هیرو — رشته‌ها از `session.credit` ی config (credit-module-toggle کارت ۰۵) */
  credit: {
    disabled: string
    request: { label: string; href: string }
    followUp: { label: string; href: string }
    purchase: { label: string; href: string }
    installments: { label: string; href: string }
  }
  /** نشان «به‌زودی» کنار دکمهٔ غیرفعال */
  soonLabel: string
}

/**
 * خط متنی هیرو — یکی از این چهار حالت، یا هیچ‌کدام (۰ تا یک خط، هیچ‌وقت متن منفی):
 *   ۱) خرید در انتظار تأیید (member && purchaseAwaitingApproval) ⇒ خط خنثی `awaitingApproval`.
 *      PACK.md §۱۱ پاسخ ۳ («یک خط خنثی … + ورود به پیشخوان») — بر §۱۰ بند ۱ مقدم برای همین
 *      زیرحالت، و بر جدول کارت ۰۴ (که این فیلد را نمی‌شناخت) مقدم. هیچ خط دیگری با آن نمی‌آید.
 *   ۲) دوره باز و ۰ سهم ⇒ `zeroSharesInvite` (جمله‌ی رسمی/انگیزشی به‌جای «۰ سهم»).
 *   ۳) دوره باز و سهم > ۰، یا دوره بسته و سهم > ۰ ⇒ `balance`.
 *   ۴) دوره بسته و ۰ سهم، یا کاربر غیرعضو ⇒ هیچ خط (شرط §۱۰ بند ۳: «جمله فقط وقتی معنا دارد که
 *      بشود کاری کرد» — دوره بسته یعنی نمی‌شود).
 */
function resolveLine(labels: HeroSessionLabels, data: LandingShareState): string | null {
  if (data.purchaseAwaitingApproval) return labels.awaitingApproval
  if (data.purchaseOpen && !data.shareQuantity) return labels.zeroSharesInvite
  if (data.shareQuantity && data.shareQuantity > 0) {
    return labels.balance.replace('{count}', data.shareQuantity.toLocaleString('fa-IR'))
  }
  return null
}

/** دکمه‌های هیرو — ترتیب عیناً جدول کارت ۰۴: دوره باز ⇒ [خرید سهام، ورود به پیشخوان]؛ دوره بسته
 * و عضو ⇒ [ورود به پیشخوان، گزارش تعاونی]؛ غیرعضو ⇒ [ورود به پیشخوان]. خرید در انتظار تأیید ⇒
 * فقط [ورود به پیشخوان] (PACK.md §۱۱ پاسخ ۳ — همان دلیل بالا). */
const CREDIT_LABEL_KEY = {
  REQUEST: 'request',
  FOLLOW_UP: 'followUp',
  PURCHASE: 'purchase',
  INSTALLMENTS: 'installments',
} as const

/** دکمهٔ سوم (اعتبار) — فقط برای عضو. کلید خاموش ⇒ span غیرقابل‌کلیک (نه <a>، مثل CtaButton با soon)؛
 * روشن ⇒ یکی از چهار دکمه بر اساس action. هیچ عددی نمایش داده نمی‌شود. */
function CreditButton({ labels, data }: { labels: HeroSessionLabels; data: LandingShareState }) {
  if (!data.member) return null
  if (!data.credit?.enabled) {
    return (
      <span
        aria-disabled="true"
        className="inline-flex cursor-not-allowed items-center justify-center gap-2.5 rounded-2xl border border-dashed border-white/25 px-7 py-3.5 text-lg font-semibold text-white/60"
      >
        {labels.credit.disabled}
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs font-bold text-[var(--lk-blue-soft)]">{labels.soonLabel}</span>
      </span>
    )
  }
  const cta = labels.credit[CREDIT_LABEL_KEY[data.credit.action]]
  return <SessionCtaLink href={cta.href} label={cta.label} variant="onDark" size="lg" />
}

function HeroButtons({ labels, data }: { labels: HeroSessionLabels; data: LandingShareState }) {
  if (data.purchaseAwaitingApproval) {
    return (
      <>
        <SessionCtaLink href={labels.panelCta.href} label={labels.panelCta.label} variant="primary" size="lg" />
        <CreditButton data={data} labels={labels} />
      </>
    )
  }
  if (data.purchaseOpen) {
    return (
      <>
        <SessionCtaLink href={labels.purchaseCta.href} label={labels.purchaseCta.label} variant="onDark" size="lg" />
        <SessionCtaLink href={labels.panelCta.href} label={labels.panelCta.label} variant="primary" size="lg" />
        <CreditButton data={data} labels={labels} />
      </>
    )
  }
  if (data.member) {
    return (
      <>
        <SessionCtaLink href={labels.panelCta.href} label={labels.panelCta.label} variant="primary" size="lg" />
        <SessionCtaLink href={labels.reportCta.href} label={labels.reportCta.label} variant="onDark" size="lg" />
        <CreditButton data={data} labels={labels} />
      </>
    )
  }
  return <SessionCtaLink href={labels.panelCta.href} label={labels.panelCta.label} variant="primary" size="lg" />
}

export function HeroSession({ guest, labels }: { guest: ReactNode; labels: HeroSessionLabels }) {
  return (
    <SessionArea<LandingShareState>
      endpoint="/api/session/landing"
      guest={guest}
      guestClassName={`${styles.guestRow} items-center gap-3.5`}
      // min-h صریح روی خودِ اسلات (نه فقط اسکلت) — کارت ۰۴ `must`: هر رندر حالت واردشده (اسکلت یا
      // آماده، کوتاه‌ترین تا بلندترین) همین کمینه را دارد. عدد از skeleton.tsx (محاسبه‌ی کامل آن‌جا).
      pending={<HeroSkeleton />}
      sessionClassName={`${styles.sessionCol} min-h-[140px]`}
    >
      {({ displayName, data }) => {
        const line = resolveLine(labels, data)
        return (
          <div className="flex flex-col gap-4">
            <p className="text-xl font-extrabold text-white">{labels.greeting.replace('{name}', displayName)}</p>
            {line && <p className="text-base leading-6 text-white/80">{line}</p>}
            <div className="flex flex-wrap items-center gap-3.5">
              <HeroButtons data={data} labels={labels} />
            </div>
          </div>
        )
      }}
    </SessionArea>
  )
}
