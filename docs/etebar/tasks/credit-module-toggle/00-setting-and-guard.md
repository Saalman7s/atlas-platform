## کارت ۰۰ — کلید تنظیمات «سامانه اعتبار» + نگهبان مشترک

`agent:` impl-build · `commit:` `feat(etebar):`
`paths:`
- `apps/etebar/lib/credit-module/` (کل پوشه، تازه: `index.ts`, `rules.ts`, `rules.spec.ts`, `content.ts`)
- `apps/etebar/lib/constants/settings.ts`
- `apps/etebar/app/dashboard/settings/_components/credit-module-form.tsx` (تازه)
- `apps/etebar/app/dashboard/settings/_components/settings-tabs.tsx`

> ⛔ **پیش‌شرط واگذاری:** کارت ۰۳ ی بستهٔ `registration-v2` باید سبز شده باشد — همان کارت
> `lib/constants/settings.ts` و `settings-tabs.tsx` را عوض می‌کند (`PACK.md` §۵). اگر سبز نیست،
> کار را شروع نکن و به مدیر بگو.

`copy:`
- فرم تنظیمات: `apps/etebar/app/dashboard/settings/_components/enrollment-deadline-form.tsx` —
  همین الگو (یک `Card` + `Switch` + `useUpdateSystemSettings` مستقیم، نه `useSettingsForm` ی
  جدولی). این فرم **فقط یک `Switch`** دارد، پس از آن هم ساده‌تر است.
- خواندن تنظیم سمت سرور: `apps/etebar/lib/identity/settings.ts` — عیناً همان الگوی
  `readSetting(key)` + `defaultFor(key)` روی `DEFAULT_SYSTEM_SETTINGS` (خطوط ۱۲-۲۴).
  **`getSettingsMap()` را صدا نزن** — آن `ensureSystemSettings` می‌زند و برای هر رندر صفحه گران است.
- پاسخ ۴۰۳ ی استاندارد: `apps/etebar/lib/settings/enrollment-deadline.ts:108-114`
  (`enrollmentClosedResponse`) — همان شکل بدنه (`{ success: false, code, error }`).

`spec:` `PACK.md` §۲ · §۷ (کلید، API، متن‌ها) · §۴ (ماشین حالت)

`must:`
- یک ردیف تازه در `DEFAULT_SYSTEM_SETTINGS` با **عیناً** این مقادیر (پنج کارت دیگر همین رشته را
  می‌خوانند):
  `{ key: 'creditModule.enabled', value: 'false', label: 'سامانه اعتبار فعال', group: 'creditModule', type: 'boolean' }`
- `SETTINGS_GROUPS.creditModule = 'سامانه اعتبار'`. در `SETTINGS_SELECT_OPTIONS` چیزی اضافه نشود.
- `lib/credit-module/rules.ts` — **خالص، بی `db`، بی `next`** (تا با vitest تست شود):
  ```ts
  export function isCreditLockedFor(role: string, enabled: boolean): boolean {
    return enabled ? false : role !== 'SUPER_ADMIN'
  }
  export type LandingCreditAction = 'REQUEST' | 'FOLLOW_UP' | 'PURCHASE' | 'INSTALLMENTS'
  export function landingCreditAction(input: {
    latestApprovedExists: boolean; availableCredit: number; hasOpenRequest: boolean
  }): LandingCreditAction
  ```
  `landingCreditAction` عیناً ترتیب جدول `PACK.md` §۴ را پیاده کند (۱ تا ۴، همان ترتیب).
- `lib/credit-module/index.ts` — سمت سرور:
  `isCreditModuleEnabled()` (خواندن کلید، پیش‌فرض از `DEFAULT_SYSTEM_SETTINGS`) ·
  `isCreditLocked(user: { role: string })` = `isCreditLockedFor(user.role, await isCreditModuleEnabled())` ·
  `creditModuleDisabledResponse()` = `NextResponse.json({ success: false, code: 'CREDIT_MODULE_DISABLED', error: 'سامانه اعتبار فعلاً فعال نیست.' }, { status: 403 })`.
- `lib/credit-module/content.ts` — پنج رشتهٔ `<ComingSoon>` ی جدول `PACK.md` §۷ در **یک** ثابت
  (`CREDIT_COMING_SOON`)، تا کارت ۰۲ شش‌بار تایپشان نکند. `expectedSprint` **نگذار**.
  این فایل هیچ ایمپورت سروری نداشته باشد (کارت ۰۲ از کامپوننت صفحه می‌خواندش).
- `rules.spec.ts` حداقل این ردیف‌ها را بسنجد: `enabled=true` ⇒ هیچ نقشی قفل نیست (حداقل
  `SUPER_ADMIN`/`ADMIN`/`OPERATOR`/`PERSONNEL`) · `enabled=false` ⇒ فقط `SUPER_ADMIN` باز است ·
  و چهار ردیف `landingCreditAction` (یکی به‌ازای هر حالت جدول §۴، شامل مرز `availableCredit === 0`
  ⇒ `INSTALLMENTS`).
- تب تازهٔ `creditModule` در `settings-tabs.tsx` **بعد از** تب `credit` («اعتبارات و اقساط»)، با
  `data-testid="settings-tab-credit-module"` و `<TabsTrigger value="credit-module">`.
  ⚠️ ترتیب تب‌های موجود و تب تازهٔ `registration` (کارت ۰۳ ی آن بستهٔ دیگر) دست نخورد.
- فرم: یک `Switch` با برچسب «سامانه اعتبار فعال باشد» + یک پاراگراف `text-muted-foreground`:
  «خاموش ⇒ صفحه‌های اعتبار (اعتبارات، خریدهای اعتباری، معرفی‌نامه‌ها، اقساط، تسویه) برای همه جز
  مدیر ارشد حالت «به‌زودی» می‌گیرند و APIهای مربوط بسته می‌شوند.» · `data-testid="credit-module-form"`.
- RTL: `ps-`/`me-`، رنگ از توکن (`text-muted-foreground`, `border-input`)، `Button` ی `primary`.
  `Button` ی `success`/`warning` وجود ندارد.
- **هیچ صفحه، API یا منویی در این کارت عوض نمی‌شود** — فقط کلید و ابزار. مصرف‌کننده‌ها کارت‌های
  ۰۲/۰۳/۰۴/۰۵ هستند.
- ⛔ **مرورگر نه** (`PACK.md` قاعدهٔ بالای فایل).

`test:` host (`PORT=4100 ETEBAR_KYC_PROVIDER=mock pnpm dev:etebar`)
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7
pnpm --filter @atlas/etebar typecheck
pnpm --filter @atlas/etebar test -- lib/credit-module
# کلید باید با ensureSystemSettings در اولین GET /api/settings ساخته شود (نشست مدیر لازم است —
# با کلاس Client ی scripts/e2e-phase-a/lib.mjs وارد شو؛ اسکریپت موقت را کامیت نکن)
docker exec atlas-postgres-dev psql -U atlas -d etebar_db -Atc \
  "select key,value,\"group\",type from \"SystemSetting\" where key='creditModule.enabled'"
```
`pass:`
۱. `pnpm … test -- lib/credit-module` سبز، و حداقل **۶** ردیف تست دارد.
۲. پرس‌وجوی SQL بالا دقیقاً یک ردیف با `value='false'` و `group='creditModule'` و
   `type='boolean'` برمی‌گرداند (هیچ migration ی دستی زده نشده باشد).
۳. `typecheck` صفر خطا.
۴. `grep -rn "role !== 'SUPER_ADMIN'" apps/etebar --include=*.ts --include=*.tsx | grep -v credit-module` ⇒
   **صفر** (شرط نقش فقط در `rules.ts` نوشته شده، جای دیگری تکرار نشده).
