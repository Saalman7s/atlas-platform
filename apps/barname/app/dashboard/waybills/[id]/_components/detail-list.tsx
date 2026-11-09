// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/
// components/user-profile.tsx:87-141 — the `<dl className="grid grid-cols-[auto_1fr] …">` /
// `grid-cols-subgrid` label-value list of the Metronic detail page, verbatim.
//
// Page-local on purpose: it is three lines of Metronic grid markup with no logic, shared by the
// four tabs of this one page. `@atlas/ui` has no equivalent today; if a second app's detail page
// needs it, that is the moment it moves to `packages/core/ui` (rule ۰), not before.
import type { ReactNode } from 'react'

export function DetailList({ children }: { children: ReactNode }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-3 text-sm [&_dt]:text-muted-foreground">
      {children}
    </dl>
  )
}

export function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-subgrid col-span-2 items-baseline">
      <dt className="flex md:w-56">{label}</dt>
      <dd>{children ?? '—'}</dd>
    </div>
  )
}
