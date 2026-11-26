---
app: etebar
owner role: impl-tester
dev url/port: http://localhost:4120 (production build only, per card 09)
updated: 1405/09/05 (2026-11-25)
---

# دفترچهٔ تست مرورگری — ETB-M28 (SMS)

## نتیجهٔ ران ۱۴۰۵/۰۹/۰۵ (چهارم، بعد از `e50cdd87`) — ۱۱/۱۲ چک سبز (۸ ردیف کارت + ۱ چک اضافه)

ردیف‌های ۴ و ۵ (FAIL ران سوم) بعد از `e50cdd87`: ۴ اکنون PASS، ۵ هنوز FAIL واقعی —
جزئیات پایین. چک اضافهٔ «ticks→payload» (کارت این ران): PASS، `recipientRows=5` برابر
`N(ticked)=5`.

**ردیف ۴ — تله‌ی تست، نه باگ.** چک قبلی روی `status===3xx/403` تنها، با رمز غلط
PERSONNEL، کاذب PASS می‌داد (کاربر اصلاً لاگین نشده بود). با رمز درست، پاسخ واقعی
`200` بود — اما این اپ قبل از resolve شدن layout گارددار یک Suspense shell
استریم می‌کند؛ گارد واقعاً اجرا و `redirect('/dashboard')` را صدا می‌زند، ولی چون
HTTP 200 قبلاً flush شده، Next آن را به‌صورت `NEXT_REDIRECT` در payload RSC
استریم‌شده کدگذاری می‌کند (نه ۳۰۲/۳۰۷ خام). `check.mjs` اصلاح شد: ردیف ۴ را با
`body.includes('NEXT_REDIRECT') && body.includes('/dashboard"')` **و** نبود
`sms-recipient-count`/`sms-campaign` در بدنه (یعنی داده‌ی واقعی لو نرفته) تشخیص
می‌دهد. همین رفتار روی `/dashboard/users` و `/dashboard/settings` هم دیده شد ⇒
سراسری/قبلی است، نه مال این کارت. اگر یک چک آینده با `curl`/`Client` خام status
گرفت `200` بود، همیشه بدنه را برای `NEXT_REDIRECT` چک کن قبل از نتیجه‌گیری.

**ردیف ۵ — هنوز FAIL واقعی، تأییدشده از روی کد.** بعد از `e50cdd87`،
`sms-recipient-count` در مرحله ۲ (تأیید) واقعاً `resolvedCount = selectedIds.length`
نشان می‌دهد (برای submit هم همین استفاده می‌شود — ردیف ۶ و چک اضافه هر دو سبزند).
اما در مرحله ۱ (همان صفحه‌ای که تیک‌ها زده می‌شوند)، `data-testid=sms-recipient-count`
همیشه `previewCount` (فیلتر) است و اصلاً به تیک/آنتیک واکنش نمی‌دهد
(`new-campaign-form.tsx:649-653` در برابر `:461-466`) — تیک زدن فقط متن جانبی
«N نفر به‌صورت دستی انتخاب/حذف شده» را عوض می‌کند، نه testid مورد تست. کارت می‌گوید
دقیقاً همین عدد باید عوض شود؛ عوض نمی‌شود ⇒ FAIL واقعی، مال کارت ۰۹ نیست.

**تلهٔ `n()` فارسی:** `parseInt(s.replace(/[^0-9]/g,''),...)` ارقام فارسی
(۰-۹، یونیکد) را هم حذف می‌کند ⇒ `NaN`. در `check.mjs` اصلاح شد (نگاشت `۰-۹` قبل
از حذف). هر رشتهٔ فارسی عددی را قبل از `parseInt` با این نگاشت عبور بده.

**پیش‌شرط رمز PERSONNEL + پاکسازی این ران:** رمز همان کاربر (`personnel-14bd...`)
موقتاً به `123456` عوض و در پایان به هش اصلی
(`$2b$12$mZrKfPTyro1wrDg8J0fbB.NBjOf3Ulz9y5DwpfJHKSvH3oUlfV3Ai`) برگشت؛ ردیف‌های
`OTP` تست‌شده برای `09153124175` (rate-limit ۵/ساعت گیر کرده بود از ران‌های قبل)
حذف شدند؛ `SmsSetting` (برای تست ردیف ۳ ساخته و ردیف ۸ آپدیت شده بود) کامل حذف
شد تا به حالت طبیعی «بدون ردیف» برگردد؛ کمپین `ETB-M28 test%` حذف شد؛ سرور ۴۱۲۰
با `kill` بسته و پورت آزاد تأیید شد. sha شروع: `e50cdd87`.

## ران‌های قدیمی‌تر

جزئیات کامل ران سوم (۱۴۰۵/۰۹/۰۵، نتیجهٔ ردیف‌به‌ردیف، پیش‌شرط رمز PERSONNEL، پاکسازی) در
`BROWSER_NOTEBOOK-archive.md` — خلاصه و تصحیح‌شده در بالا («ران چهارم»).

## ورود در dev

- `SUPER_ADMIN`/`ADMIN` سیدشده (`saeed@aatilis.ir`, `seyed@tavonigas.ir`) رمز `123456` دارند
  (`seed.ts:25`). **PERSONNEL سیدشده این رمز را ندارد** — از `register/route.ts` با رمز
  دلخواه کاربر ساخته شده، نه از seed؛ برای تست نقش باید رمز یکی موقتاً در DB عوض و در پایان
  به مقدار اصلی برگردانده شود (هش را قبل از تغییر ذخیره کن).
- نقش‌ها با SQL: `select email, phone, role from "User" where password is not null order by role limit 20;`
- ورود با `Client.signIn('password', { identifier, password })` از `e2e-phase-a/lib.mjs`؛ کوکی را با `page.context().addCookies(...)` به Playwright منتقل کن.

## selector های تأیید‌شده با مرورگر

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

- `apps/etebar/scripts/sms/check.mjs` — ۸ ردیف کارت + ۱ چک «ticks→payload»، exit غیر صفر وقتی هر چکی fail شود.

## سابقهٔ موج‌ها

- ۱۴۰۵/۰۹/۰۵ (چهارم) — wave 6 (card 09) re-run بعد از `e50cdd87` — ۱۱/۱۲ چک PASS، فقط ردیف ۵ FAIL واقعی. sha `e50cdd87` (HEAD at start).
- ۱۴۰۵/۰۹/۰۵ (سوم) — wave 6 (card 09) — **اجرا کامل شد**: ۶/۸ ردیف PASS، ردیف ۴ و ۵ FAIL واقعی (گزارش بالا). sha `542e5bf1` (HEAD at start).
- ۱۴۰۵/۰۹/۰۵ (دوم) — blocked: build سبز، `next start` کرش EACCES (symlink خانهٔ saeed). sha `a826d0f4`.
- ۱۴۰۵/۰۹/۰۵ (اول) — blocked: build fail (metadata در فایل client). sha `5390fc1a`.
