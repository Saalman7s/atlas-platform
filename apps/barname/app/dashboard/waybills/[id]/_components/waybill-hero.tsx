// Source: `DetailHero` from `@atlas/ui` (`packages/core/ui/components/common/detail-hero.tsx`),
// which now carries the Metronic centred-hero markup this file used to hold (card ۲۸, rule ۰).
//
// What is left here is only what is barname: the waybill number, its status / freight-mode labels
// and variants, the origin→destination route badge and the money/pieces/date info row — all of it
// typed against `@prisma/barname-client`, none of it allowed into core (rule ۱۳).
//
// No `backgroundImage` is passed on purpose: `apps/barname/public/media/**` does not carry
// `bg-1.png` (card ۱ narrowed `public/` to `{fonts,media/flags}`), so the hero stays flat and the
// detail page fires no ۴۰۴. The box (`bg-accent/40 border border-border rounded-xl`) is this
// variant's, not core's. No `dir` and no hardcoded colour (rules ۶ و ۱۲).
import { Badge, DetailHero, KeenIcon } from '@atlas/ui'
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
    <DetailHero
      className="bg-accent/40 border border-border rounded-xl mb-5"
      contentClassName="lg:py-7"
      media={
        <div className="flex items-center justify-center size-14 rounded-full bg-card border border-border">
          <KeenIcon icon="document" className="text-2xl text-primary" />
        </div>
      }
      title={<span className="font-mono">{number}</span>}
      badges={
        <>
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
        </>
      }
      info={info}
    />
  )
}
