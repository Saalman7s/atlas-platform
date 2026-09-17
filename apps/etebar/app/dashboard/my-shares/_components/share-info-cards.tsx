'use client'

// Source: پترن ~/projects/shaback/frontend/.../highlighted-posts.tsx — با آیکون‌بج ساده‌ی خودِ این اپ به‌جای HexagonBadge
import { Fragment } from 'react'
import { KeenIcon } from '@atlas/ui'
import { Card, CardContent } from '@atlas/ui'
import { DEFAULT_SHARE_MAX_QUANTITY } from '@/lib/utils/shares'
import { useTenantName } from '@/hooks/use-tenant-name'

interface InfoItem {
  icon: string
  title: string
  summary: string
}

function buildItems(org: string, maxQuantity: number): InfoItem[] {
  return [
    {
      icon: 'calculator',
      title: 'سقف مجاز خرید',
      summary: `طبق تصمیم هیئت‌مدیره، هر عضو می‌تواند سهام خود را تا سقف ${maxQuantity} سهم افزایش دهد.`,
    },
    {
      icon: 'shield-tick',
      title: 'پرداخت آنلاین امن',
      summary: 'خرید سهم از طریق درگاه پرداخت آنلاین (زیبال) انجام می‌شود. برای سهامداران فعلی، سهام بلافاصله پس از پرداخت موفق به‌روز می‌شود.',
    },
    {
      // خرید اول سهامدار جدید بعد از پرداخت به تأیید شرکت تعاونی می‌رود و همان‌جا شمارهٔ عضویت
      // می‌گیرد (SHAREHOLDER_REGISTER.md §۶) — تخصیص دستی «سهام اولیه» توسط مدیریت منسوخ شده
      icon: 'information-2',
      title: 'تأیید عضویت برای عضو جدید',
      summary: `اگر تا امروز سهامدار نبوده‌اید، اولین خرید شما پس از پرداخت برای تأیید عضویت به ${org} می‌رود؛ بعد از تأیید، شمارهٔ عضویت صادر و سهام به موجودی شما اضافه می‌شود.`,
    },
  ]
}

export function ShareInfoCards({ maxQuantity = DEFAULT_SHARE_MAX_QUANTITY }: { maxQuantity?: number }) {
  const items = buildItems(useTenantName(), maxQuantity)

  return (
    <Card>
      <CardContent className="py-8 flex flex-col gap-5 lg:gap-7.5">
        {items.map((item, index) => (
          <Fragment key={index}>
            <div className="flex flex-col items-start gap-2.5">
              <div className="flex items-center justify-center size-11 rounded-full bg-primary/10 mb-1.5">
                <KeenIcon icon={item.icon} className="text-lg text-primary" />
              </div>
              <span className="text-base font-semibold text-mono">{item.title}</span>
              <p className="text-sm text-secondary-foreground">{item.summary}</p>
            </div>
            {index < items.length - 1 && <span className="block border-b border-border" />}
          </Fragment>
        ))}
      </CardContent>
    </Card>
  )
}
