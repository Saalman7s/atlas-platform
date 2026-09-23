// Source: packages/core/ui/components/layouts/footer.tsx (همان مسیری که apps/etebar می‌رود)
// نسخه‌ی قبلی فوترِ تک‌خطیِ وسط‌چین خودش را داشت؛ چیدمان مترونیک دو ستونی است:
// کپی‌رایت در یک سمت و ناوبری در سمت دیگر (و زیر md روی هم).
'use client'

import { Footer as CoreFooter } from '@atlas/ui'
import { branding } from '@/config/branding'

export function Footer() {
  return (
    <CoreFooter
      copyrightText={`${branding.legalName} — شماره ثبت ${branding.registrationNumber}`}
      nav={
        <>
          <span className="hover:text-primary">{branding.tagline}</span>
          <span className="hover:text-primary">راهنما</span>
          <span className="hover:text-primary">پشتیبانی</span>
        </>
      }
    />
  )
}
