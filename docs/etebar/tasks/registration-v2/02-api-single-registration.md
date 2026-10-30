## کارت ۰۲ — API: یک فرم ثبت‌نام برای همه، احراز همیشه enforce

`agent:` impl-build · `commit:` `feat(etebar):`
`paths:`
- `apps/etebar/lib/validations/personnel-auth.ts`
- `apps/etebar/app/api/auth/personnel/verify/route.ts`
- `apps/etebar/app/api/auth/personnel/send-otp/route.ts`
- `apps/etebar/app/api/auth/personnel/register/route.ts`
- `apps/etebar/lib/identity/settings.ts`
- `apps/etebar/lib/utils/personnel-name-match.ts` (حذف)

`copy:` ساختار سه route همان است و بازنویسی نمی‌شود — فقط شرط‌های تطبیق عوض می‌شود. گیت مهلت را
عیناً از `app/api/auth/personnel/verify/route.ts:28-31` نگه دار. نوشتن snapshot را عیناً از
`app/api/auth/personnel/register/route.ts:54-120` نگه دار (`wasRecentlyVerified` + `verifiedPersonnelData`).

`spec:` `docs/etebar/features/IDENTITY_VERIFICATION.md` §۷.۳ · `PACK.md` تصمیم‌های ۱، ۲، ۴، ۵

`must:`
- `personnelVerifySchema` دیگر `discriminatedUnion` نیست: یک object تخت با
  `nationalCode`, `birthDate`, `mobile`, `consent` — فیلدهای `mode`/`personnelCode`/`firstName`/`lastName`
  **حذف**. همان `nationalCodeField`/`birthDateField`/`mobileField`/`consentField` موجود در همان فایل بازاستفاده شوند.
- **این فایل تنها جای حذف schema هاست و کل آن مال این کارت است.** هم‌زمان با بالا، از همین فایل حذف کن:
  `loginOtpSendSchema`، `loginOtpVerifySchema` (کارت ۰۵ route شان را حذف می‌کند)،
  `retiredPersonnelCreateSchema`، `retiredPersonnelRegisterSchema` (کارت ۰۸ route شان را حذف می‌کند).
  `personnelSendOtpSchema`، `personnelRegisterSchema`، `identifyPhoneSchema`، `forgotPassword*`،
  `identitySelfVerifySchema`، `mobileChange*` **می‌مانند**.
- `verify/route.ts`: جستجو **فقط** `db.personnel.findFirst({ where: { nationalCode, deletedAt: null } })`.
  `identifierWhere` و `personnelNameMatches` حذف. فایل `lib/utils/personnel-name-match.ts` و
  `personnel-name-match.spec.ts` (اگر هست) پاک شوند — تنها مصرف‌کننده‌اش همین خط بود.
- رکورد پیدا نشد ⇒ `404` با `{ success: false, error: 'NOT_IN_ROSTER', message: 'شما در فهرست پرسنل سامانه
  نیستید — با مدیریت تماس بگیرید.' }`. **رشتهٔ `NOT_IN_ROSTER` قرارداد است** (کارت ۰۴ و ۰۶ رویش حساب کرده‌اند).
  چک‌های `PERSONNEL_INACTIVE` / `ALREADY_REGISTERED` / `MOBILE_MISMATCH` و بلوک «رکورد بدون کد ملی»
  (خط‌های ۵۰–۷۱ فعلی) سر جایشان‌اند؛ بلوک آخری دیگر لازم نیست چون جستجو با کد ملی است — حذفش کن و در گزارش بگو.
- **احراز همیشه enforce:** در `lib/identity/settings.ts` تابع `getIdentityModeRegistration` را
  `async function (): Promise<'enforce'> { return 'enforce' }` کن (کلید `identity_mode_registration`
  دیگر خوانده نمی‌شود) و بالایش یک کامنت دو خطی با تاریخ تصمیم بگذار.
  `getIdentityModeSharePurchase` و `getRosterEnforceSharePurchase` **دست نخورند**.
  در نتیجه `if (mode !== 'off')` و `if (mode === 'enforce' && …)` در هر سه route به شرط ساده تبدیل می‌شوند.
- **`NAME_MISMATCH` دیگر مانع نیست.** راه درستش حذف شرط نیست: در فراخوانی `verifyPersonnel` **پارامتر
  `recordFirstName`/`recordLastName` را نده**. `lib/identity/decide.ts:49-55` این دو را `undefined`
  می‌بیند و تطبیق نام را رد می‌کند ⇒ `VERIFIED`. `decide.ts` را **ویرایش نکن** (مال این کارت نیست و
  مسیرهای دیگری — استعلام مجدد مدیر، خرید سهم — به `NAME_MISMATCH` نیاز دارند).
  در نتیجه `db.personnel.update({ identityReviewStatus: 'NEEDS_REVIEW' })` در `verify` هم حذف می‌شود.
- پاسخ موفق `verify`: `firstName`/`lastName` را **دیگر از رکورد برنگردان** مگر هم‌چنان برای صفحهٔ
  مرحلهٔ ۳ لازم باشد؛ `personnelId`, `organizationName`, `attendanceStatus` می‌مانند.
- `register/route.ts`: نوشتن نام نرمال‌شده + `registry*` خام از `verifiedPersonnelData` بی تغییر بماند.
  `personnelRegisterSchema` و `personnelSendOtpSchema` از قبل `nationalCode`+`birthDate` دارند — دست نخورند.
- گیت `isRegistrationClosed` در هر سه route سر جایش بماند.

`test:` host (دیتابیس dev + `PORT=4100 ETEBAR_KYC_PROVIDER=mock pnpm dev:etebar`)
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7
node apps/etebar/scripts/e2e-phase-a/setup.mjs    # پرسوناها را می‌سازد
curl -s -o /dev/null -w '%{http_code}\n' -X POST localhost:4100/api/auth/personnel/verify -H 'content-type: application/json' -d '{"nationalCode":"9900000021","birthDate":"1370/02/20","mobile":"09990000002","consent":true}'
curl -s -X POST localhost:4100/api/auth/personnel/verify -H 'content-type: application/json' -d '{"nationalCode":"0499370899","birthDate":"1370/01/01","mobile":"09121234567","consent":true}' | head -c 200
```
> `9900000021` = پرسونای **B** ی `apps/etebar/scripts/e2e-phase-a/setup.mjs:12`
> (`nationalCode('990000002')`، رقم کنترل حساب‌شده). `0499370899` یک کد ملی معتبرِ خارج از جدول
> `Personnel` است — نقش «کسی که در فهرست نیست» را بازی می‌کند.

`pass:` دستور دوم `200` چاپ می‌کند و `select count(*) from "IdentityCheck" where outcome='MATCHED'`
دو ردیف بیشتر از قبل دارد؛ دستور سوم پاسخی شامل رشتهٔ `NOT_IN_ROSTER` و HTTP `404` می‌دهد؛
`pnpm --filter @atlas/etebar typecheck` و `pnpm --filter @atlas/etebar test` هر دو با صفر خطا.
