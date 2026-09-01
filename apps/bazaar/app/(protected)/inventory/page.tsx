// Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/current-stock/page.tsx
// انحراف عمدی: StockNavbar کپی نشده (تب‌های inbound/outbound/planner در بازار وجود ندارند)،
// به‌جایش عنوان+توضیح از الگوی عمومی لیست‌های concepts (مثل category-list) استفاده شده
'use client'

import { Container } from '@atlas/ui'
import { StockCountList } from './components/stock-count-list'

export default function InventoryPage() {
  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex flex-col">
        <h3 className="text-xl font-semibold text-foreground">شمارش و اصلاح موجودی</h3>
        <span className="text-sm text-muted-foreground">
          موجودی واقعی هر کالا را وارد کنید — فقط کالاهایی که اختلاف دارند اصلاح می‌شوند
        </span>
      </div>

      <StockCountList />
    </Container>
  )
}
