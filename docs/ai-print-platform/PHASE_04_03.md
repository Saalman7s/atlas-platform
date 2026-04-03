# فاز 4 — بخش 3: Tenants و Metrics

## هدف
مدیریت tenants، provider health و operational metrics.

## تسک 4.3.1: صفحه Tenants

### `core/apps/ai-print/app/dashboard/tenants/page.tsx`:
```tsx
'use client'
export default function TenantsPage() {
  return <div className="p-6"><h1>مدیریت Tenants</h1></div>
}
```

**کامیت:** `feat(ai-print-dashboard): add tenants page`

---

## تسک 4.3.2: صفحه Provider Health

### `core/apps/ai-print/app/dashboard/providers/page.tsx`:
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
