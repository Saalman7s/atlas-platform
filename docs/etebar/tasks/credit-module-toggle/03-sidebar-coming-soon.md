## کارت ۰۳ — آیتم‌های منوی اعتبار «به زودی» شوند

`agent:` impl-feature · `commit:` `feat(etebar):`
`paths:`
- `apps/etebar/config/menu.ts`
- `apps/etebar/components/providers/credit-module-provider.tsx` (تازه)
- `apps/etebar/app/dashboard/layout.tsx`
- `apps/etebar/components/layouts/dashboard-layout.tsx`
- `apps/etebar/components/layouts/sidebar/sidebar-menu.tsx`

> ⛔ **پیش‌شرط:** کارت ۰۰ سبز.
> ⚠️ `components/providers/session-indicator-sync.tsx` در همین پوشه مال بستهٔ `landing-session`
> کارت ۰۳ است — **آن فایل را باز هم نکن.** این کارت فقط فایل تازهٔ خودش را در آن پوشه می‌سازد.

`copy:`
- **نشان «به زودی» از قبل ساخته شده** — `components/layouts/sidebar/sidebar-menu.tsx:64-77`
  تابع `buildItemDisabled` یک `<Badge variant="secondary" size="sm" className="ms-auto me-[-10px]">به زودی</Badge>`
  می‌گذارد و امروز برای همین آیتم‌های اعتبار (ردیف‌های `roles: ['PERSONNEL'], disabled: true` ی
  `config/menu.ts`) کار می‌کند. 🚫 **نشان تازه نساز، `ComingSoonBadge` را هم این‌جا نیاور** —
  همان مسیر موجود برای بقیهٔ نقش‌ها هم فعال شود.
- الگوی provider ی کلاینتی که مقدار سروری می‌گیرد: `apps/etebar/app/providers.tsx` (شکل
  `createContext` + `use…()`) — یا هر provider ی موجود در `apps/etebar/providers/`.

`spec:` `PACK.md` §۲ بندهای ۲ و ۴ · §۳ (ستون «آیتم منو»)

`must:`
- `config/menu.ts`: فیلد تازهٔ **اختیاری** `creditModule?: boolean` به interface ی `MenuItem`،
  و `creditModule: true` روی این آیتم‌ها (هر دو نسخه‌ی هر عنوان — نسخهٔ مدیریتی و نسخهٔ
  `disabled` ی `PERSONNEL`):
  «اعتبارات» (۲ ردیف) · «خریدهای اعتباری» (۲ ردیف) · «معرفی‌نامه‌ها» (۲ ردیف) · «اقساط» (۲ ردیف)
  · «تسویه حساب» (۱ ردیف) ⇒ **۹ ردیف**. عنوان `heading` ی «خرید اعتباری» را **دست نزن** (اگر
  همهٔ آیتم‌هایش نشان بگیرند، خود عنوان می‌ماند و این درست است — بخش دیده می‌شود، همان چیزی که
  سعید خواست).
  🚫 هیچ آیتم دیگری (فروشگاه‌ها، قراردادها، تبلیغات، درآمدها، هزینه‌ها، گزارش مالی) `creditModule`
  نمی‌گیرد — §۳ و سؤال باز ۱.
- `credit-module-provider.tsx`: یک context بولینی + `<CreditModuleProvider enabled={…}>` و
  `useCreditModuleEnabled(): boolean`. **پیش‌فرض context = `true`** (یعنی «قفل نیست») تا اگر
  جایی بی provider رندر شد، منو ناگهان همه‌چیز را «به‌زودی» نکند.
- `app/dashboard/layout.tsx` (Server Component): `isCreditModuleEnabled()` را صدا بزند و مقدار را
  به `<DashboardLayout creditModuleEnabled={…}>` بدهد. **۹ خط موجود این فایل دست نخورد** —
  گیت نشست، `getSignInBlock` و دو `redirect` سر جایشان.
- `dashboard-layout.tsx`: prop ی تازه بگیرد و `<CreditModuleProvider>` را **بیرونی‌ترین** پوشش
  محتوا بگذارد (هم `Sidebar` و هم `Header` زیرش باشند — سنجیده: `SidebarMenu` دو مصرف‌کننده دارد،
  `sidebar/sidebar.tsx:29` و `header/header.tsx:74` برای حالت موبایل؛ اگر فقط سایدبار را بپوشانی،
  منوی موبایل نشان نمی‌گیرد).
- `sidebar-menu.tsx`: در `buildMenu`، **قبل از** شرط `item.disabled`:
  ```ts
  if (item.creditModule && !creditModuleEnabled && user?.role !== 'SUPER_ADMIN') return buildItemDisabled(item, index)
  ```
  🔸 شرط نقش این‌جا تکرار شده چون `isCreditLockedFor` سمت سرور است و این کامپوننت کلاینتی —
  **به‌جای تکرار لیترال، همان تابع خالص را ایمپورت کن**: `isCreditLockedFor(user?.role ?? '', creditModuleEnabled)`
  از `@/lib/credit-module/rules` (فایل خالص است و ایمپورتش از کلاینت سالم؛ `index.ts` را که
  `db` دارد **ایمپورت نکن**).
- ⚠️ `buildItemDisabled` یک `AccordionMenuItem` **بی `Link`** می‌سازد ⇒ آیتم قفل‌شده قابل‌کلیک
  نیست و صفحه‌اش هم مستقیماً قفل است (کارت ۰۲). این دوگانگی عمدی است و همان الگوی امروز.
- ستون `roles` ی آیتم‌های موجود **عوض نشود** — نقش‌هایی که امروز آیتم را نمی‌بینند، بعد از این
  کارت هم نباید ببینند. این کارت فقط «دیدن با نشان» را به «دیدن» اضافه می‌کند، نه دیدپذیری تازه.
- RTL: نشان با `ms-auto` می‌آید (از قبل درست است) — `ml-`/`mr-` ننویس.
- ⛔ **مرورگر نه.**

`test:` host (`PORT=4100 ETEBAR_KYC_PROVIDER=mock pnpm dev:etebar`)
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7
pnpm --filter @atlas/etebar typecheck
grep -c "creditModule: true" apps/etebar/config/menu.ts          # انتظار: ۹
grep -rn "isCreditLockedFor" apps/etebar/components/layouts/sidebar/sidebar-menu.tsx
grep -rn "@/lib/credit-module'" apps/etebar/components/layouts/ | wc -l   # انتظار: ۰ (فقط /rules)
```
سایدبار کلاینتی است و HTML ی اولیه‌اش را `curl` نمی‌دهد ⇒ شاهد این کارت **بی مرورگر** اینهاست:
```bash
# ۱) منو برای نقش‌های مختلف یک تابع خالص است؛ اگر لازم شد یک تست vitest کوتاه بنویس
#    (اختیاری، در lib/credit-module/rules.spec.ts کارت ۰۰ دست نزن — فایل خودت بساز اگر خواستی)
# ۲) prop از سرور واقعاً می‌رسد:
curl -s -b /tmp/c -c /tmp/c http://localhost:4100/dashboard/overview | grep -c 'creditModuleEnabled'
```

`pass:`
۱. `typecheck` صفر خطا.
۲. `grep -c "creditModule: true"` ⇒ دقیقاً **۹**.
۳. `sidebar-menu.tsx` از `isCreditLockedFor` استفاده می‌کند و **هیچ** جایی در
   `components/layouts/` لیترال `'SUPER_ADMIN'` یا ایمپورت `@/lib/credit-module` (سروری) ندارد.
۴. رشتهٔ `creditModuleEnabled` در payload ی RSC ی صفحهٔ `/dashboard/overview` دیده می‌شود
   (prop ی کامپوننت کلاینتی در HTML سریالایز می‌شود) — یعنی مقدار واقعاً از سرور می‌رسد و
   hard-code نشده. عدد `grep -c` را در گزارش نقل کن.
۵. `git status --short` فقط همان پنج مسیر.

> اگر شاهد ۴ با `curl` به‌دست نیامد (سایدبار پس از hydration ساخته می‌شود)، **آن را «پیش‌شرط
> موجود نیست» گزارش کن و به کارت ۰۷ واگذار کن** — مرورگر نزن.
