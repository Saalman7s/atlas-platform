import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { db } from '@/lib/db'
import { requireRole } from '@/lib/current-user'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { formatCurrency } from '@/lib/utils'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const sup = await db.supplier.findUnique({ where: { id }, select: { name: true } })
  return { title: `${sup?.name || 'فروشگاه'} | اعتبار` }
}

export default async function SupplierDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireRole(['SUPER_ADMIN', 'ADMIN', 'SUPPLIER']).catch(() => null)
  if (!user) redirect('/dashboard')

  const supplier = await db.supplier.findUnique({
    where: { id },
    include: { _count: { select: { creditRequests: true, contracts: true } } },
  })
  if (!supplier) notFound()

  const creditTotal = await db.creditRequest.aggregate({ _sum: { monthlyLimit: true }, where: { supplierId: id, status: 'APPROVED' } })

  const info = [
    { label: 'کد', value: supplier.code },
    { label: 'نام مالک', value: supplier.ownerName || '-' },
    { label: 'شماره تماس', value: supplier.phone || '-' },
    { label: 'موبایل', value: supplier.mobile || '-' },
    { label: 'شهر', value: supplier.city || '-' },
    { label: 'استان', value: supplier.province || '-' },
    { label: 'کمیسیون', value: `${supplier.commissionRate}٪` },
    { label: 'شناسه ملی', value: supplier.nationalId || '-' },
  ]

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>{supplier.name}</ToolbarTitle>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant={supplier.isActive ? 'primary' : 'destructive'}>{supplier.isActive ? 'فعال' : 'غیرفعال'}</Badge>
              <span className="text-sm text-muted-foreground">{supplier.category}</span>
            </div>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href={`/dashboard/suppliers/${id}/edit`}>
              <Button variant="outline" size="sm"><KeenIcon icon="pencil" className="me-1.5" />ویرایش</Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-5">
            <Card className="p-5">
              <h3 className="font-semibold mb-4 text-sm">اطلاعات فروشگاه</h3>
              <div className="grid grid-cols-2 gap-4">
                {info.map((item, i) => (
                  <div key={i}>
                    <div className="text-xs text-muted-foreground">{item.label}</div>
                    <div className="text-sm font-medium mt-0.5">{item.value}</div>
                  </div>
                ))}
              </div>
              {supplier.address && (
                <div className="mt-4 pt-4 border-t border-border">
                  <div className="text-xs text-muted-foreground mb-1">آدرس</div>
                  <div className="text-sm">{supplier.address}</div>
                </div>
              )}
            </Card>
          </div>
          <div className="space-y-5">
            <Card className="p-5">
              <h3 className="font-semibold mb-4 text-sm">آمار</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">اعتبارها</span>
                  <span className="font-medium">{supplier._count.creditRequests.toLocaleString('fa-IR')}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">قراردادها</span>
                  <span className="font-medium">{supplier._count.contracts.toLocaleString('fa-IR')}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">مجموع اعتبار تأییدشده</span>
                  <span className="font-medium text-primary">{formatCurrency(Number(creditTotal._sum?.monthlyLimit ?? 0))}</span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </Container>
    </>
  )
}
