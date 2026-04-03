# فاز 4 — بخش 3: Tenants و Metrics

## گزارش اجرایی واقعی فاز 4.3 (Done)

### ✅ موارد پیاده‌سازی‌شده
- داشبورد اصلی KPI/metrics پیاده‌سازی شد:
  - `apps/ai-print/app/dashboard/page.tsx`
  - شامل analytics, queue metrics, provider success-rate
- صفحه Providers برای health و latency operational پیاده‌سازی شد:
  - `apps/ai-print/app/dashboard/providers/page.tsx`
- صفحه Tenants برای نمایش tenant جاری و connectivity providerها پیاده‌سازی شد:
  - `apps/ai-print/app/dashboard/tenants/page.tsx`

### ✅ داده‌های مصرفی واقعی
- `dashboard/analytics`
- `dashboard/metrics`
- `dashboard/providers/health`
- `auth/test`
- `health/providers`

### ✅ خروجی قابل استفاده برای عملیات
- وضعیت queue (`pending`, `running`, `queueLagSeconds`) در UI قابل مشاهده است.
- fail-rate و latency providerها در UI قابل مشاهده است.
- tenant فعال (id/slug/name) و وضعیت configured/unconfigured بودن providerها در UI قابل مشاهده است.

### ⚠️ نکته اجرایی
- ارتباط dashboard با API از مسیر proxy داخلی `app/api/aipp/[...path]` انجام می‌شود و token از env سمت server خوانده می‌شود (`AIPP_API_TOKEN`).

## هدف
مدیریت tenants، provider health و operational metrics.

## تسک 4.3.1: صفحه Tenants

### `apps/ai-print/app/dashboard/tenants/page.tsx`:
```tsx
'use client'
export default function TenantsPage() {
  return <div className="p-6"><h1>مدیریت Tenants</h1></div>
}
```

**کامیت:** `feat(ai-print-dashboard): add tenants page`

---

## تسک 4.3.2: صفحه Provider Health

### `apps/ai-print/app/dashboard/providers/page.tsx`:
```tsx
'use client'
import { useQuery } from '@tanstack/react-query'

export default function ProvidersPage() {
  const { data } = useQuery({
    queryKey: ['providers'],
    queryFn: async () => {
      const res = await fetch('http://localhost:4010/api/v1/dashboard/providers/health', {
        headers: { Authorization: 'Bearer dev-token-default' }
      })
      return res.json()
    }
  })

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">وضعیت Providers</h1>
      {data?.data?.map((p: any) => (
        <div key={p.provider} className="border p-4 mb-2">
          <h3>{p.provider}</h3>
          <p>Success Rate: {p.successRate}%</p>
        </div>
      ))}
    </div>
  )
}
```

**کامیت:** `feat(ai-print-dashboard): add providers health page`

---

## خلاصه فاز 4.3
- صفحه Tenants
- صفحه Provider Health
- نمایش metrics
