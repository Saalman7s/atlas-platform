// Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/product-list/page.tsx
'use client'

import { Suspense, useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button, Container, KeenIcon } from '@atlas/ui'
import { ProductFormSheet } from './components/product-form-sheet'
import { ProductList } from './components/product-list'

/**
 * ق۳ فاز ۲۷ کارت ۲۶: «ایجاد کالا»ی سایدبار به /products?new=1 می‌رود و باید همین
 * کشوی ایجادِ موجود را باز کند — فرم تازه‌ای ساخته نشد.
 *
 * پارامتر پس از باز شدن از URL پاک می‌شود، چون وگرنه کاربری که کشو را می‌بندد و باز
 * همان آیتم منو را می‌زند هیچ تغییری در URL نمی‌دید و کشو دیگر باز نمی‌شد.
 * بقیهٔ پارامترها (اگر روزی اضافه شوند) دست‌نخورده می‌مانند.
 *
 * `useSearchParams` در App Router به Suspense boundary نیاز دارد — همان الگوی
 * app/(protected)/settlement/suppliers/page.tsx.
 */
function OpenCreateOnNewParam({ onOpen }: { onOpen: () => void }) {
  const router = useRouter()
  const searchParams = useSearchParams()

  useEffect(() => {
    if (searchParams.get('new') !== '1') return
    onOpen()
    const rest = new URLSearchParams(searchParams.toString())
    rest.delete('new')
    const query = rest.toString()
    router.replace(query ? `/products?${query}` : '/products', { scroll: false })
  }, [searchParams, router, onOpen])

  return null
}

export default function ProductsPage() {
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const openCreate = useCallback(() => setIsCreateOpen(true), [])

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <Suspense fallback={null}>
        <OpenCreateOnNewParam onOpen={openCreate} />
      </Suspense>
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">کالاها</h1>
          <span className="text-sm text-muted-foreground">ثبت و مدیریت کالاها و بارکد(های) هر کدام</span>
        </div>
        {/* فاز ۲۴: این سه ابزار از سایدبار خارج شدند (مقصد مستقل نیستند، ابزار کمکی همین
            صفحه‌اند) — config/menu.ts */}
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" size="sm" asChild>
            <Link href="/barcode-assign">
              <KeenIcon icon="barcode" className="size-4" />
              تخصیص بارکد
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link href="/products/hypermarket-quick-add">
              <KeenIcon icon="basket" className="size-4" />
              ثبت سریع هایپرمارکت
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link href="/import">
              <KeenIcon icon="file-up" className="size-4" />
              ورود از فاکتور
            </Link>
          </Button>
          <Button variant="mono" onClick={() => setIsCreateOpen(true)}>
            <KeenIcon icon="plus" className="size-4" />
            کالای جدید
          </Button>
        </div>
      </div>

      <ProductList />

      <ProductFormSheet mode="new" open={isCreateOpen} onOpenChange={setIsCreateOpen} />
    </Container>
  )
}
