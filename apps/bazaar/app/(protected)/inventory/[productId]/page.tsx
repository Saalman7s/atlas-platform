'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { Button, Container, KeenIcon, Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { StockMovesTable } from './components/stock-moves-table'
import { useStockMoves } from '../hooks/use-inventory'

export default function ProductKardexPage() {
  const params = useParams<{ productId: string }>()
  const productId = params.productId
  const { data, isLoading } = useStockMoves(productId)
  const product = data?.data?.product

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>{product ? `کاردکس — ${product.name}` : 'کاردکس کالا'}</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              {product ? `موجودی فعلی: ${product.stockQty ?? 0} ${product.unit ?? ''}` : 'تاریخچهٔ حرکت انبار'}
            </p>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="outline" size="sm" asChild>
              <Link href="/inventory">
                <KeenIcon icon="arrow-right" className="me-2 size-4" />
                بازگشت به شمارش
              </Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <StockMovesTable moves={data?.data?.moves ?? []} isLoading={isLoading} />
      </Container>
    </>
  )
}
