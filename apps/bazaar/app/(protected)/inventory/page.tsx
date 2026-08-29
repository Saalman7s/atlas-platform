// Source: apps/bazaar/app/(protected)/returns/page.tsx
'use client'

import { Container, Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { StockCountList } from './components/stock-count-list'

export default function InventoryPage() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>شمارش و اصلاح موجودی</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              موجودی واقعی هر کالا را وارد کنید — فقط کالاهایی که اختلاف دارند اصلاح می‌شوند
            </p>
          </ToolbarHeading>
        </Toolbar>
      </Container>

      <Container>
        <StockCountList />
      </Container>
    </>
  )
}
