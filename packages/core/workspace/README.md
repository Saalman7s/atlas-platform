# @atlas/workspace

مدل دامنه‌ای محیط کاری — بدون I/O، بدون وابستگی به Prisma یا Next. نامش `@atlas/workspace`
است، `@atlas/tenant` نه: `Tenant` در `ai-print` معنای دیگری دارد (یک سایت وردپرسی) و
هم‌نامی دو مفهوم گران‌ترین نوع ابهام است. هیچ‌جای این پکیج کلمهٔ `tenant` به معنای «محیط
کاری» به کار نمی‌رود.

## چرا این شکل

مهاجرت شبک متوقف است و smart-org زودتر به این مدل نیاز داشت؛ پس مدل **در هسته** ساخته شد،
نه در اپ smart-org، تا شبک بعداً همین را مصرف کند بدون کپی دوم. جنریک‌بودن روی چهار محور
(سند استخراج، بخش ۹-۳) هرکدام از یک تفاوت واقعی بین شبک و smart-org می‌آید، نه از تصور:

1. **مجموعهٔ نقش پارامتر است، نه enum هاردکد.** شبک ۳ نقش تخت دارد؛ smart-org پنج نقش +
   ۱۲ واحد + `PermissionGrant`. هر تابع این پکیج که به «نقش» نیاز دارد آن را به‌صورت
   `Role extends string` می‌گیرد.
2. **قابلیت از یک تابع تزریقی `capabilitiesOf(workspace)` می‌آید، نه از `switch` روی نوع
   محیط.** اپ تصمیم می‌گیرد قابلیت از کجا derive شود — نقش، طرح، grant دستی (مثلاً با
   ترکیب `@atlas/entitlements`)، واحد، یا هر ترکیبی.
3. **`WorkspaceAdapter` تنها مرز با داده است** (قرارداد `docs/core/architecture/FEATURE_PACKAGES.md`
   §۲). امضاهایش با تایپ‌های همین پکیج نوشته شده‌اند، نه تایپ backend.
4. **راهبرد ذخیرهٔ محیط فعال تزریقی است.** `'local'` پیاده‌سازی آماده دارد (`localStorage`
   خام، بدون فریم‌ورک) چون شبک همین را دارد. `'cookie'` فقط تایپ/رابط است — on-prem و
   چندکاربره کوکی سمت سرور می‌خواهند که فقط اپ (با `next/headers`) می‌تواند پیاده کند.

`core` هرگز از `features` یا `api` import نمی‌کند (جهت وابستگی
`core ← features ← api ← apps`) — یعنی این پکیج هیچ کلاینت backendی، هیچ `@prisma/*`ای
و هیچ چیزی از `next` import نمی‌کند.

## دامنهٔ فاز ۰ در برابر فاز ۱

فاز ۰ (همین پکیج، همین کامیت): مدل + تایپ‌ها + `WorkspaceAdapter` + قاعدهٔ انتخاب محیط
فعال + قاعدهٔ گارد نقش/قابلیت. فهرست B4 در `docs/shaback/PACKAGES.md` §۲
(`workspaceStore`، `use-workspace-capabilities`، `workspace-access-guard`، صفحات
`workspace/{all,create,edit,members,teams}`) از نظر **منطق و تایپ** همین‌جا پوشش داده
می‌شود؛ صفحات UI و CRUD اعضا/تیم‌ها فاز ۱ است — ولی باز هم در هسته، نه در اپ.
`subscription-locked-overlay` لازم نبود ولی معماری (adapter/capability) رویش نبسته شده.

هیچ رشتهٔ فارسی در این پکیج هاردکد نیست — واژهٔ کاربرپسند «محیط کاری» جایش در `i18n` اپ
مصرف‌کننده است، نه اینجا.

## قاعدهٔ انتخاب محیط فعال

عیناً از `~/projects/shaback` → `frontend/store/workspaceStore.ts` →
`resolveActiveWorkspaceId` (مرجع مدل، نه مرجع کد — بک‌اندش پایتون است):

1. ذخیره‌شده، اگر هنوز در فهرست باشد ← همان
2. وگرنه محیطی که کاربر مالکش است
3. وگرنه اولین محیط در فهرست (یا `null` اگر فهرست خالی است)

```ts
import { resolveActiveWorkspaceId } from '@atlas/workspace'

const activeId = resolveActiveWorkspaceId(workspaces, storedId, currentUserId)
```

## گارد نقش/قابلیت

```ts
import { hasRole, hasWorkspaceCapability } from '@atlas/workspace'

hasRole<Role>(membership?.role, ['OWNER', 'ADMIN'])
hasWorkspaceCapability(activeWorkspace, 'teams.manage', capabilitiesOf)
```

هر دو برای ورودی گم‌شده/`null` به‌جای throw کردن `false` برمی‌گردانند — صفحه یا guard
می‌تواند بدون چک جداگانهٔ null این توابع را صدا بزند.

## `WorkspaceAdapter`

```ts
import type { WorkspaceAdapter } from '@atlas/workspace'

// apps/smart-org/lib/adapters/workspace.ts — تنها جایی که backend دیده می‌شود
export const workspaceAdapter: WorkspaceAdapter<Workspace, Role> = {
  listWorkspaces: () => sdk.listWorkspaces().then(mapToWorkspace),
  getCurrentUserId: () => getServerSession().then((s) => s?.user.id ?? null),
  getMembershipRole: (workspaceId) => sdk.getMembership({ workspaceId }).then((m) => m?.role ?? null),
}
```

## راهبرد ذخیرهٔ محیط فعال

```ts
import { createLocalActiveWorkspaceStorage } from '@atlas/workspace'

const storage = createLocalActiveWorkspaceStorage() // localStorage، SSR-safe
storage.write(activeId)
storage.read()
```

`'cookie'` را اپ با پیاده‌سازی `ActiveWorkspaceStorage` خودش (روی `next/headers`) تزریق
می‌کند — این پکیج فقط رابطش را تعریف کرده.

## تست

`src/__checks__/active-workspace.check.ts` — الگوی `@atlas/entitlements`: بدون
تست‌رانر مشترک، اسکریپت مستقل با `tsx`. سه حالت قاعدهٔ انتخاب (ذخیره‌شدهٔ معتبر، ذخیره‌شدهٔ
نامعتبر ← مالک، بدون مالک ← اولین) + گارد نقش (دارد/ندارد) + گارد قابلیت (دارد/ندارد،
هم شکل آرایه هم شکل `Set`).

```bash
pnpm --filter @atlas/workspace check
```
