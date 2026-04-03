# فاز 4 — بخش 2: مدیریت سفارشات و Jobs

## گزارش اجرایی واقعی فاز 4.2 (Done)

### ✅ موارد پیاده‌سازی‌شده
- صفحه لیست سفارشات با دریافت داده واقعی از API فاز 3 پیاده‌سازی شد:
  - `apps/ai-print/app/dashboard/orders/page.tsx`
- صفحه لیست Jobها با نمایش provider/status/attempts/order-status پیاده‌سازی شد:
  - `apps/ai-print/app/dashboard/jobs/page.tsx`
- فرم کامل ثبت سفارش جدید (آپلود تصویر + submit order + status polling دستی + release HQ) پیاده‌سازی شد:
  - `apps/ai-print/app/dashboard/orders/new/page.tsx`
- تایپ‌های API و fetch client متمرکز برای dashboard اضافه شد:
  - `apps/ai-print/lib/aipp-types.ts`
  - `apps/ai-print/lib/aipp-client.ts`
- Proxy route داخلی برای اتصال امن dashboard به Nest API اضافه شد تا token در client hardcode نشود:
  - `apps/ai-print/app/api/aipp/[...path]/route.ts`
- دسترسی به proxy داخلی با session معتبر NextAuth محدود شد (بدون session → `401 Unauthorized`).

### ✅ هم‌راستاسازی با پروژه مبدا و فاز 3
- endpointها دقیقاً روی مسیرهای عملیاتی نهایی فاز 3 هستند (`/api/v1/dashboard/*`, `/api/v1/orders/*`, `/api/v1/jobs/*`).
- مسیر سفارش‌ها مطابق اصلاح فاز 3 از flow عمومی `WpOrdersController` استفاده می‌کند (`orders/upload`, `orders`, `orders/:id`, `orders/:id/release`).

### وضعیت نهایی بخش 4.2
- Dashboard اکنون می‌تواند flow واقعی را اجرا کند:
  - Upload input image
  - Create order
  - Track order status
  - Release HQ
  - مشاهده orders/jobs از API زنده

## هدف
صفحات مدیریت سفارشات، jobs و فرم آپلود تصویر.

## تسک 4.2.1: صفحه لیست سفارشات

### `apps/ai-print/app/dashboard/orders/page.tsx`:
```tsx
'use client'
import { useQuery } from '@tanstack/react-query'

export default function OrdersPage() {
  const { data } = useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      const res = await fetch('http://localhost:4010/api/v1/dashboard/orders', {
        headers: { Authorization: 'Bearer dev-token-default' }
      })
      return res.json()
    }
  })

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">سفارشات</h1>
      <table className="w-full border">
        <thead>
          <tr><th>ID</th><th>وضعیت</th><th>تاریخ</th></tr>
        </thead>
        <tbody>
          {data?.data?.map((order: any) => (
            <tr key={order.id}>
              <td>{order.id}</td>
              <td>{order.status}</td>
              <td>{new Date(order.createdAt).toLocaleDateString('fa')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
```

**کامیت:** `feat(ai-print-dashboard): add orders list page`

---

## تسک 4.2.2: فرم آپلود و ثبت سفارش

### `apps/ai-print/app/dashboard/orders/new/page.tsx`:
```tsx
'use client'
import { useState } from 'react'

export default function NewOrderPage() {
  const [file, setFile] = useState<File | null>(null)
  const [services, setServices] = useState<string[]>([])

  const handleSubmit = async () => {
    // 1. Upload file
    const formData = new FormData()
    formData.append('file', file!)
    const uploadRes = await fetch('http://localhost:4010/api/v1/orders/upload', {
      method: 'POST',
      headers: { Authorization: 'Bearer dev-token-default' },
      body: formData
    })
    const { inputFile } = await uploadRes.json()

    // 2. Create order
    await fetch('http://localhost:4010/api/v1/orders', {
      method: 'POST',
      headers: { 
        Authorization: 'Bearer dev-token-default',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ services, inputFileId: inputFile.id })
    })
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">ثبت سفارش جدید</h1>
      <input type="file" onChange={e => setFile(e.target.files?.[0] || null)} />
      <button onClick={handleSubmit}>ثبت</button>
    </div>
  )
}
```

**کامیت:** `feat(ai-print-dashboard): add new order form`

---

## خلاصه فاز 4.2
- لیست سفارشات
- فرم آپلود و ثبت سفارش
- اتصال به API
