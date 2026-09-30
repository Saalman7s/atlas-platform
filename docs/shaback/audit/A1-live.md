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
