'use client'

// دیالوگ «درباره‌ی سازمان هوشمند» — SMO-M31/13
// محتوا از docs/smart-org/README.md و BRIEF.md گردآوری شده.
// اطلاعات فوتر سابق (نام، شعار) هم پایین دیالوگ آمده.

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@atlas/ui'
import { branding } from '@/config/branding'

interface AboutDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function AboutDialog({ open, onOpenChange }: AboutDialogProps) {
  const currentYear = new Date().getFullYear()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-md"
        dir="rtl"
        aria-describedby="about-description"
      >
        <DialogHeader>
          <DialogTitle className="text-right text-lg font-semibold">
            درباره‌ی {branding.name}
          </DialogTitle>
        </DialogHeader>

        <div id="about-description" className="space-y-4 text-sm text-right leading-relaxed">
          <p className="text-muted-foreground">
            {branding.description}
          </p>

          <div className="space-y-2">
            <p className="font-medium text-foreground">قابلیت‌ها:</p>
            <ul className="space-y-1 text-muted-foreground list-none">
              <li className="flex items-start gap-2">
                <span className="mt-1 shrink-0 h-1.5 w-1.5 rounded-full bg-primary/60" />
                <span>مدیریت سشن‌های هوشمند و گفتگو با دستیارهای هوش مصنوعی</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 shrink-0 h-1.5 w-1.5 rounded-full bg-primary/60" />
                <span>مدیریت دستگاه‌ها و ایستگاه‌های سازمانی</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 shrink-0 h-1.5 w-1.5 rounded-full bg-primary/60" />
                <span>چارت سازمانی، مدیریت کاربران و واحدهای سازمان</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 shrink-0 h-1.5 w-1.5 rounded-full bg-primary/60" />
                <span>قابل استقرار آنلاین (SaaS) و on-premise</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t pt-3 mt-2 flex justify-between items-center text-xs text-muted-foreground">
          <span>ساخته‌شده توسط آتیلیس</span>
          <span>
            {currentYear} &copy; {branding.name} — {branding.tagline}
          </span>
        </div>
      </DialogContent>
    </Dialog>
  )
}
