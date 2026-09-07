// Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/per-product-stock/page.tsx
'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { Button, Container, KeenIcon } from '@atlas/ui'
import { StockMovesTable } from './components/stock-moves-table'
import { useStockMoves } from '../hooks/use-inventory'
import { formatItemQty } from '@/lib/units/format-item-qty'

export default function ProductKardexPage() {
  const params = useParams<{ productId: string }>()
  const productId = params.productId
  const { data, isLoading } = useStockMoves(productId)
  const product = data?.data?.product

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">
            {product ? `کاردکس — ${product.name}` : 'کاردکس کالا'}
          </h1>
          <span className="text-sm text-muted-foreground">
            {product
              ? `موجودی فعلی: ${formatItemQty(product.stockQty ?? 0, product.unitCode, product.unit)}`
              : 'تاریخچهٔ حرکت انبار'}
          </span>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link href="/inventory">
            <KeenIcon icon="arrow-right" className="me-2 size-4" />
            بازگشت به شمارش
          </Link>
        </Button>
      </div>

      <StockMovesTable
        moves={data?.data?.moves ?? []}
        isLoading={isLoading}
        unitCode={product?.unitCode}
        unit={product?.unit}
      />
    </Container>
  )
}
