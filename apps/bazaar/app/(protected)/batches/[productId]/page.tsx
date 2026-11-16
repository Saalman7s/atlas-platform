// Source: apps/bazaar/app/(protected)/inventory/discrepancies/page.tsx (همان گارد)
// فاز ۲۷ کارت ۲۴ (Q34=الف) — پارتی‌های یک کالا.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { Container } from '@atlas/ui'
import { ProductBatchesPanel } from './components/product-batches-panel'

export const metadata = { title: 'پارتی‌های کالا | بازار' }

export default async function ProductBatchesPage({
  params,
}: {
  params: Promise<{ productId: string }>
}) {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  const { productId } = await params

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <ProductBatchesPanel productId={productId} />
    </Container>
  )
}
