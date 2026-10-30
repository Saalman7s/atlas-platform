'use client'

import { Footer as CoreFooter } from '@atlas/ui'

export function Footer() {
  return (
    <CoreFooter
      copyrightText="سامانه مدیریت اعتبارات"
      nav={
        <span className="flex items-center gap-1">
          پیاده‌سازی:
          <a
            href="https://aatilis.ir"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-gradient-to-r from-muted-foreground via-primary to-muted-foreground bg-[length:200%_100%] bg-[position:0%_0] bg-clip-text font-medium text-transparent motion-safe:transition-[background-position] motion-safe:duration-700 hover:bg-[position:100%_0] focus-visible:bg-[position:100%_0]"
          >
            شرکت آتیلیس
          </a>
        </span>
      }
    />
  )
}
