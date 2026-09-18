'use client'

import { Footer as CoreFooter } from '@atlas/ui'

export function Footer() {
  return (
    <CoreFooter
      copyrightText="سامانه مدیریت اعتبارات"
      nav={
        <>
          <span className="hover:text-primary">پیشخوان</span>
          <span className="hover:text-primary">گزارش‌ها</span>
          <span className="hover:text-primary">تنظیمات</span>
          <span className="hover:text-primary">پشتیبانی</span>
        </>
      }
    />
  )
}
