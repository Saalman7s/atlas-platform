// Source: apps/etebar/components/layouts/footer/footer.tsx
'use client'

import { Footer as CoreFooter } from '@atlas/ui'

export function Footer() {
  return (
    <CoreFooter
      copyrightText="سامانه میزبان — مدیریت اسکان و میزبانی"
      nav={
        <>
          <span className="hover:text-primary">داشبورد</span>
          <span className="hover:text-primary">تنظیمات</span>
          <span className="hover:text-primary">پشتیبانی</span>
        </>
      }
    />
  )
}
