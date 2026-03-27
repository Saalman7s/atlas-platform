import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { db } from '@/lib/db'
import { requireRole } from '@/lib/current-user'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { SupplierInfoCard } from './_components/supplier-info-card'
import { SupplierContractsCard } from './_components/supplier-contracts-card'
import { SupplierCreditsCard } from './_components/supplier-credits-card'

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
    include: {
      contracts: { orderBy: { createdAt: 'desc' }, take: 5 },
      creditRequests: {
        orderBy: { requestDate: 'desc' }, take: 5,
        include: { personnel: { select: { firstName: true, lastName: true } } },
      },
      _count: { select: { creditRequests: true, contracts: true } },
    },
  })
  if (!supplier) notFound()

  const creditAgg = await db.creditRequest.aggregate({
    _sum: { monthlyLimit: true },
    where: { supplierId: id, status: 'APPROVED' },
  })

  const initials = supplier.name.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase()

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>{supplier.name}</ToolbarTitle>
            <p className="text-sm text-muted-foreground">{supplier.category} • کد: {supplier.code}</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href={`/dashboard/suppliers/${id}/edit`}>
              <Button variant="outline" size="sm">
                <KeenIcon icon="pencil" className="me-1.5" />ویرایش
              </Button>
            </Link>
            <Link href="/dashboard/suppliers">
              <Button variant="ghost" size="sm">
                <KeenIcon icon="arrow-right" className="me-1.5" />بازگشت
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="flex flex-col xl:flex-row gap-5 items-start">
          {/* Sidebar avatar + quick info */}
          <div className="xl:w-[240px] w-full shrink-0">
            <div className="flex flex-col items-center gap-3 p-5 rounded-xl border border-border bg-card">
              <div className="size-20 rounded-2xl bg-primary/10 flex items-center justify-center text-primary text-2xl font-bold select-none">
                {initials}
              </div>
              <div className="text-center">
                <div className="font-semibold text-foreground">{supplier.name}</div>
                {supplier.ownerName && (
                  <div className="text-sm text-muted-foreground mt-0.5">{supplier.ownerName}</div>
                )}
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>{supplier._count.contracts.toLocaleString('fa-IR')} قرارداد</span>
                <span>•</span>
                <span>{supplier._count.creditRequests.toLocaleString('fa-IR')} اعتبار</span>
              </div>
            </div>
          </div>

          {/* Main content */}
          <div className="flex-1 min-w-0 grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="lg:col-span-2">
              <SupplierInfoCard supplier={supplier} />
            </div>
            <SupplierContractsCard contracts={supplier.contracts} supplierId={id} />
            <SupplierCreditsCard
              totalApproved={Number(creditAgg._sum?.monthlyLimit ?? 0)}
              creditCount={supplier._count.creditRequests}
              recentCredits={supplier.creditRequests}
            />
          </div>
        </div>
      </Container>
    </>
  )
}
