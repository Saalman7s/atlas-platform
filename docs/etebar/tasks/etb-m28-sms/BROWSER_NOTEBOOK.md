---
app: etebar
owner role: impl-tester
dev url/port: http://localhost:4120 (production build only, per card 09)
updated: 1405/09/05 (2026-11-25)
---

# دفترچهٔ تست مرورگری — ETB-M28 (SMS)

## نتیجهٔ ران ۱۴۰۵/۰۹/۰۵ (سوم) — کامل اجرا شد، ۹/۱۱ چک (شامل ۰-پیش‌شرط‌ها) سبز

build/`next start` روی ۴۱۲۰ این بار بدون مشکل بالا آمدند (symlink رفع‌شده در `542e5bf1`
تأیید شد). `check.mjs` کامل اجرا شد؛ نتیجهٔ هر ۸ ردیف کارت:

| # | نتیجه | شاهد |
|---|---|---|
| ۱ | PASS | `sms-settings-form` بعد از کلیک تب `settings-tab-sms` ظاهر شد |
| ۲ | PASS | `type=password value.len=0`، بدون `encv1:` در HTML |
| ۳ | PASS | `lineNumber round-trip=true` + بج «کلید ثبت شده است» بدون مقدار کلید |
| ۴ | **FAIL واقعی** | `GET /dashboard/sms` با کوکی PERSONNEL → `200` + بدنهٔ واقعی صفحهٔ کمپین‌ها (نه ۳۰۲/۴۰۳) |
| ۵ | **FAIL واقعی** | `sms-recipient-count` قبل/بعد از آنتیک کردن یک ردیف: `۶ نفر` / `۶ نفر` (بدون تغییر) |
| ۶ | PASS | `status=DONE sent=5 dryRunRows=5` |
| ۷ | PASS | جدول گیرنده + موبایل ماسک‌شده در DOM اولیه |
| ۸ | PASS | `{"success":true,...}` + لاگ سرور `[sms][dev] OTP for 09153124175: 545394` |

**ردیف ۴ — گپ امنیتی واقعی.** `app/dashboard/sms/page.tsx`, `sms/new/page.tsx`,
`sms/[id]/page.tsx` هیچ‌کدام چک نقش ندارند (برخلاف `dashboard/users/page.tsx` که
`role!=='SUPER_ADMIN'` را ریدایرکت می‌کند و `settings/page.tsx` که `allowedRoles` دارد).
PERSONNEL صفحهٔ کمپین‌ها را کامل می‌بیند. مال کارت ۰۹ نیست — ادیت نشد، فقط گزارش.

**ردیف ۵ — رفتار واقعی UI، نه باگ تست.** `sms-recipient-count` همیشه تعداد «گیرندگانِ
منطبق با فیلتر» است، نه تعداد «تیک‌خورده» — تیک/آنتیک چک‌باکس روی عدد اثر ندارد. طبق کارت
۰۹ («browser-only — selection is client state») این دقیقاً همان رفتاری است که باید فرق کند؛
فرق نمی‌کند ⇒ FAIL واقعی، مال کارت ۰۹ نیست.

**پیش‌شرط جانبی برای ردیف ۴:** کاربرهای PERSONNEL سیدشده (`personnel-*@placeholder.etebar`)
رمز `123456` ندارند (از `register/route.ts` با رمز دلخواه کاربر ساخته می‌شوند، نه از
`seed.ts`). رمز یکی موقتاً با هش bcrypt تازه برای تست عوض و در پایان به هش اصلی
(`$2b$12$mZrKfPTyro1wrDg8J0fbB.NBjOf3Ulz9y5DwpfJHKSvH3oUlfV3Ai`) برگردانده شد.

**پاکسازی پایان ران:** `SmsSetting` (که برای تست ردیف ۳ ساخته شده بود) کامل حذف شد
(`delete from "SmsSetting"`) تا به حالت اصلی «بدون ردیف» برگردد؛ `NEXTAUTH_URL` در
`.env.local` به `4100` برگشت؛ pid سرور own (`next-server`, نه فرزند `next start` خودش) با
`kill` بسته شد، پورت ۴۱۲۰ آزاد تأیید شد؛ هیچ کمپین `ETB-M28 test%` باقی نماند.

## ورود در dev

- `SUPER_ADMIN`/`ADMIN` سیدشده (`saeed@aatilis.ir`, `seyed@tavonigas.ir`) رمز `123456` دارند
  (`seed.ts:25`). **PERSONNEL سیدشده این رمز را ندارد** — از `register/route.ts` با رمز
  دلخواه کاربر ساخته شده، نه از seed؛ برای تست نقش باید رمز یکی موقتاً در DB عوض و در پایان
  به مقدار اصلی برگردانده شود (هش را قبل از تغییر ذخیره کن).
- نقش‌ها با SQL: `select email, phone, role from "User" where password is not null order by role limit 20;`
- ورود با `Client.signIn('password', { identifier, password })` از `e2e-phase-a/lib.mjs`؛ کوکی را با `page.context().addCookies(...)` به Playwright منتقل کن.

## selector های تأیید‌شده با مرورگر (ران سوم)

- تب تنظیمات: `[data-testid=settings-tab-sms]` — نه `getByText('پیامک')` (strict-mode error، دو تب موازی رندر می‌شوند). فرم را با `waitFor({state:'visible'})` چک کن، نه `isVisible()` فوری.
- چک‌باکس‌های جدول/dry-run همگی shadcn `button[role=checkbox]` هستند، نه `input[type=checkbox]` — `.click()` کار می‌کند، `.check()`/`input[type=checkbox]` نه.
- فیلد Template Id برای purpose مشخص: `STANDARD_SMS_PURPOSES` (در `lib/constants/sms.ts`) با `CAMPAIGN_GENERIC` آخرین است؛ برای هدف‌گیری دقیق از لیبل «کمپین عمومی» در همان ردیف فرم استفاده کن، نه `input[name*=templateId]` اول (آن LOGIN_OTP است).
- بعد از `goto` به صفحهٔ جزئیات کمپین (`/dashboard/sms/[id]`) حدود ۵۰۰ms صبر کن قبل از `page.content()` — یک‌بار بدون صبر جدول را نگرفت (RSC hydration lag).
- `[data-testid=sms-recipient-count]` — پایدار، اما مقدارش واکنش به انتخاب ردیف نشان نمی‌دهد (ردیف ۵ بالا).

## داده‌ی seed

- `SmsSetting`: به‌طور طبیعی **بدون ردیف** است (کاملاً روی env fallback)؛ هر ران باید دقیقاً به همین برگرداند.
- `.env.local`: `ETEBAR_SMS_DEV_MODE=true` از قبل هست؛ `ETEBAR_SMS_ENC_KEY` نبود، مقدار throwaway اضافه شد (gitignored).
- ۷ Personnel با `status=ACTIVE`، ۶ تا با `mobile` — کافی برای فیلترهای پیش‌فرض.

## تله‌ها

- symlink `apps/etebar/public/fonts/fonts` (کرش EACCES روی `next start`) در `542e5bf1` رفع شد — دیگر تکرار نشد، اگر دوباره دید یعنی ریگرشن.
- `apps/etebar/scripts/e2e-phase-a/lib.mjs` پیش‌فرض پورت `4100` دارد — همیشه `BASE=http://localhost:4120` صریح بده.
- `@atlas/persian-text` روی این ماشین گاهی `dist/` ندارد (فقط symlink) ⇒ build با «Module not found» شکست می‌خورد تا `pnpm --filter @atlas/persian-text build` دستی بزنی.
- لاگ dev-mode واقعی `[sms][dev] OTP for <mobile>: <code>` است، نه `[SMS.IR Dev Mode]` (رشتهٔ قبلی در کامنت کارت/اسکریپت اشتباه بود — در `check.mjs` اصلاح شد).

## فایل‌های flows

- `apps/etebar/scripts/sms/check.mjs` — کامل اجرا شد؛ ۸ ردیف کارت پیاده‌سازی شده، exit غیر صفر وقتی هر چکی fail شود.

## سابقهٔ موج‌ها

- ۱۴۰۵/۰۹/۰۵ (سوم) — wave 6 (card 09) — **اجرا کامل شد**: ۶/۸ ردیف PASS، ردیف ۴ و ۵ FAIL واقعی (گزارش بالا). sha `542e5bf1` (HEAD at start).
- ۱۴۰۵/۰۹/۰۵ (دوم) — blocked: build سبز، `next start` کرش EACCES (symlink خانهٔ saeed). sha `a826d0f4`.
- ۱۴۰۵/۰۹/۰۵ (اول) — blocked: build fail (metadata در فایل client). sha `5390fc1a`.
