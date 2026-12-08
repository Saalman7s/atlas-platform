export const metadata = { title: 'رشدانه — خانه' }

import Link from 'next/link'

const features = [
  { href: '/dashboard/books', label: 'کتاب‌ها', emoji: '📚' },
  { href: '/dashboard/library', label: 'کتابخانهٔ من', emoji: '📖' },
  { href: '/dashboard/feed', label: 'فید اجتماعی', emoji: '💬' },
  { href: '/dashboard/compose', label: 'نوشتن پست', emoji: '✍️' },
  { href: '/dashboard/goals', label: 'اهداف مطالعه', emoji: '🎯' },
  { href: '/dashboard/growth', label: 'رشد و XP', emoji: '📈' },
  { href: '/dashboard/profile', label: 'پروفایل', emoji: '👤' },
  { href: '/dashboard/notifications', label: 'اعلان‌ها', emoji: '🔔' },
  { href: '/dashboard/messages', label: 'پیام‌ها', emoji: '✉️' },
  { href: '/dashboard/search', label: 'جست‌وجو', emoji: '🔍' },
  { href: '/dashboard/challenges', label: 'چالش‌ها', emoji: '🏆' },
  { href: '/dashboard/shop', label: 'فروشگاه', emoji: '🛒' },
  { href: '/dashboard/reviews', label: 'نقدها', emoji: '📝' },
  { href: '/dashboard/settings', label: 'تنظیمات', emoji: '⚙️' },
  { href: '/dashboard/about', label: 'دربارهٔ رشدانه', emoji: 'ℹ️' },
]

export default function DashboardHome() {
  return (
    <div className="container mx-auto p-6">
      <h1 className="text-2xl font-bold mb-2">رشدانه</h1>
      <p className="text-muted-foreground mb-6">شبکهٔ اجتماعی کتاب‌خوانی</p>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {features.map((f) => (
          <Link
            key={f.href}
            href={f.href}
            className="flex flex-col items-center justify-center gap-2 rounded-xl border bg-card p-4 text-center hover:bg-muted transition-colors"
          >
            <span className="text-2xl">{f.emoji}</span>
            <span className="text-sm font-medium">{f.label}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}
