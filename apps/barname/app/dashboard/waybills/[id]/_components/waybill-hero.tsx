// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/
// components/user-hero.tsx + packages/core/ui/components/common/user-hero.tsx (the centred
// name / badge-row / info-row hero of the Metronic detail page).
//
// Why page-local and not `UserHero` from `@atlas/ui`: that component's data shape is a person
// (avatar, `mailto:` links, `info[].email`) and its background hardcodes
// `/media/images/2600x1200/bg-1.png`, which `apps/barname/public/media/**` does not carry (card ۱
// narrowed `public/` to `{fonts,media/flags}`) — rendering it here would fire a 404 for the hero
// image on every detail page. The Metronic structure is kept; the person-specific parts are
// replaced by the waybill's identity. No `dir` and no hardcoded colour (rules ۶ و ۱۲).
import { Badge, KeenIcon } from '@atlas/ui'
import type { FreightMode, WaybillStatus } from '@prisma/barname-client'
import { formatCurrency } from '@/lib/utils'
import { freightModeLabels, waybillStatusLabels, waybillStatusVariants } from '../../_lib/waybill-labels'

interface WaybillHeroProps {
  number: string
  status: WaybillStatus
  freightMode: FreightMode
  amount: number
  pieces: number
  originCity: string
  originBranch: string
  destCity: string
  destBranch: string
  /** Already Jalali (`toJalaliDateTime`) — formatting happens once, on the server (rule ۷) */
  issuedAt: string
  closedAt: string | null
}

export function WaybillHero({
  number,
  status,
  freightMode,
  amount,
  pieces,
  originCity,
  originBranch,
  destCity,
  destBranch,
  issuedAt,
  closedAt,
}: WaybillHeroProps) {
  const info: { icon: string; label: string }[] = [
    { icon: 'calendar', label: `صدور: ${issuedAt}` },
    { icon: 'package', label: `${pieces.toLocaleString('fa-IR')} بسته` },
    { icon: 'dollar', label: `${formatCurrency(amount)} — ${freightModeLabels[freightMode]}` },
    ...(closedAt ? [{ icon: 'lock-2', label: `بسته‌شده: ${closedAt}` }] : []),
  ]

  return (
    <div className="bg-accent/40 border border-border rounded-xl mb-5">
      <div className="flex flex-col items-center gap-2 lg:gap-3.5 py-4 lg:py-7">
        <div className="flex items-center justify-center size-14 rounded-full bg-card border border-border">
          <KeenIcon icon="document" className="text-2xl text-primary" />
        </div>
        <div className="flex flex-col items-center gap-1.5">
          <div className="text-lg leading-5 font-semibold text-mono font-mono">{number}</div>
          <div className="flex flex-wrap justify-center gap-2">
            <Badge variant={waybillStatusVariants[status]}>{waybillStatusLabels[status]}</Badge>
            <Badge variant="secondary" className="gap-1.5 px-2 py-0.5">
              {/* جهت مسیر با آیکن، نه با کاراکتر فلش: در متن RTL جهت کاراکتر فلش به سلیقه‌ی
                  فونت/bidi بستگی دارد و وارونه دیده می‌شود (قانون ۸). */}
              <span className="text-xs">
                {originCity} ({originBranch})
              </span>
              <KeenIcon icon="arrow-left" className="text-xs" />
              <span className="text-xs">
                {destCity} ({destBranch})
              </span>
            </Badge>
          </div>
        </div>
        <div className="flex flex-wrap justify-center gap-1 lg:gap-4.5 text-sm">
          {info.map((item) => (
            <div className="flex gap-1.25 items-center" key={item.label}>
              <KeenIcon icon={item.icon} className="text-base text-muted-foreground" />
              <span className="text-secondary-foreground font-medium">{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
