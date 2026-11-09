// Source: apps/barname/app/dashboard/reports/monthly/page.tsx:117-160 (card ۱۰ — the
// `Card`+`CardTable`+`<table>`+`EmptyState` block), itself from
// apps/etebar/app/dashboard/reports/financial/page.tsx.
//
// Why that source and not `etebar/overview/_components/teams.tsx` (the reference's own "recent
// rows" card): `teams.tsx` is a ۲۲۵-line client `DataGrid` with row selection and a dropdown
// menu, none of which a top-۵ list has any use for, and it would be the only client-side table on
// an otherwise fully server-rendered page. The report table markup is the same Metronic card
// family, already in this app, and stays a server component.
import Link from 'next/link'
import { Card, CardHeader, CardTable, CardTitle, EmptyState } from '@atlas/ui'
import { formatCurrency } from '@/lib/utils'
import { formatCount } from './format-count'

export interface TopCityItem {
  cityId: string
  cityName: string
  count: number
  amountRials: number
  /** The filtered page that proves this row — `/dashboard/reports/monthly?city=…` for a reports
   * role, `/dashboard/waybills?dest=…` otherwise (§ت۹). */
  href?: string
}

export function TopCities({ title, items }: { title: string; items: TopCityItem[] }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardTable>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-muted-foreground text-xs">
              <th className="px-5 py-3 text-start font-medium">شهر مقصد</th>
              <th className="px-5 py-3 text-end font-medium">تعداد بارنامه</th>
              <th className="px-5 py-3 text-end font-medium">جمع مبلغ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map((item) => (
              <tr key={item.cityId} className="hover:bg-muted/30 transition-colors">
                <td className="px-5 py-3 font-medium">
                  {item.href ? (
                    <Link href={item.href} className="hover:text-primary">
                      {item.cityName}
                    </Link>
                  ) : (
                    item.cityName
                  )}
                </td>
                <td className="px-5 py-3 text-end">{formatCount(item.count)}</td>
                <td className="px-5 py-3 text-end font-medium">{formatCurrency(item.amountRials)}</td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={3} className="p-4">
                  <EmptyState
                    title="بارنامه‌ای در این ماه ثبت نشده"
                    description="به محض ثبت اولین بارنامه‌ی این ماه، پرمقصدترین شهرها همین‌جا دیده می‌شود"
                    illustration="18"
                  />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </CardTable>
    </Card>
  )
}
