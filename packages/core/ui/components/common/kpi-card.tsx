// Source: vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/index.html:5256-5300 — the
// "channel stats" tile of the demo1 dashboard (`kt-card flex-col justify-between gap-6 h-full` →
// media row → `flex flex-col gap-1 pb-4 px-5` with `text-3xl font-semibold text-mono` value over a
// `text-sm font-normal` label). Its React form is the same demo's `channel-stats` partial.
//
// Lifted from the two shapes the same tile had grown in apps/barname:
//   • app/dashboard/overview/_components/stats-grid.tsx  → `variant="stacked"` (icon chip above,
//     value and label at the bottom) — the upstream shape.
//   • app/dashboard/overview/_components/dashboard-kpi-cards.tsx → `variant="inline"` (label,
//     value and sub-line in a column with the icon chip pushed to the end of the row).
// Both of those files now map their domain item type onto these props and own nothing else.
// No text of its own and no Persian (rule ۱۳): every string is a prop.
//
// Two behaviours that are not obvious from the markup and are deliberately part of the component,
// because they are house rules rather than one page's styling:
//
//  ۱. `href` wraps the WHOLE tile in a `Link`, as the outer element. Metronic's `Card` is not an
//     `asChild` component, so there is no way to make the card itself the anchor; nesting a
//     `<Link>` inside the card body would make only the text clickable and would quietly change
//     the hit area between a linked and an unlinked tile. The house rule behind it: a KPI links to
//     the page that proves its number, so the number can always be checked.
//
//  ۲. `sample` renders «—» as the value and marks the tile with a badge. **No number is ever
//     computed at render time.** A tile the data model cannot support keeps its place (rule ۲:
//     the element stays, it is not deleted), but a placeholder figure would change on every
//     refresh and read as a broken page in a live demo. `sample` therefore overrides `value`
//     rather than trusting the caller, and also suppresses `change` — a delta on an invented
//     number is the same lie twice.
//
// Deliberate differences from upstream, all inherited from the first consumer:
//   • upstream's media slot is a brand logo `<img class="w-7 mt-4 ms-5">`; here it is a
//     `size-12 rounded-xl` icon chip driven by `KeenIcon`, because this platform's sidebar and
//     toolbars are KeenIcon-based and mixing two icon families on one page is visible. The app
//     files it came from had already converted `lucide-react` to `KeenIcon` for that reason —
//     that conversion is the platform pattern, not a drift from upstream to be undone.
//   • label colour is `text-muted-foreground`, not upstream's `text-secondary-foreground`:
//     the apps that use this tile (etebar, barname) standardised on the muted token.
//   • no `channel-stats-bg` background image: upstream's tile sits on a `2600x1600` asset that
//     an app's narrowed `public/media/**` does not necessarily ship (see `DetailHero`'s note on
//     the same trap). A consumer that wants one passes `className`.
//   • bottom padding `pb-5` (upstream `pb-4`), matching the `px-5`/`gap-5` rhythm of the rest of
//     the overview page.
import { ReactNode } from 'react';
import Link from 'next/link';
import { cn } from '../../lib/utils';
import { Badge } from '../ui/badge';
import { Card, CardContent } from '../ui/card';
import { KeenIcon } from '../ui/keenicons';

/** Default label of the `sample` badge. English on purpose — a localised label is a `badge` prop,
 * so that no translated string lives in this package (rule ۱۳). */
const SAMPLE_BADGE_LABEL = 'Sample';

/** The value shown instead of a figure on a `sample` tile. */
const SAMPLE_VALUE = '—';

export type KpiCardVariant = 'stacked' | 'inline';

export interface KpiCardProps {
  /** What the figure is. `ReactNode`, so a consumer can mark up part of it. */
  label: ReactNode;
  /** The figure itself, **already formatted** by the consumer (digits, currency, separators are
   * locale decisions this package does not take). Ignored when `sample` is set. */
  value: ReactNode;
  /** KeenIcon name — same vocabulary as an app's `config/menu.ts`. Omitted = no icon chip. */
  icon?: string;
  /** Token classes for the icon chip, e.g. `bg-primary/10 text-primary`. */
  iconClassName?: string;
  /** The page that proves this number; wraps the whole tile in a `Link`. See note ۱ above. */
  href?: string;
  /** Period-over-period delta in percent. `null`/`undefined` = not shown — pass `null` rather
   * than `0` when the previous period was zero, since a change "from zero" has no percentage. */
  change?: number | null;
  /** Rendered after the sign of `change`; defaults to `{abs}%`. The consumer supplies its own
   * digits and wording (e.g. «۱۲٪ نسبت به ماه قبل») — this package formats no numbers. */
  changeLabel?: ReactNode;
  /** Secondary line under the value — which day or month the figure covers, a breakdown, a note. */
  hint?: ReactNode;
  /** Rule ۲: a kept element with no real data behind it. Forces the value to «—». See note ۲. */
  sample?: boolean;
  /** Badge in the tile's corner. Supplies the localised label of a `sample` tile; also usable on
   * a non-sample tile for a status chip. */
  badge?: ReactNode;
  /** `stacked` = upstream shape (default). `inline` = label/value column with the icon at the end. */
  variant?: KpiCardVariant;
  /** Extra classes on the `Card`. */
  className?: string;
}

function IconChip({ icon, iconClassName, className }: { icon: string; iconClassName?: string; className?: string }) {
  return (
    <div className={cn('size-12 rounded-xl flex items-center justify-center', iconClassName, className)}>
      <KeenIcon icon={icon} className="text-xl" />
    </div>
  );
}

export function KpiCard({
  label,
  value,
  icon,
  iconClassName,
  href,
  change,
  changeLabel,
  hint,
  sample = false,
  badge,
  variant = 'stacked',
  className,
}: KpiCardProps) {
  // Note ۲: on a sample tile the caller's `value` is not trusted — «—» wins, always.
  const shownValue = sample ? SAMPLE_VALUE : value;
  const badgeNode = badge ?? (sample ? (
    <Badge variant="warning" appearance="light" size="sm">
      {SAMPLE_BADGE_LABEL}
    </Badge>
  ) : null);
  // A delta belongs to a real figure only.
  const shownChange = sample ? null : change;
  const changeNode =
    shownChange === null || shownChange === undefined ? null : (
      <p className={cn('text-xs font-medium', shownChange >= 0 ? 'text-success' : 'text-destructive')}>
        {shownChange >= 0 ? '+' : '−'}
        {changeLabel ?? `${Math.abs(shownChange)}%`}
      </p>
    );

  const tile =
    variant === 'inline' ? (
      <Card className={cn('p-5 flex items-start justify-between gap-4 h-full', className)}>
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <p className="text-sm text-muted-foreground">{label}</p>
            {badgeNode}
          </div>
          <p className="text-2xl font-bold text-mono">{shownValue}</p>
          {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
          {changeNode}
        </div>
        {icon ? <IconChip icon={icon} iconClassName={iconClassName} className="shrink-0" /> : null}
      </Card>
    ) : (
      <Card className={cn('h-full', className)}>
        <CardContent className="p-0 flex flex-col justify-between gap-6 h-full">
          <div className="flex items-start justify-between mt-5 px-5">
            {icon ? <IconChip icon={icon} iconClassName={iconClassName} /> : <span />}
            {badgeNode}
          </div>
          <div className="flex flex-col gap-1 pb-5 px-5">
            <span className="text-3xl font-semibold text-mono">{shownValue}</span>
            <span className="text-sm font-normal text-muted-foreground">{label}</span>
            {hint ? <span className="text-xs font-normal text-muted-foreground/70">{hint}</span> : null}
            {changeNode}
          </div>
        </CardContent>
      </Card>
    );

  // Note ۱: the `Link` is the outer element — `Card` is not `asChild`.
  if (href) {
    return (
      <Link href={href} className="block h-full">
        {tile}
      </Link>
    );
  }
  return <div className="h-full">{tile}</div>;
}

/** Column counts kept as literal class strings: Tailwind scans source text, so a template-built
 * `grid-cols-${n}` would not be emitted. */
const GRID_COLUMNS: Record<2 | 3 | 4, string> = {
  2: 'grid-cols-2',
  3: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
  4: 'grid-cols-2 lg:grid-cols-4',
};

export interface KpiGridProps {
  children: ReactNode;
  /** Columns at the widest breakpoint. Layout only — this component holds no data and no query. */
  columns?: 2 | 3 | 4;
  className?: string;
}

export function KpiGrid({ children, columns = 4, className }: KpiGridProps) {
  return (
    <div className={cn('grid gap-5 lg:gap-7.5 items-stretch', GRID_COLUMNS[columns], className)}>{children}</div>
  );
}
