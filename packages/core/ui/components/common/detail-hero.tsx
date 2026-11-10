// Source: vendor/metronic/metronic-tailwind-html-demos/dist/html/demo7/public-profile/profiles/
// default.html:1949-1989 — the centred hero of the Metronic detail page (background → container →
// media → title row → badge row → info row). Its React form in this repo is
// packages/core/ui/components/common/user-hero.tsx; the structure here was lifted from
// apps/barname/app/dashboard/waybills/[id]/_components/waybill-hero.tsx, the boxed variant of the
// same block. The user-management detail page
// (vendor/.../user-management/users/[id]/components/user-hero.tsx) is a different, left-aligned
// hero and is NOT the reference for this component.
//
// 🔴 Why this is a second component and `UserHero` was not rewritten onto it: `UserHero`'s data
// shape is a person (avatar, `mailto:` links, `info[].email`) and it hardcodes a background image
// path under `/media/images/2600x1200/`. It is consumed today by apps/etebar (2 files) and
// apps/shaback (2 files), and apps/payroll + apps/aatilis-panel keep local copies; this wave
// touches no other app. "Rewrite `UserHero` on top of `DetailHero`" is an open CORE row
// (docs/barbari-demo/tasks/demo-1/PACK.md §۶) — it is a decision already taken, do not re-take it.
//
// Deliberate differences from upstream:
//   • no `<Container>` wrap (upstream `kt-container-fixed`, kept by `UserHero`): this variant is
//     meant to sit inside page content that is already contained. A full-bleed consumer wraps it.
//   • no background by default — see `backgroundImage`.
//   • info icon is `text-base` (upstream HTML `text-sm`), matching `UserHero` so that the later
//     `UserHero`-on-`DetailHero` rewrite is pixel-neutral.
import { ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { KeenIcon } from '../ui/keenicons';

export interface DetailHeroInfo {
  /** KeenIcon name, e.g. `calendar`. Omitted = label only. */
  icon?: string;
  label: ReactNode;
}

export interface DetailHeroProps {
  /** Centred headline. `ReactNode`, so a consumer can style its own identity string (a serial
   * number in `font-mono`, say) without this component knowing the domain. */
  title: ReactNode;
  /** Media above the title — upstream is an avatar `<img>`; an icon badge or logo fits the slot. */
  media?: ReactNode;
  /** The badge row under the title: already-rendered `<Badge>` elements, so variants and labels
   * stay with the consumer that owns them (rule ۱۳). */
  badges?: ReactNode;
  info?: DetailHeroInfo[];
  /** Absolute URL of the hero background. Default `null` = no background and **no `style`
   * attribute at all** — a hero image that an app's `public/media/**` does not carry renders as a
   * ۴۰۴ on every detail page, which is exactly what `UserHero`'s hardcoded path does in apps that
   * ship a narrowed `public/`. Opt in, never inherit. */
  backgroundImage?: string | null;
  /** Outer wrapper — background/border/rounding/margin of the variant. */
  className?: string;
  /** Inner column — upstream vertical rhythm is `py-4 lg:pt-5 lg:pb-10`; a boxed variant usually
   * wants it symmetric (`lg:py-7`). */
  contentClassName?: string;
}

export function DetailHero({
  title,
  media,
  badges,
  info,
  backgroundImage = null,
  className,
  contentClassName,
}: DetailHeroProps) {
  return (
    <div
      className={cn('bg-center bg-cover bg-no-repeat', className)}
      style={backgroundImage ? { backgroundImage: `url('${backgroundImage}')` } : undefined}
    >
      <div
        className={cn('flex flex-col items-center gap-2 lg:gap-3.5 py-4 lg:pt-5 lg:pb-10', contentClassName)}
      >
        {media}
        <div className="flex flex-col items-center gap-1.5">
          <div className="text-lg leading-5 font-semibold text-mono">{title}</div>
          {/* TODO: upstream (default.html:1958) renders a "verified" check svg beside the name.
              There is no generic datum for it here; a consumer that has one puts it in `title`. */}
          {badges && <div className="flex flex-wrap justify-center gap-2">{badges}</div>}
        </div>
        {info && info.length > 0 && (
          <div className="flex flex-wrap justify-center gap-1 lg:gap-4.5 text-sm">
            {info.map((item, index) => (
              <div className="flex gap-1.25 items-center" key={index}>
                {item.icon && (
                  <KeenIcon icon={item.icon} className="text-base text-muted-foreground" />
                )}
                {/* TODO: upstream's last info item is a `mailto:` link (default.html:1981) —
                    `UserHero` models that as `info[].email`. Kept out of this generic hero: a
                    consumer passes a `<Link>` as `label`. */}
                <span className="text-secondary-foreground font-medium">{item.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
