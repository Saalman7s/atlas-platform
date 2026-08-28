'use client'

import { Badge, Card, EmptyState, Input, KeenIcon, Skeleton } from '@atlas/ui'
import { formatToman } from '../../products/lib/format'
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
  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium text-foreground">صف بارکدزنی</h3>
        <Badge variant="secondary" appearance="light" size="sm">{items.length} کالا</Badge>
      </div>

      <div className="relative">
        <KeenIcon icon="magnifier" className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3 size-4 text-muted-foreground" />
        <Input
          className="ps-9"
          placeholder="جست‌وجوی نام کالا در صف..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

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
                    {formatToman(product.price)}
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
    </Card>
  )
}
