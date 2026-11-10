# `@atlas/erpnext`

کلاینت REST عمومی برای ERPNext/Frappe — بدون دانستن Project/Task؛ واحدهای خرید/انبار هم از همین پکیج
استفاده می‌کنند. فقط سمت سرور، بدون وابستگی runtime (فقط `fetch`/`AbortController` ی سراسری Node ≥ 22).

## نصب

```
"@atlas/erpnext": "workspace:*"
```

## مثال

```ts
import { createErpClient, isErpUnavailable } from '@atlas/erpnext'

const erp = createErpClient({
  baseUrl: process.env.ERPNEXT_BASE_URL!,
  host: process.env.ERPNEXT_HOST, // multi-site: هم هدر Host و هم X-Frappe-Site-Name
  auth: {
    apiKey: process.env.ERPNEXT_API_KEY!,
    apiSecret: process.env.ERPNEXT_API_SECRET!,
  },
})

const projects = await erp.getList('Project', { fields: ['name', 'status'], filters: [['status', '=', 'Open']] })
const project = await erp.getDoc('Project', 'PROJ-0001')
await erp.insert('Task', { subject: 'کار تازه', project: 'PROJ-0001' })
await erp.update('Task', 'TASK-0001', { status: 'Completed' })
const count = await erp.getCount('Task', { project: 'PROJ-0001' })
const result = await erp.callMethod('frappe.client.get_count', { doctype: 'Task' }, { httpMethod: 'GET' })

try {
  await erp.getDoc('Project', 'missing')
} catch (error) {
  if (isErpUnavailable(error)) {
    // 502/503/504، timeout یا خطای اتصال — خود ERP در دسترس نیست
  }
}
```

## نکته‌ی Host

`fetch` (undici روی Node) هدر `Host` را جزو forbidden headers می‌داند و بی‌صدا نادیده می‌گیرد — برای
همین وقتی `host` داده شود، هم `Host` و هم `X-Frappe-Site-Name` فرستاده می‌شوند؛ Frappe از دومی برای
تشخیص site چندمستاجری استفاده می‌کند.

## خطاها

همه از `ErpError` مشتق‌اند (`status`, `code`, `excType?`, `serverMessages?`؛ هیچ secret‌ای در پیام نیست):

| کلاس | شرط |
|---|---|
| `ErpUnavailableError` | 502/503/504، timeout، خطای اتصال (مثل ECONNREFUSED) |
| `ErpAuthError` | 401/403 |
| `ErpNotFoundError` | 404 یا `exc_type === 'DoesNotExistError'` |
| `ErpValidationError` | 417 یا `exc_type === 'ValidationError'`؛ `message` از `_server_messages` (دوبار JSON) می‌آید |

`isErpUnavailable(e)` برای UI.

## Retry

فقط درخواست‌های GET (`getList`, `getDoc`, و `callMethod` با `httpMethod: 'GET'`) و فقط روی
`ErpUnavailableError` دوباره تلاش می‌شوند؛ پیش‌فرض ۲ بار با backoff نمایی (۳۰۰ms × ۲ⁿ). POST/PUT
هرگز تکرار نمی‌شوند چون یکتا نیستند.

## تست و دود

```
pnpm --filter @atlas/erpnext test     # vitest با سرور fake (node:http)
pnpm --filter @atlas/erpnext build
pnpm --filter @atlas/erpnext smoke    # روی dist؛ نبود ERPNEXT_PROVISIONER_* ⇒ «منتظر کارت ۱»
```
