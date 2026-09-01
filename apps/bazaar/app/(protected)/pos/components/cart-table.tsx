// Source: apps/bazaar/app/products/components/product-list.tsx (دو رندرر از یک state/منبع داده)
//       + vendor/metronic/.../store-client/components/sheets/cart-sheet.tsx (باکس آیکون کالا + نشان تخفیف)
'use client'

import {
  Badge,
  Button,
  Card,
  CardTable,
  Input,
  KeenIcon,
  ScrollArea,
  ScrollBar,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@atlas/ui'
import { formatToman } from '../../products/lib/format'
import type { CartItem } from '../types'

interface QtyInputProps {
  item: CartItem
  onQtyChange: (productId: string, qty: number) => void
}

function QtyInput({ item, onQtyChange }: QtyInputProps) {
  return (
    <Input
      type="number"
      min={1}
      variant="sm"
      className="w-16 text-center"
      value={item.qty}
      onChange={(e) => onQtyChange(item.productId, parseInt(e.target.value, 10) || 1)}
    />
  )
}

interface CartTableProps {
  items: CartItem[]
  onQtyChange: (productId: string, qty: number) => void
  onRemove: (productId: string) => void
}

export function CartTable({ items, onQtyChange, onRemove }: CartTableProps) {
  if (items.length === 0) {
    return (
      <Card className="p-8 text-center text-sm text-muted-foreground">
        سبد خالی است — بارکد محصول را اسکن کنید
      </Card>
    )
  }

  return (
    <>
      {/* دسکتاپ — جدول */}
      <div className="hidden lg:block">
        <Card>
          <CardTable>
            <ScrollArea>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>نام محصول</TableHead>
                    <TableHead>قیمت واحد</TableHead>
                    <TableHead>تعداد</TableHead>
                    <TableHead>جمع</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => (
                    <TableRow key={item.productId}>
                      <TableCell className="text-sm">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center justify-center shrink-0 size-10 rounded-md bg-accent/50">
                            <KeenIcon icon="basket" className="size-4 text-muted-foreground" />
                          </div>
                          <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{item.productName}</span>
                              {item.discountPercent > 0 && (
                                <Badge size="sm" variant="destructive" appearance="light">
                                  {item.discountPercent}٪ تخفیف
                                </Badge>
                              )}
                            </div>
                            <span className="text-xs text-muted-foreground font-mono" dir="ltr">{item.sku}</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-sm">{formatToman(item.unitPrice)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <QtyInput item={item} onQtyChange={onQtyChange} />
                          {item.unit && <span className="text-xs text-muted-foreground">{item.unit}</span>}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {formatToman(item.unitPrice * item.qty)}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="outline"
                          mode="icon"
                          size="icon"
                          aria-label="حذف"
                          onClick={() => onRemove(item.productId)}
                        >
                          <KeenIcon icon="trash" className="size-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </CardTable>
        </Card>
      </div>

      {/* موبایل — گرید کارت */}
      <div className="lg:hidden grid grid-cols-1 gap-3">
        {items.map((item) => (
          <Card key={item.productId} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center shrink-0 size-10 rounded-md bg-accent/50">
                  <KeenIcon icon="basket" className="size-4 text-muted-foreground" />
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm text-foreground">{item.productName}</span>
                    {item.discountPercent > 0 && (
                      <Badge size="sm" variant="destructive" appearance="light">
                        {item.discountPercent}٪
                      </Badge>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground font-mono" dir="ltr">{item.sku}</span>
                </div>
              </div>
              <Button
                variant="outline"
                mode="icon"
                size="icon"
                aria-label="حذف"
                onClick={() => onRemove(item.productId)}
              >
                <KeenIcon icon="trash" className="size-3.5" />
              </Button>
            </div>
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
              <span className="text-sm font-mono text-muted-foreground">{formatToman(item.unitPrice)}</span>
              <div className="flex items-center gap-1.5">
                <QtyInput item={item} onQtyChange={onQtyChange} />
                {item.unit && <span className="text-xs text-muted-foreground">{item.unit}</span>}
              </div>
              <span className="text-sm font-mono font-medium">{formatToman(item.unitPrice * item.qty)}</span>
            </div>
          </Card>
        ))}
      </div>
    </>
  )
}
