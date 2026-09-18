# @atlas/entitlements

موتور دسترسی/طرح داده‌محور و بدون I/O — جایگزین ماتریس سخت‌کد `Record<RoleKey, Record<Tier, Set<Capability>>>`
که در `apps/vakil-yar/lib/auth/capabilities.ts` بود. پکیج فقط تابع و تایپ است؛ به Prisma یا
Next وابسته نیست و `@/*` را import نمی‌کند (قاعده‌ی AGENTS.md برای `packages/`).

## چرا این شکل

جابه‌جایی یک قابلیت بین دو طرح فروشی نباید یک تغییر کد باشد — باید فقط ویرایش یک آبجکت داده
باشد. و افزودن طرح جدید نباید یک migration دیتابیس بخواهد (`planKey` یک `String` است، نه enum).

## دو حالت

- `matrix` — قابلیت = f(نقش، طرح). کلید `grants`: `` `${roleKey}:${planKey}` ``.
- `levels` — طرح‌ها یک زنجیره‌ی تجمعی خطی‌اند (ترتیب آرایه‌ی `plans` = ترتیب زنجیره)، نقش در
  تصمیم دخالت ندارد. کلید `grants`: `planKey` — فقط قابلیت‌هایی که همان سطح *اضافه* می‌کند،
  نه تجمیع‌شده (تجمیع را خودِ `resolveCapabilities` انجام می‌دهد).

`customGrants` (override دستی — مثل `PermissionGrant` دیتابیس) در هر دو حالت همیشه اضافه
می‌شود. نقش‌های داخل `grantOnlyRoles` (مثل `STAFF`) از طرح هیچ‌چیز نمی‌گیرند، فقط از
`customGrants`. `planKey` ناشناخته هرگز throw نمی‌کند — یک `console.warn` + مجموعه‌ی خالی.

## مصرف در یک اپ

```ts
// apps/<app>/lib/auth/plans.ts — فقط داده
import { definePlanModel } from '@atlas/entitlements'

export const planModel = definePlanModel<Capability>({
  mode: 'matrix',
  roles: ['ROLE_A', 'ROLE_B'],
  plans: [
    { key: 'plan-a', label: '...' },
    { key: 'plan-b', label: '...' },
  ],
  capabilities: [{ key: 'x.y', label: '...' }],
  grantOnlyRoles: ['STAFF'],
  grants: {
    'ROLE_A:plan-a': ['x.y'],
  },
})
```

```ts
// جایی که تصمیم دسترسی گرفته می‌شود
import { resolveCapabilities, hasCapability, basePlanForRole } from '@atlas/entitlements'
import { planModel } from '@/lib/auth/plans'

const caps = resolveCapabilities(planModel, { roleKey, planKey, customGrants })
hasCapability(planModel, { roleKey, planKey, customGrants }, 'x.y')
basePlanForRole(planModel, roleKey) // طرح پایه‌ی نقش — برای migration/ثبت‌نام
```

## تست

`src/__checks__/plan-model.check.ts` — چهار سناریو (matrix، levels تجمعی، customGrants
اضافه‌شونده، نقش grant-only). مونوریپو تست‌رانر مشترکی برای پکیج‌های `packages/core` ندارد
(Jest فقط برای `services/ai-print-api` سیم‌کشی شده)، پس این پکیج یک اسکریپت `check` مستقل
دارد که فایل را مستقیم با `tsx` اجرا می‌کند:

```bash
pnpm --filter @atlas/entitlements check
```
