# A1 — Card 8: Independent live verification (SHB-M7 / impl-verify)

باینری: `atlas-shaback-dev`، پورت ۳۰۱۵. سرویس از قبل توسط مدیر بالا آورده شده بود؛ من چیزی `up` نکردم.

## ردیف ۰ — health
✅ `curl -s -o /dev/null -w '%{http_code}' localhost:3015/api/health` → `200`

## ردیف ۸ — nothing collateral
✅ `docker ps --format '{{.Names}}' | grep -E 'bazaar|shaback'`:
```
atlas-shaback-dev
shaback_api
atlas-bazaar-dev
shaback_web
shaback_redis
shaback_db
shaback_minio
```
`atlas-bazaar-dev` بالاست، دست‌نخورده. استک منبع (`shaback_web`, `shaback_api`, `shaback_minio`, `shaback_redis`, `shaback_db`) هم بالاست.

## ردیف ۲ — signin فارسی/RTL
✅ `curl -s localhost:3015/signin`:
```
<html class="h-full" dir="rtl" lang="fa">
```
متن فارسی در صفحه: «شبک»، «مدیریت شبکه‌های اجتماعی»، «پلتفرم مدیریت حرفه‌ای شبکه».

## ردیف ۷ — رشتهٔ `@atlas/ui`
⛔ **موکول به تست مرورگری انتهای فاز.** با روش ارزان (`curl` + grep) نمی‌شود اثبات کرد: کلید ترجمه در `apps/shaback/i18n/messages/fa.json:4776` تأیید شد —
```json
"loading": "در حال بارگذاری..."
```
دقیقاً همان نمونهٔ کارت، زیر namespace `atlasUi`، یعنی رشتهٔ پیش‌فرض انگلیسی کامپوننت هسته به همین متن نگاشت شده. اما این رشته یک state زمان‌اجرای سمت کلاینت است (هنگام لود async) و در HTML استاتیک `/signin` یا صفحهٔ ۴۰۴ (هر دو با `curl` گرفته شد) دیده نشد. اثبات رندر واقعی نیاز به مرورگر دارد.

## ردیف ۵ — یک صفحه از هر بخش (کد HTTP)
`curl -s -o /dev/null -w '%{http_code}'` روی چهار مسیر:
```
/posts/all                     -> 200
/workspace/all                 -> 200
/account/security/overview     -> 200
/admin                         -> 200
```
هیچ‌کدام ۳۰۷/۳۰۲ ندادند (که طبق کارت خودش ✅ می‌بود). اما محتوای HTML این چهار مسیر **یکسان و عمومی** است — همان shell کلی («شبک»، تگ‌لاین)، بدون فرم ورود (`شماره موبایل` در آن نیست) و بدون محتوای اختصاصی بخش (نه پست، نه workspace، نه admin). حجم بدنهٔ `/admin` (۳۴۴۷۴ بایت) با `/signin` (۳۸۵۲۶ بایت) فرق دارد — یعنی صفحهٔ signin واقعی هم نیست، به‌نظر یک پوستهٔ streaming/Suspense است که محتوای واقعی‌اش (redirect کلاینتی یا محتوای صفحه) فقط بعد از اجرای JS در مرورگر معلوم می‌شود.
⚠️ **یافته:** با `curl` نمی‌شود گفت این چهار مسیر واقعاً «route + middleware درست کار می‌کنند» یا نه — کد ۲۰۰ همراه با shell عمومی مبهم است، نه ✅ تمیز طبق تعریف کارت (که ۳۰۷/۳۰۲ را ✅ می‌داند) و نه ❌ صریح. NOT PROVEN با روش ارزان؛ نیاز به مرورگر برای دیدن محتوای واقعی بعد از hydration/redirect.

## ردیف ۳ — ورود با OTP
✅ **مکانیزم OTP سرتاسر بک‌اند تأیید شد** با `curl` + `psql` (کاربر dev مستند در `A0-live.md`، `989391183837`، بدون رمز):
```
POST http://localhost:8000/api/v1/auth/send-otp {"phone":"09391183837"}  → 200
  {"message":"کد تایید از طریق پیامک ارسال شد","success":true}

psql shaback_db → SELECT phone, code, created_at FROM otp_codes ORDER BY created_at DESC LIMIT 1;
  989391183837 | 616132 | 2026-09-30 00:23:33...   (DEBUG=true → کد در جدول افتاد، طبق مستندات)

POST http://localhost:8000/api/v1/auth/verify-otp {"phone":"09391183837","otp":"616132"}  → 200
  {"access_token":"eyJhbGci...", "token_type":"bearer",
   "user":{"phone":"989391183837","is_verified":true,"is_admin":false,...}}
```
فرانت‌اند مستقیماً از کلاینت به `NEXT_PUBLIC_API_URL=http://localhost:8000` صدا می‌زند (بدون proxy route خودش — `apps/shaback/lib/axios.ts`)، و کد `apps/shaback/app/(auth)/signin/page.tsx:168` بعد از verify موفق `router.push('/dashboard')` می‌زند.

⛔ **بخش «فرود روی `/dashboard`» موکول به تست مرورگری انتهای فاز است** — این یک ریدایرکت کلاینتی (JS) است، نه چیزی که `curl` نشانش دهد؛ فقط سورس کد و رفتار API تأیید شد، نه رندر واقعی صفحهٔ dashboard در مرورگر.

## به‌روزرسانی ردیف ۳ — با مرورگر تکمیل شد
✅ **کامل تأیید شد با مرورگر واقعی** (نه فقط بک‌اند): شماره `09391183837` در `/signin` وارد شد → صفحهٔ `/verify-otp` باز شد → کد از `otp_codes` (`659966`) خوانده و وارد شد → **فرود روی `/dashboard`** با محتوای واقعی («به شبک خوش آمدید!»، سایدبار فارسی/RTL کامل).

## ردیف ۴ — کنسول تمیز
✅ **بازدیدکنندهٔ تازه (بدون localStorage):** صفر warning در کنسول روی `/signin`، `/verify-otp`، `/dashboard`. فقط لاگ‌های عادی HMR/Eitaa WebView.
✅ **بدون خطای CORS:** درخواست‌های `OPTIONS`/`POST` به `:8000` (`check-password`, `send-otp`, `verify-otp`) همه ۲۰۰ — طبق مستندات PACK (پیش‌نیاز حل‌شده)، گزارش می‌شود نه اصلاح.
⛔ **حالت «کاربر با `localStorage` زبان `en`» موکول به تست مرورگری انتهای فاز** — این نشست تازه بود، تست mismatch با زبان ذخیره‌شده نیاز به راه‌اندازی جداگانهٔ state مرورگر دارد که در بودجهٔ این ردیف نگنجید.

## ردیف ۶ — موبایل ۳۷۵
✅ viewport روی ۳۷۵×۸۱۲ تنظیم شد، `/dashboard` (لاگین‌شده) باز شد. **bottom nav دیده می‌شود** — چهار آیتم: «کانال‌ها»، دکمهٔ شناور قرمز `+`، «پست‌ها»، «داشبورد» (فعال، قرمز). کارت‌های KPI (روبیکا/ایتا/گپ/بله) به‌درستی به ۲ ستون می‌شکنند، بدون overflow افقی.
