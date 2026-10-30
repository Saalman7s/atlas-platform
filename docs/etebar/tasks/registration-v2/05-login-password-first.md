## کارت ۰۵ — ورود: رمز عبور اول، OTP فقط برای فراموشی رمز

`agent:` impl-build · `commit:` `feat(etebar):`
`paths:`
- `apps/etebar/app/(auth)/login/page.tsx`
- `apps/etebar/app/(auth)/reset-password/page.tsx`
- `apps/etebar/app/api/auth/identify/route.ts`
- `apps/etebar/app/api/auth/login-otp/` (حذف کل پوشه)
- `apps/etebar/lib/auth.ts`

`copy:` مسیر فراموشی رمز از قبل کامل است و بازنویسی نمی‌شود — سه route
`app/api/auth/password/forgot/{send-otp,verify-otp,reset}/route.ts` و صفحهٔ `app/(auth)/reset-password/page.tsx`.
صفحهٔ ورود همان ماشین حالت `Step` (خط ۱۹) را نگه می‌دارد، فقط حالت‌هایش عوض می‌شود.

`spec:` `PACK.md` تصمیم ۶

`must:`
- ماشین حالت تازه: `'phone' | 'choose-type' | 'password'`. حالت `'otp'` و همهٔ بدنهٔ مربوط به آن
  (`sendOtp` خط ۵۳-۶۱، `verifyOtp` خط ۱۰۱-۱۲۱، `useEffect` ی خط ۱۲۳-۱۲۹، `handleResend`، `countdown`،
  `RESEND_SECONDS`، بلوک `step === 'otp'` خط ۲۹۵-۳۳۹، و دکمهٔ «ورود با کد پیامکی» خط ۳۶۱-۳۸۳) حذف.
- `onPhoneSubmit`: پس از `identify` موفق — اگر `data.hasPassword` ⇒ `setStep('password')`، **بی هیچ
  فراخوانی پیامک**. اگر `!data.hasPassword` ⇒ مستقیم `router.push('/reset-password?phone=' + phone)`
  با یک پیام یک‌خطی «برای این حساب رمز عبوری ثبت نشده؛ با کد پیامکی رمز تعیین کنید».
  اگر `!data.exists` ⇒ `setStep('choose-type')` (رفتار فعلی).
- کارت «بازنشسته هستم» (خط ۲۵۹-۲۶۸) از `choose-type` حذف شود و `grid` از `sm:grid-cols-3` به
  `sm:grid-cols-2` برگردد. کارت «پرسنل سازمان هستم» توضیحش به «ثبت‌نام با کد ملی و تاریخ تولد» عوض شود.
  متن کارت فروشگاه دست نخورد.
- **پوشهٔ `app/api/auth/login-otp/` کامل حذف شود.** schema های `loginOtpSendSchema`/`loginOtpVerifySchema`
  مال کارت ۰۲ است و قبل از تو از `lib/validations/personnel-auth.ts` رفته‌اند — اگر هنوز هستند، خودت
  حذفشان نکن و در گزارش بنویس.
- **provider ی `otp` در `packages/core/auth/lib/auth.ts` حذف نمی‌شود** —
  `apps/vakil-yar/app/login/page.tsx:102` از آن استفاده می‌کند. بستنش فقط سمت اعتبار:
  در `apps/etebar/lib/auth.ts` خروجی `createAuthOptions` را بگیر و
  `providers` را به providerهایی که `id !== 'otp'` دارند فیلتر کن، با یک کامنت دو خطی که چرا
  (جلوگیری از ورود با OTP؛ provider در پکیج مشترک می‌ماند چون vakil-yar مصرفش می‌کند).
  `canSignIn: personnelCanSignIn` سر جایش بماند.
- `identify/route.ts`: کامنت سرش را به‌روز کن (دیگر «OTP بفرستد» تصمیم فرانت نیست). منطق
  `getSignInBlock` + پاسخ `{ exists, hasPassword }` **بی تغییر** بماند — کارت ۰۶ به همین
  شکلِ پاسخ یک دلیل تازه (`PENDING_APPROVAL`) اضافه می‌کند و شکل پاسخ را عوض نمی‌کند.
- `sendOTP` و rate limit ی OTP در `lib/otp.ts` دست نخورند.
- نقش‌های دیگر: مدیر و فروشگاه از قبل با همین provider ی `password` و با
  `identifier` ی «ایمیل یا موبایل» وارد می‌شوند (`packages/core/auth/lib/auth.ts:80-83`). صفحهٔ ورود
  اعتبار فقط موبایل می‌گیرد؛ **این را عوض نکن** — ورود ایمیلی از این صفحه امروز هم ممکن نیست و
  حذف OTP آن را بدتر نمی‌کند. اگر در اجرا دیدی مدیری فقط ایمیل دارد (`User.phone = null`)، کد را
  تغییر نده و در گزارش بنویس: این یک تصمیم سعید است، نه یک باگ کارت.

`test:` host (`PORT=4100 ETEBAR_KYC_PROVIDER=mock pnpm dev:etebar`)
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m6
pnpm --filter @atlas/etebar typecheck
curl -s -o /dev/null -w 'login-otp %{http_code}\n' -X POST localhost:4100/api/auth/login-otp/send -H 'content-type: application/json' -d '{"phone":"09990000002"}'
before=$(docker exec atlas-postgres-dev psql -U atlas -d etebar_db -Atc "select count(*) from \"OTP\"") ; curl -s -X POST localhost:4100/api/auth/identify -H 'content-type: application/json' -d '{"phone":"09990000002"}' ; docker exec atlas-postgres-dev psql -U atlas -d etebar_db -Atc "select count(*) from \"OTP\"" ; echo "before=$before"
```
> پرسونای **B** (`09990000002`) باید از قبل ثبت‌نام کرده و رمز داشته باشد — با
> `apps/etebar/scripts/e2e-phase-a/{setup,flow}.mjs` بسازش، یا
> `select password is not null from "User" where phone='09990000002'` را چک کن که `t` باشد.

`pass:` `login-otp` ⇒ `404`؛ پاسخ `identify` شامل `"hasPassword":true` است و شمارش ردیف‌های
`OTP` **قبل و بعد برابر** است (هیچ پیامکی برای کاربرِ دارای رمز ارسال نشد)؛ typecheck صفر خطا.
