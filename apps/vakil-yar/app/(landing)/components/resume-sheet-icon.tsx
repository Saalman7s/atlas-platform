// آیکون «رزومه‌ات را بساز» در مدار هیرو — برگه‌ای با عکس آدمک در گوشه‌ی بالا (سبک رزومه) و دو ردیف (سعید ۱۴۰۵/۰۷/۲۲؛
// نسخه‌ی اول با قاب و نقطه‌ها «جزئیاتش زیاد و ریز» بود ⇒ ساده و درشت). lucide چنین آیکونی ندارد؛ هم‌سبک lucide (۲۴×۲۴، stroke، گوشه‌ی گرد)
// تا انیمیشن کشیدن تکه‌تکه‌ی hero-orbit.module.css (`.icon > *`) رویش هم کار کند.
import type { SVGProps } from 'react'

export function ResumeSheetIcon({ strokeWidth = 2, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {/* برگه */}
      <rect x="4" y="2" width="16" height="20" rx="2.5" />
      {/* آدمک درشت در گوشه‌ی بالا-راست */}
      <circle cx="14.5" cy="7" r="2" />
      <path d="M11.5 12.5a3 3 0 0 1 6 0" />
      {/* دو ردیف */}
      <path d="M8 16.5h8M8 19h5" />
    </svg>
  )
}
