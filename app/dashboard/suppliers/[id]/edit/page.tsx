import { notFound } from 'next/navigation'
import { Container } from '@/components/common/container'
import { db } from '@/lib/db'
import { SupplierForm } from '../../_components/supplier-form'

export default async function EditSupplierPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supplier = await db.supplier.findUnique({ where: { id } })
  if (!supplier) notFound()

  return (
    <Container>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">ویرایش فروشگاه</h1>
        <p className="text-muted-foreground text-sm mt-1">{supplier.name}</p>
      </div>
      <SupplierForm initialData={{
        id: supplier.id,
        name: supplier.name,
        code: supplier.code,
        ownerName: supplier.ownerName ?? '',
        category: supplier.category,
        phone: supplier.phone ?? '',
        mobile: supplier.mobile ?? '',
        address: supplier.address ?? '',
        city: supplier.city ?? '',
        province: supplier.province ?? '',
        commissionRate: Number(supplier.commissionRate),
        isActive: supplier.isActive,
      }} />
    </Container>
  )
}
