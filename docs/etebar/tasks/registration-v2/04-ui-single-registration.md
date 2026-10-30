## کارت ۰۴ — UI ثبت‌نام: یک فرم سه‌فیلدی، حذف مسیر بازنشسته

`agent:` impl-feature · `commit:` `feat(etebar):`
`paths:` `apps/etebar/app/(auth)/register/personnel/**` (هر چهار صفحهٔ شاغل + حذف کل `retired/`)

`copy:` خود `app/(auth)/register/personnel/step-1/page.tsx` مبدأ است — **ساختارش می‌ماند، فیلدهایش کم
می‌شود**. دقیقاً نگه دار: `isSafeRedirect` (خط ۲۴-۲۶)، گیت `useEnrollmentStatus` + skeleton + بنر
`enrollment-closed-banner` (خط ۱۳۱-۱۵۹)، `sessionStorage` با `STORAGE_KEY = 'etebar-personnel-signup'`،
`toJalaliBirthDate(new Date(birthDate))` برای تبدیل خروجی `JalaliDatePicker` (خط ۶۰).
صفحه‌های ۲ و ۳ تقریباً دست‌نخورده‌اند — فقط فیلدهای حذف‌شده از `SignupState` بیرون می‌روند.

`spec:` `docs/etebar/features/IDENTITY_VERIFICATION.md` §۷.۳ · `PACK.md` تصمیم‌های ۱ و ۲

`must:`
- `step-1`: `RadioGroup` ی `MODE_OPTIONS` (خط ۱۷۶-۲۰۲)، فیلد کد پرسنلی (۲۰۶-۲۱۱)، نام و نام‌خانوادگی
  (۲۲۵-۲۳۴) **حذف**. فیلدهای باقی‌مانده: کد ملی · تاریخ تولد (`JalaliDatePicker`) · موبایل (read-only،
  از query param) · چک‌باکس رضایت. بدنهٔ `fetch` فقط
  `{ nationalCode, birthDate, mobile, consent }`.
- زیر عنوان صفحه یک خط توضیح بگذار که نام از ثبت احوال می‌آید، مثلاً «نام و نام خانوادگی شما از ثبت
  احوال خوانده می‌شود — لازم نیست وارد کنید.» تا کاربر غیبت فیلد نام را خطا نبیند.
- `data-testid` های موجود (`signup-national-code`, `signup-birth-date`, `signup-consent`,
  `signup-submit`, `enrollment-closed-banner`) **حفظ شوند** — کارت ۰۹ رویشان تست می‌نویسد.
  `signup-personnel-code` می‌رود.
- نگاشت پیام خطا (خط ۹۰-۹۵): `PERSONNEL_NOT_FOUND` حذف و جایش
  `NOT_IN_ROSTER: 'شما در فهرست پرسنل سامانه نیستید — با مدیریت تماس بگیرید.'`
  (کارت ۰۲ همین رشتهٔ کد را برمی‌گرداند). `PERSONNEL_INACTIVE`/`ALREADY_REGISTERED`/`MOBILE_MISMATCH`
  و شرط `ENROLLMENT_CLOSED` بمانند. `verifyData.message` سمت سرور همیشه اولویت دارد (رفتار فعلی).
- `step-2` و `step-3`: `SignupState` دیگر `firstName`/`lastName` ندارد؛ اگر صفحهٔ ۲/۳ نامی نشان می‌دهد،
  به `organizationName` یا متن ثابت تبدیلش کن. `signIn('password', …)` در `step-3:86` **بماند**.
- **کل پوشهٔ `app/(auth)/register/personnel/retired/` حذف شود** (سه صفحه). route های API ی بازنشسته مال
  کارت ۰۸ است و تو حذفشان نمی‌کنی — تا آن کارت، فراخوانی‌اش فقط بی‌مشتری می‌ماند.
  لینک «بازنشسته هستم» در `app/(auth)/login/page.tsx:259-268` مال **کارت ۰۵** است؛ دست نزن.
- Metronic: هیچ عنصری حذف نمی‌شود بی `{/* TODO */}`؛ کلاس inline و `style={{}}` ممنوع؛ `ps-`/`me-`؛
  رنگ از توکن. سربرگ `// Source:` در صفحه‌هایی که دارد بماند.

`test:` host (`PORT=4100 ETEBAR_KYC_PROVIDER=mock pnpm dev:etebar`)
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m6
pnpm --filter @atlas/etebar typecheck
grep -cE 'MODE_OPTIONS|personnelCode|signup-personnel-code|lastName' 'apps/etebar/app/(auth)/register/personnel/step-1/page.tsx'; grep -cE 'signup-national-code|signup-birth-date|signup-consent' 'apps/etebar/app/(auth)/register/personnel/step-1/page.tsx'
for u in /register/personnel/step-1?mobile=09990000002 /register/personnel/retired/step-1; do curl -s -o /dev/null -w "$u %{http_code}\n" "localhost:4100$u"; done
```
> ⚠️ **HTML ی `step-1` را برای وجود فیلدها grep نکن.** صفحه `'use client'` است و در SSR اول،
> `useEnrollmentStatus` در حالت loading است ⇒ فقط `Skeleton` رندر می‌شود و هیچ `data-testid` ی فرم
> در HTML نیست. وجود فیلدها روی **سورس** سنجیده می‌شود؛ اثبات جریان زندهٔ کلیکی کار کارت ۰۹ است.

`pass:` `grep` اول `0` می‌دهد و `grep` دوم `3`؛ `step-1` ⇒ `200` و `retired/step-1` ⇒ `404`؛
typecheck صفر خطا.
