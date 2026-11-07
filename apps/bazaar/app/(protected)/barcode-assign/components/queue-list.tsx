// Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/tables/all-stock.tsx
//         (کارت واحد با CardHeader/CardHeading/CardToolbar و بدنه در CardContent)
'use client'

import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardHeading,
  CardTitle,
  CardToolbar,
  EmptyState,
  ListToolbar,
  Skeleton,
} from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import type { QueueProduct } from '../types'

interface QueueListProps {
  search: string
  onSearchChange: (value: string) => void
  items: QueueProduct[]
  isLoading: boolean
  selectedProductId: string | null
  onSelect: (product: QueueProduct) => void
}

export function QueueList({ search, onSearchChange, items, isLoading, selectedProductId, onSelect }: QueueListProps) {
  const { formatMoney: fmt } = useMoney()

  return (
    <Card>
      <CardHeader>
        <CardHeading>
          <CardTitle>صف بارکدزنی</CardTitle>
          <Badge variant="secondary" appearance="light" size="sm">{items.length} کالا</Badge>
        </CardHeading>
        {/* جست‌وجو از کامپوننت مشترک — آیکون و دکمهٔ پاک‌کردن را خودش درست جانمایی می‌کند */}
        <CardToolbar>
          <ListToolbar
            search={search}
            onSearch={onSearchChange}
            searchPlaceholder="جست‌وجوی نام کالا در صف..."
            searchClassName="ps-9 w-56"
          />
        </CardToolbar>
      </CardHeader>

      <CardContent className="space-y-3">
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title="صف خالی است"
          description={search ? 'کالایی با این نام در صف پیدا نشد' : 'همهٔ کالاها بارکد دارند یا بدون‌بارکد علامت خورده‌اند'}
          illustration="1"
        />
      ) : (
        <div className="max-h-[28rem] overflow-y-auto space-y-1.5">
          {items.map((product) => {
            const isSelected = product.id === selectedProductId
            return (
              <button
                key={product.id}
                type="button"
                onClick={() => onSelect(product)}
                className={`w-full text-start rounded-md border p-3 transition-colors ${
                  isSelected ? 'border-primary bg-primary/5' : 'border-border hover:bg-accent'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-foreground">{product.name}</span>
                  <span className="text-xs font-mono text-muted-foreground shrink-0">
                    {fmt(product.price)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-muted-foreground" dir="ltr">{product.sku}</span>
                  {product.unit && <span className="text-xs text-muted-foreground">واحد: {product.unit}</span>}
                </div>
              </button>
            )
          })}
        </div>
      )}
      </CardContent>
    </Card>
  )
}
