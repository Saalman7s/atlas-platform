import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import Link from 'next/link'
import { SquarePen } from 'lucide-react'

const CATEGORIES: Record<string, string> = {
  GROCERY: 'مواد غذایی', CLOTHING: 'پوشاک', ELECTRONICS: 'لوازم الکترونیکی',
  FURNITURE: 'مبلمان', PHARMACY: 'داروخانه', APPLIANCE: 'لوازم خانگی',
  HARDWARE: 'ابزار و سخت‌افزار', FOOD_SERVICE: 'خدمات غذایی', OTHER: 'سایر',
}

interface Props {
  supplier: {
    id: string; code: string; name: string; ownerName?: string | null
    phone?: string | null; mobile?: string | null; city?: string | null
    province?: string | null; address?: string | null; nationalId?: string | null
    registrationNo?: string | null; commissionRate: unknown; category: string
    isActive: boolean
  }
}

export function SupplierInfoCard({ supplier: s }: Props) {
  const rows = [
    { label: 'کد فروشگاه', value: s.code },
    { label: 'نام مالک', value: s.ownerName || '—' },
    { label: 'دسته‌بندی', value: CATEGORIES[s.category] || s.category },
    { label: 'شماره تماس', value: s.phone || '—' },
    { label: 'موبایل', value: s.mobile || '—' },
    { label: 'شهر', value: s.city || '—' },
    { label: 'استان', value: s.province || '—' },
    { label: 'کمیسیون', value: `${s.commissionRate}٪` },
    { label: 'شناسه ملی', value: s.nationalId || '—' },
    { label: 'شماره ثبت', value: s.registrationNo || '—' },
  ]
  return (
    <Card className="min-w-full">
      <CardHeader>
        <CardTitle>اطلاعات فروشگاه</CardTitle>
        <Badge variant={s.isActive ? 'success' : 'destructive'} appearance="light" size="sm">
          {s.isActive ? 'فعال' : 'غیرفعال'}
        </Badge>
      </CardHeader>
      <CardContent className="kt-scrollable-x-auto pb-3 p-0">
        <Table className="align-middle text-sm text-muted-foreground">
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.label}>
                <TableCell className="py-2.5 min-w-36 font-normal">{row.label}</TableCell>
                <TableCell className="py-2.5 w-full text-foreground font-normal">{row.value}</TableCell>
                <TableCell className="py-2.5 text-center">
                  <Link href={`/dashboard/suppliers/${s.id}/edit`}>
                    <Button variant="ghost" mode="icon"><SquarePen size={15} className="text-primary" /></Button>
                  </Link>
                </TableCell>
              </TableRow>
            ))}
            {s.address && (
              <TableRow>
                <TableCell className="py-2.5 font-normal">آدرس</TableCell>
                <TableCell className="py-2.5 text-foreground font-normal" colSpan={2}>{s.address}</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
