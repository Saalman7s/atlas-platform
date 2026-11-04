## کارت ۰۲ — قفل «به‌زودی» روی شش سگمنت اعتبار (صفحه سر جایش می‌ماند)

`agent:` impl-feature · `commit:` `feat(etebar):`
`paths:` شش فایل **تازه**، و هیچ فایل دیگری:
- `apps/etebar/app/dashboard/credits/layout.tsx`
- `apps/etebar/app/dashboard/purchase-requests/layout.tsx`
- `apps/etebar/app/dashboard/introductions/layout.tsx`
- `apps/etebar/app/dashboard/introduction-requests/layout.tsx`
- `apps/etebar/app/dashboard/installments/layout.tsx`
- `apps/etebar/app/dashboard/settlements/layout.tsx`

> ⛔ **پیش‌شرط:** کارت ۰۰ (نگهبان) و کارت ۰۱ (ترجمه) سبز. بی کارت ۰۱ متن «به‌زودی» **انگلیسی**
> دیده می‌شود و این کارت ظاهراً سبز ولی عملاً شکسته است.

`copy:`
- `<ComingSoon>` از `@atlas/ui` — سند مرجعش `docs/core/COMING_SOON.md` است، نمونهٔ زنده‌اش
  `apps/vakil-yar/app/dashboard/voice/page.tsx` (همان `variant="page"`).
  🚫 **کپی یا بازسازی `coming-soon.tsx` ممنوع** (قاعدهٔ همان سند).
- شکل یک layout ی سگمنتی سرور: `apps/etebar/app/dashboard/layout.tsx` (همان `{ children }:
  { children: ReactNode }`) — ولی **بی** `getServerSession`/`redirect`؛ گیت نشست از قبل در
  layout ی والد انجام شده.

`spec:` `PACK.md` §۲ بند ۳ · §۳ (دامنهٔ قفل) · §۷ (متن `<ComingSoon>`)

`must:`
- هر شش فایل **یک شکل**:
  ```tsx
  import { ReactNode } from 'react'
  import { requireAuth } from '@/lib/current-user'
  import { isCreditLocked } from '@/lib/credit-module'
  import { CREDIT_COMING_SOON } from '@/lib/credit-module/content'
  import { ComingSoon } from '@atlas/ui'
  import { Container } from '@atlas/ui'

  export default async function Layout({ children }: { children: ReactNode }) {
    const user = await requireAuth()
    if (await isCreditLocked(user)) {
      return <Container><ComingSoon {...CREDIT_COMING_SOON} /></Container>
    }
    return <>{children}</>
  }
  ```
  هیچ‌کدام متن را درجا تایپ نکند — پنج رشته از `CREDIT_COMING_SOON` (کارت ۰۰) می‌آیند.
- 🔴 **نه `redirect`، نه `notFound()`، نه ۴۰۴، نه ۳۰۲.** مسیر باید **۲۰۰** بدهد و صفحه سر جایش
  بماند (خواستهٔ سعید: «صفحاتش بشه به زودی همونطوری که هست»). هر کارتی که `redirect` بزند، این
  شرط را نقض کرده.
- `requireAuth()` از `@/lib/current-user` (نه `getServerSession` خام) — همان چیزی که بقیهٔ
  صفحه‌های داشبورد می‌زنند.
- 🔸 **سنجیده:** این شش سگمنت امروز **هیچ** `layout.tsx` ندارند، پس هر شش فایل تازه‌اند و هیچ
  layout ی موجودی بازنویسی نمی‌شود. و هیچ‌یک از ۲۳ صفحهٔ زیرشان **گیت نقش سمت سرور ندارد**
  (`credits/new/page.tsx` و `installments/page.tsx` را باز کن و ببین) ⇒ این layout ها تنها گیت
  صفحه‌ای این سگمنت‌ها می‌شوند. همین است که قفل را واقعی می‌کند.
- 🚫 **هیچ `page.tsx` ی موجودی لمس نشود** — نه برای حذف دکمه، نه برای شرط گذاشتن. قفل در layout
  است و بس. هر تغییری در `app/dashboard/*/page.tsx` نقض مالکیت مسیر است.
- `<ComingSoon>` یک کامپوننت `'use client'` است (`coming-soon.tsx:1`) و رندرش از یک Server
  Component **سالم** است (فرزند کلاینت داخل سرور). هیچ `'use client'` ی بالای این شش layout
  نگذار — با `async` ناسازگار می‌شود.
- `Container` برای اینکه عرض/padding صفحه مثل بقیهٔ صفحه‌های داشبورد بماند. کلاس جهت‌دار
  هاردکد (`pl-`/`mr-`) ننویس؛ اصلاً کلاس تازه لازم نیست.
- ⛔ **مرورگر نه.**

`test:` host (`PORT=4100 ETEBAR_KYC_PROVIDER=mock pnpm dev:etebar`)
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7
pnpm --filter @atlas/etebar typecheck
```
نشست را با کلاس `Client` ی `apps/etebar/scripts/e2e-phase-a/lib.mjs` بگیر (اسکریپت موقت را
کامیت نکن) و برای **دو نقش** کد وضعیت و حضور متن را بسنج. نقش کاربر آزمایشی را با SQL بسنج:
```sql
select email, phone, role from "User" where password is not null and role in ('SUPER_ADMIN','ADMIN') limit 10;
```
و برای هر شش مسیر:
```
/dashboard/credits  /dashboard/purchase-requests  /dashboard/introductions
/dashboard/introduction-requests  /dashboard/installments  /dashboard/settlements
```
کلید را هم روشن و هم خاموش بسنج (و در پایان **خاموش** بگذار — پیش‌فرض):
```bash
docker exec atlas-postgres-dev psql -U atlas -d etebar_db -Atc \
  "update \"SystemSetting\" set value='true' where key='creditModule.enabled'"
```

`pass:` جدول ۱۲ ردیفی (۶ مسیر × ۲ نقش) در گزارش، با این مشاهده‌ها:
۱. کلید **خاموش** + نقش غیر-`SUPER_ADMIN` ⇒ هر شش مسیر `200` و HTML شان رشتهٔ **«سامانه اعتبار»**
   و **«به‌زودی»** (فارسی، نه `Coming soon`) دارد.
۲. کلید خاموش + `SUPER_ADMIN` ⇒ هر شش مسیر `200` و HTML شان متن «به‌زودی» **ندارد** (محتوای
   واقعی صفحه را دارد، مثلاً «مدیریت اقساط»).
۳. کلید **روشن** ⇒ هر دو نقش محتوای واقعی می‌بینند (صفر رگرسیون).
۴. هیچ ردیفی `302` یا `404` نیست.
۵. `typecheck` صفر خطا و `git status --short` فقط همان شش فایل.
