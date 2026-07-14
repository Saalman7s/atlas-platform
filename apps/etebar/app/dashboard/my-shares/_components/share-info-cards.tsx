// Source: پترن ~/projects/shaback/frontend/.../highlighted-posts.tsx — با آیکون‌بج ساده‌ی خودِ این اپ به‌جای HexagonBadge
import { Fragment } from 'react'
import { KeenIcon } from '@atlas/ui'
import { Card, CardContent } from '@atlas/ui'
import { SHARE_ABSOLUTE_MAX } from '@/lib/utils/shares'

interface InfoItem {
  icon: string
  title: string
  summary: string
}

const items: InfoItem[] = [
  {
    icon: 'calculator',
    title: 'سقف مجاز خرید',
    summary: `طبق تصمیم هیئت‌مدیره، هر عضو می‌تواند سهام خود را تا سقف ${SHARE_ABSOLUTE_MAX} سهم افزایش دهد.`,
  },
  {
    icon: 'shield-tick',
    title: 'پرداخت آنلاین امن',
    summary: 'خرید سهم از طریق درگاه پرداخت آنلاین (زیبال) انجام می‌شود و بلافاصله پس از پرداخت موفق، سهام شما به‌روز می‌شود.',
  },
  {
    icon: 'information-2',
    title: 'تخصیص اولیه توسط مدیریت',
    summary: 'اولین سهام هر عضو توسط مدیریت تعاونی تخصیص داده می‌شود؛ پس از آن می‌توانید خودتان سهم بیشتری بخرید.',
  },
]

export function ShareInfoCards() {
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
