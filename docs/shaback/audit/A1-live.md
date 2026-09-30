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
